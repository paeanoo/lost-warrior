// 游戏配置
// 使用全屏分辨率，由Phaser Scale.RESIZE自动处理
export const GAME_CONFIG = {
  width: window.innerWidth,
  height: window.innerHeight,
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

// 卷轴/属性体系（红/紫/绿）
export const STAT_KEYS = {
  BRUTALITY: 'brutality',   // 近战、盾牌、部分陷阱
  TACTICS: 'tactics',       // 远程、技能、陷阱
  SURVIVAL: 'survival'      // 护甲、血量、慢速重武器
}

export const STAT_CONFIG = {
  [STAT_KEYS.BRUTALITY]: {
    label: '暴虐',
    color: '#ff6b6b',
    bonusPerLevel: { damage: 0.15, health: 2 },
    description: '偏向近战武器与格斗道具，提供爆发输出。'
  },
  [STAT_KEYS.TACTICS]: {
    label: '战术',
    color: '#b077ff',
    bonusPerLevel: { skillDamage: 0.18, cooldown: -0.05 },
    description: '偏向远程武器与技能，提供持续火力和冷却缩减。'
  },
  [STAT_KEYS.SURVIVAL]: {
    label: '生存',
    color: '#6bffb4',
    bonusPerLevel: { health: 12, defense: 1 },
    description: '偏向盾牌、重武器与防御型构筑，提供生命与韧性。'
  }
}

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
    scaling: { primary: STAT_KEYS.BRUTALITY, ratio: 0.15 },
    tags: ['melee', 'bleed-ready'],
    unlocked: true
  },
  axe: {
    id: 'axe',
    name: '斧',
    type: WEAPON_TYPES.MELEE,
    damage: 20,
    damageRange: [18, 26],
    range: 60,
    cooldown: 800,
    scaling: { primary: STAT_KEYS.BRUTALITY, ratio: 0.2, secondary: { key: STAT_KEYS.SURVIVAL, ratio: 0.05 } },
    tags: ['melee', 'heavy'],
    unlocked: false
  },
  bow: {
    id: 'bow',
    name: '弓箭',
    type: WEAPON_TYPES.RANGED,
    damage: 12,
    damageRange: [10, 18],
    range: 300,
    cooldown: 600,
    scaling: { primary: STAT_KEYS.TACTICS, ratio: 0.18 },
    tags: ['ranged', 'projectile'],
    unlocked: false
  },
  staff: {
    id: 'staff',
    name: '法杖',
    type: WEAPON_TYPES.RANGED,
    damage: 18,
    damageRange: [16, 24],
    range: 400,
    cooldown: 700,
    scaling: { primary: STAT_KEYS.TACTICS, ratio: 0.2 },
    tags: ['skill', 'magic'],
    unlocked: false
  },
  bomb: {
    id: 'bomb',
    name: '炸弹',
    type: WEAPON_TYPES.SPECIAL,
    damage: 30,
    damageRange: [30, 40],
    range: 100,
    cooldown: 2000,
    scaling: { primary: STAT_KEYS.TACTICS, ratio: 0.22 },
    tags: ['skill', 'area', 'fire'],
    unlocked: false
  },
  laser: {
    id: 'laser',
    name: '激光枪',
    type: WEAPON_TYPES.SPECIAL,
    damage: 25,
    damageRange: [22, 32],
    range: 500,
    cooldown: 1000,
    scaling: { primary: STAT_KEYS.TACTICS, ratio: 0.25 },
    tags: ['ranged', 'beam'],
    unlocked: false
  },
  dagger: {
    id: 'dagger',
    name: '匕首',
    type: WEAPON_TYPES.MELEE,
    damage: 12,
    damageRange: [11, 18],
    range: 40,
    cooldown: 300,
    scaling: { primary: STAT_KEYS.BRUTALITY, ratio: 0.18 },
    tags: ['melee', 'crit'],
    unlocked: false
  },
  hammer: {
    id: 'hammer',
    name: '战锤',
    type: WEAPON_TYPES.MELEE,
    damage: 25,
    damageRange: [24, 34],
    range: 70,
    cooldown: 1000,
    scaling: { primary: STAT_KEYS.SURVIVAL, ratio: 0.18 },
    tags: ['melee', 'heavy', 'stun'],
    unlocked: false
  },
  crossbow: {
    id: 'crossbow',
    name: '弩',
    type: WEAPON_TYPES.RANGED,
    damage: 20,
    damageRange: [18, 28],
    range: 350,
    cooldown: 800,
    scaling: { primary: STAT_KEYS.TACTICS, ratio: 0.2 },
    tags: ['ranged', 'pierce'],
    unlocked: false
  },
  spear: {
    id: 'spear',
    name: '长矛',
    type: WEAPON_TYPES.MELEE,
    damage: 18,
    damageRange: [16, 22],
    range: 80,
    cooldown: 600,
    scaling: { primary: STAT_KEYS.BRUTALITY, ratio: 0.15, secondary: { key: STAT_KEYS.TACTICS, ratio: 0.05 } },
    tags: ['melee', 'reach'],
    unlocked: false
  }
}

// 技能数据
export const SKILLS = {
  attackBoost: {
    id: 'attackBoost',
    name: '攻击力提升',
    description: '增加10%攻击力',
    effect: { attack: 1.1 },
    unlocked: true
  },
  defenseBoost: {
    id: 'defenseBoost',
    name: '防御力提升',
    description: '增加10%防御力',
    effect: { defense: 1.1 },
    unlocked: false
  },
  healthRegen: {
    id: 'healthRegen',
    name: '生命恢复',
    description: '每秒恢复1点生命值',
    effect: { healthRegen: 1 },
    unlocked: false
  },
  speedBoost: {
    id: 'speedBoost',
    name: '速度提升',
    description: '增加15%移动速度',
    effect: { speed: 1.15 },
    unlocked: false
  }
}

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
  META_SOUL: 'metaSoul'            // 局外货币：灵魂碎片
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
  metaSoul: {
    id: 'metaSoul',
    name: '灵魂碎片',
    type: ITEM_TYPES.META_SOUL,
    value: 1,
    color: 0x66e0ff,
    glowColor: 0xb8ffff
  }
}

// 卷轴选择组合（用于生成二选一或三选一）
export const SCROLL_OPTION_SETS = [
  [STAT_KEYS.BRUTALITY, STAT_KEYS.TACTICS],
  [STAT_KEYS.BRUTALITY, STAT_KEYS.SURVIVAL],
  [STAT_KEYS.TACTICS, STAT_KEYS.SURVIVAL],
  [STAT_KEYS.BRUTALITY, STAT_KEYS.TACTICS, STAT_KEYS.SURVIVAL],
  [STAT_KEYS.BRUTALITY, STAT_KEYS.TACTICS],
  [STAT_KEYS.TACTICS, STAT_KEYS.SURVIVAL]
]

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
  healthRestore: {
    id: 'healthRestore',
    name: '生命恢复',
    description: '恢复30点生命值',
    cost: 50,
    effect: { health: 30 }
  },
  maxHealth: {
    id: 'maxHealth',
    name: '最大生命值+20',
    description: '永久增加20点最大生命值',
    cost: 80,
    effect: { maxHealth: 20 }
  },
  attackBoost: {
    id: 'attackBoost',
    name: '攻击力+15%',
    description: '永久增加15%攻击力',
    cost: 100,
    effect: { attackPercent: 0.15 }
  },
  randomRune: {
    id: 'randomRune',
    name: '随机符文',
    description: '获得一个随机符文',
    cost: 120,
    effect: { rune: true }
  },
  reroll: {
    id: 'reroll',
    name: '奖励重掷',
    description: '重新生成当前区域奖励选项',
    cost: 40,
    effect: { reroll: true }
  }
}

// 局外货币 & Meta升级
export const META_CURRENCY_ID = 'souls'

export const META_UPGRADES = [
  {
    id: 'start_flask',
    name: '额外治疗瓶',
    description: '开局多携带一个治疗瓶（提供50点治疗）。',
    maxLevel: 2,
    baseCost: 20,
    rewards: level => ({ extraFlask: level })
  },
  {
    id: 'loot_quality',
    name: '掉落品质提升',
    description: '提高稀有及以上武器的出现率。',
    maxLevel: 3,
    baseCost: 30,
    rewards: level => ({ rarityBias: level * 0.05 })
  },
  {
    id: 'weapon_reroll',
    name: '武器重铸',
    description: '每局允许重铸一次武器卷轴，越高级次数越多。',
    maxLevel: 3,
    baseCost: 25,
    rewards: level => ({ rerollCharges: level })
  },
  {
    id: 'banker',
    name: '金币继承',
    description: '死亡后保留部分金币（最高60%）。',
    maxLevel: 3,
    baseCost: 35,
    rewards: level => ({ goldRetention: level * 0.2 })
  }
]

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

