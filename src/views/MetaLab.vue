<template>
  <div class="meta-lab">
    <div class="meta-header">
      <button class="back-btn" @click="goBack">← 返回</button>
      <div class="title-group">
        <h2>进阶实验室</h2>
        <p>使用在关卡中收集的灵魂碎片，永久强化你的冒险。</p>
      </div>
      <div class="currency-badge">灵魂碎片：{{ metaCurrency }}</div>
    </div>
    <div class="upgrade-grid">
      <div
        v-for="upgrade in upgrades"
        :key="upgrade.id"
        class="upgrade-card"
      >
        <div class="card-header">
          <h3>{{ upgrade.name }}</h3>
          <span>等级 {{ upgradeLevels[upgrade.id] || 0 }}/{{ upgrade.maxLevel }}</span>
        </div>
        <p class="desc">{{ upgrade.description }}</p>
        <p class="perk" v-if="upgradePreview(upgrade)">{{ upgradePreview(upgrade) }}</p>
        <button
          class="buy-btn"
          :disabled="!canPurchase(upgrade)"
          @click="purchaseUpgrade(upgrade)"
        >
          {{ purchaseLabel(upgrade) }}
        </button>
      </div>
    </div>
  </div>
</template>

<script>
import { META_UPGRADES } from '../config/gameConfig'
import { Storage } from '../utils/storage'

export default {
  name: 'MetaLab',
  data() {
    return {
      upgrades: META_UPGRADES,
      playerData: Storage.getOrCreatePlayerData(),
      metaCurrency: 0,
      upgradeLevels: {}
    }
  },
  mounted() {
    this.refresh()
  },
  methods: {
    refresh() {
      this.playerData = Storage.getOrCreatePlayerData()
      this.metaCurrency = this.playerData.metaCurrency || 0
      this.upgradeLevels = this.playerData.metaUpgrades || {}
    },
    goBack() {
      this.$router.push('/')
    },
    currentLevel(upgrade) {
      return this.upgradeLevels[upgrade.id] || 0
    },
    purchaseCost(upgrade) {
      const level = this.currentLevel(upgrade)
      if (level >= upgrade.maxLevel) return null
      return upgrade.baseCost * (level + 1)
    },
    canPurchase(upgrade) {
      const cost = this.purchaseCost(upgrade)
      return cost !== null && this.metaCurrency >= cost
    },
    purchaseLabel(upgrade) {
      const cost = this.purchaseCost(upgrade)
      if (cost === null) return '已满级'
      return `消耗 ${cost} 灵魂碎片`
    },
    async purchaseUpgrade(upgrade) {
      if (!this.canPurchase(upgrade)) return
      const cost = this.purchaseCost(upgrade)
      const success = await Storage.spendMetaCurrency(cost)
      if (!success) {
        return
      }
      const newLevel = this.currentLevel(upgrade) + 1
      this.upgradeLevels = {
        ...this.upgradeLevels,
        [upgrade.id]: newLevel
      }
      await Storage.updatePlayerData({
        metaUpgrades: this.upgradeLevels
      })
      this.refresh()
    },
    upgradePreview(upgrade) {
      const level = this.currentLevel(upgrade)
      if (level === 0) return '尚未解锁'
      const reward = upgrade.rewards(level)
      if (reward.extraFlask) {
        return `开局额外药瓶：${reward.extraFlask}`
      }
      if (reward.rarityBias) {
        return `稀有掉落提升 ${(reward.rarityBias * 100).toFixed(0)}%`
      }
      if (reward.rerollCharges) {
        return `武器重铸次数：${reward.rerollCharges}`
      }
      if (reward.goldRetention) {
        return `死亡保留金币 ${(reward.goldRetention * 100).toFixed(0)}%`
      }
      return ''
    }
  }
}
</script>

<style scoped>
.meta-lab {
  min-height: 100vh;
  background: linear-gradient(135deg, #080a1a 0%, #131832 100%);
  padding: 2rem;
  color: #e4f2ff;
}

.meta-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
  gap: 1rem;
  flex-wrap: wrap;
}

.back-btn {
  background: transparent;
  border: 2px solid #4ac1ff;
  color: #4ac1ff;
  padding: 0.5rem 1.5rem;
  font-size: 1rem;
  cursor: pointer;
}

.title-group h2 {
  margin: 0;
  font-size: 2.2rem;
  color: #ffffff;
}

.title-group p {
  margin: 0.25rem 0 0;
  color: #9fb4ff;
}

.currency-badge {
  background: rgba(76, 191, 255, 0.2);
  border: 1px solid #4ac1ff;
  padding: 0.75rem 1.5rem;
  border-radius: 999px;
  font-weight: bold;
}

.upgrade-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 1.5rem;
}

.upgrade-card {
  background: rgba(8, 10, 26, 0.7);
  border: 1px solid rgba(148, 197, 255, 0.3);
  border-radius: 12px;
  padding: 1.5rem;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.5rem;
}

.card-header h3 {
  margin: 0;
  color: #ffffff;
}

.desc {
  color: #aeb9ff;
  min-height: 48px;
}

.perk {
  color: #66ffd6;
  font-size: 0.9rem;
  margin-bottom: 1rem;
}

.buy-btn {
  width: 100%;
  padding: 0.75rem;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  background: linear-gradient(90deg, #00b7ff, #00ffd5);
  color: #081022;
  font-weight: bold;
  transition: transform 0.2s;
}

.buy-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.buy-btn:not(:disabled):hover {
  transform: translateY(-2px);
}
</style>

