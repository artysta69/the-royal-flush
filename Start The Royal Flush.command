#!/bin/bash
cd "$(dirname "$0")"

echo "👑 Starting The Royal Flush..."
echo "Opening http://127.0.0.1:8088 in your browser..."
echo "Keep this window open while using the app. Press Ctrl+C to stop."
echo ""

# Open the browser automatically once the server starts
(sleep 1 && open "http://127.0.0.1:8088") &

python3 server.py
