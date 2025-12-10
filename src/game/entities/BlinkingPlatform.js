const DEFAULT_WIDTH = 80
const DEFAULT_HEIGHT = 20

export class BlinkingPlatform extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, options = {}) {
    const width = options.width || DEFAULT_WIDTH
    const height = options.height || DEFAULT_HEIGHT
    const textureKey = ensureBlinkingTexture(scene, width, height)
    super(scene, x, y, textureKey)

    scene.add.existing(this)
    scene.physics.add.existing(this)

    this.setDisplaySize(width, height)
    this.setDepth(6)
    this.setImmovable(true)
    this.body.setAllowGravity(false)
    this.body.setSize(width, height, true)

    this.interactiveType = 'BlinkingPlatform'
    this.periodMs = options.periodMs || 2000
    this.phaseOffset = options.phaseOffset || 0

    this.startBlinking()
  }

  startBlinking() {
    const startDelay = Math.max(0, this.phaseOffset)
    this.scene.time.delayedCall(startDelay, () => {
      this.toggleState()
      this.scene.time.addEvent({
        delay: this.periodMs,
        loop: true,
        callback: this.toggleState,
        callbackScope: this
      })
    })
  }

  toggleState() {
    const visible = !this.visible
    this.setVisible(visible)
    this.alpha = visible ? 1 : 0.15
    if (this.body) {
      this.body.enable = visible
    }
  }
}

function ensureBlinkingTexture(scene, width, height) {
  const key = `interactive-blinking-${width}`
  if (scene.textures.exists(key)) {
    return key
  }

  const graphics = scene.add.graphics()
  graphics.fillStyle(0x9ad6ff, 0.85)
  graphics.fillRect(0, 0, width, height)
  graphics.lineStyle(2, 0xffffff, 1)
  graphics.strokeRect(0, 0, width, height)
  graphics.setAlpha(0.8)

  graphics.generateTexture(key, width, height)
  graphics.destroy()
  return key
}

