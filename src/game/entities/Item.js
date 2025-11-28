import { ITEMS } from '../../config/gameConfig'
import { Storage } from '../../utils/storage'

export class Item extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, itemType = 'coin') {
    super(scene, x, y, 'item')
    
    scene.add.existing(this)
    scene.physics.add.existing(this)
    
    this.itemType = itemType
    this.itemData = ITEMS[itemType] || ITEMS.coin
    
    // 设置物理属性
    this.setCollideWorldBounds(false)
    this.body.setSize(20, 20)
    this.body.setAllowGravity(true)
    
    // 创建像素风格图形
    this.createItemGraphics()
    
    // 拾取范围（玩家进入此范围自动拾取）
    this.pickupRadius = 30
    
    // 动画效果
    this.baseY = y // 保存初始Y坐标用于浮动动画
    this.floatTimer = 0
    this.rotationSpeed = 0.02
    this.glowIntensity = 0
    
    // 是否已被拾取
    this.isPickedUp = false
  }
  
  createItemGraphics() {
    const graphics = this.scene.add.graphics()
    const size = 20
    const color = this.itemData.color || 0xffd700
    const glowColor = this.itemData.glowColor || 0xffff00
    
    // 根据道具类型绘制不同形状
    switch (this.itemType) {
      case 'coin':
        // 金币：圆形
        graphics.fillStyle(color, 1)
        graphics.fillCircle(size / 2, size / 2, size / 2 - 2)
        graphics.fillStyle(glowColor, 0.6)
        graphics.fillCircle(size / 2, size / 2, size / 2 - 4)
        graphics.fillStyle(0xffffff, 0.8)
        graphics.fillCircle(size / 2 - 3, size / 2 - 3, 3)
        break
        
      case 'healthPotion':
        // 生命药水：瓶子形状
        graphics.fillStyle(color, 1)
        graphics.fillRect(4, 4, 12, 16)
        graphics.fillStyle(0xffffff, 0.9)
        graphics.fillRect(6, 6, 8, 4)
        graphics.fillStyle(glowColor, 0.7)
        graphics.fillRect(4, 18, 12, 2)
        break
        
      case 'weaponBox':
        // 武器箱：箱子形状
        graphics.fillStyle(color, 1)
        graphics.fillRect(2, 2, 16, 16)
        graphics.fillStyle(glowColor, 0.8)
        graphics.fillRect(4, 4, 12, 12)
        graphics.fillStyle(0xffffff, 0.9)
        graphics.fillRect(8, 2, 4, 2)
        graphics.fillRect(8, 18, 4, 2)
        break
        
      case 'attackBoost':
      case 'defenseBoost':
      case 'speedBoost':
        // 增益道具：星形
        const centerX = size / 2
        const centerY = size / 2
        const outerRadius = size / 2 - 2
        const innerRadius = outerRadius * 0.5
        const points = 5
        
        graphics.fillStyle(color, 1)
        for (let i = 0; i < points * 2; i++) {
          const angle = (Math.PI / points) * i - Math.PI / 2
          const radius = i % 2 === 0 ? outerRadius : innerRadius
          const x = centerX + Math.cos(angle) * radius
          const y = centerY + Math.sin(angle) * radius
          if (i === 0) {
            graphics.beginPath()
            graphics.moveTo(x, y)
          } else {
            graphics.lineTo(x, y)
          }
        }
        graphics.closePath()
        graphics.fillPath()
        break
        
      default:
        // 默认：圆形
        graphics.fillStyle(color, 1)
        graphics.fillCircle(size / 2, size / 2, size / 2 - 2)
    }
    
    graphics.generateTexture('item_' + this.itemType, size, size)
    graphics.destroy()
    
    this.setTexture('item_' + this.itemType)
    this.setOrigin(0.5, 0.5)
  }
  
  update(time, delta) {
    if (this.isPickedUp) return
    
    // 浮动动画
    this.floatTimer += delta * 0.003
    const floatY = Math.sin(this.floatTimer) * 5
    this.y = this.baseY + floatY
    
    // 旋转动画（仅对某些道具）
    if (this.itemType === 'coin' || this.itemType === 'weaponBox') {
      this.rotation += this.rotationSpeed
    }
    
    // 发光效果
    this.glowIntensity += delta * 0.005
    const alpha = 0.5 + Math.sin(this.glowIntensity) * 0.3
    this.setAlpha(alpha)
  }
  
  // 检查玩家是否在拾取范围内
  checkPickup(player) {
    if (this.isPickedUp) return false
    
    const distance = Phaser.Math.Distance.Between(
      this.x, this.y,
      player.x, player.y
    )
    
    return distance <= this.pickupRadius
  }
  
  // 拾取道具
  pickup(player) {
    if (this.isPickedUp) return
    
    this.isPickedUp = true
    
    // 应用道具效果
    this.applyEffect(player)
    
    // 播放拾取动画
    this.playPickupAnimation()
    
    // 延迟销毁
    this.scene.time.delayedCall(300, () => {
      this.destroy()
    })
  }
  
  applyEffect(player) {
    switch (this.itemType) {
      case 'coin':
        // 金币：增加金币数量
        if (player.scene.grantReward) {
          player.scene.grantReward(this.itemData.value || 10, 0)
        } else if (player.scene.playerData) {
          player.scene.playerData.gold = (player.scene.playerData.gold || 0) + (this.itemData.value || 10)
          player.scene.updateUI()
        }
        break
        
      case 'healthPotion':
        // 生命药水：恢复生命值
        const healAmount = this.itemData.value || 30
        player.health = Math.min(player.maxHealth, player.health + healAmount)
        player.scene.showFloatingText(player.x, player.y - 30, `+${healAmount} HP`, 0x00ff00)
        break
        
      case 'weaponBox':
        if (player.scene.offerWeaponChoice) {
          player.scene.offerWeaponChoice()
        }
        break
        
      case 'attackBoost':
      case 'defenseBoost':
      case 'speedBoost':
        // 增益道具：临时提升属性
        this.applyTemporaryBoost(player)
        break
      case 'statScroll':
        if (player.scene.offerScrollChoice) {
          player.scene.offerScrollChoice()
        }
        break
      case 'relicShard':
        this.applyRelicShardReward(player)
        break
    }
  }
  
  applyTemporaryBoost(player) {
    const duration = this.itemData.duration || 30000
    const value = this.itemData.value || 1.2
    
    switch (this.itemType) {
      case 'attackBoost':
        player.attackMultiplier = (player.attackMultiplier || 1) * value
        player.scene.showFloatingText(player.x, player.y - 30, '攻击力提升!', 0xff4444)
        player.scene.time.delayedCall(duration, () => {
          player.attackMultiplier = (player.attackMultiplier || 1) / value
        })
        break
        
      case 'defenseBoost':
        player.defenseMultiplier = (player.defenseMultiplier || 1) * value
        player.scene.showFloatingText(player.x, player.y - 30, '防御力提升!', 0x4444ff)
        player.scene.time.delayedCall(duration, () => {
          player.defenseMultiplier = (player.defenseMultiplier || 1) / value
        })
        break
        
      case 'speedBoost':
        player.speedMultiplier = (player.speedMultiplier || 1) * value
        player.scene.showFloatingText(player.x, player.y - 30, '速度提升!', 0x44ff44)
        player.scene.time.delayedCall(duration, () => {
          player.speedMultiplier = (player.speedMultiplier || 1) / value
        })
        break
    }
  }

  applyRelicShardReward(player) {
    const scene = player.scene
    const roll = Phaser.Math.Between(0, 2)
    if (roll === 0) {
      if (scene.grantReward) {
        scene.grantReward(40, 0)
      } else {
        player.scene.playerData.gold = (player.scene.playerData.gold || 0) + 40
      }
      scene.showFloatingText(player.x, player.y - 40, '+40 金币', 0xffd700)
    } else if (roll === 1) {
      const heal = 35
      player.health = Math.min(player.maxHealth, player.health + heal)
      scene.showFloatingText(player.x, player.y - 40, `治疗 +${heal}`, 0x6bffb4)
    } else {
      const newAttack = (player.scene.playerData.attack || player.attack) + 2
      player.scene.playerData.attack = newAttack
      player.attack = newAttack
      scene.showFloatingText(player.x, player.y - 40, '攻击力提升', 0xff8844)
    }
    scene.updateUI()
  }
  
  playPickupAnimation() {
    // 向上飞起并淡出
    this.scene.tweens.add({
      targets: this,
      y: this.y - 50,
      alpha: 0,
      scale: 1.5,
      duration: 300,
      ease: 'Power2'
    })
  }
}

