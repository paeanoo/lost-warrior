<template>
  <div class="level-select">
    <div class="header">
      <button @click="goBack" class="back-btn">← 返回</button>
      <h2>选择关卡</h2>
    </div>
    <div class="player-stats">
      <div class="stat-item">
        <span>等级: {{ playerData.level }}</span>
        <span>金币: {{ playerData.gold }}</span>
        <span>经验: {{ playerData.exp }}</span>
      </div>
    </div>
    <div class="levels-grid">
      <div
        v-for="level in levels"
        :key="level.id"
        class="level-card"
        :class="{ locked: !level.unlocked, completed: isCompleted(level.id) }"
        @click="selectLevel(level)"
      >
        <div class="level-number">{{ level.id }}</div>
        <div class="level-name">{{ level.name }}</div>
        <div class="level-difficulty">
          难度: {{ '★'.repeat(level.difficulty) }}
        </div>
        <div class="level-reward">
          奖励: {{ level.reward.gold }}金币
        </div>
        <div v-if="!level.unlocked" class="lock-overlay">🔒</div>
      </div>
    </div>
    <div v-if="selectedLevel" class="weapon-select-modal">
      <div class="modal-content">
        <h3>选择武器并查看技能</h3>
        <div class="weapon-section">
          <h4>武器 (已解锁: {{ availableWeapons.length }})</h4>
          <div class="weapon-list">
            <div
              v-for="weapon in availableWeapons"
              :key="weapon.id"
              class="weapon-item"
              :class="{ selected: selectedWeapon === weapon.id }"
              @click="selectedWeapon = weapon.id"
            >
              <div class="weapon-name">
                {{ weapon.name }}
                <span class="weapon-level">等级 {{ weapon.level || 1 }}</span>
              </div>
                <div class="weapon-stats">
                  伤害: {{ weapon.damage }} | 范围: {{ weapon.range }}
                  <span v-if="weapon.cooldown < 400" class="weapon-bonus">
                    | 快速攻击
                  </span>
                </div>
              <div class="weapon-desc">
                {{ weapon.summary || getWeaponSummary(weapon.id) }}
              </div>
              <div class="weapon-tags" v-if="weapon.tags && weapon.tags.length">
                <span
                  v-for="tag in weapon.tags"
                  :key="tag"
                  class="weapon-tag"
                >
                  {{ formatWeaponTag(tag) }}
                </span>
              </div>
            </div>
            <div v-if="availableWeapons.length === 0" class="no-weapons">
              暂无可用武器
            </div>
          </div>
        </div>
        <div class="modal-buttons">
          <button @click="startLevel" class="start-btn">开始挑战</button>
          <button @click="cancelSelection" class="cancel-btn">取消</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { Storage } from '../utils/storage'
import { authService } from '../services/auth'
import { LEVELS, WEAPONS } from '../config/gameConfig'

export default {
  name: 'LevelSelect',
  data() {
    return {
      playerData: {},
      levels: LEVELS,
      selectedLevel: null,
      selectedWeapon: 'sword',
      availableWeapons: [],
      unsubscribe: null
    }
  },
  mounted() {
    this.refreshData()
    
    // 订阅用户状态变化，当用户登录后刷新数据
    this.unsubscribe = authService.subscribe((user, isLoading) => {
      if (user && !isLoading) {
        // 用户已登录，刷新数据以获取云端存档
        console.log('用户已登录，刷新关卡选择页面数据')
        this.refreshData()
      }
    })
  },
  beforeUnmount() {
    // 取消订阅
    if (this.unsubscribe) {
      this.unsubscribe()
    }
  },
  watch: {
    '$route'() {
      // 当路由变化时刷新数据（例如从游戏返回）
      this.refreshData()
    }
  },
  methods: {
    refreshData() {
      this.playerData = Storage.getOrCreatePlayerData()
      this.updateUnlockedLevels()
      this.updateAvailableWeapons()
      this.selectedWeapon = this.playerData.currentWeapon || 'sword'
    },
    goBack() {
      this.$router.push('/')
    },
    updateUnlockedLevels() {
      // 只有完成的关卡和下一关才解锁
      const completedLevels = this.playerData.completedLevels || []
      const totalLevels = this.levels.length
      
      // 检查是否所有关卡都完成了（检查1到totalLevels是否都在completedLevels中）
      const allLevelsCompleted = totalLevels > 0 && 
        Array.from({ length: totalLevels }, (_, i) => i + 1)
          .every(levelId => completedLevels.includes(levelId))
      
      this.levels.forEach((level, index) => {
        const levelId = level.id || (index + 1)
        
        if (allLevelsCompleted) {
          // 所有关卡都完成，全部解锁
          level.unlocked = true
        } else if (levelId === 1) {
          // 第一关总是解锁
          level.unlocked = true
        } else if (completedLevels.includes(levelId)) {
          // 已完成的关卡解锁
          level.unlocked = true
        } else {
          // 检查上一关是否完成，如果完成则解锁当前关
          const prevLevelId = levelId - 1
          if (completedLevels.includes(prevLevelId)) {
            // 上一关已完成，当前关解锁
            level.unlocked = true
          } else {
            // 其他情况锁定
            level.unlocked = false
          }
        }
      })
    },
    updateAvailableWeapons() {
      // 强制刷新数据，确保获取最新数据
      this.playerData = Storage.getOrCreatePlayerData()
      
      // 确保unlockedWeapons数组存在且至少包含默认武器
      if (!this.playerData.unlockedWeapons || this.playerData.unlockedWeapons.length === 0) {
        this.playerData.unlockedWeapons = ['sword', 'dagger']
        Storage.updatePlayerData({ unlockedWeapons: ['sword', 'dagger'] })
      } else if (this.playerData.unlockedWeapons.length === 1) {
        // 如果只有一个武器，添加dagger
        if (!this.playerData.unlockedWeapons.includes('sword')) {
          this.playerData.unlockedWeapons.unshift('sword')
        }
        if (!this.playerData.unlockedWeapons.includes('dagger')) {
          this.playerData.unlockedWeapons.push('dagger')
        }
        Storage.updatePlayerData({ unlockedWeapons: this.playerData.unlockedWeapons })
      } else {
        // 确保至少包含sword和dagger
        if (!this.playerData.unlockedWeapons.includes('sword')) {
          this.playerData.unlockedWeapons.unshift('sword')
          Storage.updatePlayerData({ unlockedWeapons: this.playerData.unlockedWeapons })
        }
        if (!this.playerData.unlockedWeapons.includes('dagger')) {
          this.playerData.unlockedWeapons.push('dagger')
          Storage.updatePlayerData({ unlockedWeapons: this.playerData.unlockedWeapons })
        }
      }
      
      const unlockedWeapons = this.playerData.unlockedWeapons
      const weaponLevels = this.playerData.weaponLevels || {}
      this.availableWeapons = Object.values(WEAPONS)
        .filter(w => unlockedWeapons.includes(w.id))
        .map(w => {
          // 添加武器等级信息
          const level = weaponLevels[w.id] || 1
          const baseDamage = w.damage || 10
          const baseRange = w.range || 50
          return {
            ...w,
            level: level,
            damage: baseDamage + (level - 1) * 2, // 每级+2伤害
            range: baseRange + (level - 1) * 5 // 每级+5范围
          }
        })
      
      // 确保至少有一个武器可选
      if (this.availableWeapons.length === 0) {
        this.availableWeapons = [WEAPONS.sword]
        this.selectedWeapon = 'sword'
        this.playerData.unlockedWeapons = ['sword']
        Storage.updatePlayerData({ unlockedWeapons: ['sword'] })
      }
      
      // 确保selectedWeapon在可用武器列表中
      if (!this.availableWeapons.some(w => w.id === this.selectedWeapon)) {
        this.selectedWeapon = this.availableWeapons[0].id
      }
      
      console.log('可用武器:', this.availableWeapons.map(w => w.name), '解锁列表:', unlockedWeapons)
    },
    getWeaponSummary(id) {
      const w = WEAPONS[id]
      return w?.summary || ''
    },
    formatWeaponTag(tag) {
      const map = {
        melee: '近战',
        ranged: '远程',
        special: '特殊',
        balanced: '均衡',
        assassin: '刺客',
        heavy: '重型',
        'crowd-control': '控场',
        magic: '魔法',
        reach: '长距离',
        pierce: '贯穿',
        beam: '光束'
      }
      return map[tag] || tag
    },
    isCompleted(levelId) {
      return (this.playerData.completedLevels || []).includes(levelId)
    },
    selectLevel(level) {
      if (!level.unlocked) {
        alert('该关卡尚未解锁！')
        return
      }
      this.selectedLevel = level
    },
    async startLevel() {
      if (!this.selectedLevel) return
      
      console.log('开始关卡:', this.selectedLevel.id)
      
      // 保存选择的武器和技能
      try {
        await Storage.updatePlayerData({
          currentWeapon: this.selectedWeapon
        })
      } catch (error) {
        console.error('保存武器和技能失败:', error)
      }
      
      // 使用 replace 而不是 push，避免历史记录堆积
      this.$router.replace(`/game/${this.selectedLevel.id}`).catch(err => {
        console.error('路由跳转失败:', err)
      })
    },
    cancelSelection() {
      this.selectedLevel = null
    }
  }
}
</script>

<style scoped>
.level-select {
  width: 100vw;
  height: 100vh;
  background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
  padding: 2rem;
  overflow-y: auto;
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
}

.back-btn:hover {
  background: #16213e;
}

.header h2 {
  color: #ffd700;
  font-size: 2rem;
}

.player-stats {
  background: rgba(15, 52, 96, 0.5);
  padding: 1rem;
  border: 2px solid #ffd700;
  margin-bottom: 2rem;
  border-radius: 5px;
}

.stat-item {
  display: flex;
  gap: 2rem;
  color: #eee;
  font-family: 'Courier New', monospace;
}

.levels-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 1.5rem;
}

.level-card {
  background: #0f3460;
  border: 3px solid #ffd700;
  padding: 1.5rem;
  cursor: pointer;
  transition: all 0.3s;
  position: relative;
  border-radius: 5px;
}

.level-card:hover:not(.locked) {
  transform: translateY(-5px);
  box-shadow: 0 5px 20px rgba(255, 215, 0, 0.3);
}

.level-card.locked {
  opacity: 0.5;
  cursor: not-allowed;
}

.level-card.completed {
  border-color: #00ff00;
}

.level-number {
  font-size: 2rem;
  color: #ffd700;
  font-weight: bold;
  margin-bottom: 0.5rem;
}

.level-name {
  font-size: 1.2rem;
  color: #eee;
  margin-bottom: 0.5rem;
}

.level-difficulty {
  color: #ffd700;
  margin-bottom: 0.5rem;
}

.level-reward {
  color: #00ff00;
  font-size: 0.9rem;
}

.lock-overlay {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: 3rem;
}

.weapon-select-modal {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background: rgba(0, 0, 0, 0.8);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.modal-content {
  background: #1a1a2e;
  border: 3px solid #ffd700;
  padding: 2rem;
  max-width: 600px;
  max-height: 80vh;
  overflow-y: auto;
  border-radius: 10px;
}

.modal-content h3 {
  color: #ffd700;
  margin-bottom: 1.5rem;
  text-align: center;
}

.weapon-section, .skill-section {
  margin-bottom: 2rem;
}

.weapon-section h4, .skill-section h4 {
  color: #eee;
  margin-bottom: 1rem;
  border-bottom: 2px solid #ffd700;
  padding-bottom: 0.5rem;
}

.weapon-list, .skill-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.weapon-item, .skill-item {
  background: #0f3460;
  border: 2px solid #444;
  padding: 1rem;
  cursor: pointer;
  transition: all 0.3s;
}

.weapon-item:hover, .skill-item:hover {
  border-color: #ffd700;
}

.weapon-item.selected {
  border-color: #00ff00;
  background: rgba(0, 255, 0, 0.1);
}

.skill-item.active-skill {
  border-color: #00e0ff;
  background: rgba(0, 224, 255, 0.08);
}

.skill-item.passive-skill {
  border-color: #9dff7a;
  background: rgba(157, 255, 122, 0.08);
}

.skill-tag {
  font-size: 0.8rem;
  margin-left: 0.4rem;
  color: #ffd700;
}

.no-skills {
  color: #888;
  text-align: center;
  padding: 1rem 0;
  font-style: italic;
}

.weapon-name, .skill-name {
  color: #ffd700;
  font-weight: bold;
  margin-bottom: 0.3rem;
}

.weapon-stats, .skill-desc {
  color: #ccc;
  font-size: 0.9rem;
}

.weapon-bonus {
  color: #6bffb4;
  font-weight: bold;
}

.no-weapons {
  color: #888;
  text-align: center;
  padding: 1rem;
  font-style: italic;
}

.modal-buttons {
  display: flex;
  gap: 1rem;
  justify-content: center;
  margin-top: 2rem;
}

.start-btn, .cancel-btn {
  padding: 0.8rem 2rem;
  font-family: 'Courier New', monospace;
  font-size: 1rem;
  cursor: pointer;
  border: 2px solid;
  transition: all 0.3s;
}

.start-btn {
  background: #0f3460;
  color: #eee;
  border-color: #00ff00;
}

.start-btn:hover {
  background: #00ff00;
  color: #000;
}

.cancel-btn {
  background: #0f3460;
  color: #eee;
  border-color: #ff0000;
}

.cancel-btn:hover {
  background: #ff0000;
  color: #fff;
}
</style>

