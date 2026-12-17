"""
The Royal Flush — Local HTTP Server & Competition Engine
Run with: python3 server.py
"""

import base64
import hashlib
import hmac
import json
import mimetypes
import os
import random
import secrets
import socket
import sys
import uuid
from datetime import datetime, timedelta
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

from ai_judge import judge_submission, test_ollama_connection
from db import (
    BASE_DIR,
    DEFAULT_FART_RUBRIC,
    DEFAULT_RUBRIC,
    UPLOADS_DIR,
    get_conn,
    get_settings,
    init_db,
)

STATIC_DIR = os.path.join(BASE_DIR, "static")
PORT = int(os.environ.get("PORT", "8088"))
ADMIN_TOKENS = set()
PLAYER_TOKENS = {}  # token -> username


def hash_pin(pin):
    salt = secrets.token_hex(8)
    dk = hashlib.pbkdf2_hmac("sha256", pin.encode("utf-8"), salt.encode("utf-8"), 60000).hex()
    return f"{salt}${dk}"


def verify_pin(pin, stored_hash):
    if not stored_hash or "$" not in stored_hash:
        return False
    salt, expected = stored_hash.split("$", 1)
    dk = hashlib.pbkdf2_hmac("sha256", str(pin or "").encode("utf-8"), salt.encode("utf-8"), 60000).hex()
    return hmac.compare_digest(dk, expected)


def compute_age_bracket(age):
    if age is None or age == "":
        return None, "open"
    try:
        a = int(age)
    except Exception:
        return None, "open"
    if a < 18:
        return None, "open"
    if a > 120:
        a = 120
    if a <= 24:
        return a, "rookie"
    if a <= 39:
        return a, "prime"
    if a <= 54:
        return a, "veteran"
    return a, "senior"


def get_or_create_user(conn, username, avatar_emoji="🚽", age=None):
    username = (username or "").strip()[:24]
    if not username:
        username = "AnonymousThrone"
    clean_age, bracket = compute_age_bracket(age)
    row = conn.execute(
        "SELECT * FROM users WHERE username = ?", (username,)
    ).fetchone()
    if row:
        if clean_age is not None and (row["age"] != clean_age or row["avatar_emoji"] != avatar_emoji):
            conn.execute(
                "UPDATE users SET age = ?, age_bracket = ?, avatar_emoji = ? WHERE id = ?",
                (clean_age, bracket, avatar_emoji or row["avatar_emoji"], row["id"]),
            )
            conn.commit()
            row = conn.execute("SELECT * FROM users WHERE id = ?", (row["id"],)).fetchone()
        return dict(row)
    now = datetime.now().isoformat()
    cur = conn.execute(
        """INSERT INTO users (username, avatar_emoji, age, age_bracket, streak_days, last_upload_date, bonus_points, created_at)
           VALUES (?, ?, ?, ?, 0, NULL, 0, ?)""",
        (username, avatar_emoji or "🚽", clean_age, bracket, now),
    )
    conn.commit()
    return dict(
        conn.execute("SELECT * FROM users WHERE id = ?", (cur.lastrowid,)).fetchone()
    )


def award_badge(conn, user_id, badge_key, badge_name, badge_emoji, points):
    cur = conn.execute(
        """INSERT OR IGNORE INTO badges (user_id, badge_key, badge_name, badge_emoji, points_awarded, awarded_at)
           VALUES (?, ?, ?, ?, ?, ?)""",
        (user_id, badge_key, badge_name, badge_emoji, points, datetime.now().isoformat()),
    )
    if cur.rowcount > 0:
        conn.execute(
            "UPDATE users SET bonus_points = bonus_points + ? WHERE id = ?",
            (points, user_id),
        )
        return {
            "badge_key": badge_key,
            "badge_name": badge_name,
            "badge_emoji": badge_emoji,
            "points_awarded": points,
        }
    return None


def compute_timing_bonuses(now, on_company_time, settings):
    bonuses = []
    pts = 0
    hour = now.hour

    if 5 <= hour < 8:
        v = int(settings.get("points_early_bird", "5"))
        pts += v
        bonuses.append(f"Early Bird (+{v})")
    elif 0 <= hour < 3:
        v = int(settings.get("points_midnight_drop", "5"))
        pts += v
        bonuses.append(f"Midnight Drop (+{v})")

    if on_company_time:
        v = int(settings.get("points_company_time", "8"))
        pts += v
        bonuses.append(f"Company Time (+{v})")

    return pts, bonuses


def update_user_streak(conn, user, now, settings):
    today_str = now.strftime("%Y-%m-%d")
    yesterday_str = (now - timedelta(days=1)).strftime("%Y-%m-%d")
    last_date = user.get("last_upload_date")
    streak = int(user.get("streak_days", 0))

    if last_date == today_str:
        new_streak = max(1, streak)
    elif last_date == yesterday_str:
        new_streak = streak + 1
    else:
        new_streak = 1

    conn.execute(
        "UPDATE users SET streak_days = ?, last_upload_date = ? WHERE id = ?",
        (new_streak, today_str, user["id"]),
    )
    per_day = int(settings.get("points_streak_per_day", "5"))
    # Cap daily streak bonus at 7 days (35 pts default)
    streak_bonus = min(new_streak, 7) * per_day
    return new_streak, streak_bonus


def serialize_submission(row):
    d = dict(row)
    d["ai_scores"] = json.loads(d.pop("ai_scores_json", "{}"))
    d["timing_bonus_labels"] = json.loads(d.get("timing_bonus_labels", "[]"))
    d["fuel_tags"] = json.loads(d.get("fuel_tags") or "[]")
    d["is_demo_svg"] = bool(d.get("is_demo_svg", 0))
    d["on_company_time"] = bool(d.get("on_company_time", 0))
    return d


def build_state_payload(conn, current_username=None):
    settings = get_settings(conn)
    now = datetime.now()
    day_ago = (now - timedelta(hours=24)).isoformat()
    week_ago = (now - timedelta(days=7)).isoformat()

    # All submissions newest first
    sub_rows = conn.execute(
        """SELECT s.*, u.username, u.avatar_emoji, u.age, u.age_bracket, u.streak_days
           FROM submissions s
           JOIN users u ON s.user_id = u.id
           ORDER BY s.created_at DESC"""
    ).fetchall()
    submissions = [serialize_submission(r) for r in sub_rows]

    # Attach reactions & comments to every submission
    cur_uid = None
    if current_username:
        u_row = conn.execute(
            "SELECT id FROM users WHERE username = ?", (current_username,)
        ).fetchone()
        if u_row:
            cur_uid = u_row["id"]

    rx_rows = conn.execute(
        "SELECT submission_id, user_id, emoji FROM reactions"
    ).fetchall()
    rx_counts = {}
    my_rx = {}
    for rx in rx_rows:
        sid = rx["submission_id"]
        em = rx["emoji"]
        rx_counts.setdefault(sid, {})
        rx_counts[sid][em] = rx_counts[sid].get(em, 0) + 1
        if cur_uid and rx["user_id"] == cur_uid:
            my_rx.setdefault(sid, []).append(em)

    cm_rows = conn.execute(
        """SELECT c.id, c.submission_id, c.body, c.created_at, u.username, u.avatar_emoji
           FROM comments c JOIN users u ON c.user_id = u.id
           ORDER BY c.created_at ASC"""
    ).fetchall()
    cm_by_sub = {}
    for cm in cm_rows:
        cm_by_sub.setdefault(cm["submission_id"], []).append(dict(cm))

    for s in submissions:
        s["reactions"] = rx_counts.get(s["id"], {})
        s["my_reactions"] = my_rx.get(s["id"], [])
        s["comments"] = cm_by_sub.get(s["id"], [])

    # Pick of the Day per division (highest total_points in last 24h; fallback to highest overall in division)
    def get_potd(div):
        row = conn.execute(
            """SELECT s.*, u.username, u.avatar_emoji, u.age, u.age_bracket, u.streak_days
               FROM submissions s
               JOIN users u ON s.user_id = u.id
               WHERE s.division = ? AND s.created_at >= ?
               ORDER BY s.total_points DESC, s.created_at DESC
               LIMIT 1""",
            (div, day_ago),
        ).fetchone()
        if not row:
            row = conn.execute(
                """SELECT s.*, u.username, u.avatar_emoji, u.age, u.age_bracket, u.streak_days
                   FROM submissions s
                   JOIN users u ON s.user_id = u.id
                   WHERE s.division = ?
                   ORDER BY s.total_points DESC
                   LIMIT 1""",
                (div,),
            ).fetchone()
        return serialize_submission(row) if row else None

    pick_of_the_day = get_potd("poop")
    pick_of_the_day_fart = get_potd("fart")

    # Weekly Leaderboard (overall + per-division + age bracket)
    weekly_rows = conn.execute(
        """SELECT
               u.id,
               u.username,
               u.avatar_emoji,
               u.age,
               u.age_bracket,
               u.streak_days,
               u.bonus_points,
               COUNT(s.id) AS weekly_uploads,
               COALESCE(SUM(s.total_points), 0) AS submission_points,
               COALESCE(SUM(CASE WHEN s.division = 'poop' THEN s.total_points ELSE 0 END), 0) AS poop_points,
               COALESCE(SUM(CASE WHEN s.division = 'fart' THEN s.total_points ELSE 0 END), 0) AS fart_points,
               COALESCE(SUM(CASE WHEN s.division = 'poop' THEN 1 ELSE 0 END), 0) AS poop_uploads,
               COALESCE(SUM(CASE WHEN s.division = 'fart' THEN 1 ELSE 0 END), 0) AS fart_uploads,
               COALESCE(MAX(s.total_points), 0) AS best_single_score,
               (COALESCE(SUM(s.total_points), 0) + u.bonus_points) AS total_weekly_points
           FROM users u
           LEFT JOIN submissions s
               ON s.user_id = u.id AND s.created_at >= ?
           GROUP BY u.id
           ORDER BY total_weekly_points DESC, best_single_score DESC""",
        (week_ago,),
    ).fetchall()

    leaderboard = []
    for idx, r in enumerate(weekly_rows):
        entry = dict(r)
        entry["rank"] = idx + 1
        badges = conn.execute(
            "SELECT badge_key, badge_name, badge_emoji, points_awarded FROM badges WHERE user_id = ?",
            (r["id"],),
        ).fetchall()
        entry["badges"] = [dict(b) for b in badges]
        leaderboard.append(entry)

    # Current user's votes (so UI can highlight already-voted items)
    user_votes = {}
    if current_username:
        u = conn.execute(
            "SELECT id FROM users WHERE username = ?", (current_username,)
        ).fetchone()
        if u:
            vrows = conn.execute(
                "SELECT submission_id, vote_type FROM votes WHERE voter_user_id = ?",
                (u["id"],),
            ).fetchall()
            for vr in vrows:
                user_votes.setdefault(str(vr["submission_id"]), []).append(
                    vr["vote_type"]
                )

    # Time until weekly reset (next Monday 00:00)
    days_ahead = (7 - now.weekday()) % 7
    if days_ahead == 0:
        days_ahead = 7
    next_monday = (now + timedelta(days=days_ahead)).replace(
        hour=0, minute=0, second=0, microsecond=0
    )
    seconds_to_reset = int((next_monday - now).total_seconds())

    # Weekly Bracket Champions (#1 in each adult age bracket)
    bracket_champions = {}
    for bkey in ("rookie", "prime", "veteran", "senior"):
        for entry in leaderboard:
            if entry.get("age_bracket") == bkey:
                bracket_champions[bkey] = entry
                break

    # Fuel Analytics (average AI score & count per fuel tag)
    fuel_agg = {}
    for sub in submissions:
        for tag in sub.get("fuel_tags", []):
            entry = fuel_agg.setdefault(tag, {"tag": tag, "count": 0, "sum_ai": 0, "sum_total": 0})
            entry["count"] += 1
            entry["sum_ai"] += sub.get("ai_total_score", 0)
            entry["sum_total"] += sub.get("total_points", 0)
    fuel_stats = sorted(
        [
            {
                "tag": v["tag"],
                "count": v["count"],
                "avg_ai": round(v["sum_ai"] / v["count"], 1),
                "avg_total": round(v["sum_total"] / v["count"], 1),
            }
            for v in fuel_agg.values()
        ],
        key=lambda x: x["avg_total"],
        reverse=True,
    )

    # Hall of Fame (past crowned weekly champions)
    hof_rows = conn.execute(
        "SELECT * FROM weekly_champions ORDER BY id DESC LIMIT 20"
    ).fetchall()
    hall_of_fame = [dict(r) for r in hof_rows]

    return {
        "pick_of_the_day": pick_of_the_day,
        "picks_of_the_day": {
            "poop": pick_of_the_day,
            "fart": pick_of_the_day_fart,
        },
        "weekly_leader": leaderboard[0] if leaderboard else None,
        "bracket_champions": bracket_champions,
        "leaderboard": leaderboard,
        "hall_of_fame": hall_of_fame,
        "fuel_stats": fuel_stats,
        "submissions": submissions,
        "user_votes": user_votes,
        "seconds_to_weekly_reset": seconds_to_reset,
        "settings": {
            "ai_mode": settings["ai_mode"],
            "ollama_url": settings["ollama_url"],
            "ollama_model": settings["ollama_model"],
            "rubric": settings["rubric"],
            "fart_rubric": settings["fart_rubric"],
            "points": {
                "upvote": int(settings["points_upvote"]),
                "golden_plunger": int(settings["points_golden_plunger"]),
                "early_bird": int(settings["points_early_bird"]),
                "midnight_drop": int(settings["points_midnight_drop"]),
                "company_time": int(settings["points_company_time"]),
                "streak_per_day": int(settings["points_streak_per_day"]),
                "pick_of_day": int(settings["points_pick_of_day"]),
                "weekly_champion": int(settings["points_weekly_champion"]),
            },
        },
    }


class ThroneRankHandler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        sys.stderr.write(f"[The Royal Flush] {self.address_string()} - {fmt % args}\n")

    def _send_json(self, data, status=200):
        body = json.dumps(data).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _read_json(self):
        length = int(self.headers.get("Content-Length", "0"))
        if length > 20 * 1024 * 1024:
            raise ValueError("Payload too large (max 20 MB)")
        raw = self.rfile.read(length)
        return json.loads(raw.decode("utf-8"))

    def _serve_file(self, filepath):
        if not os.path.isfile(filepath):
            self.send_error(404, "File not found")
            return
        mime, _ = mimetypes.guess_type(filepath)
        if not mime:
            mime = "application/octet-stream"
        with open(filepath, "rb") as f:
            data = f.read()
        self.send_response(200)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path

        if path == "/health":
            self._send_json({"status": "ok", "app": "The Royal Flush"})
            return

        if path == "/api/state":
            qs = parse_qs(parsed.query)
            username = qs.get("username", [None])[0]
            conn = get_conn()
            try:
                payload = build_state_payload(conn, username)
                self._send_json(payload)
            finally:
                conn.close()
            return

        if path == "/api/ollama/test":
            if not self._require_admin():
                return
            conn = get_conn()
            try:
                settings = get_settings(conn)
            finally:
                conn.close()
            result = test_ollama_connection(
                settings["ollama_url"], settings["ollama_model"]
            )
            self._send_json(result)
            return

        if path == "/api/admin/users":
            if not self._require_admin():
                return
            conn = get_conn()
            try:
                rows = conn.execute(
                    """SELECT
                           u.id,
                           u.username,
                           u.avatar_emoji,
                           u.age,
                           u.age_bracket,
                           u.streak_days,
                           u.bonus_points,
                           u.last_upload_date,
                           u.created_at,
                           (SELECT COUNT(*) FROM submissions s WHERE s.user_id = u.id) AS total_uploads,
                           (SELECT COUNT(*) FROM submissions s WHERE s.user_id = u.id AND s.division = 'poop') AS poop_uploads,
                           (SELECT COUNT(*) FROM submissions s WHERE s.user_id = u.id AND s.division = 'fart') AS fart_uploads,
                           (SELECT COALESCE(SUM(s.total_points), 0) FROM submissions s WHERE s.user_id = u.id) AS submission_points,
                           (SELECT COUNT(*) FROM votes v WHERE v.voter_user_id = u.id) AS votes_cast,
                           (SELECT COUNT(*) FROM badges b WHERE b.user_id = u.id) AS medals_count
                       FROM users u
                       ORDER BY u.created_at DESC"""
                ).fetchall()
                users = []
                for r in rows:
                    d = dict(r)
                    d["total_points"] = int(d["submission_points"] or 0) + int(d["bonus_points"] or 0)
                    users.append(d)
                self._send_json({"users": users})
            finally:
                conn.close()
            return

        if path == "/api/battle":
            qs = parse_qs(parsed.query)
            div = qs.get("division", ["all"])[0]
            conn = get_conn()
            try:
                if div in ("poop", "fart"):
                    rows = conn.execute(
                        """SELECT s.*, u.username, u.avatar_emoji, u.age, u.age_bracket, u.streak_days
                           FROM submissions s JOIN users u ON s.user_id = u.id
                           WHERE s.division = ?""",
                        (div,),
                    ).fetchall()
                else:
                    # Pick a division that has at least 2 entries so matchups are fair (same division)
                    poop_rows = conn.execute(
                        """SELECT s.*, u.username, u.avatar_emoji, u.age, u.age_bracket, u.streak_days
                           FROM submissions s JOIN users u ON s.user_id = u.id
                           WHERE s.division = 'poop'"""
                    ).fetchall()
                    fart_rows = conn.execute(
                        """SELECT s.*, u.username, u.avatar_emoji, u.age, u.age_bracket, u.streak_days
                           FROM submissions s JOIN users u ON s.user_id = u.id
                           WHERE s.division = 'fart'"""
                    ).fetchall()
                    pools = [p for p in (poop_rows, fart_rows) if len(p) >= 2]
                    rows = random.choice(pools) if pools else poop_rows + fart_rows

                if len(rows) < 2:
                    self._send_json({"pair": [], "error": "Need at least 2 submissions in this division to battle!"})
                    return
                pair = random.sample(rows, 2)
                self._send_json({"pair": [serialize_submission(r) for r in pair]})
            finally:
                conn.close()
            return

        if path.startswith("/uploads/"):
            fname = os.path.basename(path)
            self._serve_file(os.path.join(UPLOADS_DIR, fname))
            return

        if path == "/" or path == "/index.html":
            self._serve_file(os.path.join(STATIC_DIR, "index.html"))
            return

        if path.startswith("/static/"):
            rel = path[len("/static/") :]
            safe = os.path.normpath(os.path.join(STATIC_DIR, rel))
            if safe.startswith(STATIC_DIR):
                self._serve_file(safe)
                return

        self.send_error(404, "Not found")

    def do_POST(self):
        parsed = urlparse(self.path)
        path = parsed.path

        try:
            body = self._read_json()
        except Exception as e:
            self._send_json({"error": f"Invalid JSON: {e}"}, status=400)
            return

        if path == "/api/submissions":
            self._handle_create_submission(body)
            return

        if path == "/api/vote":
            self._handle_vote(body)
            return

        if path == "/api/settings":
            self._handle_update_settings(body)
            return

        if path == "/api/profile":
            self._handle_update_profile(body)
            return

        if path == "/api/battle/vote":
            self._handle_battle_vote(body)
            return

        if path == "/api/admin/login":
            self._handle_admin_login(body)
            return

        if path == "/api/admin/logout":
            tok = self.headers.get("X-Admin-Token", "")
            ADMIN_TOKENS.discard(tok)
            self._send_json({"ok": True})
            return

        if path == "/api/admin/delete-submission":
            self._handle_admin_delete_submission(body)
            return

        if path == "/api/admin/change-password":
            self._handle_admin_change_password(body)
            return

        if path == "/api/admin/reset-competition":
            self._handle_admin_reset_competition(body)
            return

        if path == "/api/admin/restore-demo":
            self._handle_admin_restore_demo()
            return

        if path == "/api/admin/delete-user":
            self._handle_admin_delete_user(body)
            return

        if path == "/api/report":
            self._handle_report_submission(body)
            return

        if path == "/api/admin/clear-reports":
            self._handle_admin_clear_reports(body)
            return

        if path == "/api/admin/crown-weekly":
            self._handle_admin_crown_weekly()
            return

        if path == "/api/react":
            self._handle_react(body)
            return

        if path == "/api/comment":
            self._handle_comment(body)
            return

        if path == "/api/admin/delete-comment":
            self._handle_admin_delete_comment(body)
            return

        self._send_json({"error": "Endpoint not found"}, status=404)

    def _is_admin(self):
        tok = self.headers.get("X-Admin-Token", "")
        return bool(tok) and tok in ADMIN_TOKENS

    def _require_admin(self):
        if not self._is_admin():
            self._send_json({"error": "Admin privileges required"}, status=403)
            return False
        return True

    def _handle_admin_login(self, body):
        pw = str(body.get("password") or "")
        conn = get_conn()
        try:
            settings = get_settings(conn)
            expected = settings.get("admin_password", "royal123")
        finally:
            conn.close()
        if pw != expected:
            self._send_json({"error": "Incorrect admin password"}, status=401)
            return
        token = uuid.uuid4().hex
        ADMIN_TOKENS.add(token)
        self._send_json({"ok": True, "token": token})

    def _handle_admin_change_password(self, body):
        if not self._require_admin():
            return
        new_pw = str(body.get("new_password") or "").strip()
        if len(new_pw) < 4:
            self._send_json({"error": "Password must be at least 4 characters"}, status=400)
            return
        conn = get_conn()
        try:
            conn.execute(
                "INSERT OR REPLACE INTO settings (key, value) VALUES ('admin_password', ?)",
                (new_pw,),
            )
            conn.commit()
        finally:
            conn.close()
        self._send_json({"ok": True})

    def _handle_admin_delete_submission(self, body):
        if not self._require_admin():
            return
        sub_id = body.get("submission_id")
        if not sub_id:
            self._send_json({"error": "submission_id is required"}, status=400)
            return
        conn = get_conn()
        try:
            row = conn.execute(
                "SELECT id, image_path FROM submissions WHERE id = ?", (sub_id,)
            ).fetchone()
            if not row:
                self._send_json({"error": "Submission not found"}, status=404)
                return
            img_path = row["image_path"] or ""
            conn.execute("DELETE FROM submissions WHERE id = ?", (sub_id,))
            conn.commit()
        finally:
            conn.close()

        # Remove uploaded file from disk if it's a user upload
        fname = os.path.basename(img_path)
        if fname.startswith(("upload_", "fart_")):
            full = os.path.join(UPLOADS_DIR, fname)
            if os.path.isfile(full):
                try:
                    os.remove(full)
                except OSError:
                    pass
        self._send_json({"ok": True, "deleted_id": sub_id})

    def _handle_admin_reset_competition(self, body):
        if not self._require_admin():
            return
        conn = get_conn()
        try:
            conn.executescript(
                """
                DELETE FROM reactions;
                DELETE FROM comments;
                DELETE FROM votes;
                DELETE FROM badges;
                DELETE FROM submissions;
                DELETE FROM users;
                DELETE FROM weekly_champions;
                INSERT OR REPLACE INTO settings (key, value) VALUES ('seed_disabled', '1');
                """
            )
            conn.commit()
        finally:
            conn.close()

        # Wipe uploaded user files from disk (keep demo assets untouched)
        if os.path.isdir(UPLOADS_DIR):
            for fname in os.listdir(UPLOADS_DIR):
                if fname.startswith(("upload_", "fart_")):
                    try:
                        os.remove(os.path.join(UPLOADS_DIR, fname))
                    except OSError:
                        pass
        self._send_json({"ok": True})

    def _handle_admin_restore_demo(self):
        if not self._require_admin():
            return
        from db import seed_demo_ages, seed_demo_data, seed_demo_farts, seed_demo_fuel
        conn = get_conn()
        try:
            conn.execute(
                "INSERT OR REPLACE INTO settings (key, value) VALUES ('seed_disabled', '0')"
            )
            conn.commit()
            seed_demo_data(conn)
            seed_demo_farts(conn)
            seed_demo_ages(conn)
            seed_demo_fuel(conn)
        finally:
            conn.close()
        self._send_json({"ok": True})

    def _handle_admin_delete_user(self, body):
        if not self._require_admin():
            return
        user_id = body.get("user_id")
        if not user_id:
            self._send_json({"error": "user_id is required"}, status=400)
            return
        conn = get_conn()
        try:
            sub_rows = conn.execute(
                "SELECT image_path FROM submissions WHERE user_id = ?", (user_id,)
            ).fetchall()
            conn.execute("DELETE FROM votes WHERE voter_user_id = ?", (user_id,))
            conn.execute("DELETE FROM badges WHERE user_id = ?", (user_id,))
            conn.execute("DELETE FROM submissions WHERE user_id = ?", (user_id,))
            conn.execute("DELETE FROM users WHERE id = ?", (user_id,))
            conn.commit()
        finally:
            conn.close()

        for r in sub_rows:
            fname = os.path.basename(r["image_path"] or "")
            if fname.startswith(("upload_", "fart_")):
                full = os.path.join(UPLOADS_DIR, fname)
                if os.path.isfile(full):
                    try:
                        os.remove(full)
                    except OSError:
                        pass
        self._send_json({"ok": True, "deleted_user_id": user_id})

    def _handle_battle_vote(self, body):
        winner_id = body.get("winner_id")
        loser_id = body.get("loser_id")
        if not winner_id or not loser_id or winner_id == loser_id:
            self._send_json({"error": "Invalid battle matchup"}, status=400)
            return
        conn = get_conn()
        try:
            w = conn.execute("SELECT * FROM submissions WHERE id = ?", (winner_id,)).fetchone()
            l = conn.execute("SELECT * FROM submissions WHERE id = ?", (loser_id,)).fetchone()
            if not w or not l:
                self._send_json({"error": "Submission not found"}, status=404)
                return

            rw = int(w["elo_rating"] or 1200)
            rl = int(l["elo_rating"] or 1200)
            expected_w = 1.0 / (1.0 + 10 ** ((rl - rw) / 400.0))
            delta = max(6, int(round(24 * (1.0 - expected_w))))
            new_rw = rw + delta
            new_rl = max(800, rl - delta)

            conn.execute(
                """UPDATE submissions
                   SET elo_rating = ?, battle_wins = battle_wins + 1, total_points = total_points + 3
                   WHERE id = ?""",
                (new_rw, winner_id),
            )
            conn.execute(
                """UPDATE submissions
                   SET elo_rating = ?, battle_losses = battle_losses + 1
                   WHERE id = ?""",
                (new_rl, loser_id),
            )
            if int(w["battle_wins"] or 0) + 1 >= 3:
                award_badge(
                    conn, w["user_id"], "arena_gladiator", "Arena Gladiator", "⚔️", 15
                )
            conn.commit()
            self._send_json({
                "ok": True,
                "winner_id": winner_id,
                "winner_new_elo": new_rw,
                "loser_new_elo": new_rl,
                "elo_delta": delta,
                "bonus_points": 3,
            })
        finally:
            conn.close()

    def _check_player_auth(self, conn, username):
        """If username has a PIN set, verify X-Player-Token matches that user."""
        row = conn.execute(
            "SELECT pin_hash FROM users WHERE username = ?", (username,)
        ).fetchone()
        if not row or not row["pin_hash"]:
            return True
        tok = self.headers.get("X-Player-Token", "")
        if tok and PLAYER_TOKENS.get(tok) == username:
            return True
        self._send_json(
            {"error": f"'{username}' is PIN-protected. Open your Profile and enter your PIN to sign in."},
            status=401,
        )
        return False

    def _handle_update_profile(self, body):
        username = (body.get("username") or "").strip()[:24]
        avatar_emoji = (body.get("avatar_emoji") or "🚽").strip()[:4]
        age = body.get("age")
        pin = str(body.get("pin") or "").strip()
        if not username:
            self._send_json({"error": "Username is required"}, status=400)
            return
        if age not in (None, ""):
            try:
                if int(age) < 18:
                    self._send_json({"error": "Players must be 18+ to join an age bracket"}, status=400)
                    return
            except Exception:
                self._send_json({"error": "Invalid age"}, status=400)
                return
        if pin and len(pin) < 4:
            self._send_json({"error": "PIN / Password must be at least 4 characters"}, status=400)
            return

        conn = get_conn()
        try:
            existing = conn.execute(
                "SELECT * FROM users WHERE username = ?", (username,)
            ).fetchone()
            if existing and existing["pin_hash"]:
                # Existing PIN-protected user: require valid PIN or active token
                tok = self.headers.get("X-Player-Token", "")
                if PLAYER_TOKENS.get(tok) != username:
                    if not pin or not verify_pin(pin, existing["pin_hash"]):
                        self._send_json(
                            {"error": "This username is PIN-protected. Enter the correct PIN to sign in."},
                            status=401,
                        )
                        return

            user = get_or_create_user(conn, username, avatar_emoji, age=age)
            # Set PIN if newly provided on an unprotected account
            if pin and not user.get("pin_hash"):
                conn.execute(
                    "UPDATE users SET pin_hash = ? WHERE id = ?",
                    (hash_pin(pin), user["id"]),
                )
                conn.commit()
                user["has_pin"] = True
            else:
                user["has_pin"] = bool(user.get("pin_hash"))
            user.pop("pin_hash", None)

            player_token = secrets.token_hex(16)
            PLAYER_TOKENS[player_token] = username
            self._send_json({"ok": True, "user": user, "player_token": player_token})
        finally:
            conn.close()

    def _handle_report_submission(self, body):
        sub_id = body.get("submission_id")
        if not sub_id:
            self._send_json({"error": "submission_id is required"}, status=400)
            return
        conn = get_conn()
        try:
            cur = conn.execute(
                "UPDATE submissions SET report_count = report_count + 1 WHERE id = ?",
                (sub_id,),
            )
            conn.commit()
            if cur.rowcount == 0:
                self._send_json({"error": "Submission not found"}, status=404)
                return
            self._send_json({"ok": True})
        finally:
            conn.close()

    def _handle_admin_clear_reports(self, body):
        if not self._require_admin():
            return
        sub_id = body.get("submission_id")
        conn = get_conn()
        try:
            conn.execute("UPDATE submissions SET report_count = 0 WHERE id = ?", (sub_id,))
            conn.commit()
        finally:
            conn.close()
        self._send_json({"ok": True})

    def _handle_admin_crown_weekly(self):
        if not self._require_admin():
            return
        conn = get_conn()
        try:
            state = build_state_payload(conn)
            leader = state.get("weekly_leader")
            if not leader:
                self._send_json({"error": "No players on the leaderboard to crown yet!"}, status=400)
                return
            now = datetime.now()
            week_label = f"Week {now.isocalendar()[1]}, {now.year}"
            potd = state.get("pick_of_the_day")
            potd_title = potd["title"] if potd else ""
            conn.execute(
                """INSERT INTO weekly_champions (week_label, username, avatar_emoji, total_points, potd_title, crowned_at)
                   VALUES (?, ?, ?, ?, ?, ?)""",
                (
                    week_label,
                    leader["username"],
                    leader["avatar_emoji"],
                    leader["total_weekly_points"],
                    potd_title,
                    now.isoformat(),
                ),
            )
            award_badge(
                conn,
                leader["id"],
                "weekly_champion",
                "Weekly Champion",
                "👑",
                100,
            )
            conn.commit()
            self._send_json({"ok": True, "champion": leader["username"], "week_label": week_label})
        finally:
            conn.close()

    def _handle_react(self, body):
        sub_id = body.get("submission_id")
        username = (body.get("username") or "").strip()
        emoji = str(body.get("emoji") or "").strip()
        if emoji not in ("🔥", "😂", "💀", "🤢", "🫡"):
            self._send_json({"error": "Invalid reaction emoji"}, status=400)
            return
        if not username:
            self._send_json({"error": "Set your username first"}, status=400)
            return
        conn = get_conn()
        try:
            if not self._check_player_auth(conn, username):
                return
            user = get_or_create_user(conn, username)
            existing = conn.execute(
                "SELECT id FROM reactions WHERE submission_id = ? AND user_id = ? AND emoji = ?",
                (sub_id, user["id"], emoji),
            ).fetchone()
            if existing:
                conn.execute("DELETE FROM reactions WHERE id = ?", (existing["id"],))
                toggled_on = False
            else:
                conn.execute(
                    "INSERT INTO reactions (submission_id, user_id, emoji, created_at) VALUES (?, ?, ?, ?)",
                    (sub_id, user["id"], emoji, datetime.now().isoformat()),
                )
                toggled_on = True
            conn.commit()
            self._send_json({"ok": True, "active": toggled_on})
        finally:
            conn.close()

    def _handle_comment(self, body):
        sub_id = body.get("submission_id")
        username = (body.get("username") or "").strip()
        text = str(body.get("body") or "").strip()[:220]
        if not username:
            self._send_json({"error": "Set your username first"}, status=400)
            return
        if not text:
            self._send_json({"error": "Comment cannot be empty"}, status=400)
            return
        conn = get_conn()
        try:
            if not self._check_player_auth(conn, username):
                return
            user = get_or_create_user(conn, username)
            cur = conn.execute(
                "INSERT INTO comments (submission_id, user_id, body, created_at) VALUES (?, ?, ?, ?)",
                (sub_id, user["id"], text, datetime.now().isoformat()),
            )
            conn.commit()
            self._send_json({"ok": True, "comment_id": cur.lastrowid}, status=201)
        finally:
            conn.close()

    def _handle_admin_delete_comment(self, body):
        if not self._require_admin():
            return
        cid = body.get("comment_id")
        conn = get_conn()
        try:
            conn.execute("DELETE FROM comments WHERE id = ?", (cid,))
            conn.commit()
        finally:
            conn.close()
        self._send_json({"ok": True})

    def _handle_create_submission(self, body):
        username = (body.get("username") or "").strip()
        avatar_emoji = (body.get("avatar_emoji") or "🚽").strip()[:4]
        title = (body.get("title") or "").strip()[:80]
        caption = (body.get("caption") or "").strip()[:240]
        division = "fart" if body.get("division") == "fart" else "poop"
        media_type = "audio" if division == "fart" else "image"
        recorded_live = bool(body.get("recorded_live", False))
        duration_sec = float(body.get("duration_sec") or 0.0)
        on_company_time = bool(body.get("on_company_time", False))
        judge_persona = str(body.get("judge_persona") or "sports").strip().lower()
        allowed_personas = {
            "ramsay", "attenborough", "sports", "art_critic",
            "karen", "grandma", "cowboy", "alien", "pirate", "noir",
        }
        if judge_persona not in allowed_personas:
            judge_persona = "sports"
        raw_fuel = body.get("fuel_tags") or []
        allowed_fuel = {
            "coffee", "tacos", "beans", "broccoli", "garlic", "eggs",
            "kebab", "dairy", "salad", "beer", "spicy", "cheese",
        }
        fuel_tags = [str(f) for f in raw_fuel if str(f) in allowed_fuel][:6]
        lang = str(body.get("lang") or "en").strip().lower()[:5]
        media_data_url = (
            body.get("audio_data_url") if division == "fart" else body.get("image_data_url")
        ) or ""

        if not username:
            self._send_json({"error": "Username is required"}, status=400)
            return
        if not title:
            self._send_json({"error": "Title is required"}, status=400)
            return
        if not media_data_url or "," not in media_data_url:
            msg = "Audio recording or file is required" if division == "fart" else "Image upload is required"
            self._send_json({"error": msg}, status=400)
            return

        header, b64_part = media_data_url.split(",", 1)
        if division == "fart":
            ext = ".webm"
            if "audio/wav" in header or "audio/wave" in header:
                ext = ".wav"
            elif "audio/mpeg" in header or "audio/mp3" in header:
                ext = ".mp3"
            elif "audio/ogg" in header:
                ext = ".ogg"
            elif "audio/mp4" in header or "audio/m4a" in header or "audio/aac" in header:
                ext = ".m4a"
        else:
            ext = ".jpg"
            if "image/png" in header:
                ext = ".png"
            elif "image/webp" in header:
                ext = ".webp"
            elif "image/gif" in header:
                ext = ".gif"

        try:
            media_bytes = base64.b64decode(b64_part)
        except Exception:
            self._send_json({"error": "Could not decode uploaded media"}, status=400)
            return

        prefix = "fart_" if division == "fart" else "upload_"
        filename = f"{prefix}{uuid.uuid4().hex[:12]}{ext}"
        filepath = os.path.join(UPLOADS_DIR, filename)
        with open(filepath, "wb") as f:
            f.write(media_bytes)

        conn = get_conn()
        try:
            if not self._check_player_auth(conn, username):
                return
            settings = get_settings(conn)
            active_rubric = settings["fart_rubric"] if division == "fart" else settings["rubric"]
            user = get_or_create_user(conn, username, avatar_emoji, age=body.get("age"))
            now = datetime.now()

            # 1. Run AI Judge
            try:
                ai_result = judge_submission(
                    media_bytes,
                    active_rubric,
                    title,
                    caption,
                    settings,
                    lang=lang,
                    division=division,
                    duration_sec=duration_sec,
                    persona=judge_persona,
                )
            except Exception as e:
                self._send_json({"error": str(e)}, status=502)
                return

            # 2. Timing, Streak & Poker Combo bonuses
            timing_pts, timing_labels = compute_timing_bonuses(
                now, on_company_time, settings
            )
            if division == "fart" and recorded_live:
                timing_pts += 5
                timing_labels.append("🎙️ Live Mic (+5)")
            if user.get("age_bracket") == "senior":
                timing_pts += 5
                timing_labels.append("👑 Senior Wisdom (+5)")
            in_the_wild = division == "poop" and bool(ai_result.get("out_in_the_wild", False))
            if in_the_wild:
                timing_pts += 10
                timing_labels.append("🏕️ Out in the Wild (+10)")

            new_streak, streak_pts = update_user_streak(conn, user, now, settings)

            # Poker Combos: Check if user already logged the OTHER division today
            other_div = "poop" if division == "fart" else "fart"
            today_prefix = now.strftime("%Y-%m-%d")
            has_other_today = conn.execute(
                """SELECT COUNT(*) FROM submissions
                   WHERE user_id = ? AND division = ? AND created_at LIKE ?""",
                (user["id"], other_div, today_prefix + "%"),
            ).fetchone()[0] > 0

            combo_hit = None
            if has_other_today:
                if new_streak >= 5:
                    timing_pts += 50
                    timing_labels.append("👑 ROYAL FLUSH COMBO (+50)")
                    combo_hit = "royal_flush"
                else:
                    timing_pts += 15
                    timing_labels.append("🃏 Full House Combo (+15)")
                    combo_hit = "full_house"

            total_points = ai_result["total_score"] + timing_pts + streak_pts

            cur = conn.execute(
                """INSERT INTO submissions (
                    user_id, division, media_type, judge_persona, fuel_tags, title, caption, image_path,
                    is_demo_svg, on_company_time, ai_engine, ai_bristol_type, ai_scores_json,
                    ai_total_score, ai_commentary, ai_title_award, timing_bonus_points,
                    timing_bonus_labels, streak_bonus_points, upvotes, golden_plungers,
                    total_points, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?)""",
                (
                    user["id"],
                    division,
                    media_type,
                    judge_persona,
                    json.dumps(fuel_tags),
                    title,
                    caption,
                    f"/uploads/{filename}",
                    1 if on_company_time else 0,
                    ai_result["engine"],
                    ai_result["bristol_type"],
                    json.dumps(ai_result["scores"]),
                    ai_result["total_score"],
                    ai_result["commentary"],
                    ai_result["title_award"],
                    timing_pts,
                    json.dumps(timing_labels),
                    streak_pts,
                    total_points,
                    now.isoformat(),
                ),
            )
            sub_id = cur.lastrowid

            # 3. Check & award badges (30-medal system)
            new_badges = []

            def try_badge(bkey, bname, bemoji, pts):
                b = award_badge(conn, user["id"], bkey, bname, bemoji, pts)
                if b:
                    new_badges.append(b)

            # Milestones & Streaks
            try_badge("first_drop", "First Flush", "👶", 5)
            if new_streak >= 3:
                try_badge("streak_3", "3-Day Streak", "🔥", 20)
            if new_streak >= 7:
                try_badge("streak_7", "7-Day Iron Bowel", "🌋", 35)
            if new_streak >= 30:
                try_badge("streak_30", "Porcelain Immortal", "💎", 100)

            today_count = conn.execute(
                "SELECT COUNT(*) FROM submissions WHERE user_id = ? AND created_at LIKE ?",
                (user["id"], today_prefix + "%"),
            ).fetchone()[0]
            if today_count >= 3:
                try_badge("hat_trick", "Daily Hat Trick", "🎩", 20)

            total_user_subs = conn.execute(
                "SELECT COUNT(*) FROM submissions WHERE user_id = ?",
                (user["id"],),
            ).fetchone()[0]
            if total_user_subs >= 10:
                try_badge("veteran_logger", "Throne Regular", "📚", 20)
            if total_user_subs >= 25:
                try_badge("grand_collector", "Throne Legend", "🏰", 40)

            # Dual Threat (3+ Throne AND 3+ Wind)
            poop_total = conn.execute(
                "SELECT COUNT(*) FROM submissions WHERE user_id = ? AND division = 'poop'",
                (user["id"],),
            ).fetchone()[0]
            fart_total = conn.execute(
                "SELECT COUNT(*) FROM submissions WHERE user_id = ? AND division = 'fart'",
                (user["id"],),
            ).fetchone()[0]
            if poop_total >= 3 and fart_total >= 3:
                try_badge("dual_threat", "Dual Threat", "☯️", 20)

            # All 4 Judge Personas tried
            distinct_personas = conn.execute(
                "SELECT COUNT(DISTINCT judge_persona) FROM submissions WHERE user_id = ?",
                (user["id"],),
            ).fetchone()[0]
            if distinct_personas >= 4:
                try_badge("judge_collector", "The Four Horsemen", "🎭", 25)

            # Poker Combos
            if combo_hit == "royal_flush":
                try_badge("royal_flush_combo", "ROYAL FLUSH", "👑", 50)
            elif combo_hit == "full_house":
                try_badge("full_house_combo", "Full House", "🃏", 15)

            # Score & Division Excellence
            if total_points >= 100:
                try_badge("century_club", "The Century Club", "💯", 25)
            if ai_result["total_score"] >= 95:
                try_badge("perfect_score", "The Chosen One", "🌟", 50)

            if division == "poop":
                if ai_result["bristol_type"] == 4 and ai_result["scores"].get("bristol_scale", 0) >= 18:
                    try_badge("type4_purist", "Type 4 Purist", "🎯", 15)
                if ai_result["bristol_type"] in (6, 7):
                    try_badge("splash_zone", "Splash Zone", "🌊", 15)
                if ai_result["bristol_type"] in (1, 2):
                    try_badge("diamond_hard", "The Pebble King", "🪨", 15)
                if ai_result["scores"].get("artistic_composition", 0) >= 14:
                    try_badge("michelangelo", "The Michelangelo", "🎨", 15)
                if ai_result["scores"].get("volume_mass", 0) >= 18:
                    try_badge("heavyweight", "Heavyweight Champ", "🏋️", 15)
                if ai_result["scores"].get("structural_integrity", 0) >= 14:
                    try_badge("structural_titan", "Structural Engineer", "🏗️", 15)
                if ai_result["scores"].get("x_factor", 0) >= 14:
                    try_badge("x_factor_god", "Main Character Aura", "✨", 15)
            else:
                if ai_result["scores"].get("resonance_bass", 0) >= 17:
                    try_badge("brass_section", "Brass Section", "🎺", 15)
                if ai_result["scores"].get("musicality_pitch", 0) >= 18:
                    try_badge("maestro_pitch", "Wind Maestro", "🎻", 15)
                if ai_result["scores"].get("duration_sustain", 0) >= 18:
                    try_badge("endurance_lung", "Marathon Toot", "⏱️", 15)
                if ai_result["scores"].get("acoustic_clarity", 0) >= 14:
                    try_badge("acoustic_gold", "Studio Quality", "🎧", 15)
                if ai_result["scores"].get("comedic_timing", 0) >= 14:
                    try_badge("comedy_gold", "Stand-Up Legend", "🤡", 15)
                if recorded_live:
                    try_badge("live_mic", "Live Mic Legend", "🎤", 10)
                if "cheese" in fuel_tags:
                    try_badge("lactose_gambler", "Lactose Gambler", "🧀", 10)

            # Timing, Day-of-Week, Location & Company Time
            if on_company_time:
                try_badge("paid_to_poop", "Boss Makes a Dollar", "💼", 10)
            if in_the_wild:
                try_badge("call_of_the_wild", "Call of the Wild", "🏕️", 15)
            if 5 <= now.hour < 8:
                try_badge("early_riser", "Early Bird Champion", "🌅", 10)
            if 0 <= now.hour < 3:
                try_badge("midnight_owl", "Midnight Phantom", "🌙", 10)
            if 12 <= now.hour < 14:
                try_badge("lunch_break", "Lunch Break Bandit", "🥪", 10)
            if 20 <= now.hour < 23:
                try_badge("dinner_digest", "Post-Dinner Digestif", "🍽️", 10)
            if now.weekday() in (5, 6):
                try_badge("weekend_warrior", "Weekend Warrior", "🎉", 15)
            if now.weekday() == 0 and now.hour < 10:
                try_badge("monday_survivor", "Monday Survivor", "😵", 15)
            if now.weekday() == 4 and 12 <= now.hour < 18:
                try_badge("friday_feeling", "TGIF Flush", "🕺", 15)

            # Judge Personas
            if judge_persona == "ramsay" and ai_result["total_score"] >= 80:
                try_badge("survived_ramsay", "Survived Chef Ramsay", "👨‍🍳", 15)
            if judge_persona == "attenborough":
                try_badge("nature_doc", "National Geographic", "🎙️", 15)
            if judge_persona == "art_critic" and ai_result["total_score"] >= 80:
                try_badge("art_gallery", "Louvre Worthy", "🖼️", 15)

            # Fuel Combos & Caption
            if "spicy" in fuel_tags and "tacos" in fuel_tags:
                try_badge("playing_with_fire", "Playing With Fire", "🌶️", 10)
            if "salad" in fuel_tags and ai_result["total_score"] >= 80:
                try_badge("fiber_overlord", "Fiber Overlord", "🥦", 10)
            if "coffee" in fuel_tags and 5 <= now.hour < 11:
                try_badge("espresso_rocket", "Espresso Rocket", "☕", 10)
            if "beer" in fuel_tags:
                try_badge("pub_legend", "After-Party Legend", "🍺", 10)
            if len(fuel_tags) >= 3:
                try_badge("buffet_chaos", "All-You-Can-Eat Chaos", "🍔", 10)
            if len(caption) >= 60:
                try_badge("storyteller", "Porcelain Poet", "📖", 10)

            # Age Bracket
            if user.get("age_bracket") == "senior":
                try_badge("senior_hall_of_fame", "Senior Hall of Famer", "🏛️", 15)

            conn.commit()
            row = conn.execute(
                """SELECT s.*, u.username, u.avatar_emoji, u.age, u.age_bracket, u.streak_days
                   FROM submissions s JOIN users u ON s.user_id = u.id
                   WHERE s.id = ?""",
                (sub_id,),
            ).fetchone()
            self._send_json(
                {
                    "submission": serialize_submission(row),
                    "new_badges": new_badges,
                },
                status=201,
            )
        finally:
            conn.close()

    def _handle_vote(self, body):
        submission_id = body.get("submission_id")
        username = (body.get("username") or "").strip()
        vote_type = body.get("vote_type")

        if vote_type not in ("upvote", "golden_plunger"):
            self._send_json({"error": "Invalid vote_type"}, status=400)
            return
        if not username:
            self._send_json({"error": "Set your username first to vote"}, status=400)
            return

        conn = get_conn()
        try:
            if not self._check_player_auth(conn, username):
                return
            settings = get_settings(conn)
            voter = get_or_create_user(conn, username)
            sub = conn.execute(
                "SELECT * FROM submissions WHERE id = ?", (submission_id,)
            ).fetchone()
            if not sub:
                self._send_json({"error": "Submission not found"}, status=404)
                return

            # Limit Golden Plunger to 1 per day per voter
            if vote_type == "golden_plunger":
                today_prefix = datetime.now().strftime("%Y-%m-%d")
                used_today = conn.execute(
                    """SELECT COUNT(*) FROM votes
                       WHERE voter_user_id = ? AND vote_type = 'golden_plunger'
                       AND created_at LIKE ?""",
                    (voter["id"], today_prefix + "%"),
                ).fetchone()[0]
                if used_today > 0:
                    self._send_json(
                        {"error": "You already awarded your 1 daily Golden Plunger today!"},
                        status=400,
                    )
                    return

            try:
                conn.execute(
                    """INSERT INTO votes (submission_id, voter_user_id, vote_type, created_at)
                       VALUES (?, ?, ?, ?)""",
                    (submission_id, voter["id"], vote_type, datetime.now().isoformat()),
                )
            except Exception:
                self._send_json(
                    {"error": "You already cast this vote on this submission"},
                    status=400,
                )
                return

            if vote_type == "upvote":
                pts = int(settings.get("points_upvote", "2"))
                conn.execute(
                    "UPDATE submissions SET upvotes = upvotes + 1, total_points = total_points + ? WHERE id = ?",
                    (pts, submission_id),
                )
            else:
                pts = int(settings.get("points_golden_plunger", "5"))
                conn.execute(
                    "UPDATE submissions SET golden_plungers = golden_plungers + 1, total_points = total_points + ? WHERE id = ?",
                    (pts, submission_id),
                )

            # Check critic & golden benefactor badges
            votes_cast = conn.execute(
                "SELECT COUNT(*) FROM votes WHERE voter_user_id = ?", (voter["id"],)
            ).fetchone()[0]
            new_badge = None
            if vote_type == "golden_plunger":
                new_badge = award_badge(
                    conn, voter["id"], "golden_generosity", "Golden Benefactor", "🪠", 10
                )
            if votes_cast >= 5:
                b = award_badge(
                    conn, voter["id"], "judges_critic", "Judge's Critic", "🧐", 10
                )
                if b:
                    new_badge = b
            if votes_cast >= 15:
                b = award_badge(
                    conn, voter["id"], "super_voter", "People's Champion", "🗳️", 15
                )
                if b:
                    new_badge = b

            conn.commit()
            updated = conn.execute(
                """SELECT s.*, u.username, u.avatar_emoji, u.streak_days
                   FROM submissions s JOIN users u ON s.user_id = u.id
                   WHERE s.id = ?""",
                (submission_id,),
            ).fetchone()
            self._send_json(
                {
                    "submission": serialize_submission(updated),
                    "new_badge": new_badge,
                }
            )
        finally:
            conn.close()

    def _handle_update_settings(self, body):
        if not self._require_admin():
            return
        conn = get_conn()
        try:
            if "ai_mode" in body and body["ai_mode"] in ("auto", "ollama", "demo"):
                conn.execute(
                    "INSERT OR REPLACE INTO settings (key, value) VALUES ('ai_mode', ?)",
                    (body["ai_mode"],),
                )
            if "ollama_url" in body:
                conn.execute(
                    "INSERT OR REPLACE INTO settings (key, value) VALUES ('ollama_url', ?)",
                    (str(body["ollama_url"]).strip(),),
                )
            if "ollama_model" in body:
                conn.execute(
                    "INSERT OR REPLACE INTO settings (key, value) VALUES ('ollama_model', ?)",
                    (str(body["ollama_model"]).strip(),),
                )
            if "rubric" in body and isinstance(body["rubric"], list) and len(body["rubric"]) > 0:
                cleaned = []
                for idx, item in enumerate(body["rubric"]):
                    key = (
                        str(item.get("key") or f"cat_{idx+1}")
                        .strip()
                        .lower()
                        .replace(" ", "_")
                    )
                    name = str(item.get("name") or f"Category {idx+1}").strip()[:40]
                    max_pts = max(1, min(100, int(item.get("max_points", 15))))
                    desc = str(item.get("description") or "").strip()[:180]
                    cleaned.append(
                        {
                            "key": key,
                            "name": name,
                            "max_points": max_pts,
                            "description": desc,
                        }
                    )
                conn.execute(
                    "INSERT OR REPLACE INTO settings (key, value) VALUES ('rubric_json', ?)",
                    (json.dumps(cleaned),),
                )
            if "fart_rubric" in body and isinstance(body["fart_rubric"], list) and len(body["fart_rubric"]) > 0:
                cleaned_f = []
                for idx, item in enumerate(body["fart_rubric"]):
                    key = (
                        str(item.get("key") or f"fcat_{idx+1}")
                        .strip()
                        .lower()
                        .replace(" ", "_")
                    )
                    name = str(item.get("name") or f"Category {idx+1}").strip()[:40]
                    max_pts = max(1, min(100, int(item.get("max_points", 15))))
                    desc = str(item.get("description") or "").strip()[:180]
                    cleaned_f.append(
                        {
                            "key": key,
                            "name": name,
                            "max_points": max_pts,
                            "description": desc,
                        }
                    )
                conn.execute(
                    "INSERT OR REPLACE INTO settings (key, value) VALUES ('fart_rubric_json', ?)",
                    (json.dumps(cleaned_f),),
                )
            if body.get("reset_rubric"):
                conn.execute(
                    "INSERT OR REPLACE INTO settings (key, value) VALUES ('rubric_json', ?)",
                    (json.dumps(DEFAULT_RUBRIC),),
                )
                conn.execute(
                    "INSERT OR REPLACE INTO settings (key, value) VALUES ('fart_rubric_json', ?)",
                    (json.dumps(DEFAULT_FART_RUBRIC),),
                )
            conn.commit()
            self._send_json({"ok": True, "settings": get_settings(conn)})
        finally:
            conn.close()


def get_local_wifi_ip():
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return None


def main():
    init_db()
    server = ThreadingHTTPServer(("0.0.0.0", PORT), ThroneRankHandler)
    wifi_ip = get_local_wifi_ip()
    print(f"👑 The Royal Flush running locally at: http://127.0.0.1:{PORT}")
    if wifi_ip:
        print(f"📱 Open on your phone (same Wi-Fi):   http://{wifi_ip}:{PORT}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down The Royal Flush...")
        server.server_close()


if __name__ == "__main__":
    main()
