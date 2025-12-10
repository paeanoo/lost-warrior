<template>
  <div class="shop">
    <div class="header">
      <button @click="goBack" class="back-btn">← 返回</button>
      <h2>商店</h2>
      <div class="gold-display">💰 金币: {{ playerData.gold || 0 }}</div>
    </div>
    
    <div class="shop-container">
      <!-- 属性升级 -->
      <div class="shop-section">
        <h3>⚔️ 属性升级</h3>
        <div class="shop-grid">
          <div class="shop-item">
            <div class="shop-item-header">
              <span class="shop-item-name">❤️ 生命值</span>
              <span class="shop-item-level">当前: {{ (playerData.health || 100).toFixed(2) }}</span>
            </div>
            <p class="shop-item-desc">永久提升最大生命值 +10</p>
            <div class="upgrade-info">
              <span class="cost-label">消耗:</span>
              <span class="cost-value">{{ getUpgradeCost('health') }} 金币</span>
            </div>
            <button 
              class="buy-btn"
              :disabled="!canUpgrade('health')"
              @click="upgradeStat('health')"
            >
              升级
            </button>
          </div>
          
          <div class="shop-item">
            <div class="shop-item-header">
              <span class="shop-item-name">⚔️ 攻击力</span>
              <span class="shop-item-level">当前: {{ (playerData.attack || 10).toFixed(2) }}</span>
            </div>
            <p class="shop-item-desc">永久提升攻击力 +2</p>
            <div class="upgrade-info">
              <span class="cost-label">消耗:</span>
              <span class="cost-value">{{ getUpgradeCost('attack') }} 金币</span>
            </div>
            <button 
              class="buy-btn"
              :disabled="!canUpgrade('attack')"
              @click="upgradeStat('attack')"
            >
              升级
            </button>
          </div>
          
          <div class="shop-item">
            <div class="shop-item-header">
              <span class="shop-item-name">🛡️ 防御力</span>
              <span class="shop-item-level">当前: {{ (playerData.defense || 5).toFixed(2) }}</span>
            </div>
            <p class="shop-item-desc">永久提升防御力 +1</p>
            <div class="upgrade-info">
              <span class="cost-label">消耗:</span>
              <span class="cost-value">{{ getUpgradeCost('defense') }} 金币</span>
            </div>
            <button 
              class="buy-btn"
              :disabled="!canUpgrade('defense')"
              @click="upgradeStat('defense')"
            >
              升级
            </button>
          </div>
          
          <div class="shop-item">
            <div class="shop-item-header">
              <span class="shop-item-name">🏃 移动速度</span>
              <span class="shop-item-level">当前: {{ (playerData.speed || 200).toFixed(2) }}</span>
            </div>
            <p class="shop-item-desc">永久提升移动速度 +10</p>
            <div class="upgrade-info">
              <span class="cost-label">消耗:</span>
              <span class="cost-value">{{ getUpgradeCost('speed') }} 金币</span>
            </div>
            <button 
              class="buy-btn"
              :disabled="!canUpgrade('speed')"
              @click="upgradeStat('speed')"
            >
              升级
            </button>
          </div>
          
          <div class="shop-item">
            <div class="shop-item-header">
              <span class="shop-item-name">💥 暴击率</span>
              <span class="shop-item-level">当前: {{ (playerData.critRate || 5).toFixed(2) }}%</span>
            </div>
            <p class="shop-item-desc">提升暴击概率 +1%</p>
            <div class="upgrade-info">
              <span class="cost-label">消耗:</span>
              <span class="cost-value">{{ getUpgradeCost('critRate') }} 金币</span>
            </div>
            <button 
              class="buy-btn"
              :disabled="!canUpgrade('critRate')"
              @click="upgradeStat('critRate')"
            >
              升级
            </button>
          </div>
          
          <div class="shop-item">
            <div class="shop-item-header">
              <span class="shop-item-name">🔥 暴击伤害</span>
              <span class="shop-item-level">当前: {{ (playerData.critDamage || 150).toFixed(2) }}%</span>
            </div>
            <p class="shop-item-desc">提升暴击时的伤害倍率 +10%</p>
            <div class="upgrade-info">
              <span class="cost-label">消耗:</span>
              <span class="cost-value">{{ getUpgradeCost('critDamage') }} 金币</span>
            </div>
            <button 
              class="buy-btn"
              :disabled="!canUpgrade('critDamage')"
              @click="upgradeStat('critDamage')"
            >
              升级
            </button>
          </div>
          
          <div class="shop-item">
            <div class="shop-item-header">
              <span class="shop-item-name">💚 生命恢复</span>
              <span class="shop-item-level">当前: {{ (playerData.healthRegen || 0).toFixed(2) }}/秒</span>
            </div>
            <p class="shop-item-desc">每秒自动恢复生命值 +0.5</p>
            <div class="upgrade-info">
              <span class="cost-label">消耗:</span>
              <span class="cost-value">{{ getUpgradeCost('healthRegen') }} 金币</span>
            </div>
            <button 
              class="buy-btn"
              :disabled="!canUpgrade('healthRegen')"
              @click="upgradeStat('healthRegen')"
            >
              升级
            </button>
          </div>
          
          <div class="shop-item">
            <div class="shop-item-header">
              <span class="shop-item-name">⚡ 攻击速度</span>
              <span class="shop-item-level">当前: {{ (playerData.attackSpeed || 100).toFixed(2) }}%</span>
            </div>
            <p class="shop-item-desc">提升攻击速度 +5%</p>
            <div class="upgrade-info">
              <span class="cost-label">消耗:</span>
              <span class="cost-value">{{ getUpgradeCost('attackSpeed') }} 金币</span>
            </div>
            <button 
              class="buy-btn"
              :disabled="!canUpgrade('attackSpeed')"
              @click="upgradeStat('attackSpeed')"
            >
              升级
            </button>
          </div>
          
          <div class="shop-item">
            <div class="shop-item-header">
              <span class="shop-item-name">🩸 生命偷取</span>
              <span class="shop-item-level">当前: {{ (playerData.lifeSteal || 0).toFixed(2) }}%</span>
            </div>
            <p class="shop-item-desc">造成伤害时恢复生命 +1%</p>
            <div class="upgrade-info">
              <span class="cost-label">消耗:</span>
              <span class="cost-value">{{ getUpgradeCost('lifeSteal') }} 金币</span>
            </div>
            <button 
              class="buy-btn"
              :disabled="!canUpgrade('lifeSteal')"
              @click="upgradeStat('lifeSteal')"
            >
              升级
            </button>
          </div>
          
          <div class="shop-item">
            <div class="shop-item-header">
              <span class="shop-item-name">🛡️ 伤害减免</span>
              <span class="shop-item-level">当前: {{ (playerData.damageReduction || 0).toFixed(2) }}%</span>
            </div>
            <p class="shop-item-desc">减少受到的伤害 +1%</p>
            <div class="upgrade-info">
              <span class="cost-label">消耗:</span>
              <span class="cost-value">{{ getUpgradeCost('damageReduction') }} 金币</span>
            </div>
            <button 
              class="buy-btn"
              :disabled="!canUpgrade('damageReduction')"
              @click="upgradeStat('damageReduction')"
            >
              升级
            </button>
          </div>
        </div>
      </div>

      <!-- 武器升级 -->
      <div class="shop-section">
        <h3>🗡️ 武器升级</h3>
        <div class="shop-grid">
          <div 
            v-for="weaponId in unlockedWeapons"
            :key="weaponId"
            class="shop-item weapon-item"
          >
            <div class="shop-item-header">
              <span class="shop-item-name">{{ getWeaponName(weaponId) }}</span>
              <span class="shop-item-level">等级: {{ getWeaponLevel(weaponId) }}</span>
            </div>
            <p class="shop-item-desc">
              当前: 伤害 {{ getWeaponCurrentDamage(weaponId) }} | 范围 {{ getWeaponCurrentRange(weaponId) }}<br>
              升级后: 伤害 +2 | 范围 +5
            </p>
            <div class="upgrade-info">
              <span class="cost-label">消耗:</span>
              <span class="cost-value">{{ getWeaponUpgradeCost(weaponId) }} 金币</span>
            </div>
            <button 
              class="buy-btn"
              :disabled="!canUpgradeWeapon(weaponId)"
              @click="upgradeWeapon(weaponId)"
            >
              升级
            </button>
          </div>
          <div v-if="unlockedWeapons.length === 0" class="no-weapons">
            暂无已解锁的武器
          </div>
        </div>
      </div>

      <!-- 道具 -->
      <div class="shop-section">
        <div class="section-header">
          <h3>🎁 道具</h3>
          <button class="refresh-btn" @click="refreshOffers" :disabled="!canRefreshOffers()">
            🔄 刷新 ({{ refreshCost }} 金币)
          </button>
        </div>
        <div class="shop-grid">
          <div 
            v-for="offer in shopOffers"
            :key="offer.id"
            class="shop-item offer-item"
          >
            <div class="shop-item-header">
              <span class="shop-item-name">{{ offer.name }}</span>
              <span class="shop-item-level">{{ offer.cost }} 金币</span>
            </div>
            <p class="shop-item-desc">{{ offer.description }}</p>
            <button 
              class="buy-btn offer-btn" 
              :disabled="!canBuyOffer(offer)" 
              @click="buyOffer(offer)"
            >
              购买
            </button>
          </div>
          <div v-if="shopOffers.length === 0" class="no-offers">
            暂无道具，可稍后刷新。
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { Storage } from '../utils/storage'
import { SHOP_ITEMS, WEAPONS } from '../config/gameConfig'
import { authService } from '../services/auth'

export default {
  name: 'Shop',
  data() {
    return {
      playerData: {},
      shopOffers: [],
      refreshCost: 50
    }
  },
  computed: {
    unlockedWeapons() {
      // 确保只返回真正解锁的武器
      const unlocked = this.playerData.unlockedWeapons || ['sword', 'dagger']
      // 过滤掉不存在的武器ID
      return unlocked.filter(weaponId => WEAPONS[weaponId])
    }
  },
  mounted() {
    this.refreshData()
  },
  methods: {
    syncCloudData(updatedData) {
      try {
        if (!authService || typeof authService.saveGameData !== 'function') {
          return
        }
        const result = authService.saveGameData(updatedData)
        if (result && typeof result.then === 'function') {
          result.catch(err => console.warn('云端存档同步失败（商店）:', err?.message || err))
        }
      } catch (error) {
        console.warn('云端存档同步异常（商店）:', error?.message || error)
      }
    },
    refreshData() {
      this.playerData = Storage.getOrCreatePlayerData()
      if (this.shopOffers.length === 0) {
        this.generateShopOffers()
      }
    },
    goBack() {
      this.$router.push('/')
    },
    getUpgradeCost(statKey) {
      // 基础成本 + 当前值 * 倍数
      const baseCosts = {
        health: 50,
        attack: 50,
        defense: 50,
        speed: 60,
        critRate: 80,
        critDamage: 100,
        healthRegen: 120,
        attackSpeed: 100,
        lifeSteal: 200,
        damageReduction: 180
      }
      const currentValue = this.playerData[statKey] || (statKey === 'health' ? 100 : statKey === 'attack' ? 10 : statKey === 'defense' ? 5 : statKey === 'speed' ? 200 : statKey === 'critRate' ? 5 : statKey === 'critDamage' ? 150 : 0)
      const baseCost = baseCosts[statKey] || 100
      const multiplier = statKey === 'health' ? 0.5 : statKey === 'attack' ? 2 : statKey === 'defense' ? 1 : statKey === 'speed' ? 0.5 : statKey === 'critRate' ? 8 : statKey === 'critDamage' ? 1 : statKey === 'healthRegen' ? 12 : statKey === 'attackSpeed' ? 1 : statKey === 'lifeSteal' ? 2 : statKey === 'damageReduction' ? 1.8 : 1
      return Math.floor(baseCost + currentValue * multiplier)
    },
    canUpgrade(statKey) {
      const cost = this.getUpgradeCost(statKey)
      return (this.playerData.gold || 0) >= cost
    },
    async upgradeStat(statKey) {
      if (!this.canUpgrade(statKey)) return
      
      const cost = this.getUpgradeCost(statKey)
      const updates = {
        gold: (this.playerData.gold || 0) - cost
      }
      
      // 根据属性类型增加不同的值
      const increments = {
        health: 10,
        attack: 2,
        defense: 1,
        speed: 10,
        critRate: 1,
        critDamage: 10,
        healthRegen: 0.5,
        attackSpeed: 5,
        lifeSteal: 1,
        damageReduction: 1
      }
      
      const currentValue = this.playerData[statKey] || (statKey === 'health' ? 100 : statKey === 'attack' ? 10 : statKey === 'defense' ? 5 : statKey === 'speed' ? 200 : statKey === 'critRate' ? 5 : statKey === 'critDamage' ? 150 : 0)
      updates[statKey] = currentValue + (increments[statKey] || 1)
      
      // 更新数据（会合并到完整数据中）
      const updatedData = await Storage.updatePlayerData(updates)
      this.playerData = updatedData
      this.syncCloudData(updatedData)
      this.refreshData()
    },
    getWeaponName(weaponId) {
      return WEAPONS[weaponId]?.name || weaponId
    },
    getWeaponLevel(weaponId) {
      const weaponLevels = this.playerData.weaponLevels || {}
      return weaponLevels[weaponId] || 1
    },
    getWeaponUpgradeCost(weaponId) {
      const level = this.getWeaponLevel(weaponId)
      return 100 + (level - 1) * 50
    },
    getWeaponCurrentDamage(weaponId) {
      const weapon = WEAPONS[weaponId]
      if (!weapon) return 0
      const baseDamage = weapon.damage || 10
      const level = this.getWeaponLevel(weaponId)
      return baseDamage + (level - 1) * 2
    },
    getWeaponCurrentRange(weaponId) {
      const weapon = WEAPONS[weaponId]
      if (!weapon) return 0
      const baseRange = weapon.range || 50
      const level = this.getWeaponLevel(weaponId)
      return baseRange + (level - 1) * 5
    },
    canUpgradeWeapon(weaponId) {
      const cost = this.getWeaponUpgradeCost(weaponId)
      return (this.playerData.gold || 0) >= cost
    },
    async upgradeWeapon(weaponId) {
      if (!this.canUpgradeWeapon(weaponId)) return
      
      const cost = this.getWeaponUpgradeCost(weaponId)
      const weaponLevels = this.playerData.weaponLevels || {}
      const newLevel = (weaponLevels[weaponId] || 1) + 1
      
      const updates = {
        gold: (this.playerData.gold || 0) - cost,
        weaponLevels: {
          ...weaponLevels,
          [weaponId]: newLevel
        }
      }
      
      // 更新数据（会合并到完整数据中）
      const updatedData = await Storage.updatePlayerData(updates)
      this.playerData = updatedData
      this.syncCloudData(updatedData)
      this.refreshData()
    },
    generateShopOffers() {
      const pool = Object.values(SHOP_ITEMS)
      
      // 过滤掉已经购买过的临时道具
      // 临时道具购买后会添加到tempItemEffects中，如果tempItemEffects中有对应的效果键，说明已经购买过了
      const filteredPool = pool.filter(item => {
        // 永久道具总是可以购买
        if (item.permanent !== false) {
          return true
        }
        
        // 临时道具：检查是否已经购买过
        const tempEffects = this.playerData.tempItemEffects
        
        // tempItemEffects 不存在或为 null 时，表示当前没有临时效果，允许刷新出临时道具
        if (tempEffects === undefined || tempEffects === null) {
          return true
        }
        
        // 如果tempItemEffects是空对象{}，说明还没有购买任何临时道具，应该显示
        if (Object.keys(tempEffects).length === 0) {
          return true
        }
        
        // 如果tempItemEffects存在且有内容，检查是否有对应的效果键
        const effectKey = this.getTempEffectKey(item.effect)
        if (effectKey) {
          // 如果已经有对应的效果键，说明已经购买过了，不应该再出现
          // 如果还没有对应的效果键，说明还没有购买，应该显示
          return !(tempEffects[effectKey] !== undefined && tempEffects[effectKey] !== null)
        }
        
        // 没有对应的效果键，不应该出现
        return false
      })
      
      const shuffled = [...filteredPool].sort(() => Math.random() - 0.5)
      this.shopOffers = shuffled.slice(0, 4)
    },
    getTempEffectKey(effect) {
      // 根据effect对象找到对应的临时效果键
      if (!effect) return null
      
      const tempEffectKeys = [
        'tempExtraGoldDrop', 'tempExpOrbDrop',
        'tempLightningChain', 'tempKillHeal', 'tempEnemySlow', 'tempShield'
      ]
      
      for (const key of tempEffectKeys) {
        if (effect[key] !== undefined && effect[key] !== null) {
          return key
        }
      }
      
      return null
    },
    canBuyOffer(offer) {
      return (this.playerData.gold || 0) >= offer.cost
    },
    canRefreshOffers() {
      return (this.playerData.gold || 0) >= this.refreshCost
    },
    async refreshOffers() {
      if (!this.canRefreshOffers()) {
        return
      }
      const newGold = (this.playerData.gold || 0) - this.refreshCost
      // 更新数据（会合并到完整数据中）
      const updatedData = await Storage.updatePlayerData({ gold: newGold })
      this.playerData = updatedData
      this.syncCloudData(updatedData)
      this.generateShopOffers()
      this.refreshData()
    },
    async buyOffer(offer) {
      if (!this.canBuyOffer(offer)) {
        return
      }
      if (!offer) {
        console.error('道具数据为空')
        return
      }
      try {
        const updates = {
          gold: (this.playerData.gold || 0) - offer.cost
        }
        this.applyShopItemEffect(offer.effect || {}, updates, offer)
        console.log('购买道具 - updates:', updates)
        const updatedData = await Storage.updatePlayerData(updates)
        console.log('购买道具 - updatedData:', updatedData)
        console.log('购买道具 - updatedData.tempItemEffects:', updatedData.tempItemEffects)
        this.syncCloudData(updatedData)
        this.shopOffers = this.shopOffers.filter(item => item.id !== offer.id)
        // 更新本地 playerData，确保响应式更新
        this.playerData = updatedData
        this.$forceUpdate()
      } catch (error) {
        console.error('购买道具失败:', error)
      }
    },
    applyShopItemEffect(effect, updates, offer) {
      const notes = []
      const data = this.playerData
      // 局外购买时，heal效果应该只增加最大生命值，不直接回复生命值
      if (effect.heal) {
        const baseHealth = updates.health ?? data.health ?? 100
        updates.health = baseHealth + effect.heal
        notes.push(`最大生命 +${effect.heal}`)
      }
      if (effect.maxHealth) {
        const baseHealth = updates.health ?? data.health ?? 100
        updates.health = baseHealth + effect.maxHealth
        notes.push(`最大生命 +${effect.maxHealth}`)
      }
      if (effect.attackPercent) {
        const currentAttack = updates.attack ?? data.attack ?? 10
        updates.attack = Math.round(currentAttack * (1 + effect.attackPercent))
        notes.push('攻击力提升')
      }
      if (effect.defense) {
        updates.defense = (updates.defense ?? data.defense ?? 5) + effect.defense
        notes.push('防御力提升')
      }
      if (effect.damageReduction) {
        updates.damageReduction = (updates.damageReduction ?? data.damageReduction ?? 0) + effect.damageReduction
        notes.push('伤害减免提升')
      }
      if (effect.attackSpeedPercent) {
        updates.attackSpeed = Math.round((updates.attackSpeed ?? data.attackSpeed ?? 100) * (1 + effect.attackSpeedPercent))
        notes.push('攻击速度提升')
      }
      if (effect.speedPercent) {
        updates.speed = Math.round((updates.speed ?? data.speed ?? 200) * (1 + effect.speedPercent))
        notes.push('移动速度提升')
      }
      if (effect.critRate) {
        updates.critRate = (updates.critRate ?? data.critRate ?? 5) + effect.critRate
        notes.push(`暴击率 +${effect.critRate}%`)
      }
      if (effect.critDamage) {
        updates.critDamage = (updates.critDamage ?? data.critDamage ?? 150) + effect.critDamage
        notes.push(`暴击伤害 +${effect.critDamage}%`)
      }
      if (effect.lifeSteal) {
        updates.lifeSteal = (updates.lifeSteal ?? data.lifeSteal ?? 0) + effect.lifeSteal
        notes.push(`生命偷取 +${effect.lifeSteal}%`)
      }
      if (effect.healthRegen) {
        updates.healthRegen = (updates.healthRegen ?? data.healthRegen ?? 0) + effect.healthRegen
        notes.push(`生命恢复 +${effect.healthRegen.toFixed(1)}/秒`)
      }
      if (effect.unlockRandomWeapon) {
        const unlocked = [...(data.unlockedWeapons || [])]
        // 只考虑未解锁的武器（排除已解锁的）
        const lockedWeapons = Object.keys(WEAPONS).filter(id => !unlocked.includes(id))
        if (lockedWeapons.length > 0) {
          const newWeaponId = lockedWeapons[Math.floor(Math.random() * lockedWeapons.length)]
          unlocked.push(newWeaponId)
          updates.unlockedWeapons = unlocked
          // 如果当前没有武器或当前武器无效，自动选择新解锁的武器
          if (!data.currentWeapon || !unlocked.includes(data.currentWeapon)) {
            updates.currentWeapon = newWeaponId
          }
          notes.push(`解锁武器：${WEAPONS[newWeaponId]?.name || newWeaponId}`)
        } else {
          // 所有武器都已解锁，返还金币但不显示解锁消息
          updates.gold += 30
          notes.push('所有武器已解锁，返还30金币')
        }
      }
      if (effect.randomBoost) {
        const boosts = [
          { key: 'critRate', label: '暴击率 +2%', apply: () => updates.critRate = (updates.critRate ?? data.critRate ?? 5) + 2 },
          { key: 'critDamage', label: '暴击伤害 +15%', apply: () => updates.critDamage = (updates.critDamage ?? data.critDamage ?? 150) + 15 },
          { key: 'healthRegen', label: '生命恢复 +0.5/秒', apply: () => updates.healthRegen = (updates.healthRegen ?? data.healthRegen ?? 0) + 0.5 },
          { key: 'lifeSteal', label: '生命偷取 +1%', apply: () => updates.lifeSteal = (updates.lifeSteal ?? data.lifeSteal ?? 0) + 1 },
          { key: 'damageReduction', label: '伤害减免 +1%', apply: () => updates.damageReduction = (updates.damageReduction ?? data.damageReduction ?? 0) + 1 },
          { key: 'attackSpeed', label: '攻击速度 +5%', apply: () => updates.attackSpeed = (updates.attackSpeed ?? data.attackSpeed ?? 100) + 5 },
        ]
        const choice = boosts[Math.floor(Math.random() * boosts.length)]
        choice.apply()
        notes.push(choice.label)
      }
      
      // 判断是否为永久道具（默认永久，除非明确标记为false）
      const isPermanent = !offer || offer.permanent !== false
      
      if (isPermanent) {
        // 处理永久道具效果，合并到 activeItemEffects
        const permanentEffects = [
          'shield', 'expBonus', 'goldBonus', 'piercing', 'multiStrike',
          'freeze', 'enemySlow', 'reflectDamage', 'explosionOnKill',
          'lifeStealMultiplier', 'invincibility', 'critChain', 'doubleDamage', 'rangeMultiplier'
        ]
        
        let hasItemEffect = false
        const currentActiveEffects = data.activeItemEffects || {}
        const mergedEffects = { ...currentActiveEffects }
        
        for (const effectKey of permanentEffects) {
          if (effect[effectKey] !== undefined && effect[effectKey] !== null) {
            hasItemEffect = true
            // 合并效果：对于数值类型，如果是数组或对象则合并，否则覆盖
            if (effectKey === 'freeze' || effectKey === 'explosionOnKill' || effectKey === 'critChain') {
              // 对象类型效果，直接覆盖
              mergedEffects[effectKey] = effect[effectKey]
            } else if (effectKey === 'goldBonus' || effectKey === 'expBonus') {
              // 加成效果，累加
              mergedEffects[effectKey] = (mergedEffects[effectKey] || 0) + (effect[effectKey] || 0)
            } else if (effectKey === 'shield') {
              // 护盾值，累加
              mergedEffects[effectKey] = (mergedEffects[effectKey] || 0) + (effect[effectKey] || 0)
            } else if (effectKey === 'invincibility') {
              // 无敌时间，取较大值
              mergedEffects[effectKey] = Math.max(mergedEffects[effectKey] || 0, effect[effectKey] || 0)
            } else if (effectKey === 'doubleDamage') {
              // 双倍伤害次数，累加
              mergedEffects[effectKey] = (mergedEffects[effectKey] || 0) + (effect[effectKey] || 0)
            } else if (effectKey === 'rangeMultiplier') {
              // 范围倍率，相乘
              mergedEffects[effectKey] = (mergedEffects[effectKey] || 1) * (effect[effectKey] || 1)
            } else if (effectKey === 'lifeStealMultiplier') {
              // 生命偷取倍率，相乘
              mergedEffects[effectKey] = (mergedEffects[effectKey] || 1) * (effect[effectKey] || 1)
            } else {
              // 其他效果（如piercing, multiStrike等布尔值或数值），直接设置
              mergedEffects[effectKey] = effect[effectKey]
            }
          }
        }
        
        if (hasItemEffect) {
          updates.activeItemEffects = mergedEffects
          notes.push('道具效果已应用')
        }
      } else {
        // 处理临时道具效果，合并到 tempItemEffects
        const tempEffects = [
          'tempExtraGoldDrop', 'tempExpOrbDrop',
          'tempLightningChain', 'tempKillHeal', 'tempEnemySlow', 'tempShield'
        ]
        
        let hasTempEffect = false
        const currentTempEffects = data.tempItemEffects || {}
        const mergedTempEffects = { ...currentTempEffects }
        
        for (const effectKey of tempEffects) {
          if (effect[effectKey] !== undefined && effect[effectKey] !== null) {
            hasTempEffect = true
            // 临时效果处理
            if (effectKey === 'tempShield') {
              // 护盾值，累加
              mergedTempEffects.tempShield = (mergedTempEffects.tempShield || 0) + (effect[effectKey] || 0)
            } else if (effectKey === 'tempEnemySlow') {
              // 敌人减速，累加（最多100%）
              mergedTempEffects.tempEnemySlow = Math.min(1.0, (mergedTempEffects.tempEnemySlow || 0) + (effect[effectKey] || 0))
            } else {
              // 其他效果（对象类型），直接设置或合并
              if (typeof effect[effectKey] === 'object') {
                // 对象类型效果，合并概率（取较大值）或其他属性
                if (mergedTempEffects[effectKey]) {
                  const existing = mergedTempEffects[effectKey]
                  const newEffect = effect[effectKey]
                  mergedTempEffects[effectKey] = {
                    chance: Math.max(existing.chance || 0, newEffect.chance || 0),
                    radius: Math.max(existing.radius || 0, newEffect.radius || 0),
                    damage: Math.max(existing.damage || 0, newEffect.damage || 0),
                    min: Math.max(existing.min || 0, newEffect.min || 0),
                    max: Math.max(existing.max || 0, newEffect.max || 0)
                  }
                } else {
                  mergedTempEffects[effectKey] = { ...effect[effectKey] }
                }
              } else {
                mergedTempEffects[effectKey] = effect[effectKey]
              }
            }
          }
        }
        
        if (hasTempEffect) {
          updates.tempItemEffects = mergedTempEffects
          notes.push('已添加到下一局生效道具')
        } else {
          // 如果没有匹配的临时效果，可能是配置错误
          console.warn('临时道具没有匹配的效果:', effect, offer)
        }
      }
      
      // 如果没有任何效果被应用，返回默认消息
      if (notes.length === 0) {
        console.warn('道具购买后没有应用任何效果:', effect, offer)
        notes.push('购买成功')
      }
      
      return notes.join('，')
    }
  }
}
</script>

<style scoped>
.shop {
  min-height: 100vh;
  background: linear-gradient(135deg, #0a0e27 0%, #1a1a2e 50%, #16213e 100%);
  padding: 2rem;
  color: #eee;
  position: relative;
  width: 100%;
}

.shop::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  min-height: 100%;
  background: 
    radial-gradient(circle at 20% 50%, rgba(255, 215, 0, 0.05) 0%, transparent 50%),
    radial-gradient(circle at 80% 80%, rgba(74, 193, 255, 0.05) 0%, transparent 50%);
  pointer-events: none;
  z-index: 0;
}

.shop > * {
  position: relative;
  z-index: 1;
}

.header {
  display: flex;
  align-items: center;
  gap: 2rem;
  margin-bottom: 2.5rem;
  flex-wrap: wrap;
  background: rgba(15, 52, 96, 0.4);
  padding: 1.5rem;
  border-radius: 12px;
  border: 1px solid rgba(255, 215, 0, 0.2);
  backdrop-filter: blur(10px);
}

.back-btn {
  padding: 0.7rem 1.5rem;
  background: linear-gradient(135deg, #0f3460, #16213e);
  color: #ffd700;
  border: 2px solid #ffd700;
  cursor: pointer;
  font-family: 'Courier New', monospace;
  font-weight: bold;
  border-radius: 8px;
  transition: all 0.3s ease;
  box-shadow: 0 2px 8px rgba(255, 215, 0, 0.2);
  text-transform: uppercase;
  letter-spacing: 1px;
}

.back-btn:hover {
  background: linear-gradient(135deg, #16213e, #0f3460);
  transform: translateX(-5px) scale(1.05);
  box-shadow: 0 4px 15px rgba(255, 215, 0, 0.4);
}

.header h2 {
  color: #ffd700;
  font-size: 2.5rem;
  flex: 1;
  text-shadow: 
    0 0 10px rgba(255, 215, 0, 0.5),
    0 0 20px rgba(255, 215, 0, 0.3);
  font-weight: bold;
  letter-spacing: 2px;
}

.gold-display {
  background: linear-gradient(135deg, rgba(255, 215, 0, 0.25), rgba(255, 215, 0, 0.15));
  border: 2px solid #ffd700;
  padding: 1rem 2rem;
  border-radius: 12px;
  font-size: 1.4rem;
  font-weight: bold;
  box-shadow: 
    0 0 20px rgba(255, 215, 0, 0.4),
    inset 0 0 20px rgba(255, 215, 0, 0.1);
  text-shadow: 0 0 10px rgba(255, 215, 0, 0.8);
  animation: pulse-gold 2s ease-in-out infinite;
}

@keyframes pulse-gold {
  0%, 100% {
    box-shadow: 
      0 0 20px rgba(255, 215, 0, 0.4),
      inset 0 0 20px rgba(255, 215, 0, 0.1);
  }
  50% {
    box-shadow: 
      0 0 30px rgba(255, 215, 0, 0.6),
      inset 0 0 25px rgba(255, 215, 0, 0.15);
  }
}

.shop-container {
  max-width: 1600px;
  margin: 0 auto;
}

.shop-section {
  background: linear-gradient(135deg, rgba(15, 52, 96, 0.7), rgba(22, 33, 62, 0.7));
  border: 2px solid rgba(255, 215, 0, 0.4);
  padding: 2.5rem;
  border-radius: 16px;
  margin-bottom: 2.5rem;
  box-shadow: 
    0 8px 32px rgba(0, 0, 0, 0.6),
    inset 0 0 40px rgba(255, 215, 0, 0.05);
  backdrop-filter: blur(10px);
  transition: all 0.3s ease;
}

.shop-section:hover {
  border-color: rgba(255, 215, 0, 0.6);
  box-shadow: 
    0 12px 40px rgba(0, 0, 0, 0.7),
    inset 0 0 50px rgba(255, 215, 0, 0.08);
}

.shop-section h3 {
  color: #ffd700;
  margin-bottom: 2rem;
  font-size: 2rem;
  border-bottom: 3px solid rgba(255, 215, 0, 0.5);
  padding-bottom: 1rem;
  text-shadow: 
    0 0 10px rgba(255, 215, 0, 0.5),
    0 0 20px rgba(255, 215, 0, 0.3);
  font-weight: bold;
  letter-spacing: 1px;
  position: relative;
}

.shop-section h3::after {
  content: '';
  position: absolute;
  bottom: -3px;
  left: 0;
  width: 100px;
  height: 3px;
  background: linear-gradient(90deg, #ffd700, transparent);
  animation: shimmer 2s ease-in-out infinite;
}

@keyframes shimmer {
  0%, 100% {
    transform: translateX(0);
    opacity: 1;
  }
  50% {
    transform: translateX(200px);
    opacity: 0.5;
  }
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 3px solid rgba(255, 215, 0, 0.5);
  padding-bottom: 1rem;
  margin-bottom: 2rem;
}

.section-header h3 {
  margin-bottom: 0;
  border-bottom: none;
  padding-bottom: 0;
}

.section-header h3::after {
  display: none;
}

.refresh-btn {
  padding: 0.7rem 1.5rem;
  border: 2px solid #ffd700;
  background: linear-gradient(135deg, transparent, rgba(255, 215, 0, 0.1));
  color: #ffd700;
  border-radius: 8px;
  cursor: pointer;
  font-family: 'Courier New', monospace;
  font-weight: bold;
  transition: all 0.3s ease;
  text-transform: uppercase;
  letter-spacing: 1px;
  box-shadow: 0 2px 8px rgba(255, 215, 0, 0.2);
}

.refresh-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
  box-shadow: none;
}

.refresh-btn:hover:not(:disabled) {
  background: linear-gradient(135deg, #ffd700, #ffed4e);
  color: #1a1a2e;
  transform: scale(1.08) rotate(5deg);
  box-shadow: 0 4px 15px rgba(255, 215, 0, 0.5);
}

.shop-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
  gap: 2rem;
}

.shop-item {
  background: linear-gradient(135deg, rgba(22, 33, 62, 0.95), rgba(15, 52, 96, 0.95));
  padding: 2rem;
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  gap: 1.2rem;
  border: 2px solid rgba(255, 215, 0, 0.3);
  transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  overflow: hidden;
}

.shop-item::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 215, 0, 0.1), transparent);
  transition: left 0.5s;
}

.shop-item:hover::before {
  left: 100%;
}

.shop-item:hover {
  border-color: #ffd700;
  transform: translateY(-5px) scale(1.02);
  box-shadow: 
    0 10px 30px rgba(255, 215, 0, 0.4),
    inset 0 0 30px rgba(255, 215, 0, 0.1);
}

.weapon-item {
  border-left: 5px solid #4ac1ff;
  background: linear-gradient(135deg, rgba(22, 33, 62, 0.95), rgba(74, 193, 255, 0.1));
}

.weapon-item:hover {
  border-left-color: #6bd4ff;
  box-shadow: 
    0 10px 30px rgba(74, 193, 255, 0.4),
    inset 0 0 30px rgba(74, 193, 255, 0.1);
}

.offer-item {
  border-left: 5px solid #b077ff;
  background: linear-gradient(135deg, rgba(22, 33, 62, 0.95), rgba(176, 119, 255, 0.1));
}

.offer-item:hover {
  border-left-color: #c99aff;
  box-shadow: 
    0 10px 30px rgba(176, 119, 255, 0.4),
    inset 0 0 30px rgba(176, 119, 255, 0.1);
}

.shop-item-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
}

.shop-item-name {
  color: #ffd700;
  font-size: 1.4rem;
  font-weight: bold;
  text-shadow: 0 0 8px rgba(255, 215, 0, 0.5);
  flex: 1;
}

.shop-item-level {
  color: #aaa;
  font-size: 1rem;
  background: rgba(0, 0, 0, 0.4);
  padding: 0.5rem 1rem;
  border-radius: 6px;
  border: 1px solid rgba(255, 215, 0, 0.2);
  white-space: nowrap;
}

.shop-item-desc {
  color: #ddd;
  font-size: 1rem;
  min-height: 50px;
  line-height: 1.6;
  padding: 0.5rem 0;
}

.upgrade-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem;
  background: rgba(0, 0, 0, 0.3);
  border-radius: 8px;
  border: 1px solid rgba(255, 215, 0, 0.2);
}

.cost-label {
  color: #bbb;
  font-size: 1rem;
  font-weight: 500;
}

.cost-value {
  color: #ffd700;
  font-weight: bold;
  font-size: 1.3rem;
  text-shadow: 0 0 10px rgba(255, 215, 0, 0.6);
}

.no-offers, .no-weapons {
  grid-column: 1 / -1;
  text-align: center;
  color: #aaa;
  font-style: italic;
  padding: 3rem;
  font-size: 1.2rem;
}

.buy-btn {
  padding: 1rem 1.5rem;
  background: linear-gradient(135deg, #00ff00, #00cc00);
  color: #000;
  border: none;
  border-radius: 8px;
  font-weight: bold;
  font-size: 1.1rem;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 
    0 4px 15px rgba(0, 255, 0, 0.4),
    inset 0 0 20px rgba(255, 255, 255, 0.2);
  text-transform: uppercase;
  letter-spacing: 1px;
  position: relative;
  overflow: hidden;
}

.buy-btn::before {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  width: 0;
  height: 0;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.3);
  transform: translate(-50%, -50%);
  transition: width 0.6s, height 0.6s;
}

.buy-btn:hover:not(:disabled)::before {
  width: 300px;
  height: 300px;
}

.buy-btn:hover:not(:disabled) {
  transform: translateY(-3px) scale(1.05);
  box-shadow: 
    0 6px 20px rgba(0, 255, 0, 0.6),
    inset 0 0 25px rgba(255, 255, 255, 0.3);
}

.buy-btn:active:not(:disabled) {
  transform: translateY(-1px) scale(1.02);
}

.buy-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  background: #555;
  box-shadow: none;
}

.offer-btn {
  background: linear-gradient(135deg, #b077ff, #8b5cf6);
  box-shadow: 
    0 4px 15px rgba(176, 119, 255, 0.4),
    inset 0 0 20px rgba(255, 255, 255, 0.2);
}

.offer-btn:hover:not(:disabled) {
  box-shadow: 
    0 6px 20px rgba(176, 119, 255, 0.6),
    inset 0 0 25px rgba(255, 255, 255, 0.3);
}

@media (max-width: 768px) {
  .shop {
    padding: 1rem;
  }
  
  .shop-grid {
    grid-template-columns: 1fr;
    gap: 1.5rem;
  }
  
  .header {
    flex-direction: column;
    align-items: flex-start;
    gap: 1rem;
    padding: 1rem;
  }
  
  .header h2 {
    font-size: 1.8rem;
  }
  
  .section-header {
    flex-direction: column;
    gap: 1rem;
    align-items: flex-start;
  }
  
  .shop-section {
    padding: 1.5rem;
  }
  
  .shop-item {
    padding: 1.5rem;
  }
}
</style>
