# LevelPatcher 使用说明

## 概述

`LevelPatcher`（动态关卡修补器）是一个在关卡加载时对静态数据进行二次处理的系统，用于：
1. **修复死路**：自动检测并填充超过最大跳跃距离的平台间隙
2. **增强机制差异**：为不同关卡应用独特的交互机制

## 核心功能

### 1. 智能深渊填充算法 (Smart Gap Filling)

#### 检测逻辑
- 遍历当前关卡的所有静态平台
- 计算相邻平台之间的距离 `dist`
- 如果 `dist > maxJumpDistance`（默认250px），则标记为需要填充的间隙

#### 差异化填充策略

**Level 2 (森林深处)**
- 在深渊中间生成 **弹簧块 (Bouncer)**
- 强迫玩家跳在上面弹过去，而不是走过去
- 实现方式：调用 `fillGapWithBouncer(centerX, y, gapSize)`

**Level 4 (冰封山脊)**
- 在深渊中间生成 **水平移动平台 (MovingPlatform)**
- 平台水平往返移动，帮助玩家跨越间隙
- 实现方式：调用 `fillGapWithMovingPlatform(centerX, y, gapSize, 'horizontal')`

**Level 5 (熔岩深渊)**
- 在深渊中间生成 **垂直/正弦波移动平台 (MovingPlatform)**
- 平台垂直往返移动或正弦波漂浮，模拟浮石在岩浆上浮动
- 实现方式：调用 `fillGapWithMovingPlatform(centerX, y, gapSize, 'vertical')`

**Level 6 (机械要塞)**
- 在深渊之间生成 **传送带 (Conveyor)** 或连接桥
- 强调工业的连通性
- 实现方式：调用 `fillGapWithConveyor(centerX, y, gapSize)`

**其他关卡**
- 使用普通静态平台填充
- 实现方式：调用 `fillGapWithStaticPlatform(centerX, y, gapSize)`

### 2. 强化机制差异

#### Level 3 (黑暗洞穴)：黑暗模式
- **平台间歇性隐形**：每3秒消失一次，持续约1秒
- **轮廓效果**：平台隐形时显示荧光青轮廓
- **记忆难度**：玩家需要记住平台位置
- 实现方式：调用 `applyDarknessMode()`

#### Level 5 (熔岩深渊)：易碎砖机制
- **触发条件**：玩家站立在易碎砖上
- **抖动动画**：触发后开始闪烁警告
- **破碎时间**：0.5秒后平台消失
- **重生机制**：3秒后平台自动重生
- 实现方式：调用 `ensureFragileMechanic()`

## 代码实现

### LevelPatcher 类

```javascript
// 文件位置：src/game/systems/LevelPatcher.js

import { SPECIAL_PLATFORM_TYPES } from '../entities/SpecialPlatform'

export class LevelPatcher {
  constructor(scene) {
    this.scene = scene
    this.maxJumpDistance = 250 // 最大跳跃距离（像素）
    this.patchedPlatforms = [] // 记录修补时添加的平台
  }

  /**
   * 修补关卡数据
   * @param {Object} levelConfig - 关卡配置
   * @param {Array} staticPlatforms - 静态平台数组
   */
  patchLevelData(levelConfig, staticPlatforms) {
    const levelId = levelConfig?.id || this.scene.levelId || 1
    
    // 1. 智能深渊填充
    this.patchGaps(levelId, staticPlatforms)
    
    // 2. 强化机制差异
    this.applyMechanicDifferences(levelId)
  }
  
  // ... 其他方法
}
```

### 在 GameScene 中调用

```javascript
// 文件位置：src/game/scenes/GameScene.js

import { LevelPatcher } from '../systems/LevelPatcher'

// 在 create() 方法中
create() {
  // ... 其他初始化代码
  
  // 创建长关卡布局（多个区域）
  this.createLevelLayout()
  this.spawnConfiguredElevators()
  
  // 初始化关卡修补器
  this.levelPatcher = new LevelPatcher(this)
  
  // 延迟执行修补，确保所有平台都已创建
  this.time.delayedCall(100, () => {
    // 1. 先进行智能深渊填充（修补死路）
    const staticPlatforms = this.getStaticPlatforms()
    if (this.levelPatcher && this.levelConfig) {
      this.levelPatcher.patchLevelData(this.levelConfig, staticPlatforms)
    }
    
    // 2. 然后执行原有的自动生成逻辑（作为补充）
    this.autoSpawnElevatorsForGaps()
  })
}
```

## 调用时机

### 在 Vue 组件中

LevelPatcher 已经在 `GameScene` 的 `create()` 方法中自动调用，无需在 Vue 组件中手动调用。

**调用流程：**
1. 用户点击"开始挑战" → `LevelSelect.vue` 的 `startLevel()` 方法
2. 路由跳转到 `/game` → `GameScene.vue` 组件加载
3. `GameScene.vue` 的 `onMounted` 钩子创建 Phaser 游戏实例
4. Phaser 游戏实例创建 `GameScene` 场景
5. `GameScene.create()` 方法执行：
   - 创建平台布局
   - 初始化 LevelPatcher
   - 延迟100ms后调用 `patchLevelData()`

### 确保在游戏开始前修补

```javascript
// src/game/scenes/GameScene.js (已实现)

create() {
  // ... 创建平台布局
  this.createLevelLayout()
  
  // 初始化修补器
  this.levelPatcher = new LevelPatcher(this)
  
  // 延迟执行，确保所有平台都已创建
  this.time.delayedCall(100, () => {
    const staticPlatforms = this.getStaticPlatforms()
    if (this.levelPatcher && this.levelConfig) {
      this.levelPatcher.patchLevelData(this.levelConfig, staticPlatforms)
    }
  })
  
  // 创建玩家（在修补之后）
  // ... 玩家创建代码
}
```

## 配置参数

### maxJumpDistance
- **默认值**：250像素
- **说明**：最大跳跃距离，超过此距离的间隙会被自动填充
- **调整方式**：在 `LevelPatcher` 构造函数中修改

```javascript
constructor(scene) {
  this.scene = scene
  this.maxJumpDistance = 250 // 可调整此值
}
```

## 调试信息

LevelPatcher 会在控制台输出详细的调试信息：

```
[LevelPatcher] 开始修补关卡 2
[LevelPatcher] 检测到 3 个需要填充的间隙
[LevelPatcher] 填充间隙 1: [1200, 1500], 大小: 300px
[LevelPatcher] 在 x=1350 放置弹簧块
[LevelPatcher] 应用黑暗模式，45 个平台将间歇性隐形
[LevelPatcher] 关卡 2 修补完成
```

## 注意事项

1. **执行顺序**：LevelPatcher 在平台创建完成后执行（延迟100ms）
2. **避免重复**：LevelPatcher 会检查上方是否有平台可以跳过，避免重复填充
3. **性能考虑**：大量平台时，间隙检测可能需要一些时间，但通常很快
4. **重生机制**：易碎砖的重生机制已在 `SpecialPlatform.break()` 中实现

## 扩展功能

### 添加新的填充策略

在 `patchGaps()` 方法中添加新的关卡类型：

```javascript
switch (levelId) {
  case 7: // 新关卡
    this.fillGapWithCustomPlatform(centerX, y, gapSize)
    break
}
```

### 添加新的机制差异

在 `applyMechanicDifferences()` 方法中添加：

```javascript
switch (levelId) {
  case 7: // 新关卡
    this.applyCustomMechanic()
    break
}
```


