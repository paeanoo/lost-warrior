import { authService } from '../services/auth'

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
        unlockedWeapons: ['sword', 'dagger'],
        unlockedSkills: ['attackBoost'],
        currentWeapon: 'sword',
        selectedSkills: ['attackBoost'],
        completedLevels: [],
        currentLevel: 1,  // 当前关卡进度
        baseStats: {
          brutality: 1,
          tactics: 1,
          survival: 1
        },
        metaUpgrades: {},
        metaCurrency: 0
      }
      this.savePlayerData(data)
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

  async addMetaCurrency(amount = 0) {
    const data = this.getOrCreatePlayerData()
    data.metaCurrency = Math.max(0, (data.metaCurrency || 0) + amount)
    await this.savePlayerData(data)
    return data.metaCurrency
  },

  async spendMetaCurrency(cost = 0) {
    const data = this.getOrCreatePlayerData()
    if ((data.metaCurrency || 0) < cost) {
      return false
    }
    data.metaCurrency -= cost
    await this.savePlayerData(data)
    return true
  }
}

