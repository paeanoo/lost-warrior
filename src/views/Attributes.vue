<template>
  <div class="attributes">
    <div class="header">
      <button @click="goBack" class="back-btn">← 返回</button>
      <h2>属性详情</h2>
    </div>
    
    <div class="attributes-container">
      <!-- 属性 -->
      <div class="attribute-section">
        <h3>属性</h3>
        <div class="attribute-grid">
          <div class="attribute-item">
            <span class="attribute-icon">❤️</span>
            <div class="attribute-info">
              <span class="attribute-name">生命值</span>
              <span class="attribute-value">{{ formatNumber(playerData.health || 100) }}</span>
            </div>
          </div>
          <div class="attribute-item">
            <span class="attribute-icon">⚔️</span>
            <div class="attribute-info">
              <span class="attribute-name">攻击力</span>
              <span class="attribute-value">{{ formatNumber(playerData.attack || 10) }}</span>
            </div>
          </div>
          <div class="attribute-item">
            <span class="attribute-icon">🛡️</span>
            <div class="attribute-info">
              <span class="attribute-name">防御力</span>
              <span class="attribute-value">{{ formatNumber(playerData.defense || 5) }}</span>
            </div>
          </div>
          <div class="attribute-item">
            <span class="attribute-icon">🏃</span>
            <div class="attribute-info">
              <span class="attribute-name">移动速度</span>
              <span class="attribute-value">{{ formatNumber(playerData.speed || 200) }}</span>
            </div>
          </div>
          <div class="attribute-item">
            <span class="attribute-icon">💥</span>
            <div class="attribute-info">
              <span class="attribute-name">暴击率</span>
              <span class="attribute-value">{{ formatNumber(critRate || 5) }}%</span>
              <span class="attribute-desc">造成暴击的概率</span>
            </div>
          </div>
          <div class="attribute-item">
            <span class="attribute-icon">🔥</span>
            <div class="attribute-info">
              <span class="attribute-name">暴击伤害</span>
              <span class="attribute-value">{{ formatNumber(critDamage || 150) }}%</span>
              <span class="attribute-desc">暴击时的伤害倍率</span>
            </div>
          </div>
          <div class="attribute-item">
            <span class="attribute-icon">⚡</span>
            <div class="attribute-info">
              <span class="attribute-name">攻击速度</span>
              <span class="attribute-value">{{ formatNumber(attackSpeed || 100) }}%</span>
              <span class="attribute-desc">攻击速度加成</span>
            </div>
          </div>
          <div class="attribute-item">
            <span class="attribute-icon">💚</span>
            <div class="attribute-info">
              <span class="attribute-name">生命恢复</span>
              <span class="attribute-value">{{ formatNumber(healthRegen || 0) }}/秒</span>
              <span class="attribute-desc">每秒恢复的生命值</span>
            </div>
          </div>
          <div class="attribute-item">
            <span class="attribute-icon">🩸</span>
            <div class="attribute-info">
              <span class="attribute-name">生命偷取</span>
              <span class="attribute-value">{{ formatNumber(lifeSteal || 0) }}%</span>
              <span class="attribute-desc">造成伤害时恢复生命</span>
            </div>
          </div>
          <div class="attribute-item">
            <span class="attribute-icon">🛡️</span>
            <div class="attribute-info">
              <span class="attribute-name">伤害减免</span>
              <span class="attribute-value">{{ formatNumber(damageReduction || 0) }}%</span>
              <span class="attribute-desc">受到的伤害减少</span>
            </div>
          </div>
          <div class="attribute-item">
            <span class="attribute-icon">⭐</span>
            <div class="attribute-info">
              <span class="attribute-name">经验值</span>
              <span class="attribute-value">{{ formatNumber(playerData.exp || 0) }}</span>
              <span class="attribute-desc">当前经验值</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 永久道具 -->
      <div v-if="activeItems.length > 0" class="attribute-section">
        <h3>🎁 道具</h3>
        <div class="items-grid">
          <div 
            v-for="item in activeItems" 
            :key="item.id"
            class="item-card"
          >
            <div class="item-header">
              <span class="item-icon">{{ item.icon }}</span>
              <span class="item-name">{{ item.name }}</span>
            </div>
            <div class="item-description">{{ item.description }}</div>
            <div v-if="item.details" class="item-details">
              <div v-for="(detail, index) in item.details" :key="index" class="item-detail">
                {{ detail }}
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 仅在本局生效的道具 -->
      <div v-if="tempActiveItems.length > 0" class="attribute-section">
        <h3>🧪 仅在本局生效的道具</h3>
        <div class="items-grid">
          <div 
            v-for="item in tempActiveItems" 
            :key="item.id"
            class="item-card"
          >
            <div class="item-header">
              <span class="item-icon">{{ item.icon }}</span>
              <span class="item-name">{{ item.name }}</span>
            </div>
            <div class="item-description">{{ item.description }}</div>
            <div v-if="item.details" class="item-details">
              <div v-for="(detail, index) in item.details" :key="index" class="item-detail">
                {{ detail }}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { Storage } from '../utils/storage'
import { SHOP_ITEMS } from '../config/gameConfig'

export default {
  name: 'Attributes',
  data() {
    return {
      playerData: {}
    }
  },
  computed: {
    critRate() {
      return this.playerData.critRate || 5
    },
    critDamage() {
      return this.playerData.critDamage || 150
    },
    healthRegen() {
      return this.playerData.healthRegen || 0
    },
    attackSpeed() {
      return this.playerData.attackSpeed || 100
    },
    lifeSteal() {
      return this.playerData.lifeSteal || 0
    },
    damageReduction() {
      return this.playerData.damageReduction || 0
    },
    activeItems() {
      // 确保 playerData 已加载
      if (!this.playerData || !this.playerData.activeItemEffects) {
        return []
      }
      
      const effects = this.playerData.activeItemEffects
      const items = []
      
      // 根据效果匹配道具
      if (effects.shield && effects.shield > 0) {
        items.push({
          id: 'shieldGenerator',
          name: '护盾发生器',
          icon: '🛡️',
          description: `进入关卡时获得可吸收${effects.shield}点伤害的护盾`,
          details: [`护盾值: ${effects.shield}`]
        })
      }
      
      if (effects.expBonus && effects.expBonus > 0) {
        items.push({
          id: 'expAmplifier',
          name: '经验增幅器',
          icon: '⭐',
          description: `获得的经验值+${(effects.expBonus * 100).toFixed(0)}%`,
          details: [`经验加成: +${(effects.expBonus * 100).toFixed(0)}%`]
        })
      }
      
      if (effects.goldBonus && effects.goldBonus > 0) {
        items.push({
          id: 'luckCharm',
          name: '幸运符',
          icon: '🍀',
          description: `金币和经验掉落+${(effects.goldBonus * 100).toFixed(0)}%`,
          details: [`金币加成: +${(effects.goldBonus * 100).toFixed(0)}%`, `经验加成: +${(effects.goldBonus * 100).toFixed(0)}%`]
        })
      }
      
      if (effects.piercing) {
        items.push({
          id: 'piercingShot',
          name: '穿透弹',
          icon: '➡️',
          description: '远程武器攻击可以穿透敌人，对一条直线上的所有敌人造成伤害（仅对远程武器生效）',
          details: ['仅对远程武器生效', '攻击可穿透敌人', '对直线上的敌人造成伤害']
        })
      }
      
      if (effects.multiStrike && effects.multiStrike > 0) {
        items.push({
          id: 'multiStrike',
          name: '多重攻击',
          icon: '⚡',
          description: `每次攻击有${(effects.multiStrike * 100).toFixed(0)}%概率触发额外一次攻击`,
          details: [`触发概率: ${(effects.multiStrike * 100).toFixed(0)}%`]
        })
      }
      
      if (effects.freeze) {
        items.push({
          id: 'freezeBullet',
          name: '冰冻弹',
          icon: '❄️',
          description: `攻击有${(effects.freeze.chance * 100).toFixed(0)}%概率冰冻敌人${(effects.freeze.duration / 1000).toFixed(0)}秒`,
          details: [`冰冻概率: ${(effects.freeze.chance * 100).toFixed(0)}%`, `持续时间: ${(effects.freeze.duration / 1000).toFixed(0)}秒`]
        })
      }
      
      if (effects.enemySlow && effects.enemySlow > 0) {
        items.push({
          id: 'slowField',
          name: '减速力场',
          icon: '🐌',
          description: `所有敌人移动速度-${(effects.enemySlow * 100).toFixed(0)}%`,
          details: [`减速效果: -${(effects.enemySlow * 100).toFixed(0)}%`]
        })
      }
      
      if (effects.reflectDamage && effects.reflectDamage > 0) {
        items.push({
          id: 'damageReflect',
          name: '伤害反弹',
          icon: '↩️',
          description: `受到伤害时，反弹${(effects.reflectDamage * 100).toFixed(0)}%伤害给攻击者`,
          details: [`反弹比例: ${(effects.reflectDamage * 100).toFixed(0)}%`]
        })
      }
      
      if (effects.explosionOnKill) {
        items.push({
          id: 'explosionOnKill',
          name: '范围爆炸',
          icon: '💥',
          description: `击败敌人时有${(effects.explosionOnKill.chance * 100).toFixed(0)}%概率产生范围爆炸`,
          details: [`触发概率: ${(effects.explosionOnKill.chance * 100).toFixed(0)}%`, `爆炸范围: ${effects.explosionOnKill.radius || 100}px`]
        })
      }
      
      if (effects.lifeStealMultiplier && effects.lifeStealMultiplier > 1) {
        items.push({
          id: 'lifeStealBoost',
          name: '生命窃取增强',
          icon: '🩸',
          description: `生命偷取效果×${effects.lifeStealMultiplier.toFixed(1)}`,
          details: [`倍率: ×${effects.lifeStealMultiplier.toFixed(1)}`]
        })
      }
      
      if (effects.invincibility && effects.invincibility > 0) {
        items.push({
          id: 'invincibilityPotion',
          name: '无敌药水',
          icon: '✨',
          description: `进入关卡后前${(effects.invincibility / 1000).toFixed(0)}秒无敌`,
          details: [`无敌时间: ${(effects.invincibility / 1000).toFixed(0)}秒`]
        })
      }
      
      if (effects.critChain) {
        items.push({
          id: 'critChain',
          name: '暴击连锁',
          icon: '🔗',
          description: `暴击时有${(effects.critChain.chance * 100).toFixed(0)}%概率触发连锁暴击`,
          details: [`触发概率: ${(effects.critChain.chance * 100).toFixed(0)}%`, `连锁范围: ${effects.critChain.radius || 120}px`]
        })
      }
      
      if (effects.doubleDamage && effects.doubleDamage > 0) {
        items.push({
          id: 'doubleDamage',
          name: '双倍伤害',
          icon: '⚔️',
          description: `前${effects.doubleDamage}次攻击造成双倍伤害`,
          details: [`剩余次数: ${effects.doubleDamage}`]
        })
      }
      
      if (effects.rangeMultiplier && effects.rangeMultiplier > 1) {
        items.push({
          id: 'rangeBoost',
          name: '范围攻击',
          icon: '📏',
          description: `攻击范围扩大${((effects.rangeMultiplier - 1) * 100).toFixed(0)}%`,
          details: [`范围加成: +${((effects.rangeMultiplier - 1) * 100).toFixed(0)}%`]
        })
      }
      
      return items
    },
    tempActiveItems() {
      // 确保 playerData 已加载
      if (!this.playerData) {
        return []
      }
      
      // 检查 tempItemEffects 是否存在且不为空
      const tempEffects = this.playerData.tempItemEffects
      
      // 如果 tempItemEffects 不存在、为 null 或为空对象，返回空数组
      if (!tempEffects || tempEffects === null || (typeof tempEffects === 'object' && Object.keys(tempEffects).length === 0)) {
        return []
      }
      
      const effects = tempEffects
      const items = []
      
      // 根据临时效果匹配道具
      if (effects.tempExtraGoldDrop) {
        items.push({
          id: 'extraGoldDrop',
          name: '金币掉落',
          icon: '💰',
          description: `击败敌人时有${(effects.tempExtraGoldDrop.chance * 100).toFixed(0)}%概率额外掉落${effects.tempExtraGoldDrop.min || 5}-${effects.tempExtraGoldDrop.max || 15}金币`,
          details: [`触发概率: ${(effects.tempExtraGoldDrop.chance * 100).toFixed(0)}%`, `金币范围: ${effects.tempExtraGoldDrop.min || 5}-${effects.tempExtraGoldDrop.max || 15}`]
        })
      }
      
      if (effects.tempExpOrbDrop) {
        items.push({
          id: 'expOrbDrop',
          name: '经验球',
          icon: '💎',
          description: `击败敌人时有${(effects.tempExpOrbDrop.chance * 100).toFixed(0)}%概率掉落经验球，拾取获得${effects.tempExpOrbDrop.min || 10}-${effects.tempExpOrbDrop.max || 20}经验`,
          details: [`触发概率: ${(effects.tempExpOrbDrop.chance * 100).toFixed(0)}%`, `经验范围: ${effects.tempExpOrbDrop.min || 10}-${effects.tempExpOrbDrop.max || 20}`]
        })
      }
      
      if (effects.tempLightningChain) {
        items.push({
          id: 'lightningChain',
          name: '闪电链',
          icon: '⚡',
          description: `攻击有${(effects.tempLightningChain.chance * 100).toFixed(0)}%概率触发闪电链，对附近敌人造成伤害`,
          details: [`触发概率: ${(effects.tempLightningChain.chance * 100).toFixed(0)}%`, `连锁范围: ${effects.tempLightningChain.radius || 150}px`]
        })
      }
      
      if (effects.tempKillHeal) {
        items.push({
          id: 'killHeal',
          name: '击杀回血',
          icon: '💚',
          description: `击败敌人时有${(effects.tempKillHeal.chance * 100).toFixed(0)}%概率恢复${effects.tempKillHeal.min || 5}-${effects.tempKillHeal.max || 15}点生命值`,
          details: [`触发概率: ${(effects.tempKillHeal.chance * 100).toFixed(0)}%`, `回血范围: ${effects.tempKillHeal.min || 5}-${effects.tempKillHeal.max || 15}`]
        })
      }
      
      if (effects.tempEnemySlow && effects.tempEnemySlow > 0) {
        items.push({
          id: 'tempEnemySlow',
          name: '减速力场（临时）',
          icon: '🐌',
          description: `所有敌人移动速度-${(effects.tempEnemySlow * 100).toFixed(0)}%`,
          details: [`减速效果: -${(effects.tempEnemySlow * 100).toFixed(0)}%`]
        })
      }
      
      if (effects.tempShield && effects.tempShield > 0) {
        items.push({
          id: 'tempShield',
          name: '伤害护盾',
          icon: '🛡️',
          description: `进入关卡时获得可吸收${effects.tempShield}点伤害的护盾`,
          details: [`护盾值: ${effects.tempShield}`]
        })
      }
      
      return items
    }
  },
  mounted() {
    this.refreshData()
  },
  methods: {
    refreshData() {
      this.playerData = Storage.getOrCreatePlayerData()
      // 确保 activeItemEffects 存在
      if (!this.playerData.activeItemEffects) {
        this.playerData.activeItemEffects = null
      }
      // 确保 tempItemEffects 存在（如果不存在则初始化为空对象）
      if (!this.playerData.tempItemEffects) {
        this.playerData.tempItemEffects = {}
      }
      // 强制触发响应式更新
      this.$forceUpdate()
      console.log('Attributes refreshData - playerData:', this.playerData)
      console.log('Attributes refreshData - tempItemEffects:', this.playerData.tempItemEffects)
      console.log('Attributes refreshData - tempActiveItems computed:', this.tempActiveItems)
    },
    formatNumber(value) {
      if (value === null || value === undefined) return '0'
      const num = Number(value)
      if (isNaN(num)) return '0'
      // 如果是整数，直接返回整数形式
      if (num % 1 === 0) return num.toString()
      // 否则最多保留两位小数
      return num.toFixed(2).replace(/\.?0+$/, '')
    },
    goBack() {
      this.$router.push('/')
    }
  }
}
</script>

<style scoped>
.attributes {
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

.attributes-container {
  max-width: 1200px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 2rem;
}

.attribute-section {
  background: rgba(15, 52, 96, 0.5);
  border: 2px solid #ffd700;
  padding: 1.5rem;
  border-radius: 10px;
}

.attribute-section h3 {
  color: #ffd700;
  margin-bottom: 1rem;
  font-size: 1.5rem;
  border-bottom: 2px solid #ffd700;
  padding-bottom: 0.5rem;
}

.attribute-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 1rem;
}

.attribute-item {
  background: rgba(22, 33, 62, 0.7);
  padding: 1.2rem;
  border-radius: 8px;
  display: flex;
  align-items: center;
  gap: 1rem;
  transition: all 0.3s;
}

.attribute-item:hover {
  background: rgba(22, 33, 62, 0.9);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(255, 215, 0, 0.2);
}

.attribute-icon {
  font-size: 2rem;
  min-width: 40px;
  text-align: center;
}

.attribute-info {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  flex: 1;
}

.attribute-name {
  color: #ffd700;
  font-size: 1.1rem;
  font-weight: bold;
}

.attribute-value {
  color: #fff;
  font-size: 1.3rem;
  font-weight: bold;
}

.attribute-desc {
  color: #aaa;
  font-size: 0.85rem;
}

/* 道具卡片 */
.items-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 1rem;
}

.item-card {
  background: rgba(22, 33, 62, 0.7);
  border: 2px solid rgba(255, 215, 0, 0.3);
  padding: 1.2rem;
  border-radius: 8px;
  transition: all 0.3s;
}

.item-card:hover {
  background: rgba(22, 33, 62, 0.9);
  border-color: rgba(255, 215, 0, 0.6);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(255, 215, 0, 0.2);
}

.item-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.8rem;
}

.item-icon {
  font-size: 1.8rem;
}

.item-name {
  color: #ffd700;
  font-size: 1.2rem;
  font-weight: bold;
}

.item-description {
  color: #eee;
  font-size: 0.95rem;
  line-height: 1.5;
  margin-bottom: 0.8rem;
}

.item-details {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  margin-top: 0.8rem;
  padding-top: 0.8rem;
  border-top: 1px solid rgba(255, 215, 0, 0.2);
}

.item-detail {
  color: #aaa;
  font-size: 0.85rem;
  padding-left: 0.5rem;
  position: relative;
}

.item-detail::before {
  content: '•';
  color: #ffd700;
  position: absolute;
  left: 0;
}
</style>





