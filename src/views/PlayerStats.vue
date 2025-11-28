<template>
  <div class="player-stats">
    <div class="header">
      <button @click="goBack" class="back-btn">← 返回</button>
      <h2>玩家属性</h2>
    </div>
    
    <div class="stats-container">
      <!-- 基本信息 -->
      <div class="stat-section">
        <h3>基本信息</h3>
        <div class="stat-grid">
          <div class="stat-item">
            <span class="stat-label">等级</span>
            <span class="stat-value">{{ playerData.level || 1 }}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">经验值</span>
            <span class="stat-value">{{ playerData.exp || 0 }} / {{ expToNextLevel }}</span>
            <div class="exp-bar">
              <div class="exp-fill" :style="{ width: expPercent + '%' }"></div>
            </div>
          </div>
          <div class="stat-item">
            <span class="stat-label">金币</span>
            <span class="stat-value">💰 {{ playerData.gold || 0 }}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">掌握技能</span>
            <span class="stat-value">{{ (playerData.unlockedSkills || []).length }}</span>
          </div>
        </div>
      </div>

      <!-- 战斗属性 -->
      <div class="stat-section">
        <h3>战斗属性</h3>
        <div class="stat-grid">
          <div class="stat-item">
            <span class="stat-label">生命值</span>
            <span class="stat-value">{{ playerData.health || 100 }} / {{ playerData.health || 100 }}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">攻击力</span>
            <span class="stat-value">⚔️ {{ playerData.attack || 10 }}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">防御力</span>
            <span class="stat-value">🛡️ {{ playerData.defense || 5 }}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">速度</span>
            <span class="stat-value">🏃 {{ playerData.speed || 200 }}</span>
          </div>
        </div>
      </div>


      <!-- 已解锁武器 -->
      <div class="stat-section">
        <h3>已解锁武器</h3>
        <div class="weapon-list">
          <div 
            v-for="weaponId in unlockedWeapons" 
            :key="weaponId"
            class="weapon-item"
            :class="{ active: playerData.currentWeapon === weaponId }"
          >
            <span class="weapon-name">{{ getWeaponName(weaponId) }}</span>
            <span v-if="playerData.currentWeapon === weaponId" class="current-badge">当前</span>
          </div>
        </div>
      </div>

    </div>
  </div>
</template>

<script>
import { Storage } from '../utils/storage'
import { WEAPONS } from '../config/gameConfig'

export default {
  name: 'PlayerStats',
  data() {
    return {
      playerData: {}
    }
  },
  computed: {
    unlockedWeapons() {
      return this.playerData.unlockedWeapons || ['sword']
    },
    expToNextLevel() {
      const level = this.playerData.level || 1
      return level * 200
    },
    expPercent() {
      const exp = this.playerData.exp || 0
      const needed = this.expToNextLevel
      return needed > 0 ? Math.min(100, (exp / needed) * 100) : 0
    }
  },
  mounted() {
    this.refreshData()
  },
  methods: {
    refreshData() {
      this.playerData = Storage.getOrCreatePlayerData()
    },
    goBack() {
      this.$router.push('/')
    },
    getWeaponName(weaponId) {
      return WEAPONS[weaponId]?.name || weaponId
    },
  }
}
</script>

<style scoped>
.player-stats {
  min-height: 100vh;
  background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
  padding: 2rem;
  color: #eee;
}

.header {
  display: flex;
  align-items: center;
  gap: 2rem;
  margin-bottom: 2rem;
}

.back-btn {
  padding: 0.5rem 1rem;
  background: #0f3460;
  color: #eee;
  border: 2px solid #ffd700;
  cursor: pointer;
  font-family: 'Courier New', monospace;
  border-radius: 5px;
}

.back-btn:hover {
  background: #16213e;
}

.header h2 {
  color: #ffd700;
  font-size: 2rem;
}

.stats-container {
  display: flex;
  flex-direction: column;
  gap: 2rem;
  max-width: 1000px;
  margin: 0 auto;
}

.stat-section {
  background: rgba(15, 52, 96, 0.5);
  border: 2px solid #ffd700;
  padding: 1.5rem;
  border-radius: 10px;
}

.stat-section h3 {
  color: #ffd700;
  margin-bottom: 1rem;
  font-size: 1.5rem;
  border-bottom: 2px solid #ffd700;
  padding-bottom: 0.5rem;
}

.stat-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1rem;
}

.stat-item {
  background: rgba(22, 33, 62, 0.7);
  padding: 1rem;
  border-radius: 5px;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.stat-label {
  color: #aaa;
  font-size: 0.9rem;
}

.stat-value {
  color: #fff;
  font-size: 1.3rem;
  font-weight: bold;
}

.stat-desc {
  color: #888;
  font-size: 0.8rem;
}

.exp-bar {
  width: 100%;
  height: 8px;
  background: rgba(0, 0, 0, 0.3);
  border-radius: 4px;
  overflow: hidden;
  margin-top: 0.5rem;
}

.exp-fill {
  height: 100%;
  background: linear-gradient(90deg, #00ff00, #00cc00);
  transition: width 0.3s;
}

.weapon-list, .skill-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.weapon-item, .skill-item {
  background: rgba(22, 33, 62, 0.7);
  padding: 0.8rem 1rem;
  border-radius: 5px;
  border: 2px solid #444;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.weapon-item.active {
  border-color: #00ff00;
  background: rgba(0, 255, 0, 0.1);
}

.current-badge {
  background: #00ff00;
  color: #000;
  padding: 0.2rem 0.5rem;
  border-radius: 3px;
  font-size: 0.8rem;
  font-weight: bold;
}

.weapon-name, .skill-name {
  color: #ffd700;
  font-weight: bold;
}
</style>




