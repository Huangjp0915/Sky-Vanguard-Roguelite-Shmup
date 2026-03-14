<div align="center">

# 🚀 天穹先锋 | Sky Vanguard

**一款 Roguelite 风格的垂直卷轴射击游戏，融合了装备系统、多种战机和史诗级 Boss 战**

[![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-blue?logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue?logo=typescript)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

[English](#english) | [中文](#中文)

</div>

---

## 📖 中文

### 🎮 游戏简介

**天穹先锋 (Sky Vanguard)** 是一款采用现代 Web 技术开发的 Roguelite 风格垂直卷轴射击游戏。玩家将驾驶各种战机在无限波次的战斗中生存，通过收集装备、升级技能、击败强大的 Boss 来不断提升实力。游戏采用无限模式设计，每波敌人都会变得更加强大，挑战玩家的极限。

### ✨ 核心特性

- 🎯 **无限波次模式** - 挑战无尽的敌人浪潮，每波敌人都会变得更加强大
- 🚀 **6 种独特战机** - 每种战机都有独特的属性和技能
- ⚔️ **深度装备系统** - 5 个装备槽位，6 个稀有度等级，支持装备合成和材料融合
- 🎨 **30+ 技能系统** - 丰富的技能树，最高可升级至 LV5
- 🛍️ **完整商店系统** - 黑市直购、材料商店、幸运轮盘
- 📋 **任务与成就** - 每日/每周任务，4 阶段成就系统（30 个成就）
- 📅 **签到系统** - 每日/每周/每月签到，连续签到奖励
- 🎲 **奇遇系统** - 每局游戏随机获得正面/负面/中性效果
- 💾 **自动保存** - 游戏进度自动保存到本地存储
- 🎪 **多样化敌人** - 8 种小怪、5 种精英怪、多种 Boss，每种都有独特的攻击模式

### 🎮 游戏内容

#### 战机系统

| 战机 | 名称 | 定位 | 解锁条件 | 特色 |
|------|------|------|----------|------|
| **Phantom** | 幻影 | 敏捷/闪避 | 默认解锁 | 高速移动，无敌冲刺技能 |
| **Colossus** | 巨像 | 重装/防御 | 默认解锁 | 高血量高防御，激光技能 |
| **Nexus** | 枢纽 | 科技/控制 | 默认解锁 | 自动炮塔，追踪无人机群 |
| **Titan** | 泰坦 | 毁灭/终极 | 10,000 金币 | 超强属性，全屏秒杀技能 |
| **Striker** | 突击者 | 火力/压制 | 累计登录 7 天 | 每次攻击发射 3 发子弹 |
| **Scholar** | 学者 | 成长/学习 | 5,000 金币 | 经验值获取翻倍 |

#### 装备系统

- **5 个装备槽位**：主炮、副武器、引擎、装甲、核心
- **6 个稀有度等级**：普通（白色）、优秀（绿色）、精炼（蓝色）、史诗（紫色）、传说（橙色）、神话（红色）
- **装备合成**：将两件装备合成为更高稀有度的装备
- **材料融合**：使用 10 种不同材料为装备添加特殊效果（火焰、冰冻、闪电、毒素等）
- **合成石系统**：提高合成和融合的成功率

#### 技能系统

游戏包含 30+ 种技能，涵盖：
- **攻击类**：多重射击、穿甲弹、高爆弹、追踪导弹
- **元素类**：燃烧弹、冰冻弹、连锁闪电
- **防御类**：能量护盾、反射护盾、相位移动
- **辅助类**：磁性力场、时间扭曲、生命汲取、死亡标记
- **特殊类**：战术卫星、弹幕风暴、能量爆发

所有技能最高可升级至 **LV5**，每次升级都会显著提升效果。

#### 敌人与 Boss

- **8 种小怪**：基础型、分裂型、旋转型、狙击型、群聚型、自爆型、治疗型、漩涡型
- **5 种精英怪**：护盾精英、狂战士、法师、刺客、指挥官
- **多种 Boss**：每种 Boss 都有多阶段攻击模式，包括毁灭者、航母、核心、虚空 Boss、混沌 Boss 等

#### 游戏模式

- **无限波次模式**：击败敌人增加波数进度，进度条满后召唤 Boss
- **波数系统**：每波敌人都会变得更加强大（血量、攻击、速度提升）
- **奇遇系统**：每局游戏开始时随机获得一个奇遇效果，可能增强或削弱玩家

### 🚀 快速开始

#### 环境要求

- Node.js 18+ 
- npm 或 yarn

#### 安装步骤

1. **克隆仓库**

```bash
git clone https://github.com/Huangjp0915/sky-vanguard-roguelite-shmup.git
cd sky-vanguard-roguelite-shmup
```

2. **安装依赖**

```bash
npm install
```

3. **启动开发服务器**

```bash
npm run dev
```

4. **访问游戏**

打开浏览器访问 [http://localhost:3000](http://localhost:3000) / [http://localhost:3002](http://localhost:3002)，这取决于你给的是什么端口

#### 构建生产版本

```bash
# 构建
npm run build

# 启动生产服务器
npm start
```

### 🎮 游戏操作

#### 键盘控制

- **W / ↑** - 向上移动
- **A / ←** - 向左移动
- **S / ↓** - 向下移动
- **D / →** - 向右移动
- **空格键** - 释放主动技能（根据战机类型不同）
- **ESC** - 暂停游戏

#### 触摸控制

- 触摸屏幕任意位置，战机将向该位置移动
- 双击屏幕释放主动技能

### 🛠️ 技术栈

- **框架**: Next.js 15 (App Router)
- **UI 库**: React 19
- **语言**: TypeScript 5.9
- **样式**: Tailwind CSS 4.1
- **动画**: Motion (Framer Motion)
- **图标**: Lucide React
- **游戏渲染**: HTML5 Canvas API
- **状态管理**: React Hooks + localStorage

### 📁 项目结构

```
sky-vanguard-roguelite-shmup/
├── app/                      # Next.js 应用目录
│   ├── layout.tsx           # 根布局
│   ├── page.tsx             # 主页面
│   ├── globals.css           # 全局样式
│   └── icon.svg              # 应用图标
├── components/               # React 组件
│   ├── Game.tsx             # 游戏主组件
│   └── Hangar.tsx            # 机库界面组件
├── lib/
│   └── game/                 # 游戏核心逻辑
│       ├── GameEngine.ts    # 游戏引擎核心类
│       ├── storage.ts        # 数据持久化
│       ├── types.ts          # TypeScript 类型定义
│       ├── itemUtils.ts      # 装备生成工具
│       ├── taskUtils.ts      # 任务系统工具
│       ├── encounterUtils.ts # 奇遇系统工具
│       └── entities/         # 游戏实体类
│           ├── Player.ts     # 玩家实体
│           ├── Enemy.ts      # 敌人实体
│           ├── Bullet.ts     # 子弹实体
│           ├── Particle.ts   # 粒子效果
│           └── Drop.ts       # 掉落物
├── public/                   # 静态资源
├── package.json              # 项目配置
└── README.md                 # 项目说明
```

### 🎯 核心设计

#### 性能优化

- **对象池模式**: 所有游戏实体（子弹、敌人、粒子、掉落物）使用对象池管理，减少 GC 压力
- **渲染优化**: Canvas 渲染采用脏矩形更新，HUD 更新节流至 100ms
- **状态分离**: 游戏逻辑与 React 组件完全分离，避免不必要的重渲染

#### 数据持久化

- 使用 `localStorage` 实现自动保存
- 支持游戏状态、装备、任务、成就等完整数据持久化
- SSR 兼容，避免 hydration 错误

### 📝 开发说明

#### 运行开发环境

```bash
npm run dev
```

#### 代码检查

```bash
npm run lint
```

#### 清理构建缓存

```bash
npm run clean
```

### 🤝 贡献指南

欢迎提交 Issue 和 Pull Request！

1. Fork 本仓库
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 开启 Pull Request

### 📄 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情。

### 🙏 致谢

- 感谢所有为这个项目做出贡献的开发者
- 灵感来源于经典的 Roguelite 游戏和弹幕射击游戏

---

## 📖 English

### 🎮 Game Introduction

**Sky Vanguard** is a Roguelite-style vertical scrolling shooter game developed with modern web technologies. Players pilot various ships through infinite waves of enemies, collecting equipment, upgrading skills, and defeating powerful bosses to continuously improve their strength. The game features an infinite mode where each wave becomes progressively more challenging.

### ✨ Core Features

- 🎯 **Infinite Wave Mode** - Challenge endless enemy waves, each becoming stronger
- 🚀 **6 Unique Ships** - Each ship has unique attributes and skills
- ⚔️ **Deep Equipment System** - 5 equipment slots, 6 rarity tiers, with synthesis and material fusion
- 🎨 **30+ Skill System** - Rich skill tree, upgradeable up to LV5
- 🛍️ **Complete Shop System** - Black market direct purchase, material shop, lucky roulette
- 📋 **Tasks & Achievements** - Daily/weekly tasks, 4-stage achievement system (30 achievements)
- 📅 **Sign-in System** - Daily/weekly/monthly sign-ins with consecutive rewards
- 🎲 **Encounter System** - Random positive/negative/neutral effects each game
- 💾 **Auto-save** - Game progress automatically saved to local storage
- 🎪 **Diverse Enemies** - 8 enemy types, 5 elite types, multiple bosses with unique attack patterns

### 🎮 Game Content

#### Ship System

| Ship | Name | Role | Unlock Condition | Special Feature |
|------|------|------|------------------|-----------------|
| **Phantom** | Phantom | Agile/Dodge | Default | High speed, invincible dash skill |
| **Colossus** | Colossus | Heavy/Defense | Default | High HP/defense, laser skill |
| **Nexus** | Nexus | Tech/Control | Default | Auto turrets, tracking drone swarm |
| **Titan** | Titan | Destruction/Ultimate | 10,000 Gold | Super stats, screen-clearing skill |
| **Striker** | Striker | Firepower/Suppression | 7 Login Days | Fires 3 bullets per attack |
| **Scholar** | Scholar | Growth/Learning | 5,000 Gold | Double XP gain |

#### Equipment System

- **5 Equipment Slots**: Main Cannon, Secondary Weapon, Engine, Armor, Core
- **6 Rarity Tiers**: Common (White), Excellent (Green), Refined (Blue), Epic (Purple), Legendary (Orange), Mythical (Red)
- **Equipment Synthesis**: Combine two pieces into higher rarity
- **Material Fusion**: Use 10 different materials to add special effects (fire, ice, lightning, poison, etc.)
- **Synthesis Stone System**: Increase synthesis and fusion success rates

#### Skill System

The game includes 30+ skills covering:
- **Attack**: Multishot, Armor-piercing, Explosive, Homing Missiles
- **Elemental**: Fire Bullets, Cryo Bullets, Chain Lightning
- **Defense**: Energy Shield, Reflective Shield, Phase Shift
- **Support**: Magnetic Field, Time Dilation, Life Drain, Death Mark
- **Special**: Tactical Satellite, Barrage Storm, Energy Burst

All skills can be upgraded up to **LV5**, with each level significantly enhancing effects.

#### Enemies & Bosses

- **8 Enemy Types**: Basic, Splitter, Spinner, Sniper, Swarmer, Exploder, Healer, Vortex
- **5 Elite Types**: Shield Elite, Berserker, Mage, Assassin, Commander
- **Multiple Bosses**: Each boss has multi-phase attack patterns, including Destroyer, Carrier, Core, Void Boss, Chaos Boss, etc.

#### Game Modes

- **Infinite Wave Mode**: Defeat enemies to increase wave progress, summon boss when progress bar is full
- **Wave System**: Each wave becomes progressively stronger (HP, attack, speed increase)
- **Encounter System**: Random positive/negative/neutral effect at the start of each game

### 🚀 Quick Start

#### Requirements

- Node.js 18+
- npm or yarn

#### Installation

1. **Clone the repository**

```bash
git clone https://github.com/Huangjp0915/sky-vanguard-roguelite-shmup.git
cd sky-vanguard-roguelite-shmup
```

2. **Install dependencies**

```bash
npm install
```

3. **Start development server**

```bash
npm run dev
```

4. **Open the game**

Open your browser and visit [http://localhost:3000](http://localhost:3000) / [http://localhost:3002](http://localhost:3002), It depends on what port you provide.

#### Build for Production

```bash
# Build
npm run build

# Start production server
npm start
```

### 🎮 Controls

#### Keyboard

- **W / ↑** - Move up
- **A / ←** - Move left
- **S / ↓** - Move down
- **D / →** - Move right
- **Space** - Activate active skill (varies by ship type)
- **ESC** - Pause game

#### Touch Controls

- Touch anywhere on screen to move ship towards that position
- Double tap to activate active skill

### 🛠️ Tech Stack

- **Framework**: Next.js 15 (App Router)
- **UI Library**: React 19
- **Language**: TypeScript 5.9
- **Styling**: Tailwind CSS 4.1
- **Animation**: Motion (Framer Motion)
- **Icons**: Lucide React
- **Game Rendering**: HTML5 Canvas API
- **State Management**: React Hooks + localStorage

### 📁 Project Structure

```
sky-vanguard-roguelite-shmup/
├── app/                      # Next.js app directory
│   ├── layout.tsx           # Root layout
│   ├── page.tsx             # Main page
│   ├── globals.css           # Global styles
│   └── icon.svg              # App icon
├── components/               # React components
│   ├── Game.tsx             # Main game component
│   └── Hangar.tsx            # Hangar interface component
├── lib/
│   └── game/                 # Game core logic
│       ├── GameEngine.ts    # Game engine core class
│       ├── storage.ts        # Data persistence
│       ├── types.ts          # TypeScript type definitions
│       ├── itemUtils.ts      # Equipment generation utilities
│       ├── taskUtils.ts      # Task system utilities
│       ├── encounterUtils.ts # Encounter system utilities
│       └── entities/         # Game entity classes
│           ├── Player.ts     # Player entity
│           ├── Enemy.ts      # Enemy entity
│           ├── Bullet.ts     # Bullet entity
│           ├── Particle.ts   # Particle effects
│           └── Drop.ts       # Drop items
├── public/                   # Static assets
├── package.json              # Project configuration
└── README.md                 # Project documentation
```

### 🎯 Core Design

#### Performance Optimization

- **Object Pooling**: All game entities (bullets, enemies, particles, drops) use object pools to reduce GC pressure
- **Rendering Optimization**: Canvas rendering uses dirty rectangle updates, HUD updates throttled to 100ms
- **State Separation**: Game logic completely separated from React components to avoid unnecessary re-renders

#### Data Persistence

- Uses `localStorage` for auto-save
- Supports complete data persistence for game state, equipment, tasks, achievements
- SSR compatible, avoids hydration errors

### 📝 Development

#### Run Development Environment

```bash
npm run dev
```

#### Code Linting

```bash
npm run lint
```

#### Clean Build Cache

```bash
npm run clean
```

### 🤝 Contributing

Issues and Pull Requests are welcome!

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

### 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

### 🙏 Acknowledgments

- Thanks to all developers who contributed to this project
- Inspired by classic Roguelite games and bullet hell shooters

---

<div align="center">

**Made with ❤️ by the Sky Vanguard Team**

⭐ Star this repo if you find it helpful!

</div>
