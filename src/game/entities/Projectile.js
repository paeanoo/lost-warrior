export class Projectile extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, direction, damage, speed = 400) {
    super(scene, x, y, 'projectile')
    
    scene.add.existing(this)
    scene.physics.add.existing(this)
    
    this.damage = damage
    this.direction = direction
    
    // 创建投射物图形
    const graphics = scene.add.graphics()
    graphics.fillStyle(0x00ff00, 1)
    graphics.fillCircle(0, 0, 8)
    graphics.generateTexture('projectile', 16, 16)
    graphics.destroy()
    
    this.setTexture('projectile')
    this.setVelocityX(speed * direction)
    
    // 超出屏幕后销毁
    scene.time.delayedCall(2000, () => {
      if (this.active) {
        this.destroy()
      }
    })
  }
}

