// 区域系统管理
import { AREA_CONFIG, ENEMY_COMPOSITIONS, RUNE_RARITY_WEIGHTS, RUNES, WEAPONS } from '../../config/gameConfig'

export class AreaSystem {
  constructor(levelId) {
    this.levelId = levelId
    this.currentArea = 1
    this.areas = []
    this.areaWidth = AREA_CONFIG.AREA_WIDTH
    this.totalAreas = AREA_CONFIG.TOTAL_AREAS
    
    // 初始化所有区域
    for (let i = 1; i <= this.totalAreas; i++) {
      this.areas.push({
        id: i,
        type: this.getAreaType(i),
        cleared: false,
        enemies: [],
        startX: (i - 1) * this.areaWidth,
        endX: i * this.areaWidth,
        rewardGiven: false
      })
    }
  }
  
  getAreaType(areaId) {
    if (areaId <= 2) return AREA_CONFIG.AREA_TYPES.WARMUP
    if (areaId <= 4) return AREA_CONFIG.AREA_TYPES.ADVANCED
    if (areaId === 5) return AREA_CONFIG.AREA_TYPES.PREP
    return AREA_CONFIG.AREA_TYPES.BOSS
  }
  
  getCurrentArea() {
    return this.areas[this.currentArea - 1]
  }
  
  getAreaByX(x) {
    return this.areas.find(area => x >= area.startX && x < area.endX) || this.areas[0]
  }
  
  getEnemyComposition(areaId) {
    const area = this.areas[areaId - 1]
    if (!area) return null
    
    const compositions = ENEMY_COMPOSITIONS[this.levelId]?.[area.type]
    if (!compositions || compositions.length === 0) return null
    
    // 根据权重随机选择组合
    const roll = Math.random()
    let cumulative = 0
    for (const comp of compositions) {
      cumulative += comp.weight
      if (roll <= cumulative) {
        return comp.composition
      }
    }
    return compositions[0].composition
  }
  
  markAreaCleared(areaId) {
    const area = this.areas[areaId - 1]
    if (area) {
      area.cleared = true
    }
  }
  
  isAreaCleared(areaId) {
    const area = this.areas[areaId - 1]
    return area ? area.cleared : false
  }
  
  getNextArea() {
    if (this.currentArea < this.totalAreas) {
      this.currentArea++
      return this.areas[this.currentArea - 1]
    }
    return null
  }
  
  // 检查区域内的敌人是否全部被击败
  checkAreaEnemiesCleared(areaId, enemies) {
    const area = this.areas[areaId - 1]
    if (!area) return false
    
    const areaEnemies = enemies.filter(e => 
      e.x >= area.startX && e.x < area.endX && e.active
    )
    return areaEnemies.length === 0
  }
}

// 符文系统管理
export class RuneSystem {
  constructor() {
    this.equippedRunes = []
    this.maxSlots = 6 // 默认6个符文槽
  }
  
  equipRune(runeId) {
    const rune = RUNES[runeId]
    if (!rune) return false
    
    // 检查是否已装备
    if (this.equippedRunes.find(r => r.id === runeId)) {
      return false
    }
    
    // 检查槽位
    if (this.equippedRunes.length >= this.maxSlots) {
      return false
    }
    
    this.equippedRunes.push(rune)
    return true
  }
  
  removeRune(runeId) {
    this.equippedRunes = this.equippedRunes.filter(r => r.id !== runeId)
  }
  
  getRuneEffects() {
    const effects = {
      attackBonus: 0,
      defenseBonus: 0,
      speedBonus: 0,
      maxHealthBonus: 0,
      critChance: 0,
      lifesteal: 0,
      blockChance: 0,
      healthRegen: 0,
      goldBonus: 0,
      dropRateBonus: 0,
      runeEffectBonus: 0,
      bleedChance: 0,
      bleedDamage: 0,
      bleedDuration: 0,
      chainLightning: false
    }
    
    // 计算基础效果
    this.equippedRunes.forEach(rune => {
      if (rune.effect) {
        Object.keys(rune.effect).forEach(key => {
          if (typeof effects[key] === 'number') {
            effects[key] += rune.effect[key]
          } else if (typeof effects[key] === 'boolean') {
            effects[key] = effects[key] || rune.effect[key]
          }
        })
      }
    })
    
    // 应用符文大师加成
    if (effects.runeEffectBonus > 0) {
      Object.keys(effects).forEach(key => {
        if (typeof effects[key] === 'number' && key !== 'runeEffectBonus') {
          effects[key] *= (1 + effects.runeEffectBonus)
        }
      })
    }
    
    // 检查协同效应
    this.checkSynergies(effects)
    
    return effects
  }
  
  checkSynergies(effects) {
    const runeIds = this.equippedRunes.map(r => r.id)
    
    // 流血+吸血协同：流血伤害也能触发吸血
    if (runeIds.includes('bleed') && runeIds.includes('vampire')) {
      effects.bleedLifesteal = true
    }
    
    // 暴击+连锁闪电协同：暴击时额外触发闪电
    if (runeIds.includes('crit') && runeIds.includes('chainLightning')) {
      effects.critChainLightning = true
    }
    
    // 生命再生+厚皮协同：生命低于50%时再生效果翻倍
    if (runeIds.includes('regeneration') && runeIds.includes('thickSkin')) {
      effects.regenSynergy = true
    }
  }
  
  getPlayerStrength() {
    const effects = this.getRuneEffects()
    return (
      (this.equippedRunes.filter(r => r.type === 'attack').length * 1.2) +
      (this.equippedRunes.filter(r => r.type === 'defense').length * 1.0) +
      (this.equippedRunes.filter(r => r.type === 'utility').length * 0.8)
    )
  }
  
  // 根据区域生成随机符文
  static generateRandomRune(areaId) {
    const areaType = areaId <= 2 ? 'warmup' : areaId <= 4 ? 'advanced' : areaId === 5 ? 'prep' : 'boss'
    
    // 根据区域类型调整稀有度权重
    let weights = { ...RUNE_RARITY_WEIGHTS }
    if (areaType === 'warmup') {
      weights.common.weight = 0.8
      weights.rare.weight = 0.2
      weights.epic.weight = 0
      weights.legendary.weight = 0
    } else if (areaType === 'advanced') {
      weights.common.weight = 0.5
      weights.rare.weight = 0.4
      weights.epic.weight = 0.1
      weights.legendary.weight = 0
    } else if (areaType === 'prep' || areaType === 'boss') {
      weights.common.weight = 0.4
      weights.rare.weight = 0.4
      weights.epic.weight = 0.15
      weights.legendary.weight = 0.05
    }
    
    // 根据权重选择稀有度
    const roll = Math.random()
    let cumulative = 0
    let selectedRarity = 'common'
    for (const [rarity, config] of Object.entries(weights)) {
      cumulative += config.weight
      if (roll <= cumulative) {
        selectedRarity = rarity
        break
      }
    }
    
    // 从该稀有度的符文中随机选择
    const availableRunes = Object.values(RUNES).filter(r => r.rarity === selectedRarity)
    if (availableRunes.length === 0) {
      // 如果没有该稀有度的符文，返回普通符文
      const commonRunes = Object.values(RUNES).filter(r => r.rarity === 'common')
      return commonRunes[Math.floor(Math.random() * commonRunes.length)]
    }
    
    return availableRunes[Math.floor(Math.random() * availableRunes.length)]
  }
  
  // 生成三选一奖励选项
  static generateRewardOptions(areaId, playerStrength = 0, unlockedWeapons = []) {
    const options = []
    const roll = Math.random()
    
    // 30%概率武器奖励（如果区域是2、4、6，且有未解锁的武器）
    if (roll < 0.3 && (areaId === 2 || areaId === 4 || areaId === 6)) {
      // 尝试添加武器选项
      const allWeapons = Object.values(WEAPONS)
      const availableWeapons = allWeapons.filter(w => !unlockedWeapons.includes(w.id))
      
      if (availableWeapons.length > 0) {
        // 随机选择1-2个武器
        const weaponCount = Math.min(2, availableWeapons.length)
        const shuffled = [...availableWeapons].sort(() => Math.random() - 0.5)
        for (let i = 0; i < weaponCount && options.length < 3; i++) {
          options.push({
            type: 'weapon',
            data: shuffled[i]
          })
        }
        
        // 如果武器选项少于3个，补充符文或属性
        while (options.length < 3) {
          if (Math.random() < 0.5) {
            options.push({
              type: 'rune',
              data: RuneSystem.generateRandomRune(areaId)
            })
          } else {
            const statOptions = [
              { type: 'stat', name: '攻击力+10%', effect: { attackPercent: 0.1 } },
              { type: 'stat', name: '最大生命值+20', effect: { maxHealth: 20 } },
              { type: 'stat', name: '防御力+10%', effect: { defensePercent: 0.1 } }
            ]
            options.push(statOptions[Math.floor(Math.random() * statOptions.length)])
          }
        }
        return options.slice(0, 3)
      }
    }
    
    // 60%概率符文奖励
    if (roll < 0.6) {
      for (let i = 0; i < 3; i++) {
        options.push({
          type: 'rune',
          data: RuneSystem.generateRandomRune(areaId)
        })
      }
    } else if (roll < 0.85) {
      // 25%概率属性提升
      const statOptions = [
        { type: 'stat', name: '攻击力+10%', effect: { attackPercent: 0.1 } },
        { type: 'stat', name: '最大生命值+20', effect: { maxHealth: 20 } },
        { type: 'stat', name: '防御力+10%', effect: { defensePercent: 0.1 } },
        { type: 'stat', name: '移动速度+8%', effect: { speedPercent: 0.08 } },
        { type: 'stat', name: '攻击速度+10%', effect: { attackSpeedPercent: 0.1 } }
      ]
      
      // 随机选择3个不同的属性提升
      const selected = []
      while (selected.length < 3 && statOptions.length > 0) {
        const index = Math.floor(Math.random() * statOptions.length)
        selected.push(statOptions.splice(index, 1)[0])
      }
      options.push(...selected)
    } else {
      // 15%概率特殊奖励（混合）
      options.push({
        type: 'rune',
        data: RuneSystem.generateRandomRune(areaId)
      })
      options.push({
        type: 'stat',
        name: '攻击力+10%',
        effect: { attackPercent: 0.1 }
      })
      options.push({
        type: 'special',
        name: '金币+50',
        effect: { gold: 50 }
      })
    }
    
    return options.slice(0, 3) // 确保只有3个选项
  }
}

