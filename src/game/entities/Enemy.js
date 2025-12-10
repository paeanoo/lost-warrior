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
        // 普通敌人有跳跃攻击能力
        this.canJumpAttack = true
        this.jumpAttackCooldown = 3000
        this.jumpAttackRange = 200
        this.jumpAttackDamage = this.damage * 1.2
        this.lastJumpAttack = 0
        // 普通敌人有冲锋攻击能力
        this.canCharge = true
        this.chargeCooldown = 4000
        this.chargeRange = 250
        this.chargeSpeed = 350
        this.chargeDamage = this.damage * 1.3
        this.lastChargeTime = 0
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
        // 精英敌人有冲刺攻击能力
        this.canDash = true
        this.dashCooldown = 3500
        this.dashRange = 250
        this.dashSpeed = 450
        this.dashDamage = this.damage * 1.3
        this.lastDashTime = 0
        // 精英敌人有范围攻击能力
        this.canAreaAttack = true
        this.areaAttackRange = 140
        this.areaAttackCooldown = 5000
        this.areaAttackDamage = this.damage * 1.5
        this.lastAreaAttack = 0
        // 精英敌人有连射能力（如果是远程）
        if (this.isRanged) {
          this.canRapidFire = true
          this.rapidFireCooldown = 6000
          this.rapidFireCount = 3
          this.rapidFireInterval = 300
          this.rapidFireTimer = 0
          this.lastRapidFireTime = 0
        }
        // 精英敌人有后跳能力（保持距离）
        this.canBackstep = true
        this.backstepRange = 120
        this.backstepCooldown = 4000
        this.backstepSpeed = 300
        this.lastBackstepTime = 0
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
        // BOSS有冲刺和范围攻击能力
        this.canDash = true
        this.dashCooldown = 3000
        this.dashRange = 300
        this.dashSpeed = 500
        this.dashDamage = this.damage * 1.5
        this.lastDashTime = 0
        break
      case ENEMY_TYPES.BOSS_2: // 第2关Boss - 腐化树灵·枯木
        this.health = 240 * difficulty  // 降低基础血量，前期更友好
        this.maxHealth = this.health
        this.damage = 35 * difficulty   // 调低伤害，便于新手应对
        this.speed = 140 + (difficulty * 22)
        this.defense = 12 * difficulty
        this.color = 0x4b3324 // 枯木褐
        this.accentColor = 0x8a3aa9 // 腐化紫
        this.setScale(1.85)
        this.isBoss = true
        this.bossId = 'witherbark'
        this.bossName = '腐化树灵·枯木'
        // 枯木技能：地面穿刺 / 藤蔓横扫 / 孢子毒云
        this.canGroundSpike = true
        this.groundSpikeCooldown = 4000
        this.groundSpikeRadius = 64
        this.lastGroundSpike = 0
        this.canVineSweep = true
        this.vineSweepCooldown = 5200
        this.vineSweepLength = 420
        this.vineSweepDamage = this.damage * 1.15
        this.lastVineSweep = 0
        this.canSporeCloud = true
        this.sporeCooldown = 5200
        this.sporeCount = 4
        this.sporeSlowMultiplier = 0.55
        this.sporeDotDamage = Math.max(8, Math.floor(this.damage * 0.45))
        this.sporeDotDuration = 2000
        this.lastSporeCloud = 0
        // 远程投射作为补充
        this.isRanged = true
        this.rangedAttackRange = 620
        this.rangedAttackCooldown = 2000
        break
      case ENEMY_TYPES.BOSS_4: // 第4关Boss - 寒霜巨像·永冻者
        this.health = 360 * difficulty  // 中期提升但不过分压制
        this.maxHealth = this.health
        this.damage = 48 * difficulty
        this.speed = 150 + (difficulty * 20)
        this.defense = 18 * difficulty
        this.color = 0x5cc5ff // 冰蓝
        this.accentColor = 0xa8e8ff // 冰霜亮面
        this.setScale(2.05)
        this.isBoss = true
        this.bossId = 'permafrost'
        this.bossName = '寒霜巨像·永冻者'
        // 永冻者技能：冰锥散射 / 绝对零度 / 冰盾重压
        this.canShardScatter = true
        this.shardCooldown = 3600
        this.shardCount = 7
        this.shardSpread = Math.PI / 1.6
        this.lastShardScatter = 0
        this.canAbsoluteZero = true
        this.absoluteZeroCharge = 3000
        this.absoluteZeroCooldown = 11000
        this.absoluteZeroFreezeDuration = 2500
        this.lastAbsoluteZero = 0
        this.canShieldSlam = true
        this.shieldSlamCooldown = 6500
        this.lastShieldSlam = 0
        this.isRanged = true
        this.rangedAttackRange = 720
        this.rangedAttackCooldown = 1900
        break
      case ENEMY_TYPES.BOSS_6: // 第6关Boss - 机械暴君·欧米茄
        this.health = 520 * difficulty  // 终局高血量
        this.maxHealth = this.health
        this.damage = 65 * difficulty
        this.speed = 190 + (difficulty * 30)
        this.defense = 25 * difficulty
        this.color = 0x702020 // 黑铁红
        this.accentColor = 0xff2a2a // 霓虹红
        this.setScale(2.25)
        this.isBoss = true
        this.bossId = 'omega_core'
        this.bossName = '机械暴君·欧米茄'
        // 欧米茄技能：毁灭扫射 / 追踪导弹燃烧 / 矩阵过载
        this.bossPhase = 1
        this.phaseChangeHealth = [0.7, 0.35]
        this.isRanged = true
        this.rangedAttackRange = 760
        this.rangedAttackCooldown = 1200
        // 激光扫射
        this.canLaser = true
        this.laserCooldown = 5200
        this.laserDamage = this.damage * 1.9
        this.lastLaserTime = 0
        // 导弹
        this.canMissile = true
        this.missileCooldown = 6500
        this.missileCount = 5
        this.lastMissileTime = 0
        this.fireZoneDuration = 3500
        // 矩阵过载
        this.canMatrixOverload = true
        this.matrixOverloadCooldown = 12000
        this.matrixOverloadDuration = 4500
        this.lastMatrixOverload = 0
        // 能量护盾
        this.hasEnergyShield = true
        this.energyShieldHealth = 200 * difficulty
        this.maxEnergyShieldHealth = this.energyShieldHealth
        this.shieldRegenRate = 8 * difficulty
        this.shieldRegenCooldown = 2500
        this.lastShieldRegen = 0
        // 冲刺攻击
        this.canDash = true
        this.dashCooldown = 3600
        this.dashRange = 450
        this.dashSpeed = 720
        this.dashDamage = this.damage * 2.0
        this.lastDashTime = 0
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
        // 甲虫有俯冲攻击能力
        this.canDive = true
        this.diveCooldown = 3500
        this.diveRange = 300
        this.diveSpeed = 500
        this.diveDamage = this.damage * 1.4
        this.lastDiveTime = 0
        this.isDiving = false
        this.diveTargetY = 0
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
      case ENEMY_TYPES.HUNTER:
        this.health = 24 * difficulty
        this.maxHealth = this.health
        this.damage = 11 * difficulty
        this.speed = 110 + (difficulty * 16)
        this.color = 0x4b9bff
        this.accentColor = 0xaad4ff
        this.isRanged = true
        this.rangedAttackRange = 520
        this.rangedAttackCooldown = 1800
        this.canMark = true
        this.markCooldown = 5000
        this.markDuration = 4000
        this.lastMarkTime = 0
        this.canBackstep = true
        this.backstepRange = 140
        this.backstepCooldown = 4200
        this.backstepSpeed = 320
        this.lastBackstepTime = 0
        break
      case ENEMY_TYPES.BOMBER:
        this.health = 30 * difficulty
        this.maxHealth = this.health
        this.damage = 14 * difficulty
        this.speed = 85 + (difficulty * 10)
        this.color = 0xffc14b
        this.accentColor = 0xffe0a3
        this.isRanged = true
        this.rangedAttackRange = 420
        this.rangedAttackCooldown = 2200
        this.canArcBomb = true
        this.arcBombCooldown = 2600
        this.arcBombRadius = 90
        this.lastArcBomb = 0
        this.canSuicide = true
        this.suicideRange = 120
        this.suicideDamage = this.damage * 1.8
        break
      case ENEMY_TYPES.SHIELDER:
        this.health = 42 * difficulty
        this.maxHealth = this.health
        this.damage = 10 * difficulty
        this.speed = 70 + (difficulty * 12)
        this.color = 0x6bd18a
        this.accentColor = 0xb4f1c8
        this.hasFrontShield = true
        this.shieldReduction = 0.6
        this.shieldCooldown = 3000
        this.lastShieldHit = 0
        this.isRanged = Phaser.Math.Between(0, 100) < 30
        if (this.isRanged) {
          this.rangedAttackRange = 360
          this.rangedAttackCooldown = 2400
        }
        this.canBash = true
        this.bashRange = 160
        this.bashCooldown = 3800
        this.bashSpeed = 260
        this.lastBash = 0
        break
      case ENEMY_TYPES.BLADE_DANCER:
        this.health = 26 * difficulty
        this.maxHealth = this.health
        this.damage = 11 * difficulty
        this.speed = 150 + (difficulty * 18)
        this.color = 0xff8ab3
        this.accentColor = 0xffc9e0
        this.canDash = true
        this.dashCooldown = 3800
        this.dashRange = 220
        this.dashSpeed = 420
        this.lastDashTime = 0
        this.canBackstep = true
        this.backstepRange = 140
        this.backstepCooldown = 4200
        this.backstepSpeed = 360
        this.lastBackstepTime = 0
        this.canMultiStrike = true
        this.multiStrikeHits = 3
        this.multiStrikeCooldown = 3200
        this.lastMultiStrike = 0
        break
      case ENEMY_TYPES.GROUNDBREAKER:
        this.health = 55 * difficulty
        this.maxHealth = this.health
        this.damage = 15 * difficulty
        this.speed = 80 + (difficulty * 10)
        this.color = 0xc27c48
        this.accentColor = 0xf2c28a
        this.canGroundSlam = true
        this.groundSlamCooldown = 4200
        this.groundSlamRange = 180
        this.lastGroundSlam = 0
        this.canThrowAxe = true
        this.throwCooldown = 3600
        this.throwRange = 420
        this.lastThrow = 0
        this.canRoar = true
        this.roarCooldown = 6000
        this.roarDuration = 2000
        this.lastRoar = 0
        break
      case ENEMY_TYPES.VOLT_HUNTER:
        this.health = 32 * difficulty
        this.maxHealth = this.health
        this.damage = 13 * difficulty
        this.speed = 130 + (difficulty * 16)
        this.color = 0x5ec7ff
        this.accentColor = 0xb8e6ff
        this.isRanged = true
        this.rangedAttackRange = 520
        this.rangedAttackCooldown = 1800
        this.canChargeUp = true
        this.chargeUpCooldown = 5200
        this.chargeUpDuration = 2000
        this.lastChargeUp = 0
        this.canThrowDisc = true
        this.discCooldown = 3200
        this.discBounces = 2
        this.lastDisc = 0
        this.canBackstep = true
        this.backstepRange = 150
        this.backstepCooldown = 4000
        this.backstepSpeed = 340
        this.lastBackstepTime = 0
        break
      case ENEMY_TYPES.SHARD_BOMBER:
        this.health = 30 * difficulty
        this.maxHealth = this.health
        this.damage = 14 * difficulty
        this.speed = 90 + (difficulty * 10)
        this.color = 0xd8e9ff
        this.accentColor = 0x9cd3ff
        this.isRanged = true
        this.rangedAttackRange = 440
        this.rangedAttackCooldown = 2200
        this.canArcBomb = true
        this.arcBombCooldown = 2600
        this.arcBombRadius = 90
        this.lastArcBomb = 0
        this.canMine = true
        this.mineCooldown = 4200
        this.lastMine = 0
        this.canSuicide = true
        this.suicideRange = 120
        this.suicideDamage = this.damage * 1.8
        break
      case ENEMY_TYPES.BULWARK:
        this.health = 65 * difficulty
        this.maxHealth = this.health
        this.damage = 12 * difficulty
        this.speed = 70 + (difficulty * 10)
        this.color = 0x7bc49f
        this.accentColor = 0xc7f5dd
        this.hasFrontShield = true
        this.shieldReduction = 0.6
        this.shieldCooldown = 3200
        this.lastShieldHit = 0
        this.canBash = true
        this.bashRange = 170
        this.bashCooldown = 3600
        this.bashSpeed = 280
        this.lastBash = 0
        this.canSpearCombo = true
        this.spearComboCooldown = 4200
        this.spearComboHits = 3
        this.lastSpearCombo = 0
        break
      case ENEMY_TYPES.WRAITHBLADE:
        this.health = 34 * difficulty
        this.maxHealth = this.health
        this.damage = 14 * difficulty
        this.speed = 140 + (difficulty * 18)
        this.color = 0xa0b0ff
        this.accentColor = 0xe2e8ff
        this.isGhostly = true
        this.canPhase = true
        this.phaseCooldown = 5200
        this.phaseDuration = 1200
        this.lastPhase = 0
        this.canHook = true
        this.hookCooldown = 3400
        this.hookRange = 360
        this.lastHook = 0
        this.canLunge = true
        this.lungeCooldown = 2600
        this.lungeRange = 220
        this.lastLunge = 0
        break
      case ENEMY_TYPES.TANK:
        this.health = 120 * difficulty
        this.maxHealth = this.health
        this.damage = 15 * difficulty
        this.speed = 60 + (difficulty * 10) // 从35提升到60
        this.color = 0x9a5b2a
        this.accentColor = 0xffc857
        // 重装敌人有冲锋攻击能力
        this.canCharge = true
        this.chargeCooldown = 5000
        this.chargeRange = 300
        this.chargeSpeed = 400
        this.chargeDamage = this.damage * 1.5
        this.lastChargeTime = 0
        this.isCharging = false
        // 重装敌人有重击攻击能力（范围攻击）
        this.canSlam = true
        this.slamCooldown = 6000
        this.slamRange = 120
        this.slamDamage = this.damage * 1.8
        this.lastSlamTime = 0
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
        // 幽灵有冲刺攻击能力
        this.canDash = true
        this.dashCooldown = 4000 // 4秒冷却
        this.dashRange = 300
        this.dashSpeed = 400
        this.dashDamage = this.damage * 1.5 // 冲刺伤害更高
        this.lastDashTime = 0
        break
      case ENEMY_TYPES.SLIME:
        this.health = 15 * difficulty
        this.maxHealth = this.health
        this.damage = 3 * difficulty
        this.speed = 40 + (difficulty * 8)
        this.color = 0x8e44ad  // 改为紫色，避免与绿色背景混淆
        this.accentColor = 0xbb8fce
        // 史莱姆有跳跃攻击能力
        this.canJumpAttack = true
        this.jumpAttackCooldown = 2500
        this.jumpAttackRange = 180
        this.jumpAttackDamage = this.damage * 1.3
        this.lastJumpAttack = 0
        // 史莱姆有分裂攻击能力（低血量时）
        this.canSplit = true
        this.splitThreshold = 0.3 // 30%血量以下可以分裂
        this.splitCooldown = 8000
        this.lastSplitTime = 0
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
        // 弓箭手有后跳能力
        this.canBackstep = true
        this.backstepCooldown = 3000
        this.backstepRange = 150 // 玩家太近时后跳
        this.lastBackstepTime = 0
        // 弓箭手有连射能力
        this.canRapidFire = true
        this.rapidFireCooldown = 5000
        this.rapidFireShots = 3
        this.rapidFireInterval = 300
        this.lastRapidFireTime = 0
        this.rapidFireCount = 0
        break
      case ENEMY_TYPES.GUARDIAN:
        // 守护者 - 关卡1精英：有护盾和反击能力
        this.health = 50 * difficulty
        this.maxHealth = this.health
        this.damage = 10 * difficulty
        this.speed = 80 + (difficulty * 15)
        this.color = 0x4169e1
        this.accentColor = 0x87ceeb
        // 护盾系统
        this.shieldHealth = 20 * difficulty
        this.maxShieldHealth = this.shieldHealth
        this.shieldRegenCooldown = 8000
        this.shieldRegenTimer = 0
        this.hasShield = true
        // 反击能力
        this.canCounter = true
        this.counterCooldown = 5000
        this.counterRange = 100
        this.counterDamage = this.damage * 1.5
        this.lastCounterTime = 0
        // 防御姿态
        this.isDefending = false
        this.defenseDuration = 0
        break
      case ENEMY_TYPES.SHADOW:
        // 暗影 - 关卡2精英：隐身和突袭能力
        this.health = 45 * difficulty
        this.maxHealth = this.health
        this.damage = 14 * difficulty
        this.speed = 140 + (difficulty * 20)
        this.color = 0x2c2c54
        this.accentColor = 0x706fd3
        // 隐身能力
        this.canStealth = true
        this.stealthCooldown = 6000
        this.stealthDuration = 3000
        this.isStealthed = false
        this.stealthTimer = 0
        this.lastStealthTime = 0
        // 突袭攻击
        this.canAmbush = true
        this.ambushCooldown = 4000
        this.ambushRange = 200
        this.ambushDamage = this.damage * 2.0
        this.lastAmbushTime = 0
        // 闪现能力
        this.canBlink = true
        this.blinkCooldown = 5000
        this.blinkRange = 150
        this.lastBlinkTime = 0
        break
      case ENEMY_TYPES.WARLORD:
        // 军阀 - 关卡3精英：召唤和多重攻击
        this.health = 60 * difficulty
        this.maxHealth = this.health
        this.damage = 16 * difficulty
        this.speed = 100 + (difficulty * 18)
        this.color = 0x8b0000
        this.accentColor = 0xff4500
        // 召唤能力
        this.canSummon = true
        this.summonCooldown = 10000
        this.summonCount = 2
        this.lastSummonTime = 0
        // 多重攻击
        this.canMultiAttack = true
        this.multiAttackCooldown = 5000
        this.multiAttackCount = 3
        this.multiAttackInterval = 200
        this.multiAttackTimer = 0
        this.lastMultiAttackTime = 0
        // 范围攻击
        this.canAreaAttack = true
        this.areaAttackRange = 160
        this.areaAttackCooldown = 6000
        this.areaAttackDamage = this.damage * 1.8
        this.lastAreaAttack = 0
        // 远程攻击
        this.isRanged = true
        this.rangedAttackRange = 400
        this.rangedAttackCooldown = 2500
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
      } else if (type === ENEMY_TYPES.GUARDIAN || type === ENEMY_TYPES.SHADOW || type === ENEMY_TYPES.WARLORD) {
        this.body.setSize(34, 34)
      } else if (type === ENEMY_TYPES.BOSS_2 || type === ENEMY_TYPES.BOSS_4 || type === ENEMY_TYPES.BOSS_6) {
        // Boss体型更大
        if (type === ENEMY_TYPES.BOSS_2) {
          this.body.setSize(48, 48)
        } else if (type === ENEMY_TYPES.BOSS_4) {
          this.body.setSize(56, 56)
        } else if (type === ENEMY_TYPES.BOSS_6) {
          this.body.setSize(64, 64)
        }
      } else {
        this.body.setSize(32, 32)
      }
      // 适度放大碰撞体，避免敌人被墙体或平台嵌入
      const hitboxPadding = 4
      this.body.setSize(this.body.width + hitboxPadding, this.body.height + hitboxPadding, true)
      this.body.setOffset(-(hitboxPadding / 2), -(hitboxPadding / 2))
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
    const size =
      this.type === ENEMY_TYPES.BOSS
        ? 48
        : (this.type === ENEMY_TYPES.TANK ||
           this.type === ENEMY_TYPES.GUARDIAN ||
           this.type === ENEMY_TYPES.SHADOW ||
           this.type === ENEMY_TYPES.WARLORD)
        ? 40
        : 32
    const textureKey = `enemy_${this.type}`
    
    if (this.type === ENEMY_TYPES.NORMAL) {
      this.createNormalEnemy(graphics, pixelSize, size)
    } else if (this.type === ENEMY_TYPES.ELITE) {
      this.createEliteEnemy(graphics, pixelSize, size)
    } else if (this.type === ENEMY_TYPES.BOSS) {
      this.createBossEnemy(graphics, pixelSize, size)
    } else if (this.type === ENEMY_TYPES.BOSS_2) {
      this.createBoss2Enemy(graphics, pixelSize, size)
    } else if (this.type === ENEMY_TYPES.BOSS_4) {
      this.createBoss4Enemy(graphics, pixelSize, size)
    } else if (this.type === ENEMY_TYPES.BOSS_6) {
      this.createBoss6Enemy(graphics, pixelSize, size)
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
    } else if (this.type === ENEMY_TYPES.GUARDIAN) {
      this.createGuardianEnemy(graphics, pixelSize, size)
    } else if (this.type === ENEMY_TYPES.SHADOW) {
      this.createShadowEnemy(graphics, pixelSize, size)
    } else if (this.type === ENEMY_TYPES.WARLORD) {
      this.createWarlordEnemy(graphics, pixelSize, size)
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
    // 精英敌人 - 超精细的中型怪物，多层盔甲和装饰设计
    const bodyColor = 0xffa500
    const bodyDark = 0xcc8800
    const bodyLight = 0xffcc44
    const bodyVeryLight = 0xffe066
    const armorColor = 0x666666
    const armorLight = 0xaaaaaa
    const armorDark = 0x444444
    const armorAccent = 0x888888
    const eyeColor = 0xff0000
    const eyeGlow = 0xff6666
    const eyePupil = 0x000000
    const energyColor = 0xffdd00
    const energyGlow = 0xffff88
    
    // 身体主体（更圆润，有层次）
    this.drawPixelRect(graphics, 4, 8, 8, 12, bodyColor, pixelSize)
    this.drawPixelRect(graphics, 2, 10, 12, 8, bodyColor, pixelSize)
    // 身体高光（多层渐变）
    this.drawPixelRect(graphics, 5, 11, 2, 3, bodyLight, pixelSize)
    this.drawPixelRect(graphics, 9, 11, 2, 3, bodyLight, pixelSize)
    this.drawPixelRect(graphics, 6, 12, 1, 2, bodyVeryLight, pixelSize)
    this.drawPixelRect(graphics, 9, 12, 1, 2, bodyVeryLight, pixelSize)
    // 身体阴影
    this.drawPixelRect(graphics, 3, 13, 1, 4, bodyDark, pixelSize)
    this.drawPixelRect(graphics, 14, 13, 1, 4, bodyDark, pixelSize)
    
    // 精致盔甲（多层设计，更复杂）
    // 主盔甲板
    this.drawPixelRect(graphics, 3, 6, 10, 4, armorDark, pixelSize)
    this.drawPixelRect(graphics, 4, 7, 8, 2, armorColor, pixelSize)
    // 肩甲
    this.drawPixelRect(graphics, 1, 5, 4, 3, armorDark, pixelSize)
    this.drawPixelRect(graphics, 13, 5, 4, 3, armorDark, pixelSize)
    this.drawPixelRect(graphics, 2, 6, 2, 2, armorColor, pixelSize)
    this.drawPixelRect(graphics, 14, 6, 2, 2, armorColor, pixelSize)
    // 胸甲
    this.drawPixelRect(graphics, 5, 4, 6, 2, armorLight, pixelSize)
    this.drawPixelRect(graphics, 6, 3, 4, 1, armorAccent, pixelSize)
    // 盔甲装饰线条
    this.drawPixelRect(graphics, 6, 5, 4, 1, 0xffffff, pixelSize)
    this.drawPixelRect(graphics, 5, 6, 6, 1, armorAccent, pixelSize)
    // 盔甲边缘高光
    this.drawPixelRect(graphics, 3, 6, 1, 4, armorLight, pixelSize)
    this.drawPixelRect(graphics, 12, 6, 1, 4, armorLight, pixelSize)
    
    // 能量核心（胸部发光）
    this.drawPixelRect(graphics, 7, 8, 2, 2, energyGlow, pixelSize)
    this.drawPixelRect(graphics, 7, 8, 2, 2, energyColor, pixelSize)
    this.drawPixelRect(graphics, 7, 8, 1, 1, 0xffffff, pixelSize)
    
    // 眼睛（红色发光，更生动，带能量效果）
    this.drawPixelRect(graphics, 4, 9, 3, 3, eyeGlow, pixelSize)
    this.drawPixelRect(graphics, 11, 9, 3, 3, eyeGlow, pixelSize)
    this.drawPixelRect(graphics, 5, 10, 2, 2, eyeColor, pixelSize)
    this.drawPixelRect(graphics, 12, 10, 2, 2, eyeColor, pixelSize)
    this.drawPixelRect(graphics, 5, 11, 1, 1, eyePupil, pixelSize)
    this.drawPixelRect(graphics, 12, 11, 1, 1, eyePupil, pixelSize)
    // 眼睛高光
    this.drawPixelRect(graphics, 6, 10, 1, 1, 0xffffff, pixelSize)
    this.drawPixelRect(graphics, 13, 10, 1, 1, 0xffffff, pixelSize)
    
    // 手臂（带盔甲，更精细）
    this.drawPixelRect(graphics, 0, 12, 3, 6, bodyColor, pixelSize)
    this.drawPixelRect(graphics, 15, 12, 3, 6, bodyColor, pixelSize)
    // 手臂盔甲
    this.drawPixelRect(graphics, 0, 13, 2, 2, armorColor, pixelSize)
    this.drawPixelRect(graphics, 16, 13, 2, 2, armorColor, pixelSize)
    this.drawPixelRect(graphics, 0, 14, 1, 1, armorLight, pixelSize)
    this.drawPixelRect(graphics, 17, 14, 1, 1, armorLight, pixelSize)
    // 手臂高光
    this.drawPixelRect(graphics, 1, 13, 1, 2, bodyLight, pixelSize)
    this.drawPixelRect(graphics, 16, 13, 1, 2, bodyLight, pixelSize)
    
    // 腿部（更粗壮，带护膝）
    this.drawPixelRect(graphics, 5, 20, 3, 4, bodyColor, pixelSize)
    this.drawPixelRect(graphics, 10, 20, 3, 4, bodyColor, pixelSize)
    // 护膝
    this.drawPixelRect(graphics, 4, 20, 5, 2, armorDark, pixelSize)
    this.drawPixelRect(graphics, 9, 20, 5, 2, armorDark, pixelSize)
    this.drawPixelRect(graphics, 5, 20, 3, 1, armorColor, pixelSize)
    this.drawPixelRect(graphics, 10, 20, 3, 1, armorColor, pixelSize)
    // 腿部阴影
    this.drawPixelRect(graphics, 6, 22, 1, 2, bodyDark, pixelSize)
    this.drawPixelRect(graphics, 11, 22, 1, 2, bodyDark, pixelSize)
    
    // 装饰性能量纹路（手臂和腿部）
    this.drawPixelRect(graphics, 1, 15, 1, 1, energyColor, pixelSize)
    this.drawPixelRect(graphics, 16, 15, 1, 1, energyColor, pixelSize)
    this.drawPixelRect(graphics, 6, 21, 1, 1, energyColor, pixelSize)
    this.drawPixelRect(graphics, 11, 21, 1, 1, energyColor, pixelSize)
  }
  
  createBossEnemy(graphics, pixelSize, size) {
    // BOSS敌人 - 大型怪物，有复杂设计
    const bodyColor = 0xff0000
    const bodyDark = 0xcc0000
    const bodyLight = 0xff4444
    const armorColor = 0x444444
    const armorDark = 0x333333
    const armorLight = 0x666666
    const eyeColor = 0xffff00
    const eyeGlow = 0xffffff
    const eyePupil = 0x000000
    const spikeColor = 0x222222
    const spikeDark = 0x111111
    const energyColor = 0xff00ff
    const energyCore = 0x800080
    
    // 主体
    this.drawPixelRect(graphics, 8, 12, 16, 20, bodyColor, pixelSize)
    this.drawPixelRect(graphics, 4, 16, 24, 12, bodyColor, pixelSize)
    
    // 身体纹理和肌肉结构
    this.drawPixelRect(graphics, 10, 14, 12, 16, bodyDark, pixelSize)
    this.drawPixelRect(graphics, 12, 18, 8, 12, bodyColor, pixelSize)
    
    // 高光和阴影
    this.drawPixelRect(graphics, 10, 16, 4, 4, bodyLight, pixelSize)
    this.drawPixelRect(graphics, 18, 16, 4, 4, bodyLight, pixelSize)
    this.drawPixelRect(graphics, 12, 24, 8, 4, bodyDark, pixelSize)
    this.drawPixelRect(graphics, 14, 20, 4, 4, bodyLight, pixelSize)
    
    // 复杂的盔甲设计
    // 肩部盔甲
    this.drawPixelRect(graphics, 4, 14, 6, 6, armorColor, pixelSize)
    this.drawPixelRect(graphics, 22, 14, 6, 6, armorColor, pixelSize)
    this.drawPixelRect(graphics, 5, 15, 4, 4, armorLight, pixelSize)
    this.drawPixelRect(graphics, 23, 15, 4, 4, armorLight, pixelSize)
    
    // 胸甲
    this.drawPixelRect(graphics, 8, 12, 16, 8, armorColor, pixelSize)
    this.drawPixelRect(graphics, 10, 14, 12, 4, armorLight, pixelSize)
    
    // 腹部盔甲
    this.drawPixelRect(graphics, 10, 22, 12, 8, armorColor, pixelSize)
    this.drawPixelRect(graphics, 12, 24, 8, 4, armorLight, pixelSize)
    
    // 背部装甲板
    this.drawPixelRect(graphics, 8, 28, 16, 6, armorDark, pixelSize)
    
    // 能量核心
    this.drawPixelRect(graphics, 14, 20, 4, 4, energyCore, pixelSize)
    this.drawPixelRect(graphics, 15, 21, 2, 2, energyColor, pixelSize)
    
    // 尖刺和装饰
    // 头部尖刺
    for (let i = 0; i < 5; i++) {
      this.drawPixelRect(graphics, 6 + i * 4, 6, 2, 4, spikeColor, pixelSize)
      this.drawPixelRect(graphics, 7 + i * 4, 6, 1, 2, spikeDark, pixelSize)
    }
    
    // 肩部尖刺
    this.drawPixelRect(graphics, 4, 12, 2, 4, spikeColor, pixelSize)
    this.drawPixelRect(graphics, 26, 12, 2, 4, spikeColor, pixelSize)
    
    // 发光的眼睛
    // 眼白和发光效果
    this.drawPixelRect(graphics, 10, 18, 4, 4, eyeGlow, pixelSize)
    this.drawPixelRect(graphics, 18, 18, 4, 4, eyeGlow, pixelSize)
    // 主眼颜色
    this.drawPixelRect(graphics, 11, 19, 3, 3, eyeColor, pixelSize)
    this.drawPixelRect(graphics, 19, 19, 3, 3, eyeColor, pixelSize)
    // 瞳孔
    this.drawPixelRect(graphics, 12, 20, 2, 2, eyePupil, pixelSize)
    this.drawPixelRect(graphics, 20, 20, 2, 2, eyePupil, pixelSize)
    
    // 更详细的手臂
    // 左手臂
    this.drawPixelRect(graphics, 0, 20, 6, 10, bodyColor, pixelSize)
    this.drawPixelRect(graphics, 1, 21, 4, 8, bodyDark, pixelSize)
    this.drawPixelRect(graphics, 0, 24, 2, 4, armorColor, pixelSize)
    this.drawPixelRect(graphics, 0, 26, 2, 2, armorLight, pixelSize)
    // 右手臂
    this.drawPixelRect(graphics, 26, 20, 6, 10, bodyColor, pixelSize)
    this.drawPixelRect(graphics, 27, 21, 4, 8, bodyDark, pixelSize)
    this.drawPixelRect(graphics, 30, 24, 2, 4, armorColor, pixelSize)
    this.drawPixelRect(graphics, 30, 26, 2, 2, armorLight, pixelSize)
    
    // 更详细的腿部
    // 左腿
    this.drawPixelRect(graphics, 10, 32, 4, 8, bodyColor, pixelSize)
    this.drawPixelRect(graphics, 11, 33, 2, 6, bodyDark, pixelSize)
    this.drawPixelRect(graphics, 10, 36, 4, 4, armorColor, pixelSize)
    this.drawPixelRect(graphics, 11, 37, 2, 2, armorLight, pixelSize)
    // 右腿
    this.drawPixelRect(graphics, 18, 32, 4, 8, bodyColor, pixelSize)
    this.drawPixelRect(graphics, 19, 33, 2, 6, bodyDark, pixelSize)
    this.drawPixelRect(graphics, 18, 36, 4, 4, armorColor, pixelSize)
    this.drawPixelRect(graphics, 19, 37, 2, 2, armorLight, pixelSize)
    
    // 脚部
    this.drawPixelRect(graphics, 9, 40, 6, 2, armorDark, pixelSize)
    this.drawPixelRect(graphics, 17, 40, 6, 2, armorDark, pixelSize)
  }
  
  // 第2关Boss - 森林守护者
  createBoss2Enemy(graphics, pixelSize, size) {
    const bodyColor = 0x228b22 // 深绿色
    const bodyDark = 0x006400
    const bodyLight = 0x32cd32
    const leafColor = 0x90ee90
    const leafDark = 0x228b22
    const leafLight = 0x98fb98
    const barkColor = 0x8b4513
    const barkDark = 0x654321
    const barkLight = 0xa0522d
    const eyeColor = 0xffff00
    const eyeGlow = 0xffffff
    const flowerColor = 0xff00ff
    const flowerCenter = 0xffff00
    const vineColor = 0x008000
    const mossColor = 0x808000
    
    // 主体（树形结构）
    // 树干核心
    this.drawPixelRect(graphics, 10, 20, 12, 16, barkColor, pixelSize)
    this.drawPixelRect(graphics, 12, 22, 8, 12, barkDark, pixelSize)
    
    // 树瘤和纹理
    this.drawPixelRect(graphics, 11, 24, 2, 2, barkLight, pixelSize)
    this.drawPixelRect(graphics, 18, 26, 2, 2, barkLight, pixelSize)
    this.drawPixelRect(graphics, 14, 28, 2, 2, barkDark, pixelSize)
    
    // 树枝和树冠
    this.drawPixelRect(graphics, 8, 16, 16, 12, bodyColor, pixelSize)
    this.drawPixelRect(graphics, 6, 12, 20, 12, bodyColor, pixelSize)
    
    // 茂盛的叶子和树冠结构
    // 顶部大叶子
    this.drawPixelRect(graphics, 6, 8, 4, 6, leafDark, pixelSize)
    this.drawPixelRect(graphics, 22, 8, 4, 6, leafDark, pixelSize)
    this.drawPixelRect(graphics, 10, 6, 12, 4, leafColor, pixelSize)
    this.drawPixelRect(graphics, 12, 4, 8, 4, leafLight, pixelSize)
    
    // 侧面叶子
    for (let i = 0; i < 7; i++) {
      const x = 4 + i * 3
      this.drawPixelRect(graphics, x, 10, 3, 6, leafColor, pixelSize)
      if (i % 2 === 0) {
        this.drawPixelRect(graphics, x + 1, 12, 1, 2, leafLight, pixelSize)
      }
    }
    
    // 树皮纹理和细节
    this.drawPixelRect(graphics, 11, 20, 2, 16, barkLight, pixelSize)
    this.drawPixelRect(graphics, 18, 20, 2, 16, barkLight, pixelSize)
    this.drawPixelRect(graphics, 13, 24, 1, 10, barkDark, pixelSize)
    this.drawPixelRect(graphics, 17, 24, 1, 10, barkDark, pixelSize)
    
    // 苔藓覆盖
    this.drawPixelRect(graphics, 10, 22, 2, 2, mossColor, pixelSize)
    this.drawPixelRect(graphics, 19, 26, 2, 2, mossColor, pixelSize)
    this.drawPixelRect(graphics, 12, 30, 2, 2, mossColor, pixelSize)
    
    // 装饰性花朵
    this.drawPixelRect(graphics, 9, 12, 2, 2, flowerColor, pixelSize)
    this.drawPixelRect(graphics, 10, 13, 1, 1, flowerCenter, pixelSize)
    this.drawPixelRect(graphics, 21, 12, 2, 2, flowerColor, pixelSize)
    this.drawPixelRect(graphics, 22, 13, 1, 1, flowerCenter, pixelSize)
    
    // 发光的眼睛
    // 眼白和发光效果
    this.drawPixelRect(graphics, 12, 24, 3, 3, eyeGlow, pixelSize)
    this.drawPixelRect(graphics, 17, 24, 3, 3, eyeGlow, pixelSize)
    // 主眼颜色
    this.drawPixelRect(graphics, 13, 25, 2, 2, eyeColor, pixelSize)
    this.drawPixelRect(graphics, 18, 25, 2, 2, eyeColor, pixelSize)
    // 瞳孔
    this.drawPixelRect(graphics, 14, 26, 1, 1, 0x000000, pixelSize)
    this.drawPixelRect(graphics, 19, 26, 1, 1, 0x000000, pixelSize)
    
    // 缠绕的藤蔓
    this.drawPixelRect(graphics, 4, 20, 4, 2, vineColor, pixelSize)
    this.drawPixelRect(graphics, 24, 22, 4, 2, vineColor, pixelSize)
    this.drawPixelRect(graphics, 6, 28, 2, 4, vineColor, pixelSize)
    this.drawPixelRect(graphics, 24, 28, 2, 4, vineColor, pixelSize)
    
    // 复杂的根部系统
    this.drawPixelRect(graphics, 8, 36, 4, 4, barkColor, pixelSize)
    this.drawPixelRect(graphics, 20, 36, 4, 4, barkColor, pixelSize)
    this.drawPixelRect(graphics, 7, 38, 2, 2, barkDark, pixelSize)
    this.drawPixelRect(graphics, 23, 38, 2, 2, barkDark, pixelSize)
    this.drawPixelRect(graphics, 9, 40, 6, 2, barkLight, pixelSize)
    this.drawPixelRect(graphics, 17, 40, 6, 2, barkLight, pixelSize)
  }
  
  // 第4关Boss - 冰霜领主
  createBoss4Enemy(graphics, pixelSize, size) {
    // 增强的颜色调色板
    const iceColor = 0x00bfff // 深蓝色
    const iceDark = 0x0080ff   // 深冰蓝色
    const iceLight = 0x87ceeb  // 天蓝色高光
    const iceBright = 0xd0f0ff // 亮冰色
    const crystalColor = 0xb0e0e6 // 水晶色
    const crystalDark = 0x87cefa   // 深水晶色
    const crystalLight = 0xe0ffff  // 亮水晶色
    const eyeColor = 0x00ffff     // 冰蓝色眼睛
    const eyeGlow = 0xffffff      // 眼睛高光
    const frostColor = 0x98fb98   // 霜冻色
    
    // 冰晶主体结构
    // 核心主体（多层次）
    this.drawPixelRect(graphics, 8, 16, 16, 20, iceColor, pixelSize)
    this.drawPixelRect(graphics, 6, 20, 20, 12, iceColor, pixelSize)
    
    // 冰晶层次感 - 外层
    this.drawPixelRect(graphics, 5, 22, 22, 8, iceDark, pixelSize)
    this.drawPixelRect(graphics, 7, 18, 18, 16, iceColor, pixelSize)
    
    // 冰晶高光和反光
    this.drawPixelRect(graphics, 10, 18, 3, 3, iceLight, pixelSize)
    this.drawPixelRect(graphics, 19, 18, 3, 3, iceLight, pixelSize)
    this.drawPixelRect(graphics, 14, 24, 4, 4, iceBright, pixelSize)
    this.drawPixelRect(graphics, 13, 20, 2, 2, iceBright, pixelSize)
    this.drawPixelRect(graphics, 17, 20, 2, 2, iceBright, pixelSize)
    
    // 冰裂纹纹理
    this.drawPixelRect(graphics, 8, 22, 2, 12, iceDark, pixelSize)
    this.drawPixelRect(graphics, 22, 22, 2, 12, iceDark, pixelSize)
    this.drawPixelRect(graphics, 12, 28, 2, 4, iceDark, pixelSize)
    this.drawPixelRect(graphics, 18, 28, 2, 4, iceDark, pixelSize)
    
    // 顶部冰刺（更复杂的晶体结构）
    for (let i = 0; i < 8; i++) {
      const x = 3 + i * 3
      const height = 3 + Math.floor(i % 3) // 变化的冰刺高度
      this.drawPixelRect(graphics, x, 12 - height, 3, height, crystalColor, pixelSize)
      
      // 冰刺细节
      if (i % 2 === 0) {
        this.drawPixelRect(graphics, x + 1, 12 - height, 1, Math.ceil(height / 2), crystalLight, pixelSize)
      }
    }
    
    // 两侧大冰刺
    // 左侧冰刺
    for (let i = 0; i < 4; i++) {
      this.drawPixelRect(graphics, 2, 20 + i * 4, 3, 4, crystalColor, pixelSize)
      this.drawPixelRect(graphics, 3, 21 + i * 4, 1, 2, crystalLight, pixelSize)
    }
    
    // 右侧冰刺
    for (let i = 0; i < 4; i++) {
      this.drawPixelRect(graphics, 27, 20 + i * 4, 3, 4, crystalColor, pixelSize)
      this.drawPixelRect(graphics, 28, 21 + i * 4, 1, 2, crystalLight, pixelSize)
    }
    
    // 发光的冰蓝色眼睛
    // 眼睛底座
    this.drawPixelRect(graphics, 11, 23, 5, 5, iceDark, pixelSize)
    this.drawPixelRect(graphics, 16, 23, 5, 5, iceDark, pixelSize)
    
    // 眼睛主体
    this.drawPixelRect(graphics, 12, 24, 3, 3, eyeColor, pixelSize)
    this.drawPixelRect(graphics, 17, 24, 3, 3, eyeColor, pixelSize)
    
    // 眼睛高光和光晕
    this.drawPixelRect(graphics, 13, 25, 1, 1, eyeGlow, pixelSize)
    this.drawPixelRect(graphics, 18, 25, 1, 1, eyeGlow, pixelSize)
    
    // 眼睛光晕效果
    this.drawPixelRect(graphics, 11, 22, 1, 7, eyeColor, pixelSize)
    this.drawPixelRect(graphics, 13, 22, 1, 1, eyeColor, pixelSize)
    this.drawPixelRect(graphics, 19, 22, 1, 7, eyeColor, pixelSize)
    this.drawPixelRect(graphics, 17, 22, 1, 1, eyeColor, pixelSize)
    
    // 底部冰晶基座
    this.drawPixelRect(graphics, 10, 36, 4, 4, crystalColor, pixelSize)
    this.drawPixelRect(graphics, 18, 36, 4, 4, crystalColor, pixelSize)
    
    // 底部额外冰晶
    this.drawPixelRect(graphics, 13, 37, 6, 3, crystalLight, pixelSize)
    this.drawPixelRect(graphics, 14, 38, 4, 1, iceBright, pixelSize)
    
    // 霜冻效果
    // 身体周围的霜冻
    this.drawPixelRect(graphics, 9, 14, 2, 2, frostColor, pixelSize)
    this.drawPixelRect(graphics, 21, 14, 2, 2, frostColor, pixelSize)
    this.drawPixelRect(graphics, 6, 26, 2, 2, frostColor, pixelSize)
    this.drawPixelRect(graphics, 24, 26, 2, 2, frostColor, pixelSize)
    
    // 冰晶装饰和凸起
    this.drawPixelRect(graphics, 12, 12, 8, 2, crystalColor, pixelSize)
    this.drawPixelRect(graphics, 14, 10, 4, 4, crystalLight, pixelSize)
    
    // 胸部水晶核心
    this.drawPixelRect(graphics, 13, 28, 6, 6, crystalLight, pixelSize)
    this.drawPixelRect(graphics, 14, 29, 4, 4, crystalColor, pixelSize)
    this.drawPixelRect(graphics, 15, 30, 2, 2, iceBright, pixelSize)
  }
  
  // 第6关Boss - 机械暴君
  createBoss6Enemy(graphics, pixelSize, size) {
    // 增强的机械颜色方案
    const metalColor = 0x8b0000 // 深红色
    const metalDark = 0x5a0000   // 深暗红
    const metalLight = 0xff4500  // 橙红色
    const armorColor = 0x444444  // 深灰色装甲
    const armorLight = 0x666666  // 浅灰色装甲
    const eyeColor = 0xff0000    // 红色眼睛
    const energyColor = 0xffff00 // 黄色能量
    const energyCore = 0xff8800  // 橙色能量核心
    const gunMetal = 0x333333    // 枪灰色
    const detailColor = 0x222222 // 细节颜色
    
    // 主体框架（机械装甲）
    this.drawPixelRect(graphics, 6, 12, 20, 24, metalColor, pixelSize) // 主体躯干
    this.drawPixelRect(graphics, 4, 18, 24, 16, metalColor, pixelSize) // 加宽的中部
    
    // 多层装甲板设计
    this.drawPixelRect(graphics, 6, 10, 20, 6, armorColor, pixelSize)  // 肩甲
    this.drawPixelRect(graphics, 8, 8, 16, 2, armorLight, pixelSize)   // 顶部装甲
    this.drawPixelRect(graphics, 5, 14, 22, 4, armorColor, pixelSize)  // 中部装甲
    this.drawPixelRect(graphics, 7, 16, 18, 2, armorLight, pixelSize)  // 中部装甲高光
    
    // 机械关节和细节
    this.drawPixelRect(graphics, 8, 14, 2, 2, gunMetal, pixelSize)     // 左肩部关节
    this.drawPixelRect(graphics, 22, 14, 2, 2, gunMetal, pixelSize)    // 右肩部关节
    this.drawPixelRect(graphics, 9, 20, 2, 2, gunMetal, pixelSize)     // 左肘部关节
    this.drawPixelRect(graphics, 21, 20, 2, 2, gunMetal, pixelSize)    // 右肘部关节
    this.drawPixelRect(graphics, 11, 38, 2, 2, gunMetal, pixelSize)    // 左膝部关节
    this.drawPixelRect(graphics, 19, 38, 2, 2, gunMetal, pixelSize)    // 右膝部关节
    
    // 发光的眼睛和传感器
    this.drawPixelRect(graphics, 10, 18, 2, 2, 0x440000, pixelSize)    // 左眼阴影
    this.drawPixelRect(graphics, 20, 18, 2, 2, 0x440000, pixelSize)    // 右眼阴影
    this.drawPixelRect(graphics, 11, 19, 3, 3, eyeColor, pixelSize)    // 左眼睛
    this.drawPixelRect(graphics, 18, 19, 3, 3, eyeColor, pixelSize)    // 右眼睛
    this.drawPixelRect(graphics, 12, 20, 1, 1, 0xffffff, pixelSize)    // 左眼高光
    this.drawPixelRect(graphics, 19, 20, 1, 1, 0xffffff, pixelSize)    // 右眼高光
    
    // 增强的能量核心系统
    this.drawPixelRect(graphics, 12, 22, 8, 8, 0x440000, pixelSize)    // 核心阴影
    this.drawPixelRect(graphics, 13, 23, 6, 6, energyCore, pixelSize)  // 核心主体
    this.drawPixelRect(graphics, 14, 24, 4, 4, energyColor, pixelSize) // 核心能量
    this.drawPixelRect(graphics, 15, 25, 2, 2, 0xffffff, pixelSize)    // 核心高光
    
    // 武器系统 - 左臂激光炮
    this.drawPixelRect(graphics, 0, 22, 6, 8, gunMetal, pixelSize)     // 左炮管
    this.drawPixelRect(graphics, 0, 24, 4, 4, energyColor, pixelSize)  // 左炮能量
    this.drawPixelRect(graphics, 2, 23, 2, 2, 0xffffff, pixelSize)     // 左炮高光
    
    // 武器系统 - 右臂导弹发射器
    this.drawPixelRect(graphics, 26, 20, 6, 12, gunMetal, pixelSize)   // 右发射器
    this.drawPixelRect(graphics, 27, 22, 2, 2, detailColor, pixelSize) // 导弹细节1
    this.drawPixelRect(graphics, 27, 26, 2, 2, detailColor, pixelSize) // 导弹细节2
    this.drawPixelRect(graphics, 29, 22, 2, 2, detailColor, pixelSize) // 导弹细节3
    this.drawPixelRect(graphics, 29, 26, 2, 2, detailColor, pixelSize) // 导弹细节4
    
    // 机械腿部增强
    this.drawPixelRect(graphics, 10, 36, 4, 10, metalColor, pixelSize) // 左大腿
    this.drawPixelRect(graphics, 18, 36, 4, 10, metalColor, pixelSize) // 右大腿
    this.drawPixelRect(graphics, 9, 46, 6, 4, armorColor, pixelSize)   // 左小腿
    this.drawPixelRect(graphics, 17, 46, 6, 4, armorColor, pixelSize)  // 右小腿
    this.drawPixelRect(graphics, 11, 50, 2, 2, energyColor, pixelSize) // 左足能量
    this.drawPixelRect(graphics, 19, 50, 2, 2, energyColor, pixelSize) // 右足能量
    
    // 背部推进器
    this.drawPixelRect(graphics, 6, 26, 3, 6, gunMetal, pixelSize)     // 左推进器
    this.drawPixelRect(graphics, 23, 26, 3, 6, gunMetal, pixelSize)    // 右推进器
    this.drawPixelRect(graphics, 7, 28, 1, 2, energyColor, pixelSize)  // 左推进器能量
    this.drawPixelRect(graphics, 24, 28, 1, 2, energyColor, pixelSize) // 右推进器能量
    
    // 表面细节和纹理
    this.drawPixelRect(graphics, 8, 28, 2, 2, detailColor, pixelSize)  // 左细节
    this.drawPixelRect(graphics, 22, 28, 2, 2, detailColor, pixelSize) // 右细节
    this.drawPixelRect(graphics, 12, 32, 2, 2, detailColor, pixelSize) // 中部细节1
    this.drawPixelRect(graphics, 18, 32, 2, 2, detailColor, pixelSize) // 中部细节2
    this.drawPixelRect(graphics, 10, 34, 12, 2, metalDark, pixelSize)  // 腹部细节
    
    // 金属高光和磨损效果
    this.drawPixelRect(graphics, 9, 14, 2, 2, metalLight, pixelSize)   // 左肩高光
    this.drawPixelRect(graphics, 21, 14, 2, 2, metalLight, pixelSize)  // 右肩高光
    this.drawPixelRect(graphics, 10, 22, 2, 2, metalLight, pixelSize)  // 左胸高光
    this.drawPixelRect(graphics, 20, 22, 2, 2, metalLight, pixelSize)  // 右胸高光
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
    const ghostColor = this.color  // 0x9b59b6 深紫色
    const ghostLight = this.accentColor  // 0xc39bd3 浅紫色
    const ghostVeryLight = 0xe8d5f0  // 极浅紫色高光
    const ghostDark = 0x7d3c98  // 深紫色阴影
    const ghostMid = 0xaf7ac5  // 中等紫色
    const eyeColor = 0xffffff
    const eyeGlow = 0x9b59b6
    const eyePupil = 0x1a1a2e  // 深色瞳孔

    // 重新设计：传统幽灵形状（上圆下尖，有飘动的下摆）
    // 头部 - 椭圆形，不是圆形
    // 头部外层光晕
    this.drawPixelRect(graphics, 4, 2, 8, 6, ghostColor, pixelSize)
    this.drawPixelRect(graphics, 5, 1, 6, 8, ghostColor, pixelSize)
    // 头部主体
    this.drawPixelRect(graphics, 5, 3, 6, 5, ghostMid, pixelSize)
    this.drawPixelRect(graphics, 6, 2, 4, 7, ghostMid, pixelSize)
    // 头部高光（左上）
    this.drawPixelRect(graphics, 6, 3, 3, 3, ghostLight, pixelSize)
    this.drawPixelRect(graphics, 7, 2, 2, 2, ghostVeryLight, pixelSize)

    // 身体 - 从头部向下延伸，逐渐变宽
    // 身体上部
    this.drawPixelRect(graphics, 3, 8, 10, 4, ghostColor, pixelSize)
    this.drawPixelRect(graphics, 4, 9, 8, 3, ghostMid, pixelSize)
    // 身体中部（最宽）
    this.drawPixelRect(graphics, 2, 12, 12, 3, ghostColor, pixelSize)
    this.drawPixelRect(graphics, 3, 13, 10, 2, ghostMid, pixelSize)
    // 身体高光
    this.drawPixelRect(graphics, 4, 10, 2, 2, ghostLight, pixelSize)
    this.drawPixelRect(graphics, 10, 10, 2, 2, ghostLight, pixelSize)

    // 眼睛 - 在头部位置，更明显
    // 左眼光晕（更大更明显）
    this.drawPixelRect(graphics, 4, 4, 3, 3, eyeGlow, pixelSize)
    // 左眼眼白
    this.drawPixelRect(graphics, 5, 5, 2, 2, eyeColor, pixelSize)
    // 左眼瞳孔
    this.drawPixelRect(graphics, 5, 6, 1, 1, eyePupil, pixelSize)
    // 左眼高光
    this.drawPixelRect(graphics, 6, 5, 1, 1, 0xffffff, pixelSize)
    
    // 右眼光晕
    this.drawPixelRect(graphics, 11, 4, 3, 3, eyeGlow, pixelSize)
    // 右眼眼白
    this.drawPixelRect(graphics, 11, 5, 2, 2, eyeColor, pixelSize)
    // 右眼瞳孔
    this.drawPixelRect(graphics, 12, 6, 1, 1, eyePupil, pixelSize)
    // 右眼高光
    this.drawPixelRect(graphics, 11, 5, 1, 1, 0xffffff, pixelSize)

    // 嘴巴 - 小嘴巴增加表情
    this.drawPixelRect(graphics, 7, 7, 2, 1, ghostDark, pixelSize)

    // 飘动的下摆 - 多个波浪形，不是简单的矩形
    // 下摆左侧波浪
    this.drawPixelRect(graphics, 2, 15, 3, 3, ghostColor, pixelSize)
    this.drawPixelRect(graphics, 1, 16, 2, 2, ghostMid, pixelSize)
    // 下摆中间（主下摆）
    this.drawPixelRect(graphics, 5, 15, 6, 4, ghostColor, pixelSize)
    this.drawPixelRect(graphics, 6, 16, 4, 3, ghostMid, pixelSize)
    this.drawPixelRect(graphics, 7, 17, 2, 2, ghostLight, pixelSize)
    // 下摆右侧波浪
    this.drawPixelRect(graphics, 13, 15, 3, 3, ghostColor, pixelSize)
    this.drawPixelRect(graphics, 15, 16, 2, 2, ghostMid, pixelSize)
    
    // 下摆底部细节（多个小波浪）
    this.drawPixelRect(graphics, 3, 18, 2, 1, ghostDark, pixelSize)
    this.drawPixelRect(graphics, 6, 19, 4, 1, ghostDark, pixelSize)
    this.drawPixelRect(graphics, 11, 18, 2, 1, ghostDark, pixelSize)
    this.drawPixelRect(graphics, 14, 19, 2, 1, ghostDark, pixelSize)

    // 边缘阴影（增加深度和轮廓）
    this.drawPixelRect(graphics, 1, 9, 1, 4, ghostDark, pixelSize)
    this.drawPixelRect(graphics, 14, 9, 1, 4, ghostDark, pixelSize)
    this.drawPixelRect(graphics, 0, 13, 1, 2, ghostDark, pixelSize)
    this.drawPixelRect(graphics, 15, 13, 1, 2, ghostDark, pixelSize)

    // 内部纹理细节（增加神秘感和层次）
    this.drawPixelRect(graphics, 6, 11, 1, 1, ghostVeryLight, pixelSize)
    this.drawPixelRect(graphics, 9, 11, 1, 1, ghostVeryLight, pixelSize)
    this.drawPixelRect(graphics, 7, 14, 1, 1, ghostMid, pixelSize)
    this.drawPixelRect(graphics, 10, 14, 1, 1, ghostMid, pixelSize)
    
    // 光晕效果（外层半透明）
    this.drawPixelRect(graphics, 3, 1, 10, 1, ghostColor, pixelSize)
    this.drawPixelRect(graphics, 2, 2, 12, 1, ghostColor, pixelSize)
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
  
  createGuardianEnemy(graphics, pixelSize, size) {
    // 守护者 - 蓝色盔甲，有护盾效果
    const armorColor = 0x4169e1
    const armorDark = 0x1e3a8a
    const armorLight = 0x87ceeb
    const shieldColor = 0x00bfff
    const shieldGlow = 0x87ceeb
    const eyeColor = 0xffffff
    const eyeGlow = 0x00ffff
    
    // 身体主体
    this.drawPixelRect(graphics, 4, 8, 8, 12, armorColor, pixelSize)
    this.drawPixelRect(graphics, 2, 10, 12, 8, armorColor, pixelSize)
    // 身体高光
    this.drawPixelRect(graphics, 5, 11, 2, 3, armorLight, pixelSize)
    this.drawPixelRect(graphics, 9, 11, 2, 3, armorLight, pixelSize)
    
    // 厚重盔甲（多层设计）
    this.drawPixelRect(graphics, 3, 6, 10, 5, armorDark, pixelSize)
    this.drawPixelRect(graphics, 4, 7, 8, 3, armorColor, pixelSize)
    // 肩甲（更大）
    this.drawPixelRect(graphics, 0, 5, 5, 4, armorDark, pixelSize)
    this.drawPixelRect(graphics, 13, 5, 5, 4, armorDark, pixelSize)
    this.drawPixelRect(graphics, 1, 6, 3, 2, armorColor, pixelSize)
    this.drawPixelRect(graphics, 14, 6, 3, 2, armorColor, pixelSize)
    // 胸甲
    this.drawPixelRect(graphics, 5, 4, 6, 3, armorLight, pixelSize)
    this.drawPixelRect(graphics, 6, 3, 4, 1, shieldColor, pixelSize)
    
    // 护盾能量核心（胸部发光）
    this.drawPixelRect(graphics, 7, 8, 2, 2, shieldGlow, pixelSize)
    this.drawPixelRect(graphics, 7, 8, 2, 2, shieldColor, pixelSize)
    this.drawPixelRect(graphics, 7, 8, 1, 1, 0xffffff, pixelSize)
    
    // 眼睛（青色发光）
    this.drawPixelRect(graphics, 4, 9, 3, 3, eyeGlow, pixelSize)
    this.drawPixelRect(graphics, 11, 9, 3, 3, eyeGlow, pixelSize)
    this.drawPixelRect(graphics, 5, 10, 2, 2, eyeColor, pixelSize)
    this.drawPixelRect(graphics, 12, 10, 2, 2, eyeColor, pixelSize)
    this.drawPixelRect(graphics, 5, 11, 1, 1, 0x000000, pixelSize)
    this.drawPixelRect(graphics, 12, 11, 1, 1, 0x000000, pixelSize)
    
    // 手臂（带护盾）
    this.drawPixelRect(graphics, 0, 12, 3, 6, armorColor, pixelSize)
    this.drawPixelRect(graphics, 15, 12, 3, 6, armorColor, pixelSize)
    // 护盾装饰
    this.drawPixelRect(graphics, 0, 13, 2, 2, shieldColor, pixelSize)
    this.drawPixelRect(graphics, 16, 13, 2, 2, shieldColor, pixelSize)
    
    // 腿部（更粗壮）
    this.drawPixelRect(graphics, 5, 20, 3, 4, armorColor, pixelSize)
    this.drawPixelRect(graphics, 10, 20, 3, 4, armorColor, pixelSize)
    // 护膝
    this.drawPixelRect(graphics, 4, 20, 5, 2, armorDark, pixelSize)
    this.drawPixelRect(graphics, 9, 20, 5, 2, armorDark, pixelSize)
  }
  
  createShadowEnemy(graphics, pixelSize, size) {
    // 暗影 - 深紫色/黑色，半透明效果
    const shadowColor = 0x2c2c54
    const shadowDark = 0x1a1a2e
    const shadowLight = 0x706fd3
    const shadowVeryLight = 0x9d8df1
    const eyeColor = 0xff00ff
    const eyeGlow = 0xff66ff
    
    // 身体主体（半透明效果）
    this.drawPixelRect(graphics, 4, 8, 8, 12, shadowColor, pixelSize)
    this.drawPixelRect(graphics, 2, 10, 12, 8, shadowColor, pixelSize)
    // 身体高光（渐变）
    this.drawPixelRect(graphics, 5, 11, 2, 3, shadowLight, pixelSize)
    this.drawPixelRect(graphics, 9, 11, 2, 3, shadowLight, pixelSize)
    this.drawPixelRect(graphics, 6, 12, 1, 2, shadowVeryLight, pixelSize)
    this.drawPixelRect(graphics, 9, 12, 1, 2, shadowVeryLight, pixelSize)
    
    // 暗影斗篷
    this.drawPixelRect(graphics, 1, 6, 14, 6, shadowDark, pixelSize)
    this.drawPixelRect(graphics, 2, 5, 12, 2, shadowColor, pixelSize)
    // 斗篷边缘（飘动效果）
    this.drawPixelRect(graphics, 0, 12, 2, 4, shadowLight, pixelSize)
    this.drawPixelRect(graphics, 16, 12, 2, 4, shadowLight, pixelSize)
    
    // 眼睛（紫色发光，更神秘）
    this.drawPixelRect(graphics, 4, 9, 3, 3, eyeGlow, pixelSize)
    this.drawPixelRect(graphics, 11, 9, 3, 3, eyeGlow, pixelSize)
    this.drawPixelRect(graphics, 5, 10, 2, 2, eyeColor, pixelSize)
    this.drawPixelRect(graphics, 12, 10, 2, 2, eyeColor, pixelSize)
    this.drawPixelRect(graphics, 5, 11, 1, 1, 0x000000, pixelSize)
    this.drawPixelRect(graphics, 12, 11, 1, 1, 0x000000, pixelSize)
    
    // 手臂（带暗影能量）
    this.drawPixelRect(graphics, 0, 12, 3, 6, shadowColor, pixelSize)
    this.drawPixelRect(graphics, 15, 12, 3, 6, shadowColor, pixelSize)
    // 能量纹路
    this.drawPixelRect(graphics, 1, 14, 1, 2, shadowLight, pixelSize)
    this.drawPixelRect(graphics, 16, 14, 1, 2, shadowLight, pixelSize)
    
    // 腿部（更细长，适合快速移动）
    this.drawPixelRect(graphics, 5, 20, 3, 4, shadowColor, pixelSize)
    this.drawPixelRect(graphics, 10, 20, 3, 4, shadowColor, pixelSize)
    // 能量轨迹
    this.drawPixelRect(graphics, 6, 22, 1, 2, shadowLight, pixelSize)
    this.drawPixelRect(graphics, 11, 22, 1, 2, shadowLight, pixelSize)
  }
  
  createWarlordEnemy(graphics, pixelSize, size) {
    // 军阀 - 红色/橙色，威严霸气
    const warlordColor = 0x8b0000
    const warlordDark = 0x5a0000
    const warlordLight = 0xff4500
    const warlordVeryLight = 0xff6b35
    const armorColor = 0x444444
    const armorDark = 0x222222
    const armorLight = 0x666666
    const energyColor = 0xff6600
    const energyGlow = 0xffaa00
    const eyeColor = 0xffff00
    const eyeGlow = 0xffff88
    
    // 身体主体（更大更壮）
    this.drawPixelRect(graphics, 3, 7, 10, 14, warlordColor, pixelSize)
    this.drawPixelRect(graphics, 1, 9, 14, 10, warlordColor, pixelSize)
    // 身体高光
    this.drawPixelRect(graphics, 4, 11, 2, 4, warlordLight, pixelSize)
    this.drawPixelRect(graphics, 10, 11, 2, 4, warlordLight, pixelSize)
    this.drawPixelRect(graphics, 5, 12, 1, 3, warlordVeryLight, pixelSize)
    this.drawPixelRect(graphics, 10, 12, 1, 3, warlordVeryLight, pixelSize)
    
    // 重型盔甲（多层，更复杂）
    this.drawPixelRect(graphics, 2, 5, 12, 6, armorDark, pixelSize)
    this.drawPixelRect(graphics, 3, 6, 10, 4, armorColor, pixelSize)
    // 肩甲（带尖刺）
    this.drawPixelRect(graphics, 0, 4, 5, 5, armorDark, pixelSize)
    this.drawPixelRect(graphics, 13, 4, 5, 5, armorDark, pixelSize)
    this.drawPixelRect(graphics, 1, 5, 3, 3, armorColor, pixelSize)
    this.drawPixelRect(graphics, 14, 5, 3, 3, armorColor, pixelSize)
    // 尖刺
    this.drawPixelRect(graphics, 2, 3, 1, 2, armorLight, pixelSize)
    this.drawPixelRect(graphics, 15, 3, 1, 2, armorLight, pixelSize)
    // 胸甲
    this.drawPixelRect(graphics, 4, 3, 8, 4, armorLight, pixelSize)
    this.drawPixelRect(graphics, 5, 2, 6, 2, energyColor, pixelSize)
    
    // 能量核心（胸部强烈发光）
    this.drawPixelRect(graphics, 7, 8, 2, 2, energyGlow, pixelSize)
    this.drawPixelRect(graphics, 7, 8, 2, 2, energyColor, pixelSize)
    this.drawPixelRect(graphics, 7, 8, 1, 1, 0xffffff, pixelSize)
    // 能量扩散
    this.drawPixelRect(graphics, 6, 7, 4, 1, energyGlow, pixelSize)
    this.drawPixelRect(graphics, 6, 10, 4, 1, energyGlow, pixelSize)
    
    // 眼睛（黄色发光，威严）
    this.drawPixelRect(graphics, 4, 9, 3, 3, eyeGlow, pixelSize)
    this.drawPixelRect(graphics, 11, 9, 3, 3, eyeGlow, pixelSize)
    this.drawPixelRect(graphics, 5, 10, 2, 2, eyeColor, pixelSize)
    this.drawPixelRect(graphics, 12, 10, 2, 2, eyeColor, pixelSize)
    this.drawPixelRect(graphics, 5, 11, 1, 1, 0x000000, pixelSize)
    this.drawPixelRect(graphics, 12, 11, 1, 1, 0x000000, pixelSize)
    
    // 手臂（带能量武器）
    this.drawPixelRect(graphics, 0, 12, 3, 7, warlordColor, pixelSize)
    this.drawPixelRect(graphics, 15, 12, 3, 7, warlordColor, pixelSize)
    // 能量武器
    this.drawPixelRect(graphics, 0, 13, 2, 2, energyColor, pixelSize)
    this.drawPixelRect(graphics, 16, 13, 2, 2, energyColor, pixelSize)
    
    // 腿部（更粗壮）
    this.drawPixelRect(graphics, 5, 20, 3, 4, warlordColor, pixelSize)
    this.drawPixelRect(graphics, 10, 20, 3, 4, warlordColor, pixelSize)
    // 护腿
    this.drawPixelRect(graphics, 4, 20, 5, 3, armorDark, pixelSize)
    this.drawPixelRect(graphics, 9, 20, 5, 3, armorDark, pixelSize)
    // 能量纹路
    this.drawPixelRect(graphics, 6, 21, 1, 1, energyColor, pixelSize)
    this.drawPixelRect(graphics, 11, 21, 1, 1, energyColor, pixelSize)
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
      // 追踪范围根据敌人类型调整，并需满足“看见玩家”的条件
      const chaseRange = this.type === ENEMY_TYPES.BOSS ? 1200 : 
                        this.type === ENEMY_TYPES.ELITE ? 1000 : 
                        this.type === ENEMY_TYPES.ARCHER ? 900 : 800
      const hasSight = this.canSeePlayer(player, chaseRange)
      
      // 只有看见玩家才追踪
      if (hasSight && (onPlatform || this.isFlying)) {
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
        if (!this.isFlying && !this.hasGroundAhead(this.direction, supportingPlatform)) {
          // 前方没有平台，停止或转向
          targetVelocityX = 0
        } else {
          targetVelocityX = this.speed * speedMultiplier * this.direction
        }
        
        // 敌人跳跃逻辑：只在需要到达上方平台时才跳跃，而不是模仿玩家
        // 检查是否需要跳跃到上方平台：前方有平台边缘，且玩家在上方平台
        if (!this.isFlying && this.body.touching.down && onPlatform) {
          // 检查前方是否有平台边缘（需要跳跃）
          const edgeAhead = !this.hasGroundAhead(this.direction, supportingPlatform)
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
      if (!this.hasGroundAhead(checkDirection, supportingPlatform)) {
        // 如果前方没有地面，强制转向或停止
        this.direction *= -1
        targetVelocityX = 0
      }
      if (supportingPlatform && this.scene?.getPlatformBounds) {
        const bounds = this.scene.getPlatformBounds(supportingPlatform)
        if (bounds) {
          const margin = Math.max(12, (this.body?.width || this.width || 32) * 0.75)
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
      
      // 对于所有飞行敌人，使用更自由的3D飞行路径，不再局限于水平线
      if (this.type === ENEMY_TYPES.SCARAB) {
        // 更新飞行计时器（使用随机速度）
        this.hoverTimer += deltaTime * this.flightSpeed
        
        // 大幅增加垂直飞行范围 - 使用更大的幅度和更复杂的路径
        const verticalAmplitude = this.verticalAmplitude * 2.5 // 从25-50增加到62-125
        const hoverAmplitude = this.hoverAmplitude * 1.5 // 从40-80增加到60-120
        
        // 使用多个正弦波组合创造更复杂的垂直路径
        const verticalPath1 = Math.sin(this.hoverTimer * this.verticalFrequency + this.flightPhase) * verticalAmplitude
        const verticalPath2 = Math.cos(this.hoverTimer * this.verticalFrequency * 0.7 + this.flightPhase * 2) * (verticalAmplitude * 0.6)
        const verticalPath3 = Math.sin(this.hoverTimer * this.hoverFrequency * 1.3 + this.flightPhase * 0.5) * hoverAmplitude
        
        // 组合垂直路径
        const combinedVerticalPath = verticalPath1 + verticalPath2 + verticalPath3
        
        // 计算垂直速度（更动态）
        const verticalVelocity = Math.sin(this.hoverTimer * this.verticalFrequency * 1.5 + this.flightPhase * 1.5) * (verticalAmplitude * 0.4)
        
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
        if (xDiff < 80 && Math.abs(dy) < 120) {
          // 在玩家正上方附近，强制水平移动远离
          avoidOverheadOffset = (this.x < player.x ? -1 : 1) * Phaser.Math.Clamp(140 - xDiff, 40, 160)
        }
        if (xDiff < 160 && dy > 80) {
          // 敌人明显在玩家正上方时，给予更强的水平推力
          const push = (this.x < player.x ? -1 : 1) * Phaser.Math.Clamp(220 - xDiff, 60, 220)
          avoidOverheadOffset += push
        }
        
        // 组合水平速度：追踪速度 + 随机游走 + 避免正上方偏移
        const finalVelocityX = targetVelocityX + horizontalWander * this.wanderDirection + avoidOverheadOffset
        
        // 计算目标Y位置 - 使用更大的高度变化范围
        // baseY现在只是一个参考点，敌人可以在上下很大范围内飞行
        const heightVariation = 200 + Math.sin(this.hoverTimer * 0.3) * 150 // 在200-500像素范围内变化
        let heightOffset = this.heightOffset - heightVariation // 负值表示向上飞
        if (Math.abs(dy) > 40) {
          heightOffset += Phaser.Math.Clamp(dy * 0.25, -150, 150)
        }
        
        // 根据与玩家的距离动态调整高度
        if (distance < 300) {
          // 接近玩家时，可以飞得更高或更低
          const approachHeight = Math.sin(this.hoverTimer * 0.5) * 100
          heightOffset += approachHeight
        }
        
        const targetY = this.baseY + heightOffset + combinedVerticalPath
        
        // 使用速度移动，而不是直接设置位置
        // 水平移动：使用计算的速度
        this.setVelocityX(finalVelocityX)
        
        // 垂直移动：使用速度平滑移动到目标位置 + 动态浮动速度
        const yDiff = targetY - this.y
        const verticalSpeed = yDiff * 0.08 + verticalVelocity // 更平滑的移动
        this.setVelocityY(verticalSpeed)
      } else {
        // 其他飞行敌人（如幽灵）使用更自由的飞行路径
        this.hoverTimer += deltaTime * 0.005
        
        // 避免在玩家正上方
        const xDiff = Math.abs(this.x - player.x)
        let avoidOverheadOffset = 0
        if (xDiff < 80 && Math.abs(dy) < 120) {
          // 在玩家正上方，强制水平移动远离
          avoidOverheadOffset = (this.x < player.x ? -1 : 1) * Phaser.Math.Clamp(160 - xDiff, 50, 200)
        }
        if (xDiff < 180 && dy > 80) {
          const push = (this.x < player.x ? -1 : 1) * Phaser.Math.Clamp(240 - xDiff, 70, 240)
          avoidOverheadOffset += push
        }
        
        // 大幅增加垂直飞行范围
        const verticalRange = 150 + Math.sin(this.hoverTimer * 0.3) * 100 // 在150-350像素范围内变化
        const hoverY1 = Math.sin(this.hoverTimer * 3) * verticalRange
        const hoverY2 = Math.cos(this.hoverTimer * 2.5) * (verticalRange * 0.7)
        const hoverY3 = Math.sin(this.hoverTimer * 4.5) * (verticalRange * 0.5)
        const combinedHoverY = hoverY1 + hoverY2 + hoverY3
        
        // 添加随机水平游走
        const randomWander = (Math.random() - 0.5) * 40
        
        // 计算目标Y位置 - 不再局限于baseY附近
        const heightVariation = 180 + Math.cos(this.hoverTimer * 0.4) * 120
        let targetY = this.baseY - heightVariation + combinedHoverY
        
        // 根据与玩家的距离调整
        if (distance < 400) {
          const approachOffset = Math.sin(this.hoverTimer * 0.6) * 80
          targetY += approachOffset
        }
        
        if (xDiff < 80 && dy < 0) {
          targetY += 50 // 玩家在上方时略微升高
        }
        if (dy > 60) {
          targetY += Math.min(dy * 0.4, 160) // 玩家在下方时迅速下降
        }
        
        // 使用速度移动
        this.setVelocityX(targetVelocityX + avoidOverheadOffset + randomWander)
        const yDiff = targetY - this.y
        const verticalSpeed = yDiff * 0.08 + Math.sin(this.hoverTimer * 5) * 30 // 更动态的垂直速度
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
    
    // 处理冲刺攻击
    if (this.isDashing) {
      this.dashDuration -= deltaTime
      if (this.dashDuration <= 0) {
        this.isDashing = false
        this.setVelocityX(0)
      } else {
        // 冲刺中继续移动
        this.setVelocityX(this.dashDirection * this.dashSpeed)
        // 检查是否撞到玩家
        if (distance < 30) {
          player.takeDamage(this.dashDamage)
          this.isDashing = false
          this.setVelocityX(0)
          // 创建冲刺命中特效
          this.createDashHitEffect()
        }
      }
    }
    
    // 冲刺攻击逻辑
    if (this.canDash && !this.isDashing && !this.isDead && (onPlatform || this.isFlying)) {
      this.lastDashTime += deltaTime
      // 如果玩家在冲刺范围内且不在太近，执行冲刺
      if (distance <= this.dashRange && 
          distance > 100 && 
          this.lastDashTime >= this.dashCooldown) {
        this.performDashAttack(player)
        this.lastDashTime = 0
      }
    }
    
    // 范围攻击逻辑（精英和BOSS）
    if (this.canAreaAttack && !this.isDead && (onPlatform || this.isFlying)) {
      this.lastAreaAttack += deltaTime
      // 如果玩家在范围内且冷却完成
      if (distance <= this.areaAttackRange && 
          this.lastAreaAttack >= this.areaAttackCooldown) {
        this.performAreaAttack(player)
        this.lastAreaAttack = 0
      }
    }
    
    // 处理冲锋攻击
    if (this.isCharging) {
      this.chargeDuration -= deltaTime
      if (this.chargeDuration <= 0) {
        this.isCharging = false
        this.setVelocityX(0)
      } else {
        // 冲锋中继续移动
        this.setVelocityX(this.chargeDirection * this.chargeSpeed)
        // 检查是否撞到玩家
        if (distance < 35) {
          player.takeDamage(this.chargeDamage)
          this.isCharging = false
          this.setVelocityX(0)
          this.createChargeHitEffect()
        }
      }
    }
    
    // 处理俯冲攻击
    if (this.isDiving) {
      // 向下俯冲
      this.setVelocityY(this.diveSpeed)
      // 检查是否到达目标位置或撞到玩家
      if (this.y >= this.diveTargetY || distance < 30) {
        if (distance < 30) {
          player.takeDamage(this.diveDamage)
          this.createDiveHitEffect()
        }
        this.isDiving = false
        // 恢复飞行状态
        if (this.isFlying) {
          this.body.setAllowGravity(false)
        }
      }
    }
    
    // 跳跃攻击逻辑（NORMAL和SLIME）
    if (this.canJumpAttack && !this.isJumpAttacking && !this.isDead && onPlatform && this.body.touching.down) {
      this.lastJumpAttack += deltaTime
      if (distance <= this.jumpAttackRange && 
          distance > 80 &&
          this.lastJumpAttack >= this.jumpAttackCooldown) {
        this.performJumpAttack(player)
        this.lastJumpAttack = 0
      }
    }
    
    // 冲锋攻击逻辑（NORMAL和TANK）
    if (this.canCharge && !this.isCharging && !this.isDead && (onPlatform || this.isFlying)) {
      this.lastChargeTime += deltaTime
      if (distance <= this.chargeRange && 
          distance > 120 &&
          this.lastChargeTime >= this.chargeCooldown) {
        this.performChargeAttack(player)
        this.lastChargeTime = 0
      }
    }
    
    // 俯冲攻击逻辑（SCARAB）
    if (this.canDive && !this.isDiving && !this.isDead && this.isFlying) {
      this.lastDiveTime += deltaTime
      // 如果玩家在下方且距离合适
      if (dy > 50 && distance <= this.diveRange && 
          this.lastDiveTime >= this.diveCooldown) {
        this.performDiveAttack(player)
        this.lastDiveTime = 0
      }
    }
    
    // 重击攻击逻辑（TANK）
    if (this.canSlam && !this.isDead && onPlatform && this.body.touching.down) {
      this.lastSlamTime += deltaTime
      if (distance <= this.slamRange && 
          this.lastSlamTime >= this.slamCooldown) {
        this.performSlamAttack(player)
        this.lastSlamTime = 0
      }
    }
    
    // 分裂攻击逻辑（SLIME）
    if (this.canSplit && !this.isDead && 
        this.health / this.maxHealth <= this.splitThreshold) {
      this.lastSplitTime += deltaTime
      if (this.lastSplitTime >= this.splitCooldown) {
        this.performSplitAttack()
        this.lastSplitTime = 0
      }
    }
    
    // 后跳逻辑（ARCHER）
    if (this.canBackstep && !this.isDead && onPlatform && this.body.touching.down) {
      this.lastBackstepTime += deltaTime
      if (distance <= this.backstepRange && 
          this.lastBackstepTime >= this.backstepCooldown) {
        this.performBackstep(player)
        this.lastBackstepTime = 0
      }
    }
    
    // 连射逻辑（ARCHER）
    if (this.canRapidFire && !this.isDead && (onPlatform || this.isFlying)) {
      this.lastRapidFireTime += deltaTime
      if (distance <= this.rangedAttackRange && 
          distance > 100 &&
          this.lastRapidFireTime >= this.rapidFireCooldown) {
        this.startRapidFire(player)
        this.lastRapidFireTime = 0
      }
      // 处理连射中的射击
      if (this.rapidFireCount > 0) {
        this.rapidFireTimer += deltaTime
        if (this.rapidFireTimer >= this.rapidFireInterval) {
          this.rapidFireTimer = 0
          this.rapidFireCount--
          this.performRangedAttack(player)
          if (this.rapidFireCount <= 0) {
            this.rapidFireCount = 0
          }
        }
      }
    }
    
    // 远程攻击逻辑
    if (this.isRanged && !this.isDead && !this.isDashing && !this.isCharging && this.rapidFireCount <= 0) {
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
    
    // GUARDIAN 特殊能力：护盾再生和反击
    if (this.type === ENEMY_TYPES.GUARDIAN && !this.isDead) {
      // 护盾再生
      if (this.hasShield && this.shieldHealth < this.maxShieldHealth) {
        this.shieldRegenTimer += deltaTime
        if (this.shieldRegenTimer >= this.shieldRegenCooldown) {
          this.shieldHealth = Math.min(this.maxShieldHealth, this.shieldHealth + 5 * difficulty)
          this.shieldRegenTimer = 0
          this.createShieldRegenEffect()
        }
      }
      // 反击逻辑
      if (this.canCounter && !this.isDefending && onPlatform) {
        this.lastCounterTime += deltaTime
        if (distance <= this.counterRange && 
            this.lastCounterTime >= this.counterCooldown) {
          this.performCounterAttack(player)
          this.lastCounterTime = 0
        }
      }
      // 防御姿态
      if (this.isDefending) {
        this.defenseDuration -= deltaTime
        if (this.defenseDuration <= 0) {
          this.isDefending = false
          this.setTint(0xffffff)
        }
      }
    }
    
    // SHADOW 特殊能力：隐身和突袭
    if (this.type === ENEMY_TYPES.SHADOW && !this.isDead) {
      // 隐身逻辑
      if (this.canStealth && !this.isStealthed) {
        this.lastStealthTime += deltaTime
        if (distance > 150 && this.lastStealthTime >= this.stealthCooldown) {
          this.activateStealth()
          this.lastStealthTime = 0
        }
      }
      // 隐身持续时间 + 闪烁显形（不可完全透明）
      if (this.isStealthed) {
        this.stealthTimer += deltaTime
        const flickerCycle = 1800
        const flicker = this.stealthTimer % flickerCycle
        // 显形时间更长且完全不透明，隐身阶段也保持可见度
        const alpha = flicker < 1300 ? 1 : 0.65
        this.setAlpha(alpha)
        this.setVisible(true)
        // 显形时加描边，进一步提示位置
        if (this.setStrokeStyle) {
          if (alpha >= 1) {
            this.setStrokeStyle(2, 0xff00ff, 0.9)
          } else {
            this.setStrokeStyle(1, 0xff00ff, 0.65)
          }
        }
        if (this.stealthTimer >= this.stealthDuration + 400) {
          // 隐身持续时间延长的同时，保证最终现身
          this.deactivateStealth()
        }
      }
      // 突袭攻击（隐身时）
      if (this.canAmbush && this.isStealthed && onPlatform) {
        this.lastAmbushTime += deltaTime
        if (distance <= this.ambushRange && 
            this.lastAmbushTime >= this.ambushCooldown) {
          this.performAmbushAttack(player)
          this.lastAmbushTime = 0
        }
      }
      // 闪现能力
      if (this.canBlink && !this.isStealthed && onPlatform) {
        this.lastBlinkTime += deltaTime
        if (distance > 200 && distance < 400 && 
            this.lastBlinkTime >= this.blinkCooldown) {
          this.performBlink(player)
          this.lastBlinkTime = 0
        }
      }
    }
    
    // WARLORD 特殊能力：召唤和多重攻击
    if (this.type === ENEMY_TYPES.WARLORD && !this.isDead) {
      // 召唤逻辑
      if (this.canSummon && onPlatform) {
        this.lastSummonTime += deltaTime
        if (distance > 150 && this.lastSummonTime >= this.summonCooldown) {
          this.performSummon()
          this.lastSummonTime = 0
        }
      }
      // 多重攻击
      if (this.canMultiAttack && onPlatform) {
        this.lastMultiAttackTime += deltaTime
        if (distance <= this.rangedAttackRange && 
            distance > 100 &&
            this.lastMultiAttackTime >= this.multiAttackCooldown) {
          this.startMultiAttack(player)
          this.lastMultiAttackTime = 0
        }
        // 处理多重攻击中的射击
        if (this.multiAttackCount > 0) {
          this.multiAttackTimer += deltaTime
          if (this.multiAttackTimer >= this.multiAttackInterval) {
            this.multiAttackTimer = 0
            this.multiAttackCount--
            this.performRangedAttack(player)
            if (this.multiAttackCount <= 0) {
              this.multiAttackCount = 0
            }
          }
        }
      }
    }
    
    // BOSS_2 (腐化树灵·枯木) 特殊能力
    if (this.type === ENEMY_TYPES.BOSS_2 && !this.isDead) {
      const distance = Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y)
      
      if (this.canGroundSpike) {
        this.lastGroundSpike += deltaTime
        if (this.lastGroundSpike >= this.groundSpikeCooldown) {
          this.performGroundSpike(player)
          this.lastGroundSpike = 0
        }
      }
      
      if (this.canVineSweep) {
        this.lastVineSweep += deltaTime
        const playerOnLowerLayer = player?.y >= (this.scene.groundY - 220)
        if (playerOnLowerLayer && this.lastVineSweep >= this.vineSweepCooldown) {
          this.performVineSweepAttack(player)
          this.lastVineSweep = 0
        }
      }
      
      if (this.canSporeCloud) {
        this.lastSporeCloud += deltaTime
        if (this.lastSporeCloud >= this.sporeCooldown) {
          this.performSporeCloud(player)
          this.lastSporeCloud = 0
        }
      }
    }
    
    // BOSS_4 (寒霜巨像·永冻者) 特殊能力
    if (this.type === ENEMY_TYPES.BOSS_4 && !this.isDead) {
      const distance = Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y)
      
      if (this.canShardScatter) {
        this.lastShardScatter += deltaTime
        if (this.lastShardScatter >= this.shardCooldown) {
          this.performShardScatter(player)
          this.lastShardScatter = 0
        }
      }
      
      if (this.canAbsoluteZero) {
        this.lastAbsoluteZero += deltaTime
        if (this.lastAbsoluteZero >= this.absoluteZeroCooldown) {
          this.performAbsoluteZero(player)
          this.lastAbsoluteZero = 0
        }
      }
      
      if (this.canShieldSlam) {
        this.lastShieldSlam += deltaTime
        if (distance <= 520 && this.lastShieldSlam >= this.shieldSlamCooldown) {
          this.performIceShieldSlam(player)
          this.lastShieldSlam = 0
        }
      }
    }
    
    // BOSS_6 (机械暴君) 特殊能力
    if (this.type === ENEMY_TYPES.BOSS_6 && !this.isDead) {
      const distance = Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y)
      
      // 初始化技能冷却时间
      if (!this.lastLaserTime) this.lastLaserTime = 0
      if (!this.lastMissileTime) this.lastMissileTime = 0
      if (!this.lastMatrixOverload) this.lastMatrixOverload = 0
      
      // 激光扫射：周期性全屏扫射
      if (this.canLaser) {
        this.lastLaserTime += deltaTime
        if (this.lastLaserTime >= this.laserCooldown) {
          this.performLaserAttack(player)
          this.lastLaserTime = 0
        }
      }
      
      // 追踪导弹：持续压制
      if (this.canMissile) {
        this.lastMissileTime += deltaTime
        if (this.lastMissileTime >= this.missileCooldown) {
          this.performMissileAttack()
          this.lastMissileTime = 0
        }
      }
      
      // 矩阵过载：迫使玩家跳上移动平台
      if (this.canMatrixOverload) {
        this.lastMatrixOverload += deltaTime
        if (this.lastMatrixOverload >= this.matrixOverloadCooldown) {
          this.performMatrixOverload()
          this.lastMatrixOverload = 0
        }
      }
      
      // 检查阶段转换
      this.checkPhaseChange()
    }
    
    // 更新动画方向
    if (this.body.velocity.x !== 0) {
      this.setFlipX(this.body.velocity.x < 0)
    }
  }

  // 简化的视线判定：距离 + 垂直差 + 前方视角
  canSeePlayer(player, chaseRange = 800) {
    if (!player) return false
    // 角色需进入500px内才会被视为“被看见”，降低主动进攻范围
    chaseRange = Math.min(chaseRange, 500)
    const dx = player.x - this.x
    const dy = player.y - this.y
    const distance = Math.sqrt(dx * dx + dy * dy)
    if (distance > chaseRange) return false
    if (Math.abs(dy) > 320) return false
    const angle = Math.atan2(dy, dx) * (180 / Math.PI)
    if (this.direction >= 0) {
      return angle >= -120 && angle <= 120
    }
    return angle <= -60 || angle >= 60
  }

  takeDamage(damage) {
    // GUARDIAN 护盾处理
    if (this.type === ENEMY_TYPES.GUARDIAN && this.hasShield && this.shieldHealth > 0) {
      const shieldDamage = Math.min(this.shieldHealth, damage)
      this.shieldHealth -= shieldDamage
      const remainingDamage = damage - shieldDamage
      
      // 护盾被击破
      if (this.shieldHealth <= 0) {
        this.shieldHealth = 0
        this.hasShield = false
        this.createShieldBreakEffect()
        // 进入防御姿态
        this.isDefending = true
        this.defenseDuration = 2000
        this.setTint(0x4169e1)
      }
      
      // 如果还有剩余伤害，继续处理
      if (remainingDamage > 0) {
        return this.takeDamage(remainingDamage)
      } else {
        // 只显示护盾受击效果
        this.createShieldHitEffect()
        return false
      }
    }
    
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

  hasGroundAhead(direction = this.direction, basePlatform = null) {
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
      return offsets.some(offset => {
        const platform = this.scene.getPlatformAt(checkX + offset, checkY, 10, 12)
        if (!platform) return false
        // 如果有当前站立的平台，只把“高度差不大”的平台当作地面
        if (basePlatform && this.scene.getPlatformBounds) {
          const baseBounds = this.scene.getPlatformBounds(basePlatform)
          const bounds = this.scene.getPlatformBounds(platform)
          if (!baseBounds || !bounds) return false
          // 如果前方平台明显比当前平台低很多（比如掉下去一层），认为前面是悬崖
          if (bounds.top > baseBounds.top + 24) {
            return false
          }
        }
        return true
      })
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
    // 减少粒子数量以优化性能：BOSS 8个，ELITE 5个，普通3个
    const particleCount = this.type === ENEMY_TYPES.BOSS ? 8 : 
                         this.type === ENEMY_TYPES.ELITE ? 5 : 3
    
    for (let i = 0; i < particleCount; i++) {
      const angle = (i / particleCount) * Math.PI * 2
      const speed = Phaser.Math.Between(50, 150)
      const particle = this.scene.add.circle(
        this.x,
        this.y,
        Phaser.Math.Between(3, 6), // 稍微增大粒子尺寸以补偿数量减少
        particleColor,
        0.9
      )
      this.scene.tweens.add({
        targets: particle,
        x: particle.x + Math.cos(angle) * speed,
        y: particle.y + Math.sin(angle) * speed,
        alpha: 0,
        scale: 0,
        duration: 400, // 缩短持续时间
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
    const angle = Math.atan2(dy, dx)
    
    // 创建像素艺术风格的投射物
    const projectile = this.scene.add.graphics()
    const size = 16 // 投射物大小
    const halfSize = size / 2
    
    // 像素风格的方形能量弹设计
    // 外层（深红色）
    projectile.fillStyle(0x8b0000, 1)
    projectile.fillRect(-halfSize, -halfSize, size, size)
    
    // 中层（红色）
    projectile.fillStyle(0xff0000, 1)
    projectile.fillRect(-halfSize * 0.75, -halfSize * 0.75, size * 0.75, size * 0.75)
    
    // 内层核心（亮红色/橙色）
    projectile.fillStyle(0xff4500, 1)
    projectile.fillRect(-halfSize * 0.5, -halfSize * 0.5, size * 0.5, size * 0.5)
    
    // 中心高光（白色）
    projectile.fillStyle(0xffffff, 1)
    projectile.fillRect(-halfSize * 0.25 - 1, -halfSize * 0.25 - 1, size * 0.25, size * 0.25)
    
    // 添加像素风格的轮廓（深红色）
    projectile.lineStyle(2, 0x660000, 1)
    projectile.strokeRect(-halfSize, -halfSize, size, size)
    
    projectile.setDepth(10)
    
    // 添加发光效果（使用容器）
    const glow = this.scene.add.circle(0, 0, size * 1.5, 0xff0000, 0.3)
    glow.setDepth(9)
    projectile.glow = glow
    
    // 添加旋转动画
    projectile.rotation = angle
    this.scene.tweens.add({
      targets: projectile,
      rotation: angle + Math.PI * 2,
      duration: 1000,
      repeat: -1,
      ease: 'Linear'
    })
    
    // 发光闪烁动画
    this.scene.tweens.add({
      targets: glow,
      alpha: { from: 0.3, to: 0.6 },
      scale: { from: 1.0, to: 1.3 },
      duration: 300,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    })
    
    // 先设置位置，再添加物理属性（确保位置同步）
    projectile.x = this.x
    projectile.y = this.y
    if (glow) {
      glow.x = this.x
      glow.y = this.y
    }
    
    // 添加物理属性
    this.scene.physics.add.existing(projectile)
    projectile.body.setAllowGravity(false)
    // 设置方形碰撞体，与视觉形状保持一致
    projectile.body.setSize(size, size)
    projectile.body.setOffset(-halfSize, -halfSize)
    // 确保body位置与Graphics对象位置同步（直接设置body的x和y）
    projectile.body.x = this.x
    projectile.body.y = this.y
    // 确保碰撞体是激活的
    projectile.body.enable = true
    // 设置碰撞类别，确保能与玩家碰撞
    projectile.body.setCollideWorldBounds(false)
    
    // 设置投射物速度
    const speed = 120
    projectile.body.setVelocity(
      Math.cos(angle) * speed,
      Math.sin(angle) * speed
    )
    
    // 创建粒子尾迹效果
    projectile.trailParticles = []
    projectile.lastTrailTime = 0
    
    // 添加投射物属性
    projectile.damage = this.damage
    projectile.owner = this
    projectile.lifetime = 3000 // 3秒后自动消失
    projectile.startTime = Date.now()
    projectile.active = true
    
    // 使用 Phaser 的持续碰撞检测（最可靠的方法）
    if (this.scene.player) {
      this.scene.physics.add.overlap(projectile, this.scene.player, () => {
        // 检查投射物和玩家是否都还活跃
        if (!projectile || !projectile.active || !this.scene.player || !this.scene.player.active) return
        
        // 命中玩家
        const hitX = projectile.body ? (projectile.body.x + (projectile.body.width || 12) / 2) : projectile.x
        const hitY = projectile.body ? (projectile.body.y + (projectile.body.height || 12) / 2) : projectile.y
        
        console.log(`投射物命中玩家（物理检测）！位置: (${Math.round(hitX)}, ${Math.round(hitY)}), 伤害: ${projectile.damage}`)
        
        this.scene.player.takeDamage(projectile.damage, this)
        
        // 创建命中特效
        if (this.scene && this.createProjectileHitEffect) {
          this.createProjectileHitEffect(hitX, hitY)
        }
        
        // 销毁投射物
        if (projectile.active) {
          projectile.destroy()
        }
      }, null, this.scene)
    }
    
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
    if (!this.scene || !this.projectiles || !this.scene.player) return
    
    // 获取玩家引用
    const player = this.scene.player
    
    // 限制投射物数量，防止无限增长导致卡死
    if (this.projectiles.length > 50) {
      console.warn(`投射物数量过多 (${this.projectiles.length})，清理旧投射物`)
      // 清理最旧的投射物
      while (this.projectiles.length > 30) {
        const oldProjectile = this.projectiles.shift()
        if (oldProjectile && oldProjectile.active) {
          this.destroyProjectile(oldProjectile, -1)
        }
      }
    }
    
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const projectile = this.projectiles[i]
      
      // 安全检查：如果投射物不存在或已销毁，从数组中移除
      if (!projectile || !projectile.active || !projectile.body) {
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
      
      // 更新图形位置以匹配物理体位置（Graphics对象需要同步位置）
      try {
        const bodyX = projectile.body.x
        const bodyY = projectile.body.y
        // 对于Graphics对象，直接设置位置（Graphics的原点在(0,0)，所以直接使用body位置）
        projectile.x = bodyX
        projectile.y = bodyY
      } catch (e) {
        // 如果更新位置失败，说明投射物已损坏，销毁它
        console.warn('投射物位置更新失败，销毁:', e)
        this.destroyProjectile(projectile, i)
        continue
      }
      
      // 使用改进的碰撞检测（优先使用手动检测，更可靠）
      if (player && player.active && player.body && projectile.body && projectile.body.enable) {
        try {
          // 投射物是圆形碰撞体，半径为12
          const projRadius = 12
          // 投射物中心位置（圆形碰撞体的中心 = body位置 + 半径）
          const projCenterX = projectile.body.x + projRadius
          const projCenterY = projectile.body.y + projRadius
          
          // 玩家碰撞盒（矩形）- 使用更宽松的边界
          const playerLeft = player.body.x
          const playerRight = player.body.x + player.body.width
          const playerTop = player.body.y
          const playerBottom = player.body.y + player.body.height
          
          // 计算投射物中心到玩家矩形的最短距离
          const closestX = Phaser.Math.Clamp(projCenterX, playerLeft, playerRight)
          const closestY = Phaser.Math.Clamp(projCenterY, playerTop, playerBottom)
          const dx = projCenterX - closestX
          const dy = projCenterY - closestY
          const distance = Math.sqrt(dx * dx + dy * dy)
          
          // 如果距离小于投射物半径，则命中（使用更宽松的检测）
          if (distance < projRadius + 2) { // 增加2像素容差
            // 命中玩家
            const hitX = projCenterX
            const hitY = projCenterY
            
            console.log(`投射物命中玩家！位置: (${Math.round(hitX)}, ${Math.round(hitY)}), 距离: ${distance.toFixed(2)}, 伤害: ${projectile.damage}`)
            
            player.takeDamage(projectile.damage, this)
            this.destroyProjectile(projectile, i)
            
            // 创建命中特效
            this.createProjectileHitEffect(hitX, hitY)
            continue // 跳过后续处理
          }
        } catch (e) {
          console.warn('投射物碰撞检测失败:', e)
          // 如果碰撞检测失败，不销毁投射物，让它继续飞行
        }
      }
      
      // 检查与平台的碰撞（使用更安全的检测方式）
      if (this.scene.platforms && projectile.body) {
        try {
          // 使用简单的边界检查，避免复杂的物理检测导致卡死
          const projX = projectile.body.x
          const projY = projectile.body.y
          const projRadius = 10
          
          // 检查是否超出世界边界（简单快速）
          if (projX < -100 || projX > (this.scene.worldWidth || 4000) + 100 ||
              projY < -100 || projY > (this.scene.worldHeight || 800) + 100) {
            this.destroyProjectile(projectile, i)
            continue
          }
          
          // 使用物理重叠检测（但添加超时保护）
          const hitPlatform = this.scene.physics.overlap(projectile, this.scene.platforms)
          if (hitPlatform) {
            this.destroyProjectile(projectile, i)
            this.createProjectileHitEffect(projectile.x || projX, projectile.y || projY)
            continue
          }
        } catch (e) {
          console.warn('平台碰撞检测失败:', e)
          // 如果平台碰撞检测失败，销毁投射物
          this.destroyProjectile(projectile, i)
          continue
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
    if (!projectile) return
    
    try {
      // 清理光晕效果
      if (projectile.glow && projectile.glow.active) {
        projectile.glow.destroy()
      }
      
      // 销毁投射物
      if (projectile.active) {
        projectile.destroy()
      }
      
      // 从数组中移除（如果提供了索引且匹配）
      if (index !== undefined && index >= 0 && this.projectiles) {
        if (this.projectiles[index] === projectile) {
          this.projectiles.splice(index, 1)
        } else {
          // 如果索引不匹配，尝试查找并移除
          const foundIndex = this.projectiles.indexOf(projectile)
          if (foundIndex >= 0) {
            this.projectiles.splice(foundIndex, 1)
          }
        }
      } else if (this.projectiles) {
        // 如果没有提供索引，尝试查找并移除
        const foundIndex = this.projectiles.indexOf(projectile)
        if (foundIndex >= 0) {
          this.projectiles.splice(foundIndex, 1)
        }
      }
    } catch (e) {
      console.warn('销毁投射物时出错:', e)
      // 即使出错，也尝试从数组中移除
      if (this.projectiles) {
        const foundIndex = this.projectiles.indexOf(projectile)
        if (foundIndex >= 0) {
          this.projectiles.splice(foundIndex, 1)
        }
      }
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
  
  // 执行冲刺攻击
  performDashAttack(player) {
    if (!this.scene || !player || !player.active) return
    
    // 计算冲刺方向
    const dx = player.x - this.x
    this.dashDirection = dx > 0 ? 1 : -1
    
    // 开始冲刺
    this.isDashing = true
    this.dashDuration = 500 // 冲刺持续时间（毫秒）
    
    // 创建冲刺特效
    this.createDashEffect()
    
    // 停止正常移动
    this.setVelocityX(0)
  }
  
  // 创建冲刺特效
  createDashEffect() {
    // 创建冲刺轨迹
    for (let i = 0; i < 5; i++) {
      const trail = this.scene.add.circle(
        this.x,
        this.y,
        4,
        this.accentColor,
        0.7
      )
      trail.setDepth(10)
      
      this.scene.tweens.add({
        targets: trail,
        x: this.x + this.dashDirection * 50,
        alpha: 0,
        scale: 0,
        duration: 200,
        onComplete: () => trail.destroy()
      })
    }
    
    // 创建冲刺闪光
    const flash = this.scene.add.circle(this.x, this.y, 20, this.color, 0.8)
    flash.setDepth(10)
    this.scene.tweens.add({
      targets: flash,
      scale: 1.5,
      alpha: 0,
      duration: 150,
      onComplete: () => flash.destroy()
    })
  }
  
  // 创建冲刺命中特效
  createDashHitEffect() {
    // 创建冲击波
    const shockwave = this.scene.add.circle(this.x, this.y, 10, this.color, 0.8)
    shockwave.setDepth(10)
    this.scene.tweens.add({
      targets: shockwave,
      radius: 50,
      alpha: 0,
      duration: 300,
      onComplete: () => shockwave.destroy()
    })
    
    // 创建粒子效果
    for (let i = 0; i < 10; i++) {
      const particle = this.scene.add.circle(
        this.x + Phaser.Math.Between(-15, 15),
        this.y + Phaser.Math.Between(-15, 15),
        Phaser.Math.Between(3, 5),
        this.accentColor,
        0.9
      )
      particle.setDepth(10)
      
      const angle = Phaser.Math.Between(0, 360) * Math.PI / 180
      const speed = Phaser.Math.Between(100, 200)
      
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
  }
  
  // 执行范围攻击
  performAreaAttack(player) {
    if (!this.scene || !player || !player.active) return
    
    // 停止移动
    this.setVelocityX(0)
    
    // 创建范围攻击特效
    this.createAreaAttackEffect()
    
    // 检查范围内是否有玩家
    const distance = Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y)
    if (distance <= this.areaAttackRange) {
      player.takeDamage(this.areaAttackDamage)
    }
  }
  
  // 创建范围攻击特效
  createAreaAttackEffect() {
    const scene = this.scene
    if (!scene || !scene.add || !scene.tweens) return
    
    // 创建范围指示圈
    const areaCircle = scene.add.circle(this.x, this.y, this.areaAttackRange, this.color, 0.3)
    areaCircle.setDepth(10)
    areaCircle.setStrokeStyle(2, this.accentColor, 0.8)
    
    // 闪烁效果
    scene.tweens.add({
      targets: areaCircle,
      alpha: { from: 0.3, to: 0.8 },
      duration: 200,
      yoyo: true,
      repeat: 2,
      onComplete: () => {
        if (!scene || !scene.add || !scene.tweens) {
          areaCircle.destroy()
          return
        }
        // 爆炸效果
        for (let i = 0; i < 20; i++) {
          const particle = scene.add.circle(
            this.x + Phaser.Math.Between(-this.areaAttackRange, this.areaAttackRange),
            this.y + Phaser.Math.Between(-this.areaAttackRange, this.areaAttackRange),
            Phaser.Math.Between(3, 6),
            this.accentColor,
            0.9
          )
          particle.setDepth(10)
          
          const angle = Phaser.Math.Between(0, 360) * Math.PI / 180
          const speed = Phaser.Math.Between(80, 150)
          
          scene.tweens.add({
            targets: particle,
            x: particle.x + Math.cos(angle) * speed,
            y: particle.y + Math.sin(angle) * speed,
            alpha: 0,
            scale: 0,
            duration: 500,
            onComplete: () => particle.destroy()
          })
        }
        areaCircle.destroy()
      }
    })
    
    // 创建中心冲击波
    const shockwave = scene.add.circle(this.x, this.y, 5, this.color, 0.9)
    shockwave.setDepth(10)
    scene.tweens.add({
      targets: shockwave,
      radius: this.areaAttackRange,
      alpha: 0,
      duration: 400,
      onComplete: () => shockwave.destroy()
    })
  }
  
  // 执行跳跃攻击
  performJumpAttack(player) {
    if (!this.scene || !player || !player.active) return
    
    this.isJumpAttacking = true
    const dx = player.x - this.x
    const jumpSpeed = 450
    const jumpHeight = -500
    
    // 向玩家方向跳跃
    this.setVelocityX(Math.sign(dx) * jumpSpeed * 0.3)
    this.setVelocityY(jumpHeight)
    
    // 创建跳跃特效
    this.createJumpAttackEffect()
    
    // 检查落地时是否在玩家附近
    this.scene.time.delayedCall(600, () => {
      if (this.active && !this.isDead) {
        const distance = Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y)
        if (distance < 50) {
          player.takeDamage(this.jumpAttackDamage)
          this.createJumpLandEffect()
        }
        this.isJumpAttacking = false
      }
    })
  }
  
  // 创建跳跃攻击特效
  createJumpAttackEffect() {
    // 创建跳跃准备特效
    const prep = this.scene.add.circle(this.x, this.y, 15, this.color, 0.6)
    prep.setDepth(10)
    this.scene.tweens.add({
      targets: prep,
      scale: 1.5,
      alpha: 0,
      duration: 200,
      onComplete: () => prep.destroy()
    })
  }
  
  // 创建跳跃落地特效
  createJumpLandEffect() {
    // 创建冲击波
    const shockwave = this.scene.add.circle(this.x, this.y, 5, this.accentColor, 0.8)
    shockwave.setDepth(10)
    this.scene.tweens.add({
      targets: shockwave,
      radius: 60,
      alpha: 0,
      duration: 400,
      onComplete: () => shockwave.destroy()
    })
    
    // 创建粒子效果
    for (let i = 0; i < 12; i++) {
      const particle = this.scene.add.circle(
        this.x + Phaser.Math.Between(-20, 20),
        this.y + Phaser.Math.Between(-10, 10),
        Phaser.Math.Between(3, 5),
        this.color,
        0.9
      )
      particle.setDepth(10)
      
      const angle = (i / 12) * Math.PI * 2
      const speed = Phaser.Math.Between(80, 150)
      
      this.scene.tweens.add({
        targets: particle,
        x: particle.x + Math.cos(angle) * speed,
        y: particle.y + Math.sin(angle) * speed,
        alpha: 0,
        scale: 0,
        duration: 500,
        onComplete: () => particle.destroy()
      })
    }
  }
  
  // 执行冲锋攻击
  performChargeAttack(player) {
    if (!this.scene || !player || !player.active) return
    
    const dx = player.x - this.x
    this.chargeDirection = dx > 0 ? 1 : -1
    
    this.isCharging = true
    this.chargeDuration = 800
    
    // 创建冲锋准备特效
    this.createChargeEffect()
    
    // 停止正常移动
    this.setVelocityX(0)
  }
  
  // 创建冲锋特效
  createChargeEffect() {
    // 创建冲锋轨迹
    for (let i = 0; i < 8; i++) {
      const trail = this.scene.add.circle(
        this.x,
        this.y,
        5,
        this.accentColor,
        0.7
      )
      trail.setDepth(10)
      
      this.scene.tweens.add({
        targets: trail,
        x: this.x + this.chargeDirection * 80,
        alpha: 0,
        scale: 0,
        duration: 300,
        onComplete: () => trail.destroy()
      })
    }
    
    // 创建冲锋闪光
    const flash = this.scene.add.circle(this.x, this.y, 25, this.color, 0.9)
    flash.setDepth(10)
    this.scene.tweens.add({
      targets: flash,
      scale: 2,
      alpha: 0,
      duration: 200,
      onComplete: () => flash.destroy()
    })
  }
  
  // 创建冲锋命中特效
  createChargeHitEffect() {
    // 创建大冲击波
    const shockwave = this.scene.add.circle(this.x, this.y, 15, this.color, 0.9)
    shockwave.setDepth(10)
    this.scene.tweens.add({
      targets: shockwave,
      radius: 80,
      alpha: 0,
      duration: 400,
      onComplete: () => shockwave.destroy()
    })
    
    // 创建大量粒子
    for (let i = 0; i < 15; i++) {
      const particle = this.scene.add.circle(
        this.x + Phaser.Math.Between(-25, 25),
        this.y + Phaser.Math.Between(-25, 25),
        Phaser.Math.Between(4, 6),
        this.accentColor,
        0.9
      )
      particle.setDepth(10)
      
      const angle = Phaser.Math.Between(0, 360) * Math.PI / 180
      const speed = Phaser.Math.Between(120, 220)
      
      this.scene.tweens.add({
        targets: particle,
        x: particle.x + Math.cos(angle) * speed,
        y: particle.y + Math.sin(angle) * speed,
        alpha: 0,
        scale: 0,
        duration: 500,
        onComplete: () => particle.destroy()
      })
    }
  }
  
  // 执行俯冲攻击
  performDiveAttack(player) {
    if (!this.scene || !player || !player.active) return
    
    this.isDiving = true
    this.diveStartY = this.y
    this.diveTargetY = player.y + 50 // 俯冲到玩家下方一点
    
    // 创建俯冲准备特效
    this.createDiveEffect()
    
    // 允许重力作用
    this.body.setAllowGravity(true)
  }
  
  // 创建俯冲特效
  createDiveEffect() {
    // 创建俯冲轨迹
    for (let i = 0; i < 6; i++) {
      const trail = this.scene.add.circle(
        this.x,
        this.y,
        4,
        this.accentColor,
        0.8
      )
      trail.setDepth(10)
      
      this.scene.tweens.add({
        targets: trail,
        y: this.y + 100,
        alpha: 0,
        scale: 0,
        duration: 300,
        onComplete: () => trail.destroy()
      })
    }
  }
  
  // 创建俯冲命中特效
  createDiveHitEffect() {
    // 创建爆炸效果
    for (let i = 0; i < 20; i++) {
      const particle = this.scene.add.circle(
        this.x + Phaser.Math.Between(-30, 30),
        this.y + Phaser.Math.Between(-20, 20),
        Phaser.Math.Between(3, 6),
        this.accentColor,
        0.9
      )
      particle.setDepth(10)
      
      const angle = Phaser.Math.Between(0, 360) * Math.PI / 180
      const speed = Phaser.Math.Between(100, 200)
      
      this.scene.tweens.add({
        targets: particle,
        x: particle.x + Math.cos(angle) * speed,
        y: particle.y + Math.sin(angle) * speed,
        alpha: 0,
        scale: 0,
        duration: 600,
        onComplete: () => particle.destroy()
      })
    }
  }
  
  // 执行重击攻击
  performSlamAttack(player) {
    if (!this.scene || !player || !player.active) return
    
    // 停止移动
    this.setVelocityX(0)
    
    // 创建重击准备特效
    this.createSlamEffect()
    
    // 延迟执行伤害（重击有前摇）
    this.scene.time.delayedCall(400, () => {
      if (this.active && !this.isDead) {
        const distance = Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y)
        if (distance <= this.slamRange) {
          player.takeDamage(this.slamDamage)
        }
        // 创建重击冲击波
        this.createSlamShockwave()
      }
    })
  }
  
  // 创建重击特效
  createSlamEffect() {
    // 创建准备特效（红色警告圈）
    const warning = this.scene.add.circle(this.x, this.y, this.slamRange, this.color, 0.3)
    warning.setDepth(10)
    warning.setStrokeStyle(3, this.accentColor, 0.9)
    
    this.scene.tweens.add({
      targets: warning,
      alpha: { from: 0.3, to: 0.8 },
      duration: 200,
      yoyo: true,
      repeat: 2,
      onComplete: () => warning.destroy()
    })
  }
  
  // 创建重击冲击波
  createSlamShockwave() {
    // 创建大冲击波
    const shockwave = this.scene.add.circle(this.x, this.y, 10, this.color, 0.9)
    shockwave.setDepth(10)
    this.scene.tweens.add({
      targets: shockwave,
      radius: this.slamRange * 2,
      alpha: 0,
      duration: 500,
      onComplete: () => shockwave.destroy()
    })
    
    // 创建大量粒子
    for (let i = 0; i < 25; i++) {
      const angle = (i / 25) * Math.PI * 2
      const particle = this.scene.add.circle(
        this.x + Math.cos(angle) * 20,
        this.y + Math.sin(angle) * 20,
        Phaser.Math.Between(4, 7),
        this.accentColor,
        0.9
      )
      particle.setDepth(10)
      
      const speed = Phaser.Math.Between(100, 200)
      
      this.scene.tweens.add({
        targets: particle,
        x: particle.x + Math.cos(angle) * speed,
        y: particle.y + Math.sin(angle) * speed,
        alpha: 0,
        scale: 0,
        duration: 600,
        onComplete: () => particle.destroy()
      })
    }
  }
  
  // 执行分裂攻击
  performSplitAttack() {
    if (!this.scene) return
    
    // 创建分裂特效
    this.createSplitEffect()
    
    // 恢复一些血量
    this.health = Math.min(this.maxHealth, this.health + this.maxHealth * 0.2)
    
    // 创建两个小史莱姆（简化版，只创建视觉效果）
    for (let i = 0; i < 2; i++) {
      const split = this.scene.add.circle(
        this.x + Phaser.Math.Between(-30, 30),
        this.y + Phaser.Math.Between(-20, 20),
        12,
        this.color,
        0.8
      )
      split.setDepth(10)
      
      const angle = (i * 2 - 1) * Math.PI / 4
      const distance = 80
      
      this.scene.tweens.add({
        targets: split,
        x: split.x + Math.cos(angle) * distance,
        y: split.y + Math.sin(angle) * distance,
        alpha: 0,
        scale: 0,
        duration: 800,
        onComplete: () => split.destroy()
      })
    }
  }
  
  // 创建分裂特效
  createSplitEffect() {
    // 创建分裂闪光
    const flash = this.scene.add.circle(this.x, this.y, 30, this.accentColor, 0.9)
    flash.setDepth(10)
    this.scene.tweens.add({
      targets: flash,
      scale: 2,
      alpha: 0,
      duration: 300,
      onComplete: () => flash.destroy()
    })
    
    // 创建粒子效果
    for (let i = 0; i < 15; i++) {
      const particle = this.scene.add.circle(
        this.x + Phaser.Math.Between(-20, 20),
        this.y + Phaser.Math.Between(-20, 20),
        Phaser.Math.Between(3, 5),
        this.color,
        0.9
      )
      particle.setDepth(10)
      
      const angle = Phaser.Math.Between(0, 360) * Math.PI / 180
      const speed = Phaser.Math.Between(80, 150)
      
      this.scene.tweens.add({
        targets: particle,
        x: particle.x + Math.cos(angle) * speed,
        y: particle.y + Math.sin(angle) * speed,
        alpha: 0,
        scale: 0,
        duration: 500,
        onComplete: () => particle.destroy()
      })
    }
  }
  
  // 执行后跳
  performBackstep(player) {
    if (!this.scene || !player || !player.active) return
    
    const dx = player.x - this.x
    const backstepDirection = dx > 0 ? -1 : 1 // 远离玩家
    
    // 后跳
    this.setVelocityX(backstepDirection * 300)
    this.setVelocityY(-200)
    
    // 创建后跳特效
    this.createBackstepEffect()
  }
  
  // 创建后跳特效
  createBackstepEffect() {
    // 创建后跳轨迹
    for (let i = 0; i < 5; i++) {
      const trail = this.scene.add.circle(
        this.x,
        this.y,
        4,
        this.accentColor,
        0.6
      )
      trail.setDepth(10)
      
      this.scene.tweens.add({
        targets: trail,
        alpha: 0,
        scale: 0,
        duration: 200,
        onComplete: () => trail.destroy()
      })
    }
  }
  
  // 开始连射
  startRapidFire(player) {
    if (!this.scene || !player || !player.active) return
    
    // 使用预设的连射次数，如果没有则使用默认值
    if (this.rapidFireCount === undefined) {
      this.rapidFireCount = this.rapidFireShots || 3
    } else {
      this.rapidFireCount = this.rapidFireCount || 3
    }
    this.rapidFireTimer = 0
    
    // 创建连射准备特效（像素风格）
    const prep = this.scene.add.graphics()
    prep.fillStyle(this.color, 0.7)
    prep.fillRect(-20, -20, 40, 40)
    prep.lineStyle(2, this.color, 1)
    prep.strokeRect(-20, -20, 40, 40)
    prep.setDepth(10)
    prep.setPosition(this.x, this.y)
    this.scene.tweens.add({
      targets: prep,
      scale: 1.5,
      alpha: 0,
      duration: 200,
      onComplete: () => prep.destroy()
    })
    
    // 立即发射第一发
    this.performRangedAttack(player)
    this.rapidFireCount--
  }
  
  // ========== BOSS_2 (森林守护者) 特殊能力 ==========
  
  performHeal() {
    if (!this.active || this.isDead || !this.canHeal) return;
    
    // 治疗自身
    const healAmount = this.healAmount;
    this.health = Math.min(this.maxHealth, this.health + healAmount);
    
    // 创建治疗特效
    this.createHealEffect();
    
    // 显示治疗文本
    this.scene.showFloatingText(this.x, this.y - 50, `+${healAmount}`, 0x00ff00);
    
    // 播放治疗音效
    // this.scene.sound.play('heal', { volume: 0.5 });
  }
  
  createHealEffect() {
    // 中心绿色光芒 - 增强版
    const centerGlow = this.scene.add.circle(this.x, this.y, 30, 0x00ff00, 0.9);
    centerGlow.setDepth(10);
    this.scene.tweens.add({
      targets: centerGlow,
      scale: 3,
      alpha: 0,
      duration: 1200,
      ease: 'Cubic.easeOut',
      onComplete: () => centerGlow.destroy()
    });
    
    // 治疗光环波纹
    const auraCount = 3;
    for (let i = 0; i < auraCount; i++) {
      this.scene.time.delayedCall(i * 200, () => {
        if (this.active && !this.isDead) {
          const aura = this.scene.add.circle(this.x, this.y, 20, 0x32cd32, 0.8);
          aura.setDepth(10);
          this.scene.tweens.add({
            targets: aura,
            scale: 4,
            alpha: 0,
            duration: 800,
            ease: 'Cubic.easeOut',
            onComplete: () => aura.destroy()
          });
        }
      });
    }
    
    // 大量治疗粒子
    for (let i = 0; i < 30; i++) {
      const particle = this.scene.add.circle(
        this.x,
        this.y,
        Phaser.Math.Between(2, 5),
        Phaser.Math.Between(0x00ff00, 0x32cd32),
        0.9
      );
      particle.setDepth(10);
      const angle = (i / 30) * Math.PI * 2;
      const speed = Phaser.Math.Between(80, 150);
      this.scene.tweens.add({
        targets: particle,
        x: particle.x + Math.cos(angle) * speed,
        y: particle.y + Math.sin(angle) * speed,
        alpha: 0,
        scale: 0,
        duration: 1000,
        ease: 'Quart.easeOut',
        onComplete: () => particle.destroy()
      });
    }
    
    // 旋转叶子飘散效果
    for (let i = 0; i < 12; i++) {
      const leaf = this.scene.add.triangle(
        this.x,
        this.y,
        0, 0,
        12, 24,
        -12, 24,
        0x228b22, 0.9
      );
      leaf.setDepth(10);
      const angle = (i / 12) * Math.PI * 2;
      const speed = Phaser.Math.Between(50, 100);
      this.scene.tweens.add({
        targets: leaf,
        x: leaf.x + Math.cos(angle) * speed,
        y: leaf.y + Math.sin(angle) * speed,
        alpha: 0,
        scale: 0.3,
        rotation: Math.PI * 2,
        duration: 1500,
        ease: 'Cubic.easeOut',
        onComplete: () => leaf.destroy()
      });
    }
  }
  
  performVineAttack(player) {
    if (!this.active || this.isDead || !this.canVineAttack || !player || !player.active) return;
    
    // 创建多条藤蔓
    const vineCount = 3;
    const attackInterval = 200;
    
    for (let i = 0; i < vineCount; i++) {
      this.scene.time.delayedCall(i * attackInterval, () => {
        if (this.active && !this.isDead && player.active) {
          this.createVine(this.x, this.y, player);
        }
      });
    }
  }
  
  createVine(startX, startY, target) {
    // 藤蔓生长动画
    const vineSprite = this.scene.add.graphics();
    let hitX = path[3].x;
    let hitY = path[3].y;
    vineSprite.setDepth(10);
    
    // 藤蔓路径点 - 更自然的弯曲
    const path = [
      { x: startX, y: startY },
      { x: startX + Phaser.Math.Between(-80, 80), y: startY + Phaser.Math.Between(20, 50) },
      { x: target.x + Phaser.Math.Between(-40, 40), y: target.y - Phaser.Math.Between(0, 30) },
      { x: target.x + Phaser.Math.Between(-20, 20), y: target.y }
    ];
    
    // 藤蔓生长动画
    const growDuration = 600;
    let growProgress = 0;
    
    // 添加藤蔓起始特效
    const vineStart = this.scene.add.circle(startX, startY, 8, 0x228b22, 0.8);
    this.scene.tweens.add({
      targets: vineStart,
      scale: 2,
      alpha: 0,
      duration: 300,
      onComplete: () => vineStart.destroy()
    });
    
    const growTween = this.scene.tweens.add({
      targets: { progress: 0 },
      progress: 1,
      duration: growDuration,
      ease: 'Cubic.easeOut',
      onUpdate: function() {
        growProgress = this.progress;
        vineSprite.clear();
        
        // 绘制藤蔓主体
        vineSprite.lineStyle(6, 0x228b22, 0.9);
        vineSprite.beginPath();
        
        // 贝塞尔曲线路径
        const t = growProgress;
        const p0 = path[0];
        const p1 = path[1];
        const p2 = path[2];
        const p3 = path[3];
        
        const x = Math.pow(1 - t, 3) * p0.x + 3 * Math.pow(1 - t, 2) * t * p1.x + 3 * (1 - t) * Math.pow(t, 2) * p2.x + Math.pow(t, 3) * p3.x;
        const y = Math.pow(1 - t, 3) * p0.y + 3 * Math.pow(1 - t, 2) * t * p1.y + 3 * (1 - t) * Math.pow(t, 2) * p2.y + Math.pow(t, 3) * p3.y;
        hitX = x;
        hitY = y;
        
        // 绘制从起点到当前点的路径
        vineSprite.moveTo(p0.x, p0.y);
        
        // 分段绘制贝塞尔曲线
        const segments = 10;
        for (let i = 1; i <= segments * t; i++) {
          const segmentT = i / segments;
          const sx = Math.pow(1 - segmentT, 3) * p0.x + 3 * Math.pow(1 - segmentT, 2) * segmentT * p1.x + 3 * (1 - segmentT) * Math.pow(segmentT, 2) * p2.x + Math.pow(segmentT, 3) * p3.x;
          const sy = Math.pow(1 - segmentT, 3) * p0.y + 3 * Math.pow(1 - segmentT, 2) * segmentT * p1.y + 3 * (1 - segmentT) * Math.pow(segmentT, 2) * p2.y + Math.pow(segmentT, 3) * p3.y;
          vineSprite.lineTo(sx, sy);
        }
        vineSprite.strokePath();
        
        // 藤蔓上的节点
        vineSprite.fillStyle(0x006400, 0.8);
        const nodeCount = Math.floor(10 * t);
        for (let i = 1; i <= nodeCount; i++) {
          const nodeT = i / 10;
          const nx = Math.pow(1 - nodeT, 3) * p0.x + 3 * Math.pow(1 - nodeT, 2) * nodeT * p1.x + 3 * (1 - nodeT) * Math.pow(nodeT, 2) * p2.x + Math.pow(nodeT, 3) * p3.x;
          const ny = Math.pow(1 - nodeT, 3) * p0.y + 3 * Math.pow(1 - nodeT, 2) * nodeT * p1.y + 3 * (1 - nodeT) * Math.pow(nodeT, 2) * p2.y + Math.pow(nodeT, 3) * p3.y;
          vineSprite.fillCircle(nx, ny, 3);
        }
      },
      onComplete: () => {
        // 藤蔓到达目标，造成伤害
        if (target.active) {
          target.takeDamage(this.vineAttackDamage);
          
          // 创建藤蔓击中特效
          this.createVineHitEffect(hitX, hitY);
        }
        
        // 藤蔓消失动画
        vineSprite.lineStyle(6, 0x228b22, 0.5);
        this.scene.tweens.add({
          targets: vineSprite,
          alpha: 0,
          duration: 300,
          onComplete: () => vineSprite.destroy()
        });
      }
    });
  }
  
  createVineHitEffect(x, y) {
    // 藤蔓击中时的爆炸效果 - 增强版
    const hitCircle = this.scene.add.circle(x, y, 15, 0x228b22, 0.9);
    hitCircle.setDepth(10);
    this.scene.tweens.add({
      targets: hitCircle,
      scale: 4,
      alpha: 0,
      duration: 500,
      ease: 'Cubic.easeOut',
      onComplete: () => hitCircle.destroy()
    });
    
    // 二次爆炸效果
    this.scene.time.delayedCall(150, () => {
      const secondaryHit = this.scene.add.circle(x, y, 10, 0x32cd32, 0.8);
      this.scene.tweens.add({
        targets: secondaryHit,
        scale: 3,
        alpha: 0,
        duration: 400,
        ease: 'Cubic.easeOut',
        onComplete: () => secondaryHit.destroy()
      });
    });
    
    // 大量绿色粒子
    for (let i = 0; i < 20; i++) {
      const particle = this.scene.add.circle(
        x,
        y,
        Phaser.Math.Between(3, 6),
        Phaser.Math.Between(0x228b22, 0x32cd32),
        0.9
      );
      particle.setDepth(10);
      const angle = (i / 20) * Math.PI * 2;
      const speed = Phaser.Math.Between(100, 200);
      this.scene.tweens.add({
        targets: particle,
        x: particle.x + Math.cos(angle) * speed,
        y: particle.y + Math.sin(angle) * speed,
        alpha: 0,
        scale: 0,
        duration: 800,
        ease: 'Quart.easeOut',
        onComplete: () => particle.destroy()
      });
    }
    
    // 藤蔓缠绕特效
    const vineWraps = 3;
    for (let i = 0; i < vineWraps; i++) {
      this.scene.time.delayedCall(i * 100, () => {
        const wrap = this.scene.add.circle(x, y, 8 + i * 5, 0x006400, 0.5);
        wrap.setDepth(10);
        this.scene.tweens.add({
          targets: wrap,
          scale: 2,
          alpha: 0,
          duration: 500,
          ease: 'Cubic.easeOut',
          onComplete: () => wrap.destroy()
        });
      });
    }
  }
  
  // --- 新版枯木技能 ---
  performGroundSpike(player) {
    if (!this.scene || !player || !player.active) return
    
    const targetX = player.x
    const targetY = Math.min(this.scene.groundY - 12, player.y + 18)
    const warning = this.scene.add.circle(targetX, targetY, this.groundSpikeRadius, 0xff4444, 0.25)
    warning.setStrokeStyle(3, this.accentColor, 0.9)
    warning.setDepth(20)
    
    this.scene.time.delayedCall(1000, () => {
      warning.destroy()
      if (!this.active || this.isDead) return
      
      const spike = this.scene.add.rectangle(targetX, targetY, 32, 140, this.color, 0.95)
      spike.setDepth(20)
      spike.setOrigin(0.5, 1)
      this.scene.tweens.add({
        targets: spike,
        scaleY: { from: 0.2, to: 1.1 },
        alpha: { from: 0.3, to: 1 },
        duration: 180,
        yoyo: true,
        onComplete: () => spike.destroy()
      })
      
      const distance = Phaser.Math.Distance.Between(player.x, player.y, targetX, targetY)
      if (distance <= this.groundSpikeRadius + 8) {
        player.takeDamage(Math.floor(this.damage * 1.3))
        if (player.body) {
          player.body.setVelocityY(-260)
        }
      }
    })
  }
  
  performVineSweepAttack(player) {
    if (!this.scene || !player || !player.active) return
    
    const sweepY = this.scene.groundY - 12
    const sweepHeight = 80
    const sweep = this.scene.add.rectangle(this.x, sweepY, 0, sweepHeight, this.accentColor, 0.28)
    sweep.setOrigin(0.5, 1)
    sweep.setDepth(18)
    sweep._hit = false
    
    this.scene.tweens.add({
      targets: sweep,
      width: this.vineSweepLength,
      duration: 520,
      ease: 'Quad.easeOut',
      onUpdate: () => {
        if (sweep._hit || !player.active) return
        const withinX = Math.abs(player.x - sweep.x) <= sweep.width / 2
        const withinY = player.y >= sweepY - sweepHeight && player.y <= sweepY + 10
        if (withinX && withinY) {
          sweep._hit = true
          player.takeDamage(Math.floor(this.vineSweepDamage))
          if (player.body) {
            player.body.setVelocityY(-200)
          }
        }
      },
      onComplete: () => sweep.destroy()
    })
  }
  
  performSporeCloud(player) {
    if (!this.scene || !player || !player.active) return
    
    for (let i = 0; i < this.sporeCount; i++) {
      this.scene.time.delayedCall(i * 160, () => {
        if (!this.active || this.isDead) return
        const targetX = player.x + Phaser.Math.Between(-80, 80)
        const targetY = player.y + Phaser.Math.Between(-20, 20)
        this.createSporeProjectile(targetX, targetY)
      })
    }
  }
  
  createSporeProjectile(targetX, targetY) {
    const spore = this.scene.add.circle(this.x, this.y - 20, 10, this.accentColor, 0.8)
    spore.setDepth(12)
    this.scene.physics.add.existing(spore)
    spore.body.setAllowGravity(false)
    spore.body.setCircle(10)
    
    const angle = Phaser.Math.Angle.Between(this.x, this.y, targetX, targetY)
    const speed = 150
    spore.body.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed)
    
    const overlapChecker = this.scene.time.addEvent({
      delay: 60,
      repeat: 50,
      callback: () => {
        // 若场景或玩家不存在（如复活切换），安全退出
        if (!this.scene) return overlapChecker.remove()
        const player = this.scene.player
        if (!spore.active || !player || !player.active) return
        const distance = Phaser.Math.Distance.Between(spore.x, spore.y, player.x, player.y)
        if (distance < 24) {
          this.applySporeDebuff(player)
          spore.destroy()
          overlapChecker.remove()
        }
      }
    })
    
    this.scene.time.delayedCall(3600, () => {
      if (spore && spore.active) spore.destroy()
      overlapChecker.remove()
    })
  }
  
  applySporeDebuff(player) {
    if (!player || !player.active) return
    
    player.takeDamage(Math.floor(this.sporeDotDamage))
    const originalSpeed = player.speedMultiplier || 1
    player.speedMultiplier = Math.min(originalSpeed, this.sporeSlowMultiplier)
    this.scene.time.delayedCall(this.sporeDotDuration, () => {
      if (player.active) {
        player.speedMultiplier = 1
      }
    })
    
    // 毒素持续伤害
    for (let i = 1; i <= 3; i++) {
      this.scene.time.delayedCall(i * 600, () => {
        if (player.active) {
          player.takeDamage(Math.floor(this.sporeDotDamage * 0.6))
        }
      })
    }
  }
  
  // ========== BOSS_4 (冰霜领主) 特殊能力 ==========
  
  performFreeze(player) {
    if (!this.active || this.isDead || !this.canFreeze || !player || !player.active) return;
    
    // 检查玩家是否在冰冻范围内
    const distance = Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y);
    if (distance > this.freezeRange) return;
    
    // 冻结玩家
    player.freeze(this.freezeDuration);
    
    // 创建冰冻特效
    this.createFreezeEffect(player.x, player.y);
    
    // 显示冰冻文本
    this.scene.showFloatingText(player.x, player.y - 30, '冻结!', 0x00ffff);
    
    // 对玩家造成伤害
    player.takeDamage(this.damage);
  }
  
  createFreezeEffect(x, y) {
    // 中心冰爆效果 - 增强版
    const iceBurst = this.scene.add.circle(x, y, 12, 0x00ffff, 0.9);
    iceBurst.setDepth(10);
    this.scene.tweens.add({
      targets: iceBurst,
      scale: 4,
      alpha: 0,
      duration: 600,
      ease: 'Cubic.easeOut',
      onComplete: () => iceBurst.destroy()
    });
    
    // 冰环扩散效果
    const ringCount = 2;
    for (let i = 0; i < ringCount; i++) {
      this.scene.time.delayedCall(i * 200, () => {
        const iceRing = this.scene.add.circle(x, y, 10, 0x00ffff, 0.6);
        iceRing.setStrokeStyle(3, 0x00bfff, 0.8);
        iceRing.setDepth(10);
        this.scene.tweens.add({
          targets: iceRing,
          scale: 3,
          alpha: 0,
          duration: 500,
          ease: 'Cubic.easeOut',
          onComplete: () => iceRing.destroy()
        });
      });
    }
    
    // 大量冰晶粒子
    for (let i = 0; i < 30; i++) {
      const crystal = this.scene.add.polygon(
        x,
        y,
        [0, 0, 6, 12, -6, 12], // 三角形冰晶
        Phaser.Math.Between(0x00ffff, 0x87ceeb),
        0.9
      );
      crystal.setDepth(10);
      const angle = (i / 30) * Math.PI * 2;
      const speed = Phaser.Math.Between(100, 200);
      this.scene.tweens.add({
        targets: crystal,
        x: crystal.x + Math.cos(angle) * speed,
        y: crystal.y + Math.sin(angle) * speed,
        alpha: 0,
        scale: 0,
        rotation: Math.PI * 2,
        duration: 800,
        ease: 'Quart.easeOut',
        onComplete: () => crystal.destroy()
      });
    }
    
    // 冰冻雾气效果
    const frost = this.scene.add.circle(x, y, 20, 0x87ceeb, 0.5);
    frost.setDepth(10);
    this.scene.tweens.add({
      targets: frost,
      scale: 5,
      alpha: 0,
      duration: 1000,
      ease: 'Cubic.easeOut',
      onComplete: () => frost.destroy()
    });
  }
  
  performIceWall() {
    if (!this.active || this.isDead || !this.canIceWall) return;
    
    // 在Boss周围创建冰墙
    const wallPositions = [
      { x: this.x - 100, y: this.y },
      { x: this.x + 100, y: this.y },
      { x: this.x, y: this.y - 100 },
      { x: this.x, y: this.y + 100 }
    ];
    
    wallPositions.forEach(pos => {
      this.createIceWall(pos.x, pos.y);
    });
  }
  
  createIceWall(x, y) {
    // 创建冰墙精灵
    const iceWall = this.scene.add.graphics();
    iceWall.setDepth(5);
    
    // 绘制冰墙
    const wallWidth = 25;
    const wallHeight = 70;
    
    // 冰墙生长动画
    iceWall.alpha = 0;
    this.scene.tweens.add({
      targets: iceWall,
      alpha: 1,
      duration: 500,
      ease: 'Cubic.easeOut'
    });
    
    // 冰墙主体
    iceWall.fillStyle(0x00bfff, 0.9);
    iceWall.fillRect(x - wallWidth/2, y - wallHeight/2, wallWidth, wallHeight);
    
    // 冰墙边框
    iceWall.lineStyle(2, 0xffffff, 0.8);
    iceWall.strokeRect(x - wallWidth/2, y - wallHeight/2, wallWidth, wallHeight);
    
    // 冰墙细节
    iceWall.fillStyle(0x87ceeb, 0.9);
    iceWall.fillRect(x - wallWidth/2 + 3, y - wallHeight/2 + 7, wallWidth - 6, wallHeight - 14);
    
    // 冰晶体
    iceWall.fillStyle(0xffffff, 0.7);
    iceWall.fillRect(x - wallWidth/2 + 5, y - wallHeight/2 + 12, 3, wallHeight - 24);
    iceWall.fillRect(x + wallWidth/2 - 8, y - wallHeight/2 + 18, 3, wallHeight - 36);
    iceWall.fillRect(x - 2, y - wallHeight/2 + 8, 4, wallHeight - 16);
    
    // 冰晶装饰
    for (let i = 0; i < 5; i++) {
      const crystalX = x + Phaser.Math.Between(-wallWidth/2 + 4, wallWidth/2 - 4);
      const crystalY = y + Phaser.Math.Between(-wallHeight/2 + 4, wallHeight/2 - 4);
      iceWall.fillStyle(0xffffff, 0.5 + Math.random() * 0.3);
      iceWall.fillCircle(crystalX, crystalY, Phaser.Math.Between(1, 2));
    }
    
    // 冰墙发光效果
    const wallGlow = this.scene.add.circle(x, y, wallHeight/2, 0x00ffff, 0.2);
    wallGlow.setDepth(4);
    
    // 添加碰撞检测
    const wallBody = this.scene.physics.add.staticImage(x, y, '').setSize(wallWidth, wallHeight);
    wallBody.iceWall = true;
    
    // 冰墙持续时间
    this.scene.time.delayedCall(8000, () => {
      // 冰墙消失动画
      this.scene.tweens.add({
        targets: iceWall,
        alpha: 0,
        duration: 500,
        ease: 'Cubic.easeIn',
        onComplete: () => iceWall.destroy()
      });
      
      this.scene.tweens.add({
        targets: wallGlow,
        alpha: 0,
        duration: 500,
        onComplete: () => wallGlow.destroy()
      });
      
      if (wallBody && wallBody.body) {
        wallBody.destroy();
      }
    });
  }
  
  performBlizzard() {
    if (!this.active || this.isDead || !this.canBlizzard) return;
    
    // 创建暴风雪区域
    const blizzardRadius = 180;
    const blizzardDuration = this.blizzardDuration;
    
    // 暴风雪中心特效
    const blizzardCenter = this.scene.add.circle(this.x, this.y, 20, 0x00ffff, 0.8);
    blizzardCenter.setDepth(10);
    this.scene.tweens.add({
      targets: blizzardCenter,
      scale: 2,
      alpha: 0.5,
      duration: 1000,
      yoyo: true,
      repeat: Math.floor(blizzardDuration / 2000),
      ease: 'Sine.easeInOut'
    });
    
    // 暴风雪区域效果
    const blizzard = this.scene.add.circle(this.x, this.y, blizzardRadius, 0x87ceeb, 0.4);
    blizzard.setDepth(10);
    this.scene.tweens.add({
      targets: blizzard,
      scale: 1.3,
      alpha: 0.6,
      duration: 800,
      yoyo: true,
      repeat: Math.floor(blizzardDuration / 1600),
      ease: 'Sine.easeInOut'
    });
    
    // 暴风雪旋转效果
    const rotateEffect = this.scene.add.graphics();
    rotateEffect.setDepth(10);
    let rotation = 0;
    const rotateTimer = this.scene.time.addEvent({
      delay: 50,
      callback: () => {
        rotation += 0.05;
        rotateEffect.clear();
        
        // 绘制旋转冰晶
        rotateEffect.lineStyle(2, 0x00ffff, 0.6);
        for (let i = 0; i < 8; i++) {
          const angle = rotation + (i / 8) * Math.PI * 2;
          const x1 = this.x + Math.cos(angle) * (blizzardRadius * 0.7);
          const y1 = this.y + Math.sin(angle) * (blizzardRadius * 0.7);
          const x2 = this.x + Math.cos(angle) * blizzardRadius;
          const y2 = this.y + Math.sin(angle) * blizzardRadius;
          rotateEffect.beginPath();
          rotateEffect.moveTo(x1, y1);
          rotateEffect.lineTo(x2, y2);
          rotateEffect.strokePath();
          
          // 小冰晶
          rotateEffect.fillStyle(0xffffff, 0.8);
          rotateEffect.fillCircle(x2, y2, 3);
        }
      },
      callbackScope: this,
      repeat: Math.floor(blizzardDuration / 50)
    });
    
    // 显示暴风雪文本
    this.scene.showFloatingText(this.x, this.y - 80, '暴风雪!', 0x00ffff);
    
    // 持续造成伤害和减速效果
    const damageInterval = 500;
    const blizzardTimer = this.scene.time.addEvent({
      delay: damageInterval,
      callback: () => {
        // 检查玩家是否在暴风雪范围内
        const player = this.scene.player;
        if (player && player.active) {
          const distance = Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y);
          if (distance <= blizzardRadius) {
            // 减速效果
            player.speed *= 0.6;
            
            // 造成伤害
            player.takeDamage(this.damage * 0.5);
            
            // 小冰冻特效
            this.createSmallFreezeEffect(player.x, player.y);
          }
        }
      },
      callbackScope: this,
      repeat: Math.floor(blizzardDuration / damageInterval) - 1
    });
    
    // 结束暴风雪
    this.scene.time.delayedCall(blizzardDuration, () => {
      // 消失动画
      this.scene.tweens.add({
        targets: [blizzard, blizzardCenter],
        alpha: 0,
        duration: 1000,
        onComplete: () => {
          blizzard.destroy();
          blizzardCenter.destroy();
        }
      });
      
      rotateTimer.remove();
      rotateEffect.destroy();
      blizzardTimer.remove();
      
      // 恢复玩家速度
      const player = this.scene.player;
      if (player && player.active) {
        player.speed /= 0.6;
      }
    });
  }
  
  createSmallFreezeEffect(x, y) {
    // 小冰晶上升效果
    const iceParticle = this.scene.add.polygon(
      x,
      y,
      [0, 0, 4, 8, -4, 8], // 小三角形冰晶
      0x00ffff,
      0.9
    );
    iceParticle.setDepth(10);
    
    this.scene.tweens.add({
      targets: iceParticle,
      y: iceParticle.y - 30,
      alpha: 0,
      scale: 0,
      rotation: Math.PI * 2,
      duration: 1200,
      ease: 'Cubic.easeOut',
      onComplete: () => iceParticle.destroy()
    });
    
    // 额外的小冰晶
    for (let i = 0; i < 3; i++) {
      this.scene.time.delayedCall(i * 100, () => {
        const smallCrystal = this.scene.add.circle(
          x + Phaser.Math.Between(-5, 5),
          y + Phaser.Math.Between(-5, 5),
          2,
          0x87ceeb,
          0.8
        );
        smallCrystal.setDepth(10);
        this.scene.tweens.add({
          targets: smallCrystal,
          y: smallCrystal.y - 20,
          x: smallCrystal.x + Phaser.Math.Between(-10, 10),
          alpha: 0,
          scale: 0,
          duration: 800,
          ease: 'Cubic.easeOut',
          onComplete: () => smallCrystal.destroy()
        });
      });
    }
  }
  
  // ========== GUARDIAN 特殊能力 ==========
  
  performCounterAttack(player) {
    if (!this.scene || !player || !player.active) return
    
    // 进入防御姿态
    this.isDefending = true
    this.defenseDuration = 1500
    this.setTint(0x4169e1)
    
    // 创建反击准备特效
    const counterPrep = this.scene.add.circle(this.x, this.y, 30, 0x00bfff, 0.6)
    counterPrep.setDepth(10)
    this.scene.tweens.add({
      targets: counterPrep,
      scale: 2,
      alpha: 0,
      duration: 500,
      onComplete: () => counterPrep.destroy()
    })
    
    // 延迟反击
    this.scene.time.delayedCall(800, () => {
      if (this.active && !this.isDead && player.active) {
        const distance = Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y)
        if (distance <= this.counterRange) {
          player.takeDamage(this.counterDamage)
          this.createCounterEffect()
          this.scene.showFloatingText(player.x, player.y - 30, '反击!', 0x00bfff)
        }
        this.isDefending = false
        this.setTint(0xffffff)
      }
    })
  }
  
  createCounterEffect() {
    // 创建反击冲击波
    const shockwave = this.scene.add.circle(this.x, this.y, 10, 0x00bfff, 0.9)
    shockwave.setDepth(10)
    this.scene.tweens.add({
      targets: shockwave,
      radius: 80,
      alpha: 0,
      duration: 400,
      onComplete: () => shockwave.destroy()
    })
    
    // 创建能量粒子
    for (let i = 0; i < 12; i++) {
      const particle = this.scene.add.circle(
        this.x,
        this.y,
        Phaser.Math.Between(3, 5),
        0x87ceeb,
        0.9
      )
      particle.setDepth(10)
      const angle = (i / 12) * Math.PI * 2
      const speed = Phaser.Math.Between(100, 180)
      this.scene.tweens.add({
        targets: particle,
        x: particle.x + Math.cos(angle) * speed,
        y: particle.y + Math.sin(angle) * speed,
        alpha: 0,
        scale: 0,
        duration: 500,
        onComplete: () => particle.destroy()
      })
    }
  }
  
  createShieldHitEffect() {
    // 护盾受击特效
    const shield = this.scene.add.circle(this.x, this.y, 25, 0x00bfff, 0.5)
    shield.setDepth(10)
    shield.setStrokeStyle(3, 0x87ceeb, 0.8)
    this.scene.tweens.add({
      targets: shield,
      scale: 1.3,
      alpha: 0,
      duration: 300,
      onComplete: () => shield.destroy()
    })
  }
  
  createShieldBreakEffect() {
    // 护盾破碎特效
    for (let i = 0; i < 20; i++) {
      const fragment = this.scene.add.circle(
        this.x,
        this.y,
        Phaser.Math.Between(2, 4),
        0x87ceeb,
        0.9
      )
      fragment.setDepth(10)
      const angle = (i / 20) * Math.PI * 2
      const speed = Phaser.Math.Between(80, 150)
      this.scene.tweens.add({
        targets: fragment,
        x: fragment.x + Math.cos(angle) * speed,
        y: fragment.y + Math.sin(angle) * speed,
        alpha: 0,
        scale: 0,
        duration: 600,
        onComplete: () => fragment.destroy()
      })
    }
  }
  
  createShieldRegenEffect() {
    // 护盾再生特效
    const regen = this.scene.add.circle(this.x, this.y, 20, 0x00bfff, 0.7)
    regen.setDepth(10)
    this.scene.tweens.add({
      targets: regen,
      scale: 1.5,
      alpha: 0,
      duration: 500,
      onComplete: () => regen.destroy()
    })
  }
  
  // ========== SHADOW 特殊能力 ==========
  
  activateStealth() {
    this.isStealthed = true
    this.stealthTimer = 0
    this.setAlpha(0.9) // 初始隐身保持较高可见度
    this.setVisible(true)
    this.setTint(0x706fd3)
    
    // 隐身特效
    const stealthEffect = this.scene.add.circle(this.x, this.y, 30, 0x706fd3, 0.5)
    stealthEffect.setDepth(10)
    this.scene.tweens.add({
      targets: stealthEffect,
      scale: 2,
      alpha: 0,
      duration: 500,
      onComplete: () => stealthEffect.destroy()
    })
    
    this.scene.showFloatingText(this.x, this.y - 30, '隐身!', 0x706fd3)
  }
  
  deactivateStealth() {
    this.isStealthed = false
    this.stealthTimer = 0
    this.setAlpha(1)
    this.clearTint()
    
    // 现身特效
    const revealEffect = this.scene.add.circle(this.x, this.y, 30, 0xff00ff, 0.7)
    revealEffect.setDepth(10)
    this.scene.tweens.add({
      targets: revealEffect,
      scale: 1.5,
      alpha: 0,
      duration: 400,
      onComplete: () => revealEffect.destroy()
    })
  }
  
  performAmbushAttack(player) {
    if (!this.scene || !player || !player.active) return
    
    // 取消隐身
    this.deactivateStealth()
    
    // 快速突袭
    const dx = player.x - this.x
    const direction = dx > 0 ? 1 : -1
    this.setVelocityX(direction * 500)
    
    // 创建突袭轨迹
    for (let i = 0; i < 8; i++) {
      const trail = this.scene.add.circle(
        this.x - direction * i * 10,
        this.y,
        4,
        0xff00ff,
        0.8
      )
      trail.setDepth(10)
      this.scene.tweens.add({
        targets: trail,
        alpha: 0,
        scale: 0,
        duration: 200,
        delay: i * 20,
        onComplete: () => trail.destroy()
      })
    }
    
    // 检查命中
    this.scene.time.delayedCall(300, () => {
      if (this.active && !this.isDead && player.active) {
        const distance = Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y)
        if (distance < 50) {
          player.takeDamage(this.ambushDamage)
          this.createAmbushHitEffect()
          this.scene.showFloatingText(player.x, player.y - 30, '突袭!', 0xff00ff)
        }
        this.setVelocityX(0)
      }
    })
  }
  
  createAmbushHitEffect() {
    // 突袭命中特效
    const burst = this.scene.add.circle(this.x, this.y, 15, 0xff00ff, 0.9)
    burst.setDepth(10)
    this.scene.tweens.add({
      targets: burst,
      radius: 60,
      alpha: 0,
      duration: 400,
      onComplete: () => burst.destroy()
    })
    
    // 粒子效果
    for (let i = 0; i < 15; i++) {
      const particle = this.scene.add.circle(
        this.x,
        this.y,
        Phaser.Math.Between(3, 5),
        0x706fd3,
        0.9
      )
      particle.setDepth(10)
      const angle = (i / 15) * Math.PI * 2
      const speed = Phaser.Math.Between(100, 200)
      this.scene.tweens.add({
        targets: particle,
        x: particle.x + Math.cos(angle) * speed,
        y: particle.y + Math.sin(angle) * speed,
        alpha: 0,
        scale: 0,
        duration: 500,
        onComplete: () => particle.destroy()
      })
    }
  }
  
  performBlink(player) {
    if (!this.scene || !player || !player.active) return
    
    // 闪现到玩家附近
    const dx = player.x - this.x
    const direction = dx > 0 ? 1 : -1
    const blinkX = player.x - direction * this.blinkRange
    
    // 闪现特效（消失）
    const vanish = this.scene.add.circle(this.x, this.y, 25, 0x706fd3, 0.7)
    vanish.setDepth(10)
    this.scene.tweens.add({
      targets: vanish,
      scale: 0,
      alpha: 0,
      duration: 200,
      onComplete: () => vanish.destroy()
    })
    
    // 闪现
    this.setX(blinkX)
    
    // 闪现特效（出现）
    const appear = this.scene.add.circle(this.x, this.y, 25, 0xff00ff, 0.7)
    appear.setDepth(10)
    appear.setScale(0)
    this.scene.tweens.add({
      targets: appear,
      scale: 1.5,
      alpha: 0,
      duration: 300,
      onComplete: () => appear.destroy()
    })
  }
  
  // ========== WARLORD 特殊能力 ==========
  
  performSummon() {
    if (!this.scene || !this.scene.enemies) return
    
    // 召唤特效
    this.createSummonEffect()
    
    // 在周围召唤小怪
    for (let i = 0; i < this.summonCount; i++) {
      const angle = (i / this.summonCount) * Math.PI * 2
      const summonX = this.x + Math.cos(angle) * 80
      const summonY = this.y + Math.sin(angle) * 80
      
      // 延迟召唤，创建连续效果
      this.scene.time.delayedCall(i * 300, () => {
        if (this.active && !this.isDead) {
          const normalEnemy = new Enemy(this.scene, summonX, summonY, ENEMY_TYPES.NORMAL, this.difficulty * 0.7)
          if (normalEnemy && this.scene.enemies) {
            this.scene.enemies.push(normalEnemy)
            // 添加碰撞检测
            if (this.scene.physics && this.scene.platforms) {
              this.scene.physics.add.collider(
                normalEnemy,
                this.scene.platforms,
                null,
                (enemy, platform) => platform.visible && platform.alpha >= 0.1,
                this.scene
              )
            }
            this.scene.physics.add.collider(normalEnemy, this.scene.player, () => {
              const damage = this.scene.player.takeDamage(normalEnemy.damage)
              if (damage > 0) {
                this.scene.updateUI()
              }
            })
          }
        }
      })
    }
    
    this.scene.showFloatingText(this.x, this.y - 50, '召唤!', 0xff4500)
  }
  
  createSummonEffect() {
    // 召唤法阵
    const circle = this.scene.add.circle(this.x, this.y, 40, 0xff4500, 0.4)
    circle.setDepth(10)
    circle.setStrokeStyle(3, 0xff6600, 0.8)
    this.scene.tweens.add({
      targets: circle,
      radius: 60,
      alpha: 0,
      duration: 1000,
      onComplete: () => circle.destroy()
    })
    
    // 能量粒子
    for (let i = 0; i < 16; i++) {
      const particle = this.scene.add.circle(
        this.x,
        this.y,
        Phaser.Math.Between(3, 6),
        0xff6600,
        0.9
      )
      particle.setDepth(10)
      const angle = (i / 16) * Math.PI * 2
      const speed = Phaser.Math.Between(60, 120)
      this.scene.tweens.add({
        targets: particle,
        x: particle.x + Math.cos(angle) * speed,
        y: particle.y + Math.sin(angle) * speed,
        alpha: 0,
        scale: 0,
        duration: 800,
        delay: i * 50,
        onComplete: () => particle.destroy()
      })
    }
  }
  
  startMultiAttack(player) {
    if (!this.scene || !player || !player.active) return
    
    this.multiAttackCount = this.multiAttackCount || 3
    this.multiAttackTimer = 0
    
    // 多重攻击准备特效
    const prep = this.scene.add.circle(this.x, this.y, 25, 0xff4500, 0.8)
    prep.setDepth(10)
    this.scene.tweens.add({
      targets: prep,
      scale: 1.8,
      alpha: 0,
      duration: 300,
      onComplete: () => prep.destroy()
    })
    
    // 立即发射第一发
    this.performRangedAttack(player)
    this.multiAttackCount--
  }
  
  // 寒霜巨像技能实现
  performShardScatter(player) {
    if (!this.scene || !player || !player.active) return
    
    const baseAngle = Phaser.Math.Angle.Between(this.x, this.y, player.x, player.y)
    const shardSpeed = 320
    for (let i = 0; i < this.shardCount; i++) {
      const t = this.shardCount === 1 ? 0.5 : i / (this.shardCount - 1)
      const angle = baseAngle - this.shardSpread / 2 + t * this.shardSpread
      const shard = this.scene.add.triangle(this.x, this.y, 0, -6, 12, 0, 0, 6, 0xa8e8ff, 1)
      shard.setDepth(18)
      this.scene.physics.add.existing(shard)
      shard.body.setAllowGravity(false)
      shard.body.setSize(12, 12)
      shard.body.setOffset(-6, -6)
      shard.body.setVelocity(Math.cos(angle) * shardSpeed, Math.sin(angle) * shardSpeed)
      
      const destroyShard = () => { if (shard && shard.active) shard.destroy() }
      this.scene.time.delayedCall(3000, destroyShard)
      
      if (this.scene.platforms) this.scene.physics.add.collider(shard, this.scene.platforms, destroyShard)
      if (this.scene.movingPlatforms) this.scene.physics.add.collider(shard, this.scene.movingPlatforms, destroyShard)
      
      this.scene.time.addEvent({
        delay: 40,
        repeat: 60,
        callback: () => {
          if (!shard.active || !player.active) return
          const distance = Phaser.Math.Distance.Between(shard.x, shard.y, player.x, player.y)
          if (distance < 20) {
            player.takeDamage(Math.floor(this.damage * 0.9))
            if (player.freeze) player.freeze(500)
            destroyShard()
          }
        }
      })
    }
  }
  
  performAbsoluteZero(player) {
    if (!this.scene || !player || !player.active) return
    
    const coverList = []
    const coverCount = 3
    const coverWidth = 80
    const coverHeight = 90
    
    for (let i = 0; i < coverCount; i++) {
      const offset = (i - 1) * 120 + Phaser.Math.Between(-30, 30)
      const cover = this.scene.add.rectangle(
        player.x + offset,
        this.scene.groundY - 40,
        coverWidth,
        coverHeight,
        0xb8e9ff,
        0.85
      )
      cover.setDepth(25)
      this.scene.physics.add.existing(cover, true)
      coverList.push(cover)
      this.scene.tweens.add({
        targets: cover,
        alpha: { from: 0.3, to: 0.9 },
        duration: 500,
        yoyo: true
      })
      this.scene.time.delayedCall(this.absoluteZeroCharge + 3000, () => cover.destroy())
    }
    
    this.scene.showFloatingText(this.x, this.y - 80, '绝对零度蓄力...', '#cceeff')
    
    this.scene.time.delayedCall(this.absoluteZeroCharge, () => {
      if (!player.active) return
      let protectedByCover = false
      coverList.forEach(cover => {
        if (cover && cover.active) {
          const withinX = Math.abs(player.x - cover.x) <= (cover.width / 2 + 12)
          if (withinX) protectedByCover = true
        }
      })
      
      if (!protectedByCover) {
        player.takeDamage(Math.floor(this.damage * 1.1))
        if (player.freeze) player.freeze(this.absoluteZeroFreezeDuration)
      } else {
        this.scene.showFloatingText(player.x, player.y - 40, '掩体抵挡寒流', '#66e0ff')
      }
    })
  }
  
  performIceShieldSlam(player) {
    if (!this.scene || !player || !player.active) return
    
    const dropTargets = [player.x, player.x + 140 * (Math.random() > 0.5 ? 1 : -1)]
    dropTargets.forEach(targetX => {
      const shield = this.scene.add.rectangle(targetX, this.y - 280, 80, 40, 0x5cc5ff, 0.9)
      shield.setDepth(22)
      this.scene.tweens.add({
        targets: shield,
        y: this.scene.groundY - 10,
        duration: 550,
        ease: 'Quad.easeIn',
        onComplete: () => {
          const wave = this.scene.add.rectangle(targetX, this.scene.groundY - 6, 0, 24, 0xa8e8ff, 0.35)
          wave.setOrigin(0.5, 1)
          wave.setDepth(22)
          let hit = false
          this.scene.tweens.add({
            targets: wave,
            width: 360,
            duration: 300,
            onUpdate: () => {
              if (hit || !player.active) return
              const withinX = Math.abs(player.x - wave.x) <= wave.width / 2
              const withinY = player.y >= this.scene.groundY - 90
              if (withinX && withinY) {
                hit = true
                player.takeDamage(Math.floor(this.damage * 1.05))
                if (player.body) player.body.setVelocityY(-240)
              }
            },
            onComplete: () => wave.destroy()
          })
          shield.destroy()
        }
      })
    })
  }
  
  // BOSS_6 (机械暴君) 特殊能力
  performLaserAttack(player) {
    if (!this.scene || !this.canLaser) return
    
    const sceneWidth = this.scene.scale?.width || this.scene.game.config.width || 800
    const sceneHeight = this.scene.scale?.height || this.scene.game.config.height || 600
    const beamWidth = sceneWidth * 0.5
    const beamHeight = 90
    const fromTop = Math.random() > 0.5
    const startY = fromTop ? -beamHeight : sceneHeight + beamHeight
    const endY = fromTop ? sceneHeight + beamHeight : -beamHeight
    
    const beam = this.scene.add.rectangle(this.scene.cameras.main.centerX, startY, beamWidth, beamHeight, 0xff2222, 0.45)
    beam.setDepth(30)
    beam._hit = false
    this.scene.tweens.add({
      targets: beam,
      y: endY,
      duration: 1200,
      ease: 'Quad.easeInOut',
      onUpdate: () => {
        if (!player || !player.active || beam._hit) return
        const bounds = beam.getBounds()
        if (Phaser.Geom.Rectangle.Contains(bounds, player.x, player.y)) {
          beam._hit = true
          player.takeDamage(Math.floor(this.laserDamage))
        }
      },
      onComplete: () => beam.destroy()
    })
  }
  
  // 创建激光光束粒子效果
  createLaserBeamParticles(startX, startY, endX, endY) {
    const particleCount = 20
    const colors = [0xffff00, 0xffffff, 0xffa500]
    
    for (let i = 0; i < particleCount; i++) {
      const t = Math.random() // 0-1之间的参数
      const particleX = startX + t * (endX - startX) + Phaser.Math.Between(-5, 5)
      const particleY = startY + t * (endY - startY) + Phaser.Math.Between(-5, 5)
      
      const color = colors[Phaser.Math.Between(0, colors.length - 1)]
      const size = Phaser.Math.FloatBetween(2, 5)
      
      const particle = this.scene.add.circle(particleX, particleY, size, color)
      particle.setAlpha(Phaser.Math.FloatBetween(0.3, 0.8))
      this.scene.add.existing(particle)
      
      this.scene.tweens.add({
        targets: particle,
        alpha: 0,
        scale: 0,
        duration: Phaser.Math.Between(100, 300),
        ease: 'Power2',
        onComplete: () => particle.destroy()
      })
    }
  }

  /**
   * 兼容 Phaser 粒子接口（旧版 createEmitter / 新版 addEmitter）
   */
  safeCreateEmitter(particles, config) {
    if (!particles || !config) return null
    const candidates = [
      particles.addEmitter,
      particles.emitters && particles.emitters.add,
      particles.createEmitter
    ]
    for (const fn of candidates) {
      if (!fn) continue
      try {
        return fn.call(particles, config)
      } catch (err) {
        // 如果此接口不可用，尝试下一个，防止抛错导致卡死
        continue
      }
    }
    // 所有接口都不可用时，返回null，不再创建粒子（避免卡死）
    return null
  }
  
  createLaserHitEffect(x, y) {
    // 安全检查：确保场景和场景对象存在
    if (!this.scene || !this.scene.add || !this.scene.active) {
      console.warn('[Enemy] createLaserHitEffect: 场景不存在或已销毁')
      return
    }
    
    // 激光击中特效 - 主爆炸
    let hitParticles = null
    try {
      hitParticles = this.scene.add.particles('pixel')
      if (hitParticles) {
        this.safeCreateEmitter(hitParticles, {
          x: x,
          y: y,
          speed: { min: -400, max: 400 },
          angle: { min: 0, max: 360 },
          scale: { start: 3, end: 0 },
          alpha: { start: 1, end: 0 },
          lifespan: 600,
          quantity: 25,
          tint: [0xffff00, 0xffa500, 0xffffff]
        })
      }
    } catch (e) {
      console.warn('[Enemy] 创建激光命中粒子失败:', e)
    }
    
    // 闪光冲击波
    try {
      const shockwave = this.scene.add.graphics()
      if (shockwave) {
        shockwave.fillStyle(0xffff00, 0.8)
        shockwave.fillCircle(x, y, 0)
        this.scene.add.existing(shockwave)
        
        this.scene.tweens.add({
          targets: shockwave,
          scale: 3,
          alpha: 0,
          duration: 500,
          ease: 'Power2',
          onComplete: () => {
            if (shockwave && shockwave.destroy) shockwave.destroy()
          }
        })
      }
    } catch (e) {
      console.warn('[Enemy] 创建激光冲击波失败:', e)
    }
    
    // 二次爆炸效果
    if (this.scene.time && this.scene.time.delayedCall) {
      this.scene.time.delayedCall(150, () => {
        if (!this.scene || !this.scene.add || !this.scene.active) return
        try {
          const secondaryParticles = this.scene.add.particles('pixel')
          if (secondaryParticles) {
            this.safeCreateEmitter(secondaryParticles, {
              x: x,
              y: y,
              speed: { min: -200, max: 200 },
              angle: { min: 0, max: 360 },
              scale: { start: 2, end: 0 },
              alpha: { start: 1, end: 0 },
              lifespan: 400,
              quantity: 15,
              tint: [0xffa500, 0xff4500]
            })
            
            if (this.scene.time && this.scene.time.delayedCall) {
              this.scene.time.delayedCall(400, () => {
                if (secondaryParticles && secondaryParticles.destroy) {
                  secondaryParticles.destroy()
                }
              })
            }
          }
        } catch (e) {
          console.warn('[Enemy] 创建二次爆炸粒子失败:', e)
        }
      })
    }
    
    // 震动效果
    if (this.scene.cameras.main) {
      this.scene.cameras.main.shake(100, 0.02)
    }
    
    this.scene.time.delayedCall(600, () => {
      hitParticles.destroy()
    })
  }
  
  performMissileAttack() {
    if (!this.canMissile || !this.scene) return
    
    const missileCount = this.missileCount || 5
    const missileDamage = this.damage * 1.4
    const player = this.scene.player
    const baseX = player?.x || this.x
    const groundY = this.scene.groundY || (this.y + 200)
    
    for (let i = 0; i < missileCount; i++) {
      const targetX = baseX + Phaser.Math.Between(-180, 180)
      const startY = this.y - 240
      const missile = this.scene.add.graphics()
      missile.fillStyle(0x444444, 1)
      missile.fillRect(-6, -3, 12, 6)
      missile.fillStyle(0xff0000, 1)
      missile.fillRect(6, -2, 4, 4)
      missile.fillStyle(0xffff00, 1)
      missile.fillRect(10, 0, 3, 1)
      missile.setPosition(this.x, startY)
      missile.setDepth(16)
      
      const dropDuration = 900 + Phaser.Math.Between(-150, 150)
      const tween = this.scene.tweens.add({
        targets: missile,
        x: targetX,
        y: groundY - 18,
        duration: dropDuration,
        ease: 'Quad.easeIn',
        onUpdate: () => {
          if (!player || !player.active || !missile.active) return
          const distance = Phaser.Math.Distance.Between(missile.x, missile.y, player.x, player.y)
          if (distance < 26) {
            this.createMissileExplosion(missile.x, missile.y, true)
            player.takeDamage(Math.floor(missileDamage))
            tween.stop()
            missile.destroy()
          }
        },
        onComplete: () => {
          if (missile && missile.active) {
            this.createMissileExplosion(missile.x, missile.y, true)
            missile.destroy()
          }
        }
      })
    }
  }
  
  createMissileExplosion(x, y, spawnFireZone = false) {
    // 安全检查：确保场景和场景对象存在
    if (!this.scene || !this.scene.add || !this.scene.active) {
      console.warn('[Enemy] createMissileExplosion: 场景不存在或已销毁')
      return
    }
    
    // 导弹爆炸特效 - 主爆炸
    let explosionParticles = null
    try {
      explosionParticles = this.scene.add.particles('pixel')
      if (explosionParticles) {
        this.safeCreateEmitter(explosionParticles, {
          x: x,
          y: y,
          speed: { min: -300, max: 300 },
          angle: { min: 0, max: 360 },
          scale: { start: 2, end: 0 },
          alpha: { start: 1, end: 0 },
          lifespan: 500,
          quantity: 20,
          tint: [0xff4500, 0xffa500, 0xffff00]
        })
      }
    } catch (e) {
      console.warn('[Enemy] 创建爆炸粒子失败:', e)
    }
    
    // 爆炸火球
    try {
      const fireball = this.scene.add.graphics()
      if (fireball) {
        fireball.fillStyle(0xff4500, 1)
        fireball.fillCircle(x, y, 0)
        this.scene.add.existing(fireball)
        
        this.scene.tweens.add({
          targets: fireball,
          scale: 2,
          alpha: 0,
          duration: 300,
          ease: 'Power2',
          onComplete: () => {
            if (fireball && fireball.destroy) fireball.destroy()
          }
        })
      }
    } catch (e) {
      console.warn('[Enemy] 创建爆炸火球失败:', e)
    }
    
    // 烟雾效果
    if (this.scene.time && this.scene.time.delayedCall) {
      this.scene.time.delayedCall(100, () => {
        if (!this.scene || !this.scene.add || !this.scene.active) return
        try {
          const smokeParticles = this.scene.add.particles('pixel')
          if (smokeParticles) {
            this.safeCreateEmitter(smokeParticles, {
              x: x,
              y: y,
              speed: { min: -100, max: 100 },
              angle: { min: 0, max: 360 },
              scale: { start: 1, end: 3 },
              alpha: { start: 0.5, end: 0 },
              lifespan: 800,
              quantity: 10,
              tint: 0x888888
            })
            
            if (this.scene.time && this.scene.time.delayedCall) {
              this.scene.time.delayedCall(800, () => {
                if (smokeParticles && smokeParticles.destroy) {
                  smokeParticles.destroy()
                }
              })
            }
          }
        } catch (e) {
          console.warn('[Enemy] 创建烟雾粒子失败:', e)
        }
      })
    }
    
    // 震动效果
    if (this.scene.cameras && this.scene.cameras.main) {
      try {
        this.scene.cameras.main.shake(100, 0.01)
      } catch (e) {
        // 静默处理震动失败
      }
    }
    
    if (spawnFireZone) {
      this.createFireZone(x, y)
    }
    
    // 延迟清理爆炸粒子
    if (this.scene.time && this.scene.time.delayedCall) {
      this.scene.time.delayedCall(500, () => {
        if (!this.scene || !this.scene.active) return
        if (explosionParticles && explosionParticles.destroy) {
          explosionParticles.destroy()
        }
      })
    }
  }
  
  createFireZone(x, y) {
    // 安全检查：确保场景和场景对象存在
    if (!this.scene || !this.scene.add || !this.scene.active || !this.scene.time) {
      console.warn('[Enemy] createFireZone: 场景不存在或已销毁')
      return
    }
    
    const width = 180
    let zone = null
    try {
      zone = this.scene.add.rectangle(x, this.scene.groundY - 8, width, 26, 0xff3300, 0.35)
      if (!zone) return
      zone.setDepth(8)
    } catch (e) {
      console.warn('[Enemy] 创建火焰区域失败:', e)
      return
    }
    
    const duration = this.fireZoneDuration || 3500
    let ticks = Math.floor(duration / 400)
    const tickDamage = Math.floor(this.damage * 0.35)
    
    let damageTimer = null
    try {
      damageTimer = this.scene.time.addEvent({
        delay: 400,
        repeat: ticks,
        callback: () => {
          // 多重安全检查：场景、玩家、区域都必须存在
          if (!this.scene || !this.scene.active) {
            if (damageTimer) damageTimer.remove()
            return
          }
          if (!this.scene.player || !this.scene.player.active) return
          if (!zone || !zone.active) {
            if (damageTimer) damageTimer.remove()
            return
          }
          const player = this.scene.player
          const withinX = Math.abs(player.x - zone.x) <= width / 2
          const withinY = Math.abs(player.y - zone.y) <= 32
          if (withinX && withinY) {
            try {
              player.takeDamage(tickDamage)
            } catch (e) {
              console.warn('[Enemy] 火焰区域伤害失败:', e)
            }
          }
        }
      })
    } catch (e) {
      console.warn('[Enemy] 创建火焰区域定时器失败:', e)
      if (zone && zone.destroy) zone.destroy()
      return
    }
    
    try {
      this.scene.tweens.add({
        targets: zone,
        alpha: { from: 0.4, to: 0.1 },
        duration,
        onComplete: () => {
          if (zone && zone.destroy) zone.destroy()
          if (damageTimer && damageTimer.remove) damageTimer.remove()
        }
      })
    } catch (e) {
      console.warn('[Enemy] 创建火焰区域动画失败:', e)
      if (zone && zone.destroy) zone.destroy()
      if (damageTimer && damageTimer.remove) damageTimer.remove()
    }
  }
  
  performMatrixOverload() {
    // 安全检查：确保场景和场景对象存在
    if (!this.scene || !this.scene.add || !this.scene.active || !this.scene.time) {
      console.warn('[Enemy] performMatrixOverload: 场景不存在或已销毁')
      return
    }
    if (!this.scene.player || !this.scene.cameras || !this.scene.cameras.main) return
    
    const duration = this.matrixOverloadDuration || 4500
    let warning = null
    try {
      warning = this.scene.add.rectangle(this.scene.cameras.main.centerX, this.scene.groundY - 16, this.scene.scale.width, 40, 0xff2222, 0.18)
      if (!warning) return
      warning.setDepth(5)
    } catch (e) {
      console.warn('[Enemy] 创建矩阵过载警告失败:', e)
      return
    }
    
    const tickDamage = Math.floor(this.damage * 0.8)
    let tickEvent = null
    try {
      tickEvent = this.scene.time.addEvent({
        delay: 500,
        repeat: Math.floor(duration / 500),
        callback: () => {
          // 多重安全检查：场景、玩家都必须存在
          if (!this.scene || !this.scene.active) {
            if (tickEvent) tickEvent.remove()
            return
          }
          if (!this.scene.player || !this.scene.player.active) return
          try {
            const safe = this.isPlayerOnMovingPlatform(this.scene.player)
            if (!safe) {
              this.scene.player.takeDamage(tickDamage)
            }
          } catch (e) {
            console.warn('[Enemy] 矩阵过载伤害失败:', e)
          }
        }
      })
    } catch (e) {
      console.warn('[Enemy] 创建矩阵过载定时器失败:', e)
      if (warning && warning.destroy) warning.destroy()
      return
    }
    
    try {
      this.scene.tweens.add({
        targets: warning,
        alpha: { from: 0.2, to: 0.05 },
        y: '-=6',
        duration,
        onComplete: () => {
          if (warning && warning.destroy) warning.destroy()
          if (tickEvent && tickEvent.remove) tickEvent.remove()
        }
      })
    } catch (e) {
      console.warn('[Enemy] 创建矩阵过载动画失败:', e)
      if (warning && warning.destroy) warning.destroy()
      if (tickEvent && tickEvent.remove) tickEvent.remove()
    }
  }
  
  isPlayerOnMovingPlatform(player) {
    if (!this.scene.movingPlatforms || !this.scene.movingPlatforms.getChildren) return false
    const platforms = this.scene.movingPlatforms.getChildren().filter(p => p && p.visible && p.alpha >= 0.1)
    return platforms.some(p => {
      const halfW = (p.displayWidth || 0) / 2
      const halfH = (p.displayHeight || 0) / 2
      return Math.abs(player.x - p.x) <= halfW + 8 && Math.abs(player.y - p.y) <= halfH + 20
    })
  }
  
  checkPhaseChange() {
    // 检查是否需要换阶段
    const currentHealthRatio = this.health / this.maxHealth
    
    // 从高阶段到低阶段检查
    for (let i = this.phaseChangeHealth.length - 1; i >= 0; i--) {
      const phaseThreshold = this.phaseChangeHealth[i]
      const newPhase = i + 2 // 阶段从1开始，阈值索引+2
      
      if (currentHealthRatio <= phaseThreshold && this.bossPhase < newPhase) {
        this.changePhase(newPhase)
        break
      }
    }
  }
  
  changePhase(newPhase) {
    // 阶段转换逻辑
    this.bossPhase = newPhase
    
    // 提升能力
    this.speed += 50
    this.damage += 10 * this.scene.difficulty
    this.laserDamage += 15 * this.scene.difficulty
    
    // 减少技能冷却
    this.laserCooldown *= 0.8
    this.missileCooldown *= 0.8
    
    // 显示阶段转换文本
    this.scene.displayText(`阶段 ${newPhase}！`, this.x, this.y - 80, '#ff0000', 40)
    
    // 创建阶段转换特效
    this.createPhaseChangeEffect()
  }
  
  createPhaseChangeEffect() {
    // 安全检查：确保场景和场景对象存在
    if (!this.scene || !this.scene.add || !this.scene.active) {
      console.warn('[Enemy] createPhaseChangeEffect: 场景不存在或已销毁')
      return
    }
    
    // 阶段转换特效 - 中心能量爆发
    let energyParticles = null
    try {
      energyParticles = this.scene.add.particles('pixel')
      if (energyParticles) {
        this.safeCreateEmitter(energyParticles, {
          x: this.x,
          y: this.y,
          speed: { min: -400, max: 400 },
          angle: { min: 0, max: 360 },
          scale: { start: 3, end: 0 },
          alpha: { start: 1, end: 0 },
          lifespan: 1000,
          quantity: 30,
          tint: [0x00ffff, 0x0088ff, 0x88ffff, 0xffffff]
        })
      }
    } catch (e) {
      console.warn('[Enemy] 创建阶段转换粒子失败:', e)
    }
    
    // 能量光环效果
    if (this.scene.time && this.scene.time.delayedCall) {
      this.scene.time.delayedCall(100, () => {
        if (!this.scene || !this.scene.add || !this.scene.active) return
        try {
          const aura = this.scene.add.graphics()
          if (aura) {
            aura.fillStyle(0x00ffff, 0.3)
            aura.fillCircle(this.x, this.y, 0)
            this.scene.add.existing(aura)
            
            this.scene.tweens.add({
              targets: aura,
              scale: 3,
              alpha: 0,
              duration: 800,
              ease: 'Power2',
              onComplete: () => {
                if (aura && aura.destroy) aura.destroy()
              }
            })
          }
        } catch (e) {
          console.warn('[Enemy] 创建能量光环失败:', e)
        }
      })
    }
    
    // 多重冲击波
    if (this.scene.time && this.scene.time.delayedCall) {
      for (let i = 0; i < 3; i++) {
        this.scene.time.delayedCall(i * 200, () => {
          if (!this.scene || !this.scene.add || !this.scene.active) return
          try {
            const wave = this.scene.add.graphics()
            if (wave) {
              wave.lineStyle(4, 0x00ffff, 0.7)
              wave.strokeCircle(this.x, this.y, 0)
              this.scene.add.existing(wave)
              
              this.scene.tweens.add({
                targets: wave,
                scale: 2 + i * 0.5,
                alpha: 0,
                duration: 600,
                ease: 'Power2',
                onComplete: () => {
                  if (wave && wave.destroy) wave.destroy()
                }
              })
            }
          } catch (e) {
            console.warn('[Enemy] 创建冲击波失败:', e)
          }
        })
      }
    }
    
    // Boss强化发光效果
    const bossGlow = this.scene.add.graphics()
    bossGlow.fillStyle(0x00ffff, 0.2)
    bossGlow.fillCircle(this.x, this.y, this.width * 1.5)
    this.scene.add.existing(bossGlow)
    
    this.scene.tweens.add({
      targets: bossGlow,
      alpha: { from: 0.2, to: 0 },
      scale: { from: 1, to: 1.5 },
      duration: 1500,
      ease: 'Power2',
      onComplete: () => bossGlow.destroy()
    })
    
    // 震动效果
    if (this.scene.cameras.main) {
      this.scene.cameras.main.shake(200, 0.03)
    }
    
    this.scene.time.delayedCall(1000, () => {
      energyParticles.destroy()
    })
  }
}

