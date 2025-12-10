import { Player } from '../entities/Player'
import { Enemy } from '../entities/Enemy'
import { Weapon } from '../entities/Weapon'
import { Item } from '../entities/Item'
import { Checkpoint } from '../entities/Checkpoint'
import { SpecialPlatform, SPECIAL_PLATFORM_TYPES } from '../entities/SpecialPlatform'
import { Storage } from '../../utils/storage'
import { authService } from '../../services/auth'
import { LEVELS, ENEMY_TYPES, WEAPONS, BIOMES, ITEM_TYPES, AREA_CONFIG, SHOP_ITEMS, PLAYER_CONFIG } from '../../config/gameConfig'
import { rollWeaponInstance, formatWeaponTooltip } from '../systems/roguelite'
import { AreaSystem, RuneSystem } from '../systems/areaSystem'
import { LevelPatcher } from '../systems/LevelPatcher'
import { patchLevelData as preprocessLevelData, resolveLevelType } from '../utils/patchLevelData'

export class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' })
    this.player = null
    this.enemies = []
    this.items = [] // 道具数组
    this.platforms = null
    this.movingPlatforms = null
    this.traps = null
    this.cursors = null
    this.weapon = null
    this.levelId = 1
    this.levelConfig = null
    this.biomeConfig = null
    this.playerData = null
    this.ui = null
    this.uiTheme = null
    this.gameOver = false
    this.isPaused = false
    this.pauseMenu = null
    this.settingsMenu = null
    this.victoryShown = false
    this.victoryMessage = null
    this.backgroundLayers = [] // 保存背景层引用，用于更新
    this.backgroundDecorations = [] // 保存装饰元素（星星、云朵等）引用
    this.allEnemiesDefeated = false // 所有敌人是否被消灭
    this.rightArrowHint = null // 向右行走箭头提示
    this.rewardPopup = null // 奖励弹窗
    this.portal = null // 传送门
    this.maxPlayerX = null // 玩家最大X坐标（根据敌人位置动态调整）
    this.sectionWidth = 1280
    this.worldWidth = this.sectionWidth * 4 // 增加到4个屏幕宽度，增加关卡长度
    // 世界高度动态适应窗口高度，但保持最小720
    this.worldHeight = Math.max(720, window.innerHeight || 720)
    this.groundY = 680
    this.deathY = this.groundY + 120
    this.playerDroppingState = null
    this.settings = {
      volume: 1.0,
      fullscreen: false,
      showHints: true
    }
    this.uiUpdateTimer = 0 // UI更新节流计时器
    this.lastHealth = 0 // 上次生命值，用于检测变化
    this.platformTextureKeys = []
    this.trapTextureKeys = {}
    this.trapTexturesCreated = false
    this.tutorialHints = []
    this.ambientAudioPrepared = false
    this.soundscapeCtx = null
    this.soundscapeGain = null
    this.soundscapeOscillators = []
    this.sessionRewards = { gold: 0, exp: 0, enemies: 0, unlockedItems: [] }
    this.pendingDropTap = false
    this.nextLevelButton = null
    this.gapPatches = new Set() // 记录已修补的地面区间，避免重复铺路
    // 实例级补路函数，确保调用时一定存在
    this.forceGroundPath = (startX, endX, y) => {
      if (!this.platforms) return
      const step = 80
      const scale = 2.8
      const safeStart = Math.max(0, startX)
      const safeEnd = Math.max(safeStart, endX)
      for (let x = safeStart; x <= safeEnd; x += step) {
        this.spawnForcedPlatform(x, y, scale)
      }
    }
    this.runState = null
    this.saveNotificationText = null // 存档提示文本
    this.weaponInstance = null
    this.overlayLock = false
    this.activeOverlay = null
    this.areaSystem = null
    this.runeSystem = null
    this.currentGold = 0
    this.enemySpawnData = null
    this.enemySpawnData = [] // 敌人生成数据（用于复活时复用）
    this.patchedLevelData = null
    this.prepatchedGaps = false
    this.debugCoordsEnabled = false
    this.debugCoordsText = null
    // 存档点相关
    this.checkpoints = [] // 存档点数组
    this.lastActiveCheckpoint = null // 最后激活的存档点
    this.checkpointHint = null // 存档点交互提示
    this.checkpointStatusText = null // 存档点状态文本
    this.pendingRewardOptions = null
    this.shopOpen = false
    // 本局道具效果
    this.activeItemEffects = {
      shield: 0,
      expBonus: 0,
      goldBonus: 0,
      piercing: false,
      multiStrike: 0,
      freeze: null,
      enemySlow: 0,
      reflectDamage: 0,
      explosionOnKill: null,
      lifeStealMultiplier: 1,
      invincibility: 0,
      critChain: null,
      doubleDamage: 0,
      rangeMultiplier: 1
    }
    this.shieldValue = 0 // 当前护盾值
    this.shieldSprite = null // 护盾特效
    this.invincibilityTimer = 0 // 无敌计时器
    this.doubleDamageCount = 0 // 双倍伤害剩余次数
    this.levelPatcher = null // 关卡修补器
    this.environmentDecorationsEnabled = false // 禁用平台外装饰物
    this.deadEndZone = null // 死路豁免区（用于跳过自动填缝）
    this.flightMode = false // 是否开启飞行
  }

  rebindInput() {
    this.cursors = this.input.keyboard.createCursorKeys()
    this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE)
    this.attackKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.J)
    this.interactKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.F)
    // 添加坐标显示快捷键（C键）
    this.coordKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.C)
    // 添加检查空气墙快捷键（V键）
    this.checkAirWallKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.V)
    // 飞行模式开关（默认使用L键）
    this.flightToggleKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.L)
    this.wasd = {
      left: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      right: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      up: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      down: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S)
    }
    this.dropKey = this.wasd.down
    this.pauseKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC)
    this.altInteractKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R)
    this.secondaryInteractKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E)
    this.attributesKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.T)
    this.debugCoordKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.O)
  }

  init(data) {
    this.levelId = data?.levelId || 1
    this.levelConfig = LEVELS.find(l => l.id === this.levelId) || LEVELS[0]
    const biomeKey = this.levelConfig?.biome || 'dawnValley'
    this.biomeConfig = BIOMES[biomeKey] || Object.values(BIOMES)[0]
    this.uiTheme = {
      panel: this.biomeConfig?.uiPanel ?? 0x0f1630,
      accent: this.biomeConfig?.uiAccent ?? 0x6bffb4,
      text: this.biomeConfig?.uiText ?? '#ffffff'
    }
    // 每次初始化时重新加载玩家数据，确保武器升级等数据是最新的
    this.playerData = Storage.getOrCreatePlayerData()
    // 初始化区域系统和符文系统
    this.areaSystem = new AreaSystem(this.levelId)
    this.runeSystem = new RuneSystem()
    this.levelPatcher = new LevelPatcher(this)
    this.patchedLevelData = data?.patchedLevelData || null
    this.prepatchedGaps = false
    this.currentGold = this.playerData.gold || 0
    // 保存进入关卡时的初始金币和经验，用于死亡时回滚
    this.initialGold = this.playerData.gold || 0
    this.initialExp = this.playerData.exp || 0
    // 在init中更新世界高度以适应窗口
    this.worldHeight = Math.max(720, this.scale.gameSize.height || window.innerHeight || 720)
    // 更新世界宽度以适应区域系统（6个区域，每个640px）
    this.worldWidth = AREA_CONFIG.AREA_WIDTH * AREA_CONFIG.TOTAL_AREAS
  }

  create() {
    // 重新加载玩家数据，确保武器升级等数据是最新的（从商店返回时）
    this.playerData = Storage.getOrCreatePlayerData()
    // 音频保护：禁用 Phaser 自动挂起/恢复，避免 closed AudioContext 抛错
    if (this.sound) {
      this.sound.pauseOnBlur = false
      this.sound.pauseOnHide = false
      const ctx = this.sound.context
      if (ctx && ctx.state === 'closed') {
        // 彻底关闭已失效的上下文，防止后续 resume/suspend 调用
        try { ctx.close?.() } catch (e) {}
      }
    }
    
    // 更新世界高度以适应实际窗口高度
    const gameHeight = this.scale.gameSize.height || window.innerHeight || 720
    this.worldHeight = Math.max(720, gameHeight)
    
    // 存档点UI状态文本
    this.checkpointStatusText = this.add.text(10, 60, '存档点：未激活', {
      fontFamily: 'Arial',
      fontSize: '14px',
      fill: '#ff0000',
      stroke: '#000',
      strokeThickness: 2
    }).setScrollFactor(0)
    
    // 设置世界边界（不阻止玩家移动，只用于相机和敌人）
    this.physics.world.setBounds(0, 0, this.worldWidth, this.worldHeight, false, false, false, false) // 禁用所有边界碰撞
    
    // 监听全屏状态变化和窗口大小变化
    this.scale.on('fullscreenchange', () => {
      this.settings.fullscreen = this.scale.isFullscreen
      this.saveSettings()
      // 更新世界高度以适应全屏
      const gameHeight = this.scale.gameSize.height || window.innerHeight || 720
      this.worldHeight = Math.max(720, gameHeight)
      this.physics.world.setBounds(0, 0, this.worldWidth, this.worldHeight, false, false, false, false) // 禁用所有边界碰撞
      this.cameras.main.setBounds(0, 0, this.worldWidth, this.worldHeight)
      // 更新背景以适应新高度
      this.updateBackground()
      // 如果设置菜单已打开，更新全屏按钮文本
      if (this.settingsMenu && this.settingsMenu.fullscreenText) {
        this.settingsMenu.fullscreenText.setText(this.scale.isFullscreen ? '退出全屏' : '进入全屏')
      }
    })
    
    // 监听窗口大小变化
    this.scale.on('resize', () => {
      const gameHeight = this.scale.gameSize.height || window.innerHeight || 720
      const newWorldHeight = Math.max(720, gameHeight)
      if (newWorldHeight !== this.worldHeight) {
        this.worldHeight = newWorldHeight
        this.physics.world.setBounds(0, 0, this.worldWidth, this.worldHeight, false, false, false, false) // 禁用所有边界碰撞
        this.cameras.main.setBounds(0, 0, this.worldWidth, this.worldHeight)
        // 更新背景以适应新高度
        this.updateBackground()
      }
    })
    
    // 创建多层背景（平铺整个关卡）
    this.createBackground()
    this.prepareAmbientAudio()

    // 创建多主题的平台纹理
    this.createPlatformTextures()
    
    // 创建环境装饰纹理
    this.createEnvironmentTextures()

    // 创建平台
    this.platforms = this.physics.add.staticGroup()
    // 移动平台组（重启时保持存在）
    this.movingPlatforms = this.physics.add.group({ allowGravity: false, immovable: true })
    this.specialPlatforms = null
    this.traps = this.physics.add.staticGroup()
    
    // 加载设置（必须在创建提示之前）
    this.loadSettings()
    
    // 创建长关卡布局（多个区域）
    this.createLevelLayout()
    this.createTutorialHints()

    // 初始化sessionRewards，确保击败敌人数量为0（不从playerData读取）
    this.sessionRewards = { gold: 0, exp: 0, enemies: 0, unlockedItems: [] }
    // 确保playerData中的enemiesDefeated也被重置为0（如果存在）
    if (this.playerData && this.playerData.enemiesDefeated !== undefined) {
      this.playerData.enemiesDefeated = 0
    }
    
    // 清除临时道具效果（确保每次进入新关卡时都是空的）
    if (this.playerData) {
      this.playerData.tempItemEffects = {}
      console.log('已清除临时道具效果（新关卡）')
    }

    // 创建玩家
    this.player = new Player(this, 100, 600, this.playerData)
    // 移除世界边界限制，让玩家可以自由移动
    this.player.setCollideWorldBounds(false)
    // 确保重力是启用的（修复不掉落问题）
    this.player.body.setAllowGravity(true)
    // 确保所有碰撞检测都是启用的
    this.player.body.checkCollision.down = true
    this.player.body.checkCollision.up = true
    this.player.body.checkCollision.left = true
    this.player.body.checkCollision.right = true
    // 保存collider引用，以便在穿透平台时临时禁用
    // 使用回调函数过滤不可见平台，避免空气墙
    this.playerPlatformCollider = this.physics.add.collider(
      this.player, 
      this.platforms,
      null, // 碰撞回调
      (player, platform) => {
        // 只允许可见平台产生碰撞，删除空气墙
        return platform.visible && platform.alpha >= 0.1
      },
      this
    )
    if (this.traps) {
      this.playerTrapCollider = this.physics.add.overlap(
        this.player,
        this.traps,
        this.handleTrapCollision,
        null,
        this
      )
    }

    // 敌人已在createWeapon中创建，这里不再重复创建
    // this.createEnemies()
    
    // 创建道具
    // 不再创建地图上的掉落品
    // this.createItems()
    
    // 创建存档点
    this.createCheckpoints()
    
    // 创建传送门（在世界右侧）
    this.createPortal()
    
    // 不再需要初始化最大X坐标限制

    // 创建武器
    const currentWeaponId = this.playerData.currentWeapon || 'sword'
    this.weaponInstance = rollWeaponInstance(currentWeaponId, {}) || WEAPONS[currentWeaponId]
    const baseWeaponConfig = this.weaponInstance || WEAPONS[currentWeaponId]
    
    // 确保 baseWeaponConfig 存在
    if (!baseWeaponConfig) {
      console.warn(`武器配置不存在: ${currentWeaponId}，使用默认武器 sword`)
      // 如果武器不存在，更新玩家数据中的当前武器为 sword
      if (this.playerData.currentWeapon === currentWeaponId) {
        this.playerData.currentWeapon = 'sword'
        Storage.savePlayerData(this.playerData)
      }
      const defaultWeapon = WEAPONS['sword']
      if (!defaultWeapon) {
        console.error('默认武器 sword 也不存在！')
        return
      }
      this.weaponInstance = defaultWeapon
      const weaponConfig = { ...defaultWeapon }
      const weaponLevels = this.playerData.weaponLevels || {}
      const weaponLevel = weaponLevels['sword'] || 1
      weaponConfig.weaponLevel = weaponLevel
      const baseRange = defaultWeapon.range || 50
      weaponConfig.range = baseRange + (weaponLevel - 1) * 5
      weaponConfig.originalRange = baseRange
      const baseDamage = defaultWeapon.damage || 10
      weaponConfig.damage = baseDamage + (weaponLevel - 1) * 2
      weaponConfig.baseDamage = baseDamage
      // 先创建敌人，再应用道具效果，防止开局伤害
      this.createEnemies()
      
      // 确保击败敌人数量为0
      if (this.sessionRewards) {
        this.sessionRewards.enemies = 0
      }
      
      this.applyItemEffects()
      this.weapon = new Weapon(this, this.player, weaponConfig)
      return
    }
    
    // 创建武器配置副本，避免修改原始配置
    const weaponConfig = { ...baseWeaponConfig }
    // 应用武器等级
    const weaponLevels = this.playerData.weaponLevels || {}
    const weaponLevel = weaponLevels[currentWeaponId] || 1
    weaponConfig.weaponLevel = weaponLevel
    // 确保范围正确应用等级加成（每级+5范围）
    const baseRange = (baseWeaponConfig && baseWeaponConfig.range) ? baseWeaponConfig.range : (WEAPONS[currentWeaponId]?.range || 50)
    weaponConfig.range = baseRange + (weaponLevel - 1) * 5
    weaponConfig.originalRange = baseRange // 保存原始范围
    // 确保伤害也正确应用等级加成（每级+2伤害）
    const baseDamage = (baseWeaponConfig && (baseWeaponConfig.rolledDamage || baseWeaponConfig.damage)) ? (baseWeaponConfig.rolledDamage || baseWeaponConfig.damage) : (WEAPONS[currentWeaponId]?.damage || 10)
    weaponConfig.damage = baseDamage + (weaponLevel - 1) * 2
    weaponConfig.baseDamage = baseDamage // 保存基础伤害
    console.log(`创建武器: ${currentWeaponId}, 等级: ${weaponLevel}, 基础伤害: ${baseDamage}, 升级后伤害: ${weaponConfig.damage}, 基础范围: ${baseRange}, 升级后范围: ${weaponConfig.range}`)
    
    // 先创建敌人，再应用道具效果，防止开局伤害
    this.createEnemies()
    
    // 确保击败敌人数量为0
    if (this.sessionRewards) {
      this.sessionRewards.enemies = 0
    }
    
    // 应用道具效果
    this.applyItemEffects()
    this.weapon = new Weapon(this, this.player, weaponConfig)

    // 输入控制 - 确保键盘输入可用
    this.rebindInput()
    
    // 设置已在前面加载

    // 设置相机跟随玩家 - 使用更快的跟随速度以减少延迟感
    this.cameras.main.setBounds(0, 0, this.worldWidth, this.worldHeight)
    this.cameras.main.startFollow(this.player, true, 0.05, 0.05)
    this.cameras.main.setDeadzone(200, 200)
    // 设置相机缩放以适应全屏
    this.cameras.main.setZoom(1)

    // 创建UI（固定在相机上）
    this.createUI()
    this.updateObjectiveProgressText(0, this.levelConfig.enemyCount || 10)


    // 监听场景生命周期事件，安全清理音频
    this.events.once('shutdown', () => {
      this.cleanupSoundscape()
    }, this)
    this.events.once('destroy', () => {
      this.cleanupSoundscape()
    }, this)
    // 监听暂停/恢复事件，安全处理 AudioContext
    this.events.on('pause', () => {
      if (this.soundscapeCtx && this.soundscapeCtx.state !== 'closed') {
        this.soundscapeCtx.suspend().catch(() => {
          // 静默处理 suspend 失败
        })
      }
    })
    this.events.on('resume', () => {
      if (this.soundscapeCtx && this.soundscapeCtx.state !== 'closed') {
        this.soundscapeCtx.resume().catch(() => {
          // 静默处理 resume 失败
        })
      }
    })
  }
  
  createBackground() {
    try {
      // 清除旧的背景层
      if (this.backgroundLayers && this.backgroundLayers.length > 0) {
        this.backgroundLayers.forEach(layer => {
          if (layer && layer.destroy) layer.destroy()
        })
        this.backgroundLayers = []
      }
      
      // 清除旧的装饰元素
      if (this.backgroundDecorations && this.backgroundDecorations.length > 0) {
        this.backgroundDecorations.forEach(decoration => {
          if (decoration && decoration.destroy) decoration.destroy()
        })
        this.backgroundDecorations = []
      }
      
      const biome = this.biomeConfig || {}
    // 根据关卡ID增强视觉差异
    const levelMultiplier = this.levelId || 1
    const skyTop = biome.skyTop ?? 0x2c3e50
    const skyBottom = biome.skyBottom ?? 0x34495e
    // 根据关卡调整颜色深度和色调
    const colorShift = (levelMultiplier - 1) * 0.1
    const farMountains = this.adjustColor(biome.farMountains ?? 0x1a252f, colorShift)
    const midMountains = this.adjustColor(biome.midMountains ?? 0x2c3e50, colorShift)
    const nearMountains = this.adjustColor(biome.nearMountains ?? 0x3b4b63, colorShift)
    const starColor = biome.starColor ?? 0xffffff
    const moonColor = biome.moonColor ?? 0xf0f0f0
    
    // 背景层1：天空渐变
    const bg1 = this.add.graphics()
    bg1.fillGradientStyle(skyTop, skyTop, skyBottom, skyBottom, 1)
    bg1.fillRect(0, 0, this.worldWidth, this.worldHeight)
    bg1.setDepth(-110)
    bg1.setScrollFactor(0)
    this.backgroundLayers.push(bg1)
    
    // 背景层2：远山
    const bg2 = this.add.graphics()
    bg2.fillStyle(farMountains, 0.7)
    for (let x = 0; x < this.worldWidth; x += 360) {
      const height = Phaser.Math.Between(140, 240)
      bg2.fillTriangle(
        x, this.worldHeight,
        x + 180, this.worldHeight - height,
        x + 360, this.worldHeight
      )
    }
    bg2.setDepth(-100)
    bg2.setScrollFactor(0.15)
    this.backgroundLayers.push(bg2)
    
    // 背景层3：中景山
    const bg3 = this.add.graphics()
    bg3.fillStyle(midMountains, 0.8)
    for (let x = 0; x < this.worldWidth; x += 280) {
      const height = Phaser.Math.Between(180, 280)
      bg3.fillTriangle(
        x, this.worldHeight,
        x + 140, this.worldHeight - height,
        x + 280, this.worldHeight
      )
    }
    bg3.setDepth(-90)
    bg3.setScrollFactor(0.25)
    this.backgroundLayers.push(bg3)
    
    // 背景层4：近景山体
    const bg4 = this.add.graphics()
    bg4.fillStyle(nearMountains, 0.9)
    for (let x = 0; x < this.worldWidth; x += 220) {
      const height = Phaser.Math.Between(220, 320)
      bg4.fillTriangle(
        x, this.worldHeight,
        x + 110, this.worldHeight - height,
        x + 220, this.worldHeight
      )
    }
    bg4.setDepth(-80)
    bg4.setScrollFactor(0.35)
    this.backgroundLayers.push(bg4)
    
    // 星星/光点
    for (let i = 0; i < 60; i++) {
      const star = this.add.circle(
        Phaser.Math.Between(0, this.worldWidth),
        Phaser.Math.Between(0, this.worldHeight / 2),
        Phaser.Math.Between(1, 3),
        starColor,
        Phaser.Math.FloatBetween(0.4, 0.9)
      )
      star.setDepth(-70)
      star.setScrollFactor(0.05)
      this.backgroundDecorations.push(star)
      this.tweens.add({
        targets: star,
        alpha: { from: 0.2, to: 1 },
        duration: Phaser.Math.Between(2500, 5000),
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      })
    }
    
    // 云朵
    for (let i = 0; i < 15; i++) {
      const cloudX = Phaser.Math.Between(0, this.worldWidth)
      const cloudY = Phaser.Math.Between(50, 250)
      const cloud = this.createPixelCloud(cloudX, cloudY, biome.cloudColor)
      if (cloud) {
        cloud.setScrollFactor(0.2)
        this.backgroundDecorations.push(cloud)
      }
    }
    
    // 月亮/光晕
    const moon = this.add.circle(
      this.worldWidth * 0.8,
      120,
      40,
      moonColor,
      0.85
    )
    moon.setDepth(-60)
    moon.setScrollFactor(0.05)
    this.backgroundDecorations.push(moon)
    const moonGlow = this.add.circle(
      this.worldWidth * 0.8,
      120,
      60,
      moonColor,
      0.2
    )
    moonGlow.setDepth(-61)
    moonGlow.setScrollFactor(0.05)
    this.backgroundDecorations.push(moonGlow)
    } catch (error) {
      console.error('创建背景时出错:', error)
      // 如果背景创建失败，至少确保有一个简单的背景色
      // Phaser配置中已经设置了backgroundColor，所以不会显示蓝屏
    }
  }

  prepareAmbientAudio() {
    if (this.ambientAudioPrepared) return
    this.ambientAudioPrepared = true
    this.input.once('pointerdown', () => this.startAmbientAudio())
  }

  startAmbientAudio() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext
    if (!AudioContextClass) return
    try {
      if (!this.soundscapeCtx || this.soundscapeCtx.state === 'closed') {
        this.soundscapeCtx = new AudioContextClass()
      }
      if (!this.soundscapeCtx || this.soundscapeCtx.state === 'closed') {
        return
      }
      // 如果处于 suspended 状态，尝试恢复（确保不是 closed 状态）
      if (this.soundscapeCtx.state === 'suspended') {
        this.soundscapeCtx.resume().catch((error) => {
          // 如果恢复失败（可能是 closed 状态），静默处理，避免控制台错误
          // console.warn('无法恢复 AudioContext:', error)
          return
        })
      } else if (this.soundscapeCtx.state === 'closed') {
        // 如果已经关闭，无法使用，创建新的
        try {
          this.soundscapeCtx = new AudioContextClass()
        } catch (e) {
        return
        }
      }
      if (this.soundscapeOscillators.length > 0) {
        this.updateSoundscapeVolume()
        return
      }
      this.soundscapeGain = this.soundscapeCtx.createGain()
      this.soundscapeGain.gain.value = 0.05 * (this.settings.volume || 1)
      this.soundscapeGain.connect(this.soundscapeCtx.destination)
      const chord = this.biomeConfig?.soundscape || [164, 207, 246]
      chord.forEach(freq => {
        const osc = this.soundscapeCtx.createOscillator()
        osc.type = 'sine'
        osc.frequency.value = freq
        osc.connect(this.soundscapeGain)
        osc.start()
        this.soundscapeOscillators.push(osc)
      })
    } catch (error) {
      console.warn('Ambient audio unavailable', error)
    }
  }

  updateSoundscapeVolume() {
    if (this.soundscapeGain) {
      this.soundscapeGain.gain.value = 0.05 * (this.settings.volume || 1)
    }
  }

  cleanupSoundscape() {
    if (this.soundscapeOscillators) {
      this.soundscapeOscillators.forEach(osc => {
        try {
          osc.stop()
        } catch (e) {
          // ignore
        }
      })
      this.soundscapeOscillators = []
    }
    if (this.soundscapeGain) {
      try {
        this.soundscapeGain.disconnect()
      } catch (e) {}
      this.soundscapeGain = null
    }
    if (this.soundscapeCtx) {
      try {
        // 在清理前检查状态，避免操作已关闭的 AudioContext
        if (this.soundscapeCtx.state !== 'closed') {
          // 只尝试 suspend，不关闭，让 Phaser 管理生命周期
          this.soundscapeCtx.suspend().catch(() => {
            // 如果 suspend 失败（可能已关闭），静默处理
          })
        }
      } catch (e) {
        // ignore
      }
      // 清理引用
      this.soundscapeCtx = null
    }
    
    // 清理 Phaser 的音频上下文（如果存在）
    if (this.sound && this.sound.context) {
      try {
        const phaserContext = this.sound.context
        // 如果 Phaser 的 AudioContext 已关闭，不要尝试操作它
        if (phaserContext && phaserContext.state === 'closed') {
          // 已关闭，不需要操作
        }
      } catch (e) {
        // ignore
      }
    }
  }
  
  updateBackground() {
    // 更新背景以适应新的世界高度
    // 直接调用createBackground，它会清除旧的背景并创建新的
    this.createBackground()
  }
  
  adjustColor(color, shift) {
    // 根据关卡调整颜色，使不同关卡有明显视觉差异
    const r = (color >> 16) & 0xff
    const g = (color >> 8) & 0xff
    const b = color & 0xff
    
    // 根据关卡ID调整色调
    const levelId = this.levelId || 1
    let newR = r, newG = g, newB = b
    
    if (levelId === 1) {
      // 第一关：保持原色
    } else if (levelId === 2) {
      // 第二关：偏蓝绿色调
      newR = Math.max(0, Math.min(255, r - 20))
      newG = Math.max(0, Math.min(255, g + 10))
      newB = Math.max(0, Math.min(255, b + 15))
    } else if (levelId === 3) {
      // 第三关：偏红色调
      newR = Math.max(0, Math.min(255, r + 25))
      newG = Math.max(0, Math.min(255, g - 15))
      newB = Math.max(0, Math.min(255, b - 20))
    }
    
    return (newR << 16) | (newG << 8) | newB
  }
  
  createPixelCloud(x, y, color = 0x888888) {
    const cloud = this.add.graphics()
    cloud.fillStyle(color, 0.5)
    cloud.fillCircle(x, y, 25)
    cloud.fillCircle(x + 20, y, 30)
    cloud.fillCircle(x + 40, y, 25)
    cloud.fillCircle(x + 15, y - 12, 20)
    cloud.fillCircle(x + 30, y - 12, 20)
    cloud.setDepth(-65)
    return cloud // 返回graphics对象以便管理
  }
  
  createEnvironmentTextures() {
    const decoration = this.biomeConfig?.decoration || {}
    const foliage = decoration.foliage ?? 0x228b22
    const rockColor = decoration.rock ?? 0x696969
    const accent = decoration.floraAccent ?? 0x9ef4ff
    const trunk = 0x4b2e14
    const pixelSize = 2
    
    // 树木
    const treeKey = `tree_${this.biomeConfig?.id || 'default'}`
    if (!this.textures.exists(treeKey)) {
      const treeGraphics = this.add.graphics()
      treeGraphics.fillStyle(trunk, 1)
    treeGraphics.fillRect(8 * pixelSize, 10 * pixelSize, 4 * pixelSize, 10 * pixelSize)
      treeGraphics.fillStyle(foliage, 1)
    treeGraphics.fillCircle(10 * pixelSize, 10 * pixelSize, 8 * pixelSize)
    treeGraphics.fillCircle(6 * pixelSize, 8 * pixelSize, 6 * pixelSize)
    treeGraphics.fillCircle(14 * pixelSize, 8 * pixelSize, 6 * pixelSize)
      treeGraphics.fillStyle(accent, 0.6)
      treeGraphics.fillCircle(10 * pixelSize, 6 * pixelSize, 3 * pixelSize)
      treeGraphics.generateTexture(treeKey, 20 * pixelSize, 20 * pixelSize)
    treeGraphics.destroy()
    }
    
    // 石头
    const stoneKey = `stone_${this.biomeConfig?.id || 'default'}`
    if (!this.textures.exists(stoneKey)) {
    const stoneGraphics = this.add.graphics()
      stoneGraphics.fillStyle(rockColor, 1)
    stoneGraphics.fillCircle(8, 8, 8)
      const highlight = Phaser.Display.Color.Interpolate.ColorWithColor(
        Phaser.Display.Color.ValueToColor(rockColor),
        Phaser.Display.Color.ValueToColor(0xffffff),
        2,
        1
      )
      const highlightColor = Phaser.Display.Color.GetColor(highlight.r, highlight.g, highlight.b)
      stoneGraphics.fillStyle(highlightColor, 0.4)
      stoneGraphics.fillCircle(10, 6, 4)
      stoneGraphics.generateTexture(stoneKey, 16, 16)
    stoneGraphics.destroy()
    }
    
    // 草丛与晶石
    const grassKey = `grass_${this.biomeConfig?.id || 'default'}`
    if (!this.textures.exists(grassKey)) {
    const grassGraphics = this.add.graphics()
      grassGraphics.fillStyle(foliage, 1)
    for (let i = 0; i < 5; i++) {
      const x = i * 3
      const height = Phaser.Math.Between(3, 6)
      grassGraphics.fillRect(x, 8 - height, 2, height)
    }
      grassGraphics.fillStyle(accent, 0.8)
      grassGraphics.fillTriangle(2, 2, 4, 0, 6, 2)
      grassGraphics.generateTexture(grassKey, 16, 10)
    grassGraphics.destroy()
  }
  
    const crystalKey = `crystal_${this.biomeConfig?.id || 'default'}`
    if (!this.textures.exists(crystalKey)) {
      const crystalGraphics = this.add.graphics()
      crystalGraphics.fillStyle(accent, 0.9)
      crystalGraphics.fillTriangle(8, 0, 0, 16, 16, 16)
      crystalGraphics.fillStyle(0xffffff, 0.6)
      crystalGraphics.fillTriangle(8, 2, 4, 12, 12, 12)
      crystalGraphics.generateTexture(crystalKey, 16, 18)
      crystalGraphics.destroy()
    }
    
    this.environmentTextures = {
      tree: treeKey,
      stone: stoneKey,
      grass: grassKey,
      crystal: crystalKey
    }
  }
  
  createPlatformTextures() {
    console.log('=== 创建平台纹理开始 ===')
    const palette = this.biomeConfig?.platform || {
      top: 0x228b22,
      soilLight: 0x8b4513,
      soilDark: 0x4a2c15,
      detail: 0xa0522d
    }
    const biomeId = this.biomeConfig?.id || 'default'
    console.log(`生物群系: ${biomeId}, 调色板:`, palette)
    
    const variants = [
      { key: 'base', accent: palette.detail },
      { key: 'accent', accent: this.biomeConfig?.decoration?.floraAccent || 0xfff07a },
      { key: 'stone', accent: this.biomeConfig?.decoration?.rock || 0x888888 }
    ]
    
    this.platformTextureKeys = variants.map((variant, index) => {
      const textureKey = `platform_${biomeId}_${variant.key}`
      console.log(`正在处理变体 ${index}: ${variant.key}, 纹理键: ${textureKey}`)
      
      if (!this.textures.exists(textureKey)) {
        const platformGraphics = this.add.graphics()
        const width = 100
        const height = 24
        const topHeight = 6
        const wallThickness = 3 // 墙体厚度
        
        // 绘制平台图形
        // 左侧墙体（深色阴影，增加立体感）
        platformGraphics.fillStyle(palette.soilDark, 1)
        platformGraphics.fillRect(0, topHeight, wallThickness, height - topHeight)
        // 左侧墙体高光
        platformGraphics.fillStyle(palette.soilLight, 0.3)
        platformGraphics.fillRect(0, topHeight, 1, height - topHeight)
        
        // 右侧墙体（深色阴影）
        platformGraphics.fillStyle(palette.soilDark, 1)
        platformGraphics.fillRect(width - wallThickness, topHeight, wallThickness, height - topHeight)
        // 右侧墙体阴影（更暗）
        platformGraphics.fillStyle(0x000000, 0.2)
        platformGraphics.fillRect(width - wallThickness, topHeight, 1, height - topHeight)
        
        // 土层主体
        platformGraphics.fillStyle(palette.soilDark, 1)
        platformGraphics.fillRect(wallThickness, topHeight, width - wallThickness * 2, height - topHeight)
        platformGraphics.fillStyle(palette.soilLight, 0.8)
        for (let x = wallThickness; x < width - wallThickness; x += 4) {
          platformGraphics.fillRect(x, topHeight + Phaser.Math.Between(0, 4), 3, 4)
        }
        
        // 顶部草皮（延伸到墙体上方）
        platformGraphics.fillStyle(palette.top, 1)
        for (let x = 0; x < width; x += 2) {
          const grassHeight = Phaser.Math.Between(3, 6)
          platformGraphics.fillRect(x, 0, 2, grassHeight)
        }
        
        // 墙体顶部边缘（连接草皮和墙体）
        platformGraphics.fillStyle(palette.soilDark, 0.8)
        platformGraphics.fillRect(0, topHeight - 1, wallThickness, 1)
        platformGraphics.fillRect(width - wallThickness, topHeight - 1, wallThickness, 1)
        
        // 细节纹理（避开墙体）
        platformGraphics.lineStyle(1, palette.detail, 0.5)
        for (let y = topHeight; y < height; y += 4) {
          platformGraphics.beginPath()
          platformGraphics.moveTo(wallThickness, y)
          platformGraphics.lineTo(width - wallThickness, y + Phaser.Math.Between(-1, 1))
          platformGraphics.strokePath()
        }
        
        // 额外主题装饰（避开墙体）
        if (variant.key === 'accent') {
          platformGraphics.fillStyle(variant.accent, 0.9)
          for (let x = 10 + wallThickness; x < width - wallThickness - 10; x += 28) {
            platformGraphics.fillTriangle(x, topHeight, x + 6, 6, x + 12, topHeight)
          }
        } else if (variant.key === 'stone') {
          platformGraphics.fillStyle(variant.accent, 0.6)
          for (let x = 5 + wallThickness; x < width - wallThickness - 5; x += 18) {
            platformGraphics.fillRect(x, topHeight + 6, 10, 6)
          }
        } else {
          // Base variant decoration
          platformGraphics.fillStyle(variant.accent, 0.6)
          for (let i = 0; i < 12; i++) {
            const dotX = Phaser.Math.Between(wallThickness, width - wallThickness)
            const dotY = Phaser.Math.Between(topHeight + 4, height - 2)
            platformGraphics.fillCircle(dotX, dotY, 1.5)
          }
        }
        
        platformGraphics.generateTexture(textureKey, width, height)
        console.log(`成功创建纹理: ${textureKey}`)
    platformGraphics.destroy()
      } else {
        console.log(`纹理已存在: ${textureKey}`)
      }
      return textureKey
    })
    console.log(`平台纹理键数组:`, this.platformTextureKeys)
    console.log('=== 创建平台纹理结束 ===')
  }

  getPlatformTexture(index = 0) {
    if (!this.platformTextureKeys || this.platformTextureKeys.length === 0) {
      return 'platform'
    }
    return this.platformTextureKeys[index % this.platformTextureKeys.length]
  }

  spawnPlatform(x, y, scaleX = 1, scaleY = 1, variantIndex = 0) {
    const textureKey = this.getPlatformTexture(variantIndex)
    
    // 确保纹理存在，如果不存在则使用默认纹理
    if (!this.textures.exists(textureKey)) {
      console.warn(`平台纹理不存在: ${textureKey}，使用默认纹理`)
      // 如果纹理不存在，不创建平台，避免空气墙
      return null
    }
    
    const platform = this.platforms.create(x, y, textureKey)
    if (!platform) return null
    
    // 立即检查：如果平台没有纹理，立即销毁（防止空气墙）
    if (!platform.texture || !platform.texture.key) {
      console.error(`平台缺少纹理（空气墙），立即销毁: x=${x}, y=${y}`)
      if (platform.body) {
        platform.body.enable = false // 先禁用碰撞体
      }
      platform.destroy()
      return null
    }
    
    // 强制确保平台可见（所有可行走区域都必须有墙体显示）
    platform.setVisible(true)
    platform.setAlpha(1)
    platform.setDepth(5) // 确保在正确层级显示
    
    // 立即检查：如果平台不可见，立即销毁（防止空气墙）
    if (!platform.visible || platform.alpha < 0.1) {
      console.error(`发现不可见平台（空气墙），立即销毁: x=${x}, y=${y}`)
      if (platform.body) {
        platform.body.enable = false // 先禁用碰撞体
      }
      platform.destroy()
      return null
    }
    
    // 检查平台是否在合理范围内（防止异常位置的平台）
    // 处理y坐标为undefined的情况，设置默认值0
    y = y || 0;
    const worldWidth = AREA_CONFIG.AREA_WIDTH * AREA_CONFIG.TOTAL_AREAS;
    if (x < -1000 || x > worldWidth + 1000 || y < -1000 || y > 3000) {
      console.error(`发现位置异常的平台，立即销毁: x=${x}, y=${y}`)
      if (platform.body) {
        platform.body.enable = false
      }
      platform.destroy()
      return null
    }
    
    // 设置缩放
    platform.setScale(scaleX, scaleY)
    
    // 确保碰撞体精确匹配平台视觉大小，不能超出视觉边界
    const baseWidth = 100
    const baseHeight = 24
    const displayWidth = baseWidth * scaleX
    const displayHeight = baseHeight * scaleY
    const collisionPadding = 4 // 增加墙体/平台的碰撞厚度，防止角色卡入
    
    // 立即设置碰撞体大小
    if (platform.body && platform.body.setSize) {
      platform.body.setSize(displayWidth + collisionPadding, displayHeight + collisionPadding, true)
      platform.body.setOffset(-collisionPadding / 2, -collisionPadding / 2)
      platform.refreshBody()
      
      // 延迟一帧后使用实际显示尺寸（更准确）
      this.time.delayedCall(0, () => {
        if (!platform || !platform.active || !platform.body) return
        
        // 再次强制确保平台可见（防止在延迟期间变为不可见）
        platform.setVisible(true)
        platform.setAlpha(1)
        
        const actualDisplayWidth = platform.displayWidth || displayWidth
        const actualDisplayHeight = platform.displayHeight || displayHeight
        
        // 碰撞体必须精确匹配视觉大小，不能超出（防止空气墙）
        platform.body.setSize(actualDisplayWidth + collisionPadding, actualDisplayHeight + collisionPadding, true)
        platform.body.setOffset(-collisionPadding / 2, -collisionPadding / 2)
        platform.refreshBody()
        
        // 强制验证：如果碰撞体超出视觉边界，修正它（防止空气墙）
        if (platform.body.width > actualDisplayWidth + 1 || platform.body.height > actualDisplayHeight + 1) {
          platform.body.setSize(actualDisplayWidth + collisionPadding, actualDisplayHeight + collisionPadding, true)
        platform.body.setOffset(-collisionPadding / 2, -collisionPadding / 2)
        platform.refreshBody()
        }
        
        // 最终检查：如果平台仍然不可见或缺少纹理，销毁它（防止空气墙）
        if (!platform.visible || platform.alpha < 0.1 || !platform.texture || !platform.texture.key) {
          console.error(`平台在延迟检查时仍不可见（空气墙），立即销毁: x=${x}, y=${y}, visible=${platform.visible}, alpha=${platform.alpha}`)
          if (platform.body) {
            platform.body.enable = false
          }
          try {
            platform.destroy()
          } catch (e) {
            console.warn('销毁平台失败:', e)
          }
        }
      })
      
      // 额外延迟检查：在下一帧再次验证（双重保险）
      this.time.delayedCall(16, () => {
        if (!platform || !platform.active) return
        
        // 如果平台仍然不可见或缺少纹理，销毁它
        if (!platform.visible || platform.alpha < 0.1 || !platform.texture || !platform.texture.key) {
          console.error(`平台在二次检查时仍不可见（空气墙），立即销毁: x=${x}, y=${y}`)
          if (platform.body) {
            platform.body.enable = false
          }
          try {
      platform.destroy()
          } catch (e) {
            console.warn('销毁平台失败:', e)
          }
        }
      })
    }
    
    // 注意：静态平台（staticGroup创建的）的body是StaticBody，
    // 它本身就是不可移动的，不需要调用setImmovable
    
    return platform
  }

  spawnSpecialPlatform(x, y, type, scale = 1, variantIndex = 0) {
    // 将所有特殊平台替换为普通可走平台
    if (!x || !y) return null
    const platform = this.spawnPlatform(x, y, scale, 1, variantIndex)
    if (platform) {
      platform.setVisible(true)
      platform.setAlpha(1)
      platform._forcedGround = true // 标记为强制保留
    }
    return platform
  }

  handleSpecialPlatformCollision(player, platform) {
    if (!player || !platform || !platform.active) return
    if (typeof platform.handlePlayerContact === 'function' && platform.interactiveType) {
      platform.handlePlayerContact(player)
      return
    }

    if (platform.type === SPECIAL_PLATFORM_TYPES.BOUNCER && platform.bouncePower && player.body) {
      player.body.setVelocityY(-Math.abs(platform.bouncePower))
    }
  }

  toggleDebugCoords() {
    this.debugCoordsEnabled = !this.debugCoordsEnabled
    if (this.debugCoordsEnabled) {
      if (this.debugCoordsText) {
        this.debugCoordsText.setVisible(true)
      } else {
        this.debugCoordsText = this.add.text(0, 0, '', {
          fontSize: '14px',
          fontFamily: 'Courier New',
          color: '#00ff00',
          backgroundColor: '#001a00'
        }).setDepth(200)
      }
    } else if (this.debugCoordsText) {
      this.debugCoordsText.setVisible(false)
    }
  }

  spawnMovingPlatform(x, y, scaleX = 1, range = 150, speed = 60, variantIndex = 1, vertical = false) {
    console.log(`=== 尝试生成移动平台 ===`)
    console.log(`位置: x=${x}, y=${y}, 缩放: ${scaleX}, 范围: ${range}, 速度: ${speed}, 变体索引: ${variantIndex}`)
    
    if (!this.movingPlatforms) {
      console.error(`移动平台组不存在!`)
      return null
    }
    
    let textureKey = this.getPlatformTexture(variantIndex)
    console.log(`尝试使用纹理: ${textureKey}`)
    
    // 确保纹理存在，如果不存在则使用默认纹理或创建一个简单的纹理
    if (!this.textures.exists(textureKey)) {
      console.warn(`移动平台纹理不存在: ${textureKey}，尝试使用默认平台纹理`)
      textureKey = 'platform'
      
      // 如果默认纹理也不存在，创建一个简单的平台纹理
      if (!this.textures.exists(textureKey)) {
        console.warn(`默认平台纹理也不存在，创建一个简单的平台纹理`)
        const g = this.add.graphics()
        g.fillStyle(0x228b22, 1) // 绿色顶部
        g.fillRect(0, 0, 100, 6)
        g.fillStyle(0x8b4513, 1) // 棕色主体
        g.fillRect(0, 6, 100, 18)
        g.generateTexture(textureKey, 100, 24)
        g.destroy()
      }
    }
    
    const platform = this.physics.add.image(x, y, textureKey)
    if (!platform) {
      console.error(`创建移动平台失败!`)
      return null
    }
    console.log(`成功创建移动平台对象`)
    
    // 强制确保移动平台可见（所有可行走区域都必须有墙体显示）
    platform.setVisible(true)
    platform.setAlpha(1)
    platform.setDepth(5) // 确保在正确层级显示
    console.log(`设置平台可见性和深度`)
    
    platform.setScale(scaleX, 1)
    platform.setImmovable(true)
    platform.body.allowGravity = false
    
    // 支持垂直和水平移动
    if (vertical) {
      // 垂直移动：上下移动
      platform.body.setVelocityY(speed)
      platform.minY = y - range
      platform.maxY = y + range
      platform.isVertical = true
    } else {
      // 水平移动：左右移动
    platform.body.setVelocityX(speed)
    platform.minX = x - range
    platform.maxX = x + range
      platform.isVertical = false
    }
    
    platform.variantIndex = variantIndex
    console.log(`设置平台物理属性和移动参数`)
    
    // 确保碰撞体精确匹配平台视觉大小
    // 平台纹理的基础宽度是100像素，高度是24像素
    const baseWidth = 100
    const baseHeight = 24
    
    // 延迟一帧后设置碰撞体，确保 Phaser 已经更新了 displayWidth
    this.time.delayedCall(0, () => {
      if (!platform || !platform.active || !platform.body) return
      
      // 使用 Phaser 计算后的实际显示宽度（更准确）
      const actualDisplayWidth = platform.displayWidth || (baseWidth * scaleX)
      const actualDisplayHeight = platform.displayHeight || baseHeight
      
      // 设置碰撞体大小
      if (platform.body && platform.body.setSize) {
        platform.body.setSize(actualDisplayWidth, actualDisplayHeight, true)
        platform.body.setOffset(0, 0)
        platform.refreshBody()
        
        // 验证（允许1像素的误差）
        if (Math.abs(platform.body.width - actualDisplayWidth) > 1) {
          // 如果仍然不匹配，强制使用实际显示宽度
          platform.body.setSize(actualDisplayWidth, actualDisplayHeight, true)
          platform.body.setOffset(0, 0)
          platform.refreshBody()
        }
      }
    })
    
    // 立即检查：如果移动平台没有纹理，立即销毁（防止空气墙）
    if (!platform.texture || !platform.texture.key) {
      console.error(`移动平台缺少纹理（空气墙），立即销毁: x=${x}, y=${y}`)
      if (platform.body) {
        platform.body.enable = false // 先禁用碰撞体
      }
      platform.destroy()
      return null
    } else {
      console.log(`平台纹理验证通过: ${platform.texture.key}`)
    }
    
    // 立即检查：如果移动平台不可见，立即销毁（防止空气墙）
    if (!platform.visible || platform.alpha < 0.1) {
      console.error(`发现不可见移动平台（空气墙），立即销毁: x=${x}, y=${y}`)
      if (platform.body) {
        platform.body.enable = false // 先禁用碰撞体
      }
      platform.destroy()
      return null
    } else {
      console.log(`平台可见性验证通过: visible=${platform.visible}, alpha=${platform.alpha}`)
    }
    
    // 检查移动平台是否在合理范围内（防止异常位置的平台）
    // 处理y坐标为undefined的情况，设置默认值0
    y = y || 0;
    const worldWidth = AREA_CONFIG.AREA_WIDTH * AREA_CONFIG.TOTAL_AREAS;
    if (x < -1000 || x > worldWidth + 1000 || y < -1000 || y > 3000) {
      console.error(`发现位置异常的移动平台，立即销毁: x=${x}, y=${y}`)
      if (platform.body) {
        platform.body.enable = false
      }
      platform.destroy()
      return null
    }
    
    this.movingPlatforms.add(platform)
    console.log(`移动平台已添加到组中`)
    console.log(`=== 移动平台生成完成 ===`)
    return platform
  }

  handleMovingPlatformCollision(player, platform) {
    if (!player?.body || !platform?.body) return
    if (player.body.touching.down) {
      player.body.velocity.x += platform.body.velocity.x * 0.1
    }
  }

  createTrapTextures() {
    if (this.trapTexturesCreated) return
    this.trapTextureKeys = this.trapTextureKeys || {}
    
    if (!this.textures.exists('trap_spike')) {
      const g = this.add.graphics()
      // 白色钢材质地刺 - 更大更明显的设计
      const width = 48  // 增大宽度，更明显
      const height = 32 // 增大高度，更突出
      
      // 高对比度白色钢材质配色
      const steelBase = 0xf0f0f0  // 更亮的基色
      const steelMid = 0xffffff   // 纯白色（主色）
      const steelDark = 0x606060  // 更深的阴影（增加对比度）
      const steelOutline = 0x000000 // 黑色轮廓（更明显）
      const steelHighlight = 0xffffff // 白色高光
      const steelGlow = 0xcccccc  // 边缘发光效果

      // 底座（紧贴地面，更明显）
      g.fillStyle(steelDark, 1)
      g.fillRect(0, height - 4, width, 4)
      g.lineStyle(2, steelOutline, 1)  // 更粗的轮廓
      g.strokeRect(0, height - 4, width, 4)

      // 画多根尖刺，使用钢材质，像素艺术风格
      const spikes = 5  // 增加尖刺数量，更密集
      const spikeWidth = width / spikes
      for (let i = 0; i < spikes; i++) {
        const left = i * spikeWidth + 2
        const right = (i + 1) * spikeWidth - 2
        const mid = (left + right) / 2
        
        // 主尖刺（白色钢材质，更粗）
        g.fillStyle(steelMid, 1)
        g.beginPath()
        g.moveTo(left, height - 4)
        g.lineTo(right, height - 4)
        g.lineTo(mid, 2) // 尖刺顶部
        g.closePath()
        g.fillPath()
        
        // 添加粗轮廓（黑色，更明显）
        g.lineStyle(2, steelOutline, 1)
        g.beginPath()
        g.moveTo(left, height - 4)
        g.lineTo(mid, 2)
        g.lineTo(right, height - 4)
        g.closePath()
        g.strokePath()

        // 左侧阴影（深灰色，增加立体感）
        g.fillStyle(steelDark, 0.8)
        g.beginPath()
        g.moveTo(left, height - 4)
        g.lineTo(mid, 2)
        g.lineTo(mid, height - 4)
        g.closePath()
        g.fillPath()

        // 右侧高光（白色，增加光泽）
        g.fillStyle(steelHighlight, 1.0)
        g.beginPath()
        g.moveTo(mid, 2)
        g.lineTo(right, height - 4)
        g.lineTo(mid, height - 4)
        g.closePath()
        g.fillPath()
        
        // 顶部高光点（增加金属质感）
        g.fillStyle(steelGlow, 0.9)
        g.fillCircle(mid, 3, 3)
      }

      g.generateTexture('trap_spike', 48, 36)  // 更大：宽度48，高度36
      g.destroy()
    }
    
    if (!this.textures.exists('trap_flame')) {
      const g = this.add.graphics()
      // 警告灯/警报器：更大更明显的像素艺术设计
      const width = 40  // 增大宽度
      const height = 64 // 增大高度
      const baseX = 4
      const baseY = 0
      
      // 高对比度蓝色配色（警告灯风格）
      const baseColor = 0x1a3a5c      // 深蓝色底座
      const mainColor = 0x4a90e2      // 亮蓝色主色
      const glowColor = 0x87ceeb      // 发光蓝色
      const highlightColor = 0xffffff // 白色高光
      const outlineColor = 0x000000   // 黑色轮廓
      const darkBlue = 0x0d1f33       // 更深蓝色

      // 底座（更大，紧贴地面）
      g.fillStyle(baseColor, 1)
      g.fillRoundedRect(baseX, baseY + height - 8, width, 8, 3)
      g.lineStyle(2, outlineColor, 1)
      g.strokeRoundedRect(baseX, baseY + height - 8, width, 8, 3)
      
      // 底座阴影
      g.fillStyle(darkBlue, 0.6)
      g.fillRect(baseX, baseY + height - 8, width, 2)

      // 主警告灯体（梯形/锥形，像素艺术风格）
      g.fillStyle(mainColor, 1)
      g.beginPath()
      g.moveTo(baseX + 4, baseY + height - 8)
      g.lineTo(baseX + width - 4, baseY + height - 8)
      g.lineTo(baseX + width - 8, baseY + 6)
      g.lineTo(baseX + 8, baseY + 6)
      g.closePath()
      g.fillPath()
      
      // 粗轮廓
      g.lineStyle(2, outlineColor, 1)
      g.beginPath()
      g.moveTo(baseX + 4, baseY + height - 8)
      g.lineTo(baseX + width - 4, baseY + height - 8)
      g.lineTo(baseX + width - 8, baseY + 6)
      g.lineTo(baseX + 8, baseY + 6)
      g.closePath()
      g.strokePath()
      
      // 左侧阴影（深蓝色）
      g.fillStyle(darkBlue, 0.7)
      g.beginPath()
      g.moveTo(baseX + 4, baseY + height - 8)
      g.lineTo(baseX + 8, baseY + 6)
      g.lineTo(baseX + width / 2, baseY + height / 2)
      g.lineTo(baseX + 4, baseY + height - 8)
      g.closePath()
      g.fillPath()

      // 中心发光条纹（垂直，表示光源，更宽）
      g.fillStyle(highlightColor, 0.95)
      g.fillRect(baseX + width / 2 - 3, baseY + 6, 6, height - 14)
      
      // 发光效果（半透明蓝色，更明显）
      g.fillStyle(glowColor, 0.7)
      g.fillRect(baseX + width / 2 - 4, baseY + 6, 8, height - 14)
      
      // 顶部高光点（更大）
      g.fillStyle(highlightColor, 1)
      g.fillCircle(baseX + width / 2, baseY + 8, 4)
      
      // 底部高光（增加立体感）
      g.fillStyle(glowColor, 0.5)
      g.fillRect(baseX + 6, baseY + height - 10, width - 12, 4)

      g.generateTexture('trap_flame', 48, 72)  // 更大：宽度48，高度72
      g.destroy()
    }
    
    this.trapTextureKeys.spike = 'trap_spike'
    this.trapTextureKeys.flame = 'trap_flame'
    this.trapTexturesCreated = true
  }

  spawnTrap(config = {}) {
    if (!this.traps || !config.x || !config.y) return null
    this.createTrapTextures()
    const type = config.type || 'spike'
    const textureKey = this.trapTextureKeys[type] || this.trapTextureKeys.spike
    const trap = this.traps.create(config.x, config.y, textureKey)
    if (!trap) return null

    trap.setOrigin(0.5, 1)
    trap.setDepth(6)
    if (config.width) {
      trap.displayWidth = config.width
    }
    if (config.height) {
      trap.displayHeight = config.height
    }
    if (trap.refreshBody) {
      trap.refreshBody()
    }

    // 将陷阱对齐到连续平台上的合适位置，需要跳跃才能通过
    const staticPlatforms = this.getStaticPlatforms()
    let bestPlatform = null
    let bestDist = Number.POSITIVE_INFINITY
    let bestX = config.x
    
    staticPlatforms.forEach(p => {
      const bounds = this.getPlatformBounds(p)
      if (!bounds) return
      
      // 检查是否在平台X范围内（允许一定容差）
      const withinX = config.x >= bounds.left - 20 && config.x <= bounds.right + 20
      if (!withinX) return
      
      // 检查平台是否足够宽（连续平台），确保陷阱不会太大
      const platformWidth = bounds.right - bounds.left
      if (platformWidth < 80) return // 平台太窄，不适合放置陷阱
      
      // 地刺(spike)只允许在地面平台或连续平台，火焰(flame)可以在所有平台
      if (type === 'spike') {
        const dyGround = Math.abs(p.y - this.groundY)
        // 地刺可以在地面平台或接近地面的连续平台（允许一定高度差）
        if (dyGround > 50) return // 地刺不在太高的平台上
      }
      
      // 检查是否在出生点附近（x < 200），避免在出生点生成陷阱
      if (bounds.left < 200) {
        // 如果平台在出生点附近，跳过这个平台
        return
      }
      
      // 计算最佳X位置：在平台中间偏左或偏右，留出跳跃空间
      const trapWidth = config.width || (type === 'spike' ? 48 : 48)
      const margin = 50 // 左右留出空间，需要跳跃才能通过
      let candidateX = config.x
      
      // 确保陷阱不会超出平台边界
      if (candidateX < bounds.left + margin) {
        candidateX = bounds.left + margin + trapWidth / 2
      } else if (candidateX > bounds.right - margin) {
        candidateX = bounds.right - margin - trapWidth / 2
      }
      
      // 确保陷阱在平台中间区域（不在边缘）
      const platformCenter = (bounds.left + bounds.right) / 2
      const distanceFromCenter = Math.abs(candidateX - platformCenter)
      const maxDistanceFromCenter = platformWidth * 0.3 // 在平台中间60%区域内
      
      if (distanceFromCenter > maxDistanceFromCenter) {
        // 调整到平台中间区域
        candidateX = platformCenter + (candidateX > platformCenter ? 1 : -1) * maxDistanceFromCenter * 0.8
      }
      
      // 再次检查：确保陷阱不在出生点附近（x < 200）
      if (candidateX < 200) {
        return // 跳过这个平台
      }
      
      const dy = Math.abs(p.y - config.y)
      if (dy < bestDist) {
        bestDist = dy
        bestPlatform = p
        bestX = candidateX
      }
    })

    if (bestPlatform) {
      const bounds = this.getPlatformBounds(bestPlatform)
      if (bounds) {
        // 精确计算平台表面Y坐标，确保地刺紧贴平台（origin为0.5,1，所以y就是底部位置）
        const surfaceY = bounds.top
        // 直接设置陷阱Y坐标为平台表面，确保紧贴地面
        trap.y = surfaceY
        
        // 使用计算得到的最佳X位置
        trap.x = bestX
        
        // 确保陷阱不在出生点附近（x < 200）
        if (trap.x < 200) {
          console.warn('陷阱位置在出生点附近，销毁陷阱:', trap.x)
          trap.destroy()
          return null
        }
        
        // 确保陷阱的x坐标在平台范围内（再次检查）
        const trapWidth = trap.displayWidth || (type === 'spike' ? 48 : 48)
        if (trap.x < bounds.left + trapWidth / 2) {
          trap.x = bounds.left + trapWidth / 2 + 20
        } else if (trap.x > bounds.right - trapWidth / 2) {
          trap.x = bounds.right - trapWidth / 2 - 20
        }
        
        // 再次检查出生点
        if (trap.x < 200) {
          trap.destroy()
          return null
        }
        
        // 更新物理体位置，确保紧贴地面
        if (trap.body) {
          // 根据陷阱类型设置不同的高度（使用更大的大小）
          const trapHeight = type === 'flame' ? (trap.displayHeight || 64) : (trap.displayHeight || 32)
          const finalTrapWidth = trap.displayWidth || (type === 'spike' ? 48 : 48)
          // 物理体的Y坐标应该是陷阱底部（因为origin是0.5,1）
          trap.body.y = surfaceY - trapHeight
          trap.body.x = trap.x - trapWidth / 2
          trap.body.setSize(trapWidth, trapHeight)
          trap.body.updateFromGameObject()
        }
        
        if (trap.refreshBody) {
          trap.refreshBody()
        }
        
        // 验证陷阱是否真的在平台上
        const trapBottomY = trap.y
        const platformTopY = bounds.top
        if (Math.abs(trapBottomY - platformTopY) > 2) {
          console.warn(`陷阱位置不准确，调整: trap.y=${trapBottomY}, platformTop=${platformTopY}`)
          trap.y = platformTopY
          if (trap.body) {
            const trapHeight = type === 'flame' ? (trap.displayHeight || 64) : (trap.displayHeight || 32)
            const finalTrapWidth = trap.displayWidth || (type === 'spike' ? 48 : 48)
            trap.body.y = platformTopY - trapHeight
            trap.body.setSize(finalTrapWidth, trapHeight)
            trap.body.updateFromGameObject()
          }
        }
      }
    } else {
      // 找不到合适的平台，避免悬空障碍，直接销毁
      console.warn('未找到可放置陷阱的平台，销毁陷阱:', config)
      trap.destroy()
      return null
    }
    trap.damage = config.damage || (type === 'flame' ? 30 : 18)
    trap.trapType = type
    trap.lastDamageTime = 0  // 上次造成伤害的时间
    trap.damageCooldown = type === 'flame' ? 800 : 1000  // 伤害冷却时间（毫秒）
    
    if (type === 'flame') {
      trap.setAlpha(0.95)
      // 闪烁动画，让警告灯更明显
      this.tweens.add({
        targets: trap,
        alpha: { from: 0.7, to: 1.0 },
        duration: 600,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      })
      // 轻微缩放动画
      this.tweens.add({
        targets: trap,
        scaleY: { from: 0.98, to: 1.02 },
        duration: 500,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      })
    }
    
    return trap
  }

  handleTrapCollision(player, trap) {
    if (!player || !trap || !player.active || this.gameOver) return
    
    // 间断性伤害：检查冷却时间
    const currentTime = this.time.now
    if (trap.lastDamageTime && (currentTime - trap.lastDamageTime) < trap.damageCooldown) {
      // 还在冷却中，不造成伤害
      return
    }
    
    // 造成伤害并更新冷却时间
    const actualDamage = player.takeDamage(trap.damage || 15)
    if (actualDamage > 0) {
      trap.lastDamageTime = currentTime  // 记录伤害时间
      
      if (player.body) {
        player.body.velocity.y = -220
      }
      this.createTrapHitEffect(trap)
    }
  }

  createTrapHitEffect(trap) {
    if (!trap || !this.add) return
    const color = trap.trapType === 'flame' ? 0xffa931 : 0xe74c3c
    const circle = this.add.circle(trap.x, trap.y - 16, 12, color, 0.8)
    circle.setDepth(20)
    this.tweens.add({
      targets: circle,
      radius: 40,
      alpha: 0,
      duration: 300,
      ease: 'Power2',
      onComplete: () => circle.destroy()
    })
  }

  createLevelLayout() {
    const screenWidth = this.sectionWidth || 1280
    const groundY = this.groundY
    const midY = groundY - 180
    const topY = groundY - 330
    
    // 平台基础宽度为100像素
    const platformBaseWidth = 100
    
    // 根据关卡ID创建不同的布局
    const levelId = this.levelId || 1
    
    if (this.traps) {
      this.traps.clear(true, true)
    }

    // 使用稳定可达的安全布局，每个关卡风格不同但保证全程有路
    const sections = this.createSafeLayout(levelId, groundY, midY, topY)

    const layerHeights = { ground: groundY, mid: midY, top: topY }
    let processedLevelData = this.patchedLevelData
    if (!processedLevelData) {
      const blueprint = this.buildStaticLevelData(sections, layerHeights)
      if (blueprint.staticPlatforms.length > 0) {
        processedLevelData = preprocessLevelData(blueprint, resolveLevelType(this.levelId), this.levelId)
      }
    }
    this.patchedLevelData = processedLevelData

    sections.forEach(section => {
      const variantBase = section.variant % this.platformTextureKeys.length
      section.ground?.forEach((segment, index) => {
        const platform = this.spawnPlatform(segment.x, groundY, segment.scale, 1, (variantBase + index) % this.platformTextureKeys.length)
        if (!platform) {
          console.error(`地面平台创建失败: x=${segment.x}, y=${groundY}, scale=${segment.scale}, variant=${variantBase + index}`)
        }
      })

      const spawnLayer = (configs, y, variantOffset = 0) => {
        if (!configs || configs.length === 0) return
        
        // 对平台按X坐标排序
        const sortedConfigs = [...configs].sort((a, b) => a.x - b.x)
        const platformBaseWidth = 100
        const minGap = 30 // 最小间隙，小于这个值就连接
        
        sortedConfigs.forEach((cfg, index) => {
          // 检查与前一个平台的间隙
          if (index > 0) {
            const prevCfg = sortedConfigs[index - 1]
            const prevWidth = platformBaseWidth * (prevCfg.scale || 1.8)
            const prevRight = prevCfg.x + prevWidth / 2
            const currentWidth = platformBaseWidth * (cfg.scale || 1.8)
            const currentLeft = cfg.x - currentWidth / 2
            const gap = currentLeft - prevRight
            
            // 如果间隙过小，调整当前平台位置使其连接
            if (gap > 0 && gap < minGap) {
              cfg.x = prevRight + currentWidth / 2
            }
          }
          
          const platform = this.spawnPlatform(
            cfg.x,
            y,
            cfg.scale || 1.8,
            1,
            (variantBase + variantOffset + index) % this.platformTextureKeys.length
          )
          if (!platform) {
            console.error(`平台创建失败: x=${cfg.x}, y=${y}, scale=${cfg.scale || 1.8}`)
          }
        })
      }

      spawnLayer(section.mid, midY, 5)
      spawnLayer(section.top, topY, 9)

      // 已禁用移动平台/特殊平台/陷阱，专注主路

      if (this.environmentDecorationsEnabled) {
        this.addEnvironmentDecorations(section.range[0], section.range[1], section.variant)
      }
    })

    // 兜底：再铺一条连续的地面带，确保从起点到传送门全程有路
    const safetyScale = 2.8
    const safetyWidth = 100 * safetyScale
    const safetyStep = Math.max(80, safetyWidth * 0.6) // 有重叠
    const spawnGroundLineWithGaps = (startX, endX, step, gapEvery = 6, gapSizeMultiplier = 1.6) => {
      let x = startX
      let counter = 0
      while (x < endX) {
        const allowGap = x > startX + safetyWidth && x < endX - 400
        const makeGap = allowGap && (counter % gapEvery === gapEvery - 1)
        if (makeGap) {
          // 跳过一段形成可见缺口（保持在可跳跃范围内）
          x += step * gapSizeMultiplier
          counter++
          continue
        }
        this.spawnPlatform(x, groundY, safetyScale, 1, 0)
        x += step
        counter++
      }
    }
    spawnGroundLineWithGaps(120, this.worldWidth - 80, safetyStep)
    // 额外加密终点前 1400px，确保接近传送门绝无断路
    const approachEnd = this.worldWidth - 200
    spawnGroundLineWithGaps(
      Math.max(120, approachEnd - 1400),
      approachEnd - 40,
      Math.max(60, safetyStep * 0.6),
      5,
      1.3
    )

    if (processedLevelData?.interactiveObjects?.length) {
      this.applyInteractiveObjects(processedLevelData.interactiveObjects, layerHeights)
      this.prepatchedGaps = !!(processedLevelData.gapAnnotations?.length)
    }
    
    // 使用LevelPatcher进行智能关卡修补
    if (this.levelPatcher && this.platforms) {
      const staticPlatforms = this.platforms.getChildren ? this.platforms.getChildren() : []
      this.levelPatcher.patchLevelData(this.levelConfig, staticPlatforms)
    }

    // 强制补路：从 x=3000 一直铺到传送门位置（worldWidth 左侧），确保每关都有主路（地面/中层/顶层）
    this.createForcedMainPaths(3000, this.worldWidth - 40)
    // 在底层强制道路上再掏出规律缺口，避免全程实心地面
    this.carveGroundGaps()
    
    // 关卡创建完成后，清理所有不可见平台（删除空气墙）
    this.cleanupInvisiblePlatforms()
    
    // 延迟清理空气墙，确保所有平台都已创建
    this.time.delayedCall(200, () => {
      // 检查并清理已知的空气墙位置 (813, 464) - 使用强制清理
      this.forceRemoveCollidersAt(813, 464, 60)
      
      // 全面清理所有不可见或无效的碰撞体
      this.cleanupAllAirWalls()
    })
  }

  /**
   * 安全版关卡布局：六个关卡各具风格，但全程连续可达
   * - ground 层始终贯通
   * - mid/top 作为附加玩法，不影响主路径
   */
  createSafeLayout(levelId, groundY, midY, topY) {
    const worldEnd = this.worldWidth
    const variant = (levelId - 1) % Math.max(1, this.platformTextureKeys.length)

    // 连续地面主路（保留少量缺口，避免过度平铺）
    const makeGroundStrip = (baseScale = 2.8, overlapRatio = 0.85, offset = 80) => {
      const segments = []
      const baseWidth = 100 * baseScale
      const step = baseWidth * overlapRatio // 仍有小重叠，跳跃可跨
      let idx = 0
      for (let x = offset; x < worldEnd - offset; x += step, idx++) {
        const allowGap = x > offset + baseWidth && x < worldEnd - baseWidth * 3
        const shouldSkip = allowGap && idx % 7 === 5 // 周期性留空
        if (shouldSkip) continue
        segments.push({ x, scale: baseScale })
      }
      // 确保终点覆盖
      const rightMost = segments.length ? segments[segments.length - 1].x + baseWidth / 2 : 0
      if (rightMost < worldEnd - 40) {
        segments.push({ x: worldEnd - 40 - baseWidth / 2, scale: baseScale })
      }
      return segments
    }

    // 辅助层：不连续，但提供额外玩法。保持简单静态平台。
    const makeStrip = (spacing = 220, baseScale = 1.8, jitter = 0.15, offset = 160) => {
      const segments = []
      for (let x = offset; x < worldEnd - offset; x += spacing) {
        const jittered = baseScale + Phaser.Math.FloatBetween(-jitter, jitter)
        const scale = Math.max(1.2, jittered)
        segments.push({ x, scale })
      }
      return segments
    }

    const groundStrip = makeGroundStrip()
    const midStrip = makeStrip(240, 1.8, 0.18, 200)
    const topStrip = makeStrip(320, 1.6, 0.18, 320)

    return [{
      range: [0, worldEnd],
      variant,
      ground: groundStrip,
      mid: midStrip,
      top: topStrip,
      traps: [], // 不生成陷阱
      movers: [], // 不生成移动平台
      special: [] // 不生成特殊平台
    }]
  }

  /**
   * 在末段构建高空死路 + 唯一水平移动平台的逃生方案
   *  - 顶层孤立平台（不可回头）
   *  - 右侧仅有一条水平移动平台往返
   *  - 设置死路豁免区，避免自动填缝破坏设计
   */
  ensureDeadEndEscape(sections, layerHeights) {
    // 已禁用死路设计，保持默认布局
    return
  }

  ensurePortalReachable(portalX, portalY) {
    if (!this.platforms) return
    const baseWidth = 100
    const layerYs = {
      ground: this.groundY,
      mid: this.groundY - 180,
      top: this.groundY - 330
    }
    const layerScales = { ground: 2.0, mid: 1.8, top: 1.6 }
    const layerGap = 30 // 三层道路之间的最小间隔
    const approachStart = Math.max(0, portalX - (this.sectionWidth || 1280))
    const approachEnd = portalX - 120 // 保留传送门前的视觉空间

    const classifyLayer = y => {
      if (Math.abs(y - layerYs.ground) <= 40) return 'ground'
      if (Math.abs(y - layerYs.mid) <= 40) return 'mid'
      if (Math.abs(y - layerYs.top) <= 40) return 'top'
      return null
    }

    const staticPlatforms = this.getStaticPlatforms()
      .filter(p => p && p.visible && p.alpha >= 0.1 && p.x < portalX)
    const movingPlatforms = this.movingPlatforms?.getChildren
      ? this.movingPlatforms.getChildren().filter(p => p && p.visible && p.alpha >= 0.1 && p.x < portalX)
      : []
    const platforms = [...staticPlatforms, ...movingPlatforms].sort((a, b) => a.x - b.x)

    // 记录每一层在可行走区域内的最右边界
    const layerLastRight = {
      ground: approachStart - layerGap,
      mid: approachStart - layerGap,
      top: approachStart - layerGap
    }

    const hasAnyApproachPlatform = {
      ground: false,
      mid: false,
      top: false
    }

    platforms.forEach(p => {
      const layer = classifyLayer(p.y)
      if (!layer) return
      const bounds = this.getPlatformBounds(p)
      const right = bounds?.right ?? (p.x + (p.displayWidth || 100) / 2)
      if (right < approachEnd) {
        layerLastRight[layer] = Math.max(layerLastRight[layer], right)
        hasAnyApproachPlatform[layer] = true
      }
    })

    // 兜底：如果某层在接近终点区域完全没有平台，直接从approachStart开始铺一条连续路
    Object.entries(layerYs).forEach(([layer, y]) => {
      if (hasAnyApproachPlatform[layer]) return
      const scale = layerScales[layer] || 1.6
      const segmentWidth = baseWidth * scale
      let nextLeft = approachStart
      while (nextLeft + segmentWidth / 2 < approachEnd) {
        const centerX = nextLeft + segmentWidth / 2
        this.spawnPlatform(centerX, y, scale, 1, 0)
        nextLeft += segmentWidth + layerGap
      }
      layerLastRight[layer] = approachEnd - layerGap // 标记为已铺路，避免后续重复
    })

    // 为三层补齐通往传送门的道路
    Object.entries(layerYs).forEach(([layer, y]) => {
      const scale = layerScales[layer] || 1.6
      const segmentWidth = baseWidth * scale
      let nextLeft = Math.max(approachStart, layerLastRight[layer] + layerGap)
      let segmentCounter = 0
    
      while (nextLeft + segmentWidth / 2 < approachEnd) {
        // 底层适当留空，制造可跳跃的缺口
        const createGap = layer === 'ground' && segmentCounter % 4 === 3
        if (createGap) {
          nextLeft += segmentWidth * 1.4 // 留出较大缺口，可从上层通过
          segmentCounter++
          continue
        }
        const centerX = nextLeft + segmentWidth / 2
        this.spawnPlatform(centerX, y, scale, 1, 0)
        nextLeft += segmentWidth + layerGap
        segmentCounter++
      }
    })
  }

  trimAfterPortal(portalX) {
    // 保留静态平台，避免靠近传送门时主路被删掉
    const cutoff = portalX + 20
    if (this.enemies) {
      this.enemies = this.enemies.filter(e => {
        if (e && e.active && e.x > cutoff) {
          e.destroy()
          return false
        }
        return true
      })
    }
    if (this.traps) {
      const allTraps = this.traps.getChildren ? this.traps.getChildren() : []
      allTraps.forEach(t => {
        if (t && t.x > cutoff) {
          t.destroy()
        }
      })
    }
  }

  buildStaticLevelData(sections, layerHeights) {
    const staticPlatforms = []
    const baseWidth = 100
    const baseHeight = 24
    const layers = [
      { key: 'ground', y: layerHeights.ground },
      { key: 'mid', y: layerHeights.mid },
      { key: 'top', y: layerHeights.top }
    ]

    sections.forEach((section, sectionIndex) => {
      layers.forEach(layer => {
        const configs = section[layer.key]
        if (!configs || configs.length === 0) return

        configs.forEach((cfg, platformIndex) => {
          const scale = cfg.scale || (layer.key === 'ground' ? 1.5 : 1.8)
          staticPlatforms.push({
            id: `${layer.key}-${sectionIndex}-${platformIndex}`,
            x: cfg.x,
            y: layer.y,
            width: baseWidth * scale,
            height: baseHeight,
            layer: layer.key
          })
        })
      })
    })

    return {
      staticPlatforms,
      interactiveObjects: []
    }
  }

  applyInteractiveObjects(objects, layerHeights) {
    if (!objects || objects.length === 0) return
    const defaultY = layerHeights.mid ?? layerHeights.ground ?? this.groundY

    objects.forEach(obj => {
      const targetY = obj.y ?? layerHeights[obj.layer] ?? defaultY
      if (obj.type === 'BridgingPlatform') {
        // 直接生成超宽静态平台桥接间隙
        this.spawnPlatform(
          obj.x,
          targetY,
          obj.scale || Math.max(1, (obj.width || 100) / 100),
          1,
          obj.variant ?? 3
        )
      }
    })
  }

  spawnBouncerObject(config) {
    if (!this.specialPlatforms) return null
    const bouncer = new Bouncer(this, config.x, config.y, config)
    this.specialPlatforms.add(bouncer)
    return bouncer
  }

  spawnFragileBlockObject(config) {
    if (!this.specialPlatforms) return null
    const fragile = new FragileBlock(this, config.x, config.y, config)
    this.specialPlatforms.add(fragile)
    return fragile
  }

  spawnBlinkingPlatformObject(config) {
    if (!this.specialPlatforms) return null
    const blinkingPlatform = new BlinkingPlatform(this, config.x, config.y, config)
    this.specialPlatforms.add(blinkingPlatform)
    return blinkingPlatform
  }

  spawnMovingPlatformFromData(config) {
    const path = config.path || {}
    const from = Number.isFinite(path.from) ? path.from : config.x - 60
    const to = Number.isFinite(path.to) ? path.to : config.x + 60
    const centerX = (from + to) / 2
    const range = Math.max(60, Math.abs(to - from) / 2)
    const scaleX = (config.width || 80) / 100
    const speed = config.speed || 120
    this.spawnMovingPlatform(centerX, config.y, scaleX, range, speed, 2, false)
  }
  
  // 清理所有不可见平台，防止空气墙
  setFlightMode(enabled) {
    this.flightMode = enabled
    if (this.player?.body) {
      this.player.body.setAllowGravity(!enabled)
      if (enabled) {
        this.player.body.setVelocityY(0)
      }
    }
    console.log(`[GameScene] 飞行模式: ${enabled ? '开启' : '关闭'}`)
  }

  cleanupInvisiblePlatforms() {
    if (!this.platforms) return
    
    // 获取所有平台，包括不可见的（不进行过滤）
    const allPlatforms = this.platforms.getChildren ? this.platforms.getChildren() : []
    let removedCount = 0
    
    allPlatforms.forEach(platform => {
      if (!platform) return
      if (platform._forcedGround) return // 保留强制补路的平台
      
      // 检查平台是否不可见或缺少纹理
      const isInvisible = !platform.visible || platform.alpha < 0.1
      const hasNoTexture = !platform.texture || !platform.texture.key
      
      // 也检查平台是否有有效的物理体但不可见（这是空气墙的特征）
      const hasInvisibleBody = platform.body && platform.body.enable && (isInvisible || hasNoTexture)
      
      if (isInvisible || hasNoTexture || hasInvisibleBody) {
        const bounds = this.getPlatformBounds(platform)
        console.warn(`发现空气墙，正在删除: x=${Math.round(platform.x)}, y=${Math.round(platform.y)}, visible=${platform.visible}, alpha=${platform.alpha}, body.enable=${platform.body?.enable}, 范围=[${bounds?.left}, ${bounds?.right}], [${bounds?.top}, ${bounds?.bottom}]`)
        if (platform.body) {
          platform.body.enable = false // 先禁用碰撞体
        }
        try {
          platform.destroy()
        } catch (e) {
          console.warn('销毁平台时出错:', e)
        }
        removedCount++
      }
    })
    
    // 同样清理移动平台（不进行过滤）
    if (this.movingPlatforms) {
      const allMovingPlatforms = this.movingPlatforms.getChildren ? this.movingPlatforms.getChildren() : []
      allMovingPlatforms.forEach(platform => {
        if (!platform) return
        if (platform._forcedGround) return // 保留强制补路的移动平台（理论上不会有）
        
        const isInvisible = !platform.visible || platform.alpha < 0.1
        const hasNoTexture = !platform.texture || !platform.texture.key
        const hasInvisibleBody = platform.body && platform.body.enable && (isInvisible || hasNoTexture)
        
        if (isInvisible || hasNoTexture || hasInvisibleBody) {
          const bounds = this.getPlatformBounds(platform)
          console.warn(`发现不可见移动平台（空气墙），正在删除: x=${Math.round(platform.x)}, y=${Math.round(platform.y)}, 范围=[${bounds?.left}, ${bounds?.right}], [${bounds?.top}, ${bounds?.bottom}]`)
          if (platform.body) {
            platform.body.enable = false
          }
          try {
            platform.destroy()
          } catch (e) {
            console.warn('销毁移动平台时出错:', e)
          }
          removedCount++
        }
      })
    }
    
    if (removedCount > 0) {
      console.log(`已清理 ${removedCount} 个空气墙`)
    }
  }
  
  // 强制清理指定位置的所有碰撞体（包括残留的）
  forceRemoveCollidersAt(x, y, tolerance = 50) {
    console.log(`=== 强制清理位置 (${x}, ${y}) 的所有碰撞体 ===`)
    let removedCount = 0
    
    // 检查所有静态平台（包括不可见的）
    if (this.platforms) {
      const allPlatforms = this.platforms.getChildren ? this.platforms.getChildren() : []
      console.log(`检查 ${allPlatforms.length} 个静态平台（包括不可见的）...`)
      
      allPlatforms.forEach((platform, index) => {
        if (!platform) return
        
        // 检查平台中心位置
        const platformX = platform.x || 0
        const platformY = platform.y || 0
        const distanceX = Math.abs(platformX - x)
        const distanceY = Math.abs(platformY - y)
        
        // 如果平台在范围内
        if (distanceX < tolerance * 2 && distanceY < tolerance * 2) {
          let bounds = null
          try {
            if (platform.body) {
              bounds = {
                left: platform.body.x,
                right: platform.body.x + (platform.body.width || 0),
                top: platform.body.y,
                bottom: platform.body.y + (platform.body.height || 0)
              }
            }
          } catch (e) {
            // 忽略错误
          }
          
          const withinX = bounds ? (x >= bounds.left - tolerance && x <= bounds.right + tolerance) : (distanceX < tolerance)
          const withinY = bounds ? (y >= bounds.top - tolerance && y <= bounds.bottom + tolerance) : (distanceY < tolerance)
          
          if (withinX && withinY) {
            if (platform._forcedGround) return // 不处理强制保留的平台
            const isInvisible = !platform.visible || platform.alpha < 0.1
            const hasNoTexture = !platform.texture || !platform.texture.key
            const hasActiveBody = platform.body && platform.body.enable
            
            console.log(`平台 ${index}: x=${Math.round(platformX)}, y=${Math.round(platformY)}, visible=${platform.visible}, alpha=${platform.alpha}, body.enable=${hasActiveBody}`)
            
            // 如果是不可见的但有碰撞体，强制禁用并销毁
            if (isInvisible || hasNoTexture || (hasActiveBody && isInvisible)) {
              console.warn(`⚠️ 强制删除空气墙平台 ${index}`)
              if (platform.body) {
                platform.body.enable = false
                platform.body.setImmovable(false)
              }
              try {
                platform.destroy()
                removedCount++
              } catch (e) {
                console.warn(`销毁平台失败:`, e)
              }
            }
          }
        }
      })
    }
    
    // 检查所有移动平台
    if (this.movingPlatforms) {
      const allMovingPlatforms = this.movingPlatforms.getChildren ? this.movingPlatforms.getChildren() : []
      console.log(`检查 ${allMovingPlatforms.length} 个移动平台...`)
      
      allMovingPlatforms.forEach((platform, index) => {
        if (!platform) return
        
        const platformX = platform.x || 0
        const platformY = platform.y || 0
        const distanceX = Math.abs(platformX - x)
        const distanceY = Math.abs(platformY - y)
        
        if (distanceX < tolerance * 2 && distanceY < tolerance * 2) {
          let bounds = null
          try {
            if (platform.body) {
              bounds = {
                left: platform.body.x,
                right: platform.body.x + (platform.body.width || 0),
                top: platform.body.y,
                bottom: platform.body.y + (platform.body.height || 0)
              }
            }
          } catch (e) {
            // 忽略错误
          }
          
          const withinX = bounds ? (x >= bounds.left - tolerance && x <= bounds.right + tolerance) : (distanceX < tolerance)
          const withinY = bounds ? (y >= bounds.top - tolerance && y <= bounds.bottom + tolerance) : (distanceY < tolerance)
          
          if (withinX && withinY) {
            if (platform._forcedGround) return // 不处理强制保留的移动平台（理论上不会有）
            const isInvisible = !platform.visible || platform.alpha < 0.1
            const hasNoTexture = !platform.texture || !platform.texture.key
            const hasActiveBody = platform.body && platform.body.enable
            
            if (isInvisible || hasNoTexture || (hasActiveBody && isInvisible)) {
              console.warn(`⚠️ 强制删除空气墙移动平台 ${index}`)
              if (platform.body) {
                platform.body.enable = false
              }
              try {
                platform.destroy()
                removedCount++
              } catch (e) {
                console.warn(`销毁移动平台失败:`, e)
              }
            }
          }
        }
      })
    }
    
    // 检查物理世界中的所有静态体（包括没有gameObject的残留碰撞体）
    if (this.physics && this.physics.world) {
      try {
        const staticBodies = this.physics.world.staticBodies
        if (staticBodies && staticBodies.list) {
          console.log(`检查 ${staticBodies.list.length} 个静态物理体...`)
          
          staticBodies.list.forEach((body, index) => {
            if (!body) return
            
            // 获取碰撞体的边界
            const bounds = {
              left: body.x || 0,
              right: (body.x || 0) + (body.width || 0),
              top: body.y || 0,
              bottom: (body.y || 0) + (body.height || 0)
            }
            
            // 检查是否在目标位置附近（使用更宽松的检测）
            const withinX = x >= bounds.left - tolerance && x <= bounds.right + tolerance
            const withinY = y >= bounds.top - tolerance && y <= bounds.bottom + tolerance
            
            if (withinX && withinY && body.enable) {
              const obj = body.gameObject
              const objX = obj ? (obj.x || body.x || 0) : (body.x || 0)
              const objY = obj ? (obj.y || body.y || 0) : (body.y || 0)
              
              // 检查对象是否存在和可见
              const hasNoObject = !obj || !obj.active
              const isInvisible = obj ? (!obj.visible || obj.alpha < 0.1) : true
              
              // 详细输出所有在该位置的碰撞体信息
              console.log(`静态体 ${index}: 范围=[${Math.round(bounds.left)}, ${Math.round(bounds.right)}], [${Math.round(bounds.top)}, ${Math.round(bounds.bottom)}], hasObject=${!!obj}, objectType=${obj?.constructor?.name || 'none'}, visible=${obj?.visible}, alpha=${obj?.alpha}, body.enable=${body.enable}`)
              
              // 如果没有对象或对象不可见，禁用碰撞体（这就是空气墙）
              if (hasNoObject || isInvisible) {
                console.warn(`⚠️ 发现无效静态体（空气墙），禁用碰撞: index=${index}, 范围=[${Math.round(bounds.left)}, ${Math.round(bounds.right)}], [${Math.round(bounds.top)}, ${Math.round(bounds.bottom)}]`)
                body.enable = false
                removedCount++
              } else {
                // 即使对象存在且可见，也输出信息帮助调试
                console.log(`  → 对象类型: ${obj.constructor?.name}, 位置: (${Math.round(objX)}, ${Math.round(objY)})`)
              }
            }
          })
        }
      } catch (e) {
        console.warn('检查静态体时出错:', e)
      }
    }
    
    // 检查所有动态体（可能有些平台被错误地标记为动态体）
    if (this.physics && this.physics.world) {
      try {
        const dynamicBodies = this.physics.world.dynamicBodies
        if (dynamicBodies && dynamicBodies.list) {
          console.log(`检查 ${dynamicBodies.list.length} 个动态物理体...`)
          
          dynamicBodies.list.forEach((body, index) => {
            if (!body || !body.enable) return
            
            const bounds = {
              left: body.x,
              right: body.x + (body.width || 0),
              top: body.y,
              bottom: body.y + (body.height || 0)
            }
            
            const withinX = x >= bounds.left - tolerance && x <= bounds.right + tolerance
            const withinY = y >= bounds.top - tolerance && y <= bounds.bottom + tolerance
            
            if (withinX && withinY) {
              const obj = body.gameObject
              // 跳过玩家和敌人（它们应该是动态的）
              if (obj && (obj.isPlayer || obj.isEnemy || obj.isProjectile)) return
              
              const hasNoObject = !obj || !obj.active
              const isInvisible = obj ? (!obj.visible || obj.alpha < 0.1) : true
              
              if (hasNoObject || isInvisible) {
                console.warn(`⚠️ 发现无效动态体（可能是残留平台），禁用碰撞: index=${index}`)
                body.enable = false
                removedCount++
              }
            }
          })
        }
      } catch (e) {
        console.warn('检查动态体时出错:', e)
      }
    }
    
    // 检查陷阱（可能陷阱的碰撞体在阻挡）
    if (this.traps) {
      const allTraps = this.traps.getChildren ? this.traps.getChildren() : []
      console.log(`检查 ${allTraps.length} 个陷阱...`)
      
      allTraps.forEach((trap, index) => {
        if (!trap || !trap.body) return
        
        const bounds = {
          left: trap.body.x,
          right: trap.body.x + (trap.body.width || 0),
          top: trap.body.y,
          bottom: trap.body.y + (trap.body.height || 0)
        }
        
        const withinX = x >= bounds.left - tolerance && x <= bounds.right + tolerance
        const withinY = y >= bounds.top - tolerance && y <= bounds.bottom + tolerance
        
        if (withinX && withinY) {
          console.log(`陷阱 ${index}: x=${Math.round(trap.x)}, y=${Math.round(trap.y)}, visible=${trap.visible}, alpha=${trap.alpha}, body.enable=${trap.body.enable}`)
          
          // 如果陷阱不可见但有碰撞体，可能是问题
          if ((!trap.visible || trap.alpha < 0.1) && trap.body.enable) {
            console.warn(`⚠️ 发现不可见陷阱，禁用碰撞: index=${index}`)
            trap.body.enable = false
            removedCount++
          }
        }
      })
    }
    
    console.log(`共清理了 ${removedCount} 个碰撞体/平台`)
    console.log(`==================`)
    return removedCount
  }
  
  // 全面清理所有空气墙
  cleanupAllAirWalls() {
    console.log('=== 全面清理所有空气墙 ===')
    let totalRemoved = 0
    
    // 清理所有静态平台中的空气墙
    if (this.platforms) {
      const allPlatforms = this.platforms.getChildren ? this.platforms.getChildren() : []
      allPlatforms.forEach((platform, index) => {
        if (!platform) return
        
        const isInvisible = !platform.visible || platform.alpha < 0.1
        const hasNoTexture = !platform.texture || !platform.texture.key
        const hasActiveBody = platform.body && platform.body.enable
        const hasInvalidSize = platform.body && (platform.body.width <= 0 || platform.body.height <= 0)
        // 使用关卡世界尺寸，而不是固定 3000，避免误删后半段道路
        const worldRightLimit = (this.worldWidth || 0) + 1000
        const worldBottomLimit = (this.worldHeight || 0) + 1000
        const isOutsideBounds = platform.x < -1000 || platform.x > worldRightLimit || platform.y < -1000 || platform.y > worldBottomLimit
        
        if ((isInvisible || hasNoTexture || hasInvalidSize || isOutsideBounds) && hasActiveBody) {
          console.warn(`清理空气墙平台 ${index} at (${Math.round(platform.x)}, ${Math.round(platform.y)}) - 原因: ${isInvisible ? '不可见' : ''}${hasNoTexture ? '无纹理' : ''}${hasInvalidSize ? '尺寸无效' : ''}${isOutsideBounds ? '位置异常' : ''}`)
          if (platform.body) {
            platform.body.enable = false
          }
          try {
            platform.destroy()
            totalRemoved++
          } catch (e) {
            console.warn(`销毁平台失败:`, e)
          }
        }
      })
    }
    
    // 清理所有移动平台中的空气墙
    if (this.movingPlatforms) {
      const allMovingPlatforms = this.movingPlatforms.getChildren ? this.movingPlatforms.getChildren() : []
      allMovingPlatforms.forEach((platform, index) => {
        if (!platform) return
        
        const isInvisible = !platform.visible || platform.alpha < 0.1
        const hasNoTexture = !platform.texture || !platform.texture.key
        const hasActiveBody = platform.body && platform.body.enable
        const hasInvalidSize = platform.body && (platform.body.width <= 0 || platform.body.height <= 0)
        const worldRightLimit = (this.worldWidth || 0) + 1000
        const worldBottomLimit = (this.worldHeight || 0) + 1000
        const isOutsideBounds = platform.x < -1000 || platform.x > worldRightLimit || platform.y < -1000 || platform.y > worldBottomLimit
        
        if ((isInvisible || hasNoTexture || hasInvalidSize || isOutsideBounds) && hasActiveBody) {
          console.warn(`清理空气墙移动平台 ${index} at (${Math.round(platform.x)}, ${Math.round(platform.y)}) - 原因: ${isInvisible ? '不可见' : ''}${hasNoTexture ? '无纹理' : ''}${hasInvalidSize ? '尺寸无效' : ''}${isOutsideBounds ? '位置异常' : ''}`)
          if (platform.body) {
            platform.body.enable = false
          }
          try {
            platform.destroy()
            totalRemoved++
          } catch (e) {
            console.warn(`销毁移动平台失败:`, e)
          }
        }
      })
    }
    
    // 清理所有静态体中的残留碰撞体
    if (this.physics && this.physics.world) {
      try {
        const staticBodies = this.physics.world.staticBodies
        if (staticBodies && staticBodies.list) {
          staticBodies.list.forEach((body, index) => {
            if (!body || !body.enable) return
            
            const obj = body.gameObject
            const hasNoObject = !obj || !obj.active
            const isInvisible = obj ? (!obj.visible || obj.alpha < 0.1) : true
            const hasInvalidSize = body.width <= 0 || body.height <= 0
            const worldRightLimit = (this.worldWidth || 0) + 1000
            const worldBottomLimit = (this.worldHeight || 0) + 1000
            const isOutsideBounds = body.x < -1000 || body.x > worldRightLimit || body.y < -1000 || body.y > worldBottomLimit
            
            if (hasNoObject || isInvisible || hasInvalidSize || isOutsideBounds) {
              console.warn(`清理残留静态体 ${index} at (${Math.round(body.x)}, ${Math.round(body.y)}) - 原因: ${hasNoObject ? '无对象' : ''}${isInvisible ? '不可见' : ''}${hasInvalidSize ? '尺寸无效' : ''}${isOutsideBounds ? '位置异常' : ''}`)
              body.enable = false
              totalRemoved++
            }
          })
        }
      } catch (e) {
        console.warn('清理静态体时出错:', e)
      }
    }
    
    console.log(`共清理了 ${totalRemoved} 个空气墙/残留碰撞体`)
    console.log('==================')
  }
  
  // 检查并清理特定位置的空气墙
  checkAndRemoveAirWallAt(x, y, tolerance = 30) {
    if (!this.platforms && !this.movingPlatforms) {
      console.log(`位置 (${x}, ${y}) 附近没有平台组`)
      return
    }
    
    console.log(`=== 检查位置 (${x}, ${y}) 附近的平台 ===`)
    let foundAirWall = false
    let checkedCount = 0
    
    // 检查静态平台（检查所有平台，包括不可见的）
    if (this.platforms) {
      const allPlatforms = this.platforms.getChildren ? this.platforms.getChildren() : []
      console.log(`检查 ${allPlatforms.length} 个静态平台...`)
      
      allPlatforms.forEach(platform => {
        if (!platform) return
        checkedCount++
        
        // 先检查平台中心位置是否在范围内（快速筛选）
        const platformCenterX = platform.x || 0
        const platformCenterY = platform.y || 0
        const distanceX = Math.abs(platformCenterX - x)
        const distanceY = Math.abs(platformCenterY - y)
        
        // 如果平台中心距离太远，跳过（优化性能）
        if (distanceX > 200 || distanceY > 200) return
        
        // 尝试获取边界（即使平台不可见也尝试）
        let bounds = null
        try {
          if (platform.body) {
            // 直接使用body的边界，不依赖getPlatformBounds（它可能过滤掉不可见平台）
            bounds = {
              left: platform.body.x,
              right: platform.body.x + (platform.body.width || 0),
              top: platform.body.y,
              bottom: platform.body.y + (platform.body.height || 0)
            }
          }
        } catch (e) {
          // 如果获取边界失败，尝试使用getPlatformBounds
          bounds = this.getPlatformBounds(platform)
        }
        
        if (!bounds) {
          // 如果没有边界信息，但平台在附近，也检查
          if (distanceX < tolerance * 2 && distanceY < tolerance * 2) {
            const isInvisible = !platform.visible || platform.alpha < 0.1
            const hasNoTexture = !platform.texture || !platform.texture.key
            if (isInvisible || hasNoTexture) {
              console.warn(`⚠️ 发现无边界信息的空气墙: x=${Math.round(platform.x)}, y=${Math.round(platform.y)}, visible=${platform.visible}`)
              if (platform.body) platform.body.enable = false
              try {
                platform.destroy()
                foundAirWall = true
              } catch (e) {
                console.warn('销毁平台失败:', e)
              }
            }
          }
          return
        }
        
        // 检查平台是否在指定位置附近
        const withinX = x >= bounds.left - tolerance && x <= bounds.right + tolerance
        const withinY = y >= bounds.top - tolerance && y <= bounds.bottom + tolerance
        
        if (withinX && withinY) {
          const isInvisible = !platform.visible || platform.alpha < 0.1
          const hasNoTexture = !platform.texture || !platform.texture.key
          const hasActiveBody = platform.body && platform.body.enable
          
          console.log(`找到平台: x=${Math.round(platform.x)}, y=${Math.round(platform.y)}, visible=${platform.visible}, alpha=${platform.alpha}, body.enable=${hasActiveBody}, 范围=[${Math.round(bounds.left)}, ${Math.round(bounds.right)}], [${Math.round(bounds.top)}, ${Math.round(bounds.bottom)}]`)
          
          // 如果平台不可见但有激活的碰撞体，就是空气墙
          if ((isInvisible || hasNoTexture) && hasActiveBody) {
            console.warn(`⚠️ 发现空气墙！正在删除...`)
            if (platform.body) {
              platform.body.enable = false
            }
            try {
              platform.destroy()
              foundAirWall = true
            } catch (e) {
              console.warn('销毁平台失败:', e)
            }
          } else if (isInvisible || hasNoTexture) {
            // 不可见但没有激活的碰撞体，也删除
            console.warn(`⚠️ 发现无效平台，正在删除...`)
            try {
              platform.destroy()
              foundAirWall = true
            } catch (e) {
              console.warn('销毁平台失败:', e)
            }
          } else {
            console.log(`✓ 平台正常（可见且有纹理）`)
          }
        }
      })
    }
    
    // 检查移动平台（检查所有平台，包括不可见的）
    if (this.movingPlatforms) {
      const allMovingPlatforms = this.movingPlatforms.getChildren ? this.movingPlatforms.getChildren() : []
      console.log(`检查 ${allMovingPlatforms.length} 个移动平台...`)
      
      allMovingPlatforms.forEach(platform => {
        if (!platform) return
        checkedCount++
        
        const platformCenterX = platform.x || 0
        const platformCenterY = platform.y || 0
        const distanceX = Math.abs(platformCenterX - x)
        const distanceY = Math.abs(platformCenterY - y)
        
        if (distanceX > 200 || distanceY > 200) return
        
        let bounds = null
        try {
          if (platform.body) {
            bounds = {
              left: platform.body.x,
              right: platform.body.x + (platform.body.width || 0),
              top: platform.body.y,
              bottom: platform.body.y + (platform.body.height || 0)
            }
          }
        } catch (e) {
          bounds = this.getPlatformBounds(platform)
        }
        
        if (!bounds) return
        
        const withinX = x >= bounds.left - tolerance && x <= bounds.right + tolerance
        const withinY = y >= bounds.top - tolerance && y <= bounds.bottom + tolerance
        
        if (withinX && withinY) {
          const isInvisible = !platform.visible || platform.alpha < 0.1
          const hasNoTexture = !platform.texture || !platform.texture.key
          const hasActiveBody = platform.body && platform.body.enable
          
          console.log(`找到移动平台: x=${Math.round(platform.x)}, y=${Math.round(platform.y)}, visible=${platform.visible}, alpha=${platform.alpha}, body.enable=${hasActiveBody}`)
          
          if ((isInvisible || hasNoTexture) && hasActiveBody) {
            console.warn(`⚠️ 发现空气墙（移动平台）！正在删除...`)
            if (platform.body) {
              platform.body.enable = false
            }
            try {
              platform.destroy()
              foundAirWall = true
            } catch (e) {
              console.warn('销毁移动平台失败:', e)
            }
          } else if (isInvisible || hasNoTexture) {
            console.warn(`⚠️ 发现无效移动平台，正在删除...`)
            try {
              platform.destroy()
              foundAirWall = true
            } catch (e) {
              console.warn('销毁移动平台失败:', e)
            }
          } else {
            console.log(`✓ 移动平台正常（可见且有纹理）`)
          }
        }
      })
    }
    
    console.log(`共检查了 ${checkedCount} 个平台`)
    if (!foundAirWall) {
      console.log(`位置 (${x}, ${y}) 附近没有发现空气墙`)
    } else {
      console.log(`已清理位置 (${x}, ${y}) 附近的空气墙`)
    }
    console.log(`==================`)
  }
  
  // 强制清理指定位置的所有碰撞体（包括顽固的空气墙）
  forceRemoveCollidersAt(x, y, tolerance = 50) {
    console.log(`=== 强制清理位置 (${x}, ${y}) 附近的所有碰撞体 ===`)
    let removedCount = 0
    
    // 清理静态平台和移动平台
    const platformGroups = [this.platforms, this.movingPlatforms]
    platformGroups.forEach((group, groupIndex) => {
      if (!group) return
      
      const platforms = group.getChildren ? group.getChildren() : []
      platforms.forEach((platform, index) => {
        if (!platform) return
        
        const distance = Math.abs(platform.x - x) + Math.abs(platform.y - y)
        if (distance <= tolerance) {
          const isInvisible = !platform.visible || platform.alpha < 0.1
          const hasNoTexture = !platform.texture || !platform.texture.key
          const hasActiveBody = platform.body && platform.body.enable
          
          if (isInvisible || hasNoTexture || hasActiveBody) {
            console.warn(`强制清理${groupIndex === 0 ? '静态' : '移动'}平台 ${index}: x=${Math.round(platform.x)}, y=${Math.round(platform.y)}, visible=${platform.visible}, hasBody=${hasActiveBody}`)
            if (platform.body) {
              platform.body.enable = false
            }
            try {
              platform.destroy()
              removedCount++
            } catch (e) {
              console.warn(`销毁平台失败:`, e)
            }
          }
        }
      })
    })
    
    // 清理物理世界中的所有静态体
    if (this.physics && this.physics.world) {
      try {
        const staticBodies = this.physics.world.staticBodies
        if (staticBodies && staticBodies.list) {
          // 从后往前遍历，避免索引问题
          for (let i = staticBodies.list.length - 1; i >= 0; i--) {
            const body = staticBodies.list[i]
            if (!body || !body.enable) continue
            
            const distance = Math.abs(body.x - x) + Math.abs(body.y - y)
            if (distance <= tolerance) {
              const obj = body.gameObject
              const hasNoObject = !obj || !obj.active
              const isInvisible = obj ? (!obj.visible || obj.alpha < 0.1) : true
              
              console.warn(`强制清理静态体 ${i}: x=${Math.round(body.x)}, y=${Math.round(body.y)}, hasObject=${!hasNoObject}, visible=${!isInvisible}`)
              body.enable = false
              removedCount++
              
              // 如果有对应的游戏对象，也尝试销毁
              if (obj && obj.destroy) {
                try {
                  obj.destroy()
                } catch (e) {
                  console.warn(`销毁游戏对象失败:`, e)
                }
              }
            }
          }
        }
      } catch (e) {
        console.warn('清理静态体时出错:', e)
      }
    }
    
    // 清理动态体
    if (this.physics && this.physics.world) {
      try {
        const dynamicBodies = this.physics.world.bodies
        if (dynamicBodies && dynamicBodies.list) {
          for (let i = dynamicBodies.list.length - 1; i >= 0; i--) {
            const body = dynamicBodies.list[i]
            if (!body || !body.enable || body.isStatic) continue
            
            const distance = Math.abs(body.x - x) + Math.abs(body.y - y)
            if (distance <= tolerance) {
              const obj = body.gameObject
              const hasNoObject = !obj || !obj.active
              const isInvisible = obj ? (!obj.visible || obj.alpha < 0.1) : true
              
              if (hasNoObject || isInvisible) {
                console.warn(`强制清理动态体 ${i}: x=${Math.round(body.x)}, y=${Math.round(body.y)}`)
                body.enable = false
                removedCount++
                
                if (obj && obj.destroy) {
                  try {
                    obj.destroy()
                  } catch (e) {
                    console.warn(`销毁游戏对象失败:`, e)
                  }
                }
              }
            }
          }
        }
      } catch (e) {
        console.warn('清理动态体时出错:', e)
      }
    }
    
    console.log(`强制清理完成，共移除 ${removedCount} 个碰撞体`)
    console.log(`==================`)
    return removedCount
  }
  
  // 关卡1布局：起始之地（强制引入：弹簧块）
  createLevel1Layout(screenWidth, groundY, midY, topY) {
    const platformBaseWidth = 100
    
    // 计算完全连接的平台位置
    const createConnectedGround = (startX, endX, scales) => {
      const platforms = []
      let currentX = startX
      scales.forEach((scale, index) => {
        const platformWidth = platformBaseWidth * scale
        platforms.push({ x: currentX + platformWidth / 2, scale })
        currentX += platformWidth // 完全连接，无缝隙
      })
      return platforms
    }
    
    return [
      {
        // 区域1（0-1280）
        range: [0, screenWidth],
        variant: 0,
        ground: createConnectedGround(50, screenWidth - 50, [2.5, 2.5, 2.0, 2.5, 2.0, 2.3]),
        mid: [
          { x: 250, scale: 1.6 },
          { x: 600, scale: 1.8 },
          { x: 950, scale: 1.7 }
        ],
        top: [
          { x: 400, scale: 1.4 },
          { x: 800, scale: 1.5 },
          { x: 1100, scale: 1.3 } // 死路平台：孤立在顶层，与主路径断开
        ],
        movers: [
          { x: 1050, layer: 'top', scale: 1.2, range: 200, speed: 70 } // 死路平台旁的移动平台，唯一逃脱方式
        ]
      },
      {
        // 区域2（1280-2560）
        range: [screenWidth, screenWidth * 2],
        variant: 1,
        ground: createConnectedGround(screenWidth + 50, screenWidth * 2 - 50, [2.2, 2.0, 2.3, 2.1, 2.2]),
        mid: [
          { x: screenWidth + 180, scale: 1.7 },
          { x: screenWidth + 550, scale: 1.9 },
          { x: screenWidth + 900, scale: 1.6 }
        ],
        top: [
          { x: screenWidth + 350, scale: 1.5 },
          { x: screenWidth + 750, scale: 1.4 },
          { x: screenWidth + 1150, scale: 1.3 } // 死路平台：孤立在顶层
        ],
        movers: [
          { x: screenWidth + 1100, layer: 'top', scale: 1.2, range: 220, speed: 72 } // 死路平台旁的移动平台
        ]
      },
      {
        // 区域3（2560-3840）
        range: [screenWidth * 2, screenWidth * 3],
        variant: 2,
        ground: createConnectedGround(screenWidth * 2 + 50, screenWidth * 3 - 50, [2.1, 2.2, 2.0, 2.3, 2.1, 2.2]),
        mid: [
          { x: screenWidth * 2 + 240, scale: 1.8 },
          { x: screenWidth * 2 + 650, scale: 1.7 },
          { x: screenWidth * 2 + 1000, scale: 1.9 }
        ],
        top: [
          { x: screenWidth * 2 + 450, scale: 1.5 },
          { x: screenWidth * 2 + 850, scale: 1.6 },
          { x: screenWidth * 2 + 1200, scale: 1.3 } // 死路平台：孤立在顶层
        ],
        special: [],
        movers: [
          { x: screenWidth * 2 + 1150, layer: 'top', scale: 1.2, range: 240, speed: 75 }, // 死路平台旁的移动平台
          // 额外兜底：在区域3中央增加一条地面层移动平台，帮助跨越主路径大间隙
          { x: screenWidth * 2 + 740, layer: 'ground', scale: 1.8, range: 240, speed: 70 }
        ]
      },
      {
        // 区域4-8（3840-10240）：继续使用原有布局
        range: [screenWidth * 3, this.worldWidth],
        variant: 0,
        ground: createConnectedGround(screenWidth * 3 + 50, this.worldWidth - 50, [2.2, 2.1, 2.3, 2.0, 2.2]),
        mid: [
          { x: screenWidth * 3 + 300, scale: 1.9 },
          { x: screenWidth * 3 + 700, scale: 1.8 },
          { x: this.worldWidth - 250, scale: 1.7 }
        ],
        top: [
          { x: screenWidth * 3 + 500, scale: 1.5 },
          { x: screenWidth * 3 + 900, scale: 1.6 },
          { x: screenWidth * 3 + 1300, scale: 1.3 } // 死路平台：孤立在顶层
        ],
        special: [],
        movers: [
          { x: screenWidth * 3 + 1250, layer: 'top', scale: 1.2, range: 250, speed: 75 } // 死路平台旁的移动平台，唯一逃脱方式
        ]
      }
    ]
  }
  
  // 关卡2布局：更多移动平台，垂直结构，添加必须使用移动平台才能通过的区域
  createLevel2Layout(screenWidth, groundY, midY, topY) {
    const platformBaseWidth = 100
    
    const createConnectedGround = (startX, endX, scales) => {
      const platforms = []
      let currentX = startX
      scales.forEach((scale) => {
        const platformWidth = platformBaseWidth * scale
        platforms.push({ x: currentX + platformWidth / 2, scale })
        currentX += platformWidth
      })
      return platforms
    }
    
    // 创建带大间隙的地面（必须使用移动平台才能通过）
    const createGroundWithLargeGaps = (startX, endX, segments) => {
      const padding = 60
      const availableWidth = Math.max(0, (endX - startX) - padding * 2)
      const totalLength = segments.reduce((sum, segment) => {
        const width = platformBaseWidth * (segment.scale || 2)
        const gap = Math.max(0, segment.gap || 0)
        return sum + width + gap
      }, 0)
      const startOffset = totalLength < availableWidth ? (availableWidth - totalLength) / 2 : 0
      let currentX = startX + padding + startOffset
      const platforms = []
      segments.forEach(segment => {
        const scale = segment.scale || 2
        const width = platformBaseWidth * scale
        platforms.push({ x: currentX + width / 2, scale })
        currentX += width + Math.max(0, segment.gap || 0)
      })
      return platforms
    }
    
    return [
      {
        // 区域1（0-1280）
        range: [0, screenWidth],
        variant: 0,
        ground: createConnectedGround(50, screenWidth - 50, [1.8, 1.8, 1.9, 1.8, 1.9]),
        mid: [
          { x: 200, scale: 2.2 },
          { x: 550, scale: 2.0 },
          { x: 900, scale: 2.3 },
          { x: 1150, scale: 2.1 }
        ],
        top: [
          { x: 350, scale: 1.5 },
          { x: 650, scale: 1.6 },
          { x: 950, scale: 1.4 }
        ],
        special: [],
        movers: [
          { x: 320, layer: 'ground', scale: 1.8, range: 180, speed: 60 },
          { x: 680, layer: 'mid', scale: 2.0, range: 200, speed: 55 },
          { x: 1020, layer: 'ground', scale: 1.9, range: 190, speed: 58 }
        ]
      },
      {
        // 区域2（1280-2560）
        range: [screenWidth, screenWidth * 2],
        variant: 1,
        ground: createConnectedGround(screenWidth + 50, screenWidth * 2 - 50, [1.9, 1.8, 1.9, 1.8, 1.9]),
        mid: [
          { x: screenWidth + 180, scale: 2.1 },
          { x: screenWidth + 500, scale: 2.3 },
          { x: screenWidth + 850, scale: 2.0 },
          { x: screenWidth + 1100, scale: 2.2 }
        ],
        top: [
          { x: screenWidth + 330, scale: 1.6 },
          { x: screenWidth + 650, scale: 1.5 },
          { x: screenWidth + 950, scale: 1.7 }
        ],
        movers: [
          { x: screenWidth + 340, layer: 'ground', scale: 1.9, range: 180, speed: 62 },
          { x: screenWidth + 680, layer: 'mid', scale: 2.1, range: 200, speed: 58 },
          { x: screenWidth + 880, layer: 'ground', scale: 1.8, range: 190, speed: 60 },
          { x: screenWidth + 1110, layer: 'top', scale: 1.6, range: 180, speed: 56 }
        ]
      },
      {
        // 区域3（2560-3840）
        range: [screenWidth * 2, screenWidth * 3],
        variant: 2,
        ground: createConnectedGround(screenWidth * 2 + 50, screenWidth * 3 - 50, [1.8, 1.9, 1.8, 1.9, 1.8, 1.9]),
        mid: [
          { x: screenWidth * 2 + 200, scale: 2.2 },
          { x: screenWidth * 2 + 550, scale: 2.1 },
          { x: screenWidth * 2 + 900, scale: 2.3 },
          { x: screenWidth * 3 - 150, scale: 2.0 }
        ],
        top: [
          { x: screenWidth * 2 + 380, scale: 1.6 },
          { x: screenWidth * 2 + 730, scale: 1.5 },
          { x: screenWidth * 2 + 1080, scale: 1.7 }
        ],
        special: [],
        movers: [
          { x: screenWidth * 2 + 160, layer: 'ground', scale: 1.9, range: 190, speed: 64 },
          { x: screenWidth * 2 + 445, layer: 'mid', scale: 2.2, range: 210, speed: 60 },
          { x: screenWidth * 2 + 670, layer: 'ground', scale: 1.8, range: 190, speed: 62 },
          { x: screenWidth * 2 + 910, layer: 'top', scale: 1.7, range: 190, speed: 58 },
          { x: screenWidth * 2 + 1140, layer: 'ground', scale: 1.9, range: 190, speed: 64 },
          // 手动兜底：在区域3中央添加一条地面层横向电梯，覆盖大间隙
          { x: screenWidth * 2 + 740, layer: 'ground', scale: 1.6, range: 260, speed: 72 }
        ]
      },
      {
        range: [screenWidth * 3, this.worldWidth],
        variant: 0,
        // 最终区域：更多大间隙挑战
        ground: createGroundWithLargeGaps(screenWidth * 3, this.worldWidth, [
          { scale: 2.0 },
          { scale: 1.9, gap: 300 }, // 最大间隙
          { scale: 2.3 },
          { scale: 2.1, gap: 320 }, // 另一个大间隙
          { scale: 2.2 }
        ]),
        mid: [
          { x: screenWidth * 3 + 250, scale: 1.9 },
          { x: screenWidth * 3 + 650, scale: 2.0 },
          { x: this.worldWidth - 200, scale: 1.8 }
        ],
        top: [
          { x: screenWidth * 3 + 400, scale: 1.6 },
          { x: screenWidth * 3 + 800, scale: 1.7 },
          { x: this.worldWidth - 350, scale: 1.5 }
        ],
        // 关键移动平台：跨越大间隙
        movers: [
          { x: screenWidth * 3 + 400, layer: 'ground', scale: 2.5, range: 320, speed: 70 },
          { x: screenWidth * 3 + 300, layer: 'mid', scale: 1.8, range: 250, speed: 60 },
          { x: screenWidth * 3 + 1100, layer: 'ground', scale: 2.8, range: 340, speed: 75 },
          { x: this.worldWidth - 300, layer: 'top', scale: 1.7, range: 200, speed: 58 }
        ]
      }
    ]
  }
  
  // 关卡3布局：黑暗洞穴 - 完全重新设计，大平台连续结构，阶梯式跳跃
  createLevel3Layout(screenWidth, groundY, midY, topY) {
    const platformBaseWidth = 100
    
    // 创建完全连接的地面平台（无间隙）
    const createConnectedGround = (startX, endX, scales) => {
      const platforms = []
      let currentX = startX
      scales.forEach((scale) => {
        const platformWidth = platformBaseWidth * scale
        platforms.push({ x: currentX + platformWidth / 2, scale })
        currentX += platformWidth // 完全连接，无缝隙
      })
      return platforms
    }
    
    // 带大间隙的地面平台，允许指定每段之间的空隙宽度
    const createGroundWithGaps = (rangeStart, rangeEnd, segments) => {
      const padding = 60
      const availableWidth = Math.max(0, (rangeEnd - rangeStart) - padding * 2)
      const totalLength = segments.reduce((sum, segment) => {
        const width = platformBaseWidth * (segment.scale || 3)
        const gap = Math.max(0, segment.gap || 0)
        return sum + width + gap
      }, 0)
      const startOffset = totalLength < availableWidth ? (availableWidth - totalLength) / 2 : 0
      let currentX = rangeStart + padding + startOffset
      const platforms = []
      segments.forEach(segment => {
        const scale = segment.scale || 3
        const width = platformBaseWidth * scale
        platforms.push({ x: currentX + width / 2, scale })
        currentX += width + Math.max(0, segment.gap || 0)
      })
      return platforms
    }
    
    // 关卡3：黑暗洞穴（组合运用：弹簧块 + 传送带）
    return [
      {
        // 区域1（0-1280）
        range: [0, screenWidth],
        variant: 0,
        ground: createGroundWithGaps(0, screenWidth, [
          { scale: 2.5, gap: 30 },
          { scale: 2.0, gap: 50 },
          { scale: 2.8, gap: 40 },
          { scale: 2.2, gap: 60 },
          { scale: 2.5, gap: 35 },
          { scale: 2.0, gap: 45 }
        ]),
        mid: [
          { x: 250, scale: 1.8 },
          { x: 600, scale: 2.0 },
          { x: 950, scale: 1.6 },
          { x: 1200, scale: 1.9 }
        ],
        top: [
          { x: 400, scale: 1.3 },
          { x: 750, scale: 1.4 },
          { x: 1100, scale: 1.2 },
          { x: 1250, scale: 1.1 } // 死路平台：孤立在顶层
        ],
        movers: [
          { x: 1200, layer: 'top', scale: 1.1, range: 200, speed: 70 } // 死路平台旁的移动平台，唯一逃脱方式
        ]
      },
      {
        // 区域2（1280-2560）
        range: [screenWidth, screenWidth * 2],
        variant: 1,
        ground: createGroundWithGaps(screenWidth, screenWidth * 2, [
          { scale: 2.3, gap: 30 },
          { scale: 2.5, gap: 50 },
          { scale: 2.0, gap: 40 },
          { scale: 2.7, gap: 60 },
          { scale: 2.2, gap: 35 }
        ]),
        mid: [
          { x: screenWidth + 280, scale: 1.9 },
          { x: screenWidth + 600, scale: 2.1 },
          { x: screenWidth + 950, scale: 1.7 },
          { x: screenWidth + 1250, scale: 2.0 }
        ],
        top: [
          { x: screenWidth + 450, scale: 1.4 },
          { x: screenWidth + 800, scale: 1.3 },
          { x: screenWidth + 1150, scale: 1.5 },
          { x: screenWidth + 1300, scale: 1.1 } // 死路平台：孤立在顶层
        ],
        movers: [
          { x: screenWidth + 1250, layer: 'top', scale: 1.1, range: 220, speed: 72 } // 死路平台旁的移动平台
        ]
      },
      {
        // 区域3（2560-3840）
        range: [screenWidth * 2, screenWidth * 3],
        variant: 2,
        ground: createGroundWithGaps(screenWidth * 2, screenWidth * 3, [
          { scale: 2.4, gap: 30 },
          { scale: 2.1, gap: 50 },
          { scale: 2.6, gap: 40 },
          { scale: 2.0, gap: 60 },
          { scale: 2.5, gap: 35 },
          { scale: 2.2, gap: 45 }
        ]),
        mid: [
          { x: screenWidth * 2 + 300, scale: 2.0 },
          { x: screenWidth * 2 + 650, scale: 1.8 },
          { x: screenWidth * 2 + 1000, scale: 2.2 },
          { x: screenWidth * 3 - 200, scale: 1.9 }
        ],
        top: [
          { x: screenWidth * 2 + 500, scale: 1.5 },
          { x: screenWidth * 2 + 850, scale: 1.4 },
          { x: screenWidth * 2 + 1200, scale: 1.6 },
          { x: screenWidth * 2 + 1350, scale: 1.1 } // 死路平台：孤立在顶层
        ],
        movers: [
          { x: screenWidth * 2 + 1300, layer: 'top', scale: 1.1, range: 240, speed: 75 } // 死路平台旁的移动平台
        ]
      },
      {
        range: [screenWidth * 3, this.worldWidth],
        variant: 0,
        // 最终区域：最大挑战，超大间隙
        ground: createGroundWithGaps(screenWidth * 3, this.worldWidth, [
          { scale: 3.5 },
          { scale: 3.3, gap: 350 }, // 最大间隙
          { scale: 3.6 },
          { scale: 3.4, gap: 380 }, // 另一个超大间隙
          { scale: 3.7 }
        ]),
        // 最终高台
        mid: [
          { x: screenWidth * 3 + 300, scale: 3.8 },
          { x: screenWidth * 3 + 750, scale: 4.0 },
          { x: this.worldWidth - 250, scale: 3.6 }
        ],
        top: [
          { x: screenWidth * 3 + 500, scale: 3.5 },
          { x: screenWidth * 3 + 950, scale: 3.7 },
          { x: this.worldWidth - 200, scale: 3.4 },
          { x: screenWidth * 3 + 1300, scale: 1.3 } // 死路平台：孤立在顶层
        ],
        // 关键移动平台：跨越超大间隙
        movers: [
          { x: screenWidth * 3 + 600, layer: 'ground', scale: 3.5, range: 370, speed: 75 }, // 跨越第一个超大间隙
          { x: screenWidth * 3 + 400, layer: 'mid', scale: 3.0, range: 250, speed: 60 },
          { x: screenWidth * 3 + 1400, layer: 'ground', scale: 3.8, range: 400, speed: 80 }, // 跨越第二个超大间隙
          { x: this.worldWidth - 400, layer: 'top', scale: 2.9, range: 200, speed: 58 },
          { x: screenWidth * 3 + 1250, layer: 'top', scale: 1.2, range: 250, speed: 75 } // 死路平台旁的移动平台，唯一逃脱方式
        ]
      }
    ]
  }

  // 关卡4：冰封山脊 - 垂直电梯挑战，大量垂直移动平台
  createLevel4Layout(screenWidth, groundY, midY, topY) {
    const platformBaseWidth = 100
    const createSparseGround = (startX, endX, segments) => {
      const padding = 60
      let currentX = startX + padding
      const platforms = []
      segments.forEach(segment => {
        const scale = segment.scale || 2.0
        const width = platformBaseWidth * scale
        platforms.push({ x: currentX + width / 2, scale })
        currentX += width + (segment.gap || 300) // 大间隙，必须用电梯
      })
      return platforms
    }
    const trapOffsetY = (y) => y - 12
    const verticalRange = 280 // 垂直移动范围
    
    return [
      {
        // 区域1（0-1280）
        range: [0, screenWidth],
        variant: 1,
        ground: createSparseGround(0, screenWidth, [
          { scale: 2.5 },
          { scale: 2.5 },
          { scale: 2.3 },
          { scale: 2.6 },
          { scale: 2.4 }
        ]),
        mid: [
          { x: 300, scale: 2.0 },
          { x: 650, scale: 2.2 },
          { x: 1000, scale: 1.9 }
        ],
        top: [
          { x: 450, scale: 1.5 },
          { x: 800, scale: 1.6 },
          { x: 1150, scale: 1.3 } // 死路平台：孤立在顶层
        ],
        movers: [
          { x: 1100, layer: 'top', scale: 1.2, range: 200, speed: 70 } // 死路平台旁的移动平台，唯一逃脱方式
        ]
      },
      {
        // 区域2（1280-2560）
        range: [screenWidth, screenWidth * 2],
        variant: 2,
        ground: createSparseGround(screenWidth, screenWidth * 2, [
          { scale: 2.4 },
          { scale: 2.6 },
          { scale: 2.3 },
          { scale: 2.5 },
          { scale: 2.4 }
        ]),
        mid: [
          { x: screenWidth + 320, scale: 2.1 },
          { x: screenWidth + 680, scale: 2.3 },
          { x: screenWidth + 1050, scale: 2.0 }
        ],
        top: [
          { x: screenWidth + 480, scale: 1.6 },
          { x: screenWidth + 850, scale: 1.7 },
          { x: screenWidth + 1200, scale: 1.3 } // 死路平台：孤立在顶层
        ],
        movers: [
          { x: 1850, layer: 'mid', scale: 2.0, range: 650, speed: 90 }, // 手动配置移动平台：x: 1850, y: midY
          { x: screenWidth + 1150, layer: 'top', scale: 1.2, range: 220, speed: 72 } // 死路平台旁的移动平台
        ]
      },
      {
        // 区域3（2560-3840）
        range: [screenWidth * 2, screenWidth * 3],
        variant: 0,
        ground: createSparseGround(screenWidth * 2, screenWidth * 3, [
          { scale: 2.5 },
          { scale: 2.4 },
          { scale: 2.6 },
          { scale: 2.3 },
          { scale: 2.5 },
          { scale: 2.4 }
        ]),
        mid: [
          { x: screenWidth * 2 + 350, scale: 2.2 },
          { x: screenWidth * 2 + 700, scale: 2.0 },
          { x: screenWidth * 2 + 1050, scale: 2.3 },
          { x: screenWidth * 3 - 200, scale: 2.1 }
        ],
        top: [
          { x: screenWidth * 2 + 500, scale: 1.7 },
          { x: screenWidth * 2 + 900, scale: 1.6 },
          { x: screenWidth * 3 - 200, scale: 1.8 },
          { x: screenWidth * 2 + 1250, scale: 1.3 } // 死路平台：孤立在顶层
        ],
        special: [],
        movers: [
          // 自动生成的移动平台会在3000-3400空档生成（由LevelPatcher处理）
          { x: screenWidth * 2 + 1200, layer: 'top', scale: 1.2, range: 240, speed: 75 } // 死路平台旁的移动平台
        ]
      },
      {
        range: [screenWidth * 3, this.worldWidth],
        variant: 1,
        ground: createSparseGround(screenWidth * 3, this.worldWidth, [
          { scale: 2.7, gap: 450 },
          { scale: 2.6, gap: 480 },
          { scale: 2.8 }
        ]),
        mid: [
          { x: screenWidth * 3 + 700, scale: 2.4 }
        ],
        top: [
          { x: screenWidth * 3 + 1100, scale: 2.2 },
          { x: screenWidth * 3 + 1400, scale: 1.3 } // 死路平台：孤立在顶层
        ],
        movers: [
          { x: screenWidth * 3 + 400, layer: 'ground', scale: 2.8, range: verticalRange, speed: 64, vertical: true },
          { x: screenWidth * 3 + 800, layer: 'ground', scale: 2.7, range: verticalRange, speed: 66, vertical: true },
          { x: screenWidth * 3 + 1200, layer: 'ground', scale: 2.9, range: verticalRange, speed: 68, vertical: true },
          { x: this.worldWidth - 300, layer: 'mid', scale: 2.3, range: 220, speed: 54 },
          { x: screenWidth * 3 + 1350, layer: 'top', scale: 1.2, range: 250, speed: 75 } // 死路平台旁的移动平台，唯一逃脱方式
        ],
        traps: [
          { type: 'flame', x: screenWidth * 3 + 600, y: trapOffsetY(midY), width: 48, height: 64, damage: 34 },
          { type: 'spike', x: screenWidth * 3 + 1000, y: trapOffsetY(groundY), width: 48, damage: 28 },
          { type: 'flame', x: screenWidth * 3 + 1400, y: trapOffsetY(topY), width: 48, height: 64, damage: 34 },
          { type: 'spike', x: this.worldWidth - 400, y: trapOffsetY(groundY), width: 48, damage: 28 }
        ]
      }
    ]
  }

  // 关卡5：熔岩深渊 - 水平快速移动平台，需要精确时机
  createLevel5Layout(screenWidth, groundY, midY, topY) {
    const platformBaseWidth = 100
    const createIsolatedGround = (startX, endX, segments) => {
      const padding = 80
      let currentX = startX + padding
      const platforms = []
      segments.forEach(segment => {
        const scale = segment.scale || 2.0
        const width = platformBaseWidth * scale
        platforms.push({ x: currentX + width / 2, scale })
        currentX += width + (segment.gap || 400) // 超大间隙，必须用快速移动平台
      })
      return platforms
    }
    const trapOffsetY = (y) => y - 12
    const fastHorizontalRange = 350 // 快速水平移动范围
    
    return [
      {
        // 区域1（0-1280）
        range: [0, screenWidth],
        variant: 2,
        ground: createIsolatedGround(0, screenWidth, [
          { scale: 2.0, gap: 80 },
          { scale: 1.8, gap: 100 },
          { scale: 2.2, gap: 90 },
          { scale: 1.9, gap: 110 },
          { scale: 2.1, gap: 95 }
        ]),
        mid: [
          { x: 300, scale: 1.8 },
          { x: 700, scale: 2.0 },
          { x: 1100, scale: 1.7 }
        ],
        top: [
          { x: 500, scale: 1.4 },
          { x: 900, scale: 1.5 },
          { x: 1200, scale: 1.2 } // 死路平台：孤立在顶层
        ],
        movers: [
          { x: 1150, layer: 'top', scale: 1.1, range: 200, speed: 70 } // 死路平台旁的移动平台，唯一逃脱方式
        ]
      },
      {
        // 区域2（1280-2560）
        range: [screenWidth, screenWidth * 2],
        variant: 0,
        ground: createIsolatedGround(screenWidth, screenWidth * 2, [
          { scale: 1.9, gap: 80 },
          { scale: 2.1, gap: 100 },
          { scale: 1.8, gap: 90 },
          { scale: 2.2, gap: 110 },
          { scale: 2.0, gap: 95 }
        ]),
        mid: [
          { x: screenWidth + 350, scale: 1.9 },
          { x: screenWidth + 750, scale: 2.1 },
          { x: screenWidth + 1150, scale: 1.8 }
        ],
        top: [
          { x: screenWidth + 550, scale: 1.5 },
          { x: screenWidth + 950, scale: 1.6 },
          { x: screenWidth + 1250, scale: 1.2 } // 死路平台：孤立在顶层
        ],
        special: [],
        movers: [
          // 自动生成的移动平台会在1700-2100间隔生成（由LevelPatcher处理）
          { x: screenWidth + 1200, layer: 'top', scale: 1.1, range: 220, speed: 72 } // 死路平台旁的移动平台
        ]
      },
      {
        // 区域3（2560-3840）
        range: [screenWidth * 2, screenWidth * 3],
        variant: 1,
        ground: createIsolatedGround(screenWidth * 2, screenWidth * 3, [
          { scale: 2.0, gap: 80 },
          { scale: 1.9, gap: 100 },
          { scale: 2.1, gap: 90 },
          { scale: 1.8, gap: 110 },
          { scale: 2.2, gap: 95 },
          { scale: 2.0, gap: 100 }
        ]),
        mid: [
          { x: screenWidth * 2 + 300, scale: 2.0 },
          { x: screenWidth * 2 + 700, scale: 1.9 },
          { x: screenWidth * 2 + 1100, scale: 2.1 },
          { x: screenWidth * 3 - 200, scale: 1.8 }
        ],
        top: [
          { x: screenWidth * 2 + 500, scale: 1.6 },
          { x: screenWidth * 2 + 900, scale: 1.5 },
          { x: screenWidth * 3 - 200, scale: 1.7 },
          { x: screenWidth * 2 + 1350, scale: 1.2 } // 死路平台：孤立在顶层
        ],
        movers: [
          { x: screenWidth * 2 + 1300, layer: 'top', scale: 1.1, range: 240, speed: 75 } // 死路平台旁的移动平台
        ]
      },
      {
        range: [screenWidth * 3, this.worldWidth],
        variant: 2,
        ground: createIsolatedGround(screenWidth * 3, this.worldWidth, [
          { scale: 2.5, gap: 550 },
          { scale: 2.3, gap: 580 },
          { scale: 2.6 }
        ]),
        mid: [
          { x: screenWidth * 3 + 800, scale: 2.4 }
        ],
        top: [
          { x: screenWidth * 3 + 1200, scale: 2.2 },
          { x: screenWidth * 3 + 1500, scale: 1.2 } // 死路平台：孤立在顶层
        ],
        movers: [
          { x: screenWidth * 3 + 500, layer: 'ground', scale: 3.0, range: fastHorizontalRange, speed: 98 },
          { x: screenWidth * 3 + 900, layer: 'ground', scale: 2.9, range: fastHorizontalRange, speed: 100 },
          { x: screenWidth * 3 + 1300, layer: 'ground', scale: 3.1, range: fastHorizontalRange, speed: 102 },
          { x: this.worldWidth - 300, layer: 'top', scale: 2.5, range: 260, speed: 78 },
          { x: screenWidth * 3 + 1450, layer: 'top', scale: 1.1, range: 250, speed: 75 } // 死路平台旁的移动平台，唯一逃脱方式
        ],
        traps: [
          { type: 'spike', x: screenWidth * 3 + 600, y: trapOffsetY(groundY), width: 48, damage: 36 },
          { type: 'flame', x: screenWidth * 3 + 1000, y: trapOffsetY(midY), width: 48, height: 64, damage: 40 },
          { type: 'spike', x: screenWidth * 3 + 1400, y: trapOffsetY(groundY), width: 48, damage: 36 },
          { type: 'flame', x: this.worldWidth - 400, y: trapOffsetY(topY), width: 48, height: 64, damage: 40 }
        ]
      }
    ]
  }

  // 关卡6：机械要塞 - 复杂多层结构，多种移动平台组合
  createLevel6Layout(screenWidth, groundY, midY, topY) {
    const platformBaseWidth = 100
    const createComplexGround = (startX, endX, segments) => {
      const padding = 100
      let currentX = startX + padding
      const platforms = []
      segments.forEach(segment => {
        const scale = segment.scale || 2.5
        const width = platformBaseWidth * scale
        platforms.push({ x: currentX + width / 2, scale })
        currentX += width + (segment.gap || 500) // 超大间隙，需要复杂移动平台组合
      })
      return platforms
    }
    const trapOffsetY = (y) => y - 12
    const complexVerticalRange = 300
    const complexHorizontalRange = 400
    
    return [
      {
        // 区域1（0-1280）
        range: [0, screenWidth],
        variant: 0,
        ground: createComplexGround(0, screenWidth, [
          { scale: 2.0 },
          { scale: 2.0 },
          { scale: 2.0 },
          { scale: 2.0 },
          { scale: 2.0 },
          { scale: 2.0 }
        ]),
        mid: [
          { x: 250, scale: 1.8 },
          { x: 600, scale: 2.0 },
          { x: 950, scale: 1.9 },
          { x: 1200, scale: 1.8 }
        ],
        top: [
          { x: 400, scale: 1.5 },
          { x: 750, scale: 1.6 },
          { x: 1100, scale: 1.5 },
          { x: 1250, scale: 1.2 } // 死路平台：孤立在顶层
        ],
        movers: [
          { x: 1200, layer: 'top', scale: 1.1, range: 200, speed: 70 } // 死路平台旁的移动平台，唯一逃脱方式
        ]
      },
      {
        // 区域2（1280-2560）
        range: [screenWidth, screenWidth * 2],
        variant: 1,
        ground: createComplexGround(screenWidth, screenWidth * 2, [
          { scale: 2.0 },
          { scale: 2.0 },
          { scale: 2.0 },
          { scale: 2.0 },
          { scale: 2.0 },
          { scale: 2.0 }
        ]),
        mid: [
          { x: screenWidth + 300, scale: 1.9 },
          { x: screenWidth + 650, scale: 2.0 },
          { x: screenWidth + 1000, scale: 1.8 },
          { x: screenWidth + 1250, scale: 2.0 }
        ],
        top: [
          { x: screenWidth + 450, scale: 1.6 },
          { x: screenWidth + 800, scale: 1.5 },
          { x: screenWidth + 1150, scale: 1.7 },
          { x: screenWidth + 1300, scale: 1.2 } // 死路平台：孤立在顶层
        ],
        movers: [
          { x: screenWidth + 1250, layer: 'top', scale: 1.1, range: 220, speed: 72 } // 死路平台旁的移动平台
        ]
      },
      {
        // 区域3（2560-3840）
        range: [screenWidth * 2, screenWidth * 3],
        variant: 2,
        ground: createComplexGround(screenWidth * 2, screenWidth * 3, [
          { scale: 2.0 },
          { scale: 2.0 },
          { scale: 2.0 },
          { scale: 2.0 },
          { scale: 2.0 },
          { scale: 2.0 }
        ]),
        mid: [
          { x: screenWidth * 2 + 350, scale: 2.0 },
          { x: screenWidth * 2 + 700, scale: 1.9 },
          { x: screenWidth * 2 + 1050, scale: 2.0 },
          { x: screenWidth * 3 - 200, scale: 1.8 }
        ],
        top: [
          { x: screenWidth * 2 + 500, scale: 1.6 },
          { x: screenWidth * 2 + 900, scale: 1.5 },
          { x: screenWidth * 3 - 200, scale: 1.7 },
          { x: screenWidth * 2 + 1350, scale: 1.2 } // 死路平台：孤立在顶层
        ],
        special: [],
        movers: [
          // 自动生成的移动平台会在3200-3600空档生成（由LevelPatcher处理）
          { x: screenWidth * 2 + 1300, layer: 'top', scale: 1.1, range: 240, speed: 75 } // 死路平台旁的移动平台
        ]
      },
      {
        range: [screenWidth * 3, this.worldWidth],
        variant: 0,
        ground: createComplexGround(screenWidth * 3, this.worldWidth, [
          { scale: 2.8, gap: 720 },
          { scale: 2.6, gap: 750 },
          { scale: 2.9 }
        ]),
        mid: [
          { x: screenWidth * 3 + 700, scale: 2.7 },
          { x: screenWidth * 3 + 1100, scale: 2.9 }
        ],
        top: [
          { x: screenWidth * 3 + 600, scale: 2.5 },
          { x: screenWidth * 3 + 1000, scale: 2.8 },
          { x: this.worldWidth - 200, scale: 2.6 },
          { x: screenWidth * 3 + 1400, scale: 1.2 } // 死路平台：孤立在顶层
        ],
        movers: [
          { x: screenWidth * 3 + 500, layer: 'ground', scale: 3.2, range: complexVerticalRange, speed: 78, vertical: true },
          { x: screenWidth * 3 + 800, layer: 'ground', scale: 3.3, range: complexHorizontalRange, speed: 85 },
          { x: screenWidth * 3 + 1050, layer: 'mid', scale: 2.6, range: complexVerticalRange, speed: 80, vertical: true },
          { x: screenWidth * 3 + 1300, layer: 'ground', scale: 3.1, range: complexHorizontalRange, speed: 88 },
          { x: this.worldWidth - 400, layer: 'top', scale: 2.4, range: 300, speed: 72 },
          { x: this.worldWidth - 200, layer: 'ground', scale: 2.8, range: 320, speed: 75 },
          { x: screenWidth * 3 + 1350, layer: 'top', scale: 1.1, range: 250, speed: 75 } // 死路平台旁的移动平台，唯一逃脱方式
        ],
        traps: [
          { type: 'flame', x: screenWidth * 3 + 600, y: trapOffsetY(midY), width: 48, height: 64, damage: 48 },
          { type: 'spike', x: screenWidth * 3 + 1000, y: trapOffsetY(groundY), width: 48, damage: 44 },
          { type: 'flame', x: screenWidth * 3 + 1400, y: trapOffsetY(topY), width: 48, height: 64, damage: 48 },
          { type: 'spike', x: screenWidth * 3 + 1700, y: trapOffsetY(groundY), width: 48, damage: 44 },
          { type: 'flame', x: this.worldWidth - 500, y: trapOffsetY(midY), width: 48, height: 64, damage: 48 },
          { type: 'spike', x: this.worldWidth - 300, y: trapOffsetY(groundY), width: 48, damage: 44 }
        ]
      }
    ]
  }

  createCheckpoints() {
    // 清理旧的存档点
    if (this.checkpoints && this.checkpoints.length > 0) {
      this.checkpoints.forEach(cp => cp?.destroy())
    }
    this.checkpoints = []
    
    // 根据关卡ID生成存档点
    const checkpointPositions = this.getCheckpointPositions()
    
    checkpointPositions.forEach((pos, index) => {
      // 只允许放在连续的地面静态平台上
      const stablePlatform = this.getStableGroundPlatform(pos.x, 220)
      if (!stablePlatform) {
        console.warn(`未找到连续地面平台可放置存档点，跳过 x=${pos.x}`)
        return
      }

      const surfaceY = this.getPlatformSurfaceY(stablePlatform)
      const halfWidth = (stablePlatform.displayWidth || stablePlatform.width || 100) / 2
      const spawnX = Phaser.Math.Clamp(
        pos.x,
        stablePlatform.x - halfWidth + 16,
        stablePlatform.x + halfWidth - 16
      )
      const spawnY = (surfaceY ?? (this.groundY - 20)) - 16

      const checkpoint = new Checkpoint(this, spawnX, spawnY, index + 1)
      this.checkpoints.push(checkpoint)

      // 设置碰撞检测（但不阻止玩家移动）
      this.physics.add.overlap(this.player, checkpoint)
    })
    
    // 如果有存档数据，恢复上次激活的存档点状态
    if (this.runState?.lastCheckpoint) {
      this.restoreCheckpointState(this.runState.lastCheckpoint)
    } else if (this.checkpoints.length > 0) {
      // 没有存档数据时，默认激活第一个存档点（玩家出生点）
      this.activateCheckpoint(this.checkpoints[0])
      this.updateCheckpointStatusText('存档点：已激活（出生点）')
    } else {
      this.updateCheckpointStatusText('存档点：未激活')
    }
  }
  
  getCheckpointPositions() {
    // 根据关卡ID返回合适的存档点位置
    // 在关卡的关键位置放置存档点
    const positions = []
    
    // 第一区域的开始位置（玩家出生点附近）
    positions.push({ x: 300, y: this.groundY })
    
    // 仅保留中段一个额外存档点
    const areaCount = this.levelConfig?.areaCount || AREA_CONFIG.TOTAL_AREAS || 6
    const areaWidth = AREA_CONFIG.AREA_WIDTH
    if (areaCount > 1) {
      const midAreaIndex = Math.max(1, Math.round(areaCount / 2))
      const rawMidX = areaWidth * (midAreaIndex - 0.5)
      const clampedMidX = Phaser.Math.Clamp(rawMidX, 600, this.worldWidth - 600)
      positions.push({ x: clampedMidX, y: this.groundY })
    }
    
    return positions
  }

  /**
   * 查找指定x附近的连续地面静态平台（排除移动平台/孤立小台）
   */
  getStableGroundPlatform(targetX, searchRadius = 200) {
    const staticPlatforms = this.getStaticPlatforms()
    const groundPlatforms = staticPlatforms.filter(p => Math.abs(p.y - this.groundY) < 10)
    if (!groundPlatforms.length) return null

    const candidates = groundPlatforms
      .map(p => {
        const bounds = this.getPlatformBounds(p)
        if (!bounds) return null
        const width = bounds.width || 0
        const distance = Math.abs(bounds.centerX - targetX)
        return { p, bounds, width, distance }
      })
      .filter(e => e && e.width >= 120 && e.distance <= searchRadius)
      .sort((a, b) => a.distance - b.distance || b.width - a.width)

    if (!candidates.length) return null
    return candidates[0].p
  }
  
  restoreCheckpointState(checkpointData) {
    // 恢复存档点状态
    const checkpoint = this.checkpoints.find(cp => cp.id === checkpointData.id)
    if (checkpoint) {
      checkpoint.isActive = true
      checkpoint.updateVisualState()
      this.lastActiveCheckpoint = checkpoint
    }
  }

  createTutorialHints() {
    if (this.levelId !== 1) return
    // 检查设置中的 showHints 选项
    if (this.settings.showHints === false) return
    const hints = [
      { x: 200, y: this.groundY - 120, primary: 'A / ←', secondary: '向左移动' },
      { x: 320, y: this.groundY - 140, primary: 'D / →', secondary: '向右移动' },
      { x: 460, y: this.groundY - 180, primary: 'W / 空格', secondary: '跳跃' },
      { x: 540, y: this.groundY - 130, primary: 'J', secondary: '攻击' },
      { x: 680, y: this.groundY - 200, primary: 'S / ↓', secondary: '穿过上层平台' }
    ]
    hints.forEach(hint => {
      const container = this.add.container(hint.x, hint.y)
      const bg = this.add.rectangle(0, 0, 110, 48, 0x000000, 0.6)
      bg.setStrokeStyle(2, this.uiTheme?.accent || 0x6bffb4, 0.8)
      const primary = this.add.text(-40, -10, hint.primary, {
        fontSize: '16px',
        fill: '#ffffff',
        fontFamily: 'Montserrat, Arial',
        fontStyle: 'bold'
      })
      const secondary = this.add.text(-40, 10, hint.secondary, {
        fontSize: '13px',
        fill: '#e0e4ff',
        fontFamily: 'Roboto, Arial'
      })
      container.add([bg, primary, secondary])
      container.setDepth(30)
      this.tweens.add({
        targets: container,
        alpha: { from: 0.6, to: 1 },
        duration: 800,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      })
      this.tutorialHints.push(container)
    })
  }

  fadeOutTutorialHints() {
    if (!this.tutorialHints || this.tutorialHints.length === 0) return
    this.tutorialHints.forEach(hint => {
      this.tweens.add({
        targets: hint,
        alpha: 0,
        duration: 600,
        onComplete: () => hint.destroy()
      })
    })
    this.tutorialHints = []
  }
  
  addEnvironmentDecorations(startX, endX, variantIndex = 0) {
    const textures = this.environmentTextures || {
      tree: 'tree',
      stone: 'stone',
      grass: 'grass',
      crystal: 'crystal'
    }
    const depthBase = -20 + variantIndex
    
    const placeOnGround = (sprite, baseY = 640, jitter = 6) => {
      const platform = this.getPlatformAt(sprite.x, this.groundY, 80, 40)
      if (platform) {
        const surfaceY = this.getPlatformSurfaceY(platform)
        sprite.y = surfaceY + (sprite.displayHeight / 2) - 2
      } else {
        sprite.y = baseY + Phaser.Math.Between(-jitter, jitter)
      }
    }

    for (let x = startX + 180; x < endX; x += Phaser.Math.Between(320, 520)) {
      const tree = this.add.sprite(x, 640, textures.tree)
      placeOnGround(tree, 640, 8)
      tree.setDepth(depthBase)
      tree.setScale(Phaser.Math.FloatBetween(0.9, 1.3))
    }
    
    for (let x = startX + 140; x < endX; x += Phaser.Math.Between(220, 380)) {
      const stone = this.add.sprite(x, 660, textures.stone)
      placeOnGround(stone, 660, 6)
      stone.setDepth(depthBase - 1)
      stone.setScale(Phaser.Math.FloatBetween(0.6, 1.2))
    }
    
    for (let x = startX + 80; x < endX; x += Phaser.Math.Between(180, 280)) {
      const grass = this.add.sprite(x, 662, textures.grass)
      placeOnGround(grass, 662, 4)
      grass.setDepth(depthBase)
      grass.setScale(Phaser.Math.FloatBetween(0.8, 1.4))
    }

    // 发光晶石
    for (let x = startX + 220; x < endX; x += Phaser.Math.Between(380, 540)) {
      const crystal = this.add.sprite(x, 640, textures.crystal)
      placeOnGround(crystal, 640, 6)
      crystal.setDepth(depthBase + 1)
      crystal.setScale(Phaser.Math.FloatBetween(0.7, 1.2))
      this.tweens.add({
        targets: crystal,
        alpha: { from: 0.5, to: 1 },
        duration: Phaser.Math.Between(1500, 2500),
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      })
    }
  }

  getStaticPlatforms() {
    if (!this.platforms) return []
    let allPlatforms = []
    if (typeof this.platforms.getChildren === 'function') {
      allPlatforms = this.platforms.getChildren()
    } else {
      allPlatforms = this.platforms.children?.entries || []
    }
    // 只返回可见的平台，避免空气墙
    return allPlatforms.filter(platform => platform.visible && platform.alpha >= 0.1)
  }
  
  // 调试：列出所有平台位置（用于检查残留的空气墙）
  debugListAllPlatforms() {
    const staticPlatforms = this.getStaticPlatforms()
    const movingPlatforms = this.movingPlatforms?.getChildren ? this.movingPlatforms.getChildren() : []
    console.log('=== 所有平台位置 ===')
    console.log(`静态平台数量: ${staticPlatforms.length}`)
    staticPlatforms.forEach((p, i) => {
      const bounds = this.getPlatformBounds(p)
      console.log(`平台 ${i}: x=${p.x}, y=${p.y}, 范围: [${bounds.left}, ${bounds.right}], [${bounds.top}, ${bounds.bottom}]`)
    })
    console.log(`移动平台数量: ${movingPlatforms.length}`)
    movingPlatforms.forEach((p, i) => {
      const bounds = this.getPlatformBounds(p)
      console.log(`移动平台 ${i}: x=${p.x}, y=${p.y}, 范围: [${bounds.left}, ${bounds.right}], [${bounds.top}, ${bounds.bottom}]`)
    })
    console.log('==================')
  }
  
  // 调试：检查玩家状态
  debugPlayerState() {
    if (!this.player || !this.player.body) {
      console.log('玩家不存在或没有物理体')
      return
    }
    const body = this.player.body
    console.log('=== 玩家状态 ===')
    console.log(`位置: x=${this.player.x}, y=${this.player.y}`)
    console.log(`速度: vx=${body.velocity.x}, vy=${body.velocity.y}`)
    console.log(`重力启用: ${body.allowGravity}`)
    console.log(`碰撞检测: down=${body.checkCollision.down}, up=${body.checkCollision.up}, left=${body.checkCollision.left}, right=${body.checkCollision.right}`)
    console.log(`接触状态: down=${body.touching?.down}, up=${body.touching?.up}, left=${body.touching?.left}, right=${body.touching?.right}`)
    console.log(`阻塞状态: down=${body.blocked?.down}, up=${body.blocked?.up}, left=${body.blocked?.left}, right=${body.blocked?.right}`)
    console.log(`穿透状态: ${this.playerDroppingState ? '是' : '否'}`)
    console.log(`世界边界: ${this.physics.world.bounds}`)
    console.log(`世界重力: ${this.physics.world.gravity.y}`)
    // 检查玩家下方是否有平台
    const halfHeight = (body.height || 48) / 2
    const footY = this.player.y + halfHeight + 10
    const platformBelow = this.getPlatformAt(this.player.x, footY, 20, 30)
    console.log(`下方平台: ${platformBelow ? `有 (x=${platformBelow.x}, y=${platformBelow.y})` : '无'}`)
    console.log('================')
  }
  
  // 强制玩家掉落（调试用）
  forcePlayerDrop() {
    if (!this.player || !this.player.body) return
    const body = this.player.body
    body.setAllowGravity(true)
    body.checkCollision.down = true
    // 禁用所有平台碰撞，强制掉落
    if (this.playerPlatformCollider) {
      this.playerPlatformCollider.active = false
    }
    // 给一个明显的下落速度
    body.setVelocityY(200)
    console.log('强制玩家掉落已执行')
  }

  getGroundPlatforms() {
    const groundY = this.groundY
    return this.getStaticPlatforms().filter(platform => Math.abs(platform.y - groundY) < 10)
  }

  getPlatformBounds(platform) {
    if (!platform) return null
    // 只返回可见平台的边界，避免空气墙
    if (!platform.visible || platform.alpha < 0.1) {
      return null
    }
    const body = platform.body
    if (body) {
      const left = body.x
      const right = body.x + body.width
      const top = body.y
      const bottom = body.y + body.height
      return {
        left,
        right,
        top,
        bottom,
        width: right - left,
        height: bottom - top,
        centerX: left + (right - left) / 2,
        centerY: top + (bottom - top) / 2
      }
    }
    const width = platform.displayWidth || (platform.width * (platform.scaleX || 1))
    const height = platform.displayHeight || (platform.height * (platform.scaleY || 1))
    return {
      left: platform.x - width / 2,
      right: platform.x + width / 2,
      top: platform.y - height / 2,
      bottom: platform.y + height / 2,
      width,
      height,
      centerX: platform.x,
      centerY: platform.y
    }
  }

  getPlatformSurfaceY(platform) {
    const bounds = this.getPlatformBounds(platform)
    return bounds ? bounds.top : null
  }

  getPlatformAt(x, y, toleranceX = 5, toleranceY = 8) {
    if (!this.platforms && !this.movingPlatforms) return null
    const staticPlatforms = this.getStaticPlatforms()
    const movingPlatforms = this.movingPlatforms?.getChildren ? this.movingPlatforms.getChildren() : []
    const platforms = [...staticPlatforms, ...movingPlatforms]
    for (const platform of platforms) {
      // 只检测可见的平台，避免空气墙
      if (!platform.visible || platform.alpha < 0.1) continue
      const bounds = this.getPlatformBounds(platform)
      if (!bounds) continue
      // 更严格的判定：玩家必须在平台上方，且X坐标在平台范围内
      const withinX = x >= bounds.left - toleranceX && x <= bounds.right + toleranceX
      // Y坐标必须在平台顶部附近（允许小范围误差）
      const withinY = y >= bounds.top - toleranceY && y <= bounds.top + toleranceY
      // 确保玩家在平台上方（不能穿透平台）
      const isAbovePlatform = y >= bounds.top - toleranceY
      if (withinX && withinY && isAbovePlatform) {
        return platform
      }
    }
    return null
  }

  getPlatformUnderEnemy(enemy, toleranceY = 6) {
    if (!enemy || !enemy.body) return null
    const footY = enemy.y + (enemy.body.height || enemy.height || 32) / 2 + toleranceY
    const toleranceX = Math.max(12, (enemy.body.width || enemy.width || 32) / 2)
    return this.getPlatformAt(enemy.x, footY, toleranceX, toleranceY)
  }

  tryDropThroughPlatform() {
    if (!this.player || !this.player.body || this.playerDroppingState) return
    const body = this.player.body
    if (!(body.touching?.down || body.blocked?.down)) return
    const halfHeight = (body.height || this.player.height || 48) / 2
    const halfWidth = (body.width || this.player.width || 32) / 2
    const footY = this.player.y + halfHeight + 4
    const platform = this.getPlatformAt(this.player.x, footY, Math.max(halfWidth, 12), 12)
    if (!platform) return
    const bounds = this.getPlatformBounds(platform)
    if (!bounds) return
    // 底层地板不可穿透（增加容差，确保所有接近地面的平台都被识别为底层）
    if (bounds.top >= this.groundY - 10) {
      return
    }
    // 禁用向下碰撞检测，允许玩家穿过平台
    body.checkCollision.down = false
    // 临时禁用平台collider，确保玩家可以穿过
    if (this.playerPlatformCollider) {
      this.playerPlatformCollider.active = false
    }
    this.playerDroppingState = {
      platform,
      exitY: bounds.bottom + 20, // 增加退出距离
      timer: 500 // 增加时间，确保玩家有足够时间穿过平台
    }
    // 增加下落速度，确保能快速穿过平台
    body.setVelocityY(Math.max(body.velocity.y, 250))
  }

  consumeDropTap() {
    if (!this.pendingDropTap) {
      return false
    }
    this.pendingDropTap = false
    return true
  }

  updateDropThroughState(delta) {
    if (!this.playerDroppingState) {
      // 确保collider是激活的
      if (this.playerPlatformCollider && !this.playerPlatformCollider.active) {
        this.playerPlatformCollider.active = true
      }
      // 确保向下碰撞检测是启用的（修复空气墙问题）
      if (this.player?.body) {
        this.player.body.checkCollision.down = true
        // 确保重力是启用的（修复不掉落问题）
        this.player.body.setAllowGravity(true)
      }
      return
    }
    const body = this.player?.body
    if (!body) {
      this.playerDroppingState = null
      if (this.playerPlatformCollider) {
        this.playerPlatformCollider.active = true
      }
      return
    }
    this.playerDroppingState.timer -= delta
    const halfHeight = (body.height || this.player.height || 48) / 2
    const playerBottom = this.player.y + halfHeight
    
    // 检查玩家是否已经完全穿过平台
    const bounds = this.getPlatformBounds(this.playerDroppingState.platform)
    const platformBottom = bounds ? bounds.bottom : this.playerDroppingState.exitY
    
    if (
      playerBottom > platformBottom + 12 || // 增加容差，确保完全穿过
      this.playerDroppingState.timer <= 0
    ) {
      // 恢复向下碰撞检测
      body.checkCollision.down = true
      // 确保重力是启用的（修复不掉落问题）
      body.setAllowGravity(true)
      // 恢复平台collider
      if (this.playerPlatformCollider) {
        this.playerPlatformCollider.active = true
      }
      this.playerDroppingState = null
    } else {
      // 在穿过平台期间，保持禁用向下碰撞和collider
      // 但重力仍然启用，确保玩家能正常掉落
      body.checkCollision.down = false
      body.setAllowGravity(true) // 确保重力始终启用
      if (this.playerPlatformCollider) {
        this.playerPlatformCollider.active = false
      }
    }
  }

  handleEnemyDefeated(enemy) {
    if (!enemy || enemy._rewardGranted) {
      return
    }
    enemy._rewardGranted = true
    
    // 如果是Boss，隐藏Boss血条并处理独特奖励
    if (enemy.isBoss && this.ui && this.ui.currentBoss === enemy) {
      this.hideBossHealthBar()
      this.ui.currentBoss = null
      
      // 处理Boss独特奖励
      const reward = this.getEnemyReward(enemy.type)
      if (reward.uniqueReward) {
        this.applyBossUniqueReward(reward.uniqueReward, enemy)
      }
      const bossName = enemy.bossName || 'Boss'
      const rewardName = this.getEnemyReward(enemy.type)?.uniqueReward?.name
      const tip = rewardName ? `${bossName} 被击败！获得 ${rewardName}` : `${bossName} 被击败！`
      this.showFloatingText(enemy.x, enemy.y - 80, tip, 0xffd700)
    }
    
    const reward = this.getEnemyReward(enemy.type)
    if (reward.gold || reward.exp) {
      const text = `+${reward.gold} 金币 · +${reward.exp} 经验`
      this.showFloatingText(enemy.x, enemy.y - (enemy.height || 32), text, 0xffd700)
      this.grantReward(reward.gold, reward.exp)
    }
    if (this.sessionRewards) {
      this.sessionRewards.enemies = (this.sessionRewards.enemies || 0) + 1
    }
    
    // 应用永久道具的击杀爆炸效果
    if (this.activeItemEffects?.explosionOnKill && 
        Math.random() < this.activeItemEffects.explosionOnKill.chance) {
      this.createExplosionOnKill(enemy.x, enemy.y)
    }
    
    // 应用临时道具效果
    if (this.tempItemEffects) {
      // 额外金币掉落
      if (this.tempItemEffects.tempExtraGoldDrop && 
          Math.random() < this.tempItemEffects.tempExtraGoldDrop.chance) {
        const extraGold = Phaser.Math.Between(
          this.tempItemEffects.tempExtraGoldDrop.min || 5,
          this.tempItemEffects.tempExtraGoldDrop.max || 15
        )
        this.grantReward(extraGold, 0)
        this.showFloatingText(enemy.x, enemy.y - 30, `额外金币 +${extraGold}`, 0xffd700)
      }
      
      // 经验球掉落
      if (this.tempItemEffects.tempExpOrbDrop && 
          Math.random() < this.tempItemEffects.tempExpOrbDrop.chance) {
        const expAmount = Phaser.Math.Between(
          this.tempItemEffects.tempExpOrbDrop.min || 10,
          this.tempItemEffects.tempExpOrbDrop.max || 20
        )
        // 创建经验球道具
        this.createExpOrb(enemy.x, enemy.y, expAmount)
      }
      
      // 击杀回血
      if (this.tempItemEffects.tempKillHeal && 
          Math.random() < this.tempItemEffects.tempKillHeal.chance && this.player) {
        const healAmount = Phaser.Math.Between(
          this.tempItemEffects.tempKillHeal.min || 5,
          this.tempItemEffects.tempKillHeal.max || 15
        )
        this.player.health = Math.min(this.player.maxHealth, this.player.health + healAmount)
        this.showFloatingText(enemy.x, enemy.y - 30, `回血 +${healAmount}`, 0x00ff00)
      }
    }
  }
  
  // 创建经验球
  createExpOrb(x, y, expAmount) {
    // 如果没有纹理，创建一个图形纹理
    if (!this.textures.exists('expOrb')) {
      const graphics = this.add.graphics()
      graphics.fillStyle(0x4ac1ff, 1)
      graphics.fillCircle(8, 8, 8)
      graphics.lineStyle(2, 0x88ddff, 1)
      graphics.strokeCircle(8, 8, 8)
      graphics.generateTexture('expOrb', 16, 16)
      graphics.destroy()
    }
    
    // 创建一个物理精灵作为经验球
    const orb = this.physics.add.sprite(x, y, 'expOrb')
    orb.setDisplaySize(16, 16)
    
    // 设置物理属性
    orb.body.setSize(16, 16)
    orb.body.setAllowGravity(true)
    orb.body.setCollideWorldBounds(false)
    
    // 添加外圈发光效果
    const glow = this.add.circle(x, y, 10, 0x88ddff, 0.5)
    glow.setDepth(orb.depth - 1)
    
    // 存储经验值
    orb.expAmount = expAmount
    
    // 添加碰撞检测（玩家拾取）
    this.physics.add.overlap(orb, this.player, () => {
      this.grantReward(0, orb.expAmount)
      this.showFloatingText(orb.x, orb.y - 20, `+${orb.expAmount} 经验`, 0x4ac1ff)
      glow.destroy()
      orb.destroy()
    })
    
    // 添加碰撞到平台
    if (this.platforms) {
      // 使用回调过滤不可见平台，避免空气墙
    this.physics.add.collider(
      orb, 
      this.platforms,
      null,
      (orb, platform) => {
        // 只允许可见平台产生碰撞
        return platform.visible && platform.alpha >= 0.1
      },
      this
    )
    }
    
    // 添加浮动动画
    this.tweens.add({
      targets: [orb, glow],
      y: y - 10,
      duration: 1000,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    })
    
    // 5秒后自动消失
    this.time.delayedCall(5000, () => {
      if (orb && orb.active) {
        glow.destroy()
        orb.destroy()
      }
    })
  }
  
  // 创建击杀爆炸效果
  createExplosionOnKill(x, y) {
    const radius = this.activeItemEffects.explosionOnKill.radius || 100
    const damageMultiplier = this.activeItemEffects.explosionOnKill.damage || 0.5
    
    // 创建爆炸特效
    const explosion = this.add.graphics()
    explosion.fillStyle(0xff4444, 0.8)
    explosion.fillCircle(0, 0, radius)
    explosion.x = x
    explosion.y = y
    
    this.tweens.add({
      targets: explosion,
      alpha: 0,
      scale: 2,
      duration: 500,
      onComplete: () => explosion.destroy()
    })
    
    // 对范围内的敌人造成伤害
    const baseDamage = this.player.attack || 10
    const explosionDamage = Math.floor(baseDamage * damageMultiplier)
    
    this.enemies.forEach(enemy => {
      if (enemy && enemy.active && !enemy.isDead) {
        const distance = Phaser.Math.Distance.Between(x, y, enemy.x, enemy.y)
        // 确保距离大于0，防止敌人伤害自己（如果爆炸点在敌人身上）
        if (distance <= radius && distance > 5) {
          enemy.takeDamage(explosionDamage)
          this.showFloatingText(enemy.x, enemy.y - 30, `爆炸 ${explosionDamage}`, 0xff4444)
        }
      }
    })
    
    this.showFloatingText(x, y - 50, '爆炸!', 0xff4444)
  }

  getEnemyReward(type) {
    switch (type) {
      case ENEMY_TYPES.BOSS:
        return { gold: 35, exp: 45 }
      case ENEMY_TYPES.BOSS_2: // 第2关Boss - 腐化树灵·枯木
        return { 
          gold: 70, 
          exp: 110,
          uniqueReward: {
            type: 'witherbark_core',
            name: '腐木心核',
            description: '永久+8%生命回复，+15%减速抗性',
            effect: { healthRegenPercent: 0.08, slowResist: 0.15 }
          }
        }
      case ENEMY_TYPES.BOSS_4: // 第4关Boss - 寒霜巨像·永冻者
        return { 
          gold: 150, 
          exp: 220,
          uniqueReward: {
            type: 'permafrost_crystal',
            name: '永冻结晶',
            description: '永久+12%防御，+50%冰冻抗性，+5%减伤',
            effect: { defensePercent: 0.12, freezeResist: 0.5, damageReduction: 5 }
          }
        }
      case ENEMY_TYPES.BOSS_6: // 第6关Boss - 机械暴君·欧米茄
        return { 
          gold: 260, 
          exp: 400,
          uniqueReward: {
            type: 'omega_capacitor',
            name: '欧米茄电容',
            description: '永久+18%攻速，+10%攻击，+12%暴击率',
            effect: { attackSpeedPercent: 0.18, attackPercent: 0.1, critRate: 12 }
          }
        }
      case ENEMY_TYPES.ELITE:
        return { gold: 12, exp: 18 }
      case ENEMY_TYPES.TANK:
        return { gold: 15, exp: 20 }
      case ENEMY_TYPES.SCARAB:
        return { gold: 9, exp: 14 }
      case ENEMY_TYPES.GHOST:
        return { gold: 8, exp: 12 }
      case ENEMY_TYPES.SLIME:
        return { gold: 5, exp: 8 }
      case ENEMY_TYPES.ARCHER:
        return { gold: 10, exp: 15 }
      case ENEMY_TYPES.NORMAL:
      default:
        return { gold: 7, exp: 10 }
    }
  }

  grantReward(goldDelta = 0, expDelta = 0) {
    if (!this.sessionRewards) {
      this.sessionRewards = { gold: 0, exp: 0, enemies: 0, unlockedItems: [] }
    }
    
    // 应用永久道具效果加成
    if (this.activeItemEffects) {
      if (this.activeItemEffects.goldBonus && goldDelta > 0) {
        goldDelta = Math.floor(goldDelta * (1 + this.activeItemEffects.goldBonus))
      }
      if (this.activeItemEffects.expBonus && expDelta > 0) {
        expDelta = Math.floor(expDelta * (1 + this.activeItemEffects.expBonus))
      }
    }
    
    if (goldDelta) {
      this.sessionRewards.gold += goldDelta
    }
    if (expDelta) {
      this.sessionRewards.exp += expDelta
    }
    if (!this.playerData) {
      this.playerData = Storage.getOrCreatePlayerData()
    }
    // 临时更新显示，但不立即保存到持久化存储
    // 只有在通关时才会真正保存
    this.playerData.gold = (this.playerData.gold || 0) + goldDelta
    this.playerData.exp = (this.playerData.exp || 0) + expDelta
    this.handleLevelUp()
    // 不立即保存，等待通关时再保存
    // this.savePlayerDataToStorage(this.playerData)
    this.updateUI()
  }

  handleLevelUp() {
    if (!this.playerData) return
    let leveledUp = false
    let nextThreshold = (this.playerData.level || 1) * 200
    
    while (this.playerData.exp >= nextThreshold) {
      leveledUp = true
      this.playerData.exp -= nextThreshold
      this.playerData.level = (this.playerData.level || 1) + 1
      
      // 升级时自动增加各种基础属性
      this.playerData.health = (this.playerData.health || 100) + 10
      this.playerData.attack = (this.playerData.attack || 10) + 2
      this.playerData.defense = (this.playerData.defense || 5) + 1
      this.playerData.speed = (this.playerData.speed || 200) + 5
      this.playerData.critRate = (this.playerData.critRate || 5) + 0.5
      this.playerData.critDamage = (this.playerData.critDamage || 150) + 2
      this.playerData.healthRegen = (this.playerData.healthRegen || 0) + 0.1
      this.playerData.attackSpeed = (this.playerData.attackSpeed || 100) + 1
      
      nextThreshold = this.playerData.level * 200
    }
    
    if (leveledUp) {
      if (this.player) {
        this.player.maxHealth = this.playerData.health
        this.player.attack = this.playerData.attack
        this.player.defense = this.playerData.defense
        this.player.speed = this.playerData.speed
        this.player.health = Math.min(this.player.maxHealth, this.player.health + 10)
      }
      this.recordUnlock(`等级 ${this.playerData.level}`)
      this.showFloatingText(this.player.x, this.player.y - 50, '等级提升！', 0x00ffff)
      // 确保升级后的数据被保存
      this.savePlayerDataToStorage(this.playerData)
    }
  }

  recordUnlock(label) {
    if (!label) return
    if (!this.sessionRewards) {
      this.sessionRewards = { gold: 0, exp: 0, enemies: 0, unlockedItems: [] }
    }
    if (!this.sessionRewards.unlockedItems.includes(label)) {
      this.sessionRewards.unlockedItems.push(label)
    }
  }

  // 检查位置是否在可到达的平台上
  isPositionReachable(x, y) {
    if (x < 120) return false
    const groundY = this.groundY
    // 提高高度限制，允许在更高的平台上生成敌人，特别是BOSS
    if (y > groundY + 200) return false

    // 直接基于现有平台和地面检测
    if (this.getPlatformAt(x, y + 10, 40, 40)) {
      return true
        }

    // 检查地面平台的水平投影
    const groundPlatforms = this.getGroundPlatforms()
    return groundPlatforms.some(platform => {
      const bounds = this.getPlatformBounds(platform)
      if (!bounds) return false
      const withinX = x >= bounds.left - 15 && x <= bounds.right + 15
      const nearGround = Math.abs(y - (groundY - 20)) <= 60
      return withinX && nearGround
    })
  }

  isPointOnPlatform(x, y, toleranceX = 5, toleranceY = 10) {
    if (!this.platforms && !this.movingPlatforms) return false
    let onPlatform = false
    const staticPlatforms = this.getStaticPlatforms() // 已经过滤了不可见平台
    const allMovingPlatforms = this.movingPlatforms?.getChildren ? this.movingPlatforms.getChildren() : []
    // 过滤移动平台中的不可见平台
    const movingPlatforms = allMovingPlatforms.filter(platform => platform.visible && platform.alpha >= 0.1)
    const platforms = [...staticPlatforms, ...movingPlatforms]
    platforms.forEach(platform => {
      // 双重检查（虽然已经过滤，但为了安全）
      if (!platform.visible || platform.alpha < 0.1) return
      const bounds = this.getPlatformBounds(platform)
      if (!bounds) return
      if (
        x >= bounds.left - toleranceX &&
        x <= bounds.right + toleranceX &&
        y >= bounds.top - toleranceY &&
        y <= bounds.top + toleranceY
      ) {
        onPlatform = true
      }
    })
    return onPlatform
  }
  
  findNearestPlatformForEnemy(x, y) {
    if (!this.platforms && !this.movingPlatforms) return null
    let nearestPlatform = null
    let nearestDistance = Infinity
    const staticPlatforms = this.getStaticPlatforms() // 使用过滤后的可见平台
    const movingPlatforms = this.movingPlatforms?.getChildren ? this.movingPlatforms.getChildren() : []
    const platforms = [
      ...staticPlatforms,
      ...movingPlatforms.filter(platform => platform.visible && platform.alpha >= 0.1)
    ]
    platforms.forEach(platform => {
      if (!platform || !platform.visible || platform.alpha < 0.1) return
      const bounds = this.getPlatformBounds(platform)
      if (!bounds) return
      const platformCenterX = bounds.centerX
      const platformSurface = bounds.top
      const distance = Phaser.Math.Distance.Between(x, y, platformCenterX, platformSurface)
      if (distance < nearestDistance && bounds.top >= y - 10) {
        nearestDistance = distance
        nearestPlatform = platform
      }
    })
    return nearestPlatform
  }

  findPlatformCoveringX(x, areaLimits = null) {
    const staticPlatforms = this.getStaticPlatforms()
    const movingPlatforms = this.movingPlatforms?.getChildren ? this.movingPlatforms.getChildren() : []
    const platforms = [
      ...staticPlatforms,
      ...movingPlatforms.filter(platform => platform.visible && platform.alpha >= 0.1)
    ]
    let bestPlatform = null
    let smallestDistance = Infinity

    platforms.forEach(platform => {
      if (!platform || !platform.visible || platform.alpha < 0.1) return
      const bounds = this.getPlatformBounds(platform)
      if (!bounds) return
      if (areaLimits?.minX !== undefined && bounds.right < areaLimits.minX) return
      if (areaLimits?.maxX !== undefined && bounds.left > areaLimits.maxX) return
      const horizontalDistance = x < bounds.left
        ? bounds.left - x
        : x > bounds.right
          ? x - bounds.right
          : 0
      if (horizontalDistance < smallestDistance) {
        smallestDistance = horizontalDistance
        bestPlatform = platform
      }
    })

    return bestPlatform
  }

  createEnemies() {
    this.enemies = []
    const groundY = this.groundY
    
    // 收集所有可用的平台位置（包括地面和所有平台）
    const availablePositions = []
    
    const recordPosition = (platform, x, margin = 80) => {
      const bounds = this.getPlatformBounds(platform)
      if (!bounds) return
      const platformTop = bounds.top
      const platformCenterY = bounds.centerY
      const sampleY = platformTop - 20
      if (x >= bounds.left + margin && x <= bounds.right - margin &&
          x >= 180 && this.isPositionReachable(x, sampleY)) {
        availablePositions.push({
          x,
          y: sampleY,
          platformY: platformCenterY,
          platformTop,
          platformRef: platform
        })
      }
    }
    
    // 添加地面平台上的位置 - 增加密度，减少间距以生成更多敌人
    const staticPlatforms = this.getStaticPlatforms()
    const groundPlatforms = staticPlatforms.filter(p => 
      Math.abs(p.y - groundY) < 10 && p.x >= 180
    )
    groundPlatforms.forEach(platform => {
      const bounds = this.getPlatformBounds(platform)
      if (!bounds) return
      const platformWidth = bounds.width
      // 减少间距以生成更多敌人（从150改为80）
      const spacing = Math.max(80, platformWidth / 6)
      for (let x = bounds.left + 100; x < bounds.right - 100; x += spacing) {
        recordPosition(platform, x, 60)
      }
    })
    
    // 添加所有其他平台上的位置 - 确保上层平台也有敌人，增加密度
    const otherPlatforms = staticPlatforms.filter(p => 
      Math.abs(p.y - groundY) >= 10 && p.x >= 180
    )
    otherPlatforms.forEach(platform => {
      const bounds = this.getPlatformBounds(platform)
      if (!bounds) return
      const platformWidth = bounds.width
      // 减少间距以生成更多敌人（从120改为70）
      const spacing = Math.max(70, platformWidth / 5)
      for (let x = bounds.left + 80; x < bounds.right - 80; x += spacing) {
        recordPosition(platform, x, 40)
      }
    })

    const movingPlatforms = this.movingPlatforms?.getChildren ? this.movingPlatforms.getChildren() : []
    movingPlatforms
      .filter(platform => platform.visible && platform.alpha >= 0.1)
      .forEach(platform => {
        const bounds = this.getPlatformBounds(platform)
        if (!bounds) return
        const platformWidth = bounds.width
        // 减少间距以生成更多敌人（从100改为60）
        const spacing = Math.max(60, platformWidth / 4)
        for (let x = bounds.left + 60; x < bounds.right - 60; x += spacing) {
          recordPosition(platform, x, 30)
      }
    })
    
    // 过滤掉不可到达的位置
    const reachablePositions = availablePositions.filter(pos => {
      return pos.x >= 180 && this.isPositionReachable(pos.x, pos.y)
    })

    // 按区域生成敌人
    const selectedPositions = []
    const pickEvenSpread = (list, count) => {
      if (!list || list.length === 0 || count <= 0) return []
      const sorted = [...list].sort((a, b) => a.x - b.x)
      const result = []
      for (let i = 0; i < count; i++) {
        const idx = Math.floor(((sorted.length - 1) * (i + 0.5)) / count)
        result.push(sorted.splice(Math.min(idx, sorted.length - 1), 1)[0])
      }
      return result
    }
    const pickBucketSpread = (list, bucketCount, totalNeed, minPerBucket = 1) => {
      const safeList = (list || []).filter(p => p && typeof p.x === 'number')
      if (safeList.length === 0) return []
      const buckets = Array.from({ length: bucketCount }, () => [])
      const minX = Math.min(...safeList.map(p => p.x))
      const maxX = Math.max(...safeList.map(p => p.x))
      const width = Math.max(1, maxX - minX)
      safeList.forEach(p => {
        const idx = Math.min(bucketCount - 1, Math.floor(((p.x - minX) / width) * bucketCount))
        buckets[idx].push(p)
      })
      const perBucket = Math.max(minPerBucket, Math.ceil(totalNeed / bucketCount))
      const spread = []
      buckets.forEach(bucket => {
        spread.push(...pickEvenSpread(bucket, perBucket))
      })
      return spread.length ? spread : safeList
    }
    const playerStrength = this.runeSystem ? this.runeSystem.getPlayerStrength() : 0
    // 减少敌人数量：基础乘数从1.8降低到1.2，并根据玩家强度微调
    const difficultyMultiplier = Math.min(playerStrength > 4 ? 1.5 : playerStrength < 2 ? 1.0 : 1.2, 1.8)
    
    const levelIdForSpawn = Number(this.levelId || this.levelConfig?.id || 1)
    // 关卡总量控制：整体下调（第1关≤45，逐关递增，每关+10，上限120）
    const levelTotalCap = Math.min(45 + (levelIdForSpawn - 1) * 10, 120)
    let spawnedSoFar = 0
    const typeUnlockLevel = {
      [ENEMY_TYPES.ELITE]: 2,
      [ENEMY_TYPES.ARCHER]: 3,
      [ENEMY_TYPES.GHOST]: 4,
      [ENEMY_TYPES.TANK]: 5,
      [ENEMY_TYPES.HUNTER]: 4,
      [ENEMY_TYPES.BOMBER]: 4,
      [ENEMY_TYPES.SHIELDER]: 5,
      [ENEMY_TYPES.BLADE_DANCER]: 2,
      [ENEMY_TYPES.GROUNDBREAKER]: 3,
      [ENEMY_TYPES.VOLT_HUNTER]: 4,
      [ENEMY_TYPES.SHARD_BOMBER]: 4,
      [ENEMY_TYPES.BULWARK]: 5,
      [ENEMY_TYPES.WRAITHBLADE]: 6,
      [ENEMY_TYPES.BOSS_2]: 2,
      [ENEMY_TYPES.BOSS_4]: 4,
      [ENEMY_TYPES.BOSS_6]: 6
    }

    for (let areaId = 1; areaId <= AREA_CONFIG.TOTAL_AREAS; areaId++) {
      const area = this.areaSystem.areas[areaId - 1]
      if (!area) continue
      
      // 获取该区域的敌人组合
      const baseComposition = this.areaSystem.getEnemyComposition(areaId)
      if (!baseComposition) continue
      // 逐关新增敌人种类：解锁后补充少量新怪，避免一开始全给
      const composition = { ...baseComposition }
      if (levelIdForSpawn >= 2) composition[ENEMY_TYPES.BLADE_DANCER] = composition[ENEMY_TYPES.BLADE_DANCER] || 2
      if (levelIdForSpawn >= 3) composition[ENEMY_TYPES.GROUNDBREAKER] = composition[ENEMY_TYPES.GROUNDBREAKER] || 2
      if (levelIdForSpawn >= 3 && !composition[ENEMY_TYPES.ARCHER]) composition[ENEMY_TYPES.ARCHER] = 2
      if (levelIdForSpawn >= 4 && !composition[ENEMY_TYPES.GHOST]) composition[ENEMY_TYPES.GHOST] = 2
      if (levelIdForSpawn >= 4) composition[ENEMY_TYPES.VOLT_HUNTER] = composition[ENEMY_TYPES.VOLT_HUNTER] || 2
      if (levelIdForSpawn >= 4) composition[ENEMY_TYPES.SHARD_BOMBER] = composition[ENEMY_TYPES.SHARD_BOMBER] || 2
      if (levelIdForSpawn >= 5 && !composition[ENEMY_TYPES.TANK]) composition[ENEMY_TYPES.TANK] = 1
      if (levelIdForSpawn >= 5) composition[ENEMY_TYPES.SHIELDER] = composition[ENEMY_TYPES.SHIELDER] || 1
      if (levelIdForSpawn >= 5) composition[ENEMY_TYPES.BULWARK] = composition[ENEMY_TYPES.BULWARK] || 1
      if (levelIdForSpawn >= 6) composition[ENEMY_TYPES.WRAITHBLADE] = composition[ENEMY_TYPES.WRAITHBLADE] || 2
      
      // 获取该区域内的可用位置
      const areaPositions = reachablePositions.filter(pos => 
        pos.x >= area.startX && pos.x < area.endX
      )
      
      // 按层分类并均匀抽样，避免集中在区域前端，并保证中/上层需要跳跃
      const layerBuckets = { ground: [], mid: [], top: [] }
      areaPositions.forEach(pos => {
        const delta = this.groundY - (pos.platformY || pos.y || 0)
        const layer = delta < 40 ? 'ground' : delta < 200 ? 'mid' : 'top'
        layerBuckets[layer].push(pos)
      })
      const totalRequested = Object.values(composition).reduce((s, c) => s + Math.floor(c * difficultyMultiplier), 0)
      const targetMid = Math.min(Math.ceil(totalRequested * 0.35), layerBuckets.mid.length)
      const targetTop = Math.min(Math.ceil(totalRequested * 0.25), layerBuckets.top.length)
      const targetGround = Math.max(0, totalRequested - targetMid - targetTop)
      
      const spreadPool = [
        ...pickEvenSpread(layerBuckets.mid, targetMid),
        ...pickEvenSpread(layerBuckets.top, targetTop),
        ...pickEvenSpread(layerBuckets.ground, targetGround)
      ]
      let bucketSpread = pickBucketSpread(spreadPool, 5, Math.max(1, totalRequested), 1)
      // 若当前区域找不到可用位置，使用该区域范围的兜底采样（均匀取点，寻找最近可站平台）
      if (!bucketSpread.length) {
        const fallbackCount = Math.max(3, Math.min(8, Math.ceil(totalRequested * 0.8)))
        const step = (area.endX - area.startX) / Math.max(1, fallbackCount)
        for (let i = 0; i < fallbackCount; i++) {
          const sampleX = area.startX + step * i + step * 0.5
          let supportPlatform = this.findPlatformCoveringX(sampleX, { minX: area.startX, maxX: area.endX })
          if (!supportPlatform) {
            supportPlatform = this.findNearestPlatformForEnemy(sampleX, groundY - 20)
          }
          const supportBounds = supportPlatform ? this.getPlatformBounds(supportPlatform) : null
          if (supportBounds) {
            const alignedX = Phaser.Math.Clamp(sampleX, supportBounds.left + 30, supportBounds.right - 30)
            bucketSpread.push({
              x: alignedX,
              y: supportBounds.top - 20,
              platformTop: supportBounds.top,
              platformY: supportBounds.centerY,
              platformRef: supportPlatform
            })
          }
        }
      }
      const shuffledAreaPositions = Phaser.Utils.Array.Shuffle(bucketSpread)
      
      // 区域密度从前到后递增；关卡难度随关卡号递增
      const areaProgress = (areaId - 1) / Math.max(1, AREA_CONFIG.TOTAL_AREAS - 1) // 0..1
      const tailBonus = Phaser.Math.Linear(1, 1.15, Math.max(0, areaProgress - 0.55) / 0.45) // 后半段微增
      const areaDensity = Phaser.Math.Linear(0.45, 1.3, areaProgress) * tailBonus // 总体更低，后半略多
      const levelScale = Phaser.Math.Clamp(0.6 + (levelIdForSpawn - 1) * 0.12, 0.6, 1.4) // 前三关更弱

      // 生成敌人
      let positionIndex = 0
      let areaTotalEnemies = 0
      const remainingAreas = AREA_CONFIG.TOTAL_AREAS - areaId + 1
      const remainingSlots = Math.max(0, levelTotalCap - spawnedSoFar)
      const areaSoftCap = Math.max(2, Math.ceil(remainingSlots / remainingAreas))
      let areaSpawned = 0
      // 强制至少刷出解锁的新类型（每区域1个），避免被抽样稀释
      const forceTypes = []
      if (levelIdForSpawn >= 2) forceTypes.push(ENEMY_TYPES.BLADE_DANCER)
      if (levelIdForSpawn >= 3) forceTypes.push(ENEMY_TYPES.GROUNDBREAKER)
      if (levelIdForSpawn >= 4) forceTypes.push(ENEMY_TYPES.VOLT_HUNTER, ENEMY_TYPES.SHARD_BOMBER)
      if (levelIdForSpawn >= 5) forceTypes.push(ENEMY_TYPES.SHIELDER, ENEMY_TYPES.BULWARK)
      if (levelIdForSpawn >= 6) forceTypes.push(ENEMY_TYPES.WRAITHBLADE)
      forceTypes.forEach(type => {
        const unlockLevel = typeUnlockLevel[type] || 1
        if (levelIdForSpawn < unlockLevel) return
        if (spawnedSoFar >= levelTotalCap || areaSpawned >= areaSoftCap) return
        const pos = shuffledAreaPositions[positionIndex]
        if (!pos) return
        positionIndex++
        selectedPositions.push({ ...pos, type })
        spawnedSoFar++
        areaSpawned++
      })
      Object.entries(composition).forEach(([enemyType, count]) => {
        // 关卡未解锁则跳过该敌人
        const unlockLevel = typeUnlockLevel[enemyType] || 1
        if (levelIdForSpawn < unlockLevel) return
        const earlyNerf = levelIdForSpawn <= 3 ? Phaser.Math.Linear(0.65, 1, (levelIdForSpawn - 1) / 2) : 1
        const adjustedCount = Math.max(
          1,
          Math.floor(count * difficultyMultiplier * areaDensity * levelScale * earlyNerf)
        )
        areaTotalEnemies += adjustedCount
        
        for (let i = 0; i < adjustedCount && positionIndex < shuffledAreaPositions.length; i++) {
          // 全局上限控制（尤其第1关<=60）
          if (spawnedSoFar >= levelTotalCap) break
          if (areaSpawned >= areaSoftCap) break
          const pos = shuffledAreaPositions[positionIndex]
          positionIndex++
          
          selectedPositions.push({
            ...pos,
            type: enemyType
          })
          spawnedSoFar++
          areaSpawned++
        }
      })
      
      // 使用计算得到的区域总敌人数量
      const totalEnemies = areaTotalEnemies
      
      // 如果位置不够，使用备用位置
      if (positionIndex < totalEnemies && spawnedSoFar < levelTotalCap) {
        const basePlatforms = groundPlatforms.length > 0 ? groundPlatforms : staticPlatforms
        const fallbackPool = [
          ...basePlatforms,
          ...movingPlatforms.filter(platform => platform.visible && platform.alpha >= 0.1)
        ].filter(Boolean)
        for (let i = positionIndex; i < totalEnemies; i++) {
          if (spawnedSoFar >= levelTotalCap) break
          const safeLeft = area.startX + 60
          const safeRight = area.endX - 60
          const fallbackX = Phaser.Math.Clamp(
            safeLeft + Phaser.Math.Between(0, Math.max(60, safeRight - safeLeft)),
            area.startX + 60,
            area.endX - 60
          )
          let supportPlatform = this.findPlatformCoveringX(fallbackX, { minX: area.startX, maxX: area.endX })
          if (!supportPlatform && fallbackPool.length > 0) {
            supportPlatform = fallbackPool[i % fallbackPool.length]
          }
          if (!supportPlatform) {
            supportPlatform = this.findNearestPlatformForEnemy(fallbackX, groundY - 20)
          }
          const supportBounds = supportPlatform ? this.getPlatformBounds(supportPlatform) : null
          if (!supportBounds) {
            continue
          }
          const alignedX = Phaser.Math.Clamp(fallbackX, supportBounds.left + 40, supportBounds.right - 40)
          const fallbackTop = supportBounds.top
          const fallbackY = fallbackTop - 20
          
          // 随机选择敌人类型
          const enemyTypes = Object.keys(composition)
          const randomType = enemyTypes[Math.floor(Math.random() * enemyTypes.length)]
          
          selectedPositions.push({
            x: alignedX,
            y: fallbackY,
            platformTop: fallbackTop,
            platformY: supportBounds.centerY,
            platformRef: supportPlatform,
            type: randomType
          })
          spawnedSoFar++
        }
      }
      
      if (spawnedSoFar >= levelTotalCap) break
    }

    // 重新分布敌人：沿X轴从100到传送门前均匀分桶，保持数量一致
    const portalX = this.portal?.x || (this.worldWidth - 200)
    // 为Boss预留落点：如果Boss区缺少平台，则强制补一块地面，保证一定可站
    const bossX = Math.min(9000, portalX - 220)
    const ensureBossLanding = () => {
      let support = this.findPlatformCoveringX(bossX, { minX: bossX - 200, maxX: bossX + 200 })
      if (!support) {
        support = this.spawnForcedPlatform(bossX, this.groundY, 2.8)
      }
      return support
    }
    const bossSupportPlatform = ensureBossLanding()
    const minX = 100
    const maxX = Math.max(minX + 200, portalX - 240)
    const totalEnemiesGlobal = selectedPositions.length
    const bucketCount = Math.max(1, Math.min(10, Math.floor((maxX - minX) / 800) || 1))
    const basePerBucket = Math.floor(totalEnemiesGlobal / bucketCount)
    const remainder = totalEnemiesGlobal % bucketCount
    const buckets = Array.from({ length: bucketCount }, (_, i) => {
      const start = minX + ((maxX - minX) * i) / bucketCount
      const end = minX + ((maxX - minX) * (i + 1)) / bucketCount
      return {
        start,
        end,
        positions: reachablePositions.filter(p => p.x >= start && p.x < end)
      }
    })
    
    const orderedTypes = selectedPositions.map(p => p.type)
    const redistributed = []
    let typeIndex = 0
    buckets.forEach((bucket, idx) => {
      const target = basePerBucket + (idx < remainder ? 1 : 0)
      const chosen = pickEvenSpread(bucket.positions, target)
      chosen.forEach(pos => {
        const type = orderedTypes[typeIndex] || ENEMY_TYPES.NORMAL
        typeIndex++
        redistributed.push({ ...pos, type })
      })
    })
    
    // 如果仍有未分配的类型，使用全局兜底
    while (typeIndex < orderedTypes.length) {
      const type = orderedTypes[typeIndex]
      typeIndex++
      const pos = reachablePositions[typeIndex % reachablePositions.length] || selectedPositions[typeIndex - 1]
      if (pos) {
        redistributed.push({ ...pos, type })
      }
    }
    
    // 固定Boss位置：放在传送门前一段（约9000或portalX-220），如不存在Boss则强制添加当前关卡Boss
    const bossTypes = [ENEMY_TYPES.BOSS_2, ENEMY_TYPES.BOSS_4, ENEMY_TYPES.BOSS_6]
    const hasBoss = redistributed.some(p => bossTypes.includes(p.type))
    if (!hasBoss) {
      let forcedBoss = null
      if (levelIdForSpawn === 2) forcedBoss = ENEMY_TYPES.BOSS_2
      if (levelIdForSpawn === 4) forcedBoss = ENEMY_TYPES.BOSS_4
      if (levelIdForSpawn === 6) forcedBoss = ENEMY_TYPES.BOSS_6
      if (forcedBoss) {
        const support = bossSupportPlatform ||
          this.findPlatformCoveringX(bossX, { minX: bossX - 200, maxX: bossX + 200 }) ||
          this.findNearestPlatformForEnemy(bossX, this.groundY - 20)
        const bounds = support ? this.getPlatformBounds(support) : null
        const bossPos = bounds ? {
          x: Phaser.Math.Clamp(bossX, bounds.left + 30, bounds.right - 30),
          y: bounds.top - 20,
          platformTop: bounds.top,
          platformY: bounds.centerY,
          platformRef: support,
          type: forcedBoss
        } : { x: bossX, y: this.groundY - 20, type: forcedBoss }
        console.log(`[Spawner] 强制添加Boss ${forcedBoss} @ ${Math.round(bossPos.x)},${Math.round(bossPos.y)}`)
        redistributed.push(bossPos)
      }
    }
    redistributed.forEach((pos, i) => {
      if (bossTypes.includes(pos.type)) {
        const platform = bossSupportPlatform ||
          this.findPlatformCoveringX(bossX, { minX: bossX - 200, maxX: bossX + 200 }) ||
          this.findNearestPlatformForEnemy(bossX, this.groundY - 20)
        const bounds = platform ? this.getPlatformBounds(platform) : null
        if (bounds) {
          redistributed[i] = {
            ...pos,
            x: Phaser.Math.Clamp(bossX, bounds.left + 30, bounds.right - 30),
            y: bounds.top - 20,
            platformTop: bounds.top,
            platformY: bounds.centerY,
            platformRef: platform
          }
        } else {
          redistributed[i] = { ...pos, x: bossX, y: this.groundY - 20 }
        }
        console.log(`[Spawner] 定位Boss ${pos.type} @ ${Math.round(redistributed[i].x)},${Math.round(redistributed[i].y)}`)
      }
    })
    
    // 保存生成数据，便于后续按照存档点重生
    this.enemySpawnData = redistributed.map((pos, index) => ({
      ...pos,
      spawnId: index
    }))
    
    // 再次兜底：确保对应关卡必有Boss
    const ensureBoss = [2, 4, 6].includes(levelIdForSpawn)
    const ensureBossTypes = [ENEMY_TYPES.BOSS_2, ENEMY_TYPES.BOSS_4, ENEMY_TYPES.BOSS_6]
    const hasBossSpawn = this.enemySpawnData.some(p => ensureBossTypes.includes(p.type))
    if (ensureBoss && !hasBossSpawn) {
      let forcedBoss = levelIdForSpawn === 2 ? ENEMY_TYPES.BOSS_2
        : levelIdForSpawn === 4 ? ENEMY_TYPES.BOSS_4
        : ENEMY_TYPES.BOSS_6
      const bossX = Math.min(9000, portalX - 220)
      const support = bossSupportPlatform ||
        this.findPlatformCoveringX(bossX, { minX: bossX - 200, maxX: bossX + 200 }) ||
        this.findNearestPlatformForEnemy(bossX, this.groundY - 20)
      const bounds = support ? this.getPlatformBounds(support) : null
      const bossPos = bounds ? {
        x: Phaser.Math.Clamp(bossX, bounds.left + 30, bounds.right - 30),
        y: bounds.top - 20,
        platformTop: bounds.top,
        platformY: bounds.centerY,
        platformRef: support,
        type: forcedBoss,
        spawnId: this.enemySpawnData.length
      } : {
        x: bossX,
        y: this.groundY - 20,
        type: forcedBoss,
        spawnId: this.enemySpawnData.length
      }
      console.log(`[Spawner] 兜底添加Boss ${forcedBoss} @ ${Math.round(bossPos.x)},${Math.round(bossPos.y)}`)
      this.enemySpawnData.push(bossPos)
    }
    
    // 创建敌人（确保在创建敌人后再应用道具效果，防止开局伤害）
    this.enemySpawnData.forEach(pos => {
      const enemy = this.spawnEnemyAtPosition(pos)
      if (enemy) {
        this.enemies.push(enemy)
        // 如果是Boss，显示Boss血条并确保可见
        if (enemy.isBoss) {
          enemy.setVisible(true)
          enemy.setActive(true)
          // Boss建模更大
          if (enemy.type === ENEMY_TYPES.BOSS_2) {
            enemy.setScale(2.0)
          } else if (enemy.type === ENEMY_TYPES.BOSS_4) {
            enemy.setScale(2.2)
          } else if (enemy.type === ENEMY_TYPES.BOSS_6) {
            enemy.setScale(2.35)
          }
          console.log(`Boss已生成: ${enemy.bossName || enemy.type} at (${Math.round(enemy.x)}, ${Math.round(enemy.y)})`)
          this.showBossHealthBar(enemy)
        }
      }
    })
    
    // 确保击败敌人数量初始化为0（在敌人创建后）
    if (this.sessionRewards) {
      this.sessionRewards.enemies = 0
    }
    
    // 更新进度显示，使用实际生成的敌人数量
    this.updateProgress()
  }

  spawnEnemyAtPosition(pos) {
    if (!pos) return null
    // 计算敌人难度：关卡难度 + 玩家等级调整（每级+0.15，最多+3）
    const playerLevel = this.playerData?.level || 1
    const levelDifficulty = this.levelConfig.difficulty || 1
    // 增强等级影响：每级增加0.15难度，最多+3（之前是0.1和+2）
    const playerLevelBonus = Math.min((playerLevel - 1) * 0.15, 3.0)
    const finalDifficulty = levelDifficulty + playerLevelBonus
    const enemy = new Enemy(this, pos.x, pos.y, pos.type, finalDifficulty)
    
    // 确保敌人可见且活跃
    enemy.setVisible(true)
    enemy.setActive(true)
    
    // 确保敌人有物理体
    if (!enemy.body) {
      this.physics.add.existing(enemy)
    }
    
    // 先设置物理属性，防止掉落
    if (!enemy.isFlying) {
      enemy.body.setAllowGravity(true)
      enemy.body.setCollideWorldBounds(false)
      // 先添加碰撞器，防止掉落，使用回调过滤不可见平台
      this.physics.add.collider(
        enemy, 
        this.platforms, 
        null,
        (enemy, platform) => {
          // 只允许可见平台产生碰撞，删除空气墙
          return platform.visible && platform.alpha >= 0.1
        },
        this
      )
      if (this.movingPlatforms) {
        this.physics.add.collider(
          enemy, 
          this.movingPlatforms, 
          null,
          (enemy, platform) => {
            // 只允许可见移动平台产生碰撞
            return platform.visible && platform.alpha >= 0.1
          },
          this
        )
      }
    } else {
      enemy.body.setAllowGravity(false)
      enemy.body.setCollideWorldBounds(false)
    }
    
    // 根据平台表面重新定位，确保落在平台上方
    const bodyHeight = enemy.body?.height || enemy.height || 32
    let platformTop = pos.platformTop
    const alignEnemyToPlatform = (platform) => {
      if (!platform) return false
      const bounds = this.getPlatformBounds(platform)
      if (!bounds) return false
      const clampedX = Phaser.Math.Clamp(enemy.x, bounds.left + 20, bounds.right - 20)
      const newY = bounds.top - bodyHeight / 2
      enemy.setX(clampedX)
      enemy.setY(newY)
      if (enemy.body) {
        enemy.body.updateFromGameObject()
      }
      return true
    }
    
    // 如果 platformTop 未定义，尝试从 platformRef 获取
    if (platformTop === undefined || platformTop === null) {
      if (pos.platformRef) {
        const bounds = this.getPlatformBounds(pos.platformRef)
        platformTop = bounds ? bounds.top : null
      }
      // 如果还是没有，使用 platformY 或 groundY
      if (platformTop === undefined || platformTop === null) {
        platformTop = pos.platformY ? (pos.platformY - bodyHeight / 2) : (this.groundY - 20)
      }
    }
    
    // 验证 platformTop 是否合理
    if (platformTop > this.groundY + 50) {
      // 如果 platformTop 不合理，尝试找到最近的平台
      const nearestPlatform = this.findNearestPlatformForEnemy(pos.x, pos.y)
      if (nearestPlatform) {
        const bounds = this.getPlatformBounds(nearestPlatform)
        if (bounds) {
          platformTop = bounds.top
        } else {
          platformTop = this.groundY - 20
        }
      } else {
        platformTop = this.groundY - 20
      }
    }
    
    let alignedY = platformTop - bodyHeight / 2
    if (enemy.isFlying) {
      alignedY -= 60
    } else if (pos.type === ENEMY_TYPES.TANK) {
      alignedY = platformTop - bodyHeight / 2 + 4
    }
    
    // 设置位置
    enemy.setY(alignedY)
    if (enemy.isFlying) {
      enemy.baseY = alignedY
    }
    
    // 更新物理体
    if (enemy.body) {
      enemy.body.setSize(enemy.body.width, enemy.body.height, true)
      enemy.body.updateFromGameObject()
    }
    
    // 立即验证位置（非飞行敌人）
    if (!enemy.isFlying) {
      const footY = enemy.y + bodyHeight / 2 + 5
      if (!this.isPointOnPlatform(enemy.x, footY, 10, 15)) {
        // 找到最近的平台并调整位置
        const nearestPlatform = this.findNearestPlatformForEnemy(enemy.x, enemy.y)
        if (!alignEnemyToPlatform(nearestPlatform)) {
          enemy.setY(this.groundY - bodyHeight / 2 - 20)
            enemy.body.updateFromGameObject()
          }
      }
      // 再做一次更严格的校验：如果脚下仍然没有平台，尝试重新对齐
      const finalFootY = enemy.y + bodyHeight / 2 + 5
      if (!this.isPointOnPlatform(enemy.x, finalFootY, 12, 18)) {
        const nearestPlatform = this.findNearestPlatformForEnemy(enemy.x, enemy.y + bodyHeight)
        if (!alignEnemyToPlatform(nearestPlatform)) {
          enemy.setY(this.groundY - bodyHeight / 2 - 20)
          enemy.body.updateFromGameObject()
        }
      }
    }
    
    // 延迟检查作为备用（防止某些边缘情况）
    // 注意：如果敌人掉出边界，不要自动死亡，而是重新定位到平台上
    this.time.delayedCall(100, () => {
      if (enemy && enemy.active && !enemy.isDead && !enemy.isFlying) {
        // 检查敌人是否掉出边界
        const deathY = this.deathY || (this.worldHeight + 100)
        if (enemy.y > deathY) {
          // 如果掉出边界，重新定位到最近的平台，而不是死亡
          const nearestPlatform = this.findNearestPlatformForEnemy(enemy.x, enemy.y)
          if (nearestPlatform && alignEnemyToPlatform(nearestPlatform)) {
              if (enemy.body) {
                enemy.body.setVelocityY(0)
                enemy.body.setVelocityX(0)
            }
          }
        } else {
          // 正常的位置检查
          const footY = enemy.y + (enemy.body?.height || enemy.height || 32) / 2 + 5
          if (!this.isPointOnPlatform(enemy.x, footY, 10, 15)) {
            const nearestPlatform = this.findNearestPlatformForEnemy(enemy.x, enemy.y)
            alignEnemyToPlatform(nearestPlatform)
          }
        }
      }
    })
    // 碰撞检测 - 伤害由Player的takeDamage方法处理，它内部有冷却时间
    this.physics.add.collider(enemy, this.player, () => {
      const damage = this.player.takeDamage(enemy.damage)
      if (damage > 0) {
        this.updateUI()
      }
    })
    
    return enemy
  }

  respawnEnemiesAfterCheckpoint(checkpointX = 0) {
    const boundary = Math.max(0, checkpointX || 0)
    
    if (!this.enemySpawnData || this.enemySpawnData.length === 0) {
      this.createEnemies()
      return
    }
    
    // 清理当前敌人
    this.enemies.forEach(enemy => {
      if (enemy && enemy.destroy) {
        enemy.destroy()
      }
    })
    this.enemies = []
    
    // 仅重生存档点之后的敌人（增加少量缓冲，避免刚好在存档点左侧的敌人被遗漏）
    this.enemySpawnData
      .filter(pos => pos.x >= boundary - 80)
      .forEach(pos => {
        const spawnPos = { ...pos }
        // 防御性修正：如果原始y过高（明显在半空），强行对齐到平台表面
        if (!spawnPos.platformTop || spawnPos.y > this.groundY - 10) {
          const tmpEnemy = new Enemy(this, spawnPos.x, spawnPos.y, spawnPos.type || ENEMY_TYPES.NORMAL, 1)
          const bodyHeight = tmpEnemy.body?.height || tmpEnemy.height || 32
          let platformTop = spawnPos.platformTop
          if (this.getPlatformUnderEnemy) {
            const platform = this.getPlatformUnderEnemy(tmpEnemy)
            if (platform && this.getPlatformBounds) {
              const bounds = this.getPlatformBounds(platform)
              if (bounds) {
                platformTop = bounds.top
              }
            }
          }
          if (!platformTop) {
            platformTop = this.groundY - 20
          }
          spawnPos.y = platformTop - bodyHeight / 2
          tmpEnemy.destroy()
        }
        const enemy = this.spawnEnemyAtPosition(spawnPos)
        if (enemy) {
          this.enemies.push(enemy)
        }
      })
  }

  createItems() {
    this.items = []
    const itemCount = Math.floor((this.levelConfig.enemyCount || 20) * 0.3) // 道具数量约为敌人的30%
    const groundY = this.groundY
    
    // 收集可用的平台位置（与敌人生成类似，但位置要错开）
    const availablePositions = []
    
    // 添加地面平台上的位置
    const staticPlatforms = this.getStaticPlatforms()
    const groundPlatforms = staticPlatforms.filter(p => 
      Math.abs(p.y - groundY) < 10 && p.x >= 180
    )
    groundPlatforms.forEach(platform => {
      const platformLeft = platform.x - platform.width * platform.scaleX / 2
      const platformRight = platform.x + platform.width * platform.scaleX / 2
      const platformWidth = platformRight - platformLeft
      const spacing = Math.max(250, platformWidth / 5) // 道具间距稍大
      for (let x = platformLeft + 200; x < platformRight - 200; x += spacing) {
        if (x >= 180 && this.isPositionReachable(x, groundY - 20)) {
          availablePositions.push({ x, y: groundY - 20 })
        }
      }
    })
    
    // 添加其他平台上的位置
    const otherPlatforms = staticPlatforms.filter(p => 
      Math.abs(p.y - groundY) >= 10 && p.x >= 180
    )
    otherPlatforms.forEach(platform => {
      const platformLeft = platform.x - platform.width * platform.scaleX / 2
      const platformRight = platform.x + platform.width * platform.scaleX / 2
      const platformWidth = platformRight - platformLeft
      const spacing = Math.max(220, platformWidth / 4)
      for (let x = platformLeft + 120; x < platformRight - 120; x += spacing) {
        const y = platform.y - platform.height * platform.scaleY / 2 - 20
        if (x >= 180 && this.isPositionReachable(x, y)) {
          availablePositions.push({ x, y })
        }
      }
    })
    
    // 过滤可到达的位置
    const reachablePositions = availablePositions.filter(pos => {
      return pos.x >= 180 && this.isPositionReachable(pos.x, pos.y)
    })
    
    // 随机选择位置并分配道具类型
    const shuffled = Phaser.Utils.Array.Shuffle(reachablePositions)
    const selectedCount = Math.min(itemCount, shuffled.length)
    
    // 道具类型权重：金币最常见，武器箱较稀有
    const itemTypeWeights = [
      { type: 'coin', weight: 50 },
      { type: 'healthPotion', weight: 25 },
      { type: 'attackBoost', weight: 10 },
      { type: 'defenseBoost', weight: 10 },
      { type: 'speedBoost', weight: 4 },
      { type: 'weaponBox', weight: 2 }, // 武器箱稍微提升出现率
      { type: 'statScroll', weight: 6 },
      { type: 'relicShard', weight: 8 }
    ]
    
    // 根据难度调整道具类型
    const difficulty = this.levelConfig.difficulty || 1
    if (difficulty >= 3) {
      // 高难度关卡增加增益道具的概率
      itemTypeWeights.find(w => w.type === 'attackBoost').weight = 15
      itemTypeWeights.find(w => w.type === 'defenseBoost').weight = 15
    }
    
    for (let i = 0; i < selectedCount; i++) {
      const pos = shuffled[i]
      
      // 根据权重随机选择道具类型
      const totalWeight = itemTypeWeights.reduce((sum, w) => sum + w.weight, 0)
      let random = Phaser.Math.Between(0, totalWeight - 1)
      let selectedType = 'coin'
      for (const itemWeight of itemTypeWeights) {
        if (random < itemWeight.weight) {
          selectedType = itemWeight.type
          break
        }
        random -= itemWeight.weight
      }
      
      const item = new Item(this, pos.x, pos.y, selectedType)
      item.baseY = pos.y // 保存初始Y坐标用于浮动动画
      // 使用回调过滤不可见平台，避免空气墙
      this.physics.add.collider(
        item, 
        this.platforms,
        null,
        (item, platform) => {
          // 只允许可见平台产生碰撞
          return platform.visible && platform.alpha >= 0.1
        },
        this
      )
      this.items.push(item)
    }
  }

  createUI() {
    const theme = this.uiTheme || { panel: 0x10182a, accent: 0x6bffb4, text: '#ffffff' }
    
    // 左侧主信息面板 - 根据内容动态调整高度
    const leftPanelWidth = 360
    const leftPanelX = 10
    const leftPanelY = 10
    const padding = 18
    const spacing = 10
    
    // 背景面板将在最后根据实际内容高度绘制
    let panelBottomY = 0 // 用于记录面板底部位置
    
    // 顶部：生命值条区域
    const healthBarY = leftPanelY + padding
    const healthBarWidth = leftPanelWidth - padding * 2 - 50
    const healthBarHeight = 30
    
    const healthBg = this.add.graphics().setScrollFactor(0).setDepth(1001)
    healthBg.fillStyle(0x1a1a2e, 0.9)
    healthBg.fillRoundedRect(leftPanelX + padding + 40, healthBarY, healthBarWidth, healthBarHeight, 6)
    healthBg.lineStyle(1, 0x444444, 0.5)
    healthBg.strokeRoundedRect(leftPanelX + padding + 40, healthBarY, healthBarWidth, healthBarHeight, 6)
    
    const healthFill = this.add.graphics().setScrollFactor(0).setDepth(1002)
    
    const healthIcon = this.add.circle(leftPanelX + padding + 20, healthBarY + healthBarHeight / 2, 15, theme.accent, 0.95)
      .setScrollFactor(0)
      .setDepth(1002)
    healthIcon.setStrokeStyle(2, 0xffffff, 1.0)
    
    const healthText = this.add.text(leftPanelX + leftPanelWidth - padding, healthBarY + 5, '', {
      fontSize: '20px', 
      fill: '#ffffff',
      fontFamily: '"Microsoft YaHei", "SimHei", "SimSun", "Arial Unicode MS", sans-serif',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 3,
      resolution: 3
    }).setScrollFactor(0).setDepth(1002).setOrigin(1, 0)
    
    // 玩家等级和关卡信息
    let currentY = healthBarY + healthBarHeight + spacing
    const playerLevel = this.playerData?.level || 1
    const levelInfoText = this.add.text(leftPanelX + padding, currentY, `等级 ${playerLevel} | 关卡 ${this.levelId} · ${this.levelConfig?.name || ''}`, {
      fontSize: '16px',
      fill: '#ffd700',
      fontFamily: '"Microsoft YaHei", "SimHei", "SimSun", "Arial Unicode MS", sans-serif',
      stroke: '#000000',
      strokeThickness: 2,
      resolution: 3
    }).setScrollFactor(0).setDepth(1002)
    
    // 分隔线1
    currentY += 26
    const divider1 = this.add.line(leftPanelX + padding, currentY, 0, 0, leftPanelWidth - padding * 2, 0, theme.accent, 0.3)
      .setScrollFactor(0).setDepth(1001).setLineWidth(1)
    
    // 武器信息
    currentY += spacing
    const weaponName = WEAPONS[this.playerData.currentWeapon]?.name || '无'
    const weaponText = this.add.text(leftPanelX + padding, currentY, `武器：${weaponName}`, {
      fontSize: '15px',
      fill: '#e0e0e0',
      fontFamily: '"Microsoft YaHei", "SimHei", "SimSun", "Arial Unicode MS", sans-serif',
      stroke: '#000000',
      strokeThickness: 2,
      resolution: 3
    }).setScrollFactor(0).setDepth(1002)
    
    // 玩家属性区域
    currentY += 22
    const statsText = this.add.text(leftPanelX + padding, currentY, '', {
      fontSize: '14px',
      fill: '#ffffff',
      fontFamily: '"Microsoft YaHei", "SimHei", "SimSun", "Arial Unicode MS", sans-serif',
      stroke: '#000000',
      strokeThickness: 2,
      resolution: 3,
      lineSpacing: 5
    }).setScrollFactor(0).setDepth(1002)
    
    // 分隔线2
    currentY += 48
    const divider2 = this.add.line(leftPanelX + padding, currentY, 0, 0, leftPanelWidth - padding * 2, 0, theme.accent, 0.3)
      .setScrollFactor(0).setDepth(1001).setLineWidth(1)
    
    // 资源信息
    currentY += spacing
    const resourceText = this.add.text(leftPanelX + padding, currentY, '', {
      fontSize: '14px',
      fill: '#ffffff',
      fontFamily: '"Microsoft YaHei", "SimHei", "SimSun", "Arial Unicode MS", sans-serif',
      stroke: '#000000',
      strokeThickness: 2,
      resolution: 3,
      lineSpacing: 5
    }).setScrollFactor(0).setDepth(1002)
    
    // 技能提示
    currentY += 48
    const skillText = this.add.text(leftPanelX + padding, currentY, '技能：暂无', {
      fontSize: '13px',
      fill: '#e0e0e0',
      fontFamily: '"Microsoft YaHei", "SimHei", "SimSun", "Arial Unicode MS", sans-serif',
      stroke: '#000000',
      strokeThickness: 2,
      resolution: 3,
      lineSpacing: 4
    }).setScrollFactor(0).setDepth(1002)
    
    // 分隔线3
    currentY += 40
    const divider3 = this.add.line(leftPanelX + padding, currentY, 0, 0, leftPanelWidth - padding * 2, 0, theme.accent, 0.3)
      .setScrollFactor(0).setDepth(1001).setLineWidth(1)
    
    // 目标区域
    currentY += spacing
    const objectiveText = this.add.text(leftPanelX + padding, currentY, '', {
      fontSize: '15px',
      fill: '#ffffa6',
      fontFamily: '"Microsoft YaHei", "SimHei", "SimSun", "Arial Unicode MS", sans-serif',
      wordWrap: { width: leftPanelWidth - padding * 2 },
      stroke: '#000000',
      strokeThickness: 2,
      resolution: 3,
      lineSpacing: 4
    }).setScrollFactor(0).setDepth(1002)
    
    // 进度条
    currentY += 26
    const progressBg = this.add.rectangle(leftPanelX + padding, currentY, leftPanelWidth - padding * 2, 14, 0x1a1a2e, 0.9)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(1002)
    progressBg.setStrokeStyle(1, 0x444444, 0.5)
    
    const progressFill = this.add.rectangle(leftPanelX + padding, currentY, 0, 14, 0x00ff88, 1)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(1003)
    
    const progressText = this.add.text(leftPanelX + leftPanelWidth - padding, currentY - 1, '0/0', {
      fontSize: '15px',
      fill: '#ffffff',
      fontFamily: '"Microsoft YaHei", "SimHei", "SimSun", "Arial Unicode MS", sans-serif',
      stroke: '#000000',
      strokeThickness: 2,
      resolution: 3
    }).setScrollFactor(0).setDepth(1003).setOrigin(1, 0)
    
    // 控制提示 - 放在底部
    currentY += 22
    const controlHint = this.add.text(leftPanelX + padding, currentY, 'W/空格跳跃 · S/↓下落 · F交互 · J攻击 · Q/E技能 · T属性 · ESC暂停', {
      fontSize: '12px',
      fill: '#aaaaaa',
      fontFamily: '"Microsoft YaHei", "SimHei", "SimSun", "Arial Unicode MS", sans-serif',
      stroke: '#000000',
      strokeThickness: 1,
      resolution: 3
    }).setScrollFactor(0).setDepth(1002)
    
    // 计算面板实际高度（控制提示文字高度约14px + 底部padding）
    panelBottomY = currentY + 14 + padding
    
    // 现在绘制背景面板，高度根据实际内容
    const leftPanel = this.add.graphics()
      .setScrollFactor(0)
      .setDepth(1000)
    const leftPanelHeight = panelBottomY - leftPanelY
    leftPanel.fillStyle(theme.panel, 0.85)
    leftPanel.fillRoundedRect(leftPanelX, leftPanelY, leftPanelWidth, leftPanelHeight, 6)
    leftPanel.lineStyle(1.5, theme.accent, 0.7)
    leftPanel.strokeRoundedRect(leftPanelX, leftPanelY, leftPanelWidth, leftPanelHeight, 6)
    
    // Boss血条（屏幕中间正上方）
    const bossHealthBarWidth = 400
    const bossHealthBarHeight = 40
    const bossHealthBarX = this.cameras.main.width / 2 - bossHealthBarWidth / 2
    const bossHealthBarY = 20
    
    const bossHealthBg = this.add.graphics().setScrollFactor(0).setDepth(1004)
    const bossHealthFill = this.add.graphics().setScrollFactor(0).setDepth(1005)
    const bossNameText = this.add.text(this.cameras.main.width / 2, bossHealthBarY - 5, '', {
      fontSize: '18px',
      fill: '#ffd700',
      fontFamily: '"Microsoft YaHei", "SimHei", "SimSun", "Arial Unicode MS", sans-serif',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 3,
      resolution: 3
    }).setScrollFactor(0).setDepth(1006).setOrigin(0.5, 1)
    const bossHealthText = this.add.text(this.cameras.main.width / 2, bossHealthBarY + bossHealthBarHeight / 2, '', {
      fontSize: '16px',
      fill: '#ffffff',
      fontFamily: '"Microsoft YaHei", "SimHei", "SimSun", "Arial Unicode MS", sans-serif',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 2,
      resolution: 3
    }).setScrollFactor(0).setDepth(1006).setOrigin(0.5, 0.5)
    
    // 初始隐藏Boss血条
    bossHealthBg.setVisible(false)
    bossHealthFill.setVisible(false)
    bossNameText.setVisible(false)
    bossHealthText.setVisible(false)
    
    this.ui = {
      panel: leftPanel,
      healthBg,
      healthFill,
      healthText,
      levelInfoText,
      weaponText,
      statsText,
      controlHint,
      resourceText,
      skillText,
      objectiveText,
      healthIcon,
      progressBg,
      progressFill,
      progressText,
      bossHealthBg,
      bossHealthFill,
      bossNameText,
      bossHealthText,
      currentBoss: null // 当前Boss引用
    }
    this.updateUI()
    this.updateWeaponUI()
  }

  updateUI() {
    if (!this.ui || !this.player) return
    
    // 只在生命值变化时更新，避免每帧都更新
    const currentHealth = Math.ceil(this.player.health)
    
    // 更新玩家等级和关卡信息
    if (this.ui.levelInfoText && this.playerData) {
      const playerLevel = this.playerData.level || 1
      this.ui.levelInfoText.setText(`等级 ${playerLevel} | 关卡 ${this.levelId} · ${this.levelConfig?.name || ''}`)
    }
    
    // 更新玩家属性 - 使用更清晰的布局，避免文字重合
    if (this.ui.statsText && this.playerData) {
      const attack = this.playerData.attack || 10
      const defense = this.playerData.defense || 5
      const speed = this.playerData.speed || 200
      const critRate = this.playerData.critRate || 5
      // 第一行：基础属性
      // 第二行：暴击
      this.ui.statsText.setText(`⚔️ 攻击: ${attack}  🛡️ 防御: ${defense}  🏃 速度: ${speed}\n💥 暴击: ${critRate}%`)
    }
    
    // 更新资源信息
    if (this.ui.resourceText && this.playerData) {
      const gold = Math.floor(this.playerData.gold || 0)
      const exp = Math.floor(this.playerData.exp || 0)
      const expToNext = (this.playerData.level || 1) * 200
      this.ui.resourceText.setText(`💰 金币: ${gold}\n⭐ 经验: ${exp}/${expToNext}`)
    }

    if (currentHealth === this.lastHealth && this.uiUpdateTimer < 0.1) {
      // 即使生命值没变，也要更新进度条
      this.updateProgress()
      return
    }
    this.lastHealth = currentHealth
    this.uiUpdateTimer = 0
    
    const healthPercent = Phaser.Math.Clamp(this.player.health / this.player.maxHealth, 0, 1)
    this.ui.healthFill.clear()
    const accent = this.uiTheme?.accent || 0x00ff88
    const accentDark = Phaser.Display.Color.IntegerToColor(accent).darken(20).color
    this.ui.healthFill.fillGradientStyle(accent, accent, accentDark, accentDark, 1)
    const healthBarWidth = 292 // leftPanelWidth - padding * 2 - 50
    const healthBarX = 10 + 18 + 40 // leftPanelX + padding + 40
    const healthBarY = 10 + 18 // leftPanelY + padding
    this.ui.healthFill.fillRoundedRect(healthBarX, healthBarY, healthBarWidth * healthPercent, 30, 6)
    
    this.ui.healthText.setText(`${Math.max(0, currentHealth)}/${this.player.maxHealth}`)
    
    if (healthPercent <= 0.3) {
      this.ui.healthText.setColor('#ff7b7b')
    } else {
      this.ui.healthText.setColor(this.uiTheme?.text || '#ffffff')
    }
    
    // 更新进度条
    this.updateProgress()
  }
  
  updateProgress() {
    if (!this.ui || !this.ui.progressFill || !this.ui.progressText) return
    
    // 计算敌人击败进度（用存活数反推，避免莫名其妙自增）
    const totalEnemies = this.enemySpawnData?.length || this.enemies.length
    const activeEnemies = this.enemies.filter(e => e && e.active && !e.isDead).length
    const defeatedEnemies = Math.max(0, totalEnemies - activeEnemies)
    const progressPercent = totalEnemies > 0 ? Math.min(1, defeatedEnemies / totalEnemies) : 1
    
    // 更新进度条 (面板宽度360 - 左右边距36 = 324)
    const progressBarWidth = 324
    this.ui.progressFill.width = progressBarWidth * progressPercent
    
    // 更新进度文本
    this.ui.progressText.setText(`${defeatedEnemies}/${totalEnemies}`)

    if (!this.allEnemiesDefeated) {
      this.updateObjectiveProgressText(defeatedEnemies, totalEnemies)
    }
    
    // 根据进度改变颜色
    if (progressPercent >= 1) {
      this.ui.progressFill.setFillStyle(0x00ff00) // 绿色 - 完成
    } else if (progressPercent >= 0.5) {
      this.ui.progressFill.setFillStyle(0x00ff88) // 青绿色 - 过半
    } else {
      this.ui.progressFill.setFillStyle(0xffaa00) // 橙色 - 未过半
    }
  }

  // 显示Boss血条
  showBossHealthBar(boss) {
    if (!this.ui || !boss || !boss.isBoss) return
    this.ui.currentBoss = boss
    this.ui.bossHealthBg.setVisible(true)
    this.ui.bossHealthFill.setVisible(true)
    this.ui.bossNameText.setVisible(true)
    this.ui.bossHealthText.setVisible(true)
    if (boss.bossName) {
      this.ui.bossNameText.setText(boss.bossName)
    }
    this.updateBossHealthBar(boss)
  }
  
  // 隐藏Boss血条
  hideBossHealthBar() {
    if (!this.ui) return
    this.ui.bossHealthBg.setVisible(false)
    this.ui.bossHealthFill.setVisible(false)
    this.ui.bossNameText.setVisible(false)
    this.ui.bossHealthText.setVisible(false)
  }
  
  // 更新Boss血条
  updateBossHealthBar(boss) {
    if (!this.ui || !boss || !boss.isBoss || !boss.active || boss.isDead) {
      this.hideBossHealthBar()
      return
    }
    
    const bossHealthBarWidth = 400
    const bossHealthBarHeight = 40
    const bossHealthBarX = this.cameras.main.width / 2 - bossHealthBarWidth / 2
    const bossHealthBarY = 20
    
    const healthPercent = Phaser.Math.Clamp(boss.health / boss.maxHealth, 0, 1)
    
    // 绘制背景
    this.ui.bossHealthBg.clear()
    this.ui.bossHealthBg.fillStyle(0x1a1a2e, 0.95)
    this.ui.bossHealthBg.fillRoundedRect(bossHealthBarX, bossHealthBarY, bossHealthBarWidth, bossHealthBarHeight, 8)
    this.ui.bossHealthBg.lineStyle(3, 0xffffff, 0.8)
    this.ui.bossHealthBg.strokeRoundedRect(bossHealthBarX, bossHealthBarY, bossHealthBarWidth, bossHealthBarHeight, 8)
    
    // 绘制血条
    this.ui.bossHealthFill.clear()
    let healthColor = 0xff0000 // 红色
    if (healthPercent > 0.5) {
      healthColor = 0x00ff00 // 绿色
    } else if (healthPercent > 0.25) {
      healthColor = 0xffaa00 // 橙色
    }
    this.ui.bossHealthFill.fillStyle(healthColor, 1.0)
    this.ui.bossHealthFill.fillRoundedRect(
      bossHealthBarX + 4, 
      bossHealthBarY + 4, 
      (bossHealthBarWidth - 8) * healthPercent, 
      bossHealthBarHeight - 8, 
      6
    )
    
    // 更新血条文本
    const currentHealth = Math.ceil(boss.health)
    const maxHealth = Math.ceil(boss.maxHealth)
    this.ui.bossHealthText.setText(`${currentHealth} / ${maxHealth}`)
  }
  
  // 应用Boss独特奖励
  applyBossUniqueReward(reward, boss) {
    if (!reward || !this.playerData) return
    
    // 保存到playerData的bossRewards数组
    if (!this.playerData.bossRewards) {
      this.playerData.bossRewards = []
    }
    
    // 检查是否已经获得过这个奖励
    const alreadyHasReward = this.playerData.bossRewards.some(r => r.type === reward.type)
    if (alreadyHasReward) {
      this.showFloatingText(boss.x, boss.y - 50, '已获得过此奖励', 0xffff00)
      return
    }
    
    // 添加奖励
    this.playerData.bossRewards.push({
      type: reward.type,
      name: reward.name,
      description: reward.description,
      effect: reward.effect
    })
    
    // 应用效果
    if (reward.effect) {
      if (reward.effect.healthRegenPercent) {
        // 生命恢复速度加成（在玩家更新中应用）
        if (!this.playerData.bossRewardEffects) {
          this.playerData.bossRewardEffects = {}
        }
        this.playerData.bossRewardEffects.healthRegenPercent = 
          (this.playerData.bossRewardEffects.healthRegenPercent || 0) + reward.effect.healthRegenPercent
      }
      if (reward.effect.defensePercent) {
        if (!this.playerData.bossRewardEffects) {
          this.playerData.bossRewardEffects = {}
        }
        this.playerData.bossRewardEffects.defensePercent = 
          (this.playerData.bossRewardEffects.defensePercent || 0) + reward.effect.defensePercent
        const defenseBonus = Math.floor((this.playerData.defense || 5) * reward.effect.defensePercent)
        this.playerData.defense = (this.playerData.defense || 5) + defenseBonus
      }
      if (reward.effect.damageReduction) {
        if (!this.playerData.bossRewardEffects) {
          this.playerData.bossRewardEffects = {}
        }
        this.playerData.bossRewardEffects.damageReduction = 
          (this.playerData.bossRewardEffects.damageReduction || 0) + reward.effect.damageReduction
      }
      if (reward.effect.attackPercent) {
        if (!this.playerData.bossRewardEffects) {
          this.playerData.bossRewardEffects = {}
        }
        this.playerData.bossRewardEffects.attackPercent = 
          (this.playerData.bossRewardEffects.attackPercent || 0) + reward.effect.attackPercent
        const attackBonus = Math.floor((this.playerData.attack || 10) * reward.effect.attackPercent)
        this.playerData.attack = (this.playerData.attack || 10) + attackBonus
      }
      if (reward.effect.attackSpeedPercent) {
        if (!this.playerData.bossRewardEffects) {
          this.playerData.bossRewardEffects = {}
        }
        this.playerData.bossRewardEffects.attackSpeedPercent = 
          (this.playerData.bossRewardEffects.attackSpeedPercent || 0) + reward.effect.attackSpeedPercent
      }
      if (reward.effect.critRate) {
        this.playerData.critRate = (this.playerData.critRate || 5) + reward.effect.critRate
      }
      if (reward.effect.slowResist) {
        if (!this.playerData.bossRewardEffects) {
          this.playerData.bossRewardEffects = {}
        }
        this.playerData.bossRewardEffects.slowResist = 
          (this.playerData.bossRewardEffects.slowResist || 0) + reward.effect.slowResist
      }
      if (reward.effect.freezeResist) {
        if (!this.playerData.bossRewardEffects) {
          this.playerData.bossRewardEffects = {}
        }
        this.playerData.bossRewardEffects.freezeResist = 
          (this.playerData.bossRewardEffects.freezeResist || 0) + reward.effect.freezeResist
      }
    }
    
    // 保存到本地存储
    if (window.authService && window.authService.saveGameData) {
      window.authService.saveGameData(this.playerData)
    } else {
      localStorage.setItem('playerData', JSON.stringify(this.playerData))
    }
    
    // 显示奖励提示
    const rewardText = `获得独特奖励：${reward.name}\n${reward.description}`
    this.showFloatingText(boss.x, boss.y - 50, rewardText, 0xffd700, 3000)
    
    // 播放奖励音效（如果有）
    console.log(`Boss奖励已应用: ${reward.name}`)
  }

  setObjective(text, color = '#ffffff') {
    if (!this.ui?.objectiveText) return
    this.ui.objectiveText.setText(text)
    this.ui.objectiveText.setColor(color)
  }

  updateObjectiveProgressText(defeated, total) {
    if (!this.ui?.objectiveText) return
    if (this.allEnemiesDefeated) return
    const safeTotal = Math.max(1, total)
    const progressPercent = Math.min(100, Math.floor((defeated / safeTotal) * 100))
    this.ui.objectiveText.setText(
      `目标：击败所有敌人 (${progressPercent}%)`
    )
    // 根据进度改变颜色
    if (progressPercent >= 100) {
      this.ui.objectiveText.setColor('#9dffb6')
    } else if (progressPercent >= 50) {
      this.ui.objectiveText.setColor('#ffffa6')
    } else {
      this.ui.objectiveText.setColor('#ffaa88')
    }
  }


  loadSettings() {
    const savedSettings = localStorage.getItem('gameSettings')
    if (savedSettings) {
      this.settings = { ...this.settings, ...JSON.parse(savedSettings) }
    }
  }
  
  saveSettings() {
    localStorage.setItem('gameSettings', JSON.stringify(this.settings))
  }
  
  togglePause() {
    if (this.gameOver) return
    
    this.isPaused = !this.isPaused
    if (this.isPaused) {
      // 暂停物理系统，但保持场景和输入系统运行，以便菜单按钮可以点击
      this.physics.pause()
      this.showPauseMenu()
    } else {
      this.physics.resume()
      this.hidePauseMenu()
    }
  }
  
  showPauseMenu() {
    if (this.pauseMenu) return
    
    const width = 400
    const height = 500
    const x = this.cameras.main.width / 2
    const y = this.cameras.main.height / 2
    
    // 背景
    const bg = this.add.rectangle(x, y, width, height, 0x000000, 0.8)
    bg.setScrollFactor(0)
    bg.setDepth(100)
    
    // 标题
    const title = this.add.text(x, y - 200, '游戏暂停', {
      fontSize: '48px',
      fill: '#ffd700',
      fontFamily: 'Arial',
      stroke: '#000000',
      strokeThickness: 4,
      fontWeight: 'bold'
    })
    title.setOrigin(0.5)
    title.setScrollFactor(0)
    title.setDepth(101)
    
    // 按钮
    const buttonY = y - 100
    const buttonSpacing = 60
    
    const resumeBtn = this.add.rectangle(x, buttonY, 300, 50, 0x0f3460)
    resumeBtn.setScrollFactor(0)
    resumeBtn.setDepth(101)
    resumeBtn.setInteractive({ useHandCursor: true })
    const resumeText = this.add.text(x, buttonY, '继续游戏', {
      fontSize: '24px',
      fill: '#ffffff',
      fontFamily: 'Arial',
      stroke: '#000000',
      strokeThickness: 2,
      fontWeight: 'bold'
    })
    resumeText.setOrigin(0.5)
    resumeText.setScrollFactor(0)
    resumeText.setDepth(102)
    
    resumeBtn.on('pointerdown', () => {
      if (this.isPaused) {
        this.togglePause()
      }
    })
    resumeBtn.on('pointerover', () => {
      resumeBtn.setFillStyle(0x16213e)
    })
    resumeBtn.on('pointerout', () => {
      resumeBtn.setFillStyle(0x0f3460)
    })
    
    const settingsBtn = this.add.rectangle(x, buttonY + buttonSpacing, 300, 50, 0x0f3460)
    settingsBtn.setScrollFactor(0)
    settingsBtn.setDepth(101)
    settingsBtn.setInteractive({ useHandCursor: true })
    const settingsText = this.add.text(x, buttonY + buttonSpacing, '设置', {
      fontSize: '24px',
      fill: '#ffffff',
      fontFamily: 'Arial',
      stroke: '#000000',
      strokeThickness: 2,
      fontWeight: 'bold'
    })
    settingsText.setOrigin(0.5)
    settingsText.setScrollFactor(0)
    settingsText.setDepth(102)
    
    settingsBtn.on('pointerdown', () => {
      if (this.isPaused) {
        this.hidePauseMenu()
        this.showSettingsMenu()
      }
    })
    settingsBtn.on('pointerover', () => {
      settingsBtn.setFillStyle(0x16213e)
    })
    settingsBtn.on('pointerout', () => {
      settingsBtn.setFillStyle(0x0f3460)
    })
    
    const quitBtn = this.add.rectangle(x, buttonY + buttonSpacing * 2, 300, 50, 0x8b0000)
    quitBtn.setScrollFactor(0)
    quitBtn.setDepth(101)
    quitBtn.setInteractive({ useHandCursor: true })
    const quitText = this.add.text(x, buttonY + buttonSpacing * 2, '退出游戏', {
      fontSize: '24px',
      fill: '#ffffff',
      fontFamily: 'Arial',
      stroke: '#000000',
      strokeThickness: 2,
      fontWeight: 'bold'
    })
    quitText.setOrigin(0.5)
    quitText.setScrollFactor(0)
    quitText.setDepth(102)
    
    quitBtn.on('pointerdown', () => {
      if (this.isPaused) {
        window.location.href = '/'
      }
    })
    quitBtn.on('pointerover', () => {
      quitBtn.setFillStyle(0xa52a2a)
    })
    quitBtn.on('pointerout', () => {
      quitBtn.setFillStyle(0x8b0000)
    })
    
    this.pauseMenu = { bg, title, resumeBtn, resumeText, settingsBtn, settingsText, quitBtn, quitText }
  }
  
  hidePauseMenu() {
    if (this.pauseMenu) {
      Object.values(this.pauseMenu).forEach(item => item.destroy())
      this.pauseMenu = null
    }
  }
  
  showSettingsMenu() {
    if (this.settingsMenu) return
    
    const width = 500
    const height = 400
    const x = this.cameras.main.width / 2
    const y = this.cameras.main.height / 2
    
    // 背景
    const bg = this.add.rectangle(x, y, width, height, 0x000000, 0.9)
    bg.setScrollFactor(0)
    bg.setDepth(100)
    
    // 标题
    const title = this.add.text(x, y - 150, '设置', {
      fontSize: '48px',
      fill: '#ffd700',
      fontFamily: 'Arial',
      stroke: '#000000',
      strokeThickness: 4,
      fontWeight: 'bold'
    })
    title.setOrigin(0.5)
    title.setScrollFactor(0)
    title.setDepth(101)
    
    // 音量控制
    const volumeLabel = this.add.text(x - 150, y - 50, '音量:', {
      fontSize: '24px',
      fill: '#ffffff',
      fontFamily: 'Arial',
      stroke: '#000000',
      strokeThickness: 2,
      fontWeight: 'bold'
    })
    volumeLabel.setOrigin(0, 0.5)
    volumeLabel.setScrollFactor(0)
    volumeLabel.setDepth(101)
    
    const volumeValue = this.add.text(x + 150, y - 50, `${Math.round(this.settings.volume * 100)}%`, {
      fontSize: '24px',
      fill: '#ffd700',
      fontFamily: 'Arial',
      stroke: '#000000',
      strokeThickness: 2,
      fontWeight: 'bold'
    })
    volumeValue.setOrigin(0, 0.5)
    volumeValue.setScrollFactor(0)
    volumeValue.setDepth(101)
    
    // 音量滑块背景
    const volumeBarBg = this.add.rectangle(x, y - 50, 200, 10, 0x333333)
    volumeBarBg.setScrollFactor(0)
    volumeBarBg.setDepth(101)
    volumeBarBg.setInteractive({ useHandCursor: true })
    
    const volumeBar = this.add.rectangle(x - 100 + this.settings.volume * 100, y - 50, this.settings.volume * 200, 10, 0x00ff00)
    volumeBar.setOrigin(0, 0.5)
    volumeBar.setScrollFactor(0)
    volumeBar.setDepth(102)
    
    const volumeHandle = this.add.circle(x - 100 + this.settings.volume * 200, y - 50, 15, 0xffd700)
    volumeHandle.setScrollFactor(0)
    volumeHandle.setDepth(103)
    volumeHandle.setInteractive({ useHandCursor: true })
    
    let isDragging = false
    volumeHandle.on('pointerdown', () => { isDragging = true })
    this.input.on('pointerup', () => { isDragging = false })
    this.input.on('pointermove', (pointer) => {
      if (isDragging && this.isPaused) {
        const localX = pointer.x - (x - 100)
        const newVolume = Phaser.Math.Clamp(localX / 200, 0, 1)
        this.settings.volume = newVolume
        volumeBar.setScale(newVolume, 1)
        volumeBar.x = x - 100 + newVolume * 100
        volumeHandle.x = x - 100 + newVolume * 200
        volumeValue.setText(`${Math.round(newVolume * 100)}%`)
        this.saveSettings()
        this.updateSoundscapeVolume()
      }
    })
    
    // 全屏按钮
    const fullscreenBtn = this.add.rectangle(x, y + 30, 300, 50, 0x0f3460)
    fullscreenBtn.setScrollFactor(0)
    fullscreenBtn.setDepth(101)
    fullscreenBtn.setInteractive({ useHandCursor: true })
    const fullscreenText = this.add.text(x, y + 30, this.settings.fullscreen ? '退出全屏' : '进入全屏', {
      fontSize: '24px',
      fill: '#ffffff',
      fontFamily: 'Arial',
      stroke: '#000000',
      strokeThickness: 2,
      fontWeight: 'bold'
    })
    fullscreenText.setOrigin(0.5)
    fullscreenText.setScrollFactor(0)
    fullscreenText.setDepth(102)
    
    fullscreenBtn.on('pointerdown', () => {
      if (this.isPaused) {
        try {
          if (this.scale.isFullscreen) {
            this.scale.exitFullscreen()
            this.settings.fullscreen = false
            fullscreenText.setText('进入全屏')
          } else {
            // 尝试使用游戏容器的父元素进行全屏
            const container = document.getElementById('game-container')
            if (container && container.requestFullscreen) {
              container.requestFullscreen().then(() => {
                this.settings.fullscreen = true
                fullscreenText.setText('退出全屏')
                this.saveSettings()
              }).catch(() => {
                // 如果失败，尝试使用 Phaser 的 scale 管理器
                this.scale.startFullscreen()
                this.settings.fullscreen = true
                fullscreenText.setText('退出全屏')
                this.saveSettings()
              })
            } else {
              this.scale.startFullscreen()
              this.settings.fullscreen = true
              fullscreenText.setText('退出全屏')
            }
            this.saveSettings()
          }
        } catch (error) {
          console.error('全屏操作失败:', error)
        }
      }
    })
    fullscreenBtn.on('pointerover', () => {
      fullscreenBtn.setFillStyle(0x16213e)
    })
    fullscreenBtn.on('pointerout', () => {
      fullscreenBtn.setFillStyle(0x0f3460)
    })
    
    // 返回按钮
    const backBtn = this.add.rectangle(x, y + 100, 300, 50, 0x0f3460)
    backBtn.setScrollFactor(0)
    backBtn.setDepth(101)
    backBtn.setInteractive({ useHandCursor: true })
    const backText = this.add.text(x, y + 100, '返回', {
      fontSize: '24px',
      fill: '#ffffff',
      fontFamily: 'Arial',
      stroke: '#000000',
      strokeThickness: 2,
      fontWeight: 'bold'
    })
    backText.setOrigin(0.5)
    backText.setScrollFactor(0)
    backText.setDepth(102)
    
    backBtn.on('pointerdown', () => {
      if (this.isPaused) {
        this.hideSettingsMenu()
        this.showPauseMenu()
      }
    })
    backBtn.on('pointerover', () => {
      backBtn.setFillStyle(0x16213e)
    })
    backBtn.on('pointerout', () => {
      backBtn.setFillStyle(0x0f3460)
    })
    
    this.settingsMenu = {
      bg, title, volumeLabel, volumeValue, volumeBarBg, volumeBar, volumeHandle,
      fullscreenBtn, fullscreenText, backBtn, backText
    }
    
    // 确保按钮在暂停状态下可以点击
    this.input.enabled = true
  }
  
  hideSettingsMenu() {
    if (this.settingsMenu) {
      Object.values(this.settingsMenu).forEach(item => item.destroy())
      this.settingsMenu = null
    }
  }

  update() {
    // 如果游戏已结束，立即返回，不执行任何更新
    if (this.gameOver) {
      return
    }
    
    // 如果玩家已死亡且正在处理，也返回
    if (this.player && this.player._isDying) {
      return
    }
    
    // 定期自动清理空气墙（每5秒检查一次）
    if (!this.lastAirWallCleanup) {
      this.lastAirWallCleanup = 0
    }
    this.lastAirWallCleanup++
    if (this.lastAirWallCleanup >= 300) { // 大约5秒（60fps * 5）
      this.lastAirWallCleanup = 0
      this.cleanupAllAirWalls()
    }
    
    // 处理T键打开属性页面
    if (this.attributesKey && Phaser.Input.Keyboard.JustDown(this.attributesKey)) {
      this.scene.pause()
      const openAttributesEvent = new CustomEvent('openAttributes')
      window.dispatchEvent(openAttributesEvent)
      return
    }

    // 调试：切换坐标显示（仅测试用）
    if (this.debugCoordKey && Phaser.Input.Keyboard.JustDown(this.debugCoordKey)) {
      this.toggleDebugCoords()
    }
    
    // 检查暂停键
    if (this.pauseKey && Phaser.Input.Keyboard.JustDown(this.pauseKey)) {
      this.togglePause()
    }
    // 切换飞行模式
    if (this.flightToggleKey && Phaser.Input.Keyboard.JustDown(this.flightToggleKey)) {
      this.setFlightMode(!this.flightMode)
    }
    
    if (this.isPaused) return


    if (this.overlayLock) {
      this.updateUI()
      return
    }

    if (this.tutorialHints.length > 0 && this.player.x > 650) {
      this.fadeOutTutorialHints()
    }
    
    // 存档点交互逻辑
    this.handleCheckpointInteraction()

    // 玩家移动 - 支持方向键和WASD（移除空气墙限制，允许自由移动）
    // 检查玩家是否有效且未死亡
    if (!this.player || !this.player.active || this.player._isDying || !this.player.body) {
      return
    }

    // 冻结状态：只更新计时，禁止输入
    const deltaTime = this.game.loop.delta || 16
    if (this.player.updateFreeze) {
      this.player.updateFreeze(deltaTime)
    }
    if (this.player.isFrozen) {
      this.player.body.setVelocityX(0)
      this.player.stop()
      return
    }
    
    const leftPressed = this.cursors.left.isDown || this.wasd.left.isDown
    const rightPressed = this.cursors.right.isDown || this.wasd.right.isDown
    
    if (leftPressed) {
      this.player.moveLeft()
    } else if (rightPressed) {
      // 允许自由移动，不再限制
      this.player.moveRight()
    } else {
      this.player.stop()
    }

    // 飞行/跳跃逻辑
    const jumpPressed = (this.spaceKey && Phaser.Input.Keyboard.JustDown(this.spaceKey)) || 
                       (this.wasd?.up && Phaser.Input.Keyboard.JustDown(this.wasd.up))
    const ascendHeld = this.wasd?.up?.isDown || false
    const descendHeld = this.wasd?.down?.isDown || false

    if (this.flightMode) {
      // 禁用重力，使用上下控制
      const body = this.player.body
      body.setAllowGravity(false)
      const flySpeed = 240
      if (ascendHeld) {
        body.setVelocityY(-flySpeed)
      } else if (descendHeld) {
        body.setVelocityY(flySpeed)
      } else {
        body.setVelocityY(0)
      }
      // 仍然允许左右移动（上方已处理）
    } else {
      // 常规跳跃
      if (jumpPressed) {
        const body = this.player.body
        const canJump = (body.touching?.down || body.blocked?.down) && !this.playerDroppingState
        if (canJump) {
          this.player.jump()
        }
      }
    }

    // 下落穿过平台（不包含最底层地板）
    const uiDropTap = this.consumeDropTap()
    const dropPressed = (this.cursors?.down && Phaser.Input.Keyboard.JustDown(this.cursors.down)) ||
                       (this.dropKey && Phaser.Input.Keyboard.JustDown(this.dropKey)) ||
                       (this.cursors?.down && this.cursors.down.isDown) ||
                       (this.dropKey && this.dropKey.isDown) ||
                       uiDropTap
    if (dropPressed) {
      this.tryDropThroughPlatform()
    }

    // 攻击 - 支持X和J键
    const attackPressed = this.attackKey && Phaser.Input.Keyboard.JustDown(this.attackKey)
    if (attackPressed) {
      this.player.performAttack()
      if (this.weapon) {
        this.weapon.attack(this.enemies)
      }
    }

    // 显示坐标 - 按C键在控制台显示当前坐标
    if (this.coordKey && Phaser.Input.Keyboard.JustDown(this.coordKey)) {
      if (this.player && this.player.body) {
        const x = Math.round(this.player.x)
        const y = Math.round(this.player.y)
        const bodyX = Math.round(this.player.body.x)
        const bodyY = Math.round(this.player.body.y)
        const velocityX = Math.round(this.player.body.velocity.x)
        const velocityY = Math.round(this.player.body.velocity.y)
        console.log(`=== 玩家坐标信息 ===`)
        console.log(`位置 (player.x/y): (${x}, ${y})`)
        console.log(`物理体位置 (body.x/y): (${bodyX}, ${bodyY})`)
        console.log(`速度 (vx, vy): (${velocityX}, ${velocityY})`)
        console.log(`关卡: ${this.levelId} - ${this.levelConfig?.name || ''}`)
        console.log(`世界大小: ${this.worldWidth} x ${this.worldHeight}`)
        console.log(`相机位置: (${Math.round(this.cameras.main.x)}, ${Math.round(this.cameras.main.y)})`)
        
        // 检查玩家位置附近的平台
        const platformAtPlayer = this.getPlatformAt(x, y, 50, 50)
        if (platformAtPlayer) {
          const bounds = this.getPlatformBounds(platformAtPlayer)
          console.log(`附近平台: x=${platformAtPlayer.x}, y=${platformAtPlayer.y}, visible=${platformAtPlayer.visible}, alpha=${platformAtPlayer.alpha}`)
          console.log(`平台范围: [${bounds?.left}, ${bounds?.right}], [${bounds?.top}, ${bounds?.bottom}]`)
        } else {
          console.log(`附近无可见平台`)
        }
      }
    }

    // 更新调试坐标文本
    if (this.debugCoordsEnabled && this.debugCoordsText && this.player) {
      this.debugCoordsText.setText(`x:${Math.round(this.player.x)} y:${Math.round(this.player.y)}`)
      this.debugCoordsText.setPosition(this.player.x + 20, this.player.y - 40)
    }

    // 检查空气墙 - 按V键检查当前位置附近的空气墙并自动清理
    if (this.checkAirWallKey && Phaser.Input.Keyboard.JustDown(this.checkAirWallKey)) {
      if (this.player && this.player.body) {
        const x = Math.round(this.player.x)
        const y = Math.round(this.player.y)
        // 使用强制清理，检查所有类型的碰撞体
        this.forceRemoveCollidersAt(x, y, 60)
      }
    }

    // 获取delta时间
    const delta = this.sys.game.loop.delta
    this.updateMovingPlatforms(delta)
    
    // 更新武器
    this.weapon.update(delta)
    
    // 更新玩家（处理伤害冷却等）
    if (this.player && this.player.update) {
      this.player.update(delta)
    }
    
    // 更新无敌计时器
    if (this.invincibilityTimer > 0) {
      this.invincibilityTimer -= delta
      if (this.invincibilityTimer <= 0) {
        this.invincibilityTimer = 0
        if (this.player) {
          this.player.clearTint()
        }
      }
    }
    
    // 更新护盾跟随玩家
    if (this.shieldSprite && this.player) {
      this.shieldSprite.x = this.player.x
      this.shieldSprite.y = this.player.y
    }
    
    // 强制确保玩家重力启用（修复不掉落问题）
    // 添加检查，避免在死亡或游戏结束时执行，防止卡死
    if (this.player?.body && !this.gameOver && !this.player._isDying) {
      // 强制启用重力，无论什么情况
      this.player.body.setAllowGravity(true)
      
      // 检查玩家是否真的在平台上
      const body = this.player.body
      const isOnPlatform = body.touching?.down || body.blocked?.down
      
      // 如果玩家不在平台上且不在穿透状态，强制掉落
      if (!this.playerDroppingState && !isOnPlatform) {
        // 玩家在空中，确保重力生效
        // 如果玩家速度是0或很小，强制应用重力加速度
        if (Math.abs(body.velocity.y) < 10) {
          // 强制应用重力，确保玩家掉落
          const gravity = this.physics.world.gravity.y || 800
          body.setVelocityY(Math.max(body.velocity.y, gravity * 0.01)) // 至少给一个小的速度
        }
      }
      
      // 额外检查：如果玩家被卡住了（速度接近0但不在平台上），强制掉落
      if (!isOnPlatform && !this.playerDroppingState) {
        const halfHeight = (body.height || 48) / 2
        const footY = this.player.y + halfHeight + 10
        // 减小tolerance，避免误判为在平台上
        const platformBelow = this.getPlatformAt(this.player.x, footY, 10, 5)
        if (!platformBelow && Math.abs(body.velocity.y) < 5) {
          // 玩家下方没有平台，但速度很小，强制掉落
          body.setVelocityY(50) // 给一个明显的下落速度
        }
      }
      
      // 更严格的平台检查：如果玩家不在平台上，但touching.down为true，可能是碰撞体问题
      // 优化边缘检测，避免在平台边缘时频繁调整导致卡死
      if (body.touching?.down && !this.playerDroppingState) {
        const halfHeight = (body.height || 48) / 2
        const footY = this.player.y + halfHeight
        // 增加检测范围，避免在边缘处误判
        const platformBelow = this.getPlatformAt(this.player.x, footY, 15, 8)
        if (!platformBelow) {
          // 玩家认为在平台上，但实际没有平台
          // 只在速度很小时才强制掉落，避免频繁调整
          if (Math.abs(body.velocity.y) < 10) {
            body.setVelocityY(50)
          }
        }
      }
    }
    
    this.updateDropThroughState(delta)

    const deathY = this.deathY || (this.worldHeight + 100)

    // 更新敌人 - 优化：先更新，再过滤无效的敌人
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const enemy = this.enemies[i]
      
      // 检查敌人是否有效
      if (!enemy || !enemy.scene) {
        // 敌人已被销毁，从数组中移除
        this.enemies.splice(i, 1)
        continue
      }
      
      // 检查敌人是否已死亡
      if (enemy.isDead) {
        // 确保敌人被正确销毁
        if (enemy.active) {
          enemy.setActive(false)
        }
        if (enemy.visible) {
          enemy.setVisible(false)
        }
        // 从数组中移除
        this.enemies.splice(i, 1)
        continue
      }
      
      // 检查敌人是否掉出世界
      // 如果敌人掉出边界，尝试重新定位到平台上，而不是直接死亡（防止游戏开始时敌人自动死亡）
      if (enemy.y > deathY) {
        // 尝试找到最近的平台并重新定位
        const nearestPlatform = this.findNearestPlatformForEnemy(enemy.x, enemy.y)
        if (nearestPlatform) {
          const surfaceY = this.getPlatformSurfaceY(nearestPlatform)
          if (surfaceY !== null) {
            enemy.setY(surfaceY - (enemy.body?.height || enemy.height || 32) / 2)
            if (enemy.body) {
              enemy.body.setVelocityY(0)
              enemy.body.setVelocityX(0)
              enemy.body.updateFromGameObject()
            }
            continue // 重新定位成功，不死亡
          }
        }
        // 如果找不到平台，才让敌人死亡
        enemy.die()
        this.enemies.splice(i, 1)
        continue
      }
      
      // 检查敌人是否还有生命值
      if (enemy.health <= 0) {
        enemy.die()
        this.enemies.splice(i, 1)
        continue
      }
      
      // 更新敌人
      if (enemy && enemy.active && !enemy.isDead) {
        // 对于非飞行敌人，检查是否在最底层平台上，如果是则禁用下落
        if (!enemy.isFlying) {
          const enemyFootY = enemy.y + (enemy.body?.height || 32) / 2
          const groundPlatforms = this.getGroundPlatforms()
          let isOnGroundPlatform = false
          
          if (groundPlatforms.length > 0) {
            groundPlatforms.forEach(platform => {
              const bounds = this.getPlatformBounds(platform)
              if (bounds) {
                const onPlatformX = enemy.x >= bounds.left - 10 && enemy.x <= bounds.right + 10
                const onPlatformY = enemyFootY >= bounds.top - 5 && enemyFootY <= bounds.top + 20
                if (onPlatformX && onPlatformY) {
                  isOnGroundPlatform = true
                  // 如果敌人在最底层平台上且正在下落，禁用下落
                  if (enemy.body.velocity.y > 0) {
                    enemy.body.setVelocityY(0)
                    // 确保敌人站在平台表面
                    const surfaceY = bounds.top
                    enemy.setY(surfaceY - (enemy.body?.height || 32) / 2)
                    enemy.body.updateFromGameObject()
                  }
                }
              }
            })
          }
        }
        enemy.update(this.player, delta)
      
      // 如果是Boss，更新Boss血条
      if (enemy.isBoss && enemy.active && !enemy.isDead) {
        this.updateBossHealthBar(enemy)
      }
        // 更新冰冻状态
        if (enemy.updateFreeze) {
          enemy.updateFreeze(delta)
        }
      } else if (enemy && !enemy.active && !enemy.isDead) {
        // 如果敌人不活跃但未死亡，可能是生成问题，尝试重新激活
        console.warn('发现不活跃的敌人，尝试重新激活:', enemy.type)
        enemy.setActive(true)
        enemy.setVisible(true)
      }
    }
    
    // 不再更新地图上的掉落品（已删除）
    // for (let i = this.items.length - 1; i >= 0; i--) {
    //   const item = this.items[i]
    //   if (!item || !item.active || item.isPickedUp) {
    //     this.items.splice(i, 1)
    //     continue
    //   }
    //   
    //   // 更新道具动画
    //   if (item.update) {
    //     item.update(this.sys.game.loop.time, delta)
    //   }
    //   
    //   // 检测玩家是否在拾取范围内
    //   if (item.checkPickup(this.player)) {
    //     item.pickup(this.player)
    //     this.items.splice(i, 1)
    //   }
    // }
    
    // 不再需要更新最大X坐标限制

    // 生命恢复
    if (this.player.healthRegen > 0 && this.player.health < this.player.maxHealth) {
      this.player.health = Math.min(this.player.maxHealth, this.player.health + this.player.healthRegen * 0.016)
    }

    // 更新UI节流计时器（每帧增加delta时间）
    this.uiUpdateTimer += delta / 1000

    // 检查玩家是否在最底层平台上，如果是则禁用下落
    // 添加检查，避免在死亡或游戏结束时执行，防止卡死
    // 优化边缘检测，避免在平台边缘时卡死
    if (this.player && !this.gameOver && !this.player._isDying && this.player.body) {
      const playerFootY = this.player.y + (this.player.body?.height || 48) / 2
      const groundPlatforms = this.getGroundPlatforms()
      let isOnGroundPlatform = false
      
      if (groundPlatforms.length > 0) {
        for (const platform of groundPlatforms) {
          const bounds = this.getPlatformBounds(platform)
          if (bounds) {
            // 更严格的边界检测：玩家必须在平台范围内（考虑玩家宽度）
            const playerHalfWidth = (this.player.body?.width || 24) / 2
            const onPlatformX = this.player.x >= bounds.left - playerHalfWidth && 
                               this.player.x <= bounds.right + playerHalfWidth
            const onPlatformY = playerFootY >= bounds.top - 5 && playerFootY <= bounds.top + 20
            
            // 只有在玩家完全在平台范围内时才处理
            if (onPlatformX && onPlatformY) {
              isOnGroundPlatform = true
              // 如果玩家在最底层平台上且正在下落，禁用下落
              if (this.player.body.velocity.y > 0) {
                this.player.body.setVelocityY(0)
                // 确保玩家站在平台表面（但不要频繁设置位置，避免卡死）
                const currentY = this.player.y
                const targetY = bounds.top - (this.player.body?.height || 48) / 2
                // 只在位置差异较大时才调整，避免每帧都调整导致卡死
                if (Math.abs(currentY - targetY) > 2) {
                  this.player.setY(targetY)
                  this.player.body.updateFromGameObject()
                }
              }
              break // 找到匹配的平台后退出循环
            }
          }
        }
      }
      
      // 如果玩家不在最底层平台上，且不在穿透状态，允许正常下落
      // 这可以防止在边缘处卡死
      if (!isOnGroundPlatform && !this.playerDroppingState && this.player.body.touching?.down) {
        // 检查玩家是否真的在平台上（使用更精确的检测）
        const footY = this.player.y + (this.player.body?.height || 48) / 2
        const platformBelow = this.getPlatformAt(this.player.x, footY, 15, 10)
        if (!platformBelow) {
          // 玩家不在平台上，允许下落
          // 不强制设置速度，让物理引擎自然处理
        }
      }
    }
    
    // 如果玩家掉出死亡线，直接触发死亡，避免重复调用takeDamage
    // 只有在玩家未死亡且未标记为死亡时才处理
    if (this.player && !this.player._isDying && !this.gameOver && this.player.y > deathY) {
      if (!this.player._fallingDamageApplied) {
        this.player._fallingDamageApplied = true
        // 直接设置生命值为0，避免重复调用takeDamage导致卡死
        this.player.health = 0
        // 立即调用die()，但只调用一次
        if (!this.player._isDying && !this._endGameCalled) {
          this.player.die()
        }
      }
    }

    // 检查所有敌人是否被消灭 - 修复检测逻辑
    // 过滤出真正活跃的敌人（存在、未死亡、活跃状态）
    const activeEnemies = this.enemies.filter(e => {
      if (!e) return false
      if (e.isDead) return false
      if (!e.active) return false
      // 检查敌人是否还在场景中（没有被销毁）
      if (!e.scene) return false
      // 检查敌人是否还有生命值
      if (e.health <= 0) return false
      return true
    })
    // 区域系统：检测每个区域的敌人是否被清空
    if (this.areaSystem) {
      for (let areaId = 1; areaId <= AREA_CONFIG.TOTAL_AREAS; areaId++) {
        const area = this.areaSystem.areas[areaId - 1]
        if (!area || area.cleared || area.rewardGiven) continue
        
        // 检查该区域的敌人是否全部被击败
        const areaEnemies = activeEnemies.filter(e => 
          e.x >= area.startX && e.x < area.endX
        )
        
        // 检查该区域是否曾经生成过敌人（通过检查是否有敌人在该区域范围内被创建过）
        const areaHasEnemies = this.enemies.some(e => 
          e.x >= area.startX && e.x < area.endX
        )
        
        // 只有当区域曾经有敌人，且现在没有活跃敌人时，才算清空
        if (areaHasEnemies && areaEnemies.length === 0) {
          // 区域清空
          area.cleared = true
          
          // 区域5是商店区域，区域6是BOSS区域
          if (areaId === 5) {
            // 显示商店
            this.showShop()
          } else if (areaId === 6) {
            // BOSS区域清空，标记区域6为已清空
            // 注意：传送门激活由后面的通用检测逻辑处理，确保所有敌人（包括其他区域）都被击败
            console.log('BOSS区域已清空')
          } else {
            // 其他区域显示三选一奖励
            this.showRewardChoice(areaId)
          }
        }
      }
    }
    
    // 判断所有敌人是否被击败：
    // 1. 如果没有生成过敌人（enemies.length === 0），认为已完成（可能是测试或特殊关卡）
    // 2. 如果生成过敌人（enemies.length > 0），则检查是否所有敌人都被击败
    const allEnemiesDefeated = this.enemies.length === 0 || (activeEnemies.length === 0 && this.enemies.length > 0)
    
    // 如果所有敌人被击败，无论是否使用区域系统，都应该激活传送门
    if (allEnemiesDefeated && !this.allEnemiesDefeated) {
      // 第一次检测到所有敌人被消灭
      this.allEnemiesDefeated = true
      console.log('所有敌人已被消灭，激活传送门', { 
        activeEnemies: activeEnemies.length, 
        totalEnemies: this.enemies.length,
        hasAreaSystem: !!this.areaSystem 
      })
      
      // 如果使用区域系统，确保区域6也被标记为清空
      if (this.areaSystem && this.areaSystem.areas[5]) {
        this.areaSystem.areas[5].cleared = true
      }
      
      this.activatePortal() // 激活传送门
      this.showRightArrowHint()
      if (!this.areaSystem) {
      this.showRewardPopup()
      }
      this.setObjective('传送门已开启，靠近后按 R / E 进入下一关', '#9dffb6')
      // 播放胜利音效
      this.playVictorySound()
      // 不再自动结束游戏，而是让玩家走到传送门
    }
    
    // 检查玩家是否到达传送门
    if (this.portal && this.player && this.portal.graphics) {
      const distance = Phaser.Math.Distance.Between(this.player.x, this.player.y, this.portal.x, this.portal.y)
      if (distance < 120) { // 增加交互距离
        // 玩家接近传送门，可以交互
        if (!this.portal.canInteract) {
          this.portal.canInteract = true
          // 高亮提示
          if (this.portal.hint) {
            this.tweens.add({targets: this.portal.hint, scale: { from: 1, to: 1.2 }, duration: 300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut'})
          }
        }
        
        // 检查是否按下F键或R键（增加备选按键）
        if (
          (this.interactKey && Phaser.Input.Keyboard.JustDown(this.interactKey)) ||
          (this.altInteractKey && Phaser.Input.Keyboard.JustDown(this.altInteractKey)) ||
          (this.secondaryInteractKey && Phaser.Input.Keyboard.JustDown(this.secondaryInteractKey))
        ) {
          console.log('进入下一关')
          this.enterNextLevel()
        }
      } else {
        if (this.portal.canInteract) {
          this.portal.canInteract = false
          // 恢复提示大小
          if (this.portal.hint) {
            this.tweens.killTweensOf(this.portal.hint)
            this.portal.hint.setScale(1)
          }
        }
      }
    }

    // 动态兜底：如果玩家前方/脚下缺少地面路段，自动补一条
    this.ensureGroundAhead()

    // 只在需要时更新UI（每0.1秒或生命值变化时）
    this.updateUI()
  }
  
  updateMovingPlatforms(delta) {
    if (!this.movingPlatforms) return
    const platforms = this.movingPlatforms.getChildren()
    platforms.forEach(platform => {
      if (!platform?.body) return
      
      if (platform.isVertical) {
        // 垂直移动：上下往返
        if (platform.minY !== undefined && platform.y <= platform.minY && platform.body.velocity.y < 0) {
          platform.body.setVelocityY(Math.abs(platform.body.velocity.y))
        } else if (platform.maxY !== undefined && platform.y >= platform.maxY && platform.body.velocity.y > 0) {
          platform.body.setVelocityY(-Math.abs(platform.body.velocity.y))
        }
      } else {
        // 水平移动：左右往返
      if (platform.minX !== undefined && platform.x <= platform.minX && platform.body.velocity.x < 0) {
        platform.body.setVelocityX(Math.abs(platform.body.velocity.x))
      } else if (platform.maxX !== undefined && platform.x >= platform.maxX && platform.body.velocity.x > 0) {
        platform.body.setVelocityX(-Math.abs(platform.body.velocity.x))
        }
      }
    })
  }

  showVictoryMessage() {
    if (this.victoryMessage) return
    
    const x = this.cameras.main.width / 2
    const y = this.cameras.main.height / 2
    
    // 背景
    const bg = this.add.rectangle(x, y, 500, 200, 0x000000, 0.8)
    bg.setScrollFactor(0)
    bg.setDepth(99)
    
    // 胜利文本
    const victoryText = this.add.text(x, y - 40, '胜利！', {
      fontSize: '64px',
      fill: '#ffd700',
      fontFamily: 'Arial',
      fontWeight: 'bold',
      stroke: '#000000',
      strokeThickness: 6
    })
    victoryText.setOrigin(0.5)
    victoryText.setScrollFactor(0)
    victoryText.setDepth(100)
    
    // 提示文本 - 更清晰的说明
    const hintText = this.add.text(x, y + 10, '所有敌人已被消灭！', {
      fontSize: '32px',
      fill: '#00ff00',
      fontFamily: 'Arial',
      fontWeight: 'bold',
      stroke: '#000000',
      strokeThickness: 4
    })
    hintText.setOrigin(0.5)
    hintText.setScrollFactor(0)
    hintText.setDepth(100)
    
    const nextLevelText = this.add.text(x, y + 50, '向右走到传送门，按 R / E 键进入下一关', {
      fontSize: '28px',
      fill: '#ffff00',
      fontFamily: 'Arial',
      fontWeight: 'bold',
      stroke: '#000000',
      strokeThickness: 4
    })
    nextLevelText.setOrigin(0.5)
    nextLevelText.setScrollFactor(0)
    nextLevelText.setDepth(100)
    
    const instructionText = this.add.text(x, y + 85, '传送门在关卡最右侧，靠近后按 R / E', {
      fontSize: '22px',
      fill: '#00ff00',
      fontFamily: 'Arial',
      fontWeight: 'bold',
      stroke: '#000000',
      strokeThickness: 3
    })
    instructionText.setOrigin(0.5)
    instructionText.setScrollFactor(0)
    instructionText.setDepth(100)
    
    this.victoryMessage = { bg, victoryText, hintText, nextLevelText, instructionText }
    
    // 闪烁效果
    this.tweens.add({
      targets: victoryText,
      alpha: { from: 1, to: 0.5 },
      duration: 500,
      yoyo: true,
      repeat: -1
    })
  }
  
  // 检查前方是否有敌人
  hasEnemiesAhead() {
    if (!this.player || this.enemies.length === 0) return false
    
    // 检查玩家前方（右侧）是否有活跃的敌人
    const playerX = this.player.x
    const activeEnemies = this.enemies.filter(e => e && e.active && e.x > playerX)
    return activeEnemies.length > 0
  }

  // 实时检查玩家附近是否存在地面平台，若缺失则立即补齐，避免断路
  ensureGroundAhead() {
    if (!this.player || !this.platforms) return

    const groundY = this.groundY
    const viewStart = Math.max(0, this.player.x - 240)
    const viewEnd = this.player.x + 480
    const segmentSize = 160
    const children = this.platforms.getChildren ? this.platforms.getChildren() : []

    // 判断可用的地面平台
    const hasGround = (start, end) => {
      return children.some(p => {
        if (!p || !p.active || !p.visible || p.alpha < 0.1) return false
        const withinY = Math.abs(p.y - groundY) <= 6
        const halfW = (p.displayWidth || 100) / 2
        const left = p.x - halfW
        const right = p.x + halfW
        const overlaps = right > start && left < end
        return withinY && overlaps
      })
    }

    for (let segStart = viewStart; segStart < viewEnd; segStart += segmentSize) {
      const segEnd = segStart + segmentSize
      const segKey = Math.floor(segStart / segmentSize)
      if (this.gapPatches.has(segKey)) continue

      if (!hasGround(segStart, segEnd)) {
        // 补齐一段安全地面
        const centerX = segStart + segmentSize / 2
        const scale = 2.8
        this.spawnForcedPlatform(centerX, groundY, scale)
        this.gapPatches.add(segKey)
      }
    }
  }

  // 生成强制主路平台，保证可见、保留，并标记为强制
  spawnForcedPlatform(x, y, scale = 2.8) {
    const p = this.spawnPlatform(x, y, scale, 1, 0)
    if (!p) return null
    p.setVisible(true)
    p.setAlpha(1)
    p._forcedGround = true
    return p
  }

  // 创建三层强制主路（地面/中层/顶层）
  createForcedMainPaths(startX, endX) {
    const groundY = this.groundY
    const midY = groundY - 180
    const topY = groundY - 330
    const safeStart = Math.max(0, startX)
    const safeEnd = Math.max(safeStart, endX)

    // Ground: 保持连续，确保主线路径可达
    const groundStep = 120
    for (let x = safeStart, i = 0; x <= safeEnd; i++) {
      const allowGap = x > safeStart + 360 && x < safeEnd - 320
      const makeGap = allowGap && i % 7 === 5
      if (makeGap) {
        // 形成可跳跃缺口，宽度保持在安全跳跃范围内
        x += groundStep * 2.3
        continue
      }
      this.spawnForcedPlatform(x, groundY, 2.8)
      x += groundStep
    }

    // Mid: 交替留空，强制玩家跳跃
    const midStep = 210
    for (let x = safeStart, i = 0; x <= safeEnd; x += midStep, i++) {
      // 两段平台 + 一段空隙 的节奏
      if (i % 3 !== 2) {
        const jitter = Phaser.Math.Between(-14, 14)
        this.spawnForcedPlatform(x + jitter, midY, 1.9)
      }
    }

    // Top: 更疏，更多空隙，必须跳跃
    const topStep = 240
    for (let x = safeStart, i = 0; x <= safeEnd; x += topStep, i++) {
      // 三段平台 + 一段空隙 的节奏
      if (i % 4 !== 3) {
        const jitter = Phaser.Math.Between(-18, 18)
        this.spawnForcedPlatform(x + jitter, topY, 1.6)
      }
    }
  }

  // 在地面层打出安全可跳的缺口，避免全程实心
  carveGroundGaps() {
    if (!this.platforms) return
    const groundY = this.groundY
    const platforms = this.platforms.getChildren ? this.platforms.getChildren() : []
    const groundPlatforms = platforms
      .filter(p => p && p.visible && p.alpha >= 0.1 && Math.abs(p.y - groundY) < 8 && !p._forcedKeep)
      .sort((a, b) => a.x - b.x)

    if (!groundPlatforms.length) return

    const startX = 400
    const endX = Math.max(startX, (this.portal?.x || this.worldWidth - 200) - 260)
    const gapEvery = 6
    const gapSize = 180 // 控制在安全跳跃距离内

    let counter = 0
    groundPlatforms.forEach(p => {
      if (!p || !p.active) return
      if (p.x < startX || p.x > endX) return
      if (p._forcedGround) return // 主路兜底保持
      const makeGap = counter % gapEvery === gapEvery - 1
      if (makeGap) {
        const halfW = (p.displayWidth || 100) / 2
        const gapStart = p.x - halfW
        const gapEnd = gapStart + gapSize
        // 删除该缺口范围内的地面平台片段
        platforms.forEach(other => {
          if (!other || !other.active) return
          if (Math.abs(other.y - groundY) >= 8) return
          const oHalf = (other.displayWidth || 100) / 2
          const left = other.x - oHalf
          const right = other.x + oHalf
          const overlap = !(right < gapStart || left > gapEnd)
          if (overlap && !other._forcedGround) {
            other.destroy()
          }
        })
      }
      counter++
    })
  }

  // 已移除updateMaxPlayerX - 不再限制玩家移动
  
  // 创建传送门
  createPortal() {
    // 确保传送门在可到达的地面平台上（最后一个区域的地面平台）
    const screenWidth = this.sectionWidth || 1280
    const groundY = this.groundY // 地面Y坐标 (680)
    // 如果没有地面平台，触发关卡修补兜底
    let groundPlatforms = this.getGroundPlatforms()
    if (groundPlatforms.length === 0 && this.levelPatcher) {
      console.warn('[GameScene] 未找到地面平台，触发LevelPatcher兜底生成')
      this.levelPatcher.generateBasicPlatforms(this.levelId)
      groundPlatforms = this.getGroundPlatforms()
    }
    // 找到最后一个地面平台（区域5的地面平台）
    const lastGroundPlatform = groundPlatforms
      .filter(p => p.x >= this.worldWidth - screenWidth)
      .sort((a, b) => b.x - a.x)[0] // 找到最右侧的地面平台
    
    let portalX, portalY
    if (lastGroundPlatform) {
      // 使用最后一个地面平台的位置
      const platformRight = lastGroundPlatform.x + (lastGroundPlatform.width * lastGroundPlatform.scaleX / 2)
      portalX = Math.min(this.worldWidth - 200, platformRight - 150) // 确保在平台上，留出一些空间
      portalY = groundY - 90 // 在地面平台上，稍微高一点以便玩家能看到
    } else {
      // 如果没有找到平台，使用默认位置（最后一个区域的地面）
      const lastPlatformCenter = Math.max(screenWidth * 2.5, this.worldWidth - screenWidth / 2)
      portalX = Math.min(this.worldWidth - 200, lastPlatformCenter)
      portalY = groundY - 90 // 确保在地面上方，可到达
    }
    
    // 创建传送门图形（绿色发光拱门样式，参考截图）
    const portal = this.add.graphics()
    
    const portalWidth = 120
    const portalHeight = 180
    
    // 绘制拱门框架（深色石头/金属材质）
    portal.fillStyle(0x2a2a2a, 1)
    // 左柱
    portal.fillRect(portalX - portalWidth/2 - 15, portalY - portalHeight/2, 15, portalHeight)
    // 右柱
    portal.fillRect(portalX + portalWidth/2, portalY - portalHeight/2, 15, portalHeight)
    // 顶部拱形
    portal.fillStyle(0x1a1a1a, 1)
    portal.fillRect(portalX - portalWidth/2 - 15, portalY - portalHeight/2, portalWidth + 30, 20)
    
    // 绘制拱形顶部装饰
    portal.fillStyle(0x3a3a3a, 1)
    portal.fillRect(portalX - portalWidth/2 - 10, portalY - portalHeight/2 - 5, portalWidth + 20, 10)
    
    // 绘制绿色发光能量（拱门内部）
    // 外层光晕（较淡）
    portal.fillStyle(0x00ff00, 0.3)
    portal.fillRect(portalX - portalWidth/2, portalY - portalHeight/2 + 20, portalWidth, portalHeight - 40)
    
    // 中层光（中等亮度）
    portal.fillStyle(0x00ff00, 0.6)
    portal.fillRect(portalX - portalWidth/2 + 10, portalY - portalHeight/2 + 30, portalWidth - 20, portalHeight - 60)
    
    // 内层光（最亮）
    portal.fillStyle(0x00ff00, 0.9)
    portal.fillRect(portalX - portalWidth/2 + 20, portalY - portalHeight/2 + 40, portalWidth - 40, portalHeight - 80)
    
    // 中心亮点
    portal.fillStyle(0xffffff, 1)
    portal.fillCircle(portalX, portalY, 15)
    
    // 添加垂直能量条（参考截图中的效果）
    for (let i = 0; i < 5; i++) {
      const barX = portalX - portalWidth/2 + 20 + (i * (portalWidth - 40) / 4)
      portal.fillStyle(0x00ff00, 0.5)
      portal.fillRect(barX - 2, portalY - portalHeight/2 + 40, 4, portalHeight - 80)
    }
    
    portal.setDepth(10)
    
    // 初始状态：敌人未消灭前，传送门不可见
    portal.setAlpha(0)
    
    // 添加闪烁动画
    this.tweens.add({
      targets: portal,
      alpha: { from: 0.8, to: 1 },
      duration: 1000,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    })
    
    // 创建绿色能量粒子效果（向下飘落，参考截图）
    const particleContainer = this.add.container(portalX, portalY - portalHeight/2 + 20)
    particleContainer.setDepth(11)
    particleContainer.setAlpha(0) // 初始不可见
    
    // 创建向下飘落的粒子函数
    const createFallingParticle = () => {
      const particleX = Phaser.Math.Between(-portalWidth/2 + 20, portalWidth/2 - 20)
      const particle = this.add.circle(
        portalX + particleX, 
        portalY - portalHeight/2 + 20, 
        Phaser.Math.Between(2, 4), 
        0x00ff00, 
        0.8
      ) // 绿色粒子（与传送门颜色一致）
      particle.setDepth(11)
      
      this.tweens.add({
        targets: particle,
        y: portalY + portalHeight/2 - 20,
        alpha: 0,
        duration: Phaser.Math.Between(1000, 2000),
        ease: 'Linear',
        onComplete: () => {
          if (particle && particle.active) {
            particle.destroy()
          }
        }
      })
    }
    
    // 保存粒子创建函数，稍后用于定时器
    this.portalParticleCreateFn = createFallingParticle
    
    // 添加交互提示（"R 离开"，参考截图）
    const interactHint = this.add.container(portalX, portalY + portalHeight/2 + 30)
    interactHint.setDepth(12)
    interactHint.setAlpha(0) // 初始不可见
    
    // R键图标背景
    const rKeyBg = this.add.rectangle(0, 0, 50, 30, 0xffffff, 0.9)
    rKeyBg.setStrokeStyle(2, 0x000000)
    
    // R键文字
    const rKeyText = this.add.text(0, 0, 'R / E', {
      fontSize: '16px',
      fill: '#000000',
      fontFamily: 'Arial',
      fontWeight: 'bold'
    })
    rKeyText.setOrigin(0.5, 0.5)
    
    // "进入下一关"文字
    const leaveText = this.add.text(35, 0, '进入下一关', {
      fontSize: '18px',
      fill: '#ffffff',
      fontFamily: 'Arial',
      stroke: '#000000',
      strokeThickness: 2,
      fontWeight: 'bold'
    })
    leaveText.setOrigin(0, 0.5)
    
    interactHint.add([rKeyBg, rKeyText, leaveText])
    
    // 添加提示闪烁动画
    this.tweens.add({
      targets: interactHint,
      alpha: { from: 0.7, to: 1 },
      duration: 1000,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    })
    
    // 确保传送门前可达：填平最后一段落点，并清理传送门后的内容
    this.ensurePortalReachable(portalX, portalY)
    this.trimAfterPortal(portalX)

    this.portal = {
      x: portalX,
      y: portalY,
      graphics: portal,
      particles: particleContainer,
      hint: interactHint,
      canInteract: false // 是否可以交互
    }
  }
  
  // 激活传送门（当所有敌人被消灭时）
  activatePortal() {
    if (!this.portal) {
      console.warn('传送门不存在，无法激活')
      return
    }
    
    // 必须检查所有敌人是否被消灭
    const activeEnemies = this.enemies.filter(enemy => enemy && !enemy.isDead)
    // 判断逻辑：如果没有生成过敌人，或者所有敌人都被击败
    const allEnemiesDefeated = this.enemies.length === 0 || (activeEnemies.length === 0 && this.enemies.length > 0)
    
    console.log('激活传送门检查 - 活动敌人数量:', activeEnemies.length, '总敌人数:', this.enemies.length)
    console.log('所有敌人都被击败:', allEnemiesDefeated)
    
    // 只有所有敌人都被击败才能激活传送门
    if (!allEnemiesDefeated) {
      console.log('还有敌人未击败，传送门无法激活')
      if (this.setObjective) {
        this.setObjective('击败所有敌人后才能进入下一关', '#ff0000')
      }
      return
    }
    
    // 显示传送门
    this.portal.graphics.setAlpha(1)
    if (this.portal.particles) {
      this.portal.particles.setAlpha(1)
    }
    if (this.portal.hint) {
      this.portal.hint.setAlpha(1)
    }
    
    // 设置传送门为可交互
    this.portal.canInteract = true
    
    // 启动粒子效果定时器
    if (this.portalParticleCreateFn && !this.portalParticleTimer) {
      this.portalParticleTimer = this.time.addEvent({
        delay: 200,
        callback: this.portalParticleCreateFn,
        loop: true
      })
    }
    
    // 添加激活动画
    this.tweens.add({
      targets: this.portal.graphics,
      scaleX: { from: 0.8, to: 1 },
      scaleY: { from: 0.8, to: 1 },
      duration: 500,
      ease: 'Back.easeOut'
    })
    
    // 显示提示信息
    if (this.setObjective) {
      this.setObjective('通过传送门进入下一关', '#00ff00')
    }
    
    // 显示右箭头提示
    this.showRightArrowHint()
    
    if (this.allEnemiesDefeated) {
      this.showNextLevelButton()
    }
    
    console.log('传送门已激活，状态:', this.portal.canInteract)
  }
  
  playVictorySound() {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext
      if (!AudioContextClass) return
      let audioContext = this.soundscapeCtx
      if (!audioContext || audioContext.state === 'closed') {
        audioContext = new AudioContextClass()
      }
      if (!audioContext || audioContext.state === 'closed') {
        return
      }
      // 如果处于 suspended 状态，尝试恢复（确保不是 closed 状态）
      if (audioContext.state === 'suspended') {
        audioContext.resume().catch((error) => {
          // 如果恢复失败（可能是 closed 状态），静默处理
          console.warn('无法恢复 AudioContext:', error)
          return
        })
      } else if (audioContext.state === 'closed') {
        // 如果已经关闭，无法使用
        return
      }
      
      // 创建胜利音效（上升的音调）
      const oscillator = audioContext.createOscillator()
      const gainNode = audioContext.createGain()
      
      oscillator.connect(gainNode)
      gainNode.connect(audioContext.destination)
      
      oscillator.type = 'sine'
      oscillator.frequency.setValueAtTime(400, audioContext.currentTime)
      oscillator.frequency.exponentialRampToValueAtTime(800, audioContext.currentTime + 0.3)
      
      gainNode.gain.setValueAtTime(0.2, audioContext.currentTime)
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3)
      
      oscillator.start(audioContext.currentTime)
      oscillator.stop(audioContext.currentTime + 0.3)
    } catch (e) {
      // 静默失败
    }
  }
  
  // 显示向右箭头提示
  showRightArrowHint() {
    if (this.rightArrowHint) return
    
    const camera = this.cameras.main
    const x = camera.width - 150
    const y = camera.height / 2
    
    // 创建箭头图形
    const arrow = this.add.graphics()
    arrow.lineStyle(5, 0x00ff00, 1)
    arrow.fillStyle(0x00ff00, 0.8)
    
    // 绘制向右箭头
    arrow.beginPath()
    arrow.moveTo(x - 30, y - 20)
    arrow.lineTo(x + 10, y)
    arrow.lineTo(x - 30, y + 20)
    arrow.closePath()
    arrow.fillPath()
    arrow.strokePath()
    
    arrow.setScrollFactor(0)
    arrow.setDepth(50)
    
    // 添加闪烁动画
    this.tweens.add({
      targets: arrow,
      alpha: { from: 0.5, to: 1 },
      duration: 500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    })
    
    // 添加提示文字
    const hintText = this.add.text(x, y + 50, '向右前进', {
      fontSize: '20px',
      fill: '#00ff00',
      fontFamily: 'Arial',
      stroke: '#000000',
      strokeThickness: 2,
      fontWeight: 'bold'
    })
    hintText.setOrigin(0.5, 0.5)
    hintText.setScrollFactor(0)
    hintText.setDepth(51)
    
    this.rightArrowHint = {
      arrow: arrow,
      text: hintText
    }
  }
  
  // 显示奖励弹窗
  showRewardPopup() {
    if (this.rewardPopup) return
    
    const camera = this.cameras.main
    const x = camera.width / 2
    const y = camera.height / 2
    
    // 计算奖励
    this.hideNextLevelButton()
    this.closeRewardPopup()

    const rewards = this.levelConfig.reward || { gold: 0, exp: 0 }
    const unlockedItems = this.getPendingLevelUnlocks()
    
    // 创建弹窗背景
    const bg = this.add.rectangle(x, y, 500, 400, 0x000000, 0.9)
    bg.setStrokeStyle(3, 0xffd700)
    bg.setScrollFactor(0)
    bg.setDepth(100)
    
    // 标题
    const title = this.add.text(x, y - 150, '关卡完成！', {
      fontSize: '32px',
      fill: '#ffd700',
      fontFamily: 'Arial',
      stroke: '#000000',
      strokeThickness: 3,
      fontWeight: 'bold'
    })
    title.setOrigin(0.5, 0.5)
    title.setScrollFactor(0)
    title.setDepth(101)
    
    // 奖励信息
    const goldText = this.add.text(x, y - 50, `金币: +${rewards.gold}`, {
      fontSize: '28px',
      fill: '#ffd700',
      fontFamily: '"Microsoft YaHei", "SimHei", "SimSun", "Arial Unicode MS", sans-serif',
      stroke: '#000000',
      strokeThickness: 3,
      resolution: 2
    })
    goldText.setOrigin(0.5, 0.5)
    goldText.setScrollFactor(0)
    goldText.setDepth(101)
    
    const expText = this.add.text(x, y, `经验: +${rewards.exp}`, {
      fontSize: '28px',
      fill: '#00ff00',
      fontFamily: '"Microsoft YaHei", "SimHei", "SimSun", "Arial Unicode MS", sans-serif',
      stroke: '#000000',
      strokeThickness: 3,
      resolution: 2
    })
    expText.setOrigin(0.5, 0.5)
    expText.setScrollFactor(0)
    expText.setDepth(101)
    
    // 解锁物品
    let unlockText = null
    if (unlockedItems.length > 0) {
      unlockText = this.add.text(x, y + 60, `新解锁: ${unlockedItems.join(', ')}`, {
        fontSize: '22px',
        fill: '#00ffff',
        fontFamily: '"Microsoft YaHei", "SimHei", "SimSun", "Arial Unicode MS", sans-serif',
        stroke: '#000000',
        strokeThickness: 3,
        resolution: 2,
        lineSpacing: 4
      })
      unlockText.setOrigin(0.5, 0.5)
      unlockText.setScrollFactor(0)
      unlockText.setDepth(101)
    }
    
    // 提示文字
    const hintText = this.add.text(x, y + 130, '向右走到传送门进入下一关', {
      fontSize: '20px',
      fill: '#ffffff',
      fontFamily: '"Microsoft YaHei", "SimHei", "SimSun", "Arial Unicode MS", sans-serif',
      stroke: '#000000',
      strokeThickness: 3,
      resolution: 2
    })
    hintText.setOrigin(0.5, 0.5)
    hintText.setScrollFactor(0)
    hintText.setDepth(101)

    const buttonY = y + 190
    const ctaBtn = this.add.rectangle(x, buttonY, 280, 48, 0x00c896, 0.92)
      .setScrollFactor(0)
      .setDepth(102)
      .setInteractive({ useHandCursor: true })
      .setOrigin(0.5, 0.5)
    
    const ctaText = this.add.text(x, buttonY, '点击进入下一关 (R / E)', {
      fontSize: '20px',
      fill: '#ffffff',
      fontFamily: '"Microsoft YaHei", "SimHei", "SimSun", "Arial Unicode MS", sans-serif',
      fontWeight: 'bold',
      stroke: '#000000',
      strokeThickness: 3,
      resolution: 2
    })
    ctaText.setOrigin(0.5, 0.5)
    ctaText.setScrollFactor(0)
    ctaText.setDepth(103)
    ctaText.setInteractive({ useHandCursor: true })
    
    // 确保按钮和文本都可以点击
    const handleClick = () => {
      console.log('Reward popup button clicked')
      this.closeRewardPopup()
      this.enterNextLevel()
    }
    
    ctaBtn.on('pointerdown', handleClick)
    ctaText.on('pointerdown', handleClick)
    ctaBtn.on('pointerover', () => ctaBtn.setFillStyle(0x00e0aa, 1))
    ctaBtn.on('pointerout', () => ctaBtn.setFillStyle(0x00c896, 0.92))
    ctaText.on('pointerover', () => ctaBtn.setFillStyle(0x00e0aa, 1))
    ctaText.on('pointerout', () => ctaBtn.setFillStyle(0x00c896, 0.92))
    
    // 关闭按钮（点击任意位置关闭）
    bg.setInteractive(new Phaser.Geom.Rectangle(x - 250, y - 200, 500, 400), Phaser.Geom.Rectangle.Contains)
    bg.on('pointerdown', () => {
      this.closeRewardPopup()
    })
    
    this.rewardPopup = {
      bg: bg,
      title: title,
      goldText: goldText,
      expText: expText,
      unlockText: unlockText,
      hintText: hintText,
      ctaBtn,
      ctaText
    }
    
    // 5秒后自动关闭
    this.time.delayedCall(5000, () => {
      this.closeRewardPopup()
    })
  }
  
  // 关闭奖励弹窗
  closeRewardPopup() {
    if (!this.rewardPopup) return
    
    if (this.rewardPopup.bg) this.rewardPopup.bg.destroy()
    if (this.rewardPopup.title) this.rewardPopup.title.destroy()
    if (this.rewardPopup.goldText) this.rewardPopup.goldText.destroy()
    if (this.rewardPopup.expText) this.rewardPopup.expText.destroy()
    if (this.rewardPopup.unlockText) this.rewardPopup.unlockText.destroy()
    if (this.rewardPopup.hintText) this.rewardPopup.hintText.destroy()
    if (this.rewardPopup.ctaBtn) this.rewardPopup.ctaBtn.destroy()
    if (this.rewardPopup.ctaText) this.rewardPopup.ctaText.destroy()
    
    this.rewardPopup = null
  }

  showNextLevelButton() {
    if (this.nextLevelButton) return
    const camera = this.cameras.main
    const x = camera.width - 140
    const y = camera.height - 90
    const btn = this.add.rectangle(x, y, 240, 48, 0x00c896, 0.92)
      .setScrollFactor(0)
      .setDepth(2000) // 提高深度，确保在最上层
      .setInteractive({ useHandCursor: true, pixelPerfect: false })
      .setOrigin(0.5, 0.5)
    const text = this.add.text(x, y, '点击进入下一关 (R / E)', {
      fontSize: '18px',
      fill: '#ffffff',
      fontFamily: 'Arial',
      fontWeight: 'bold',
      stroke: '#000000',
      strokeThickness: 2
    }).setOrigin(0.5, 0.5).setScrollFactor(0).setDepth(2001).setInteractive({ useHandCursor: true, pixelPerfect: false })
    
    // 确保按钮和文本都可以点击
    const handleClick = (pointer) => {
      console.log('Next level button clicked', { gameOver: this.gameOver, allEnemiesDefeated: this.allEnemiesDefeated })
      if (this.gameOver) {
        console.warn('Game already over, cannot enter next level')
        return
      }
      btn.setFillStyle(0x00e0aa, 1)
      // 延迟一帧执行，确保事件处理完成
      this.time.delayedCall(50, () => {
        this.enterNextLevel()
      })
    }
    
    // 使用 pointerup 事件，更可靠
    btn.on('pointerup', handleClick)
    text.on('pointerup', handleClick)
    // 也支持 pointerdown 作为备用
    btn.on('pointerdown', () => {
      btn.setFillStyle(0x00a876, 1)
    })
    text.on('pointerdown', () => {
      btn.setFillStyle(0x00a876, 1)
    })
    
    const resetFill = () => btn.setFillStyle(0x00c896, 0.92)
    btn.on('pointerout', resetFill)
    btn.on('pointerover', () => btn.setFillStyle(0x00e0aa, 1))
    text.on('pointerover', () => btn.setFillStyle(0x00e0aa, 1))
    text.on('pointerout', resetFill)
    
    this.nextLevelButton = { btn, text }
  }

  hideNextLevelButton() {
    if (!this.nextLevelButton) return
    this.nextLevelButton.btn.destroy()
    this.nextLevelButton.text.destroy()
    this.nextLevelButton = null
  }
  
  // 显示浮动文字（用于道具拾取反馈等）
  showFloatingText(x, y, text, color = 0xffffff) {
    const floatingText = this.add.text(x, y, text, {
      fontSize: '22px',
      fill: Phaser.Display.Color.ValueToColor(color).rgba,
      fontFamily: '"Microsoft YaHei", "SimHei", "SimSun", "Arial Unicode MS", sans-serif',
      stroke: '#000000',
      strokeThickness: 3,
      fontWeight: 'bold',
      resolution: 2
    })
    floatingText.setOrigin(0.5, 0.5)
    floatingText.setDepth(2000)
    
    // 向上浮动并淡出
    this.tweens.add({
      targets: floatingText,
      y: y - 50,
      alpha: 0,
      duration: 1000,
      ease: 'Power2',
      onComplete: () => floatingText.destroy()
    })
  }
  
  openOverlay(container) {
    this.overlayLock = true
    this.activeOverlay = container
    this.physics.pause()
  }

  closeOverlay() {
    if (this.activeOverlay) {
      this.activeOverlay.destroy(true)
      this.activeOverlay = null
    }
    this.overlayLock = false
    if (!this.isPaused) {
      this.physics.resume()
    }
  }
  
  // 显示三选一奖励界面
  showRewardChoice(areaId) {
    if (this.overlayLock || this.pendingRewardOptions) return
    
    const area = this.areaSystem.areas[areaId - 1]
    if (!area || area.rewardGiven) return
    
    const playerStrength = this.runeSystem.getPlayerStrength()
    const unlockedWeapons = this.playerData?.unlockedWeapons || ['sword', 'dagger']
    const options = RuneSystem.generateRewardOptions(areaId, playerStrength, unlockedWeapons)
    this.pendingRewardOptions = { areaId, options }
    
    const camera = this.cameras.main
    const overlay = this.add.container(camera.width / 2, camera.height / 2)
    overlay.setScrollFactor(0)
    overlay.setDepth(3000)
    
    // 背景
    const bg = this.add.rectangle(0, 0, 800, 500, 0x000000, 0.9)
    bg.setStrokeStyle(3, this.uiTheme.accent, 1)
    overlay.add(bg)
    
    // 标题
    const title = this.add.text(0, -200, '选择奖励', {
      fontSize: '32px',
      fill: this.uiTheme.text,
      fontFamily: 'Arial',
      fontWeight: 'bold',
      stroke: '#000000',
      strokeThickness: 3
    }).setOrigin(0.5, 0.5)
    overlay.add(title)
    
    // 三个选项
    const optionWidth = 220
    const optionHeight = 300
    const spacing = 20
    const startX = -(optionWidth * 3 + spacing * 2) / 2 + optionWidth / 2
    
    options.forEach((option, index) => {
      const x = startX + index * (optionWidth + spacing)
      const y = 0
      
      // 选项背景
      const optionBg = this.add.rectangle(x, y, optionWidth, optionHeight, 0x1a1a2e, 0.95)
      optionBg.setStrokeStyle(2, this.uiTheme.accent, 0.8)
      optionBg.setInteractive({ useHandCursor: true })
      optionBg.setDepth(3001) // 确保背景在最上层
      overlay.add(optionBg)
      
      // 选项内容
      let nameText = ''
      let descText = ''
      let iconColor = this.uiTheme.accent
      
      if (option.type === 'rune') {
        nameText = option.data.name
        descText = option.data.description
        iconColor = option.data.rarity === 'legendary' ? 0xffae42 :
                    option.data.rarity === 'epic' ? 0xb077ff :
                    option.data.rarity === 'rare' ? 0x4ac1ff : 0xd9d9d9
      } else if (option.type === 'weapon') {
        nameText = option.data.name
        descText = `伤害: ${option.data.damage} | 范围: ${option.data.range}`
        iconColor = 0xff6b6b
      } else if (option.type === 'stat') {
        nameText = option.name
        descText = '永久提升属性'
        iconColor = 0x6bffb4
      } else if (option.type === 'special') {
        nameText = option.name
        descText = '立即获得'
        iconColor = 0xffd700
      }
      
      const name = this.add.text(x, y - 100, nameText, {
        fontSize: '20px',
        fill: this.uiTheme.text,
        fontFamily: 'Arial',
        fontWeight: 'bold',
        wordWrap: { width: optionWidth - 20 }
      }).setOrigin(0.5, 0.5)
      name.setDepth(3002) // 文本在背景之上
      name.setInteractive({ useHandCursor: true }) // 文本也设置为可交互
      overlay.add(name)
      
      const desc = this.add.text(x, y + 50, descText, {
        fontSize: '16px',
        fill: this.uiTheme.text,
        fontFamily: 'Arial',
        wordWrap: { width: optionWidth - 20 }
      }).setOrigin(0.5, 0.5)
      desc.setDepth(3002) // 文本在背景之上
      desc.setInteractive({ useHandCursor: true }) // 文本也设置为可交互
      overlay.add(desc)
      
      // 图标
      const icon = this.add.circle(x, y - 20, 30, iconColor, 0.8)
      icon.setDepth(3002) // 图标在背景之上
      icon.setInteractive({ useHandCursor: true }) // 图标也设置为可交互
      overlay.add(icon)
      
      // 创建统一的点击处理函数
      const handleClick = () => {
        this.selectReward(areaId, index, overlay)
      }
      
      const handleOver = () => {
        optionBg.setStrokeStyle(3, this.uiTheme.accent, 1)
        optionBg.setScale(1.05)
      }
      
      const handleOut = () => {
        optionBg.setStrokeStyle(2, this.uiTheme.accent, 0.8)
        optionBg.setScale(1)
      }
      
      // 为所有元素绑定事件
      optionBg.on('pointerdown', handleClick)
      optionBg.on('pointerover', handleOver)
      optionBg.on('pointerout', handleOut)
      
      name.on('pointerdown', handleClick)
      name.on('pointerover', handleOver)
      name.on('pointerout', handleOut)
      
      desc.on('pointerdown', handleClick)
      desc.on('pointerover', handleOver)
      desc.on('pointerout', handleOut)
      
      icon.on('pointerdown', handleClick)
      icon.on('pointerover', handleOver)
      icon.on('pointerout', handleOut)
    })
    
    this.openOverlay(overlay)
  }
  
  // 选择奖励
  selectReward(areaId, optionIndex, overlay) {
    console.log('selectReward called', { areaId, optionIndex, pendingRewardOptions: this.pendingRewardOptions })
    
    if (!this.pendingRewardOptions || this.pendingRewardOptions.areaId !== areaId) {
      console.log('Reward selection blocked: pendingRewardOptions check failed')
      return
    }
    
    const option = this.pendingRewardOptions.options[optionIndex]
    if (!option) {
      console.log('Reward selection blocked: option not found', optionIndex)
      return
    }
    
    const area = this.areaSystem.areas[areaId - 1]
    if (!area) {
      console.log('Reward selection blocked: area not found', areaId)
      return
    }
    
    console.log('Applying reward:', option)
    
    // 应用奖励
    if (option.type === 'rune') {
      const success = this.runeSystem.equipRune(option.data.id)
      if (success) {
        this.showFloatingText(this.player.x, this.player.y - 50, `获得: ${option.data.name}`, 0x6bffb4)
        // 应用符文效果到玩家
        this.applyRuneEffects()
      }
    } else if (option.type === 'weapon') {
      // 解锁武器并立即装备
      const weaponId = option.data.id
      if (!this.playerData.unlockedWeapons.includes(weaponId)) {
        this.playerData.unlockedWeapons.push(weaponId)
        this.savePlayerDataToStorage(this.playerData)
      }
      // 立即装备新武器
      this.player.setWeapon(weaponId)
      const baseWeaponConfig = WEAPONS[weaponId]
      if (baseWeaponConfig) {
        // 创建武器配置副本，避免修改原始配置
        const weaponConfig = { ...baseWeaponConfig }
        // 应用武器等级
        const weaponLevels = this.playerData.weaponLevels || {}
        const weaponLevel = weaponLevels[weaponId] || 1
        weaponConfig.weaponLevel = weaponLevel
        // 确保范围正确应用等级加成（每级+5范围）
        const baseRange = baseWeaponConfig.range || 50
        weaponConfig.range = baseRange + (weaponLevel - 1) * 5
        console.log(`装备武器: ${weaponId}, 等级: ${weaponLevel}, 基础伤害: ${weaponConfig.damage}, 范围: ${weaponConfig.range}`)
        this.weapon = new Weapon(this, this.player, weaponConfig)
        this.updateWeaponUI()
      }
      this.showFloatingText(this.player.x, this.player.y - 50, `解锁并装备: ${option.data.name}`, 0xff6b6b)
    } else if (option.type === 'stat') {
      if (option.effect.attackPercent) {
        this.player.attack = Math.floor(this.player.attack * (1 + option.effect.attackPercent))
      }
      if (option.effect.maxHealth) {
        this.player.maxHealth += option.effect.maxHealth
        this.player.health += option.effect.maxHealth
      }
      if (option.effect.defensePercent) {
        this.player.defense = Math.floor(this.player.defense * (1 + option.effect.defensePercent))
      }
      if (option.effect.speedPercent) {
        this.player.speed = Math.floor(this.player.speed * (1 + option.effect.speedPercent))
      }
      this.showFloatingText(this.player.x, this.player.y - 50, option.name, 0x6bffb4)
    } else if (option.type === 'special') {
      if (option.effect.gold) {
        this.currentGold += option.effect.gold
        this.grantReward(option.effect.gold, 0)
      }
      this.showFloatingText(this.player.x, this.player.y - 50, option.name, 0xffd700)
    }
    
    area.rewardGiven = true
    this.pendingRewardOptions = null
    this.closeOverlay()
    this.updateUI()
  }
  
  // 应用符文效果到玩家
  applyRuneEffects() {
    if (!this.runeSystem || !this.player) return
    
    const effects = this.runeSystem.getRuneEffects()
    
    // 应用攻击加成
    if (effects.attackBonus > 0) {
      const baseAttack = PLAYER_CONFIG.defaultAttack
      this.player.attack = Math.floor(baseAttack * (1 + effects.attackBonus))
    }
    
    // 应用防御加成
    if (effects.defenseBonus > 0) {
      const baseDefense = PLAYER_CONFIG.defaultDefense
      this.player.defense = Math.floor(baseDefense * (1 + effects.defenseBonus))
    }
    
    // 应用速度加成
    if (effects.speedBonus > 0) {
      const baseSpeed = PLAYER_CONFIG.speed
      this.player.speed = Math.floor(baseSpeed * (1 + effects.speedBonus))
    }
    
    // 应用最大生命加成
    if (effects.maxHealthBonus > 0) {
      this.player.maxHealth = PLAYER_CONFIG.maxHealth + effects.maxHealthBonus
      this.player.health = Math.min(this.player.health + effects.maxHealthBonus, this.player.maxHealth)
    }
  }
  
  // 显示商店
  showShop() {
    if (this.overlayLock || this.shopOpen) return
    
    this.shopOpen = true
    const camera = this.cameras.main
    const overlay = this.add.container(camera.width / 2, camera.height / 2)
    overlay.setScrollFactor(0)
    overlay.setDepth(3000)
    
    // 背景
    const bg = this.add.rectangle(0, 0, 700, 500, 0x000000, 0.9)
    bg.setStrokeStyle(3, 0xffd700, 1)
    overlay.add(bg)
    
    // 标题
    const title = this.add.text(0, -200, '商店', {
      fontSize: '32px',
      fill: '#ffd700',
      fontFamily: 'Arial',
      fontWeight: 'bold',
      stroke: '#000000',
      strokeThickness: 3
    }).setOrigin(0.5, 0.5)
    overlay.add(title)
    
    // 金币显示
    const goldText = this.add.text(0, -150, `金币: ${this.currentGold}`, {
      fontSize: '24px',
      fill: '#ffd700',
      fontFamily: 'Arial',
      fontWeight: 'bold'
    }).setOrigin(0.5, 0.5)
    overlay.add(goldText)
    
    // 商品列表
    const shopItems = Object.values(SHOP_ITEMS)
    const itemWidth = 300
    const itemHeight = 80
    const spacing = 15
    const startY = -50
    
    shopItems.forEach((item, index) => {
      const y = startY + index * (itemHeight + spacing)
      
      // 商品背景
      const itemBg = this.add.rectangle(0, y, itemWidth, itemHeight, 0x1a1a2e, 0.95)
      itemBg.setStrokeStyle(2, 0xffd700, 0.8)
      itemBg.setInteractive({ useHandCursor: true })
      overlay.add(itemBg)
      
      // 商品名称
      const name = this.add.text(-120, y, item.name, {
        fontSize: '18px',
        fill: '#ffffff',
        fontFamily: 'Arial',
        fontWeight: 'bold'
      }).setOrigin(0.5, 0.5)
      overlay.add(name)
      
      // 商品描述
      const desc = this.add.text(-120, y + 25, item.description, {
        fontSize: '14px',
        fill: '#cccccc',
        fontFamily: 'Arial'
      }).setOrigin(0.5, 0.5)
      overlay.add(desc)
      
      // 价格
      const canAfford = this.currentGold >= item.cost
      const priceText = this.add.text(100, y, `${item.cost} 金币`, {
        fontSize: '20px',
        fill: canAfford ? '#ffd700' : '#888888',
        fontFamily: 'Arial',
        fontWeight: 'bold'
      }).setOrigin(0.5, 0.5)
      overlay.add(priceText)
      
      if (canAfford) {
        itemBg.on('pointerdown', () => {
          this.buyShopItem(item, goldText, overlay)
        })
        
        itemBg.on('pointerover', () => {
          itemBg.setStrokeStyle(3, 0xffd700, 1)
          itemBg.setScale(1.05)
        })
        
        itemBg.on('pointerout', () => {
          itemBg.setStrokeStyle(2, 0xffd700, 0.8)
          itemBg.setScale(1)
        })
      }
    })
    
    // 关闭按钮
    const closeBtn = this.add.rectangle(0, 200, 200, 40, 0x666666, 0.9)
    closeBtn.setStrokeStyle(2, 0xffffff, 1)
    closeBtn.setInteractive({ useHandCursor: true })
    overlay.add(closeBtn)
    
    const closeText = this.add.text(0, 200, '关闭商店', {
      fontSize: '18px',
      fill: '#ffffff',
      fontFamily: 'Arial',
      fontWeight: 'bold'
    }).setOrigin(0.5, 0.5)
    overlay.add(closeText)
    
    closeBtn.on('pointerdown', () => {
      this.shopOpen = false
      this.closeOverlay()
    })
    
    this.openOverlay(overlay)
  }
  
  // 购买商店物品
  buyShopItem(item, goldText, overlay) {
    if (this.currentGold < item.cost) return
    
    this.currentGold -= item.cost
    goldText.setText(`金币: ${this.currentGold}`)
    
    // 应用效果
    if (item.effect.health) {
      this.player.health = Math.min(this.player.maxHealth, this.player.health + item.effect.health)
      this.showFloatingText(this.player.x, this.player.y - 50, `+${item.effect.health} HP`, 0x00ff00)
    }
    if (item.effect.maxHealth) {
      this.player.maxHealth += item.effect.maxHealth
      this.player.health += item.effect.maxHealth
      this.showFloatingText(this.player.x, this.player.y - 50, `+${item.effect.maxHealth} 最大生命`, 0x6bffb4)
    }
    if (item.effect.attackPercent) {
      this.player.attack = Math.floor(this.player.attack * (1 + item.effect.attackPercent))
      this.showFloatingText(this.player.x, this.player.y - 50, `+${(item.effect.attackPercent * 100).toFixed(0)}% 攻击`, 0xff6b6b)
    }
    if (item.effect.rune) {
      const randomRune = RuneSystem.generateRandomRune(5)
      if (this.runeSystem.equipRune(randomRune.id)) {
        this.showFloatingText(this.player.x, this.player.y - 50, `获得: ${randomRune.name}`, 0x6bffb4)
        this.applyRuneEffects()
      }
    }
    if (item.effect.reroll) {
      // 重掷当前区域奖励（如果还有未给的奖励）
      const currentArea = this.areaSystem.getCurrentArea()
      if (currentArea && !currentArea.rewardGiven) {
        currentArea.cleared = false
        this.showRewardChoice(this.areaSystem.currentArea)
      }
    }
    
    this.updateUI()
  }

  offerScrollChoice() {
    // 卷轴系统已删除
    return
  }

  handleScrollSelection(statKey) {
    // 卷轴系统已删除
    this.closeOverlay()
    this.updateUI()
  }

  offerWeaponChoice() {
    if (this.overlayLock) return
    const unlocked = this.playerData.unlockedWeapons || Object.keys(WEAPONS)
    const shuffled = Phaser.Utils.Array.Shuffle([...unlocked])
    const candidates = shuffled.slice(0, Math.min(2, shuffled.length))
    const options = candidates.map(id => rollWeaponInstance(id, {}))
    const camera = this.cameras.main
    const overlay = this.add.container(camera.width / 2, camera.height / 2)
    overlay.setScrollFactor(0)
    overlay.setDepth(3000)
    const bg = this.add.rectangle(0, 0, 520, 320, 0x000000, 0.9)
    bg.setStrokeStyle(2, 0x88ccff, 0.7)
    overlay.add(bg)
    const title = this.add.text(0, -130, '选择一件武器', {
      fontSize: '24px',
      color: '#ffffff',
      fontFamily: 'Montserrat, Arial'
    }).setOrigin(0.5)
    overlay.add(title)
    options.forEach((instance, index) => {
      const y = -30 + index * 110
      const button = this.add.rectangle(0, y, 460, 90, 0x10182a, 0.9)
        .setOrigin(0.5)
        .setStrokeStyle(2, instance?.rarityData?.color || 0xffffff, 0.9)
        .setInteractive({ useHandCursor: true })
      button.on('pointerdown', () => {
        this.equipWeaponInstance(instance)
        this.closeOverlay()
      })
      overlay.add(button)
      const summary = formatWeaponTooltip(instance)
      const text = this.add.text(-210, y - 40, summary, {
        fontSize: '15px',
        color: '#ffffff',
        fontFamily: 'Roboto Mono, monospace',
        align: 'left',
        wordWrap: { width: 420 }
      }).setOrigin(0, 0)
      overlay.add(text)
    })
    this.openOverlay(overlay)
  }

  equipWeaponInstance(instance) {
    if (!instance) return
    this.weaponInstance = instance
    this.player.setWeapon(instance.id)
    // 创建武器配置副本，避免修改原始配置
    const weaponConfig = { ...instance }
    // 应用武器等级
    const weaponLevels = this.playerData.weaponLevels || {}
    const weaponLevel = weaponLevels[instance.id] || 1
    weaponConfig.weaponLevel = weaponLevel
    // 确保范围正确应用等级加成（每级+5范围）
    // 如果instance已经有range，需要从原始范围计算，而不是累加
    const baseRange = instance.originalRange || instance.range || WEAPONS[instance.id]?.range || 50
    weaponConfig.range = baseRange + (weaponLevel - 1) * 5
    weaponConfig.originalRange = baseRange // 保存原始范围，供后续升级使用
    // 确保伤害也正确应用等级加成（每级+2伤害）
    // 注意：伤害在computeDamage中动态计算，但我们需要确保基础伤害正确
    const baseDamage = instance.rolledDamage || instance.damage || WEAPONS[instance.id]?.damage || 10
    weaponConfig.damage = baseDamage + (weaponLevel - 1) * 2
    weaponConfig.baseDamage = baseDamage // 保存基础伤害，供后续升级使用
    console.log(`装备武器实例: ${instance.id}, 等级: ${weaponLevel}, 基础伤害: ${baseDamage}, 升级后伤害: ${weaponConfig.damage}, 基础范围: ${baseRange}, 升级后范围: ${weaponConfig.range}`)
    this.weapon = new Weapon(this, this.player, weaponConfig)
    this.updateWeaponUI()
  }

  updateWeaponUI() {
    if (!this.ui?.weaponText || !this.weaponInstance) return
    const name = this.weaponInstance.name || WEAPONS[this.weaponInstance.id]?.name || ''
    // 显示武器等级而不是稀有度
    const weaponLevels = this.playerData.weaponLevels || {}
    const weaponLevel = weaponLevels[this.weaponInstance.id] || 1
    this.ui.weaponText.setText(`武器：${name}（等级 ${weaponLevel}）`)
  }
  
  getPendingLevelUnlocks() {
    const unlocks = this.computeLevelUnlocks(this.levelId, true)
    return unlocks.map(u => u.label)
  }

  applyLevelUnlocks() {
    const unlocks = this.computeLevelUnlocks(this.levelId, false)
    console.log(`applyLevelUnlocks: 关卡${this.levelId}, 解锁数量: ${unlocks.length}`, unlocks)
    unlocks.forEach(u => this.recordUnlock(u.label))
    // 确保playerData引用更新
    if (this.playerData) {
      this.playerData = Storage.getOrCreatePlayerData()
    }
    return unlocks.map(u => u.label)
  }

  computeLevelUnlocks(levelId, previewOnly = false) {
    const playerData = this.playerData || Storage.getOrCreatePlayerData()
    // 确保unlockedWeapons包含默认武器
    if (!playerData.unlockedWeapons || playerData.unlockedWeapons.length === 0) {
      playerData.unlockedWeapons = ['sword', 'dagger']
    }
    const unlocks = []

    const addWeapon = (id, label) => {
      if (!playerData.unlockedWeapons.includes(id)) {
        unlocks.push({ type: 'weapon', id, label })
        if (!previewOnly) {
          playerData.unlockedWeapons.push(id)
          console.log(`解锁武器: ${id} (${label})`)
        }
      }
    }

    if (levelId === 1) {
      addWeapon('axe', '战斧')
      addWeapon('spear', '长矛')
    } else if (levelId === 2) {
      addWeapon('staff', '法杖')
      addWeapon('bomb', '炸弹')
    } else if (levelId === 3) {
      addWeapon('staff', '法杖')
      addWeapon('hammer', '战锤')
      addWeapon('laser', '激光枪')
    }
    
    if (!previewOnly && unlocks.length > 0) {
      // 异步保存，不阻塞游戏流程
      // 使用统一的保存方法，确保同步到云端
      if (this.savePlayerDataToStorage) {
        this.savePlayerDataToStorage(playerData)
      } else {
        // 如果方法不存在（不应该发生），使用原来的方式
      Storage.savePlayerData(playerData).catch(err => {
        console.error('保存玩家数据失败:', err)
      })
      }
    }
    return unlocks
  }
  
  // 进入下一关
  enterNextLevel() {
    console.log('进入下一关函数被调用')
    
    // 1. 验证游戏状态和传送门可交互性
    if (this.gameOver) {
      console.warn('游戏已结束，无法进入下一关')
      return false
    }
    
    // 检查传送门是否存在和可交互
    if (!this.portal || !this.portal.canInteract) {
      console.warn('传送门未激活或不可交互')
      return false
    }
    
    // 2. 计算当前活跃的敌人数量
    const activeEnemies = this.enemies.filter(enemy => enemy && !enemy.isDead)
    // 判断逻辑：如果没有生成过敌人，或者所有敌人都被击败
    const allEnemiesDefeated = this.enemies.length === 0 || (activeEnemies.length === 0 && this.enemies.length > 0)
    
    console.log(`进入下一关检查 - 当前关卡ID: ${this.levelId}, 活跃敌人数量: ${activeEnemies.length}, 总敌人数: ${this.enemies.length}, 所有敌人都被击败: ${allEnemiesDefeated}`)
    
    // 必须击败所有敌人才能进入下一关
    if (!allEnemiesDefeated) {
      console.warn('还有敌人未击败，无法进入下一关')
      if (this.setObjective) {
        this.setObjective('击败所有敌人后才能进入下一关', '#ff0000')
      }
      return false
    }
    
    // 3. 设置游戏结束标志
    this.gameOver = true
    
    // 4. 发放关卡奖励（金币和经验值）
    const rewards = this.levelConfig.reward || { gold: 0, exp: 0 }
    console.log(`发放关卡奖励 - 金币: ${rewards.gold}, 经验值: ${rewards.exp}`)
    // 通关时立即保存奖励（grantReward已经更新了playerData，现在保存）
    this.grantReward(rewards.gold, rewards.exp)
    // 通关时立即保存奖励到持久化存储
    Storage.savePlayerData(this.playerData)
      .then(() => {
        if (authService.isAuthenticated()) {
          return authService.saveGameData(this.playerData)
        }
        return Promise.resolve()
      })
      .then(() => {
        console.log('通关奖励已保存')
      })
      .catch(err => {
        console.error('保存通关奖励失败:', err)
      })
    
    // 5. 更新玩家进度数据，记录已完成关卡
    const playerData = this.playerData || Storage.getOrCreatePlayerData()
    
    // 初始化completedLevels数组（如果不存在）
    if (!Array.isArray(playerData.completedLevels)) {
      playerData.completedLevels = []
    }
    
    // 记录关卡完成状态
    if (!playerData.completedLevels.includes(this.levelId)) {
      playerData.completedLevels.push(this.levelId)
      console.log(`关卡 ${this.levelId} 已记录为完成`)
    }
    
    // 6. 计算并设置下一关ID
    const nextLevelId = this.levelId + 1
    const maxLevel = LEVELS.length
    
    if (nextLevelId <= maxLevel) {
      playerData.currentLevel = nextLevelId
      console.log(`下一关设置为: ${nextLevelId}`)
      // 下一关通过完成当前关自动解锁（不需要额外标记，LevelSelect会检查completedLevels）
      console.log(`关卡 ${nextLevelId} 已解锁（通过完成关卡 ${this.levelId}）`)
    } else {
      playerData.currentLevel = this.levelId // 最后一关保持当前关卡
      console.log(`已达到最高关卡 ${this.levelId}，保持当前关卡`)
    }
    
    // 7. 应用关卡解锁内容（武器、技能等）
    const unlockedItems = this.applyLevelUnlocks()
    console.log(`关卡解锁内容: ${unlockedItems.join(', ')}`)
    console.log(`当前解锁的武器:`, playerData.unlockedWeapons)
    
    // 8. 保存玩家数据到存储系统（本地和云端）
    const savePlayerData = () => {
      // 确保playerData引用的是最新的数据
      const currentData = Storage.getOrCreatePlayerData()
      Object.assign(currentData, playerData)
      
      // 先保存到本地
      Storage.savePlayerData(currentData)
        .then(() => {
          console.log('玩家数据保存到本地成功')
          console.log('保存后的解锁武器:', currentData.unlockedWeapons)
          console.log('保存后的已完成关卡:', currentData.completedLevels)
          
          // 然后同步到云端（如果已登录）
          if (authService.isAuthenticated()) {
            return authService.saveGameData(currentData)
          } else {
            console.log('用户未登录，跳过云端同步')
            return Promise.resolve()
          }
        })
        .then(() => {
          console.log('玩家数据已同步到云端')
        })
        .catch(err => {
          console.error('保存玩家数据失败:', err)
          // 即使云端保存失败，本地保存仍然成功，不影响游戏流程
        })
    }
    
          savePlayerData()
    
    // 9. 暂停游戏物理和更新循环
    this.physics.pause()
    this.sys.pause()
    
    // 立即触发自定义事件gameEnd，让Vue组件处理路由跳转
    // 不延迟，避免在延迟期间出现问题
    console.log('触发gameEnd事件，准备跳转到关卡选择界面')
    
    // 准备事件详情数据
    const eventData = {
      victory: true,
      levelId: this.levelId,
      gold: this.sessionRewards?.gold || rewards.gold,
      exp: this.sessionRewards?.exp || rewards.exp,
      nextLevel: playerData.currentLevel,
      unlockedItems: this.sessionRewards?.unlockedItems || unlockedItems,
      allEnemiesDefeated: allEnemiesDefeated
    }
    
    // 使用 requestAnimationFrame 确保在下一个渲染帧触发，避免阻塞
    requestAnimationFrame(() => {
      // 触发自定义事件
      const gameEndEvent = new CustomEvent('gameEnd', { detail: eventData })
      window.dispatchEvent(gameEndEvent)
      console.log('关卡结束流程完成')
    })
    
    return true
  }
  
  endGame(victory) {
    // 防止重复调用
    if (this.gameOver) {
      console.log('endGame已被调用，忽略重复调用')
      return
    }
    
    // 立即设置gameOver标志，防止重复调用
    this.gameOver = true
    this._endGameCalled = true
    
    // 暂停物理系统和更新循环，防止继续执行
    if (this.physics && this.physics.isPaused !== true) {
      this.physics.pause()
    }
    if (this.sys && this.sys.isPaused !== true) {
      this.sys.pause()
    }
    
    // 检查是否为死亡且有激活的存档点
    if (!victory && this.lastActiveCheckpoint) {
      console.log('玩家死亡，尝试从存档点复活:', this.lastActiveCheckpoint.id);
      
      // 检查用户登录状态
      const isLoggedIn = authService.isAuthenticated()
      
      // 登录状态：存档并从存档点复活
      if (isLoggedIn) {
        // 先保存当前游戏状态
        this.saveGameState()
      }
      
      // 从存档点复活（无论是否登录）
      // 立即执行，不使用延迟，避免与endGame的延迟跳转冲突
      try {
        if (this.restartFromCheckpoint) {
          this.restartFromCheckpoint()
        }
      } catch (error) {
        console.error('从存档点复活失败:', error)
        // 如果复活失败，继续执行正常的死亡流程
        this.gameOver = true
      }
      return
    } else if (!victory) {
      console.warn('没有激活的存档点，无法复活');
    }
    
    // 获取用户登录状态
    const isLoggedIn = authService.isAuthenticated()
    
    if (victory) {
      // 通关：保存本关获得的金币和经验
      console.log('通关，保存本关获得的奖励')
      // 清除临时道具效果（只在下一局生效）
      this.playerData.tempItemEffects = {}
      console.log('已清除临时道具效果（通关）')
      // playerData已经在grantReward中更新了，直接保存即可
      Storage.savePlayerData(this.playerData)
        .then(() => {
          if (authService.isAuthenticated()) {
            return authService.saveGameData(this.playerData)
          }
          return Promise.resolve()
        })
        .then(() => {
          console.log('通关奖励已保存到云端')
        })
        .catch(err => {
          console.error('保存玩家数据失败:', err)
        })
    } else {
      // 死亡：回滚到进入关卡时的状态
      console.log('死亡，回滚本关获得的金币和经验')
      console.log(`初始状态 - 金币: ${this.initialGold}, 经验: ${this.initialExp}`)
      console.log(`当前状态 - 金币: ${this.playerData.gold}, 经验: ${this.playerData.exp}`)
      
      // 回滚金币和经验到初始状态
      this.playerData.gold = this.initialGold
      this.playerData.exp = this.initialExp
      
      // 清除临时道具效果（只在下一局生效）
      this.playerData.tempItemEffects = {}
      console.log('已清除临时道具效果（死亡）')
      
      // 重新计算等级（因为经验回滚了）
      // 需要重新计算等级，因为经验可能减少了
      const originalLevel = this.playerData.level || 1
      // 简单处理：如果经验回滚了，等级也应该回滚
      // 这里假设等级是基于经验的，需要重新计算
      // 为了简化，我们只回滚经验和金币，等级保持不变（因为等级提升是永久的）
      
      // 保存回滚后的数据
      Storage.savePlayerData(this.playerData)
        .then(() => {
          if (authService.isAuthenticated()) {
            return authService.saveGameData(this.playerData)
          }
          return Promise.resolve()
        })
        .then(() => {
          console.log('死亡回滚已保存到云端')
        })
        .catch(err => {
          console.error('保存玩家数据失败:', err)
        })
    }
    
    const rewards = victory ? this.levelConfig.reward : { gold: 0, exp: 0 }
    
    // 延迟跳转，让玩家看到结果
    // 使用更短的延迟，避免卡死
    this.time.delayedCall(1000, () => {
      // 检查是否已经被处理（比如从存档点复活）
      if (this.gameOver === false) {
        // 如果gameOver被重置为false，说明已经从存档点复活，不需要跳转
        console.log('已从存档点复活，取消跳转')
        return
      }
      
      // 无论登录状态如何，都跳转到GameOver页面显示结果
      // 触发自定义事件，让Vue组件处理路由跳转
      const event = new CustomEvent('gameEnd', {
        detail: {
          victory: victory,
          levelId: this.levelId,
          gold: this.sessionRewards?.gold || rewards.gold,
          exp: this.sessionRewards?.exp || rewards.exp,
          unlockedItems: this.sessionRewards?.unlockedItems || []
        }
      })
      window.dispatchEvent(event)
    })
  }
  
  // 保存游戏状态
  // 统一的保存方法：保存到本地并同步到云端
  savePlayerDataToStorage(data) {
    if (!data) {
      data = this.playerData
    }
    if (!data) {
      console.warn('没有玩家数据可保存')
      return Promise.resolve()
    }
    
    // 先保存到本地
    return Storage.savePlayerData(data)
      .then(() => {
        console.log('玩家数据保存到本地成功')
        // 然后同步到云端（如果已登录）
        if (authService.isAuthenticated()) {
          return authService.saveGameData(data)
        } else {
          console.log('用户未登录，跳过云端同步')
          return Promise.resolve()
        }
      })
      .then(() => {
        console.log('玩家数据已同步到云端')
      })
      .catch(err => {
        console.error('保存玩家数据失败:', err)
        // 即使云端保存失败，本地保存仍然成功，不影响游戏流程
      })
  }

  saveGameState() {
    try {
      // 确保sessionRewards对象存在
      if (!this.sessionRewards) {
        this.sessionRewards = { gold: 0, exp: 0, enemies: 0, unlockedItems: [] }
      }
      
      // 确保playerData对象存在
      if (!this.playerData) {
        this.playerData = Storage.getOrCreatePlayerData()
      }
      
      // 将击败敌人数量保存到playerData中
      this.playerData.enemiesDefeated = this.sessionRewards.enemies
      
      // 保存存档点状态
      if (this.lastActiveCheckpoint) {
        this.playerData.lastActiveCheckpoint = {
          id: this.lastActiveCheckpoint.id,
          levelId: this.levelId,
          x: this.lastActiveCheckpoint.x,
          y: this.lastActiveCheckpoint.y
        };
        console.log('保存存档点状态:', this.playerData.lastActiveCheckpoint);
      }
      
      // 保存当前关卡ID
      this.playerData.currentLevel = this.levelId;
      
      // 保存玩家状态到runState
      if (this.player && !this.runState) {
        this.runState = {
          health: this.player.health,
          maxHealth: this.player.maxHealth,
          attack: this.player.attack,
          defense: this.player.defense,
          speed: this.player.speed,
          lastCheckpoint: this.lastActiveCheckpoint ? {
            id: this.lastActiveCheckpoint.id,
            x: this.lastActiveCheckpoint.x,
            y: this.lastActiveCheckpoint.y,
            levelId: this.levelId
          } : null
        };
      }
      
      // 保存当前玩家数据到本地和云端
      this.savePlayerDataToStorage(this.playerData)
      
      // 在右上角显示自动存档提示
      this.showSaveNotification()
    } catch (error) {
      console.error('保存游戏状态时出错:', error)
    }
  }
  
  // 显示存档提示（右上角）
  showSaveNotification() {
    // 如果已经存在提示，先移除
    if (this.saveNotificationText) {
      this.saveNotificationText.destroy()
    }
    
    // 创建提示文本
    const screenWidth = this.cameras.main.width
    const screenHeight = this.cameras.main.height
    
    this.saveNotificationText = this.add.text(screenWidth - 20, 20, '已自动存档', {
      fontSize: '18px',
      fontFamily: 'Arial',
      color: '#00ff00',
      backgroundColor: '#000000',
      padding: { x: 10, y: 5 },
      align: 'right'
    })
    this.saveNotificationText.setOrigin(1, 0) // 右对齐
    this.saveNotificationText.setDepth(1000) // 确保在最上层
    this.saveNotificationText.setAlpha(0) // 初始透明
    
    // 淡入动画
    this.tweens.add({
      targets: this.saveNotificationText,
      alpha: 1,
      duration: 300,
      ease: 'Power2'
    })
    
    // 2秒后淡出并销毁
    this.time.delayedCall(2000, () => {
      if (this.saveNotificationText) {
        this.tweens.add({
          targets: this.saveNotificationText,
          alpha: 0,
          duration: 300,
          ease: 'Power2',
          onComplete: () => {
            if (this.saveNotificationText) {
              this.saveNotificationText.destroy()
              this.saveNotificationText = null
            }
          }
        })
      }
    })
  }
  
  restartFromCheckpoint() {
    // 从存档点复活的逻辑
    if (!this.lastActiveCheckpoint) {
      console.error('没有可复活的存档点！');
      return false
    }
    
    console.log('开始从存档点复活:', this.lastActiveCheckpoint.id);
    
    // 显示复活提示
    this.showFloatingText(this.lastActiveCheckpoint.x, this.lastActiveCheckpoint.y - 50, '从存档点复活中...', 0x00ff00)
    
    // 重置游戏状态 - 必须在恢复系统之前重置
    this.gameOver = false
    this._endGameCalled = false
    // 确保所有可能阻止玩家控制的状态都被重置
    this.isPaused = false
    this.overlayLock = false
    this.playerDroppingState = false

    // 复活时清空本局收益与击杀数，并回滚到关卡初始资源
    this.playerData.gold = this.initialGold || 0
    this.playerData.exp = this.initialExp || 0
    this.sessionRewards = { gold: 0, exp: 0, enemies: 0, unlockedItems: [] }
    if (this.playerData && this.playerData.enemiesDefeated !== undefined) {
      this.playerData.enemiesDefeated = 0
    }
    
    // 立即重置传送门状态，防止错误提示进入下一关
    if (this.portal) {
      this.portal.canInteract = false
      if (this.portal.hint) {
        this.portal.hint.setVisible(false)
      }
      if (this.portal.graphics) {
        this.portal.graphics.setAlpha(0)
      }
      if (this.portal.particles) {
        this.portal.particles.setAlpha(0)
      }
    }
    
    // 恢复物理系统和更新循环（无条件恢复，避免Phaser内部状态卡在暂停）
    if (this.physics) {
      if (this.physics.world?.isPaused) {
        this.physics.world.isPaused = false
      }
      this.physics.resume()
    }
    if (this.sys && this.sys.isPaused) {
      this.sys.resume()
    }
    
    // 重新创建玩家
    const checkpointPos = this.lastActiveCheckpoint
    
    // 销毁当前玩家
    if (this.playerPlatformCollider) {
      this.playerPlatformCollider.destroy()
      this.playerPlatformCollider = null
    }
    if (this.playerTrapCollider) {
      this.playerTrapCollider.destroy()
      this.playerTrapCollider = null
    }
    if (this.player) {
      this.player.destroy()
    }
    
    // 重新创建玩家并设置在存档点位置
    this.player = new Player(this, checkpointPos.x, checkpointPos.y - 40, this.playerData)

    // 复活后重新绑定输入，避免旧的键盘对象在暂停/恢复后失效，导致只能攻击不能移动
    if (typeof this.rebindInput === 'function') {
      this.rebindInput()
    }
    
    // 重置玩家死亡标志
    if (this.player) {
      this.player._isDying = false
      this.player._fallingDamageApplied = false
    }
    
    // 应用存档点状态
    if (this.runState) {
      // 确保lastCheckpoint存在
      if (!this.runState.lastCheckpoint) {
        this.runState.lastCheckpoint = {
          id: checkpointPos.id,
          x: checkpointPos.x,
          y: checkpointPos.y,
          levelId: this.levelId
        }
      }
      
      // 应用玩家状态
      this.player.health = this.runState.health || this.player.maxHealth
      this.player.maxHealth = this.runState.maxHealth || this.player.maxHealth
      this.player.attack = this.runState.attack || this.player.attack
      this.player.defense = this.runState.defense || this.player.defense
      this.player.speed = this.runState.speed || this.player.speed
    }
    
    // 设置物理属性
    this.player.setCollideWorldBounds(false)
    this.player.body.setAllowGravity(true)
    
    // 重新设置碰撞
    // 使用回调函数过滤不可见平台，避免空气墙
    this.playerPlatformCollider = this.physics.add.collider(
      this.player, 
      this.platforms,
      null,
      (player, platform) => {
        // 只允许可见平台产生碰撞，删除空气墙
        return platform.visible && platform.alpha >= 0.1
      },
      this
    )
    this.physics.add.collider(
      this.player, 
      this.movingPlatforms, 
      this.handleMovingPlatformCollision,
      (player, platform) => {
        // 只允许可见移动平台产生碰撞
        return platform.visible && platform.alpha >= 0.1
      },
      this
    )
    if (this.traps) {
      this.playerTrapCollider = this.physics.add.overlap(
        this.player,
        this.traps,
        this.handleTrapCollision,
        null,
        this
      )
    }
    // 重新绑定存档点交互
    if (this.checkpoints && this.checkpoints.length > 0) {
      this.checkpoints.forEach(cp => {
        this.physics.add.overlap(this.player, cp)
        cp.isActive = cp === this.lastActiveCheckpoint
        cp.updateVisualState()
      })
    }
    
    // 确保相机重新跟随玩家
    if (this.cameras?.main) {
      this.cameras.main.startFollow(this.player, true, 0.05, 0.05)
    }
    
    // 重置武器
    if (this.weapon && this.weapon.updatePlayerReference) {
      this.weapon.updatePlayerReference(this.player)
    } else {
      console.warn('武器引用更新失败');
    }
    
    // 确保玩家状态完全重置（在重生敌人之前）
    if (this.player) {
      // 确保玩家是活跃的
      this.player.setActive(true)
      this.player.setVisible(true)
      // 确保玩家不在死亡状态
      this.player._isDying = false
      // 确保玩家物理属性正确
      if (this.player.body) {
        this.player.body.setAllowGravity(true)
        this.player.body.setVelocity(0, 0)
        // 确保玩家站在平台上（需要检查body是否存在）
        if (this.player.body.touching) {
          this.player.body.touching.down = true
        }
        if (this.player.body.blocked) {
          this.player.body.blocked.down = true
        }
      }
    }
    
    // 根据存档点位置重生敌人：存档点之前的敌人保留清理，之后的敌人全部复活
    // 使用延迟执行，避免卡顿
    this.time.delayedCall(50, () => {
      this.respawnEnemiesAfterCheckpoint(checkpointPos.x || 0)
    })
    
    // 重要：在所有必要的游戏元素重新创建后，重新绑定输入
    // 这确保了所有控制变量都正确初始化
    this.time.delayedCall(100, () => {
      this.rebindInput()
    })
    
    // 显示提示
    this.time.delayedCall(1000, () => {
      this.showFloatingText(checkpointPos.x, checkpointPos.y - 50, '复活成功！', 0x00ff00)
      console.log('从存档点复活成功:', checkpointPos.id);
      this.setObjective('继续推进并激活下一存档点', '#9dffb6')
    })
    
    // 更新UI
    this.updateUI()
    return true
  }
  
  handleCheckpointInteraction() {
    // 查找玩家附近的未激活存档点
    const nearCheckpoint = this.checkpoints.find(checkpoint => {
      return !checkpoint.isActive && Phaser.Math.Distance.Between(
        this.player.x, this.player.y,
        checkpoint.x, checkpoint.y
      ) < 80 // 交互距离
    })
    
    // 处理存档点提示显示
    if (nearCheckpoint) {
      if (!this.checkpointHint) {
        // 创建存档点交互提示
        this.checkpointHint = this.add.text(nearCheckpoint.x, nearCheckpoint.y - 40, 'F键 激活存档点', {
          fontSize: '16px',
          fill: '#ffffff',
          fontFamily: 'Arial',
          stroke: '#000000',
          strokeThickness: 2,
          align: 'center'
        })
        this.checkpointHint.setOrigin(0.5)
        this.checkpointHint.setScrollFactor(1)
        
        // 添加闪烁动画
        this.tweens.add({
          targets: this.checkpointHint,
          alpha: [1, 0.6, 1],
          duration: 1000,
          repeat: -1
        })
      } else {
        // 更新提示位置
        this.checkpointHint.x = nearCheckpoint.x
        this.checkpointHint.y = nearCheckpoint.y - 40
      }
      
      // 检查交互键是否按下（F键）
      if (this.interactKey && Phaser.Input.Keyboard.JustDown(this.interactKey)) {
        this.activateCheckpoint(nearCheckpoint)
      }
    } else if (this.checkpointHint) {
      // 如果没有接近存档点，移除提示
      this.checkpointHint.destroy()
      this.checkpointHint = null
    }
  }
  
  activateCheckpoint(checkpoint) {
    // 激活存档点
    checkpoint.activate()
    
    // 确保runState对象存在
    if (!this.runState) {
      this.runState = {}
    }
    
    // 保存存档点状态到runState
    this.runState.lastCheckpoint = {
      id: checkpoint.id,
      x: checkpoint.x,
      y: checkpoint.y,
      levelId: this.levelId
    }
    
    // 保存玩家当前状态
    if (this.player) {
      this.runState.health = this.player.health;
      this.runState.maxHealth = this.player.maxHealth;
      this.runState.attack = this.player.attack;
      this.runState.defense = this.player.defense;
      this.runState.speed = this.player.speed;
    }
    
    // 更新最后激活的存档点引用
    this.lastActiveCheckpoint = checkpoint
    console.log('存档点已激活:', checkpoint.id, '位置:', {x: checkpoint.x, y: checkpoint.y});
    
    // 显示激活成功的提示
    this.updateCheckpointStatusText(`存档点：已激活 #${checkpoint.id}`)
    this.showFloatingText(checkpoint.x, checkpoint.y - 40, '存档点已激活', 0x00ff00)
  }
  
  updateCheckpointStatusText(text) {
    if (this.checkpointStatusText && text) {
      this.checkpointStatusText.setText(text)
    }
  }
  
  // 应用道具效果
  applyItemEffects() {
    // 应用永久道具效果
    if (this.playerData && this.playerData.activeItemEffects) {
      const effects = this.playerData.activeItemEffects
      
      // 应用护盾
      if (effects.shield && effects.shield > 0) {
        this.shieldValue = effects.shield
        this.createShieldEffect()
        this.showFloatingText(this.player.x, this.player.y - 50, `护盾 +${this.shieldValue}`, 0x00ffff)
      }
      
      // 应用无敌时间
      if (effects.invincibility && effects.invincibility > 0) {
        this.invincibilityTimer = effects.invincibility
        this.player.setTint(0xffff00)
        this.time.delayedCall(effects.invincibility, () => {
          this.player.clearTint()
          this.showFloatingText(this.player.x, this.player.y - 50, '无敌效果结束', 0xffff00)
        })
        this.showFloatingText(this.player.x, this.player.y - 50, `无敌 ${(effects.invincibility / 1000).toFixed(0)}秒`, 0xffff00)
      }
      
      // 应用双倍伤害次数
      if (effects.doubleDamage && effects.doubleDamage > 0) {
        this.doubleDamageCount = effects.doubleDamage
      }
      
      // 应用攻击范围扩大
      if (effects.rangeMultiplier && effects.rangeMultiplier > 1 && this.weapon) {
        this.weapon.config.range = Math.floor(this.weapon.config.range * effects.rangeMultiplier)
        this.weapon.config.originalRange = this.weapon.config.originalRange || this.weapon.config.range / effects.rangeMultiplier
      }
      
      // 应用敌人减速（延迟执行，确保敌人已完全生成）
      if (effects.enemySlow && effects.enemySlow > 0) {
        this.time.delayedCall(100, () => {
          this.enemies.forEach(enemy => {
            if (enemy && enemy.active && !enemy.isDead) {
              enemy.speed = Math.floor(enemy.speed * (1 - effects.enemySlow))
            }
          })
        })
      }
      
      // 保存永久效果到场景
      this.activeItemEffects = { ...effects }
    }
    
    // 应用临时道具效果
    if (this.playerData && this.playerData.tempItemEffects) {
      const tempEffects = this.playerData.tempItemEffects
      
      // 应用临时护盾
      if (tempEffects.tempShield && tempEffects.tempShield > 0) {
        const tempShieldValue = (this.shieldValue || 0) + tempEffects.tempShield
        this.shieldValue = tempShieldValue
        this.createShieldEffect()
        this.showFloatingText(this.player.x, this.player.y - 50, `临时护盾 +${tempEffects.tempShield}`, 0x00ffff)
      }
      
      // 应用敌人减速（延迟执行，确保敌人已完全生成）
      if (tempEffects.tempEnemySlow && tempEffects.tempEnemySlow > 0) {
        this.time.delayedCall(100, () => {
          this.enemies.forEach(enemy => {
            if (enemy && enemy.active && !enemy.isDead) {
              enemy.speed = Math.floor(enemy.speed * (1 - tempEffects.tempEnemySlow))
            }
          })
          this.showFloatingText(this.player.x, this.player.y - 50, `敌人减速 ${(tempEffects.tempEnemySlow * 100).toFixed(0)}%`, 0x8888ff)
        })
      }
      
      // 保存临时效果到场景（用于后续触发）
      this.tempItemEffects = { ...tempEffects }
    }
  }
  
  // 创建护盾特效
  createShieldEffect() {
    if (this.shieldSprite) {
      this.shieldSprite.destroy()
    }
    
    this.shieldSprite = this.add.graphics()
    this.shieldSprite.lineStyle(3, 0x00ffff, 0.8)
    this.shieldSprite.strokeCircle(0, 0, 30)
    
    // 让护盾跟随玩家
    this.tweens.add({
      targets: this.shieldSprite,
      alpha: { from: 0.3, to: 0.8 },
      duration: 1000,
      yoyo: true,
      repeat: -1
    })
  }
  
  // 消耗护盾
  consumeShield(damage) {
    if (this.shieldValue <= 0) {
      return damage
    }
    
    const absorbed = Math.min(this.shieldValue, damage)
    this.shieldValue -= absorbed
    
    // 显示护盾吸收特效
    if (absorbed > 0) {
      this.showFloatingText(this.player.x, this.player.y - 50, `护盾 -${Math.floor(absorbed)}`, 0x00ffff)
      // 创建护盾破裂特效
      this.createShieldBreakEffect()
    }
    
    // 如果护盾耗尽，移除特效
    if (this.shieldValue <= 0 && this.shieldSprite) {
      this.shieldSprite.destroy()
      this.shieldSprite = null
    }
    
    return damage - absorbed
  }
  
  // 创建护盾破裂特效
  createShieldBreakEffect() {
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2
      const particle = this.add.graphics()
      particle.fillStyle(0x00ffff, 1)
      particle.fillCircle(0, 0, 3)
      particle.x = this.player.x
      particle.y = this.player.y
      
      this.tweens.add({
        targets: particle,
        x: particle.x + Math.cos(angle) * 30,
        y: particle.y + Math.sin(angle) * 30,
        alpha: 0,
        duration: 300,
        onComplete: () => particle.destroy()
      })
    }
  }
  
  // 显示激活成功的提示（在activateCheckpoint方法中调用）
  showCheckpointActivatedMessage(checkpoint) {
    this.showFloatingText(checkpoint.x, checkpoint.y - 60, '存档点已激活！', 0x00ff00)
    
    // 移除提示文本
    if (this.checkpointHint) {
      this.checkpointHint.destroy()
      this.checkpointHint = null
    }
    
    // 更新UI状态文本
    if (this.checkpointStatusText) {
      this.checkpointStatusText.setText('存档点：已激活')
      this.checkpointStatusText.setFill('#00ff00')
    }
    
    // 播放存档音效
    // this.sound.play('checkpoint_activate')
    
    // 无论是否登录用户，都保存游戏状态（本地保存）
    this.saveGameState()
  }
}

