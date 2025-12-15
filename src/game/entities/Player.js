import { PLAYER_CONFIG } from '../../config/gameConfig'

export class Player extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, playerData) {
    super(scene, x, y, 'player_idle')
    
    scene.add.existing(this)
    scene.physics.add.existing(this)
    
    // 设置物理属性
    this.setCollideWorldBounds(false) // 在GameScene中处理边界
    this.body.setSize(28, 46)
    this.body.setOffset(2, 2)
    // 确保重力是启用的（修复不掉落问题）
    this.body.setAllowGravity(true)
    
    // 玩家属性
    this.maxHealth = playerData.health || PLAYER_CONFIG.maxHealth
    this.health = this.maxHealth
    this.attack = playerData.attack || PLAYER_CONFIG.defaultAttack
    this.defense = playerData.defense || PLAYER_CONFIG.defaultDefense
    this.speed = playerData.speed || PLAYER_CONFIG.speed
    this.jumpPower = PLAYER_CONFIG.jumpPower
    // 扩展属性
    this.critRate = playerData.critRate || 5
    this.critDamage = playerData.critDamage || 150
    this.healthRegen = playerData.healthRegen || 0
    this.attackSpeed = playerData.attackSpeed || 100
    this.lifeSteal = playerData.lifeSteal || 0
    this.damageReduction = playerData.damageReduction || 0
    this.currentWeapon = playerData.currentWeapon || 'sword'
    this.damageCooldown = 0 // 伤害冷却时间
    this.isAttacking = false // 攻击状态
    this.attackMultiplier = 1 // 攻击力倍数（用于临时增益）
    this.defenseMultiplier = 1 // 防御力倍数（用于临时增益）
    this.speedMultiplier = 1 // 速度倍数（用于临时增益）
    this.isFrozen = false
    this.freezeTimer = 0
    
    // 创建精细的像素风格玩家图形
    this.createPlayerGraphics()
    
    // 创建武器显示
    this.createWeaponDisplay()
    this.createFloatingHealthBar()
    this.once('destroy', () => this.destroyHealthBar())
  }

  // 属性系统已删除，直接使用playerData中的属性值

  createPlayerGraphics() {
    if (!this.scene.textures.exists('player_idle')) {
      this.generatePlayerVariants()
    }
    this.setTexture('player_idle')
    this.createAnimations()
  }

  generatePlayerVariants() {
    const pixelSize = 2
    const variants = [
      { key: 'idle', offsets: {} },
      { key: 'idlePulse', offsets: { head: -1, torso: -1 } },
      { key: 'walkA', offsets: { leftLeg: -1, rightLeg: 1, leftArm: 1, rightArm: -1 } },
      { key: 'walkB', offsets: { leftLeg: 1, rightLeg: -1, leftArm: -1, rightArm: 1 } },
      { key: 'jump', offsets: { torso: -2, head: -1, leftLeg: -3, rightLeg: -3 } },
      { key: 'attack', offsets: { torso: -1, leftArm: -2, rightArm: -2 } }
    ]

    variants.forEach(variant => {
      const graphics = this.scene.add.graphics()
      this.drawPlayerSprite(graphics, pixelSize, variant.offsets)
      graphics.generateTexture(`player_${variant.key}`, 32, 48)
      graphics.destroy()
    })
  }

  drawPlayerSprite(graphics, pixelSize, offsets = {}) {
    const skinColor = 0xffdbac
    const hairColor = 0x8b4513
    const armorColor = 0x4a90e2
    const armorDark = 0x2e5c8a
    const armorLight = 0x6ba3e8
    const bootColor = 0x2c2c2c
    const eyeColor = 0x000000
    const hairDark = 0x654321
    const hairLight = 0x8b4513

    const headOffset = offsets.head || 0
    const torsoOffset = offsets.torso || 0
    const leftArmOffset = (offsets.leftArm || 0) + torsoOffset
    const rightArmOffset = (offsets.rightArm || 0) + torsoOffset
    const leftLegOffset = offsets.leftLeg || 0
    const rightLegOffset = offsets.rightLeg || 0

    // 头发与头部
    this.drawPixelRect(graphics, 3, 0 + headOffset, 10, 4, hairColor, pixelSize)
    this.drawPixelRect(graphics, 4, 0 + headOffset, 8, 2, hairLight, pixelSize)
    this.drawPixelRect(graphics, 2, 2 + headOffset, 3, 6, hairColor, pixelSize)
    this.drawPixelRect(graphics, 11, 2 + headOffset, 3, 6, hairColor, pixelSize)
    this.drawPixelRect(graphics, 3, 4 + headOffset, 10, 5, hairColor, pixelSize)
    this.drawPixelRect(graphics, 4, 5 + headOffset, 2, 2, hairLight, pixelSize)
    this.drawPixelRect(graphics, 10, 5 + headOffset, 2, 2, hairLight, pixelSize)
    this.drawPixelRect(graphics, 4, 9 + headOffset, 8, 2, hairColor, pixelSize)

    this.drawPixelRect(graphics, 5, 8 + headOffset, 6, 5, skinColor, pixelSize)
    this.drawPixelRect(graphics, 4, 9 + headOffset, 8, 3, skinColor, pixelSize)

    this.drawPixelRect(graphics, 6, 10 + headOffset, 1, 1, eyeColor, pixelSize)
    this.drawPixelRect(graphics, 9, 10 + headOffset, 1, 1, eyeColor, pixelSize)
    this.drawPixelRect(graphics, 5, 9 + headOffset, 3, 1, hairDark, pixelSize)
    this.drawPixelRect(graphics, 8, 9 + headOffset, 3, 1, hairDark, pixelSize)

    // 脖子/肩膀
    this.drawPixelRect(graphics, 5, 16 + torsoOffset, 6, 2, skinColor, pixelSize)

    // 盔甲主体
    this.drawPixelRect(graphics, 4, 18 + torsoOffset, 8, 16, armorColor, pixelSize)
    this.drawPixelRect(graphics, 2, 20 + torsoOffset, 12, 12, armorColor, pixelSize)
    this.drawPixelRect(graphics, 4, 20 + torsoOffset, 2, 3, armorLight, pixelSize)
    this.drawPixelRect(graphics, 10, 20 + torsoOffset, 2, 3, armorLight, pixelSize)
    this.drawPixelRect(graphics, 5, 26 + torsoOffset, 6, 4, armorDark, pixelSize)
    this.drawPixelRect(graphics, 6, 22 + torsoOffset, 4, 2, armorDark, pixelSize)

    // 手臂
    this.drawPixelRect(graphics, 0, 20 + leftArmOffset, 3, 10, armorColor, pixelSize)
    this.drawPixelRect(graphics, 13, 20 + rightArmOffset, 3, 10, armorColor, pixelSize)
    this.drawPixelRect(graphics, 0, 22 + leftArmOffset, 1, 5, armorLight, pixelSize)
    this.drawPixelRect(graphics, 15, 22 + rightArmOffset, 1, 5, armorLight, pixelSize)

    // 手部
    this.drawPixelRect(graphics, 0, 30 + leftArmOffset, 3, 2, skinColor, pixelSize)
    this.drawPixelRect(graphics, 13, 30 + rightArmOffset, 3, 2, skinColor, pixelSize)

    // 腰部
    this.drawPixelRect(graphics, 5, 34 + torsoOffset, 6, 2, armorDark, pixelSize)

    // 腿部与靴子
    this.drawPixelRect(graphics, 5, 36 + leftLegOffset, 3, 10, armorColor, pixelSize)
    this.drawPixelRect(graphics, 6, 36 + leftLegOffset, 1, 2, armorLight, pixelSize)
    this.drawPixelRect(graphics, 8, 36 + rightLegOffset, 3, 10, armorColor, pixelSize)
    this.drawPixelRect(graphics, 9, 36 + rightLegOffset, 1, 2, armorLight, pixelSize)

    this.drawPixelRect(graphics, 4, 46 + leftLegOffset, 4, 2, bootColor, pixelSize)
    this.drawPixelRect(graphics, 8, 46 + rightLegOffset, 4, 2, bootColor, pixelSize)

    // 外轮廓（提升对比度）
    graphics.lineStyle(2, 0x0c0c0c, 0.9)
    graphics.strokeRoundedRect(2, 2, 28, 44, 4)
  }
  
  createWeaponDisplay() {
    // 如果武器纹理不存在，先创建它
    if (!this.scene.textures.exists('weapon_' + this.currentWeapon)) {
      this.createWeaponTexture(this.currentWeapon)
    }
    
    // 创建武器精灵（根据当前武器类型）
    this.weaponSprite = this.scene.add.sprite(0, 0, 'weapon_' + this.currentWeapon)
    this.weaponSprite.setDepth(10) // 确保武器显示在玩家上方
    
    this.updateWeaponPosition()
  }
  
  createWeaponTexture(weaponType) {
    const graphics = this.scene.add.graphics()
    const size = 24
    const centerX = size / 2
    const centerY = size / 2
    
    switch(weaponType) {
      case 'sword':
        // 剑 - 长条形，从中心向上
        graphics.fillStyle(0xc0c0c0, 1) // 银色剑身
        graphics.fillRect(centerX - 1, centerY - 10, 2, 12) // 剑身
        graphics.fillStyle(0x8b4513, 1) // 棕色剑柄
        graphics.fillRect(centerX - 2, centerY + 2, 4, 6) // 剑柄
        graphics.fillStyle(0xffd700, 1) // 金色护手
        graphics.fillRect(centerX - 3, centerY, 6, 2)
        graphics.fillStyle(0xffffff, 1) // 白色剑尖
        graphics.fillRect(centerX - 1, centerY - 12, 2, 2)
        break
      case 'axe':
        // 斧头
        graphics.fillStyle(0x696969, 1) // 灰色斧头
        graphics.fillRect(centerX - 4, centerY - 8, 8, 6) // 斧头
        graphics.fillStyle(0x8b4513, 1) // 棕色手柄
        graphics.fillRect(centerX - 1, centerY - 2, 2, 10)
        break
      case 'dagger':
        // 匕首 - 短小精悍
        graphics.fillStyle(0xc0c0c0, 1) // 银色刀刃
        graphics.fillRect(centerX - 1, centerY - 6, 2, 8)
        graphics.fillStyle(0x8b4513, 1) // 棕色刀柄
        graphics.fillRect(centerX - 2, centerY + 2, 4, 4)
        graphics.fillStyle(0xffd700, 1) // 金色装饰
        graphics.fillRect(centerX - 1, centerY + 2, 2, 2)
        break
      case 'hammer':
        // 战锤 - 大型重武器
        graphics.fillStyle(0x696969, 1) // 灰色锤头
        graphics.fillRect(centerX - 6, centerY - 8, 12, 8)
        graphics.fillStyle(0x8b4513, 1) // 棕色手柄
        graphics.fillRect(centerX - 1, centerY, 2, 10)
        graphics.fillStyle(0x444444, 1) // 深灰色锤头细节
        graphics.fillRect(centerX - 4, centerY - 6, 8, 4)
        break
      case 'staff':
        // 法杖 - 魔法武器
        graphics.fillStyle(0x8b4513, 1) // 棕色杖身
        graphics.fillRect(centerX - 1, centerY - 8, 2, 16)
        graphics.fillStyle(0x9370db, 1) // 紫色宝石
        graphics.fillCircle(centerX, centerY - 8, 3)
        graphics.fillStyle(0xffffff, 1) // 白色光效
        graphics.fillCircle(centerX, centerY - 8, 1)
        break
      case 'spear':
        // 长矛 - 长柄武器
        graphics.fillStyle(0x696969, 1) // 灰色矛头
        graphics.fillTriangle(centerX, centerY - 10, centerX - 2, centerY - 2, centerX + 2, centerY - 2)
        graphics.fillStyle(0x8b4513, 1) // 棕色长柄
        graphics.fillRect(centerX - 1, centerY - 2, 2, 12)
        graphics.fillStyle(0xffd700, 1) // 金色装饰
        graphics.fillRect(centerX - 1, centerY + 8, 2, 2)
        break
      case 'staff':
        // 法杖
        graphics.fillStyle(0x8b4513, 1) // 棕色杖身
        graphics.fillRect(centerX - 1, centerY - 8, 2, 16)
        graphics.fillStyle(0x9370db, 1) // 紫色宝石
        graphics.fillCircle(centerX, centerY - 8, 3)
        break
      case 'bomb':
        graphics.fillStyle(0x2b2b2b, 1)
        graphics.fillCircle(centerX, centerY, 8)
        graphics.fillStyle(0xffd700, 1)
        graphics.fillRect(centerX - 1, centerY - 10, 2, 6)
        graphics.fillStyle(0xff4500, 1)
        graphics.fillCircle(centerX, centerY - 12, 2)
        break
      case 'laser':
        graphics.fillStyle(0x444444, 1)
        graphics.fillRect(centerX - 1, centerY - 10, 2, 20)
        graphics.fillStyle(0xff00ff, 1)
        graphics.fillRect(centerX - 2, centerY - 4, 4, 8)
        graphics.fillStyle(0xffffff, 1)
        graphics.fillRect(centerX - 1, centerY - 6, 2, 12)
        break
      default:
        // 默认剑
        graphics.fillStyle(0xc0c0c0, 1)
        graphics.fillRect(centerX - 1, centerY - 10, 2, 12)
        graphics.fillStyle(0x8b4513, 1)
        graphics.fillRect(centerX - 2, centerY + 2, 4, 6)
    }
    
    graphics.generateTexture('weapon_' + weaponType, size, size)
    graphics.destroy()
  }
  
  updateWeaponPosition() {
    if (!this.weaponSprite) return
    
    // 如果正在攻击，不更新位置（由动画控制）
    if (this.isAttacking) {
      this.weaponSprite.setFlipX(this.flipX)
      return
    }
    
    // 根据玩家朝向和状态调整武器位置
    const direction = this.flipX ? -1 : 1
    const offsetX = direction * 12
    const offsetY = -8
    
    // 正常状态下的武器位置
    this.weaponSprite.x = this.x + offsetX
    this.weaponSprite.y = this.y + offsetY
    this.weaponSprite.setRotation(0)
    this.weaponSprite.setScale(1, 1)
    this.weaponSprite.setFlipX(this.flipX)
  }
  
  setWeapon(weaponType) {
    this.currentWeapon = weaponType
    if (this.weaponSprite) {
      if (!this.scene.textures.exists('weapon_' + weaponType)) {
        this.createWeaponTexture(weaponType)
      }
      this.weaponSprite.setTexture('weapon_' + weaponType)
    } else {
      this.createWeaponDisplay()
    }
    this.refreshHealthBar()
  }
  
  drawPixelRect(graphics, x, y, width, height, color, pixelSize) {
    graphics.fillStyle(color, 1)
    graphics.fillRect(x * pixelSize, y * pixelSize, width * pixelSize, height * pixelSize)
  }
  
  createAnimations() {
    if (!this.scene.anims.exists('playerIdle')) {
      this.scene.anims.create({
        key: 'playerIdle',
        frames: [
          { key: 'player_idle' },
          { key: 'player_idlePulse' }
        ],
        frameRate: 2,
        repeat: -1
      })
    }
    
    if (!this.scene.anims.exists('playerWalk')) {
      this.scene.anims.create({
        key: 'playerWalk',
        frames: [
          { key: 'player_walkA' },
          { key: 'player_walkB' }
        ],
        frameRate: 6,
        repeat: -1
      })
    }
    
    if (!this.scene.anims.exists('playerJump')) {
      this.scene.anims.create({
        key: 'playerJump',
        frames: [{ key: 'player_jump' }],
        frameRate: 1,
        repeat: 0
      })
    }
    
    if (!this.scene.anims.exists('playerAttack')) {
      this.scene.anims.create({
        key: 'playerAttack',
        frames: [
          { key: 'player_attack' },
          { key: 'player_walkB' }
        ],
        frameRate: 10,
        repeat: 0
      })
    }
    
    this.play('playerIdle')
  }

  moveLeft() {
    this.setVelocityX(-this.speed * this.speedMultiplier)
    this.setFlipX(true)
    if (this.body.touching.down && !this.isAttacking && (!this.anims.isPlaying || this.anims.currentAnim.key !== 'playerWalk')) {
      this.play('playerWalk', true)
    }
    this.updateWeaponPosition()
  }

  moveRight() {
    this.setVelocityX(this.speed * this.speedMultiplier)
    this.setFlipX(false)
    if (this.body.touching.down && !this.isAttacking && (!this.anims.isPlaying || this.anims.currentAnim.key !== 'playerWalk')) {
      this.play('playerWalk', true)
    }
    this.updateWeaponPosition()
  }

  stop() {
    this.setVelocityX(0)
    if (this.body.touching.down && !this.isAttacking && (!this.anims.isPlaying || this.anims.currentAnim.key !== 'playerIdle')) {
      this.play('playerIdle', true)
    }
    this.updateWeaponPosition()
  }
  
  performAttack() {
    if (this.isAttacking) return
    
    this.isAttacking = true
    this.play('playerAttack', true)
    const attackSpeedRatio = Phaser.Math.Clamp((this.attackSpeed || 100) / 100, 0.4, 3)
    const attackTimeScale = 1 / attackSpeedRatio
    let totalAnimDuration = 200 * attackTimeScale
    
    if (this.weaponSprite) {
      const direction = this.flipX ? -1 : 1
      const profile = this.getWeaponAnimationProfile()
      // 根据当前武器攻击范围做轻微拉伸，让“动作长度”和真实判定更接近
      let rangeScale = 1
      const weapon = this.scene?.weapon
      if (weapon && weapon.config) {
        const baseRange = weapon.config.originalRange || weapon.config.baseRange || weapon.config.range || 60
        const currentRange = weapon.config.range || baseRange
        if (baseRange > 0) {
          rangeScale = Phaser.Math.Clamp(currentRange / baseRange, 1, 1.8)
        }
      }
      const baseOffset = profile.baseOffset || { x: 12, y: -8 }
      const baseX = this.x + direction * baseOffset.x
      const baseY = this.y + baseOffset.y
      const startOffset = profile.startOffset || { x: -15, y: -3 }
      const swingOffset = profile.swingOffset || { x: 30, y: -5 }
      // 只在水平方向按攻击范围拉伸动作轨迹
      const scaledStartOffset = { x: startOffset.x * rangeScale, y: startOffset.y }
      const scaledSwingOffset = { x: swingOffset.x * rangeScale, y: swingOffset.y }
      const startX = baseX + direction * scaledStartOffset.x
      const startY = baseY + scaledStartOffset.y
      const swingX = baseX + direction * scaledSwingOffset.x
      const swingY = baseY + scaledSwingOffset.y
      const startRotation = (profile.startRotation ?? -0.8) * direction
      const endRotation = (profile.endRotation ?? 1.2) * direction
      const swingDuration = Math.max(60, (profile.swingDuration || 150) * attackTimeScale)
      const returnDuration = Math.max(40, (profile.returnDuration || 100) * attackTimeScale)
      const startScale = profile.startScale || 1.3
      const endScale = profile.endScale || 1
      const startScaleY = profile.startScaleY || 1
      const endScaleY = profile.endScaleY || 1
      totalAnimDuration = swingDuration + returnDuration
      
      this.weaponSprite.x = startX
      this.weaponSprite.y = startY
      this.weaponSprite.setRotation(startRotation)
      this.weaponSprite.setScale(startScale, startScaleY)
      this.weaponSprite.setFlipX(this.flipX)
      
      if (!this.scene || !this.scene.tweens) {
        // 场景已销毁或暂停时不要再创建补间动画，直接重置武器位置
        this.updateWeaponPosition()
        this.isAttacking = false
        return
      }
      
      this.scene.tweens.add({
        targets: this.weaponSprite,
        rotation: endRotation,
        x: swingX,
        y: swingY,
        scaleX: endScale,
        scaleY: endScaleY,
        duration: swingDuration,
        ease: 'Power2',
        onComplete: () => {
          if (!this.scene || !this.scene.tweens) {
            this.updateWeaponPosition()
            return
          }
          this.scene.tweens.add({
            targets: this.weaponSprite,
            rotation: 0,
            x: baseX,
            y: baseY,
            scaleX: 1,
            scaleY: 1,
            duration: returnDuration,
            ease: 'Power2'
          })
        }
      })
    }
    
    // 攻击动画完成后重置
    const resetDelay = Math.max(120, totalAnimDuration * 0.85)
    this.scene.time.delayedCall(resetDelay, () => {
      this.isAttacking = false
      if (this.body && this.body.touching && this.body.touching.down) {
        this.play('playerIdle', true)
      }
      this.updateWeaponPosition()
      this.refreshHealthBar()
    })
  }

  jump() {
    // 改进跳跃检测：检查touching.down或blocked.down，确保能正常跳跃
    const canJump = this.body.touching?.down || this.body.blocked?.down
    if (canJump) {
      this.setVelocityY(-this.jumpPower)
      this.play('playerJump', true)
      // 创建跳跃粒子效果
      this.createJumpParticles()
      // 播放跳跃音效
      this.playJumpSound()
      this.updateWeaponPosition()
    }
  }
  
  getWeaponAnimationProfile() {
    const profiles = {
      sword: {
        baseOffset: { x: 12, y: -8 },
        startOffset: { x: -16, y: -4 },
        swingOffset: { x: 32, y: -6 },
        startRotation: -0.7,
        endRotation: 1.0,
        swingDuration: 150,
        returnDuration: 110,
        startScale: 1.2,
        endScale: 1
      },
      dagger: {
        baseOffset: { x: 10, y: -9 },
        startOffset: { x: -8, y: -4 },
        swingOffset: { x: 20, y: -6 },
        startRotation: -0.3,
        endRotation: 0.25,
        swingDuration: 90,
        returnDuration: 70,
        startScale: 1,
        endScale: 0.9
      },
      hammer: {
        baseOffset: { x: 10, y: -12 },
        startOffset: { x: -18, y: -8 },
        swingOffset: { x: 14, y: 4 },
        startRotation: -1.4,
        endRotation: 0.4,
        swingDuration: 210,
        returnDuration: 150,
        startScale: 1.4,
        endScale: 1.1
      },
      spear: {
        baseOffset: { x: 14, y: -10 },
        startOffset: { x: -12, y: -6 },
        swingOffset: { x: 34, y: -4 },
        startRotation: -0.35,
        endRotation: 0.2,
        swingDuration: 140,
        returnDuration: 110,
        startScale: 1.1,
        endScale: 0.95
      },
      staff: {
        baseOffset: { x: 8, y: -14 },
        startOffset: { x: -6, y: -4 },
        swingOffset: { x: 10, y: -18 },
        startRotation: -0.15,
        endRotation: 0.15,
        swingDuration: 180,
        returnDuration: 140,
        startScale: 1.05,
        startScaleY: 1.1,
        endScale: 0.9,
        endScaleY: 1
      },
      laser: {
        baseOffset: { x: 10, y: -14 },
        startOffset: { x: -4, y: -6 },
        swingOffset: { x: 22, y: -8 },
        startRotation: 0,
        endRotation: 0,
        swingDuration: 200,
        returnDuration: 150,
        startScale: 1.1,
        endScale: 1
      },
      default: {
        baseOffset: { x: 12, y: -8 },
        startOffset: { x: -15, y: -3 },
        swingOffset: { x: 30, y: -5 },
        startRotation: -0.8,
        endRotation: 1.2,
        swingDuration: 150,
        returnDuration: 100,
        startScale: 1.3,
        endScale: 1
      }
    }
    return profiles[this.currentWeapon] || profiles.default
  }
  
  playJumpSound() {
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
      
      // 创建短促的跳跃声
      oscillator.type = 'sine'
      oscillator.frequency.setValueAtTime(400, audioContext.currentTime)
      oscillator.frequency.exponentialRampToValueAtTime(200, audioContext.currentTime + 0.1)
      
      gainNode.gain.setValueAtTime(0.15, audioContext.currentTime)
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1)
      
      oscillator.start(audioContext.currentTime)
      oscillator.stop(audioContext.currentTime + 0.1)
    } catch (e) {
      // 静默失败
    }
  }
  
  createJumpParticles() {
    for (let i = 0; i < 5; i++) {
      const particle = this.scene.add.circle(
        this.x + Phaser.Math.Between(-10, 10),
        this.y + 20,
        Phaser.Math.Between(2, 4),
        0x888888,
        0.6
      )
      this.scene.tweens.add({
        targets: particle,
        y: particle.y + Phaser.Math.Between(10, 20),
        alpha: 0,
        duration: 300,
        onComplete: () => particle.destroy()
      })
    }
  }

  takeDamage(damage, attacker = null) {
    // 检查无敌状态
    if (this.scene && this.scene.invincibilityTimer > 0) {
      return 0
    }
    
    // 检查伤害冷却时间
    if (this.damageCooldown > 0) {
      return 0
    }
    
    const effectiveDefense = this.defense * (this.defenseMultiplier || 1)
    let actualDamage = Math.max(1, damage - effectiveDefense)
    if (this.scene && this.scene.consumeShield) {
      actualDamage = this.scene.consumeShield(actualDamage)
      if (actualDamage <= 0) {
        return 0
      }
    }
    if (this.damageReduction) {
      actualDamage = Math.max(1, Math.floor(actualDamage * (1 - Math.min(90, this.damageReduction) / 100)))
    }
    
    // 伤害反弹（确保attacker不是玩家自己，防止敌人反弹伤害给自己）
    if (this.scene && this.scene.activeItemEffects && this.scene.activeItemEffects.reflectDamage && attacker && attacker !== this) {
      // 确保attacker是敌人类型（有takeDamage方法但不是玩家）
      if (attacker.takeDamage && !attacker.isPlayer) {
        const reflectAmount = Math.floor(actualDamage * this.scene.activeItemEffects.reflectDamage)
        if (reflectAmount > 0) {
          attacker.takeDamage(reflectAmount)
          this.scene.showFloatingText(attacker.x, attacker.y - 30, `反弹 ${reflectAmount}`, 0xffaa00)
        }
      }
    }
    
    this.health -= actualDamage
    this.health = Math.max(0, this.health)
    this.refreshHealthBar()
    
    // 设置伤害冷却时间（缩短到0.12秒，贴身几乎持续掉血）
    this.damageCooldown = 120
    
    // 受伤闪烁效果和粒子
    this.setTint(0xff0000)
    this.createDamageParticles()
    
    // 击退效果
    const knockbackDirection = this.flipX ? 1 : -1
    this.setVelocityX(knockbackDirection * 100)
    
    this.scene.time.delayedCall(200, () => {
      this.clearTint()
    })
    
    // 检查是否死亡
    if (this.health <= 0) {
      this.die()
    }
    
    return actualDamage
  }
  
  die() {
    // 玩家死亡逻辑
    this.disableBody(true, true)
    this.destroyHealthBar()
    this.scene.endGame(false) // 通知场景玩家死亡
  }
  
  update(delta) {
    // 使用实际delta时间，如果没有提供则使用默认值（假设60fps）
    const deltaTime = delta || 16
    // 更新伤害冷却时间
    if (this.damageCooldown > 0) {
      this.damageCooldown -= deltaTime
    }
    
    // 更新武器位置
    this.updateWeaponPosition()
    this.refreshHealthBar()
  }
  
  createDamageParticles() {
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2
      const particle = this.scene.add.circle(
        this.x,
        this.y,
        Phaser.Math.Between(2, 4),
        0xff0000,
        0.8
      )
      this.scene.tweens.add({
        targets: particle,
        x: particle.x + Math.cos(angle) * Phaser.Math.Between(20, 40),
        y: particle.y + Math.sin(angle) * Phaser.Math.Between(20, 40),
        alpha: 0,
        duration: 400,
        onComplete: () => particle.destroy()
      })
    }
  }

  heal(amount) {
    this.health = Math.min(this.maxHealth, this.health + amount)
    this.refreshHealthBar()
  }

  freeze(duration) {
    if (this.isFrozen) {
      // 如果已冻结，延长冻结时间
      this.freezeTimer = Math.max(this.freezeTimer, duration)
      return
    }
    this.isFrozen = true
    this.freezeTimer = duration
    // 停止当前运动
    if (this.body) {
      this.body.setVelocity(0, 0)
    }
    // 视觉反馈
    this.setTint(0x00ffff)
  }

  updateFreeze(delta) {
    if (!this.isFrozen) return
    this.freezeTimer -= delta
    if (this.freezeTimer <= 0) {
      this.isFrozen = false
      this.freezeTimer = 0
      this.clearTint()
    }
  }

  createFloatingHealthBar() {
    if (!this.scene) return
    this.healthBarWidth = 72
    this.healthBarHeight = 8
    this.healthBarGraphics = this.scene.add.graphics()
    this.healthBarGraphics.setDepth(40)
    this.healthBarGraphics.setScrollFactor(1)
    this.refreshHealthBar()
  }

  refreshHealthBar() {
    if (!this.healthBarGraphics) return
    const barWidth = this.healthBarWidth || 72
    const barHeight = this.healthBarHeight || 8
    const pct = Phaser.Math.Clamp(this.health / this.maxHealth, 0, 1)
    const offsetY = (this.body?.height || this.height || 48) / 2 + 26
    const barX = this.x
    const barY = this.y - offsetY
    
    this.healthBarGraphics.clear()
    this.healthBarGraphics.fillStyle(0x000000, 0.65)
    this.healthBarGraphics.fillRoundedRect(
      barX - barWidth / 2 - 1,
      barY - barHeight / 2 - 1,
      barWidth + 2,
      barHeight + 2,
      3
    )
    
    if (pct > 0) {
      const fillColor = pct > 0.55 ? 0x4cd964 : (pct > 0.25 ? 0xffc048 : 0xff3b30)
      const fillWidth = Math.max(2, barWidth * pct)
      this.healthBarGraphics.fillStyle(fillColor, 0.95)
      this.healthBarGraphics.fillRoundedRect(
        barX - barWidth / 2,
        barY - barHeight / 2,
        fillWidth,
        barHeight,
        2
      )
    }
    
    this.healthBarGraphics.lineStyle(1, 0xffffff, 0.7)
    this.healthBarGraphics.strokeRoundedRect(
      barX - barWidth / 2 - 1,
      barY - barHeight / 2 - 1,
      barWidth + 2,
      barHeight + 2,
      3
    )
  }

  destroyHealthBar() {
    if (this.healthBarGraphics) {
      this.healthBarGraphics.destroy()
      this.healthBarGraphics = null
    }
  }
}

