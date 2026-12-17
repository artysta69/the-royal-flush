# 👑 The Royal Flush

A zero-dependency competitive social game with **Throne Division** (photos), **Wind Division** (live mic & audio), **10 AI Judge personalities**, **50 collectible trophies**, **Flush-Off Battle Arena (ELO)**, **Gold Royal Trading Cards**, **Adult Age Brackets (18+)**, **PWA mobile app mode**, and a password-protected **Admin Control Panel**.

## Run Locally on Mac
Double-click **`Start The Royal Flush.command`** (or run `python3 server.py`), then open **http://127.0.0.1:8088** (or the Wi-Fi link printed in Terminal on your phone).

## Deploy Live (Clean & Fresh — Zero Demo Entries)

### Option A: Render (Free & Fastest)
1. Push this folder to a GitHub repository.
2. Go to [render.com](https://render.com) → **New +** → **Blueprint** (or **Web Service**).
3. Select your `the-royal-flush` GitHub repo — Render automatically reads `render.yaml`, starts with `SEED_DEMO=0` (clean & empty), and gives you a live `https://...onrender.com` link!
4. Change `ADMIN_PASSWORD` in Render's **Environment** tab to your own secret password.

*(Tip: On paid/Starter plans or Railway/Fly.io, mount a persistent disk at `/data` and set `DATA_DIR=/data` so SQLite & uploads persist across redeploys.)*

### Option B: Railway / Fly.io
Both automatically detect the included `Dockerfile` and `Procfile` and launch with `SEED_DEMO=0`.

## Optional: Local AI Vision (Ollama)
Double-click **`Setup Real AI Vision.command`** on Mac to install Ollama and pull `qwen2.5vl:3b`.
