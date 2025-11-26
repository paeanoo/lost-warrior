<template>
  <div class="game-over">
    <div class="game-over-container">
      <h1 class="title">{{ isVictory ? '胜利！' : '游戏结束' }}</h1>
      <p v-if="!isVictory" class="failure-message">很遗憾没有通关，希望下一次再接再厉</p>
      <div class="stats">
        <div class="stat-item">
          <span>关卡: {{ levelId }}</span>
        </div>
        <div class="stat-item">
          <span>获得金币: {{ rewards.gold }}</span>
        </div>
        <div class="stat-item">
          <span>获得经验: {{ rewards.exp }}</span>
        </div>
        <div class="stat-item">
          <span>收集灵魂碎片: {{ souls }}</span>
        </div>
        <div v-if="isVictory" class="stat-item">
          <span>新解锁: {{ unlockedItems.join(', ') || '无' }}</span>
        </div>
      </div>
      <div class="buttons">
        <button @click="retry" class="btn">重新挑战</button>
        <button @click="nextLevel" class="btn" v-if="isVictory">下一关</button>
        <button @click="backToMenu" class="btn">返回主菜单</button>
      </div>
    </div>
  </div>
</template>

<script>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Storage } from '../utils/storage'
import { LEVELS } from '../config/gameConfig'

export default {
  name: 'GameOver',
  setup() {
    const route = useRoute()
    const router = useRouter()
    
    const isVictory = route.query.victory === 'true'
    const levelId = parseInt(route.query.levelId) || 1
    const rewards = {
      gold: parseInt(route.query.gold) || 0,
      exp: parseInt(route.query.exp) || 0
    }
    const souls = parseInt(route.query.souls) || 0
    
    const unlockedItems = ref([])
    
    if (route.query.unlocked) {
      try {
        const parsed = JSON.parse(route.query.unlocked)
        if (Array.isArray(parsed)) {
          unlockedItems.value = parsed
        }
      } catch (error) {
        unlockedItems.value = []
      }
    }
    
    const retry = () => {
      router.push(`/game/${levelId}`)
    }
    
    const nextLevel = () => {
      const playerData = Storage.getOrCreatePlayerData()
      const nextLevelId = playerData.currentLevel || (levelId + 1)
      if (LEVELS.find(l => l.id === nextLevelId)) {
        router.push(`/game/${nextLevelId}`)
      } else {
        router.push('/levels')
      }
    }
    
    const backToMenu = () => {
      router.push('/')
    }
    
    return {
      isVictory,
      levelId,
      rewards,
      souls,
      unlockedItems,
      retry,
      nextLevel,
      backToMenu
    }
  }
}
</script>

<style scoped>
.game-over {
  width: 100vw;
  height: 100vh;
  background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
  display: flex;
  justify-content: center;
  align-items: center;
}

.game-over-container {
  text-align: center;
  padding: 3rem;
  background: rgba(15, 52, 96, 0.8);
  border: 3px solid #ffd700;
  border-radius: 10px;
  max-width: 500px;
}

.title {
  font-size: 3rem;
  color: #ffd700;
  margin-bottom: 1rem;
  text-shadow: 2px 2px 0px #000;
}

.failure-message {
  font-size: 1.5rem;
  color: #ff6b6b;
  margin-bottom: 2rem;
  text-shadow: 1px 1px 0px #000;
  font-style: italic;
}

.stats {
  margin-bottom: 2rem;
}

.stat-item {
  padding: 0.5rem;
  color: #eee;
  font-size: 1.1rem;
  font-family: 'Courier New', monospace;
}

.buttons {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.btn {
  padding: 1rem 2rem;
  font-size: 1.1rem;
  font-family: 'Courier New', monospace;
  background: #0f3460;
  color: #eee;
  border: 2px solid #ffd700;
  cursor: pointer;
  transition: all 0.3s;
}
  
  .btn:hover {
    background: #16213e;
    transform: translateY(-2px);
  }
</style>

