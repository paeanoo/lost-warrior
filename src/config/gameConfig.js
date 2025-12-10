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
      // 关闭物理调试，隐藏辅助线与碰撞框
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
  // 关卡1：起始之地 - 文明遗迹 + 暖阳
  dawnValley: {
    id: 'dawnValley',
    name: '起始之地',
    skyTop: 0x3a7bc8,      // 蓝色（天空顶部）- 调暗
    skyBottom: 0x4a90e2,   // 蓝色（天空底部）- 调暗
    farMountains: 0xb0b0b0, // 远山（中灰色）- 调暗
    midMountains: 0x909090, // 中景山（深灰色）- 调暗
    nearMountains: 0x707070, // 近山（更深灰色）- 调暗
    starColor: 0xffffff,
    cloudColor: 0xffffff,  // 白色云朵（无雾）
    moonColor: 0xfff8dc,   // 暖阳色
    fogColor: null,        // 无雾
    uiPanel: 0x2a2a2a,     // 深色UI背景，确保清晰可见
    uiAccent: 0x7a9a7a,    // 灰绿色强调 - 降低饱和度
    uiText: '#ffffff',     // 白色文字，确保清晰可见
    platform: {
      top: 0xe8e8e8,       // 浅灰色（大理石/石柱）- 降低亮度
      soilLight: 0x7a9a7a, // 草地（灰绿色）- 降低饱和度
      soilDark: 0x5a7a5a,  // 草地（深灰绿色）- 降低饱和度
      detail: 0x7a9a7a     // 灰绿色细节（草地）- 降低饱和度
    },
    decoration: {
      foliage: 0x7a9a7a,   // 灰绿色（草地）- 降低饱和度
      rock: 0xd0d0d0,       // 浅灰色（断壁残垣）- 降低亮度
      floraAccent: 0x8a9a8a // 灰绿色（草皮）- 降低饱和度
    },
    soundscape: [164, 207, 233],
    lighting: 'bright',    // 明亮的阳光，无阴影，高饱和度
    geometry: 'ruins'      // 断壁残垣，浮岛
  },
  // 关卡2：森林深处 - 巨木迷宫 + 丁达尔光
  crystalRidge: {
    id: 'crystalRidge',
    name: '森林深处',
    skyTop: 0x2a4a3a,      // 中等深度的森林绿（树冠顶部）
    skyBottom: 0x3a5a4a,   // 中等深度的森林绿（树冠底部）
    farMountains: 0x1a3a2a, // 中等深度的森林绿（背景）
    midMountains: 0x2a4a3a, // 中等深度的森林绿（中景）
    nearMountains: 0x3a5a4a, // 中等深度的森林绿（近景）
    starColor: 0xffd700,   // 金色光束
    cloudColor: 0x2d5a2d,  // 浓绿雾气
    moonColor: 0xffd700,   // 金色光束（神光）
    fogColor: 0x2d5a2d,    // 浓绿雾气
    uiPanel: 0x1a4a1a,     // 深绿色UI背景
    uiAccent: 0xffd700,    // 金色强调（光束/神光）
    uiText: '#ffffff',     // 白色文字，确保清晰可见
    platform: {
      top: 0x5d4037,       // 深木色（树干/树枝顶部）- 棕褐色，与绿色背景形成对比
      soilLight: 0x4e342e, // 深木色（树干）- 棕褐色
      soilDark: 0x3d2819,  // 更深木色 - 棕褐色
      detail: 0x228b22     // 深绿色（蘑菇/装饰）
    },
    decoration: {
      foliage: 0x228b22,   // 深绿色（树叶）
      rock: 0x5d4037,       // 深木色（树干）
      floraAccent: 0xffd700 // 金色（光束/神光）
    },
    soundscape: [220, 260, 320],
    lighting: 'filtered',  // 滤光/神光，树冠遮蔽
    geometry: 'canopy'     // 横向树枝，蘑菇平台
  },
  // 关卡3：黑暗洞穴 - 荧光矿脉 + 幽闭
  emberCavern: {
    id: 'emberCavern',
    name: '黑暗洞穴',
    skyTop: 0x1a0033,      // 深紫色（背景顶部）
    skyBottom: 0x2d0047,   // 深紫色（背景底部）
    farMountains: 0x0f001a, // 极深紫色
    midMountains: 0x1a0026, // 深紫色
    nearMountains: 0x2d0033, // 深紫色
    starColor: 0x00ffff,   // 荧光青（水晶）
    cloudColor: 0x330033,  // 深紫色（烟雾）
    moonColor: 0x00ffff,   // 荧光青（发光）
    uiPanel: 0x1a0033,     // 深紫色UI
    uiAccent: 0x00ffff,    // 荧光青强调
    uiText: '#e0ffff',
    platform: {
      top: 0x4a4a4a,       // 深灰色（粗糙岩石）
      soilLight: 0x3a3a3a, // 深灰色（岩石）
      soilDark: 0x2a2a2a,  // 极深灰色
      detail: 0x00ffff      // 荧光青（水晶/蘑菇）
    },
    decoration: {
      foliage: 0x00ffff,   // 荧光青（发光水晶）
      rock: 0x2a2a2a,       // 深灰色（粗糙岩石）
      floraAccent: 0x00ffff // 荧光青（发光点）
    },
    soundscape: [110, 146, 196],
    lighting: 'veryDark',  // 极暗，只有发光点
    geometry: 'sharp'      // 尖锐，钟乳石，不规则
  },
  // 关卡4：冰封山脊 - 极地冰原 + 强反射
  frozenRidge: {
    id: 'frozenRidge',
    name: '冰封山脊',
    skyTop: 0x7aa8d8,      // 冰蓝色（天空）- 调暗
    skyBottom: 0x5a88b8,   // 深冰蓝色（天空）- 调暗
    farMountains: 0x4a78a8, // 中冰蓝色 - 调暗
    midMountains: 0x3a6898, // 深冰蓝色 - 调暗
    nearMountains: 0x2a5888, // 更深冰蓝色 - 调暗
    starColor: 0xffffff,   // 纯白色（雪）
    cloudColor: 0xffffff,  // 纯白色（雪）
    moonColor: 0x7aa8d8,   // 冰蓝色（反射）
    uiPanel: 0x2a2a3a,     // 深色UI背景，确保清晰可见
    uiAccent: 0x00bfff,    // 亮蓝色强调
    uiText: '#ffffff',     // 白色文字，确保清晰可见
    platform: {
      top: 0xffffff,       // 纯白色（雪/冰）
      soilLight: 0xb0e0ff, // 冰蓝色（冰层）
      soilDark: 0x4682b4,  // 深冰蓝色（冰层深处）
      detail: 0x00bfff      // 亮蓝色（反射高光）
    },
    decoration: {
      foliage: 0xffffff,   // 纯白色（雪）
      rock: 0xb0e0ff,       // 冰蓝色（冰）
      floraAccent: 0x00bfff // 亮蓝色（反射）
    },
    soundscape: [200, 240, 280],
    lighting: 'bright',    // 强烈的冷白光，Bloom效果
    geometry: 'smooth'     // 光滑，三角形，斜面，半透明
  },
  // 关卡5：熔岩深渊 - 焦土核心 + 动态
  magmaDepths: {
    id: 'magmaDepths',
    name: '熔岩深渊',
    skyTop: 0x1a0000,      // 焦黑色（背景顶部）
    skyBottom: 0x2d0000,   // 深红色（背景底部）
    farMountains: 0x0f0000, // 极深黑色
    midMountains: 0x1a0000, // 焦黑色
    nearMountains: 0x2d0000, // 深红色
    starColor: 0xff4500,   // 橙红色（岩浆）
    cloudColor: 0x4a0000,  // 深红色（烟雾）
    moonColor: 0xff4500,   // 橙红色（岩浆光）
    uiPanel: 0x1a0000,     // 焦黑色UI
    uiAccent: 0xff4500,    // 橙红色强调
    uiText: '#ffe0d0',
    platform: {
      top: 0x1a1a1a,       // 焦黑色（浮石）
      soilLight: 0x2d2d2d, // 深灰色（岩石）
      soilDark: 0x0f0f0f,  // 极深黑色
      detail: 0xff4500     // 橙红色（岩浆）
    },
    decoration: {
      foliage: 0xff4500,   // 橙红色（岩浆/火星）
      rock: 0x1a1a1a,       // 焦黑色（浮石）
      floraAccent: 0xff6347 // 橙红色（火星）
    },
    soundscape: [80, 120, 160],
    lighting: 'bottomLit', // 底部光源，岩浆映照
    geometry: 'floating'   // 破碎浮石，动态
  },
  // 关卡6：机械要塞 - 工业矩阵 + 秩序
  mechanicalFortress: {
    id: 'mechanicalFortress',
    name: '机械要塞',
    skyTop: 0x2a2a2a,      // 铁灰色（背景顶部）
    skyBottom: 0x1a1a1a,   // 深灰色（背景底部）
    farMountains: 0x0f0f0f, // 极深灰色
    midMountains: 0x1a1a1a, // 深灰色
    nearMountains: 0x2a2a2a, // 铁灰色
    starColor: 0xff0000,   // 霓虹红（激光）
    cloudColor: 0x3a3a3a,  // 中灰色（烟雾）
    moonColor: 0xffd700,   // 警示黄（灯光）
    uiPanel: 0x1a1a1a,     // 深灰色UI
    uiAccent: 0xff0000,    // 霓虹红强调
    uiText: '#f0f0f0',
    platform: {
      top: 0x4a4a4a,       // 铁灰色（金属）
      soilLight: 0x3a3a3a, // 深灰色（金属）
      soilDark: 0x2a2a2a,  // 铁灰色
      detail: 0xffd700     // 警示黄（条纹）
    },
    decoration: {
      foliage: 0xff0000,   // 霓虹红（激光）
      rock: 0x4a4a4a,       // 铁灰色（金属）
      floraAccent: 0xffd700 // 警示黄（灯光）
    },
    soundscape: [150, 200, 250],
    lighting: 'artificial', // 规则的人造点光源
    geometry: 'mechanical' // 标准化，正方体，动态机械
  }
}

// 敌人类型
export const ENEMY_TYPES = {
  NORMAL: 'normal',
  ELITE: 'elite',
  BOSS: 'boss',
  BOSS_2: 'boss_2',   // 第2关独特Boss - 森林守护者
  BOSS_4: 'boss_4',   // 第4关独特Boss - 冰霜领主
  BOSS_6: 'boss_6',   // 第6关独特Boss - 机械暴君
  SCARAB: 'scarab', // 飞行虫类
  TANK: 'tank',     // 重装型
  GHOST: 'ghost',   // 幽灵（半透明，快速）
  SLIME: 'slime',   // 史莱姆（分裂型）
  ARCHER: 'archer', // 弓箭手（远程攻击）
  HUNTER: 'hunter', // 猎手（精准远程，跟踪射击）
  BOMBER: 'bomber', // 投弹手（抛物线爆炸）
  SHIELDER: 'shielder', // 盾兵（面向玩家的前盾）
  BLADE_DANCER: 'blade_dancer', // 刃舞者（近战连斩+影步）
  GROUNDBREAKER: 'groundbreaker', // 震地蛮斧（跳斩震荡波）
  VOLT_HUNTER: 'volt_hunter', // 磁暴猎手（蓄电狙击/电刃）
  SHARD_BOMBER: 'shard_bomber', // 碎晶轰炸手（分裂爆裂）
  BULWARK: 'bulwark', // 盾墙执法者（重盾压迫）
  WRAITHBLADE: 'wraithblade' // 幽刃幻影（显隐突袭）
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
  AREA_WIDTH: 1280, // 每个区域1280px宽（增加关卡长度）
  TOTAL_AREAS: 8,  // 总共8个区域（增加关卡长度）
  AREA_TYPES: {
    WARMUP: 'warmup',      // 区域1-2：热身区
    ADVANCED: 'advanced',  // 区域3-5：进阶区
    PREP: 'prep',          // 区域6-7：准备区（商店）
    BOSS: 'boss'           // 区域8：BOSS区
  }
}

// 敌人组合配置（按关卡和区域）
export const ENEMY_COMPOSITIONS = {
  1: { // 关卡1
    warmup: [
      { weight: 0.7, composition: { [ENEMY_TYPES.NORMAL]: 6, [ENEMY_TYPES.SLIME]: 2 } }, // 总≈8
      { weight: 0.25, composition: { [ENEMY_TYPES.NORMAL]: 5, [ENEMY_TYPES.SCARAB]: 3, [ENEMY_TYPES.SLIME]: 2 } }, // 总≈10
      { weight: 0.05, composition: { [ENEMY_TYPES.ELITE]: 1, [ENEMY_TYPES.SCARAB]: 4, [ENEMY_TYPES.SLIME]: 2 } } // 总≈7
    ],
    advanced: [
      { weight: 0.5, composition: { [ENEMY_TYPES.NORMAL]: 4, [ENEMY_TYPES.SCARAB]: 4, [ENEMY_TYPES.SLIME]: 2 } }, // 总≈10
      { weight: 0.4, composition: { [ENEMY_TYPES.ELITE]: 1, [ENEMY_TYPES.SCARAB]: 4, [ENEMY_TYPES.SLIME]: 3, [ENEMY_TYPES.NORMAL]: 1 } }, // 总≈9
      { weight: 0.1, composition: { [ENEMY_TYPES.ELITE]: 2, [ENEMY_TYPES.SCARAB]: 5, [ENEMY_TYPES.SLIME]: 3 } } // 总≈10
    ],
    prep: [
      { weight: 0.6, composition: { [ENEMY_TYPES.ELITE]: 2, [ENEMY_TYPES.SCARAB]: 3, [ENEMY_TYPES.SLIME]: 2, [ENEMY_TYPES.NORMAL]: 1 } }, // 总≈8
      { weight: 0.4, composition: { [ENEMY_TYPES.ELITE]: 2, [ENEMY_TYPES.SCARAB]: 5, [ENEMY_TYPES.SLIME]: 2 } } // 总≈9
    ],
    // 关卡1不再生成Boss，使用小型精英组合替代
    boss: [
      { weight: 1.0, composition: { [ENEMY_TYPES.ELITE]: 3, [ENEMY_TYPES.SCARAB]: 5 } }
    ]
  },
  2: { // 关卡2
    warmup: [
      { weight: 0.7, composition: { [ENEMY_TYPES.NORMAL]: 8, [ENEMY_TYPES.SCARAB]: 3 } }, // 总≈11
      { weight: 0.3, composition: { [ENEMY_TYPES.ELITE]: 2, [ENEMY_TYPES.SCARAB]: 8, [ENEMY_TYPES.NORMAL]: 1 } } // 总≈11
    ],
    advanced: [
      { weight: 0.5, composition: { [ENEMY_TYPES.ELITE]: 2, [ENEMY_TYPES.SCARAB]: 5, [ENEMY_TYPES.TANK]: 2, [ENEMY_TYPES.NORMAL]: 2 } }, // 总≈11
      { weight: 0.4, composition: { [ENEMY_TYPES.ELITE]: 3, [ENEMY_TYPES.SCARAB]: 5, [ENEMY_TYPES.TANK]: 2, [ENEMY_TYPES.NORMAL]: 1 } }, // 总≈11
      { weight: 0.1, composition: { [ENEMY_TYPES.ELITE]: 3, [ENEMY_TYPES.TANK]: 3, [ENEMY_TYPES.SCARAB]: 4 } } // 总≈10
    ],
    prep: [
      { weight: 0.6, composition: { [ENEMY_TYPES.ELITE]: 3, [ENEMY_TYPES.SCARAB]: 6, [ENEMY_TYPES.TANK]: 2 } }, // 总≈11
      { weight: 0.4, composition: { [ENEMY_TYPES.ELITE]: 3, [ENEMY_TYPES.TANK]: 3, [ENEMY_TYPES.SCARAB]: 4 } } // 总≈10
    ],
    boss: [
      { weight: 1.0, composition: { [ENEMY_TYPES.BOSS_2]: 1, [ENEMY_TYPES.ELITE]: 2, [ENEMY_TYPES.SCARAB]: 3 } } // 关卡2专属Boss：腐化树灵·枯木 + 少量随从
    ]
  },
  3: { // 关卡3
    warmup: [
      { weight: 0.7, composition: { [ENEMY_TYPES.NORMAL]: 6, [ENEMY_TYPES.ARCHER]: 5 } }, // 总≈11
      { weight: 0.3, composition: { [ENEMY_TYPES.ELITE]: 2, [ENEMY_TYPES.ARCHER]: 5, [ENEMY_TYPES.NORMAL]: 3 } } // 总≈10
    ],
    advanced: [
      { weight: 0.5, composition: { [ENEMY_TYPES.ELITE]: 2, [ENEMY_TYPES.TANK]: 2, [ENEMY_TYPES.ARCHER]: 5, [ENEMY_TYPES.NORMAL]: 1 } }, // 总≈10
      { weight: 0.4, composition: { [ENEMY_TYPES.ELITE]: 3, [ENEMY_TYPES.TANK]: 2, [ENEMY_TYPES.ARCHER]: 5 } }, // 总≈10
      { weight: 0.1, composition: { [ENEMY_TYPES.ELITE]: 3, [ENEMY_TYPES.TANK]: 2, [ENEMY_TYPES.ARCHER]: 5 } } // 总≈10
    ],
    prep: [
      { weight: 0.6, composition: { [ENEMY_TYPES.ELITE]: 3, [ENEMY_TYPES.TANK]: 2, [ENEMY_TYPES.ARCHER]: 5 } }, // 总≈10
      { weight: 0.4, composition: { [ENEMY_TYPES.ELITE]: 3, [ENEMY_TYPES.TANK]: 2, [ENEMY_TYPES.ARCHER]: 5 } } // 总≈10
    ],
    // 关卡3不再生成Boss，使用重装+精英组合
    boss: [
      { weight: 1.0, composition: { [ENEMY_TYPES.ELITE]: 4, [ENEMY_TYPES.TANK]: 3, [ENEMY_TYPES.ARCHER]: 3 } }
    ]
  },
  4: { // 关卡4 - 冰封山脊
    warmup: [
      { weight: 0.6, composition: { [ENEMY_TYPES.ELITE]: 3, [ENEMY_TYPES.GHOST]: 5, [ENEMY_TYPES.SCARAB]: 2 } }, // 总≈10
      { weight: 0.4, composition: { [ENEMY_TYPES.ELITE]: 3, [ENEMY_TYPES.GHOST]: 5, [ENEMY_TYPES.SCARAB]: 3 } } // 总≈11
    ],
    advanced: [
      { weight: 0.55, composition: { [ENEMY_TYPES.ELITE]: 4, [ENEMY_TYPES.GHOST]: 6, [ENEMY_TYPES.SCARAB]: 2 } }, // 总≈12
      { weight: 0.3, composition: { [ENEMY_TYPES.GHOST]: 6, [ENEMY_TYPES.SCARAB]: 5 } }, // 总≈11
      { weight: 0.15, composition: { [ENEMY_TYPES.ELITE]: 4, [ENEMY_TYPES.GHOST]: 6, [ENEMY_TYPES.SCARAB]: 1 } } // 总≈11
    ],
    prep: [
      { weight: 0.6, composition: { [ENEMY_TYPES.ELITE]: 4, [ENEMY_TYPES.GHOST]: 6, [ENEMY_TYPES.SCARAB]: 2 } }, // 总≈12
      { weight: 0.4, composition: { [ENEMY_TYPES.ELITE]: 5, [ENEMY_TYPES.GHOST]: 5 } } // 总≈10
    ],
    boss: [
      { weight: 1.0, composition: { [ENEMY_TYPES.BOSS_4]: 1, [ENEMY_TYPES.ELITE]: 3, [ENEMY_TYPES.GHOST]: 4 } } // 第4关独特Boss - 冰霜领主
    ]
  },
  5: { // 关卡5 - 熔岩深渊
    warmup: [
      { weight: 0.55, composition: { [ENEMY_TYPES.NORMAL]: 6, [ENEMY_TYPES.TANK]: 4, [ENEMY_TYPES.ELITE]: 3 } }, // 总≈13
      { weight: 0.45, composition: { [ENEMY_TYPES.NORMAL]: 5, [ENEMY_TYPES.ELITE]: 3, [ENEMY_TYPES.SLIME]: 5, [ENEMY_TYPES.TANK]: 1 } } // 总≈14
    ],
    advanced: [
      { weight: 0.5, composition: { [ENEMY_TYPES.ELITE]: 3, [ENEMY_TYPES.TANK]: 4, [ENEMY_TYPES.ARCHER]: 5 } }, // 总≈12
      { weight: 0.35, composition: { [ENEMY_TYPES.ELITE]: 4, [ENEMY_TYPES.TANK]: 4, [ENEMY_TYPES.SLIME]: 4 } }, // 总≈12
      { weight: 0.15, composition: { [ENEMY_TYPES.TANK]: 5, [ENEMY_TYPES.ELITE]: 3, [ENEMY_TYPES.ARCHER]: 4 } } // 总≈12
    ],
    prep: [
      { weight: 0.6, composition: { [ENEMY_TYPES.ELITE]: 3, [ENEMY_TYPES.TANK]: 4, [ENEMY_TYPES.ARCHER]: 5 } }, // 总≈12
      { weight: 0.4, composition: { [ENEMY_TYPES.ELITE]: 4, [ENEMY_TYPES.TANK]: 4, [ENEMY_TYPES.SLIME]: 4 } } // 总≈12
    ],
    // 关卡5不再生成Boss，使用精英+坦克组合
    boss: [
      { weight: 1.0, composition: { [ENEMY_TYPES.ELITE]: 4, [ENEMY_TYPES.TANK]: 4, [ENEMY_TYPES.ARCHER]: 2 } }
    ]
  },
  6: { // 关卡6 - 机械要塞
    warmup: [
      { weight: 0.5, composition: { [ENEMY_TYPES.ELITE]: 4, [ENEMY_TYPES.GHOST]: 5, [ENEMY_TYPES.ARCHER]: 5, [ENEMY_TYPES.NORMAL]: 2 } }, // 总≈16
      { weight: 0.5, composition: { [ENEMY_TYPES.NORMAL]: 5, [ENEMY_TYPES.ELITE]: 4, [ENEMY_TYPES.GHOST]: 5, [ENEMY_TYPES.SCARAB]: 2 } } // 总≈16
    ],
    advanced: [
      { weight: 0.45, composition: { [ENEMY_TYPES.ELITE]: 4, [ENEMY_TYPES.GHOST]: 5, [ENEMY_TYPES.TANK]: 4, [ENEMY_TYPES.ARCHER]: 4 } }, // 总≈17
      { weight: 0.35, composition: { [ENEMY_TYPES.GHOST]: 6, [ENEMY_TYPES.TANK]: 4, [ENEMY_TYPES.SCARAB]: 4 } }, // 总≈14
      { weight: 0.2, composition: { [ENEMY_TYPES.ELITE]: 5, [ENEMY_TYPES.GHOST]: 5, [ENEMY_TYPES.TANK]: 4 } } // 总≈14
    ],
    prep: [
      { weight: 0.6, composition: { [ENEMY_TYPES.ELITE]: 4, [ENEMY_TYPES.GHOST]: 5, [ENEMY_TYPES.TANK]: 4, [ENEMY_TYPES.ARCHER]: 4 } }, // 总≈17
      { weight: 0.4, composition: { [ENEMY_TYPES.ELITE]: 5, [ENEMY_TYPES.TANK]: 4, [ENEMY_TYPES.GHOST]: 5 } } // 总≈14
    ],
    boss: [
      { weight: 1.0, composition: { [ENEMY_TYPES.BOSS_6]: 1, [ENEMY_TYPES.ELITE]: 4, [ENEMY_TYPES.TANK]: 3, [ENEMY_TYPES.ARCHER]: 4 } } // 第6关独特Boss - 机械暴君
    ]
  }
}

// 商店商品配置
export const SHOP_ITEMS = {
  revivalTalisman: {
    id: 'revivalTalisman',
    name: '复活护符',
    description: '下一局死亡后自动复活一次，恢复50%生命值',
    cost: 300,
    effect: { revival: true }
  },
  shieldGenerator: {
    id: 'shieldGenerator',
    name: '护盾发生器',
    description: '下一局进入关卡时获得可吸收50点伤害的护盾',
    cost: 180,
    effect: { shield: 50 }
  },
  expAmplifier: {
    id: 'expAmplifier',
    name: '经验增幅器',
    description: '下一局获得的经验值+30%',
    cost: 150,
    effect: { expBonus: 0.30 }
  },
  piercingShot: {
    id: 'piercingShot',
    name: '穿透弹',
    description: '下一局远程武器攻击可以穿透敌人，对一条直线上的所有敌人造成伤害（仅对远程武器生效）',
    cost: 200,
    effect: { piercing: true }
  },
  multiStrike: {
    id: 'multiStrike',
    name: '多重攻击',
    description: '下一局每次攻击有30%概率触发额外一次攻击',
    cost: 220,
    effect: { multiStrike: 0.30 }
  },
  freezeBullet: {
    id: 'freezeBullet',
    name: '冰冻弹',
    description: '下一局攻击有20%概率冰冻敌人2秒',
    cost: 170,
    effect: { freeze: { chance: 0.20, duration: 2000 } }
  },
  slowField: {
    id: 'slowField',
    name: '减速力场',
    description: '下一局所有敌人移动速度-30%',
    cost: 160,
    effect: { enemySlow: 0.30 }
  },
  damageReflect: {
    id: 'damageReflect',
    name: '伤害反弹',
    description: '下一局受到伤害时，反弹20%伤害给攻击者',
    cost: 190,
    effect: { reflectDamage: 0.20 }
  },
  explosionOnKill: {
    id: 'explosionOnKill',
    name: '范围爆炸',
    description: '下一局击败敌人时有30%概率产生范围爆炸，对周围敌人造成伤害',
    cost: 210,
    effect: { explosionOnKill: { chance: 0.30, radius: 100, damage: 0.5 } }
  },
  lifeStealBoost: {
    id: 'lifeStealBoost',
    name: '生命窃取增强',
    description: '下一局生命偷取效果翻倍',
    cost: 140,
    effect: { lifeStealMultiplier: 2.0 }
  },
  luckCharm: {
    id: 'luckCharm',
    name: '幸运符',
    description: '下一局金币和经验掉落+25%',
    cost: 130,
    effect: { goldBonus: 0.25, expBonus: 0.25 }
  },
  invincibilityPotion: {
    id: 'invincibilityPotion',
    name: '无敌药水',
    description: '下一局进入关卡后前10秒无敌',
    cost: 160,
    effect: { invincibility: 10000 }
  },
  critChain: {
    id: 'critChain',
    name: '暴击连锁',
    description: '下一局暴击时有50%概率触发连锁暴击，对附近敌人造成伤害',
    cost: 200,
    effect: { critChain: { chance: 0.50, radius: 120, damage: 0.6 } }
  },
  doubleDamage: {
    id: 'doubleDamage',
    name: '双倍伤害',
    description: '下一局前5次攻击造成双倍伤害',
    cost: 170,
    effect: { doubleDamage: 5 }
  },
  rangeBoost: {
    id: 'rangeBoost',
    name: '范围攻击',
    description: '下一局攻击范围扩大50%',
    cost: 180,
    effect: { rangeMultiplier: 1.5 }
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
    enemyCount: 12,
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
    enemyCount: 15,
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
    enemyCount: 18,
    enemyTypes: [ENEMY_TYPES.NORMAL, ENEMY_TYPES.ELITE, ENEMY_TYPES.TANK, ENEMY_TYPES.ARCHER],
    biome: 'emberCavern',
    reward: { gold: 150, exp: 300 },
    unlocked: true
  },
  {
    id: 4,
    name: '冰封山脊',
    difficulty: 3,
    description: '冰雪悬崖与风暴平台，需要精确跳跃与空战',
    enemyCount: 22,
    enemyTypes: [ENEMY_TYPES.ELITE, ENEMY_TYPES.GHOST, ENEMY_TYPES.SCARAB, ENEMY_TYPES.ARCHER],
    biome: 'frozenRidge',
    reward: { gold: 180, exp: 360 },
    unlocked: true
  },
  {
    id: 5,
    name: '熔岩深渊',
    difficulty: 4,
    description: '焦土核心，破碎浮石在岩浆上浮动，充满动态挑战',
    enemyCount: 25,
    enemyTypes: [ENEMY_TYPES.ELITE, ENEMY_TYPES.TANK, ENEMY_TYPES.GHOST, ENEMY_TYPES.ARCHER],
    biome: 'magmaDepths',
    reward: { gold: 220, exp: 420 },
    unlocked: true
  },
  {
    id: 6,
    name: '机械要塞',
    difficulty: 5,
    description: '工业矩阵，标准化的机械平台与秩序化的挑战',
    enemyCount: 28,
    enemyTypes: [ENEMY_TYPES.ELITE, ENEMY_TYPES.TANK, ENEMY_TYPES.ARCHER, ENEMY_TYPES.GHOST],
    biome: 'mechanicalFortress',
    reward: { gold: 300, exp: 600 },
    unlocked: true
  }
]

