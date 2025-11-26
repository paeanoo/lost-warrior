<template>
  <div id="game-container"></div>
</template>

<script>
import { onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Phaser from 'phaser'
import { GameScene as PhaserGameScene } from '../game/scenes/GameScene'
import { GAME_CONFIG } from '../config/gameConfig'

export default {
  name: 'GameScene',
  setup() {
    const route = useRoute()
    const router = useRouter()
    let game = null
    let gameEndHandler = null
    let resizeHandler = null

    onMounted(() => {
      const levelId = parseInt(route.params.levelId) || 1
      
      const config = {
        ...GAME_CONFIG,
        width: window.innerWidth,
        height: window.innerHeight,
        parent: 'game-container',
        scene: [PhaserGameScene],
        scale: {
          mode: Phaser.Scale.RESIZE,
          autoCenter: Phaser.Scale.CENTER_BOTH,
          resizeInterval: 0
        }
      }
      game = new Phaser.Game(config)
      
      // 监听窗口大小变化
      resizeHandler = () => {
        if (game && game.scale) {
          game.scale.resize(window.innerWidth, window.innerHeight)
        }
      }
      window.addEventListener('resize', resizeHandler)
      
      // 启动场景时传递关卡ID
      game.scene.start('GameScene', { levelId })
      
      // 监听游戏结束事件
      gameEndHandler = (event) => {
        const { victory, levelId, gold, exp, souls = 0, unlockedItems = [] } = event.detail
        router.push({
          path: '/gameover',
          query: {
            victory: victory,
            levelId: levelId,
            gold: gold,
            exp: exp,
            souls: souls,
            unlocked: JSON.stringify(unlockedItems)
          }
        })
      }
      window.addEventListener('gameEnd', gameEndHandler)
    })

    onUnmounted(() => {
      if (resizeHandler) {
        window.removeEventListener('resize', resizeHandler)
      }
      if (gameEndHandler) {
        window.removeEventListener('gameEnd', gameEndHandler)
      }
      if (game) {
        game.destroy(true)
      }
    })
  }
}
</script>

<style scoped>
#game-container {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  margin: 0;
  padding: 0;
  overflow: hidden;
  background: #000;
}

#game-container canvas {
  display: block;
  width: 100% !important;
  height: 100% !important;
  margin: 0;
  padding: 0;
}
</style>

