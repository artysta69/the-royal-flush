"""
The Royal Flush — Database & Points System Schema (SQLite)
Zero-dependency Python 3.9+ standard library implementation.
"""

import json
import math
import os
import sqlite3
import struct
import wave
from datetime import datetime, timedelta

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.environ.get("DATA_DIR") or BASE_DIR
DB_PATH = os.path.join(DATA_DIR, "thronerank.db")
UPLOADS_DIR = os.path.join(DATA_DIR, "uploads")

DEFAULT_RUBRIC = [
    {
        "key": "bristol_scale",
        "name": "Bristol Scale Perfection",
        "max_points": 20,
        "description": "How close to the mythical Type 4 (smooth, soft, cohesive).",
    },
    {
        "key": "volume_mass",
        "name": "Volume & Mass",
        "max_points": 20,
        "description": "Sheer scale, density, and ambition of the deposit.",
    },
    {
        "key": "color_vitality",
        "name": "Color & Vitality",
        "max_points": 15,
        "description": "Classic healthy earth tones vs. questionable mystery hues.",
    },
    {
        "key": "structural_integrity",
        "name": "Structural Integrity",
        "max_points": 15,
        "description": "Cohesiveness, coil geometry, and splash resistance.",
    },
    {
        "key": "artistic_composition",
        "name": "Artistic Composition",
        "max_points": 15,
        "description": "Bowl framing, symmetry, spiral aesthetics, or recognizable shapes.",
    },
    {
        "key": "x_factor",
        "name": "X-Factor / Aura",
        "max_points": 15,
        "description": "Pure comedic, dramatic, or awe-inspiring presence.",
    },
    {
        "key": "coil_geometry",
        "name": "Coil & Swirl Geometry",
        "max_points": 15,
        "description": "Soft-serve spiral precision, Fibonacci curve, or accidental lookalike.",
    },
    {
        "key": "buoyancy",
        "name": "Buoyancy / Submersion",
        "max_points": 10,
        "description": "Sinker vs. floater drama and majestic waterline poise.",
    },
    {
        "key": "cinematography",
        "name": "Lighting & Cinematography",
        "max_points": 10,
        "description": "Framing, focus, dramatic shadows, and zero awkward foot-in-frame.",
    },
    {
        "key": "plumbers_nightmare",
        "name": "Plumber's Nightmare",
        "max_points": 15,
        "description": "How close this came to requiring the Golden Plunger.",
    },
]

DEFAULT_FART_RUBRIC = [
    {
        "key": "resonance_bass",
        "name": "Resonance & Bass",
        "max_points": 20,
        "description": "Depth, rumble, and sub-woofer impact of the acoustics.",
    },
    {
        "key": "duration_sustain",
        "name": "Duration & Sustain",
        "max_points": 20,
        "description": "Endurance, length, and impressive breath control.",
    },
    {
        "key": "musicality_pitch",
        "name": "Musicality & Pitch",
        "max_points": 20,
        "description": "Tonal shifts, vibrato, melody, or brass-instrument vibes.",
    },
    {
        "key": "acoustic_clarity",
        "name": "Acoustic Clarity",
        "max_points": 15,
        "description": "Crispness, room reverb, and clean audio capture.",
    },
    {
        "key": "comedic_timing",
        "name": "Comedic Timing",
        "max_points": 15,
        "description": "Surprise factor, dramatic pause, or punchline finish.",
    },
    {
        "key": "shockwave_aura",
        "name": "Shockwave / Aura",
        "max_points": 10,
        "description": "Pure legendary room-clearing presence.",
    },
    {
        "key": "brass_realism",
        "name": "Brass / Instrument Realism",
        "max_points": 15,
        "description": "How closely it mimics a trombone, tuba, motorcycle, or duck call.",
    },
    {
        "key": "plot_twist",
        "name": "Plot Twist / Two-Parter",
        "max_points": 10,
        "description": "Surprise pause followed by an unexpected encore squeak.",
    },
    {
        "key": "risk_factor",
        "name": "Risk Factor / Wetness Gamble",
        "max_points": 10,
        "description": "Dangerous acoustic texture that had the judges holding their breath.",
    },
]

DEFAULT_SETTINGS = {
    "ai_mode": "auto",  # "auto" (try Ollama, fallback to demo), "ollama", "demo"
    "ollama_url": "http://localhost:11434",
    "ollama_model": "qwen2.5vl:3b",
    "admin_password": os.environ.get("ADMIN_PASSWORD", "royal123"),
    "seed_disabled": "1" if os.environ.get("SEED_DEMO", "1") == "0" else "0",
    "rubric_json": json.dumps(DEFAULT_RUBRIC),
    "fart_rubric_json": json.dumps(DEFAULT_FART_RUBRIC),
    "points_upvote": "2",
    "points_golden_plunger": "5",
    "points_early_bird": "5",
    "points_midnight_drop": "5",
    "points_company_time": "8",
    "points_streak_per_day": "5",
    "points_pick_of_day": "25",
    "points_weekly_champion": "100",
}


def get_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def init_db():
    os.makedirs(DATA_DIR, exist_ok=True)
    os.makedirs(UPLOADS_DIR, exist_ok=True)
    conn = get_conn()
    cur = conn.cursor()

    cur.executescript(
        """
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            avatar_emoji TEXT NOT NULL DEFAULT '🚽',
            age INTEGER,
            age_bracket TEXT NOT NULL DEFAULT 'open',
            streak_days INTEGER NOT NULL DEFAULT 0,
            last_upload_date TEXT,
            bonus_points INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS submissions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            division TEXT NOT NULL DEFAULT 'poop',
            media_type TEXT NOT NULL DEFAULT 'image',
            title TEXT NOT NULL,
            caption TEXT DEFAULT '',
            image_path TEXT NOT NULL,
            is_demo_svg INTEGER NOT NULL DEFAULT 0,
            on_company_time INTEGER NOT NULL DEFAULT 0,
            ai_engine TEXT NOT NULL DEFAULT 'demo',
            ai_bristol_type INTEGER NOT NULL DEFAULT 4,
            ai_scores_json TEXT NOT NULL,
            ai_total_score INTEGER NOT NULL DEFAULT 0,
            ai_commentary TEXT NOT NULL DEFAULT '',
            ai_title_award TEXT NOT NULL DEFAULT '',
            timing_bonus_points INTEGER NOT NULL DEFAULT 0,
            timing_bonus_labels TEXT NOT NULL DEFAULT '[]',
            streak_bonus_points INTEGER NOT NULL DEFAULT 0,
            upvotes INTEGER NOT NULL DEFAULT 0,
            golden_plungers INTEGER NOT NULL DEFAULT 0,
            total_points INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id)
        );

        CREATE TABLE IF NOT EXISTS votes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            submission_id INTEGER NOT NULL,
            voter_user_id INTEGER NOT NULL,
            vote_type TEXT NOT NULL CHECK(vote_type IN ('upvote', 'golden_plunger')),
            created_at TEXT NOT NULL,
            UNIQUE(submission_id, voter_user_id, vote_type),
            FOREIGN KEY (submission_id) REFERENCES submissions(id) ON DELETE CASCADE,
            FOREIGN KEY (voter_user_id) REFERENCES users(id)
        );

        CREATE TABLE IF NOT EXISTS badges (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            badge_key TEXT NOT NULL,
            badge_name TEXT NOT NULL,
            badge_emoji TEXT NOT NULL,
            points_awarded INTEGER NOT NULL DEFAULT 0,
            awarded_at TEXT NOT NULL,
            UNIQUE(user_id, badge_key),
            FOREIGN KEY (user_id) REFERENCES users(id)
        );

        CREATE TABLE IF NOT EXISTS settings (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS weekly_champions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            week_label TEXT NOT NULL,
            username TEXT NOT NULL,
            avatar_emoji TEXT NOT NULL DEFAULT '👑',
            total_points INTEGER NOT NULL DEFAULT 0,
            potd_title TEXT DEFAULT '',
            crowned_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS reactions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            submission_id INTEGER NOT NULL,
            user_id INTEGER NOT NULL,
            emoji TEXT NOT NULL,
            created_at TEXT NOT NULL,
            UNIQUE(submission_id, user_id, emoji),
            FOREIGN KEY (submission_id) REFERENCES submissions(id) ON DELETE CASCADE,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS comments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            submission_id INTEGER NOT NULL,
            user_id INTEGER NOT NULL,
            body TEXT NOT NULL,
            created_at TEXT NOT NULL,
            FOREIGN KEY (submission_id) REFERENCES submissions(id) ON DELETE CASCADE,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );
        """
    )

    # Auto-migrate existing DBs that predate divisions, age brackets, personas, fuel, ELO, PINs, or reports
    cols = {r[1] for r in cur.execute("PRAGMA table_info(submissions)").fetchall()}
    if "division" not in cols:
        cur.execute("ALTER TABLE submissions ADD COLUMN division TEXT NOT NULL DEFAULT 'poop'")
    if "media_type" not in cols:
        cur.execute("ALTER TABLE submissions ADD COLUMN media_type TEXT NOT NULL DEFAULT 'image'")
    if "judge_persona" not in cols:
        cur.execute("ALTER TABLE submissions ADD COLUMN judge_persona TEXT NOT NULL DEFAULT 'sports'")
    if "fuel_tags" not in cols:
        cur.execute("ALTER TABLE submissions ADD COLUMN fuel_tags TEXT NOT NULL DEFAULT '[]'")
    if "elo_rating" not in cols:
        cur.execute("ALTER TABLE submissions ADD COLUMN elo_rating INTEGER NOT NULL DEFAULT 1200")
    if "battle_wins" not in cols:
        cur.execute("ALTER TABLE submissions ADD COLUMN battle_wins INTEGER NOT NULL DEFAULT 0")
    if "battle_losses" not in cols:
        cur.execute("ALTER TABLE submissions ADD COLUMN battle_losses INTEGER NOT NULL DEFAULT 0")
    if "report_count" not in cols:
        cur.execute("ALTER TABLE submissions ADD COLUMN report_count INTEGER NOT NULL DEFAULT 0")

    ucols = {r[1] for r in cur.execute("PRAGMA table_info(users)").fetchall()}
    if "age" not in ucols:
        cur.execute("ALTER TABLE users ADD COLUMN age INTEGER")
    if "age_bracket" not in ucols:
        cur.execute("ALTER TABLE users ADD COLUMN age_bracket TEXT NOT NULL DEFAULT 'open'")
    if "pin_hash" not in ucols:
        cur.execute("ALTER TABLE users ADD COLUMN pin_hash TEXT")

    for k, v in DEFAULT_SETTINGS.items():
        cur.execute(
            "INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)", (k, v)
        )

    conn.commit()
    seed_flag = conn.execute(
        "SELECT value FROM settings WHERE key = 'seed_disabled'"
    ).fetchone()
    if not seed_flag or seed_flag[0] != "1":
        seed_demo_data(conn)
        seed_demo_farts(conn)
        seed_demo_ages(conn)
        seed_demo_fuel(conn)
    conn.close()


def seed_demo_fuel(conn):
    """Give demo submissions realistic fuel tags so Fuel Analytics works right away."""
    demo_fuel = {
        "The Fibonacci Swirl": '["coffee", "salad"]',
        "06:15 AM Rocket Launch": '["coffee"]',
        "The Chia Seed Monolith": '["salad"]',
        "2 AM Taco Bell Gamble": '["tacos", "spicy", "beer"]',
        "The Trombone Solo": '["coffee", "cheese"]',
        "Subwoofer Earthquake": '["tacos", "spicy"]',
    }
    for title, tags in demo_fuel.items():
        conn.execute(
            "UPDATE submissions SET fuel_tags = ? WHERE title = ? AND fuel_tags = '[]'",
            (tags, title),
        )
    conn.commit()


def seed_demo_ages(conn):
    """Assign demo users to all 4 adult age brackets so bracket filters look alive immediately."""
    demo_ages = {
        "KingOfPorcelain": (58, "senior"),
        "FiberWizard": (46, "veteran"),
        "EspressoExpress": (31, "prime"),
        "MidnightPhantom": (22, "rookie"),
    }
    for uname, (age, bracket) in demo_ages.items():
        conn.execute(
            "UPDATE users SET age = ?, age_bracket = ? WHERE username = ? AND age IS NULL",
            (age, bracket, uname),
        )
    conn.commit()


def get_settings(conn):
    rows = conn.execute("SELECT key, value FROM settings").fetchall()
    data = {r["key"]: r["value"] for r in rows}
    data["rubric"] = json.loads(data.get("rubric_json", json.dumps(DEFAULT_RUBRIC)))
    data["fart_rubric"] = json.loads(
        data.get("fart_rubric_json", json.dumps(DEFAULT_FART_RUBRIC))
    )
    return data


def _make_demo_wav(filename, base_freq=85.0, end_freq=52.0, duration=1.4, wobble=18.0):
    """Synthesize a playful cartoon bass-toot WAV file using only Python stdlib."""
    path = os.path.join(UPLOADS_DIR, filename)
    if not os.path.exists(path):
        sr = 22050
        n_samples = int(sr * duration)
        frames = bytearray()
        phase = 0.0
        for i in range(n_samples):
            t = i / sr
            progress = t / duration
            freq = base_freq + (end_freq - base_freq) * progress + math.sin(2 * math.pi * wobble * t) * 14.0
            phase += 2 * math.pi * freq / sr
            # Soft buzz wave (fundamental + harmonics) with smooth attack/release envelope
            env = min(1.0, t / 0.06) * min(1.0, (duration - t) / 0.14)
            sample = (
                0.55 * math.sin(phase)
                + 0.28 * math.sin(2 * phase)
                + 0.14 * math.sin(3 * phase)
            ) * env * 0.75
            val = max(-32767, min(32767, int(sample * 32767)))
            frames.extend(struct.pack("<h", val))
        with wave.open(path, "wb") as wf:
            wf.setnchannels(1)
            wf.setsampwidth(2)
            wf.setframerate(sr)
            wf.writeframes(bytes(frames))
    return f"/uploads/{filename}"


def seed_demo_farts(conn):
    """Ensure the Wind Division has demo audio entries even on existing migrated DBs."""
    count = conn.execute(
        "SELECT COUNT(*) FROM submissions WHERE division = 'fart'"
    ).fetchone()[0]
    if count > 0:
        return

    now = datetime.now()
    u1 = conn.execute("SELECT id FROM users WHERE username = 'EspressoExpress'").fetchone()
    u2 = conn.execute("SELECT id FROM users WHERE username = 'MidnightPhantom'").fetchone()
    if not u1 or not u2:
        return

    demo_farts = [
        {
            "user_id": u1["id"],
            "title": "The Trombone Solo",
            "caption": "Recorded in a tiled hallway for maximum concert reverb.",
            "path": _make_demo_wav("demo_fart_1.wav", base_freq=96.0, end_freq=54.0, duration=1.6, wobble=22.0),
            "hours_ago": 2,
            "on_company_time": 1,
            "scores": {
                "resonance_bass": 19,
                "duration_sustain": 17,
                "musicality_pitch": 18,
                "acoustic_clarity": 14,
                "comedic_timing": 14,
                "shockwave_aura": 9,
            },
            "commentary": "Rich brass timbre with a textbook descending glissando. Hallway acoustics elevated this into Carnegie Hall territory.",
            "award": "Trombone Virtuoso",
            "timing_pts": 8,
            "timing_labels": ["Company Time (+8)"],
            "streak_pts": 15,
            "upvotes": 12,
            "plungers": 2,
        },
        {
            "user_id": u2["id"],
            "title": "Subwoofer Earthquake",
            "caption": "Shook the chair legs at 1:45 AM.",
            "path": _make_demo_wav("demo_fart_2.wav", base_freq=68.0, end_freq=42.0, duration=1.2, wobble=14.0),
            "hours_ago": 9,
            "on_company_time": 0,
            "scores": {
                "resonance_bass": 20,
                "duration_sustain": 14,
                "musicality_pitch": 13,
                "acoustic_clarity": 13,
                "comedic_timing": 13,
                "shockwave_aura": 10,
            },
            "commentary": "Seismic low-end frequencies registered on nearby furniture. Pure bass authority.",
            "award": "Subwoofer Legend",
            "timing_pts": 5,
            "timing_labels": ["Midnight Drop (+5)"],
            "streak_pts": 10,
            "upvotes": 7,
            "plungers": 1,
        },
    ]

    for p in demo_farts:
        ai_total = sum(p["scores"].values())
        vote_pts = p["upvotes"] * 2 + p["plungers"] * 5
        total_pts = ai_total + p["timing_pts"] + p["streak_pts"] + vote_pts
        created_at = (now - timedelta(hours=p["hours_ago"])).isoformat()
        conn.execute(
            """INSERT INTO submissions (
                user_id, division, media_type, title, caption, image_path, is_demo_svg, on_company_time,
                ai_engine, ai_bristol_type, ai_scores_json, ai_total_score,
                ai_commentary, ai_title_award, timing_bonus_points, timing_bonus_labels,
                streak_bonus_points, upvotes, golden_plungers, total_points, created_at
            ) VALUES (?, 'fart', 'audio', ?, ?, ?, 0, ?, 'demo', 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                p["user_id"],
                p["title"],
                p["caption"],
                p["path"],
                p["on_company_time"],
                json.dumps(p["scores"]),
                ai_total,
                p["commentary"],
                p["award"],
                p["timing_pts"],
                json.dumps(p["timing_labels"]),
                p["streak_pts"],
                p["upvotes"],
                p["plungers"],
                total_pts,
                created_at,
            ),
        )
    conn.commit()


def _make_demo_svg(filename, bg, shape_color, accent, label, bristol_label):
    path = os.path.join(UPLOADS_DIR, filename)
    if not os.path.exists(path):
        svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
  <defs>
    <radialGradient id="bowl" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="80%" stop-color="{bg}"/>
      <stop offset="100%" stop-color="#cbd5e1"/>
    </radialGradient>
  </defs>
  <rect width="400" height="300" fill="#0f172a"/>
  <ellipse cx="200" cy="150" rx="145" ry="118" fill="url(#bowl)" stroke="#94a3b8" stroke-width="6"/>
  <ellipse cx="200" cy="155" rx="95" ry="72" fill="#e0f2fe" opacity="0.65"/>
  <path d="M150 185 C135 160, 170 140, 200 142 C230 144, 265 160, 250 185 C235 205, 165 205, 150 185 Z" fill="{shape_color}"/>
  <path d="M168 152 C160 132, 185 118, 202 120 C222 122, 240 135, 232 152 Z" fill="{accent}"/>
  <path d="M188 124 C192 104, 212 100, 214 122 Z" fill="{shape_color}"/>
  <rect x="16" y="16" width="128" height="28" rx="14" fill="#0f172a" opacity="0.82"/>
  <text x="80" y="34" font-family="system-ui, sans-serif" font-size="12" font-weight="700" fill="#fbbf24" text-anchor="middle">{bristol_label}</text>
  <text x="200" y="286" font-family="system-ui, sans-serif" font-size="12" fill="#94a3b8" text-anchor="middle">Demo Illustration • {label}</text>
</svg>"""
        with open(path, "w", encoding="utf-8") as f:
            f.write(svg)
    return f"/uploads/{filename}"


def seed_demo_data(conn):
    count = conn.execute("SELECT COUNT(*) FROM users").fetchone()[0]
    if count > 0:
        return

    now = datetime.now()
    demo_users = [
        ("KingOfPorcelain", "👑", 5, now.strftime("%Y-%m-%d"), 40),
        ("EspressoExpress", "☕", 3, now.strftime("%Y-%m-%d"), 20),
        ("FiberWizard", "🥦", 4, (now - timedelta(days=1)).strftime("%Y-%m-%d"), 15),
        ("MidnightPhantom", "🌙", 2, now.strftime("%Y-%m-%d"), 10),
    ]
    user_ids = {}
    for uname, emoji, streak, last_d, bonus in demo_users:
        cur = conn.execute(
            """INSERT INTO users (username, avatar_emoji, streak_days, last_upload_date, bonus_points, created_at)
               VALUES (?, ?, ?, ?, ?, ?)""",
            (uname, emoji, streak, last_d, bonus, (now - timedelta(days=10)).isoformat()),
        )
        user_ids[uname] = cur.lastrowid

    # Seed badges
    seed_badges = [
        ("KingOfPorcelain", "type4_purist", "Type 4 Purist", "🎯", 15),
        ("KingOfPorcelain", "streak_3", "3-Day Streak", "🔥", 20),
        ("EspressoExpress", "early_riser", "Early Bird Champion", "🌅", 10),
        ("FiberWizard", "type4_purist", "Type 4 Purist", "🎯", 15),
    ]
    for uname, bkey, bname, bemoji, pts in seed_badges:
        conn.execute(
            """INSERT OR IGNORE INTO badges (user_id, badge_key, badge_name, badge_emoji, points_awarded, awarded_at)
               VALUES (?, ?, ?, ?, ?, ?)""",
            (user_ids[uname], bkey, bname, bemoji, pts, (now - timedelta(days=1)).isoformat()),
        )

    demo_posts = [
        {
            "user": "KingOfPorcelain",
            "title": "The Fibonacci Swirl",
            "caption": "Oatmeal + double espresso. Peak architectural form.",
            "img": _make_demo_svg("demo_1.svg", "#f8fafc", "#78350f", "#92400e", "Fibonacci Swirl", "BRISTOL TYPE 4"),
            "hours_ago": 3,
            "on_company_time": 1,
            "bristol": 4,
            "scores": {
                "bristol_scale": 19,
                "volume_mass": 18,
                "color_vitality": 14,
                "structural_integrity": 14,
                "artistic_composition": 15,
                "x_factor": 14,
            },
            "commentary": "Museum-grade symmetry. A textbook Type 4 coiled with Renaissance precision. The judges stood up and applauded.",
            "award": "The Michelangelo",
            "timing_pts": 8,
            "timing_labels": ["Company Time (+8)"],
            "streak_pts": 25,
            "upvotes": 14,
            "plungers": 3,
        },
        {
            "user": "EspressoExpress",
            "title": "06:15 AM Rocket Launch",
            "caption": "Clockwork precision before the sun even came up.",
            "img": _make_demo_svg("demo_2.svg", "#f1f5f9", "#713f12", "#854d0e", "Early Bird Express", "BRISTOL TYPE 4"),
            "hours_ago": 6,
            "on_company_time": 0,
            "bristol": 4,
            "scores": {
                "bristol_scale": 18,
                "volume_mass": 16,
                "color_vitality": 13,
                "structural_integrity": 13,
                "artistic_composition": 12,
                "x_factor": 13,
            },
            "commentary": "Crisp morning execution with impressive structural poise. Coffee did the heavy lifting, and it shows.",
            "award": "Dawn Patrol Legend",
            "timing_pts": 5,
            "timing_labels": ["Early Bird (+5)"],
            "streak_pts": 15,
            "upvotes": 9,
            "plungers": 2,
        },
        {
            "user": "FiberWizard",
            "title": "The Chia Seed Monolith",
            "caption": "Two salads and a protein shake walked into a bar.",
            "img": _make_demo_svg("demo_3.svg", "#f8fafc", "#6b3e26", "#7c4a2d", "Chia Monolith", "BRISTOL TYPE 3"),
            "hours_ago": 28,
            "on_company_time": 1,
            "bristol": 3,
            "scores": {
                "bristol_scale": 16,
                "volume_mass": 19,
                "color_vitality": 14,
                "structural_integrity": 14,
                "artistic_composition": 11,
                "x_factor": 13,
            },
            "commentary": "Absolute unit. Dense, resolute, and unapologetically high-fiber. Slightly firm for Type 4, but commands respect.",
            "award": "Heavyweight Contender",
            "timing_pts": 8,
            "timing_labels": ["Company Time (+8)"],
            "streak_pts": 20,
            "upvotes": 11,
            "plungers": 1,
        },
        {
            "user": "MidnightPhantom",
            "title": "2 AM Taco Bell Gamble",
            "caption": "High risk, chaotic energy.",
            "img": _make_demo_svg("demo_4.svg", "#e2e8f0", "#5c3317", "#78350f", "Midnight Drop", "BRISTOL TYPE 5"),
            "hours_ago": 52,
            "on_company_time": 0,
            "bristol": 5,
            "scores": {
                "bristol_scale": 12,
                "volume_mass": 15,
                "color_vitality": 11,
                "structural_integrity": 9,
                "artistic_composition": 13,
                "x_factor": 14,
            },
            "commentary": "Abstract expressionism at its finest. Loses points on structural integrity, but the late-night drama earns huge X-Factor.",
            "award": "Chaos Coordinator",
            "timing_pts": 5,
            "timing_labels": ["Midnight Drop (+5)"],
            "streak_pts": 10,
            "upvotes": 8,
            "plungers": 2,
        },
    ]

    for p in demo_posts:
        ai_total = sum(p["scores"].values())
        vote_pts = p["upvotes"] * 2 + p["plungers"] * 5
        total_pts = ai_total + p["timing_pts"] + p["streak_pts"] + vote_pts
        created_at = (now - timedelta(hours=p["hours_ago"])).isoformat()
        conn.execute(
            """INSERT INTO submissions (
                user_id, title, caption, image_path, is_demo_svg, on_company_time,
                ai_engine, ai_bristol_type, ai_scores_json, ai_total_score,
                ai_commentary, ai_title_award, timing_bonus_points, timing_bonus_labels,
                streak_bonus_points, upvotes, golden_plungers, total_points, created_at
            ) VALUES (?, ?, ?, ?, 1, ?, 'demo', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                user_ids[p["user"]],
                p["title"],
                p["caption"],
                p["img"],
                p["on_company_time"],
                p["bristol"],
                json.dumps(p["scores"]),
                ai_total,
                p["commentary"],
                p["award"],
                p["timing_pts"],
                json.dumps(p["timing_labels"]),
                p["streak_pts"],
                p["upvotes"],
                p["plungers"],
                total_pts,
                created_at,
            ),
        )

    conn.commit()
