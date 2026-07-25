#!/bin/bash
set -e

echo "========================================="
echo "  学习乐园 - Learning Paradise"
echo "  一键启动脚本"
echo "========================================="

# 获取脚本所在目录
DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$DIR"

# 检查 node_modules
if [ ! -d "node_modules" ]; then
  echo ""
  echo "📦 正在安装依赖..."
  npm install
fi

# 检查 .env（AI API Key）
if [ ! -f ".env" ]; then
  echo ""
  echo "⚠️  未找到 .env 文件，AI 提示功能不可用"
  echo "   如需使用，创建 .env 并写入:"
  echo "   VITE_AGNES_API_KEY=你的密钥"
  echo ""
fi

echo ""
echo "🚀 启动中..."
echo "   Vite 开发服务器 → http://localhost:3000"
echo "   TTS 语音引擎   → http://localhost:8787"
echo ""

# 启动 TTS Worker（后台）
if [ -d "tts" ]; then
  (cd tts && npx wrangler dev --port 8787) &
  TTS_PID=$!
fi

# 启动 Vite 开发服务器
npx vite --host 0.0.0.0 &
VITE_PID=$!

# 捕获退出信号，同时关闭两个进程
cleanup() {
  echo ""
  echo "🛑 正在关闭..."
  kill $VITE_PID 2>/dev/null
  kill $TTS_PID 2>/dev/null
  wait
  echo "已关闭"
  exit 0
}
trap cleanup SIGINT SIGTERM

echo ""
echo "✅ 服务已启动"
echo "   按 Ctrl+C 停止所有服务"
echo ""

# 等待任意子进程结束
wait
