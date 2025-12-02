import { ENEMY_TYPES } from '../../config/gameConfig'

export class Enemy extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, type = ENEMY_TYPES.NORMAL, difficulty = 1) {
    super(scene, x, y, 'enemy')
    
    scene.add.existing(this)
    scene.physics.add.existing(this)
    
    this.setCollideWorldBounds(false) // 不使用世界边界，使用平台碰撞
    this.body.setSize(32, 32)
    this.body.setCollideWorldBounds(false) // 确保不会与世界边界碰撞导致问题
    
    // 根据类型设置属性
    this.type = type
    this.difficulty = difficulty
    
    this.isFlying = false
    this.baseY = y
    this.hoverTimer = 0
    this.isFrozen = false
    this.freezeTimer = 0
    this.originalSpeed = 0

    switch (type) {
      case ENEMY_TYPES.NORMAL:
        this.health = 20 * difficulty // 降低血量，让战斗更快
        this.maxHealth = this.health
        this.damage = 8 * difficulty // 增加伤害
        this.speed = 80 + (difficulty * 15) // 从50提升到80
        this.color = 0xff6b6b
        this.accentColor = 0xffb7b7
        // 普通敌人有概率使用远程攻击
        this.isRanged = Phaser.Math.Between(0, 100) < 20 // 20%概率是远程
        if (this.isRanged) {
          this.rangedAttackRange = 350
          this.rangedAttackCooldown = 2500
        }
        break
      case ENEMY_TYPES.ELITE:
        this.health = 40 * difficulty // 降低血量
        this.maxHealth = this.health
        this.damage = 12 * difficulty // 增加伤害
        this.speed = 120 + (difficulty * 20) // 从80提升到120
        this.color = 0xffa500
        this.accentColor = 0xffdf8a
        // 精英敌人有更高概率使用远程攻击
        this.isRanged = Phaser.Math.Between(0, 100) < 50 // 50%概率是远程精英
        if (this.isRanged) {
          this.rangedAttackRange = 450
          this.rangedAttackCooldown = 2000
        }
        break
      case ENEMY_TYPES.BOSS:
        this.health = 150 * difficulty // 降低血量，但保持挑战性
        this.maxHealth = this.health
        this.damage = 25 * difficulty // 增加伤害
        this.speed = 140 + (difficulty * 25) // 从100提升到140
        this.color = 0xff0000
        this.accentColor = 0xff6666
        this.setScale(1.5)
        // BOSS有更高概率使用远程攻击
        this.isRanged = Phaser.Math.Between(0, 100) < 60 // 60%概率是远程BOSS
        if (this.isRanged) {
          this.rangedAttackRange = 550
          this.rangedAttackCooldown = 2200
        }
        break
      case ENEMY_TYPES.SCARAB:
        this.health = 25 * difficulty
        this.maxHealth = this.health
        this.damage = 10 * difficulty // 增加伤害
        this.speed = 150 + (difficulty * 18) // 从110提升到150
        this.color = 0xff4b6b
        this.accentColor = 0xffb347
        this.isFlying = true
        // 飞行敌人有概率使用远程攻击
        this.isRanged = Phaser.Math.Between(0, 100) < 30 // 30%概率是远程
        if (this.isRanged) {
          this.rangedAttackRange = 400
          this.rangedAttackCooldown = 2000
        }
        // 为每个甲虫生成随机的飞行参数，让它们的运动各不相同
        this.flightPhase = Phaser.Math.Between(0, 628) / 100 // 0-2π的随机相位
        this.flightSpeed = 0.003 + Math.random() * 0.004 // 0.003-0.007的随机速度
        this.hoverAmplitude = 40 + Math.random() * 40 // 40-80像素的随机浮动幅度
        this.hoverFrequency = 2 + Math.random() * 3 // 2-5的随机频率
        this.verticalFrequency = 3 + Math.random() * 3 // 3-6的随机垂直频率
        this.verticalAmplitude = 25 + Math.random() * 25 // 25-50像素的随机垂直幅度
        this.horizontalWander = Math.random() * 0.5 + 0.2 // 水平随机游走强度
        this.wanderTimer = 0
        this.wanderDirection = Phaser.Math.Between(0, 1) === 0 ? -1 : 1
        this.heightOffset = -60 - Math.random() * 60 // -60到-120的随机高度偏移（飞得更高）
        break
      case ENEMY_TYPES.TANK:
        this.health = 120 * difficulty
        this.maxHealth = this.health
        this.damage = 15 * difficulty
        this.speed = 60 + (difficulty * 10) // 从35提升到60
        this.color = 0x9a5b2a
        this.accentColor = 0xffc857
        break
      case ENEMY_TYPES.GHOST:
        this.health = 20 * difficulty
        this.maxHealth = this.health
        this.damage = 8 * difficulty // 增加伤害
        this.speed = 130 + (difficulty * 15)
        this.color = 0x9b59b6
        this.accentColor = 0xc39bd3
        this.isFlying = true // 幽灵可以飞行
        // 幽灵有概率使用远程攻击
        this.isRanged = Phaser.Math.Between(0, 100) < 25 // 25%概率是远程
        if (this.isRanged) {
          this.rangedAttackRange = 380
          this.rangedAttackCooldown = 2300
        }
        break
      case ENEMY_TYPES.SLIME:
        this.health = 15 * difficulty
        this.maxHealth = this.health
        this.damage = 3 * difficulty
        this.speed = 40 + (difficulty * 8)
        this.color = 0x8e44ad  // 改为紫色，避免与绿色背景混淆
        this.accentColor = 0xbb8fce
        break
      case ENEMY_TYPES.ARCHER:
        this.health = 35 * difficulty
        this.maxHealth = this.health
        this.damage = 12 * difficulty // 增加伤害
        this.speed = 60 + (difficulty * 10)
        this.color = 0x3498db
        this.accentColor = 0x85c1e9
        this.isRanged = true // 标记为远程攻击
        this.rangedAttackRange = 500 // 弓箭手攻击范围更远
        this.rangedAttackCooldown = 1600 // 攻击速度更快
        break
    }
    
    this.body.setAllowGravity(!this.isFlying)
    // 确保非飞行敌人有正确的碰撞体，防止穿过地面
    if (this.isFlying) {
      this.body.setSize(28, 18)
      this.body.setCollideWorldBounds(false)
    } else {
      // 非飞行敌人必须与平台碰撞
      this.body.setCollideWorldBounds(false)
      if (type === ENEMY_TYPES.TANK) {
        this.body.setSize(36, 32)
      } else if (type === ENEMY_TYPES.SLIME) {
        this.body.setSize(24, 24)
      } else if (type === ENEMY_TYPES.ARCHER) {
        this.body.setSize(30, 32)
      } else {
        this.body.setSize(32, 32)
      }
    }

    // 创建敌人图形
    this.createEnemyGraphics()
    
    // AI状态
    this.direction = Phaser.Math.Between(0, 1) === 0 ? -1 : 1
    this.moveTimer = 0
    this.attackCooldown = 0
    
    // 远程攻击相关
    this.projectiles = [] // 存储远程投射物
    this.rangedAttackRange = 400 // 远程攻击范围
    this.rangedAttackCooldown = 2000 // 远程攻击冷却时间（毫秒）
    this.lastRangedAttack = 0 // 上次远程攻击时间
    
    // 死亡状态标记
    this.isDead = false
    
    // 创建血条UI
    this.createHealthBar()
  }
  
  createHealthBar() {
    // 创建血条背景
    this.healthBarBg = this.scene.add.rectangle(0, -this.height / 2 - 8, this.width, 4, 0x000000, 0.8)
    this.healthBarBg.setOrigin(0.5, 0.5)
    this.healthBarBg.setDepth(15)
    
    // 创建血条填充
    this.healthBarFill = this.scene.add.rectangle(0, -this.height / 2 - 8, this.width, 4, 0xff0000, 1)
    this.healthBarFill.setOrigin(0.5, 0.5)
    this.healthBarFill.setDepth(16)
    
    // 初始状态隐藏血条（只在受伤时显示）
    this.healthBarBg.setAlpha(0)
    this.healthBarFill.setAlpha(0)
    this.healthBarVisibleTimer = 0
  }
  
  updateHealthBar() {
    if (!this.healthBarBg || !this.healthBarFill) return
    
    // 更新血条位置（跟随敌人）
    this.healthBarBg.x = this.x
    this.healthBarBg.y = this.y - this.height / 2 - 8
    this.healthBarFill.x = this.x
    this.healthBarFill.y = this.y - this.height / 2 - 8
    
    // 更新血条长度
    const healthPercent = Math.max(0, Math.min(1, this.health / this.maxHealth))
    this.healthBarFill.width = this.width * healthPercent
    
    // 根据血量改变颜色
    if (healthPercent > 0.6) {
      this.healthBarFill.setFillStyle(0x00ff00) // 绿色
    } else if (healthPercent > 0.3) {
      this.healthBarFill.setFillStyle(0xffff00) // 黄色
    } else {
      this.healthBarFill.setFillStyle(0xff0000) // 红色
    }
  }
  
  showHealthBar() {
    if (!this.healthBarBg || !this.healthBarFill) return
    this.healthBarBg.setAlpha(1)
    this.healthBarFill.setAlpha(1)
    this.healthBarVisibleTimer = 3000 // 显示3秒
  }

  createEnemyGraphics() {
    // 根据敌人类型创建精细的像素风格外观
    const graphics = this.scene.add.graphics()
    const pixelSize = 2
    const size = this.type === ENEMY_TYPES.BOSS ? 48 : this.type === ENEMY_TYPES.TANK ? 40 : 32
    const textureKey = `enemy_${this.type}`
    
    if (this.type === ENEMY_TYPES.NORMAL) {
      this.createNormalEnemy(graphics, pixelSize, size)
    } else if (this.type === ENEMY_TYPES.ELITE) {
      this.createEliteEnemy(graphics, pixelSize, size)
    } else if (this.type === ENEMY_TYPES.BOSS) {
      this.createBossEnemy(graphics, pixelSize, size)
    } else if (this.type === ENEMY_TYPES.SCARAB) {
      this.createScarabEnemy(graphics, pixelSize, size)
    } else if (this.type === ENEMY_TYPES.TANK) {
      this.createTankEnemy(graphics, pixelSize, size)
    } else if (this.type === ENEMY_TYPES.GHOST) {
      this.createGhostEnemy(graphics, pixelSize, size)
    } else if (this.type === ENEMY_TYPES.SLIME) {
      this.createSlimeEnemy(graphics, pixelSize, size)
    } else if (this.type === ENEMY_TYPES.ARCHER) {
      this.createArcherEnemy(graphics, pixelSize, size)
    }
    
    graphics.generateTexture(textureKey, size, size)
    graphics.destroy()
    this.setTexture(textureKey)
    
    // 创建动画
    this.createAnimations(textureKey)
  }
  
  createNormalEnemy(graphics, pixelSize, size) {
    // 普通敌人 - 改进的小型怪物设计，更精致
    const bodyColor = 0xff6b6b
    const bodyDark = 0xcc5555
    const bodyLight = 0xff8888
    const eyeColor = 0xffffff
    const eyePupil = 0x000000
    const mouthColor = 0x000000
    const accentColor = 0xff4444
    
    // 身体主体（更圆润的椭圆形）
    this.drawPixelCircle(graphics, size/2, size/2 + 2, 12, bodyColor, pixelSize)
    this.drawPixelCircle(graphics, size/2, size/2, 10, bodyDark, pixelSize)
    // 高光
    this.drawPixelCircle(graphics, size/2 - 2, size/2 - 2, 4, bodyLight, pixelSize)
    
    // 身体细节纹理
    this.drawPixelRect(graphics, 5, 10, 6, 1, accentColor, pixelSize)
    this.drawPixelRect(graphics, 6, 12, 4, 1, accentColor, pixelSize)
    
    // 眼睛（更大更生动）
    this.drawPixelRect(graphics, 5, 7, 4, 4, eyeColor, pixelSize)
    this.drawPixelRect(graphics, 11, 7, 4, 4, eyeColor, pixelSize)
    this.drawPixelRect(graphics, 6, 8, 2, 2, eyePupil, pixelSize)
    this.drawPixelRect(graphics, 12, 8, 2, 2, eyePupil, pixelSize)
    // 眼睛高光
    this.drawPixelRect(graphics, 7, 8, 1, 1, 0xffffff, pixelSize)
    this.drawPixelRect(graphics, 13, 8, 1, 1, 0xffffff, pixelSize)
    
    // 嘴巴（更细致的表情）
    this.drawPixelRect(graphics, 7, 14, 6, 2, mouthColor, pixelSize)
    this.drawPixelRect(graphics, 8, 15, 4, 1, accentColor, pixelSize)
    
    // 小角（更精致）
    this.drawPixelRect(graphics, 5, 3, 3, 4, bodyDark, pixelSize)
    this.drawPixelRect(graphics, 12, 3, 3, 4, bodyDark, pixelSize)
    this.drawPixelRect(graphics, 6, 2, 1, 2, accentColor, pixelSize)
    this.drawPixelRect(graphics, 13, 2, 1, 2, accentColor, pixelSize)
    
    // 小爪子
    this.drawPixelRect(graphics, 2, 18, 2, 3, bodyDark, pixelSize)
    this.drawPixelRect(graphics, 16, 18, 2, 3, bodyDark, pixelSize)
  }
  
  createEliteEnemy(graphics, pixelSize, size) {
    // 精英敌人 - 改进的中型怪物，更精致的盔甲设计
    const bodyColor = 0xffa500
    const bodyDark = 0xcc8800
    const bodyLight = 0xffcc44
    const armorColor = 0x666666
    const armorLight = 0xaaaaaa
    const armorDark = 0x444444
    const eyeColor = 0xff0000
    const eyeGlow = 0xff6666
    const eyePupil = 0x000000
    
    // 身体主体
    this.drawPixelRect(graphics, 4, 8, 8, 12, bodyColor, pixelSize)
    this.drawPixelRect(graphics, 2, 10, 12, 8, bodyColor, pixelSize)
    // 身体高光
    this.drawPixelRect(graphics, 5, 11, 2, 3, bodyLight, pixelSize)
    this.drawPixelRect(graphics, 9, 11, 2, 3, bodyLight, pixelSize)
    
    // 精致盔甲（多层设计）
    this.drawPixelRect(graphics, 3, 6, 10, 4, armorDark, pixelSize)
    this.drawPixelRect(graphics, 4, 7, 8, 2, armorColor, pixelSize)
    this.drawPixelRect(graphics, 5, 4, 6, 2, armorLight, pixelSize)
    // 盔甲装饰
    this.drawPixelRect(graphics, 6, 5, 4, 1, 0xffffff, pixelSize)
    
    // 眼睛（红色发光，更生动）
    this.drawPixelRect(graphics, 4, 9, 3, 3, eyeGlow, pixelSize)
    this.drawPixelRect(graphics, 11, 9, 3, 3, eyeGlow, pixelSize)
    this.drawPixelRect(graphics, 5, 10, 2, 2, eyeColor, pixelSize)
    this.drawPixelRect(graphics, 12, 10, 2, 2, eyeColor, pixelSize)
    this.drawPixelRect(graphics, 5, 11, 1, 1, eyePupil, pixelSize)
    this.drawPixelRect(graphics, 12, 11, 1, 1, eyePupil, pixelSize)
    
    // 手臂（带盔甲）
    this.drawPixelRect(graphics, 0, 12, 3, 6, bodyColor, pixelSize)
    this.drawPixelRect(graphics, 15, 12, 3, 6, bodyColor, pixelSize)
    this.drawPixelRect(graphics, 0, 13, 2, 2, armorColor, pixelSize)
    this.drawPixelRect(graphics, 16, 13, 2, 2, armorColor, pixelSize)
    
    // 腿部（更粗壮）
    this.drawPixelRect(graphics, 5, 20, 3, 4, bodyColor, pixelSize)
    this.drawPixelRect(graphics, 10, 20, 3, 4, bodyColor, pixelSize)
    this.drawPixelRect(graphics, 6, 22, 1, 2, bodyDark, pixelSize)
    this.drawPixelRect(graphics, 11, 22, 1, 2, bodyDark, pixelSize)
  }
  
  createBossEnemy(graphics, pixelSize, size) {
    // BOSS敌人 - 大型怪物，有复杂设计
    const bodyColor = 0xff0000
    const bodyDark = 0xcc0000
    const bodyLight = 0xff4444
    const armorColor = 0x444444
    const eyeColor = 0xffff00
    const eyePupil = 0x000000
    const spikeColor = 0x222222
    
    // 主体
    this.drawPixelRect(graphics, 8, 12, 16, 20, bodyColor, pixelSize)
    this.drawPixelRect(graphics, 4, 16, 24, 12, bodyColor, pixelSize)
    
    // 高光和阴影
    this.drawPixelRect(graphics, 10, 16, 4, 4, bodyLight, pixelSize)
    this.drawPixelRect(graphics, 18, 16, 4, 4, bodyLight, pixelSize)
    this.drawPixelRect(graphics, 12, 24, 8, 4, bodyDark, pixelSize)
    
    // 盔甲板
    this.drawPixelRect(graphics, 6, 10, 20, 6, armorColor, pixelSize)
    this.drawPixelRect(graphics, 8, 8, 16, 2, armorColor, pixelSize)
    
    // 尖刺
    for (let i = 0; i < 5; i++) {
      this.drawPixelRect(graphics, 6 + i * 4, 6, 2, 4, spikeColor, pixelSize)
    }
    
    // 大眼（发光）
    this.drawPixelRect(graphics, 10, 18, 4, 4, eyeColor, pixelSize)
    this.drawPixelRect(graphics, 18, 18, 4, 4, eyeColor, pixelSize)
    this.drawPixelRect(graphics, 11, 19, 2, 2, eyePupil, pixelSize)
    this.drawPixelRect(graphics, 19, 19, 2, 2, eyePupil, pixelSize)
    
    // 手臂
    this.drawPixelRect(graphics, 0, 20, 6, 10, bodyColor, pixelSize)
    this.drawPixelRect(graphics, 26, 20, 6, 10, bodyColor, pixelSize)
    
    // 腿部
    this.drawPixelRect(graphics, 10, 32, 4, 8, bodyColor, pixelSize)
    this.drawPixelRect(graphics, 18, 32, 4, 8, bodyColor, pixelSize)
  }

  createScarabEnemy(graphics, pixelSize, size) {
    const wingColor = 0xffc857
    const wingGlow = 0xfff0b5
    const bodyColor = this.color
    const eyeColor = 0xffffff
    const eyePupil = 0x000000
    
    // 翅膀
    this.drawPixelRect(graphics, 2, 6, 4, 8, wingColor, pixelSize)
    this.drawPixelRect(graphics, 12, 6, 4, 8, wingColor, pixelSize)
    this.drawPixelRect(graphics, 3, 5, 2, 10, wingGlow, pixelSize)
    this.drawPixelRect(graphics, 13, 5, 2, 10, wingGlow, pixelSize)
    
    // 身体
    this.drawPixelRect(graphics, 6, 6, 8, 12, bodyColor, pixelSize)
    this.drawPixelRect(graphics, 7, 4, 6, 4, bodyColor, pixelSize)
    
    // 纹理
    this.drawPixelRect(graphics, 7, 8, 6, 1, this.accentColor, pixelSize)
    this.drawPixelRect(graphics, 7, 11, 6, 1, this.accentColor, pixelSize)
    
    // 眼睛
    this.drawPixelRect(graphics, 8, 6, 2, 2, eyeColor, pixelSize)
    this.drawPixelRect(graphics, 10, 6, 2, 2, eyeColor, pixelSize)
    this.drawPixelRect(graphics, 8, 7, 1, 1, eyePupil, pixelSize)
    this.drawPixelRect(graphics, 11, 7, 1, 1, eyePupil, pixelSize)
  }

  createTankEnemy(graphics, pixelSize, size) {
    const armor = this.color
    const armorDark = 0x5a2e12
    const armorLight = this.accentColor
    const eyeColor = 0xfff5d7
    const spikeColor = 0x2d1207

    // 身体
    this.drawPixelRect(graphics, 6, 10, 16, 14, armor, pixelSize)
    this.drawPixelRect(graphics, 4, 16, 20, 10, armor, pixelSize)

    // 阴影和高光
    this.drawPixelRect(graphics, 6, 10, 4, 4, armorLight, pixelSize)
    this.drawPixelRect(graphics, 14, 10, 4, 4, armorLight, pixelSize)
    this.drawPixelRect(graphics, 8, 20, 10, 4, armorDark, pixelSize)

    // 装甲板
    this.drawPixelRect(graphics, 6, 8, 16, 4, armorDark, pixelSize)
    for (let i = 0; i < 4; i++) {
      this.drawPixelRect(graphics, 6 + i * 4, 6, 2, 2, spikeColor, pixelSize)
    }

    // 眼睛
    this.drawPixelRect(graphics, 10, 14, 2, 2, eyeColor, pixelSize)
    this.drawPixelRect(graphics, 14, 14, 2, 2, eyeColor, pixelSize)
  }

  createGhostEnemy(graphics, pixelSize, size) {
    const ghostColor = this.color
    const ghostLight = this.accentColor
    const eyeColor = 0xffffff
    const eyeGlow = 0x9b59b6

    // 半透明身体（圆形）
    this.drawPixelCircle(graphics, size/2, size/2, 10, ghostColor, pixelSize)
    this.drawPixelCircle(graphics, size/2, size/2, 8, ghostLight, pixelSize)

    // 眼睛（发光）
    this.drawPixelRect(graphics, 6, 8, 2, 2, eyeGlow, pixelSize)
    this.drawPixelRect(graphics, 10, 8, 2, 2, eyeGlow, pixelSize)
    this.drawPixelRect(graphics, 7, 9, 1, 1, eyeColor, pixelSize)
    this.drawPixelRect(graphics, 11, 9, 1, 1, eyeColor, pixelSize)

    // 飘动的下摆
    this.drawPixelRect(graphics, 4, 14, 8, 4, ghostColor, pixelSize)
    this.drawPixelRect(graphics, 6, 16, 4, 2, ghostLight, pixelSize)
  }

  createSlimeEnemy(graphics, pixelSize, size) {
    const slimeColor = this.color  // 0x8e44ad 深紫色
    const slimeLight = this.accentColor  // 0xbb8fce 浅紫色
    const slimeDark = 0x6a3480  // 深紫色阴影
    const slimeVeryLight = 0xe8d5f0  // 极浅紫色高光
    const slimeMid = 0xa569bd  // 中等紫色
    const eyeColor = 0xffffff
    const eyePupil = 0x1a1a2e  // 深色瞳孔
    const eyeGlow = 0xf0e6ff  // 眼睛光晕

    // 主体 - 使用多个圆形创建更有机的史莱姆形状（水滴状）
    // 底部大圆（主体，稍微下移模拟重力）
    this.drawPixelCircle(graphics, size/2, size/2 + 4, 11, slimeColor, pixelSize)
    // 中间层（增加深度和体积感）
    this.drawPixelCircle(graphics, size/2, size/2 + 1, 9, slimeMid, pixelSize)
    // 上层（高光区域，稍微上移）
    this.drawPixelCircle(graphics, size/2, size/2 - 1, 8, slimeLight, pixelSize)

    // 左侧和右侧的辅助圆形，让形状更自然（模拟液体的流动感）
    this.drawPixelCircle(graphics, size/2 - 3, size/2 + 3, 6, slimeColor, pixelSize)
    this.drawPixelCircle(graphics, size/2 + 3, size/2 + 3, 6, slimeColor, pixelSize)

    // 主要高光区域（左上，模拟光源反射）
    this.drawPixelCircle(graphics, size/2 - 2, size/2 - 2, 5, slimeVeryLight, pixelSize)
    this.drawPixelRect(graphics, 5, 5, 5, 4, slimeVeryLight, pixelSize)
    
    // 次要高光（右上，增加立体感）
    this.drawPixelRect(graphics, 10, 6, 3, 2, slimeVeryLight, pixelSize)
    
    // 内部光泽效果（使用渐变效果模拟半透明）
    this.drawPixelRect(graphics, 6, 8, 4, 3, slimeVeryLight, pixelSize)
    this.drawPixelRect(graphics, 7, 10, 2, 2, slimeVeryLight, pixelSize)

    // 边缘阴影（增加立体感和深度）
    this.drawPixelRect(graphics, 3, 12, 2, 4, slimeDark, pixelSize)
    this.drawPixelRect(graphics, 13, 12, 2, 4, slimeDark, pixelSize)
    this.drawPixelRect(graphics, 4, 15, 1, 2, slimeDark, pixelSize)
    this.drawPixelRect(graphics, 13, 15, 1, 2, slimeDark, pixelSize)

    // 内部纹理细节（气泡/斑点效果，增加真实感）
    this.drawPixelRect(graphics, 7, 11, 1, 1, slimeVeryLight, pixelSize)
    this.drawPixelRect(graphics, 10, 13, 1, 1, slimeVeryLight, pixelSize)
    this.drawPixelRect(graphics, 5, 13, 1, 1, slimeMid, pixelSize)

    // 眼睛 - 更精细的设计，增加生动感
    // 左眼
    this.drawPixelRect(graphics, 4, 7, 3, 3, eyeGlow, pixelSize)  // 眼睛光晕
    this.drawPixelRect(graphics, 5, 8, 2, 2, eyeColor, pixelSize)  // 眼白
    this.drawPixelRect(graphics, 5, 9, 1, 1, eyePupil, pixelSize)  // 瞳孔
    this.drawPixelRect(graphics, 6, 8, 1, 1, 0xffffff, pixelSize)  // 眼睛高光
    
    // 右眼
    this.drawPixelRect(graphics, 11, 7, 3, 3, eyeGlow, pixelSize)  // 眼睛光晕
    this.drawPixelRect(graphics, 11, 8, 2, 2, eyeColor, pixelSize)  // 眼白
    this.drawPixelRect(graphics, 12, 9, 1, 1, eyePupil, pixelSize)  // 瞳孔
    this.drawPixelRect(graphics, 11, 8, 1, 1, 0xffffff, pixelSize)  // 眼睛高光

    // 嘴巴（可选，增加表情）
    this.drawPixelRect(graphics, 7, 12, 2, 1, slimeDark, pixelSize)

    // 底部阴影和接触面（更精细，模拟液体与地面接触的效果）
    this.drawPixelRect(graphics, 3, 16, 10, 2, slimeDark, pixelSize)
    this.drawPixelRect(graphics, 4, 17, 8, 1, 0x4a235a, pixelSize)  // 最深阴影
    // 底部边缘高光（模拟与地面接触的反光）
    this.drawPixelRect(graphics, 5, 16, 6, 1, slimeMid, pixelSize)
  }

  createArcherEnemy(graphics, pixelSize, size) {
    const bodyColor = this.color
    const bodyDark = 0x2874a6
    const bodyLight = this.accentColor
    const eyeColor = 0xffffff
    const bowColor = 0x8b4513

    // 身体
    this.drawPixelRect(graphics, 6, 8, 8, 12, bodyColor, pixelSize)
    this.drawPixelRect(graphics, 4, 10, 12, 8, bodyColor, pixelSize)

    // 盔甲
    this.drawPixelRect(graphics, 5, 6, 10, 4, bodyDark, pixelSize)

    // 眼睛
    this.drawPixelRect(graphics, 6, 10, 2, 2, eyeColor, pixelSize)
    this.drawPixelRect(graphics, 10, 10, 2, 2, eyeColor, pixelSize)
    this.drawPixelRect(graphics, 6, 11, 1, 1, 0x000000, pixelSize)
    this.drawPixelRect(graphics, 11, 11, 1, 1, 0x000000, pixelSize)

    // 弓箭
    this.drawPixelRect(graphics, 12, 8, 4, 2, bowColor, pixelSize)
    this.drawPixelRect(graphics, 14, 6, 2, 6, bowColor, pixelSize)
  }
  
  drawPixelRect(graphics, x, y, width, height, color, pixelSize) {
    graphics.fillStyle(color, 1)
    graphics.fillRect(x * pixelSize, y * pixelSize, width * pixelSize, height * pixelSize)
  }
  
  drawPixelCircle(graphics, centerX, centerY, radius, color, pixelSize) {
    graphics.fillStyle(color, 1)
    const r = radius * pixelSize
    const cx = centerX * pixelSize
    const cy = centerY * pixelSize
    graphics.fillCircle(cx, cy, r)
  }
  
  createAnimations(textureKey) {
    // 敌人移动动画
    if (!this.scene.anims.exists(`enemyWalk_${this.type}`)) {
      this.scene.anims.create({
        key: `enemyWalk_${this.type}`,
        frames: [{ key: textureKey, frame: 0 }],
        frameRate: 6,
        repeat: -1
      })
    }
    
    this.play(`enemyWalk_${this.type}`)
  }

  update(player, delta) {
    if (!this.active || this.isDead) {
      return
    }
    
    if (this.health <= 0) {
      this.die()
      return
    }

    // 使用实际delta时间，如果没有提供则使用默认值（假设60fps）
    const deltaTime = delta || 16
    
    // 更新血条
    this.updateHealthBar()
    
    // 更新血条可见性计时器
    if (this.healthBarVisibleTimer > 0) {
      this.healthBarVisibleTimer -= deltaTime
      if (this.healthBarVisibleTimer <= 0) {
        // 淡出血条
        this.scene.tweens.add({
          targets: [this.healthBarBg, this.healthBarFill],
          alpha: 0,
          duration: 500
        })
      }
    }

    const bodyHeight = this.body?.height || this.height || 32
    // 改进平台检测：对于非飞行敌人，必须确认在平台上才能移动
    let supportingPlatform = null
    let onPlatform = false
    
    if (this.isFlying) {
      // 飞行敌人始终视为在平台上
      onPlatform = true
    } else {
      // 非飞行敌人需要检测平台
      if (this.scene?.getPlatformUnderEnemy) {
        supportingPlatform = this.scene.getPlatformUnderEnemy(this)
      }
      // 检查是否在平台上：有支撑平台 或 正在接触地面
      onPlatform = !!supportingPlatform || this.body?.touching?.down || this.body?.blocked?.down
      
      // 额外检查：如果敌人正在下落且速度较快，认为不在平台上
      if (!onPlatform && this.body?.velocity?.y > 50) {
        onPlatform = false
      }
    }

    // 改进的AI：更智能的追踪和移动，确保只在平台上移动
    const distance = Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y)
    const dx = player.x - this.x
    const dy = player.y - this.y
    let targetVelocityX = 0
    
    // 添加移动阈值和状态管理，避免抽搐
    const moveThreshold = 10 // 移动阈值，避免微小距离导致的方向频繁切换
    if (!this.currentMovementState) {
      this.currentMovementState = 'idle' // 初始化移动状态
    }
    
    // 对于非飞行敌人，必须先确认在平台上才能移动
    if (!this.isFlying && !onPlatform && !this.body?.touching?.down) {
      // 如果不在平台上，完全停止移动，等待重力作用或找到平台
      targetVelocityX = 0
      this.currentMovementState = 'idle'
    } else {
      // 追踪范围根据敌人类型调整 - 大幅增加追踪范围，让敌人更主动
      const chaseRange = this.type === ENEMY_TYPES.BOSS ? 1200 : 
                        this.type === ENEMY_TYPES.ELITE ? 1000 : 
                        this.type === ENEMY_TYPES.ARCHER ? 900 : 800
      
      // 所有敌人都主动追踪玩家，无论距离多远
      if (onPlatform || this.isFlying) {
        // 始终追踪玩家
        this.currentMovementState = 'chasing'
        // 添加方向判断阈值，避免频繁切换方向
        if (Math.abs(dx) > moveThreshold) {
          this.direction = dx > 0 ? 1 : -1
        }
        
        // 根据距离调整速度：越近越快
        let speedMultiplier = 1.0
        if (distance < 200) {
          speedMultiplier = 1.0 // 近距离全速
        } else if (distance < 400) {
          speedMultiplier = 0.9
        } else if (distance < 600) {
          speedMultiplier = 0.8
        } else if (distance < 800) {
          speedMultiplier = 0.7
        } else {
          speedMultiplier = 0.6 // 远距离也保持较高速度
        }
        
        // 对于远程攻击敌人，保持一定距离
        if (this.isRanged && distance < 150) {
          // 太近了，后退
          speedMultiplier = -0.5
        } else if (this.isRanged && distance > 500) {
          // 太远了，快速接近
          speedMultiplier = 1.0
        }
        
        // 检查前方是否有平台边缘
        if (!this.isFlying && !this.hasGroundAhead(this.direction)) {
          // 前方没有平台，停止或转向
          targetVelocityX = 0
        } else {
          targetVelocityX = this.speed * speedMultiplier * this.direction
        }
        
        // 敌人跳跃逻辑：只在需要到达上方平台时才跳跃，而不是模仿玩家
        // 检查是否需要跳跃到上方平台：前方有平台边缘，且玩家在上方平台
        if (!this.isFlying && this.body.touching.down && onPlatform) {
          // 检查前方是否有平台边缘（需要跳跃）
          const edgeAhead = !this.hasGroundAhead(this.direction)
          // 检查玩家是否在上方平台（垂直距离大于100像素）
          const playerAbove = dy < -100
          // 检查玩家是否在水平方向的前方
          const playerAhead = (this.direction > 0 && dx > 0) || (this.direction < 0 && dx < 0)
          
          // 只在以下情况跳跃：
          // 1. 前方有平台边缘，需要跳跃到上方平台
          // 2. 玩家在上方平台，且敌人在下方平台，需要跳跃才能到达
          // 3. 玩家在水平方向的前方（不是身后）
          if (edgeAhead && playerAbove && playerAhead && Math.abs(dx) < 300) {
            // 检查上方是否有平台可以到达
            const jumpCooldown = this.lastJumpTime || 0
            const currentTime = this.scene?.time?.now || 0
            // 跳跃冷却：避免频繁跳跃
            if (currentTime - jumpCooldown > 1000) {
              // 有30%概率跳跃（不是100%，避免所有敌人同时跳跃）
              if (Phaser.Math.Between(0, 100) < 30) {
                this.setVelocityY(-400)
                this.lastJumpTime = currentTime
              }
            }
          }
        }
      }
    }

    // 防止走出平台以及世界边界
    if (!this.isFlying && onPlatform) {
      const checkDirection = Math.sign(targetVelocityX) || this.direction
      if (!this.hasGroundAhead(checkDirection)) {
        // 如果前方没有地面，强制转向或停止
        this.direction *= -1
        targetVelocityX = 0
      }
      if (supportingPlatform && this.scene?.getPlatformBounds) {
        const bounds = this.scene.getPlatformBounds(supportingPlatform)
        if (bounds) {
          const margin = Math.max(6, (this.body?.width || this.width || 32) / 2)
          if (this.x <= bounds.left + margin && targetVelocityX < 0) {
            targetVelocityX = 0
            this.direction = 1
          } else if (this.x >= bounds.right - margin && targetVelocityX > 0) {
            targetVelocityX = 0
            this.direction = -1
          }
        }
      }
    }

    const worldBounds = this.scene?.physics?.world?.bounds
    if (worldBounds && this.body) {
      const leftBound = typeof worldBounds.left === 'number' ? worldBounds.left : worldBounds.x || 0
      const rightBound = typeof worldBounds.right === 'number'
        ? worldBounds.right
        : (worldBounds.x || 0) + (worldBounds.width || 0)
      const halfWidth = (this.body.width || this.width || 32) / 2
      if (this.x <= leftBound + halfWidth && targetVelocityX < 0) {
        targetVelocityX = 0
        this.direction = 1
      } else if (this.x >= rightBound - halfWidth && targetVelocityX > 0) {
        targetVelocityX = 0
        this.direction = -1
      }
    }

    if (this.isFlying) {
      this.body.allowGravity = false
      
      // 对于所有飞行敌人，使用自由随机飞行，避免在玩家正上方徘徊
      if (this.type === ENEMY_TYPES.SCARAB) {
        // 更新飞行计时器（使用随机速度）
        this.hoverTimer += deltaTime * this.flightSpeed
        
        // 计算垂直浮动（使用随机频率和幅度）
        const hoverY = Math.sin(this.hoverTimer * this.hoverFrequency + this.flightPhase) * this.hoverAmplitude
        
        // 计算垂直速度（使用不同的频率和幅度，创造更自然的飞行）
        const verticalVelocity = Math.sin(this.hoverTimer * this.verticalFrequency + this.flightPhase * 1.5) * this.verticalAmplitude
        
        // 水平随机游走（让甲虫有轻微的左右摆动）
        this.wanderTimer += deltaTime * 0.001
        const horizontalWander = Math.sin(this.wanderTimer * 2) * this.horizontalWander * 30
        
        // 随机改变游走方向
        if (Math.random() < 0.001) {
          this.wanderDirection *= -1
        }
        
        // 避免在玩家正上方：如果敌人在玩家正上方（X坐标接近），添加水平偏移
        const xDiff = Math.abs(this.x - player.x)
        let avoidOverheadOffset = 0
        if (xDiff < 50 && Math.abs(dy) < 100) {
          // 在玩家正上方，强制水平移动远离
          avoidOverheadOffset = (this.x < player.x ? -1 : 1) * 80
        }
        
        // 组合水平速度：追踪速度 + 随机游走 + 避免正上方偏移
        const finalVelocityX = targetVelocityX + horizontalWander * this.wanderDirection + avoidOverheadOffset
        
        // 计算目标Y位置（使用随机高度偏移，让甲虫飞得更高）
        // 避免在玩家正上方时，稍微降低高度
        let heightOffset = this.heightOffset
        if (xDiff < 50 && dy < 0) {
          heightOffset += 30 // 降低高度，避免在玩家正上方
        }
        const targetY = this.baseY + heightOffset + hoverY
        
        // 使用速度移动，而不是直接设置位置
        // 水平移动：使用计算的速度
        this.setVelocityX(finalVelocityX)
        
        // 垂直移动：使用速度平滑移动到目标位置
        const yDiff = targetY - this.y
        const verticalSpeed = yDiff * 0.1 + verticalVelocity // 平滑移动到目标位置 + 浮动速度
        this.setVelocityY(verticalSpeed)
      } else {
        // 其他飞行敌人（如幽灵）使用改进的随机飞行
        this.hoverTimer += deltaTime * 0.005
        
        // 避免在玩家正上方
        const xDiff = Math.abs(this.x - player.x)
        let avoidOverheadOffset = 0
        if (xDiff < 50 && Math.abs(dy) < 100) {
          // 在玩家正上方，强制水平移动远离
          avoidOverheadOffset = (this.x < player.x ? -1 : 1) * 100
        }
        
        // 随机垂直浮动
        const hoverY = Math.sin(this.hoverTimer * 4) * 15
        // 添加随机水平游走
        const randomWander = (Math.random() - 0.5) * 40
        
        // 计算目标Y位置，避免在玩家正上方时降低高度
        let targetY = this.baseY + hoverY
        if (xDiff < 50 && dy < 0) {
          targetY += 40 // 降低高度
        }
        
        // 使用速度移动
        this.setVelocityX(targetVelocityX + avoidOverheadOffset + randomWander)
        const yDiff = targetY - this.y
        const verticalSpeed = yDiff * 0.1 + Math.sin(this.hoverTimer * 5) * 20
        this.setVelocityY(verticalSpeed)
      }
    } else {
      // 非飞行敌人：只有在平台上时才允许水平移动
      if (onPlatform) {
        this.setVelocityX(targetVelocityX)
      } else {
        // 不在平台上时，停止水平移动，只受重力影响
        this.setVelocityX(0)
      }
    }

    // 攻击冷却
    if (this.attackCooldown > 0) {
      this.attackCooldown -= deltaTime
    }
    
    // 远程攻击逻辑
    if (this.isRanged && !this.isDead) {
      this.lastRangedAttack += deltaTime
      
      // 检查是否在攻击范围内且冷却完成
      if (distance <= this.rangedAttackRange && 
          distance > 80 && // 保持一定距离，不贴脸攻击
          this.lastRangedAttack >= this.rangedAttackCooldown &&
          (onPlatform || this.isFlying)) {
        this.performRangedAttack(player)
        this.lastRangedAttack = 0
      }
      
      // 更新投射物
      this.updateProjectiles(deltaTime)
    }
    
    // 更新动画方向
    if (this.body.velocity.x !== 0) {
      this.setFlipX(this.body.velocity.x < 0)
    }
  }

  takeDamage(damage) {
    // 确保伤害至少为1
    const actualDamage = Math.max(1, Math.floor(damage))
    this.health -= actualDamage
    this.health = Math.max(0, this.health)
    
    // 显示血条
    this.showHealthBar()
    
    // 增强的受伤效果 - 红色闪烁
    this.setTint(0xff0000) // 红色闪烁
    this.scene.time.delayedCall(150, () => {
      this.clearTint()
    })
    
    // 创建受击粒子效果
    this.createHitParticles()
    
    // 显示伤害数字
    this.showDamageNumber(actualDamage)
    
    // 击退效果（轻微）
    const knockbackDirection = this.x < this.scene.player.x ? -1 : 1
    this.setVelocityX(knockbackDirection * 50)
    this.scene.time.delayedCall(100, () => {
      if (this.active && !this.isDead) {
        this.setVelocityX(0)
      }
    })
    
    // 播放受击音效
    this.playHitSound()
    
    if (this.health <= 0) {
      this.die()
    }
    
    return this.health <= 0
  }
  
  freeze(duration) {
    if (this.isFrozen) return
    
    this.isFrozen = true
    this.freezeTimer = duration
    this.originalSpeed = this.speed
    this.speed = 0
    
    // 冰冻特效
    this.setTint(0x00ffff)
    
    // 创建冰冻粒子效果
    for (let i = 0; i < 10; i++) {
      const particle = this.scene.add.graphics()
      particle.fillStyle(0x00ffff, 0.8)
      particle.fillCircle(0, 0, 3)
      particle.x = this.x + Phaser.Math.Between(-20, 20)
      particle.y = this.y + Phaser.Math.Between(-20, 20)
      
      this.scene.tweens.add({
        targets: particle,
        y: particle.y - 20,
        alpha: 0,
        duration: 1000,
        onComplete: () => particle.destroy()
      })
    }
  }
  
  updateFreeze(delta) {
    if (this.isFrozen) {
      this.freezeTimer -= delta
      if (this.freezeTimer <= 0) {
        this.isFrozen = false
        this.speed = this.originalSpeed
        this.clearTint()
      }
    }
  }
  
  showDamageNumber(damage) {
    // 显示伤害数字
    const damageText = this.scene.add.text(this.x, this.y - this.height / 2 - 20, `-${damage}`, {
      fontSize: '16px',
      fill: '#ff0000',
      fontFamily: 'Arial',
      fontWeight: 'bold',
      stroke: '#000000',
      strokeThickness: 2
    })
    damageText.setOrigin(0.5, 0.5)
    damageText.setDepth(20)
    
    // 向上飘动并淡出
    this.scene.tweens.add({
      targets: damageText,
      y: damageText.y - 30,
      alpha: 0,
      duration: 800,
      ease: 'Power2',
      onComplete: () => damageText.destroy()
    })
  }

  hasGroundAhead(direction = this.direction) {
    if (!this.scene) {
      return true
    }
    const bodyWidth = this.body?.width || this.width || 32
    const bodyHeight = this.body?.height || this.height || 32
    // 检查前方多个点，确保更准确
    const checkDistance = bodyWidth / 2 + 15
    const moveDirection = direction === 0 ? (this.direction || 1) : direction
    const checkX = this.x + moveDirection * checkDistance
    const checkY = this.y + bodyHeight / 2 + 10
    
    if (this.scene.getPlatformAt) {
      const offsets = [0, -bodyWidth / 3, bodyWidth / 3]
      return offsets.some(offset => !!this.scene.getPlatformAt(checkX + offset, checkY, 10, 12))
    }
    
    if (this.scene.isPointOnPlatform) {
      // 退回到旧的可用方法
    const centerCheck = this.scene.isPointOnPlatform(checkX, checkY, 20, 20)
    const leftCheck = this.scene.isPointOnPlatform(checkX - 8, checkY, 20, 20)
    const rightCheck = this.scene.isPointOnPlatform(checkX + 8, checkY, 20, 20)
    return centerCheck || leftCheck || rightCheck
    }
    
    return true
  }
  
  findNearestPlatform() {
    if (!this.scene || !this.scene.platforms) return null
    
    let nearestPlatform = null
    let nearestDistance = Infinity
    
    this.scene.platforms.children.entries.forEach(platform => {
      if (!platform || !platform.active) return
      
      const distance = Phaser.Math.Distance.Between(this.x, this.y, platform.x, platform.y)
      if (distance < nearestDistance && platform.y < this.y) {
        // 只考虑在敌人上方的平台
        nearestDistance = distance
        nearestPlatform = platform
      }
    })
    
    return nearestPlatform
  }
  
  createHitParticles() {
    // 创建受击粒子效果（红色和黄色火花）
    for (let i = 0; i < 8; i++) {
      const particle = this.scene.add.circle(
        this.x + Phaser.Math.Between(-10, 10),
        this.y + Phaser.Math.Between(-10, 10),
        Phaser.Math.Between(2, 4),
        Phaser.Math.Between(0, 1) === 0 ? 0xff0000 : 0xffaa00, // 红色或橙黄色
        0.9
      )
      particle.setDepth(10)
      
      const angle = Phaser.Math.Between(0, 360) * Math.PI / 180
      const speed = Phaser.Math.Between(50, 150)
      
      this.scene.tweens.add({
        targets: particle,
        x: particle.x + Math.cos(angle) * speed,
        y: particle.y + Math.sin(angle) * speed,
        alpha: 0,
        scale: 0,
        duration: 300,
        ease: 'Power2',
        onComplete: () => particle.destroy()
      })
    }
    
    // 创建受击闪光效果
    const flash = this.scene.add.circle(this.x, this.y, 20, 0xffffff, 0.8)
    flash.setDepth(10)
    this.scene.tweens.add({
      targets: flash,
      scale: 2,
      alpha: 0,
      duration: 150,
      onComplete: () => flash.destroy()
    })
  }
  
  playHitSound() {
    // 使用Web Audio API创建简单的受击音效
    try {
      // 尝试获取Phaser的音频上下文，如果没有则创建新的
      let audioContext
      if (this.scene.sound && this.scene.sound.context) {
        audioContext = this.scene.sound.context
      } else {
        audioContext = new (window.AudioContext || window.webkitAudioContext)()
      }
      
      // 检查 AudioContext 状态，如果已关闭则无法使用
      if (!audioContext || audioContext.state === 'closed') {
        return
      }
      
      // 如果处于 suspended 状态，尝试恢复（确保不是 closed 状态）
      if (audioContext.state === 'suspended') {
        audioContext.resume().catch((error) => {
          // 如果恢复失败（可能是 closed 状态），静默处理
          return
        })
      } else if (audioContext.state === 'closed') {
        // 如果已经关闭，无法使用
        return
      }
      
      const oscillator = audioContext.createOscillator()
      const gainNode = audioContext.createGain()
      
      oscillator.connect(gainNode)
      gainNode.connect(audioContext.destination)
      
      // 创建短促的"砰"声
      oscillator.type = 'square'
      oscillator.frequency.setValueAtTime(200, audioContext.currentTime)
      oscillator.frequency.exponentialRampToValueAtTime(100, audioContext.currentTime + 0.1)
      
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1)
      
      oscillator.start(audioContext.currentTime)
      oscillator.stop(audioContext.currentTime + 0.1)
    } catch (e) {
      // 如果Web Audio API不可用，静默失败
      console.log('Audio not available')
    }
  }

  die() {
    // 标记为已死亡，避免重复处理
    if (this.isDead) return
    if (this.scene && this.scene.handleEnemyDefeated) {
      this.scene.handleEnemyDefeated(this)
    }
    this.isDead = true
    
    // 清理所有投射物
    this.cleanupProjectiles()
    
    // 立即设置为非活跃状态，避免继续更新和碰撞
    this.setActive(false)
    this.setVisible(false) // 立即隐藏，避免显示尸体
    
    // 停止所有移动
    if (this.body) {
      this.setVelocityX(0)
      this.setVelocityY(0)
    }
    
    // 销毁血条
    if (this.healthBarBg) {
      this.healthBarBg.destroy()
      this.healthBarBg = null
    }
    if (this.healthBarFill) {
      this.healthBarFill.destroy()
      this.healthBarFill = null
    }
    
    // 死亡效果 - 爆炸粒子
    this.createDeathParticles()
    
    // 掉落金币效果
    this.createCoinDrop()
    
    // 从物理世界中移除碰撞体
    if (this.scene && this.scene.physics && this.body) {
      // 禁用物理体，但不立即销毁（让GameScene处理）
      this.body.enable = false
    }
    
    // 延迟销毁图形对象，让粒子效果有时间显示
    if (this.scene) {
      this.scene.time.delayedCall(500, () => {
        if (this && this.destroy) {
          this.destroy()
        }
      })
    }
  }
  
  createDeathParticles() {
    const particleColor = this.type === ENEMY_TYPES.BOSS ? 0xff0000 : 
                         this.type === ENEMY_TYPES.ELITE ? 0xffa500 : 0xff6b6b
    const particleCount = this.type === ENEMY_TYPES.BOSS ? 20 : 
                         this.type === ENEMY_TYPES.ELITE ? 12 : 8
    
    for (let i = 0; i < particleCount; i++) {
      const angle = (i / particleCount) * Math.PI * 2
      const speed = Phaser.Math.Between(50, 150)
      const particle = this.scene.add.circle(
        this.x,
        this.y,
        Phaser.Math.Between(2, 5),
        particleColor,
        0.9
      )
      this.scene.tweens.add({
        targets: particle,
        x: particle.x + Math.cos(angle) * speed,
        y: particle.y + Math.sin(angle) * speed,
        alpha: 0,
        scale: 0,
        duration: 600,
        ease: 'Power2',
        onComplete: () => particle.destroy()
      })
    }
  }
  
  createCoinDrop() {
    // 掉落金币视觉效果
    const coin = this.scene.add.circle(
      this.x,
      this.y,
      6,
      0xffd700,
      1
    )
    this.scene.tweens.add({
      targets: coin,
      y: coin.y - 30,
      alpha: 0,
      scale: 0.5,
      duration: 500,
      onComplete: () => coin.destroy()
    })
    
    // 播放敌人死亡音效
    this.playDeathSound()
  }
  
  playDeathSound() {
    try {
      let audioContext
      if (this.scene.sound && this.scene.sound.context) {
        audioContext = this.scene.sound.context
      } else {
        audioContext = new (window.AudioContext || window.webkitAudioContext)()
      }
      
      // 检查 AudioContext 状态，如果已关闭则无法使用
      if (!audioContext || audioContext.state === 'closed') {
        return
      }
      
      // 如果处于 suspended 状态，尝试恢复（确保不是 closed 状态）
      if (audioContext.state === 'suspended') {
        audioContext.resume().catch((error) => {
          // 如果恢复失败（可能是 closed 状态），静默处理
          return
        })
      } else if (audioContext.state === 'closed') {
        // 如果已经关闭，无法使用
        return
      }
      
      const oscillator = audioContext.createOscillator()
      const gainNode = audioContext.createGain()
      
      oscillator.connect(gainNode)
      gainNode.connect(audioContext.destination)
      
      // 创建敌人死亡音效（根据类型不同）
      if (this.type === ENEMY_TYPES.BOSS) {
        // BOSS死亡：低沉的爆炸声
        oscillator.type = 'sawtooth'
        oscillator.frequency.setValueAtTime(150, audioContext.currentTime)
        oscillator.frequency.exponentialRampToValueAtTime(50, audioContext.currentTime + 0.3)
        gainNode.gain.setValueAtTime(0.4, audioContext.currentTime)
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3)
        oscillator.start(audioContext.currentTime)
        oscillator.stop(audioContext.currentTime + 0.3)
      } else {
        // 普通敌人死亡：短促的消失声
        oscillator.type = 'square'
        oscillator.frequency.setValueAtTime(300, audioContext.currentTime)
        oscillator.frequency.exponentialRampToValueAtTime(100, audioContext.currentTime + 0.15)
        gainNode.gain.setValueAtTime(0.2, audioContext.currentTime)
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.15)
        oscillator.start(audioContext.currentTime)
        oscillator.stop(audioContext.currentTime + 0.15)
      }
    } catch (e) {
      // 静默失败
    }
  }
  
  // 执行远程攻击
  performRangedAttack(player) {
    if (!this.scene || !player || !player.active) return
    
    // 停止移动，准备攻击
    this.setVelocityX(0)
    
    // 计算方向
    const dx = player.x - this.x
    const dy = player.y - this.y
    const distance = Math.sqrt(dx * dx + dy * dy)
    const angle = Math.atan2(dy, dx)
    
    // 创建投射物
    const projectile = this.scene.add.circle(this.x, this.y, 6, this.color, 1)
    this.scene.physics.add.existing(projectile)
    projectile.body.setAllowGravity(false)
    
    // 设置投射物速度
    const speed = 250
    projectile.body.setVelocity(
      Math.cos(angle) * speed,
      Math.sin(angle) * speed
    )
    
    // 添加投射物属性
    projectile.damage = this.damage
    projectile.owner = this
    projectile.lifetime = 2000 // 2秒后自动消失
    
    // 添加视觉效果
    const glow = this.scene.add.circle(this.x, this.y, 8, this.accentColor, 0.5)
    glow.setDepth(10)
    projectile.glow = glow
    
    // 存储投射物
    if (!this.projectiles) {
      this.projectiles = []
    }
    this.projectiles.push(projectile)
    
    // 创建发射特效
    this.createRangedAttackEffect()
  }
  
  // 创建远程攻击特效
  createRangedAttackEffect() {
    // 创建发射闪光
    const flash = this.scene.add.circle(this.x, this.y, 15, this.accentColor, 0.8)
    flash.setDepth(10)
    this.scene.tweens.add({
      targets: flash,
      scale: 2,
      alpha: 0,
      duration: 200,
      onComplete: () => flash.destroy()
    })
    
    // 创建粒子效果
    for (let i = 0; i < 5; i++) {
      const particle = this.scene.add.circle(
        this.x + Phaser.Math.Between(-5, 5),
        this.y + Phaser.Math.Between(-5, 5),
        Phaser.Math.Between(2, 4),
        this.color,
        0.9
      )
      particle.setDepth(10)
      
      const angle = Phaser.Math.Between(0, 360) * Math.PI / 180
      const speed = Phaser.Math.Between(50, 100)
      
      this.scene.tweens.add({
        targets: particle,
        x: particle.x + Math.cos(angle) * speed,
        y: particle.y + Math.sin(angle) * speed,
        alpha: 0,
        scale: 0,
        duration: 300,
        onComplete: () => particle.destroy()
      })
    }
  }
  
  // 更新投射物
  updateProjectiles(deltaTime) {
    if (!this.scene || !this.projectiles) return
    
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const projectile = this.projectiles[i]
      
      if (!projectile || !projectile.active) {
        this.projectiles.splice(i, 1)
        continue
      }
      
      // 更新生命周期
      if (projectile.lifetime !== undefined) {
        projectile.lifetime -= deltaTime
        if (projectile.lifetime <= 0) {
          this.destroyProjectile(projectile, i)
          continue
        }
      }
      
      // 更新发光效果位置
      if (projectile.glow && projectile.glow.active) {
        projectile.glow.setPosition(projectile.x, projectile.y)
      }
      
      // 检查与玩家的碰撞
      if (this.scene.player && this.scene.player.active) {
        const distance = Phaser.Math.Distance.Between(
          projectile.x, projectile.y,
          this.scene.player.x, this.scene.player.y
        )
        
        if (distance < 20) {
          // 命中玩家
          this.scene.player.takeDamage(projectile.damage)
          this.destroyProjectile(projectile, i)
          
          // 创建命中特效
          this.createProjectileHitEffect(projectile.x, projectile.y)
        }
      }
      
      // 检查与平台的碰撞
      if (this.scene.platforms) {
        const hitPlatform = this.scene.physics.overlap(projectile, this.scene.platforms)
        if (hitPlatform) {
          this.destroyProjectile(projectile, i)
          this.createProjectileHitEffect(projectile.x, projectile.y)
        }
      }
    }
  }
  
  // 创建投射物命中特效
  createProjectileHitEffect(x, y) {
    // 创建爆炸效果
    for (let i = 0; i < 8; i++) {
      const particle = this.scene.add.circle(
        x + Phaser.Math.Between(-10, 10),
        y + Phaser.Math.Between(-10, 10),
        Phaser.Math.Between(2, 4),
        this.accentColor,
        0.9
      )
      particle.setDepth(10)
      
      const angle = Phaser.Math.Between(0, 360) * Math.PI / 180
      const speed = Phaser.Math.Between(50, 150)
      
      this.scene.tweens.add({
        targets: particle,
        x: particle.x + Math.cos(angle) * speed,
        y: particle.y + Math.sin(angle) * speed,
        alpha: 0,
        scale: 0,
        duration: 400,
        onComplete: () => particle.destroy()
      })
    }
    
    // 创建冲击波
    const shockwave = this.scene.add.circle(x, y, 5, this.color, 0.6)
    shockwave.setDepth(10)
    this.scene.tweens.add({
      targets: shockwave,
      radius: 30,
      alpha: 0,
      duration: 300,
      onComplete: () => shockwave.destroy()
    })
  }
  
  // 销毁投射物
  destroyProjectile(projectile, index) {
    if (projectile.glow && projectile.glow.active) {
      projectile.glow.destroy()
    }
    if (projectile.active) {
      projectile.destroy()
    }
    if (index !== undefined && this.projectiles && this.projectiles[index] === projectile) {
      this.projectiles.splice(index, 1)
    }
  }
  
  // 清理所有投射物（敌人死亡时调用）
  cleanupProjectiles() {
    if (this.projectiles) {
      this.projectiles.forEach(projectile => {
        if (projectile && projectile.active) {
          if (projectile.glow && projectile.glow.active) {
            projectile.glow.destroy()
          }
          projectile.destroy()
        }
      })
      this.projectiles = []
    }
  }
}

