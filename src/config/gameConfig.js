// 游戏配置
// 使用全屏分辨率，由Phaser Scale.RESIZE自动处理
export const GAME_CONFIG = {
  width: window.innerWidth,
  height: window.innerHeight,
  backgroundColor: 0x000000, // 设置黑色背景，避免显示默认蓝色
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: 800 },
      debug: false
    }
  }
}

// 玩家配置
export const PLAYER_CONFIG = {
  speed: 280, // 增加移动速度，从200提升到280
  jumpPower: 550, // 增加跳跃力度，使玩家能够跳到平台上
  maxHealth: 100,
  defaultAttack: 10,
  defaultDefense: 5
}

// 属性系统已删除，改为直接的基础属性加点系统

// 稀有度与随机词条
export const RARITIES = {
  COMMON: { key: 'common', label: '普通', color: '#d9d9d9', affixCount: 0, damageBonus: 0 },
  RARE: { key: 'rare', label: '稀有', color: '#4ac1ff', affixCount: 1, damageBonus: 0.05 },
  EPIC: { key: 'epic', label: '史诗', color: '#b077ff', affixCount: 2, damageBonus: 0.12 },
  LEGENDARY: { key: 'legendary', label: '传奇', color: '#ffae42', affixCount: 1, damageBonus: 0.2, legendary: true }
}

export const AFFIX_POOL = [
  {
    id: 'bleed_on_hit',
    label: '攻击使敌人流血',
    description: '命中后在2秒内额外造成30%伤害。',
    tags: ['bleed', 'melee'],
    effect: { type: 'dot', multiplier: 0.3, duration: 2000 }
  },
  {
    id: 'poison_on_hit',
    label: '攻击使敌人中毒',
    description: '在3秒内造成目标最大生命3%的毒素伤害。',
    tags: ['poison'],
    effect: { type: 'dotPercent', percent: 0.03, duration: 3000 }
  },
  {
    id: 'heal_on_kill',
    label: '击杀回复2点生命',
    description: '每击败敌人恢复少量生命。',
    tags: ['survival'],
    effect: { type: 'healOnKill', value: 2 }
  },
  {
    id: 'crit_on_full_hp',
    label: '目标满血时+35%伤害',
    description: '对满血敌人造成更高伤害。',
    tags: ['brutality', 'melee', 'ranged'],
    effect: { type: 'conditionalBonus', multiplier: 0.35, condition: 'targetFull' }
  },
  {
    id: 'rapid_cooldown',
    label: '技能冷却-20%',
    description: '战术流派最爱的辅助词条。',
    tags: ['tactics'],
    effect: { type: 'cooldown', value: -0.2 }
  },
  {
    id: 'shield_wall',
    label: '格挡成功后获得护盾',
    description: '适合盾牌或重型武器构筑。',
    tags: ['survival', 'shield'],
    effect: { type: 'shieldOnBlock', value: 20, duration: 4000 }
  },
  {
    id: 'legendary_chain',
    label: '传奇：连续命中加成',
    description: '传奇词条：在4连击后获得+50%伤害，持续3秒。',
    tags: ['legendary'],
    effect: { type: 'legendaryChain', stacks: 4, bonus: 0.5, duration: 3000 }
  }
]

// 武器类型
export const WEAPON_TYPES = {
  MELEE: 'melee',      // 近战武器
  RANGED: 'ranged',    // 远程武器
  SPECIAL: 'special'   // 特殊技能武器
}

// 武器数据
export const WEAPONS = {
  sword: {
    id: 'sword',
    name: '剑',
    type: WEAPON_TYPES.MELEE,
    damage: 15,
    damageRange: [14, 20],
    range: 50,
    cooldown: 500,
    tags: ['melee', 'bleed-ready'],
    unlocked: true
  },
  laser: {
    id: 'laser',
    name: '激光枪',
    type: WEAPON_TYPES.SPECIAL,
    damage: 25,
    damageRange: [22, 32],
    range: 500,
    cooldown: 1000,
    tags: ['ranged', 'beam'],
    unlocked: false
  },
  dagger: {
    id: 'dagger',
    name: '匕首',
    type: WEAPON_TYPES.MELEE,
    damage: 12,
    damageRange: [11, 16],
    range: 45,
    cooldown: 300,
    tags: ['melee'],
    unlocked: false
  },
  hammer: {
    id: 'hammer',
    name: '战锤',
    type: WEAPON_TYPES.MELEE,
    damage: 28,
    damageRange: [26, 36],
    range: 65,
    cooldown: 1200,
    tags: ['melee', 'heavy', 'stun'],
    unlocked: false
  },
  staff: {
    id: 'staff',
    name: '法杖',
    type: WEAPON_TYPES.RANGED,
    damage: 20,
    damageRange: [18, 28],
    range: 350,
    cooldown: 800,
    tags: ['ranged', 'magic'],
    unlocked: false
  },
  spear: {
    id: 'spear',
    name: '长矛',
    type: WEAPON_TYPES.MELEE,
    damage: 16,
    damageRange: [14, 20],
    range: 85,
    cooldown: 550,
    tags: ['melee', 'reach'],
    unlocked: false
  }
}

// 技能系统已删除

// 关卡主题（用于背景/平台/UI配色）
export const BIOMES = {
  dawnValley: {
    id: 'dawnValley',
    name: '晨曦平原',
    skyTop: 0x0b1f3a,
    skyBottom: 0x1d3559,
    farMountains: 0x12203a,
    midMountains: 0x1f314f,
    nearMountains: 0x2a4563,
    starColor: 0xffffff,
    cloudColor: 0xf0f6ff,
    moonColor: 0xf7f9ff,
    uiPanel: 0x0b1d2d,
    uiAccent: 0x6bffb4,
    uiText: '#e2f4ff',
    platform: {
      top: 0x76d26b,
      soilLight: 0x8a4f33,
      soilDark: 0x4a2815,
      detail: 0xb57a5a
    },
    decoration: {
      foliage: 0x3c9d50,
      rock: 0x8a94a6,
      floraAccent: 0x9ef4ff
    },
    soundscape: [164, 207, 233]
  },
  crystalRidge: {
    id: 'crystalRidge',
    name: '晶石山脊',
    skyTop: 0x121a2f,
    skyBottom: 0x243b62,
    farMountains: 0x0f1430,
    midMountains: 0x1a2750,
    nearMountains: 0x2d4171,
    starColor: 0xbbe1ff,
    cloudColor: 0xdbeeff,
    moonColor: 0xb3e5ff,
    uiPanel: 0x10182a,
    uiAccent: 0x5de0ff,
    uiText: '#f4fbff',
    platform: {
      top: 0x73f2ff,
      soilLight: 0x36506d,
      soilDark: 0x1b2a40,
      detail: 0x8de1f8
    },
    decoration: {
      foliage: 0x4fe0b0,
      rock: 0x6f7da8,
      floraAccent: 0xb3a0ff
    },
    soundscape: [220, 260, 320]
  },
  emberCavern: {
    id: 'emberCavern',
    name: '余烬洞窟',
    skyTop: 0x180b0b,
    skyBottom: 0x321414,
    farMountains: 0x210c0c,
    midMountains: 0x3a1610,
    nearMountains: 0x4d1f12,
    starColor: 0xffd6a3,
    cloudColor: 0x523636,
    moonColor: 0xffb347,
    uiPanel: 0x1b0b0b,
    uiAccent: 0xff7a45,
    uiText: '#ffe9d8',
    platform: {
      top: 0xffa552,
      soilLight: 0x5d1e12,
      soilDark: 0x2d0b09,
      detail: 0xffc38a
    },
    decoration: {
      foliage: 0xffc857,
      rock: 0x6d3b30,
      floraAccent: 0xff8243
    },
    soundscape: [110, 146, 196]
  }
}

// 敌人类型
export const ENEMY_TYPES = {
  NORMAL: 'normal',
  ELITE: 'elite',
  BOSS: 'boss',
  SCARAB: 'scarab', // 飞行虫类
  TANK: 'tank',     // 重装型
  GHOST: 'ghost',   // 幽灵（半透明，快速）
  SLIME: 'slime',   // 史莱姆（分裂型）
  ARCHER: 'archer'  // 弓箭手（远程攻击）
}

// 道具类型
export const ITEM_TYPES = {
  COIN: 'coin',              // 金币
  HEALTH_POTION: 'healthPotion',  // 生命药水
  WEAPON_BOX: 'weaponBox',    // 武器箱
  ATTACK_BOOST: 'attackBoost',    // 攻击力提升道具
  DEFENSE_BOOST: 'defenseBoost',  // 防御力提升道具
  SPEED_BOOST: 'speedBoost',       // 速度提升道具
  STAT_SCROLL: 'statScroll',       // 卷轴选择
  RELIC_SHARD: 'relicShard'        // 探险碎片：随机奖励
}

// 道具数据
export const ITEMS = {
  coin: {
    id: 'coin',
    name: '金币',
    type: ITEM_TYPES.COIN,
    value: 10,
    color: 0xffd700,
    glowColor: 0xffff00
  },
  healthPotion: {
    id: 'healthPotion',
    name: '生命药水',
    type: ITEM_TYPES.HEALTH_POTION,
    value: 30, // 恢复30点生命值
    color: 0xff0000,
    glowColor: 0xff6666
  },
  weaponBox: {
    id: 'weaponBox',
    name: '武器箱',
    type: ITEM_TYPES.WEAPON_BOX,
    color: 0x8b4513,
    glowColor: 0xffa500
  },
  attackBoost: {
    id: 'attackBoost',
    name: '攻击力提升',
    type: ITEM_TYPES.ATTACK_BOOST,
    value: 1.2, // 提升20%攻击力，持续30秒
    duration: 30000,
    color: 0xff4444,
    glowColor: 0xff8888
  },
  defenseBoost: {
    id: 'defenseBoost',
    name: '防御力提升',
    type: ITEM_TYPES.DEFENSE_BOOST,
    value: 1.2, // 提升20%防御力，持续30秒
    duration: 30000,
    color: 0x4444ff,
    glowColor: 0x8888ff
  },
  speedBoost: {
    id: 'speedBoost',
    name: '速度提升',
    type: ITEM_TYPES.SPEED_BOOST,
    value: 1.3, // 提升30%速度，持续20秒
    duration: 20000,
    color: 0x44ff44,
    glowColor: 0x88ff88
  },
  statScroll: {
    id: 'statScroll',
    name: '三色卷轴',
    type: ITEM_TYPES.STAT_SCROLL,
    color: 0xffff66,
    glowColor: 0xffffcc
  },
  relicShard: {
    id: 'relicShard',
    name: '遗迹碎片',
    type: ITEM_TYPES.RELIC_SHARD,
    value: 1,
    color: 0x66e0ff,
    glowColor: 0xb8ffff
  }
}

// 卷轴系统已删除

// 符文系统（核心Build系统）
export const RUNE_TYPES = {
  ATTACK: 'attack',
  DEFENSE: 'defense',
  UTILITY: 'utility'
}

export const RUNES = {
  // 攻击类符文
  blade: {
    id: 'blade',
    name: '利刃符文',
    type: RUNE_TYPES.ATTACK,
    rarity: 'common',
    description: '+10%攻击力',
    effect: { attackBonus: 0.1 }
  },
  crit: {
    id: 'crit',
    name: '暴击符文',
    type: RUNE_TYPES.ATTACK,
    rarity: 'rare',
    description: '+5%暴击率',
    effect: { critChance: 0.05 }
  },
  bleed: {
    id: 'bleed',
    name: '撕裂符文',
    type: RUNE_TYPES.ATTACK,
    rarity: 'rare',
    description: '攻击有15%几率造成流血（持续伤害）',
    effect: { bleedChance: 0.15, bleedDamage: 0.1, bleedDuration: 2000 },
    synergy: ['vampire']
  },
  vampire: {
    id: 'vampire',
    name: '吸血符文',
    type: RUNE_TYPES.ATTACK,
    rarity: 'epic',
    description: '造成伤害的3%转化为生命',
    effect: { lifesteal: 0.03 },
    synergy: ['bleed']
  },
  chainLightning: {
    id: 'chainLightning',
    name: '连锁闪电',
    type: RUNE_TYPES.ATTACK,
    rarity: 'legendary',
    description: '击败敌人时释放连锁闪电',
    effect: { chainLightning: true },
    synergy: ['crit']
  },
  // 防御类符文
  thickSkin: {
    id: 'thickSkin',
    name: '厚皮符文',
    type: RUNE_TYPES.DEFENSE,
    rarity: 'common',
    description: '+10%防御力',
    effect: { defenseBonus: 0.1 }
  },
  vitality: {
    id: 'vitality',
    name: '活力符文',
    type: RUNE_TYPES.DEFENSE,
    rarity: 'rare',
    description: '+20最大生命值',
    effect: { maxHealthBonus: 20 }
  },
  block: {
    id: 'block',
    name: '格挡符文',
    type: RUNE_TYPES.DEFENSE,
    rarity: 'epic',
    description: '10%几率完全抵挡伤害',
    effect: { blockChance: 0.1 }
  },
  regeneration: {
    id: 'regeneration',
    name: '生命再生',
    type: RUNE_TYPES.DEFENSE,
    rarity: 'legendary',
    description: '每秒恢复1点生命',
    effect: { healthRegen: 1 },
    synergy: ['thickSkin']
  },
  // 功能类符文
  swift: {
    id: 'swift',
    name: '迅捷符文',
    type: RUNE_TYPES.UTILITY,
    rarity: 'common',
    description: '+10%移动速度',
    effect: { speedBonus: 0.1 }
  },
  goldFinder: {
    id: 'goldFinder',
    name: '寻金符文',
    type: RUNE_TYPES.UTILITY,
    rarity: 'rare',
    description: '+20%金币获取',
    effect: { goldBonus: 0.2 }
  },
  lucky: {
    id: 'lucky',
    name: '幸运符文',
    type: RUNE_TYPES.UTILITY,
    rarity: 'epic',
    description: '+15%道具掉落率',
    effect: { dropRateBonus: 0.15 }
  },
  runeMaster: {
    id: 'runeMaster',
    name: '符文大师',
    type: RUNE_TYPES.UTILITY,
    rarity: 'legendary',
    description: '符文效果提升20%',
    effect: { runeEffectBonus: 0.2 }
  }
}

// 符文稀有度权重（用于奖励生成）
export const RUNE_RARITY_WEIGHTS = {
  common: { weight: 0.7, minArea: 1 },
  rare: { weight: 0.25, minArea: 1 },
  epic: { weight: 0.04, minArea: 3 },
  legendary: { weight: 0.01, minArea: 5 }
}

// 区域配置
export const AREA_CONFIG = {
  AREA_WIDTH: 640, // 每个区域640px宽
  TOTAL_AREAS: 6,  // 总共6个区域
  AREA_TYPES: {
    WARMUP: 'warmup',      // 区域1-2：热身区
    ADVANCED: 'advanced',  // 区域3-4：进阶区
    PREP: 'prep',          // 区域5：准备区（商店）
    BOSS: 'boss'           // 区域6：BOSS区
  }
}

// 敌人组合配置（按关卡和区域）
export const ENEMY_COMPOSITIONS = {
  1: { // 关卡1
    warmup: [
      { weight: 0.7, composition: { [ENEMY_TYPES.NORMAL]: 3, [ENEMY_TYPES.SLIME]: 1 } },
      { weight: 0.25, composition: { [ENEMY_TYPES.NORMAL]: 2, [ENEMY_TYPES.SCARAB]: 2, [ENEMY_TYPES.SLIME]: 1 } },
      { weight: 0.05, composition: { [ENEMY_TYPES.ELITE]: 1, [ENEMY_TYPES.SCARAB]: 3, [ENEMY_TYPES.SLIME]: 2 } }
    ],
    advanced: [
      { weight: 0.5, composition: { [ENEMY_TYPES.NORMAL]: 2, [ENEMY_TYPES.SCARAB]: 2, [ENEMY_TYPES.SLIME]: 1 } },
      { weight: 0.4, composition: { [ENEMY_TYPES.ELITE]: 1, [ENEMY_TYPES.SCARAB]: 3, [ENEMY_TYPES.SLIME]: 2 } },
      { weight: 0.1, composition: { [ENEMY_TYPES.ELITE]: 2, [ENEMY_TYPES.SCARAB]: 4, [ENEMY_TYPES.SLIME]: 2 } }
    ],
    prep: [
      { weight: 0.6, composition: { [ENEMY_TYPES.ELITE]: 1, [ENEMY_TYPES.SCARAB]: 2, [ENEMY_TYPES.SLIME]: 1 } },
      { weight: 0.4, composition: { [ENEMY_TYPES.ELITE]: 2, [ENEMY_TYPES.SCARAB]: 3, [ENEMY_TYPES.SLIME]: 2 } }
    ],
    boss: [
      { weight: 1.0, composition: { [ENEMY_TYPES.BOSS]: 1, [ENEMY_TYPES.ELITE]: 1, [ENEMY_TYPES.SCARAB]: 2 } }
    ]
  },
  2: { // 关卡2
    warmup: [
      { weight: 0.7, composition: { [ENEMY_TYPES.NORMAL]: 2, [ENEMY_TYPES.GHOST]: 2 } },
      { weight: 0.3, composition: { [ENEMY_TYPES.ELITE]: 1, [ENEMY_TYPES.GHOST]: 3, [ENEMY_TYPES.SCARAB]: 1 } }
    ],
    advanced: [
      { weight: 0.5, composition: { [ENEMY_TYPES.ELITE]: 1, [ENEMY_TYPES.GHOST]: 3, [ENEMY_TYPES.SCARAB]: 1 } },
      { weight: 0.4, composition: { [ENEMY_TYPES.ELITE]: 2, [ENEMY_TYPES.GHOST]: 2, [ENEMY_TYPES.SCARAB]: 2 } },
      { weight: 0.1, composition: { [ENEMY_TYPES.ELITE]: 2, [ENEMY_TYPES.TANK]: 1, [ENEMY_TYPES.GHOST]: 2 } }
    ],
    prep: [
      { weight: 0.6, composition: { [ENEMY_TYPES.ELITE]: 2, [ENEMY_TYPES.GHOST]: 2, [ENEMY_TYPES.SCARAB]: 1 } },
      { weight: 0.4, composition: { [ENEMY_TYPES.ELITE]: 2, [ENEMY_TYPES.TANK]: 1, [ENEMY_TYPES.GHOST]: 2 } }
    ],
    boss: [
      { weight: 1.0, composition: { [ENEMY_TYPES.BOSS]: 1, [ENEMY_TYPES.ELITE]: 2, [ENEMY_TYPES.GHOST]: 2 } }
    ]
  },
  3: { // 关卡3
    warmup: [
      { weight: 0.7, composition: { [ENEMY_TYPES.NORMAL]: 2, [ENEMY_TYPES.ARCHER]: 2 } },
      { weight: 0.3, composition: { [ENEMY_TYPES.ELITE]: 1, [ENEMY_TYPES.ARCHER]: 3, [ENEMY_TYPES.NORMAL]: 1 } }
    ],
    advanced: [
      { weight: 0.5, composition: { [ENEMY_TYPES.ELITE]: 1, [ENEMY_TYPES.TANK]: 1, [ENEMY_TYPES.ARCHER]: 3 } },
      { weight: 0.4, composition: { [ENEMY_TYPES.ELITE]: 2, [ENEMY_TYPES.TANK]: 1, [ENEMY_TYPES.ARCHER]: 2 } },
      { weight: 0.1, composition: { [ENEMY_TYPES.ELITE]: 2, [ENEMY_TYPES.TANK]: 2, [ENEMY_TYPES.ARCHER]: 2 } }
    ],
    prep: [
      { weight: 0.6, composition: { [ENEMY_TYPES.ELITE]: 2, [ENEMY_TYPES.TANK]: 1, [ENEMY_TYPES.ARCHER]: 2 } },
      { weight: 0.4, composition: { [ENEMY_TYPES.ELITE]: 2, [ENEMY_TYPES.TANK]: 2, [ENEMY_TYPES.ARCHER]: 2 } }
    ],
    boss: [
      { weight: 1.0, composition: { [ENEMY_TYPES.BOSS]: 1, [ENEMY_TYPES.ELITE]: 2, [ENEMY_TYPES.TANK]: 1, [ENEMY_TYPES.ARCHER]: 2 } }
    ]
  }
}

// 商店商品配置
export const SHOP_ITEMS = {
  // ========== 永久生效道具（价格较高） ==========
  shieldGenerator: {
    id: 'shieldGenerator',
    name: '护盾发生器',
    description: '进入关卡时获得可吸收50点伤害的护盾',
    cost: 360,
    permanent: true,
    effect: { shield: 50 }
  },
  expAmplifier: {
    id: 'expAmplifier',
    name: '经验增幅器',
    description: '获得的经验值+30%',
    cost: 300,
    permanent: true,
    effect: { expBonus: 0.30 }
  },
  piercingShot: {
    id: 'piercingShot',
    name: '穿透弹',
    description: '远程武器攻击可以穿透敌人，对一条直线上的所有敌人造成伤害（仅对远程武器生效）',
    cost: 400,
    permanent: true,
    effect: { piercing: true }
  },
  multiStrike: {
    id: 'multiStrike',
    name: '多重攻击',
    description: '每次攻击有30%概率触发额外一次攻击',
    cost: 440,
    permanent: true,
    effect: { multiStrike: 0.30 }
  },
  freezeBullet: {
    id: 'freezeBullet',
    name: '冰冻弹',
    description: '攻击有20%概率冰冻敌人2秒',
    cost: 340,
    permanent: true,
    effect: { freeze: { chance: 0.20, duration: 2000 } }
  },
  slowField: {
    id: 'slowField',
    name: '减速力场',
    description: '所有敌人移动速度-30%',
    cost: 320,
    permanent: true,
    effect: { enemySlow: 0.30 }
  },
  damageReflect: {
    id: 'damageReflect',
    name: '伤害反弹',
    description: '受到伤害时，反弹20%伤害给攻击者',
    cost: 380,
    permanent: true,
    effect: { reflectDamage: 0.20 }
  },
  explosionOnKill: {
    id: 'explosionOnKill',
    name: '范围爆炸',
    description: '击败敌人时有30%概率产生范围爆炸，对周围敌人造成伤害',
    cost: 420,
    permanent: true,
    effect: { explosionOnKill: { chance: 0.30, radius: 100, damage: 0.5 } }
  },
  lifeStealBoost: {
    id: 'lifeStealBoost',
    name: '生命窃取增强',
    description: '生命偷取效果翻倍',
    cost: 280,
    permanent: true,
    effect: { lifeStealMultiplier: 2.0 }
  },
  luckCharm: {
    id: 'luckCharm',
    name: '幸运符',
    description: '金币和经验掉落+25%',
    cost: 260,
    permanent: true,
    effect: { goldBonus: 0.25, expBonus: 0.25 }
  },
  invincibilityPotion: {
    id: 'invincibilityPotion',
    name: '无敌药水',
    description: '进入关卡后前10秒无敌',
    cost: 320,
    permanent: true,
    effect: { invincibility: 10000 }
  },
  critChain: {
    id: 'critChain',
    name: '暴击连锁',
    description: '暴击时有50%概率触发连锁暴击，对附近敌人造成伤害',
    cost: 400,
    permanent: true,
    effect: { critChain: { chance: 0.50, radius: 120, damage: 0.6 } }
  },
  doubleDamage: {
    id: 'doubleDamage',
    name: '双倍伤害',
    description: '前5次攻击造成双倍伤害',
    cost: 340,
    permanent: true,
    effect: { doubleDamage: 5 }
  },
  rangeBoost: {
    id: 'rangeBoost',
    name: '范围攻击',
    description: '攻击范围扩大50%',
    cost: 360,
    permanent: true,
    effect: { rangeMultiplier: 1.5 }
  },
  
  // ========== 只在下一局生效道具（特殊效果，价格较低） ==========
  extraGoldDrop: {
    id: 'extraGoldDrop',
    name: '金币掉落',
    description: '下一局击败敌人时有25%概率额外掉落5-15金币',
    cost: 70,
    permanent: false,
    effect: { tempExtraGoldDrop: { chance: 0.25, min: 5, max: 15 } }
  },
  expOrbDrop: {
    id: 'expOrbDrop',
    name: '经验球',
    description: '下一局击败敌人时有20%概率掉落经验球，拾取获得10-20经验',
    cost: 60,
    permanent: false,
    effect: { tempExpOrbDrop: { chance: 0.20, min: 10, max: 20 } }
  },
  lightningChain: {
    id: 'lightningChain',
    name: '闪电链',
    description: '下一局攻击有15%概率触发闪电链，对附近敌人造成伤害',
    cost: 90,
    permanent: false,
    effect: { tempLightningChain: { chance: 0.15, radius: 150, damage: 0.4 } }
  },
  killHeal: {
    id: 'killHeal',
    name: '击杀回血',
    description: '下一局击败敌人时有30%概率恢复5-15点生命值',
    cost: 85,
    permanent: false,
    effect: { tempKillHeal: { chance: 0.30, min: 5, max: 15 } }
  },
  enemySlowTemp: {
    id: 'enemySlowTemp',
    name: '减速力场（临时）',
    description: '下一局所有敌人移动速度-25%',
    cost: 75,
    permanent: false,
    effect: { tempEnemySlow: 0.25 }
  },
  damageShield: {
    id: 'damageShield',
    name: '伤害护盾',
    description: '下一局进入关卡时获得可吸收40点伤害的护盾',
    cost: 95,
    permanent: false,
    effect: { tempShield: 40 }
  }
}

// 关卡配置
// 所有关卡默认全部解锁
export const LEVELS = [
  {
    id: 1,
    name: '起始之地',
    difficulty: 1,
    description: '紧凑的多层平台，适合熟悉跳跃与战斗',
    enemyCount: 24,
    enemyTypes: [ENEMY_TYPES.NORMAL, ENEMY_TYPES.SCARAB, ENEMY_TYPES.SLIME],
    biome: 'dawnValley',
    reward: { gold: 50, exp: 100 },
    unlocked: true
  },
  {
    id: 2,
    name: '森林深处',
    difficulty: 2,
    description: '深入神秘森林，对抗快速与飞行敌人',
    enemyCount: 32,
    enemyTypes: [ENEMY_TYPES.NORMAL, ENEMY_TYPES.ELITE, ENEMY_TYPES.SCARAB, ENEMY_TYPES.GHOST],
    biome: 'crystalRidge',
    reward: { gold: 100, exp: 200 },
    unlocked: true
  },
  {
    id: 3,
    name: '黑暗洞穴',
    difficulty: 2,
    description: '多层岩洞，加入远程与重装敌人的考验',
    enemyCount: 38,
    enemyTypes: [ENEMY_TYPES.NORMAL, ENEMY_TYPES.ELITE, ENEMY_TYPES.TANK, ENEMY_TYPES.ARCHER],
    biome: 'emberCavern',
    reward: { gold: 150, exp: 300 },
    unlocked: true
  }
]

