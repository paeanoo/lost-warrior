<template>
  <div>
  <div id="game-container"></div>
    <div v-if="showAttributes" class="attributes-overlay">
      <div class="attributes-panel">
        <div class="attributes-header">
          <h2>属性详情</h2>
          <button class="close-btn" @click="closeAttributes">返回游戏</button>
        </div>
        <div class="attributes-section">
          <h3>基本信息</h3>
          <div class="attr-grid">
            <div class="attr-item">
              <span class="attr-label">等级</span>
              <span class="attr-value">{{ attributesData.level || 1 }}</span>
            </div>
            <div class="attr-item">
              <span class="attr-label">金币</span>
              <span class="attr-value">{{ attributesData.gold || 0 }}</span>
            </div>
            <div class="attr-item">
              <span class="attr-label">经验</span>
              <span class="attr-value">{{ attributesData.exp || 0 }}</span>
            </div>
            <div class="attr-item">
            </div>
          </div>
        </div>
        <div class="attributes-section">
          <h3>属性</h3>
          <div class="attr-grid">
            <div class="attr-item">
              <span class="attr-label">生命值</span>
              <span class="attr-value">{{ (attributesData.health || 100).toFixed(2) }}</span>
            </div>
            <div class="attr-item">
              <span class="attr-label">攻击力</span>
              <span class="attr-value">{{ (attributesData.attack || 10).toFixed(2) }}</span>
            </div>
            <div class="attr-item">
              <span class="attr-label">防御力</span>
              <span class="attr-value">{{ (attributesData.defense || 5).toFixed(2) }}</span>
            </div>
            <div class="attr-item">
              <span class="attr-label">速度</span>
              <span class="attr-value">{{ (attributesData.speed || 200).toFixed(2) }}</span>
            </div>
            <div class="attr-item">
              <span class="attr-label">暴击率</span>
              <span class="attr-value">{{ (attributesData.critRate || 5).toFixed(2) }}%</span>
            </div>
            <div class="attr-item">
              <span class="attr-label">暴击伤害</span>
              <span class="attr-value">{{ (attributesData.critDamage || 150).toFixed(2) }}%</span>
            </div>
            <div class="attr-item">
              <span class="attr-label">攻速</span>
              <span class="attr-value">{{ (attributesData.attackSpeed || 100).toFixed(2) }}%</span>
            </div>
            <div class="attr-item">
              <span class="attr-label">生命恢复</span>
              <span class="attr-value">{{ (attributesData.healthRegen || 0).toFixed(2) }}/s</span>
            </div>
            <div class="attr-item">
              <span class="attr-label">生命偷取</span>
              <span class="attr-value">{{ (attributesData.lifeSteal || 0).toFixed(2) }}%</span>
            </div>
            <div class="attr-item">
              <span class="attr-label">伤害减免</span>
              <span class="attr-value">{{ (attributesData.damageReduction || 0).toFixed(2) }}%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { onMounted, onUnmounted, ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Phaser from 'phaser'
import { GameScene as PhaserGameScene } from '../game/scenes/GameScene'
import { GAME_CONFIG } from '../config/gameConfig'
import { Storage } from '../utils/storage'

export default {
  name: 'GameScene',
  setup() {
    const route = useRoute()
    const router = useRouter()
    let game = null
    let gameEndHandler = null
    let openAttributesHandler = null
    let resizeHandler = null
    let isNavigating = false // 移到外部，防止重复导航
    const showAttributes = ref(false)
    const attributesData = ref(Storage.getOrCreatePlayerData())

    const resumeGame = () => {
      if (game && game.scene) {
        try {
          game.scene.resume('GameScene')
        } catch (error) {
          console.warn('恢复游戏场景失败:', error)
        }
        try {
          const activeScene = game.scene.getScene('GameScene')
          if (activeScene?.physics?.resume) {
            activeScene.physics.resume()
          }
          if (activeScene?.sys?.resume) {
            activeScene.sys.resume()
          }
        } catch (error) {
          console.warn('恢复游戏系统失败:', error)
        }
      }
    }

    const closeAttributes = () => {
      showAttributes.value = false
      resumeGame()
    }

    // 处理键盘事件（T键关闭属性界面）
    const handleKeyDown = (event) => {
      if (event.key === 'T' || event.key === 't') {
        if (showAttributes.value) {
          closeAttributes()
        }
      }
    }

    onMounted(() => {
      const levelId = parseInt(route.params.levelId) || 1
      console.log('GameScene组件挂载，关卡ID:', levelId)
      
      // 确保之前的游戏实例已销毁
      const existingContainer = document.getElementById('game-container')
      if (existingContainer) {
        // 清空容器
        existingContainer.innerHTML = ''
      }
      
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
      
      try {
        game = new Phaser.Game(config)
        console.log('Phaser游戏实例创建成功')
      } catch (error) {
        console.error('创建Phaser游戏实例失败:', error)
        return
      }
      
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
        if (isNavigating) {
          console.log('已经在导航中，忽略重复事件')
          return
        }
        isNavigating = true
        
        const { victory, levelId, gold, exp, unlockedItems = [] } = event.detail
        
        console.log('收到gameEnd事件，准备导航', { victory, levelId })
        
        // 立即销毁游戏，防止继续运行
        if (game) {
          try {
            // 停止所有场景
            if (game.scene && game.scene.getScene('GameScene')) {
              const scene = game.scene.getScene('GameScene')
              if (scene.physics) scene.physics.pause()
              if (scene.sys) scene.sys.pause()
              game.scene.stop('GameScene')
            }
            // 销毁游戏实例
            game.destroy(true)
            game = null
            console.log('游戏实例已销毁')
          } catch (e) {
            console.error('销毁游戏时出错:', e)
          }
        }
        
        // 移除事件监听器，防止重复触发
        window.removeEventListener('gameEnd', gameEndHandler)
        
        // 清空游戏容器
        const container = document.getElementById('game-container')
        if (container) {
          container.innerHTML = ''
        }
        
        // 使用 nextTick 确保在下一个事件循环中执行路由跳转
        setTimeout(() => {
          router.push('/levels').catch(err => {
            console.error('路由跳转失败:', err)
            isNavigating = false
          })
        }, 50)
      }
      window.addEventListener('gameEnd', gameEndHandler)
      
      // 监听打开属性页面事件
      openAttributesHandler = () => {
        attributesData.value = Storage.getOrCreatePlayerData()
        showAttributes.value = true
      }
      window.addEventListener('openAttributes', openAttributesHandler)
      
      // 监听键盘事件（T键关闭属性界面）
      window.addEventListener('keydown', handleKeyDown)
    })

    onUnmounted(() => {
      console.log('GameScene组件卸载，清理资源')
      
      // 移除所有事件监听器
      if (resizeHandler) {
        window.removeEventListener('resize', resizeHandler)
      }
      if (gameEndHandler) {
        window.removeEventListener('gameEnd', gameEndHandler)
      }
      if (openAttributesHandler) {
        window.removeEventListener('openAttributes', openAttributesHandler)
      }
      window.removeEventListener('keydown', handleKeyDown)
      
      // 销毁游戏实例
      if (game) {
        try {
          // 先停止所有场景
          if (game.scene) {
            game.scene.stop('GameScene')
          }
          // 然后销毁游戏
          game.destroy(true)
          game = null
        } catch (e) {
          console.error('卸载时销毁游戏失败:', e)
        }
      }
      showAttributes.value = false
    })

    return {
      showAttributes,
      attributesData,
      closeAttributes
    }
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

.attributes-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background: rgba(0, 0, 0, 0.75);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 999;
}

.attributes-panel {
  width: 80vw;
  max-width: 960px;
  max-height: 90vh;
  overflow-y: auto;
  background: rgba(15, 52, 96, 0.95);
  border: 3px solid #ffd700;
  border-radius: 16px;
  padding: 2rem;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
  color: #eee;
}

.attributes-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
}

.attributes-header h2 {
  color: #ffd700;
  margin: 0;
}

.close-btn {
  padding: 0.5rem 1.5rem;
  background: #ffd700;
  border: none;
  border-radius: 8px;
  font-family: 'Courier New', monospace;
  cursor: pointer;
  color: #1a1a2e;
  font-weight: bold;
}

.close-btn:hover {
  background: #ffe666;
}

.attributes-section {
  margin-bottom: 1.5rem;
}

.attributes-section h3 {
  color: #ffd700;
  margin-bottom: 0.8rem;
  border-bottom: 1px solid rgba(255, 215, 0, 0.3);
  padding-bottom: 0.5rem;
}

.attr-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 0.8rem;
}

.attr-item {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 215, 0, 0.2);
  border-radius: 10px;
  padding: 0.8rem;
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.attr-label {
  font-size: 0.85rem;
  color: #b5b5b5;
}

.attr-value {
  font-size: 1.1rem;
  color: #fff;
  font-weight: bold;
}
</style>

