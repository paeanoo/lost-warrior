// 特殊平台类型
export const SPECIAL_PLATFORM_TYPES = {
  BOUNCER: 'bouncer',      // 弹簧块
  CONVEYOR_LEFT: 'conveyorLeft',  // 传送带（向左）
  CONVEYOR_RIGHT: 'conveyorRight', // 传送带（向右）
  FRAGILE: 'fragile'       // 易碎砖
}

export class SpecialPlatform extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, type, textureKey) {
    super(scene, x, y, textureKey)
    
    scene.add.existing(this)
    scene.physics.add.existing(this)
    
    this.type = type
    this.setCollideWorldBounds(false)
    this.body.setImmovable(true)
    this.body.setAllowGravity(false)
    
    // 根据类型设置属性
    switch (type) {
      case SPECIAL_PLATFORM_TYPES.BOUNCER:
        // 弹簧块：接触后给予向上高额垂直速度
        this.bouncePower = 800 // 弹跳力度
        this.color = 0xffff00  // 黄色
        break
      case SPECIAL_PLATFORM_TYPES.CONVEYOR_LEFT:
        // 传送带（向左）
        this.conveyorSpeed = -150 // 向左移动速度
        this.color = 0x00ff00  // 绿色
        break
      case SPECIAL_PLATFORM_TYPES.CONVEYOR_RIGHT:
        // 传送带（向右）
        this.conveyorSpeed = 150 // 向右移动速度
        this.color = 0x00ff00  // 绿色
        break
      case SPECIAL_PLATFORM_TYPES.FRAGILE:
        // 易碎砖：站上去0.5秒后移除
        this.fragileTimer = 0
        this.fragileDuration = 500 // 0.5秒
        this.isBreaking = false
        this.color = 0xff6b6b  // 红色
        break
    }
    
    // 创建视觉效果
    this.createVisualEffect()
    
    // 设置碰撞体
    this.body.setSize(this.width, this.height, true)
  }
  
  createVisualEffect() {
    // 根据类型创建不同的视觉效果
    if (this.type === SPECIAL_PLATFORM_TYPES.BOUNCER) {
      // 弹簧块：黄色，带箭头向上
      this.setTint(this.color)
      // 添加向上箭头标记
      const arrow = this.scene.add.graphics()
      arrow.fillStyle(0x000000, 0.8)
      arrow.fillTriangle(
        this.x - 10, this.y - 5,
        this.x, this.y - 15,
        this.x + 10, this.y - 5
      )
      arrow.setDepth(this.depth + 1)
      this.arrow = arrow
    } else if (this.type === SPECIAL_PLATFORM_TYPES.CONVEYOR_LEFT || 
               this.type === SPECIAL_PLATFORM_TYPES.CONVEYOR_RIGHT) {
      // 传送带：绿色，带箭头指示方向
      this.setTint(this.color)
      const arrow = this.scene.add.graphics()
      arrow.fillStyle(0x000000, 0.8)
      const direction = this.type === SPECIAL_PLATFORM_TYPES.CONVEYOR_LEFT ? -1 : 1
      arrow.fillTriangle(
        this.x + direction * 10, this.y - 5,
        this.x, this.y - 15,
        this.x - direction * 10, this.y - 5
      )
      arrow.setDepth(this.depth + 1)
      this.arrow = arrow
    } else if (this.type === SPECIAL_PLATFORM_TYPES.FRAGILE) {
      // 易碎砖：红色，带裂纹效果
      this.setTint(this.color)
      // 添加裂纹标记
      const crack = this.scene.add.graphics()
      crack.lineStyle(2, 0x000000, 0.6)
      crack.beginPath()
      crack.moveTo(this.x - this.width / 4, this.y - this.height / 4)
      crack.lineTo(this.x + this.width / 4, this.y + this.height / 4)
      crack.strokePath()
      crack.setDepth(this.depth + 1)
      this.crack = crack
    }
  }
  
  update(delta, player) {
    if (!this.active) return
    
    // 更新视觉效果位置
    if (this.arrow && this.arrow.active) {
      this.arrow.setPosition(this.x, this.y)
    }
    if (this.crack && this.crack.active) {
      this.crack.setPosition(this.x, this.y)
    }
    
    // 易碎砖逻辑
    if (this.type === SPECIAL_PLATFORM_TYPES.FRAGILE) {
      if (player && player.body) {
        // 检查玩家是否站在这个平台上
        const playerFeetY = player.y + (player.body.height || 32) / 2
        const platformTop = this.y - (this.height || 24) / 2
        const platformWidth = this.width || 100
        const tolerance = 15
        
        const isOnPlatform = Math.abs(playerFeetY - platformTop) < tolerance &&
                             player.x >= this.x - platformWidth / 2 &&
                             player.x <= this.x + platformWidth / 2 &&
                             (player.body.touching.down || player.body.blocked.down)
        
        if (isOnPlatform) {
          // 玩家站在易碎砖上
          if (!this.isBreaking) {
            this.isBreaking = true
            this.fragileTimer = 0
            // 开始闪烁效果
            this.scene.tweens.add({
              targets: this,
              alpha: { from: 1, to: 0.5 },
              duration: 100,
              yoyo: true,
              repeat: 4
            })
          }
          
          this.fragileTimer += delta
          if (this.fragileTimer >= this.fragileDuration) {
            // 时间到，移除平台
            this.break()
          }
        } else {
          // 玩家离开，重置计时器
          if (this.isBreaking) {
            this.isBreaking = false
            this.fragileTimer = 0
            this.setAlpha(1)
          }
        }
      }
    }
  }
  
  break() {
    // 保存位置和大小用于重生
    const originalX = this.x
    const originalY = this.y
    const originalScale = this.scaleX || 1.0
    const shouldRespawn = this.shouldRespawn !== false // 默认应该重生（关卡5）
    
    // 易碎砖破碎效果
    if (this.crack && this.crack.destroy) {
      this.crack.destroy()
    }
    
    // 创建破碎粒子效果
    const width = this.width || 100
    const height = this.height || 24
    for (let i = 0; i < 8; i++) {
      const particle = this.scene.add.circle(
        this.x + Phaser.Math.Between(-width / 2, width / 2),
        this.y + Phaser.Math.Between(-height / 2, height / 2),
        Phaser.Math.Between(2, 4),
        this.color,
        0.9
      )
      particle.setDepth(this.depth + 1)
      particle.setScrollFactor(1)
      
      const angle = Phaser.Math.Between(0, 360) * Math.PI / 180
      const speed = Phaser.Math.Between(50, 150)
      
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
    
    // 从物理世界中移除
    if (this.body) {
      this.body.enable = false
    }
    
    // 销毁平台
    this.setActive(false)
    this.setVisible(false)
    
    // 如果需要重生（关卡5），3秒后重生
    if (shouldRespawn && this.scene && this.scene.specialPlatforms) {
      this.scene.time.delayedCall(3000, () => {
        if (!this.scene || !this.scene.specialPlatforms) return
        
        // 重新创建易碎砖
        const newPlatform = this.scene.spawnSpecialPlatform(
          originalX,
          originalY,
          SPECIAL_PLATFORM_TYPES.FRAGILE,
          originalScale,
          1
        )
        
        if (newPlatform) {
          // 确保新平台也会重生
          newPlatform.shouldRespawn = true
          console.log(`[SpecialPlatform] 易碎砖在 x=${Math.round(originalX)} 重生`)
        }
      })
    }
    
    // 延迟销毁，给重生时间
    this.scene.time.delayedCall(shouldRespawn ? 100 : 100, () => {
      if (this.destroy && !shouldRespawn) {
        this.destroy()
      }
    })
  }
  
  destroy() {
    // 清理视觉效果
    if (this.arrow && this.arrow.destroy) {
      this.arrow.destroy()
    }
    if (this.crack && this.crack.destroy) {
      this.crack.destroy()
    }
    super.destroy()
  }
}

