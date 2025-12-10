// 本地存储管理（支持云端同步）
export const Storage = {
  // 保存玩家数据到本地存储
  async savePlayerData(data) {
    localStorage.setItem('playerData', JSON.stringify(data))
    // 不再调用authService.saveGameData，避免递归循环
    // 云端同步由authService单独处理
  },

  // 加载玩家数据
  loadPlayerData() {
    const data = localStorage.getItem('playerData')
    return data ? JSON.parse(data) : null
  },

  // 获取玩家数据或创建默认数据
  getOrCreatePlayerData() {
    let data = this.loadPlayerData()
    if (!data) {
      data = {
        level: 1,
        exp: 0,
        gold: 0,
        health: 100,
        attack: 10,
        defense: 5,
        speed: 200,
        // 扩展属性
        critRate: 5,        // 暴击率 (%)
        critDamage: 150,     // 暴击伤害 (%)
        healthRegen: 0,      // 生命恢复 (每秒)
        attackSpeed: 100,    // 攻击速度 (%)
        lifeSteal: 0,        // 生命偷取 (%)
        damageReduction: 0,   // 伤害减免 (%)
        unlockedWeapons: ['sword', 'dagger'],
        currentWeapon: 'sword',
        weaponLevels: {}, // 武器等级
        completedLevels: [], // 新账号没有完成的关卡
        currentLevel: 1  // 当前关卡进度，新账号从第一关开始
      }
      this.savePlayerData(data)
    } else {
      // 数据迁移：确保unlockedWeapons至少包含默认武器
      let needsUpdate = false
      if (!data.unlockedWeapons || !Array.isArray(data.unlockedWeapons)) {
        data.unlockedWeapons = ['sword', 'dagger']
        needsUpdate = true
      } else if (data.unlockedWeapons.length === 0) {
        data.unlockedWeapons = ['sword', 'dagger']
        needsUpdate = true
      } else if (data.unlockedWeapons.length === 1 && !data.unlockedWeapons.includes('dagger')) {
        // 如果只有一个武器且不是dagger，添加dagger
        if (!data.unlockedWeapons.includes('sword')) {
          data.unlockedWeapons.push('sword')
        }
        if (!data.unlockedWeapons.includes('dagger')) {
          data.unlockedWeapons.push('dagger')
        }
        needsUpdate = true
      } else if (!data.unlockedWeapons.includes('sword')) {
        // 确保至少包含sword
        data.unlockedWeapons.unshift('sword')
        needsUpdate = true
      } else if (!data.unlockedWeapons.includes('dagger')) {
        // 确保至少包含dagger
        if (!data.unlockedWeapons.includes('dagger')) {
          data.unlockedWeapons.push('dagger')
        }
        needsUpdate = true
      }
      
      // 武器迁移：crossbow 已改为 staff
      if (data.currentWeapon === 'crossbow') {
        data.currentWeapon = 'staff'
        needsUpdate = true
      }
      if (data.unlockedWeapons && data.unlockedWeapons.includes('crossbow')) {
        data.unlockedWeapons = data.unlockedWeapons.map(w => w === 'crossbow' ? 'staff' : w)
        // 去重
        data.unlockedWeapons = [...new Set(data.unlockedWeapons)]
        needsUpdate = true
      }
      if (data.weaponLevels && data.weaponLevels.crossbow) {
        data.weaponLevels.staff = data.weaponLevels.crossbow
        delete data.weaponLevels.crossbow
        needsUpdate = true
      }
      
      // 确保currentWeapon存在且有效
      if (!data.currentWeapon || !data.unlockedWeapons.includes(data.currentWeapon)) {
        data.currentWeapon = 'sword'
        needsUpdate = true
      }

      // 删除技能和属性系统相关数据
      if (data.unlockedSkills) {
        delete data.unlockedSkills
        needsUpdate = true
      }
      if (data.baseStats) {
        delete data.baseStats
        needsUpdate = true
      }
      // 确保武器等级系统存在
      if (!data.weaponLevels) {
        data.weaponLevels = {}
        needsUpdate = true
      }
      
      if (needsUpdate) {
        console.log('数据迁移：更新玩家存档')
        this.savePlayerData(data)
      }
    }
    return data
  },

  // 更新玩家数据
  async updatePlayerData(updates) {
    const data = this.getOrCreatePlayerData()
    Object.assign(data, updates)
    await this.savePlayerData(data)
    return data
  },

  saveLevelLayout(levelId, layout) {
    if (!levelId) return
    localStorage.setItem(`level_layout_${levelId}`, JSON.stringify(layout || {}))
  },

  getLevelLayout(levelId) {
    if (!levelId) return null
    const cache = localStorage.getItem(`level_layout_${levelId}`)
    if (!cache) return null
    try {
      return JSON.parse(cache)
    } catch (error) {
      console.warn('解析关卡布局失败，将其清除', error)
      localStorage.removeItem(`level_layout_${levelId}`)
      return null
    }
  },

  clearLevelLayout(levelId) {
    if (!levelId) return
    localStorage.removeItem(`level_layout_${levelId}`)
  }
}

