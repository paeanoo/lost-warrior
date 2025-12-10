const DEFAULT_WIDTH = 96
const DEFAULT_HEIGHT = 24

export class FragileBlock extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, options = {}) {
    const width = options.width || DEFAULT_WIDTH
    const height = options.height || DEFAULT_HEIGHT
    const textureKey = ensureFragileTexture(scene, width, height)
    super(scene, x, y, textureKey)

    scene.add.existing(this)
    scene.physics.add.existing(this)

    this.setDisplaySize(width, height)
    this.setDepth(6)
    this.setImmovable(true)
    this.body.setAllowGravity(false)
    this.body.setSize(width, height, true)

    this.interactiveType = 'FragileBlock'
    this.breakDelay = options.timer || 500
    this.respawnDelay = options.respawnDelay ?? 0
    this.isBreaking = false
  }

  handlePlayerContact() {
    if (this.isBreaking || !this.active) return
    this.isBreaking = true
    this.scene.time.delayedCall(this.breakDelay, () => this.break())
    if (this.scene?.tweens) {
      this.scene.tweens.add({
        targets: this,
        alpha: { from: 1, to: 0.4 },
        duration: this.breakDelay,
        yoyo: true,
        repeat: -1
      })
    }
  }

  break() {
    if (!this.active) return
    this.setVisible(false)
    this.body.enable = false
    this.alpha = 0

    if (this.respawnDelay > 0) {
      this.scene.time.delayedCall(this.respawnDelay, () => this.respawn())
    } else {
      this.scene.time.delayedCall(200, () => this.destroy())
    }
  }

  respawn() {
    this.isBreaking = false
    this.setVisible(true)
    this.body.enable = true
    this.alpha = 1
  }
}

function ensureFragileTexture(scene, width, height) {
  const key = `interactive-fragile-${width}`
  if (scene.textures.exists(key)) {
    return key
  }

  const graphics = scene.add.graphics()
  graphics.fillStyle(0xff6b6b, 1)
  graphics.fillRect(0, 0, width, height)
  graphics.lineStyle(2, 0xffffff, 0.7)
  graphics.beginPath()
  graphics.moveTo(0, height / 2)
  graphics.lineTo(width * 0.4, 0)
  graphics.lineTo(width * 0.7, height)
  graphics.lineTo(width, height / 3)
  graphics.strokePath()

  graphics.generateTexture(key, width, height)
  graphics.destroy()
  return key
}

