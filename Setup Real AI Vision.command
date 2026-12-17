#!/bin/bash
echo "🤖 The Royal Flush — Local AI Vision Setup (Optimized for 8 GB Mac)"
echo "==================================================================="
echo ""

if ! command -v ollama >/dev/null 2>&1; then
  echo "Ollama is not installed yet."
  echo "1) Opening https://ollama.com/download/mac in your browser..."
  open "https://ollama.com/download/mac"
  echo "2) Download Ollama, drag it into your Applications folder, and open it once."
  echo "3) Then double-click this 'Setup Real AI Vision.command' file again!"
  echo ""
  read -p "Press Enter to close..."
  exit 0
fi

echo "✅ Ollama is installed! Downloading fast vision model: qwen2.5vl:3b (~3 GB)..."
ollama pull qwen2.5vl:3b

echo ""
echo "🎉 All set! The Royal Flush will now automatically use real local AI Vision"
echo "   whenever Ollama is running in your Mac's menu bar!"
echo ""
read -p "Press Enter to close..."
