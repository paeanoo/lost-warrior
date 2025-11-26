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
        <h3>选择武器和技能</h3>
        <div class="weapon-section">
          <h4>武器</h4>
          <div class="weapon-list">
            <div
              v-for="weapon in availableWeapons"
              :key="weapon.id"
              class="weapon-item"
              :class="{ selected: selectedWeapon === weapon.id }"
              @click="selectedWeapon = weapon.id"
            >
              <div class="weapon-name">{{ weapon.name }}</div>
              <div class="weapon-stats">
                伤害: {{ weapon.damage }} | 范围: {{ weapon.range }}
              </div>
            </div>
          </div>
        </div>
        <div class="skill-section">
          <h4>技能</h4>
          <div class="skill-list">
            <div
              v-for="skill in availableSkills"
              :key="skill.id"
              class="skill-item"
              :class="{ selected: selectedSkills.includes(skill.id) }"
              @click="toggleSkill(skill.id)"
            >
              <div class="skill-name">{{ skill.name }}</div>
              <div class="skill-desc">{{ skill.description }}</div>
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
import { LEVELS, WEAPONS, SKILLS } from '../config/gameConfig'

export default {
  name: 'LevelSelect',
  data() {
    return {
      playerData: {},
      levels: LEVELS,
      selectedLevel: null,
      selectedWeapon: 'sword',
      selectedSkills: ['attackBoost'],
      availableWeapons: [],
      availableSkills: []
    }
  },
  mounted() {
    this.playerData = Storage.getOrCreatePlayerData()
    this.updateUnlockedLevels()
    this.updateAvailableWeapons()
    this.updateAvailableSkills()
    this.selectedWeapon = this.playerData.currentWeapon || 'sword'
    this.selectedSkills = [...(this.playerData.selectedSkills || ['attackBoost'])]
  },
  methods: {
    goBack() {
      this.$router.push('/')
    },
    updateUnlockedLevels() {
      // 所有关卡全部解锁
      this.levels.forEach((level) => {
        level.unlocked = true
      })
    },
    updateAvailableWeapons() {
      const unlockedWeapons = this.playerData.unlockedWeapons || ['sword']
      this.availableWeapons = Object.values(WEAPONS).filter(w => 
        unlockedWeapons.includes(w.id)
      )
    },
    updateAvailableSkills() {
      const unlockedSkills = this.playerData.unlockedSkills || ['attackBoost']
      this.availableSkills = Object.values(SKILLS).filter(s => 
        unlockedSkills.includes(s.id)
      )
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
    toggleSkill(skillId) {
      const index = this.selectedSkills.indexOf(skillId)
      if (index > -1) {
        this.selectedSkills.splice(index, 1)
      } else {
        this.selectedSkills.push(skillId)
      }
    },
    async startLevel() {
      if (!this.selectedLevel) return
      
      // 保存选择的武器和技能
      await Storage.updatePlayerData({
        currentWeapon: this.selectedWeapon,
        selectedSkills: this.selectedSkills
      })
      
      this.$router.push(`/game/${this.selectedLevel.id}`)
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

.weapon-item.selected, .skill-item.selected {
  border-color: #00ff00;
  background: rgba(0, 255, 0, 0.1);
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

