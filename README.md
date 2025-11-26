# 迷途勇士 (Lost Warrior)

一款结合了多样化武器系统和角色成长的2D平台跳跃动作闯关游戏。

## 技术栈

- **前端框架**: Vue.js 3
- **游戏引擎**: Phaser.js 3
- **构建工具**: Vite
- **后端服务**: Supabase (PostgreSQL)
- **路由**: Vue Router

## 功能特性

### 核心玩法
- ✅ 固定关卡设计，难度逐步递增
- ✅ 多样化武器系统（近战、远程、特殊技能）
- ✅ 技能系统（攻击提升、防御提升、生命恢复、速度提升）
- ✅ 角色成长系统（等级、属性提升）
- ✅ 敌人系统（普通、精英、BOSS）

### 游戏系统
- ✅ 玩家移动、跳跃、攻击
- ✅ 武器选择系统
- ✅ 关卡选择界面
- ✅ 游戏结束界面
- ✅ 本地存档系统
- ✅ 奖励系统

### UI界面
- ✅ 主菜单
- ✅ 关卡选择界面
- ✅ 武器和技能选择
- ✅ 游戏内UI（生命值、关卡信息）
- ✅ 游戏结束界面

## 安装和运行

### 1. 安装依赖

```bash
npm install
```

### 2. 配置Supabase（可选）

如果需要使用云端存档功能，需要配置Supabase：

1. 在项目根目录创建 `.env` 文件
2. 添加以下配置：

```
VITE_SUPABASE_URL=your-supabase-url
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

3. 在Supabase中创建以下表：

```sql
-- 用户存档表
CREATE TABLE save_data (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id),
  game_data JSONB,
  updated_at TIMESTAMP DEFAULT NOW()
);

-- 武器表
CREATE TABLE weapons (
  id TEXT PRIMARY KEY,
  name TEXT,
  type TEXT,
  damage INTEGER,
  range INTEGER,
  cooldown INTEGER
);

-- 技能表
CREATE TABLE skills (
  id TEXT PRIMARY KEY,
  name TEXT,
  description TEXT,
  effect JSONB
);
```

### 3. 运行开发服务器

```bash
npm run dev
```

游戏将在 `http://localhost:3000` 启动

### 4. 构建生产版本

```bash
npm run build
```

## 游戏操作

- **方向键左右**: 移动
- **空格键**: 跳跃
- **X键**: 攻击

## 项目结构

```
project2/
├── src/
│   ├── config/          # 配置文件
│   │   ├── gameConfig.js    # 游戏配置
│   │   └── supabase.js      # Supabase配置
│   ├── game/            # 游戏核心逻辑
│   │   ├── entities/        # 游戏实体
│   │   │   ├── Player.js
│   │   │   ├── Enemy.js
│   │   │   ├── Weapon.js
│   │   │   └── Projectile.js
│   │   └── scenes/          # Phaser场景
│   │       └── GameScene.js
│   ├── services/        # 服务层
│   │   └── supabaseService.js
│   ├── utils/           # 工具函数
│   │   └── storage.js
│   ├── views/           # Vue视图组件
│   │   ├── MainMenu.vue
│   │   ├── LevelSelect.vue
│   │   ├── GameScene.vue
│   │   └── GameOver.vue
│   ├── router/          # 路由配置
│   │   └── index.js
│   ├── App.vue
│   └── main.js
├── index.html
├── package.json
├── vite.config.js
└── README.md
```

## 开发计划

- [ ] 添加更多关卡设计
- [ ] 实现移动平台和机关陷阱
- [ ] 添加道具系统
- [ ] 实现广告系统（激励视频）
- [ ] 添加皮肤系统
- [ ] 优化像素风格美术资源
- [ ] 添加音效和背景音乐
- [ ] 实现成就系统

## 许可证

MIT License

