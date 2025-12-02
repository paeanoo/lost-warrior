import { Player } from '../entities/Player'
import { Enemy } from '../entities/Enemy'
import { Weapon } from '../entities/Weapon'
import { Item } from '../entities/Item'
import { Checkpoint } from '../entities/Checkpoint'
import { Storage } from '../../utils/storage'
import { authService } from '../../services/auth'
import { LEVELS, ENEMY_TYPES, WEAPONS, BIOMES, ITEM_TYPES, AREA_CONFIG, SHOP_ITEMS, PLAYER_CONFIG } from '../../config/gameConfig'
import { rollWeaponInstance, formatWeaponTooltip } from '../systems/roguelite'
import { AreaSystem, RuneSystem } from '../systems/areaSystem'

export class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' })
    this.player = null
    this.enemies = []
    this.items = [] // 道具数组
    this.platforms = null
    this.movingPlatforms = null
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
    this.worldWidth = this.sectionWidth * 3 // 缩短为3个屏幕宽度，节奏更紧凑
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
    this.tutorialHints = []
    this.ambientAudioPrepared = false
    this.soundscapeCtx = null
    this.soundscapeGain = null
    this.soundscapeOscillators = []
    this.sessionRewards = { gold: 0, exp: 0, enemies: 0, unlockedItems: [] }
    this.pendingDropTap = false
    this.nextLevelButton = null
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
  }

  rebindInput() {
    this.cursors = this.input.keyboard.createCursorKeys()
    this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE)
    this.attackKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.J)
    this.interactKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.F)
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
    this.playerData = Storage.getOrCreatePlayerData()
    // 初始化区域系统和符文系统
    this.areaSystem = new AreaSystem(this.levelId)
    this.runeSystem = new RuneSystem()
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
    this.movingPlatforms = this.physics.add.group({
      allowGravity: false,
      immovable: true
    })
    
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
    this.playerPlatformCollider = this.physics.add.collider(this.player, this.platforms)
    this.physics.add.collider(this.player, this.movingPlatforms, this.handleMovingPlatformCollision, null, this)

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


    this.events.once('shutdown', this.cleanupSoundscape, this)
    this.events.once('destroy', this.cleanupSoundscape, this)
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
          // 如果恢复失败（可能是 closed 状态），静默处理
          console.warn('无法恢复 AudioContext:', error)
          return
        })
      } else if (this.soundscapeCtx.state === 'closed') {
        // 如果已经关闭，无法使用
        return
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
        // 只有在不是 closed 状态时才尝试关闭
        if (this.soundscapeCtx.state !== 'closed') {
          this.soundscapeCtx.close().catch(() => {
            // 关闭失败，静默处理
          })
        }
      } catch (e) {
        // ignore
      }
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
    const palette = this.biomeConfig?.platform || {
      top: 0x228b22,
      soilLight: 0x8b4513,
      soilDark: 0x4a2c15,
      detail: 0xa0522d
    }
    const biomeId = this.biomeConfig?.id || 'default'
    const variants = [
      { key: 'base', accent: palette.detail },
      { key: 'accent', accent: this.biomeConfig?.decoration?.floraAccent || 0xfff07a },
      { key: 'stone', accent: this.biomeConfig?.decoration?.rock || 0x888888 }
    ]
    
    this.platformTextureKeys = variants.map((variant, index) => {
      const textureKey = `platform_${biomeId}_${variant.key}`
      if (!this.textures.exists(textureKey)) {
        const platformGraphics = this.add.graphics()
        const width = 100
        const height = 24
        const topHeight = 6
        
        // 土层
        platformGraphics.fillStyle(palette.soilDark, 1)
        platformGraphics.fillRect(0, topHeight, width, height - topHeight)
        platformGraphics.fillStyle(palette.soilLight, 0.8)
        for (let x = 0; x < width; x += 4) {
          platformGraphics.fillRect(x, topHeight + Phaser.Math.Between(0, 4), 3, 4)
        }
        
        // 顶部草皮
        platformGraphics.fillStyle(palette.top, 1)
        for (let x = 0; x < width; x += 2) {
          const grassHeight = Phaser.Math.Between(3, 6)
          platformGraphics.fillRect(x, 0, 2, grassHeight)
        }
        
        // 细节纹理
        platformGraphics.lineStyle(1, palette.detail, 0.5)
        for (let y = topHeight; y < height; y += 4) {
          platformGraphics.beginPath()
          platformGraphics.moveTo(0, y)
          platformGraphics.lineTo(width, y + Phaser.Math.Between(-1, 1))
          platformGraphics.strokePath()
        }
        
        // 额外主题装饰
        if (variant.key === 'accent') {
          platformGraphics.fillStyle(variant.accent, 0.9)
          for (let x = 10; x < width; x += 28) {
            platformGraphics.fillTriangle(x, topHeight, x + 6, 6, x + 12, topHeight)
          }
        } else if (variant.key === 'stone') {
          platformGraphics.fillStyle(variant.accent, 0.6)
          for (let x = 5; x < width; x += 18) {
            platformGraphics.fillRect(x, topHeight + 6, 10, 6)
          }
        } else {
          platformGraphics.fillStyle(variant.accent, 0.6)
          for (let i = 0; i < 12; i++) {
            const dotX = Phaser.Math.Between(0, width)
            const dotY = Phaser.Math.Between(topHeight + 4, height - 2)
            platformGraphics.fillCircle(dotX, dotY, 1.5)
          }
        }
        
        platformGraphics.generateTexture(textureKey, width, height)
    platformGraphics.destroy()
      }
      return textureKey
    })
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
    
    // 确保平台可见
    platform.setVisible(true)
    platform.setAlpha(1)
    
    platform.setScale(scaleX, scaleY)
    
    // 确保碰撞体精确匹配平台视觉大小
    // 平台纹理的基础宽度是100像素，高度是24像素（在createPlatformTextures中定义）
    // 直接使用基础尺寸 * 缩放来计算显示尺寸
    const baseWidth = 100
    const baseHeight = 24
    const displayWidth = baseWidth * scaleX
    const displayHeight = baseHeight * scaleY
    
    // 立即设置碰撞体大小，确保完全匹配视觉平台
    // 使用setSize的第三个参数true来保持中心对齐
    if (platform.body && platform.body.setSize) {
      platform.body.setSize(displayWidth, displayHeight, true)
      // 确保碰撞体位置正确（相对于平台中心）
      platform.body.setOffset(0, 0)
      // 刷新碰撞体以应用更改
      platform.refreshBody()
      
      // 验证：检查实际显示宽度和碰撞体宽度是否一致
      // 注意：displayWidth在设置缩放后应该立即更新，但为了确保准确性，我们使用计算值
      const actualDisplayWidth = platform.displayWidth
      if (actualDisplayWidth && Math.abs(actualDisplayWidth - displayWidth) > 1) {
        console.warn(`平台显示宽度不匹配: 计算值=${displayWidth}, Phaser显示宽度=${actualDisplayWidth}, x=${x}, scaleX=${scaleX}`)
        // 如果Phaser的displayWidth与计算值不一致，使用Phaser的值（更准确）
        platform.body.setSize(actualDisplayWidth, platform.displayHeight || displayHeight, true)
        platform.body.setOffset(0, 0)
        platform.refreshBody()
      }
      
      // 最终验证碰撞体大小
      if (Math.abs(platform.body.width - displayWidth) > 1) {
        console.error(`碰撞体宽度不匹配: 期望=${displayWidth}, 实际=${platform.body.width}, x=${x}, scaleX=${scaleX}`)
      }
    }
    
    // 调试：检查平台是否正确创建
    if (!platform.visible || platform.alpha < 0.1) {
      console.warn(`平台不可见: x=${x}, y=${y}, visible=${platform.visible}, alpha=${platform.alpha}, texture=${textureKey}`)
      platform.setVisible(true)
      platform.setAlpha(1)
    }
    
    // 确保平台有正确的纹理
    if (!platform.texture || !platform.texture.key) {
      console.error(`平台缺少纹理: x=${x}, y=${y}, textureKey=${textureKey}`)
      // 如果纹理无效，销毁平台避免空气墙
      platform.destroy()
      return null
    }
    
    // 注意：静态平台（staticGroup创建的）的body是StaticBody，
    // 它本身就是不可移动的，不需要调用setImmovable
    
    return platform
  }

  spawnMovingPlatform(x, y, scaleX = 1, range = 150, speed = 60, variantIndex = 1) {
    if (!this.movingPlatforms) return null
    const textureKey = this.getPlatformTexture(variantIndex)
    
    // 确保纹理存在，如果不存在则使用默认纹理
    if (!this.textures.exists(textureKey)) {
      console.warn(`移动平台纹理不存在: ${textureKey}，跳过创建`)
      // 如果纹理不存在，不创建平台，避免空气墙
      return null
    }
    
    const platform = this.physics.add.image(x, y, textureKey)
    if (!platform) return null
    
    // 确保平台可见
    platform.setVisible(true)
    platform.setAlpha(1)
    
    platform.setScale(scaleX, 1)
    platform.setImmovable(true)
    platform.body.allowGravity = false
    platform.body.setVelocityX(speed)
    platform.minX = x - range
    platform.maxX = x + range
    platform.variantIndex = variantIndex
    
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
    
    // 调试：检查移动平台是否正确创建
    if (!platform.visible || platform.alpha < 0.1) {
      console.warn(`移动平台不可见: x=${x}, y=${y}, visible=${platform.visible}, alpha=${platform.alpha}`)
      platform.setVisible(true)
      platform.setAlpha(1)
    }
    
    this.movingPlatforms.add(platform)
    return platform
  }

  handleMovingPlatformCollision(player, platform) {
    if (!player?.body || !platform?.body) return
    if (player.body.touching.down) {
      player.body.velocity.x += platform.body.velocity.x * 0.1
    }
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
    
    let sections = []
    
    if (levelId === 1) {
      // 关卡1：起始之地 - 简单连续平台，少量跳跃点
      sections = this.createLevel1Layout(screenWidth, groundY, midY, topY)
    } else if (levelId === 2) {
      // 关卡2：森林深处 - 更多移动平台，中等难度
      sections = this.createLevel2Layout(screenWidth, groundY, midY, topY)
    } else {
      // 关卡3：黑暗洞穴 - 复杂多层结构，更多挑战
      sections = this.createLevel3Layout(screenWidth, groundY, midY, topY)
    }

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

      section.movers?.forEach((mp, index) => {
        const targetY = mp.layer === 'top' ? topY : midY
        this.spawnMovingPlatform(
          mp.x,
          targetY,
          mp.scale || 1.5,
          mp.range || 160,
          mp.speed || 60,
          (variantBase + index) % this.platformTextureKeys.length
        )
      })

      this.addEnvironmentDecorations(section.range[0], section.range[1], section.variant)
    })
  }
  
  // 关卡1布局：简单连续平台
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
        range: [0, screenWidth],
        variant: 0,
        ground: createConnectedGround(50, screenWidth - 50, [2.5, 2.5, 2.5, 2.0, 2.0]),
        mid: [
          { x: 300, scale: 1.8 },
          { x: 700, scale: 1.7 },
          { x: 1050, scale: 1.9 }
        ],
        top: [
          { x: 500, scale: 1.4 },
          { x: 900, scale: 1.5 }
        ],
        movers: [
          { x: 200, layer: 'mid', scale: 1.6, range: 180, speed: 50 },
          { x: 800, layer: 'top', scale: 1.5, range: 200, speed: 45 }
        ]
      },
      {
        range: [screenWidth, screenWidth * 2],
        variant: 1,
        ground: createConnectedGround(screenWidth + 50, screenWidth * 2 - 50, [2.2, 2.0, 2.1, 2.3, 2.0]),
        mid: [
          { x: screenWidth + 250, scale: 1.8 },
          { x: screenWidth + 600, scale: 1.7 },
          { x: screenWidth + 950, scale: 1.9 }
        ],
        top: [
          { x: screenWidth + 450, scale: 1.4 },
          { x: screenWidth + 850, scale: 1.5 }
        ],
        movers: [
          { x: screenWidth + 350, layer: 'top', scale: 1.5, range: 220, speed: 50 },
          { x: screenWidth + 750, layer: 'mid', scale: 1.6, range: 180, speed: 55 }
        ]
      },
      {
        range: [screenWidth * 2, this.worldWidth],
        variant: 2,
        ground: createConnectedGround(screenWidth * 2 + 50, this.worldWidth - 50, [2.1, 2.0, 2.2, 2.3, 2.0, 2.2]),
        mid: [
          { x: screenWidth * 2 + 280, scale: 1.8 },
          { x: screenWidth * 2 + 650, scale: 1.7 },
          { x: this.worldWidth - 200, scale: 1.8 }
        ],
        top: [
          { x: screenWidth * 2 + 450, scale: 1.4 },
          { x: screenWidth * 2 + 850, scale: 1.5 }
        ],
        movers: [
          { x: screenWidth * 2 + 200, layer: 'mid', scale: 1.6, range: 200, speed: 55 },
          { x: screenWidth * 2 + 600, layer: 'top', scale: 1.5, range: 180, speed: 50 }
        ]
      }
    ]
  }
  
  // 关卡2布局：更多移动平台，垂直结构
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
    
    return [
      {
        range: [0, screenWidth],
        variant: 0,
        ground: createConnectedGround(50, screenWidth - 50, [2.0, 2.0, 2.0, 2.0, 2.0]),
        mid: [
          { x: 200, scale: 1.6 },
          { x: 500, scale: 1.8 },
          { x: 800, scale: 1.7 },
          { x: 1100, scale: 1.9 }
        ],
        top: [
          { x: 350, scale: 1.5 },
          { x: 650, scale: 1.4 },
          { x: 950, scale: 1.6 }
        ],
        movers: [
          { x: 150, layer: 'mid', scale: 1.5, range: 200, speed: 55 },
          { x: 450, layer: 'top', scale: 1.4, range: 180, speed: 50 },
          { x: 750, layer: 'mid', scale: 1.6, range: 220, speed: 60 },
          { x: 1050, layer: 'top', scale: 1.5, range: 200, speed: 52 }
        ]
      },
      {
        range: [screenWidth, screenWidth * 2],
        variant: 1,
        ground: createConnectedGround(screenWidth + 50, screenWidth * 2 - 50, [2.1, 2.1, 2.1, 2.1, 2.1]),
        mid: [
          { x: screenWidth + 180, scale: 1.7 },
          { x: screenWidth + 480, scale: 1.8 },
          { x: screenWidth + 780, scale: 1.6 },
          { x: screenWidth + 1080, scale: 1.9 }
        ],
        top: [
          { x: screenWidth + 330, scale: 1.5 },
          { x: screenWidth + 630, scale: 1.4 },
          { x: screenWidth + 930, scale: 1.6 }
        ],
        movers: [
          { x: screenWidth + 250, layer: 'top', scale: 1.5, range: 240, speed: 55 },
          { x: screenWidth + 550, layer: 'mid', scale: 1.6, range: 200, speed: 58 },
          { x: screenWidth + 850, layer: 'top', scale: 1.4, range: 220, speed: 52 },
          { x: screenWidth + 1150, layer: 'mid', scale: 1.7, range: 180, speed: 60 }
        ]
      },
      {
        range: [screenWidth * 2, this.worldWidth],
        variant: 2,
        ground: createConnectedGround(screenWidth * 2 + 50, this.worldWidth - 50, [2.2, 2.2, 2.2, 2.2, 2.2, 2.0]),
        mid: [
          { x: screenWidth * 2 + 200, scale: 1.8 },
          { x: screenWidth * 2 + 550, scale: 1.7 },
          { x: screenWidth * 2 + 900, scale: 1.9 },
          { x: this.worldWidth - 150, scale: 1.8 }
        ],
        top: [
          { x: screenWidth * 2 + 380, scale: 1.5 },
          { x: screenWidth * 2 + 730, scale: 1.6 },
          { x: this.worldWidth - 300, scale: 1.4 }
        ],
        movers: [
          { x: screenWidth * 2 + 300, layer: 'mid', scale: 1.6, range: 220, speed: 58 },
          { x: screenWidth * 2 + 650, layer: 'top', scale: 1.5, range: 200, speed: 55 },
          { x: screenWidth * 2 + 1000, layer: 'mid', scale: 1.7, range: 240, speed: 62 },
          { x: this.worldWidth - 250, layer: 'top', scale: 1.6, range: 200, speed: 56 }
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
    
    // 第三关特色：大平台连续结构，阶梯式平台，少量移动平台
    return [
      {
        range: [0, screenWidth],
        variant: 0,
        // 第一部分：连续的大平台地面，形成宽阔的战斗区域，并加入两处大间隙
        ground: createGroundWithGaps(0, screenWidth, [
          { scale: 3.0, gap: 170 },
          { scale: 2.7, gap: 150 },
          { scale: 2.6 }
        ]),
        // 阶梯式平台：从低到高，形成跳跃路径
        mid: [
          { x: 200, scale: 2.5 },   // 低阶梯
          { x: 500, scale: 2.8 },   // 中阶梯
          { x: 850, scale: 3.0 },   // 高阶梯
          { x: 1200, scale: 2.6 }   // 结束平台
        ],
        // 顶部平台：形成上层战斗区域
        top: [
          { x: 400, scale: 2.2 },
          { x: 750, scale: 2.5 },
          { x: 1100, scale: 2.3 }
        ],
        // 少量移动平台：只在关键位置
        movers: [
          { x: 600, layer: 'mid', scale: 2.0, range: 150, speed: 45 },
          { x: 1000, layer: 'top', scale: 2.0, range: 120, speed: 40 }
        ]
      },
      {
        range: [screenWidth, screenWidth * 2],
        variant: 1,
        // 第二部分：更宽的地面平台，形成大型战斗场地
        ground: createConnectedGround(screenWidth + 50, screenWidth * 2 - 50, [4.0, 4.5, 4.0, 3.5, 3.5]),
        // 双层平台结构：上下两层，需要垂直移动
        mid: [
          { x: screenWidth + 300, scale: 3.2 },
          { x: screenWidth + 700, scale: 3.5 },
          { x: screenWidth + 1100, scale: 3.0 }
        ],
        top: [
          { x: screenWidth + 150, scale: 2.8 },
          { x: screenWidth + 550, scale: 3.0 },
          { x: screenWidth + 950, scale: 2.9 },
          { x: screenWidth + 1300, scale: 2.7 }
        ],
        // 移动平台：连接上下层
        movers: [
          { x: screenWidth + 450, layer: 'mid', scale: 2.5, range: 180, speed: 50 },
          { x: screenWidth + 850, layer: 'top', scale: 2.3, range: 160, speed: 48 }
        ]
      },
      {
        range: [screenWidth * 2, this.worldWidth],
        variant: 2,
        // 第三部分：最终区域，超大地面平台，挑战区域，加入一处大间隙
        ground: createGroundWithGaps(screenWidth * 2, this.worldWidth, [
          { scale: 3.4 },
          { scale: 3.2, gap: 180 },
          { scale: 3.3 }
        ]),
        // 高台结构：形成最后的挑战
        mid: [
          { x: screenWidth * 2 + 250, scale: 3.5 },
          { x: screenWidth * 2 + 650, scale: 3.8 },
          { x: screenWidth * 2 + 1050, scale: 3.6 },
          { x: this.worldWidth - 200, scale: 3.4 }
        ],
        top: [
          { x: screenWidth * 2 + 400, scale: 3.2 },
          { x: screenWidth * 2 + 800, scale: 3.5 },
          { x: screenWidth * 2 + 1200, scale: 3.3 },
          { x: this.worldWidth - 150, scale: 3.0 }
        ],
        // 最终区域的移动平台：更快的速度
        movers: [
          { x: screenWidth * 2 + 500, layer: 'mid', scale: 2.8, range: 200, speed: 55 },
          { x: screenWidth * 2 + 900, layer: 'top', scale: 2.6, range: 180, speed: 52 },
          { x: this.worldWidth - 300, layer: 'mid', scale: 2.7, range: 170, speed: 50 }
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
      // 确保位置在平台上
      let spawnY = this.groundY - 20
      const platform = this.getPlatformAt(pos.x, this.groundY)
      if (platform) {
        spawnY = this.getPlatformSurfaceY(platform) - 16
      }
      const checkpoint = new Checkpoint(this, pos.x, spawnY, index + 1)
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
    
    // 根据关卡ID和难度添加更多存档点
    const areaCount = this.levelConfig?.areaCount || AREA_CONFIG.TOTAL_AREAS || 6
    const areaWidth = AREA_CONFIG.AREA_WIDTH
    
    // 最多两个额外存档点：中段和BOSS前
    const midAreaIndex = Math.max(1, Math.floor(areaCount / 2) - 1)
    const midX = areaWidth * midAreaIndex + areaWidth * 0.5
    positions.push({ x: midX, y: this.groundY })
    
    const bossAreaStart = areaWidth * (areaCount - 1)
    positions.push({ x: bossAreaStart - areaWidth * 0.2, y: this.groundY })
    
    return positions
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
    
    for (let x = startX + 180; x < endX; x += Phaser.Math.Between(280, 420)) {
      const tree = this.add.sprite(x, 640, textures.tree)
      tree.setDepth(depthBase)
      tree.setScale(Phaser.Math.FloatBetween(0.9, 1.3))
    }
    
    for (let x = startX + 140; x < endX; x += Phaser.Math.Between(200, 360)) {
      const stone = this.add.sprite(x, 660, textures.stone)
      stone.setDepth(depthBase - 1)
      stone.setScale(Phaser.Math.FloatBetween(0.6, 1.2))
    }
    
    for (let x = startX + 80; x < endX; x += Phaser.Math.Between(140, 260)) {
      const grass = this.add.sprite(x, 662, textures.grass)
      grass.setDepth(depthBase)
      grass.setScale(Phaser.Math.FloatBetween(0.8, 1.4))
    }

    // 发光晶石
    for (let x = startX + 220; x < endX; x += Phaser.Math.Between(360, 520)) {
      const crystal = this.add.sprite(x, 640, textures.crystal)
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
    if (typeof this.platforms.getChildren === 'function') {
      return this.platforms.getChildren()
    }
    return this.platforms.children?.entries || []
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
      this.physics.add.collider(orb, this.platforms)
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
    if (y > groundY + 80) return false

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
    const staticPlatforms = this.getStaticPlatforms()
    const movingPlatforms = this.movingPlatforms?.getChildren ? this.movingPlatforms.getChildren() : []
    const platforms = [...staticPlatforms, ...movingPlatforms]
    platforms.forEach(platform => {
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
    if (!this.platforms) return null
    let nearestPlatform = null
    let nearestDistance = Infinity
    const staticPlatforms = this.platforms?.children?.entries || []
    staticPlatforms.forEach(platform => {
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
    
    // 添加地面平台上的位置 - 增加密度
    const staticPlatforms = this.getStaticPlatforms()
    const groundPlatforms = staticPlatforms.filter(p => 
      Math.abs(p.y - groundY) < 10 && p.x >= 180
    )
    groundPlatforms.forEach(platform => {
      const bounds = this.getPlatformBounds(platform)
      if (!bounds) return
      const platformWidth = bounds.width
      const spacing = Math.max(150, platformWidth / 5)
      for (let x = bounds.left + 100; x < bounds.right - 100; x += spacing) {
        recordPosition(platform, x, 60)
      }
    })
    
    // 添加所有其他平台上的位置 - 确保上层平台也有敌人
    const otherPlatforms = staticPlatforms.filter(p => 
      Math.abs(p.y - groundY) >= 10 && p.x >= 180
    )
    otherPlatforms.forEach(platform => {
      const bounds = this.getPlatformBounds(platform)
      if (!bounds) return
      const platformWidth = bounds.width
      const spacing = Math.max(120, platformWidth / 4)
      for (let x = bounds.left + 80; x < bounds.right - 80; x += spacing) {
        recordPosition(platform, x, 40)
      }
    })
    
    // 过滤掉不可到达的位置
    const reachablePositions = availablePositions.filter(pos => {
      return pos.x >= 180 && this.isPositionReachable(pos.x, pos.y)
    })

    // 按区域生成敌人
    const selectedPositions = []
    const playerStrength = this.runeSystem ? this.runeSystem.getPlayerStrength() : 0
    const difficultyMultiplier = playerStrength > 4 ? 1.15 : playerStrength < 2 ? 0.9 : 1.0
    
    for (let areaId = 1; areaId <= AREA_CONFIG.TOTAL_AREAS; areaId++) {
      const area = this.areaSystem.areas[areaId - 1]
      if (!area) continue
      
      // 获取该区域的敌人组合
      const composition = this.areaSystem.getEnemyComposition(areaId)
      if (!composition) continue
      
      // 计算该区域的敌人总数
      let totalEnemies = 0
      Object.values(composition).forEach(count => {
        totalEnemies += count
      })
      
      // 应用难度调整
      totalEnemies = Math.floor(totalEnemies * difficultyMultiplier)
      
      // 获取该区域内的可用位置
      const areaPositions = reachablePositions.filter(pos => 
        pos.x >= area.startX && pos.x < area.endX
      )
      
      // 打乱位置
      const shuffledAreaPositions = Phaser.Utils.Array.Shuffle(areaPositions)
      
      // 生成敌人
      let positionIndex = 0
      Object.entries(composition).forEach(([enemyType, count]) => {
        const adjustedCount = Math.floor(count * difficultyMultiplier)
        for (let i = 0; i < adjustedCount && positionIndex < shuffledAreaPositions.length; i++) {
          const pos = shuffledAreaPositions[positionIndex]
          positionIndex++
          
          selectedPositions.push({
            ...pos,
            type: enemyType
          })
        }
      })
      
      // 如果位置不够，使用备用位置
      if (positionIndex < totalEnemies) {
        const basePlatforms = groundPlatforms.length > 0 ? groundPlatforms : staticPlatforms
        for (let i = positionIndex; i < totalEnemies; i++) {
          const platform = basePlatforms[i % basePlatforms.length]
          const bounds = this.getPlatformBounds(platform)
          const safeLeft = Math.max(area.startX + 60, bounds ? bounds.left + 60 : 200)
          const safeRight = Math.min(area.endX - 60, bounds ? bounds.right - 60 : this.worldWidth - 200)
          const fallbackX = Phaser.Math.Clamp(
            safeLeft + Phaser.Math.Between(0, Math.max(60, safeRight - safeLeft)),
            area.startX + 60,
            area.endX - 60
          )
          // 修复：如果 bounds 为 null，使用 groundY - 20 作为平台顶部（地面平台）
          const fallbackTop = bounds ? bounds.top : (groundY - 20)
          const fallbackY = fallbackTop - 20
          
          // 随机选择敌人类型
          const enemyTypes = Object.keys(composition)
          const randomType = enemyTypes[Math.floor(Math.random() * enemyTypes.length)]
          
          selectedPositions.push({
            x: fallbackX,
            y: fallbackY,
            platformTop: fallbackTop,
            platformY: bounds ? bounds.centerY : groundY,
            platformRef: platform,
            type: randomType
          })
        }
      }
    }

    // 保存生成数据，便于后续按照存档点重生
    this.enemySpawnData = selectedPositions.map((pos, index) => ({
      ...pos,
      spawnId: index
    }))
    
    // 创建敌人（确保在创建敌人后再应用道具效果，防止开局伤害）
    this.enemySpawnData.forEach(pos => {
      const enemy = this.spawnEnemyAtPosition(pos)
      if (enemy) {
        this.enemies.push(enemy)
      }
    })
    
    // 确保击败敌人数量初始化为0（在敌人创建后）
    if (this.sessionRewards) {
      this.sessionRewards.enemies = 0
    }
  }

  spawnEnemyAtPosition(pos) {
    if (!pos) return null
    // 计算敌人难度：关卡难度 + 玩家等级调整（每级+0.1，最多+2）
    const playerLevel = this.playerData?.level || 1
    const levelDifficulty = this.levelConfig.difficulty || 1
    const playerLevelBonus = Math.min((playerLevel - 1) * 0.1, 2.0) // 最多+2难度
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
      // 先添加碰撞器，防止掉落
      this.physics.add.collider(enemy, this.platforms, null, null, this)
      if (this.movingPlatforms) {
        this.physics.add.collider(enemy, this.movingPlatforms, null, null, this)
      }
    } else {
      enemy.body.setAllowGravity(false)
      enemy.body.setCollideWorldBounds(false)
    }
    
    // 根据平台表面重新定位，确保落在平台上方
    const bodyHeight = enemy.body?.height || enemy.height || 32
    let platformTop = pos.platformTop
    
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
        if (nearestPlatform) {
          const surfaceY = this.getPlatformSurfaceY(nearestPlatform)
          if (surfaceY !== null) {
            enemy.setY(surfaceY - bodyHeight / 2)
            enemy.body.updateFromGameObject()
          }
        } else {
          // 如果找不到平台，放到地面上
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
          if (nearestPlatform) {
            const surfaceY = this.getPlatformSurfaceY(nearestPlatform)
            if (surfaceY !== null) {
              enemy.setY(surfaceY - (enemy.body?.height || enemy.height || 32) / 2)
              enemy.body.updateFromGameObject()
              // 重置速度
              if (enemy.body) {
                enemy.body.setVelocityY(0)
                enemy.body.setVelocityX(0)
              }
            }
          }
        } else {
          // 正常的位置检查
          const footY = enemy.y + (enemy.body?.height || enemy.height || 32) / 2 + 5
          if (!this.isPointOnPlatform(enemy.x, footY, 10, 15)) {
            const nearestPlatform = this.findNearestPlatformForEnemy(enemy.x, enemy.y)
            if (nearestPlatform) {
              const surfaceY = this.getPlatformSurfaceY(nearestPlatform)
              if (surfaceY !== null) {
                enemy.setY(surfaceY - (enemy.body?.height || enemy.height || 32) / 2)
                enemy.body.updateFromGameObject()
              }
            }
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
    
    // 仅重生存档点之后的敌人
    this.enemySpawnData
      .filter(pos => pos.x >= boundary)
      .forEach(pos => {
        const enemy = this.spawnEnemyAtPosition(pos)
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
      this.physics.add.collider(item, this.platforms)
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
      progressText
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
    
    // 计算敌人击败进度
    const totalEnemies = this.levelConfig.enemyCount || 10
    const activeEnemies = this.enemies.filter(e => e && e.active && !e.isDead).length
    // 使用sessionRewards.enemies作为击败数量，确保不会出现负数
    const defeatedEnemies = Math.max(0, Math.min(this.sessionRewards?.enemies || 0, totalEnemies))
    const progressPercent = Math.min(1, Math.max(0, defeatedEnemies / totalEnemies))
    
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
    
    // 处理T键打开属性页面
    if (this.attributesKey && Phaser.Input.Keyboard.JustDown(this.attributesKey)) {
      this.scene.pause()
      const openAttributesEvent = new CustomEvent('openAttributes')
      window.dispatchEvent(openAttributesEvent)
      return
    }
    
    // 检查暂停键
    if (this.pauseKey && Phaser.Input.Keyboard.JustDown(this.pauseKey)) {
      this.togglePause()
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

    // 跳跃 - 支持空格和W键
    // 改进跳跃检测：不仅检查touching.down，还检查blocked.down，确保能正常跳跃
    const jumpPressed = (this.spaceKey && Phaser.Input.Keyboard.JustDown(this.spaceKey)) || 
                       (this.wasd?.up && Phaser.Input.Keyboard.JustDown(this.wasd.up))
    if (jumpPressed) {
      const body = this.player.body
      // 检查是否在地面上：touching.down 或 blocked.down，且不在穿透平台状态
      const canJump = (body.touching?.down || body.blocked?.down) && !this.playerDroppingState
      if (canJump) {
        this.player.jump()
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

    // 只在需要时更新UI（每0.1秒或生命值变化时）
    this.updateUI()
  }
  
  updateMovingPlatforms(delta) {
    if (!this.movingPlatforms) return
    const platforms = this.movingPlatforms.getChildren()
    platforms.forEach(platform => {
      if (!platform?.body) return
      if (platform.minX !== undefined && platform.x <= platform.minX && platform.body.velocity.x < 0) {
        platform.body.setVelocityX(Math.abs(platform.body.velocity.x))
      } else if (platform.maxX !== undefined && platform.x >= platform.maxX && platform.body.velocity.x > 0) {
        platform.body.setVelocityX(-Math.abs(platform.body.velocity.x))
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
  
  // 已移除updateMaxPlayerX - 不再限制玩家移动
  
  // 创建传送门
  createPortal() {
    // 确保传送门在可到达的地面平台上（最后一个区域的地面平台）
    const screenWidth = this.sectionWidth || 1280
    const groundY = this.groundY // 地面Y坐标 (680)
    // 找到最后一个地面平台（区域5的地面平台）
    const lastGroundPlatform = this.getGroundPlatforms()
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
    this.playerPlatformCollider = this.physics.add.collider(this.player, this.platforms)
    this.physics.add.collider(this.player, this.movingPlatforms, this.handleMovingPlatformCollision, null, this)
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

