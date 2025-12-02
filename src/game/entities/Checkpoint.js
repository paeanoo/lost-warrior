import Phaser from 'phaser'

export class Checkpoint extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, id = 1) {
    super(scene, x, y, 'checkpoint')
    
    scene.add.existing(this)
    scene.physics.add.existing(this)
    
    // 设置物理属性
    this.body.setImmovable(true)
    this.body.setAllowGravity(false)
    this.body.setSize(32, 32)
    
    // 存档点属性
    this.id = id // 存档点唯一标识
    this.isActive = false // 激活状态
    this.isReachable = true // 是否可达
    
    // 创建存档点图形
    this.createCheckpointGraphics()
    
    // 初始化动画和视觉效果
    this.initVisualEffects()
  }
  
  // 创建存档点图形
  createCheckpointGraphics() {
    // 如果纹理不存在，则创建默认纹理
    if (!this.scene.textures.exists('checkpoint')) {
      this.generateCheckpointTexture()
    }
    
    this.setTexture('checkpoint')
  }
  
  // 生成存档点纹理
  generateCheckpointTexture() {
    const graphics = this.scene.add.graphics()
    
    // 绘制未激活状态的存档点
    graphics.fillStyle(0x808080)
    graphics.fillCircle(16, 16, 12)
    
    // 边框
    graphics.lineStyle(2, 0x404040)
    graphics.strokeCircle(16, 16, 12)
    
    // 中心指示器
    graphics.fillStyle(0xffd700)
    graphics.fillCircle(16, 16, 3)
    
    // 生成纹理
    graphics.generateTexture('checkpoint', 32, 32)
    
    // 创建激活状态的纹理（重用同一个graphics，生成完再销毁）
    graphics.clear()
    graphics.fillStyle(0x00ff00)
    graphics.fillCircle(16, 16, 12)
    
    // 边框
    graphics.lineStyle(2, 0x008000)
    graphics.strokeCircle(16, 16, 12)
    
    // 中心指示器
    graphics.fillStyle(0xffd700)
    graphics.fillCircle(16, 16, 3)
    
    // 生成激活纹理
    graphics.generateTexture('checkpoint_active', 32, 32)
    
    // 生成粒子纹理（用于激活特效）
    graphics.clear()
    graphics.fillStyle(0xffd700)
    graphics.fillCircle(4, 4, 4)
    graphics.generateTexture('checkpoint_particle', 8, 8)
    graphics.destroy()
  }
  
  // 初始化视觉效果
  initVisualEffects() {
    // 创建粒子效果容器
    this.particleContainer = this.scene.add.container(this.x, this.y)
    
    // 根据当前激活状态更新视觉效果
    this.updateVisualState()
  }
  
  // 激活存档点
  activate() {
    if (!this.isActive) {
      this.isActive = true
      
      // 更新视觉状态
      this.updateVisualState()
      
      // 播放激活效果
      this.playActivateEffect()
      
      // 返回存档数据
      return this.getSaveData()
    }
    
    return null
  }
  
  // 获取存档数据
  getSaveData() {
    return {
      id: this.id,
      x: this.x,
      y: this.y,
      timestamp: Date.now()
    }
  }
  
  // 更新视觉状态
  updateVisualState() {
    if (this.isActive) {
      this.setTexture('checkpoint_active')
      this.playActivePulse()
    } else {
      this.setTexture('checkpoint')
    }
  }
  
  // 播放激活效果
  playActivateEffect() {
    // 创建激活粒子效果
    const particleTexture = this.scene.textures.exists('checkpoint_particle') ? 'checkpoint_particle' : null
    if (particleTexture) {
      const emitter = this.scene.add.particles(particleTexture, {
        speed: { min: -120, max: 120 },
        angle: { min: 0, max: 360 },
        scale: { start: 1, end: 0 },
        alpha: { start: 1, end: 0 },
        lifespan: 500,
        gravityY: 0
      })
      emitter.explode(12, this.x, this.y)
      this.scene.time.delayedCall(600, () => {
        emitter.destroy()
      })
    }
    
    // 播放激活声音（如果存在）
    if (this.scene.sound && this.scene.sound.sounds.checkpoint) {
      this.scene.sound.sounds.checkpoint.play()
    }
  }
  
  // 播放激活状态的脉冲效果
  playActivePulse() {
    this.scene.tweens.add({
      targets: this,
      scale: [1, 1.1, 1],
      duration: 1500,
      repeat: -1,
      ease: 'Sine.easeInOut'
    })
  }
  
  // 检查玩家是否可以与存档点交互
  canInteract(player) {
    if (!player || !this.isReachable || this.isActive) {
      return false
    }
    
    // 计算与玩家的距离
    const distance = Phaser.Math.Distance.Between(
      this.x, this.y,
      player.x, player.y
    )
    
    // 如果距离小于交互范围，则可交互
    return distance < 50
  }
  
  // 更新存档点状态
  update() {
    // 这里可以添加存档点的动态行为
    // 如检测玩家接近时的准备动画等
  }
}