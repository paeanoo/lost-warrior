const DEFAULT_WIDTH = 64
const DEFAULT_HEIGHT = 26

export class Bouncer extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, options = {}) {
    const width = options.width || DEFAULT_WIDTH
    const height = options.height || DEFAULT_HEIGHT
    const textureKey = ensureBouncerTexture(scene, width, height)
    super(scene, x, y, textureKey)

    scene.add.existing(this)
    scene.physics.add.existing(this)

    this.setDisplaySize(width, height)
    this.setDepth(6)
    this.setImmovable(true)
    this.body.setAllowGravity(false)
    this.body.setSize(width, height, true)
    this.body.updateFromGameObject()

    this.interactiveType = 'Bouncer'
    this.impulse = options.impulse || 1200
    this.cooldown = options.cooldown ?? 120
    this.lastTriggerTime = 0
  }

  handlePlayerContact(player) {
    if (!player?.body) return
    const now = this.scene?.time?.now ?? 0
    if (now - this.lastTriggerTime < this.cooldown) {
      return
    }

    this.lastTriggerTime = now
    player.body.setVelocityY(-Math.abs(this.impulse))

    if (this.scene?.tweens) {
      this.scene.tweens.add({
        targets: this,
        scaleY: { from: 0.8, to: 1 },
        duration: 100,
        ease: 'Quad.easeOut'
      })
    }
  }
}

function ensureBouncerTexture(scene, width, height) {
  const key = `interactive-bouncer-${width}`
  if (scene.textures.exists(key)) {
    return key
  }

  const graphics = scene.add.graphics()
  graphics.fillStyle(0xfff07a, 1)
  graphics.fillRoundedRect(0, 0, width, height, 8)
  graphics.lineStyle(3, 0x2d8630, 1)
  graphics.strokeRoundedRect(0, 0, width, height, 8)
  graphics.fillStyle(0x2d8630, 1)
  graphics.fillTriangle(
    width / 2 - 12, 6,
    width / 2, 2,
    width / 2 + 12, 6
  )

  graphics.generateTexture(key, width, height)
  graphics.destroy()
  return key
}

