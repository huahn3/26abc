# 学习乐园 🎈

一款面向 6 岁儿童的**多学科互动学习平台**，集成了字母拼读、数学启蒙、描红书写等多种游戏化学习模式。

## 功能概览

| 模式 | 说明 | 科目 |
|---|---|---|
| **字母点读板** | 26 字母卡片点读 + 单词拼读 + 中文翻译 | 英语 |
| **气球消消乐** | 听音找字母，戳爆正确气球 | 英语 |
| **配对连连看** | 图案 + 单词 → 匹配首字母 | 英语 |
| **炫彩描红本** | 描红书写练习，自由选色，保存作业记录 | 英语 |
| **数学乐园** | 数一数、比一比、分一分，5 秒无操作 AI 语音提示 | 数学 |

### 特色

- **艾莎动画形象** — 拖动、双击切换大小，答对/答错动画反馈
- **AI 智能提示** — 5 秒无操作自动触发，晓双 TTS 朗读
- **本地 TTS 引擎** — 低延迟、高音质中文语音合成
- **背景音乐系统** — BGM 自动闪避，数学模式切换主题曲
- **多语言 TTS** — 中文 + 英文，设置面板可切换默认语言
- **iPad 防拖拽锁** — 锁定视口防误滑，适合固定设备使用
- **全部设置持久化** — localStorage 保存，刷新不丢失

## 快速开始

### 前置条件

- Node.js ≥ 18
- npm ≥ 9

### 一键启动

```bash
chmod +x start.sh
./start.sh
```

启动后访问 `http://localhost:3000/`

### 手动启动

```bash
# 1. 安装依赖
npm install

# 2. 启动 TTS 引擎（新开终端）
cd tts && npx wrangler dev --port 8787

# 3. 启动 Vite 开发服务器（新开终端）
npm run dev
```

或一条命令同时启动两者：

```bash
npm run dev
```

> 使用了 `concurrently`，自动并行启动 Vite + TTS Worker。

## 环境变量

项目根目录创建 `.env` 文件：

```
VITE_AGNES_API_KEY=你的API密钥
```

AI 提示功能需要 Agnes AI API Key，可在 [agnes-ai.com](https://agnes-ai.com) 注册获取。

## TTS 语音引擎

本地 Edge TTS 服务（Cloudflare Worker）：

- 服务地址：`http://localhost:8787/v1/audio/speech`
- 默认音色：晓双（zh-CN-XiaoshuangNeural）
- 项目源码：`tts/` 目录
- Vite 自动代理：`/v1/audio/` → `localhost:8787`

## 项目结构

```
26abc/
├── public/
│   ├── videos/        # 艾莎动画精灵表
│   ├── vioce/         # 角色语音 MP3
│   └── songs/         # 背景音乐
├── src/
│   ├── components/    # React 组件
│   │   ├── App.tsx          # 主应用
│   │   ├── BoardMode.tsx    # 字母点读板
│   │   ├── BalloonsMode.tsx # 气球消消乐
│   │   ├── MatchMode.tsx    # 配对连连看
│   │   ├── DrawMode.tsx     # 炫彩描红本
│   │   ├── NumberMode.tsx   # 数学乐园
│   │   ├── ElsaCharacter.tsx# 艾莎动画角色
│   │   ├── FrameAnimator.tsx# 精灵表帧播放器
│   │   └── SettingsPanel.tsx# 设置面板
│   ├── utils/
│   │   ├── audio.ts      # 音效 + TTS 调度
│   │   ├── audioMixer.ts # 背景音乐 + 音量闪避
│   │   ├── tts.ts        # 本地 TTS 引擎客户端
│   │   ├── ai.ts         # AI 提示 API
│   │   ├── settings.ts   # 设置持久化
│   │   └── lang.ts       # 国际化 helper
│   ├── data/
│   │   ├── alphabet.ts   # 26 字母数据
│   │   └── math.ts       # 数学题库生成器
│   └── contexts/
│       └── SettingsContext.tsx
├── tts/               # Cloudflare Worker TTS 服务
│   ├── index.js
│   └── wrangler.toml
├── vite.config.ts
├── package.json
└── start.sh           # 一键启动脚本
```

## 技术栈

| 层 | 技术 |
|---|---|
| 框架 | React 19 + TypeScript |
| 构建 | Vite 6 |
| 样式 | Tailwind CSS 4 |
| 动画 | Motion (Framer Motion) |
| 图标 | Lucide React |
| 语音 | Edge TTS (本地 Worker) |
| AI | Agnes AI API |
| 音效 | Web Audio API (合成) |
