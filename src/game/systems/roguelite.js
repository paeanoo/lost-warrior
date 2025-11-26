import {
  WEAPONS,
  RARITIES,
  AFFIX_POOL,
  STAT_KEYS,
  STAT_CONFIG,
  META_UPGRADES,
  SCROLL_OPTION_SETS
} from '../../config/gameConfig'

const rarityList = Object.values(RARITIES)

const baseRarityWeights = {
  [RARITIES.COMMON.key]: 0.55,
  [RARITIES.RARE.key]: 0.3,
  [RARITIES.EPIC.key]: 0.12,
  [RARITIES.LEGENDARY.key]: 0.03
}

const legendaryAffixes = AFFIX_POOL.filter(a => a.tags?.includes('legendary'))

export function aggregateMetaBonuses(metaUpgrades = {}) {
  const rewards = {
    extraFlask: 0,
    rarityBias: 0,
    rerollCharges: 0,
    goldRetention: 0
  }
  META_UPGRADES.forEach(upgrade => {
    const level = metaUpgrades[upgrade.id] || 0
    if (level <= 0) return
    const result = upgrade.rewards(level) || {}
    Object.keys(result).forEach(key => {
      rewards[key] = (rewards[key] || 0) + result[key]
    })
  })
  return rewards
}

export function createRunState(playerData = {}) {
  const stats = {
    [STAT_KEYS.BRUTALITY]: { level: 1, pending: 0 },
    [STAT_KEYS.TACTICS]: { level: 1, pending: 0 },
    [STAT_KEYS.SURVIVAL]: { level: 1, pending: 0 }
  }
  const storedStats = playerData.baseStats || {}
  Object.keys(stats).forEach(key => {
    if (storedStats[key]) {
      stats[key].level = storedStats[key]
    }
  })
  const meta = aggregateMetaBonuses(playerData.metaUpgrades || {})
  return {
    stats,
    scrollsFound: 0,
    meta,
    rerollCharges: meta.rerollCharges || 0
  }
}

export function pickRarity(runState) {
  const bias = runState?.meta?.rarityBias || 0
  const weights = { ...baseRarityWeights }
  weights[RARITIES.RARE.key] += bias
  weights[RARITIES.EPIC.key] += bias * 0.5
  weights[RARITIES.COMMON.key] = Math.max(0.05, weights[RARITIES.COMMON.key] - bias * 1.2)
  const roll = Math.random()
  let cumulative = 0
  for (const rarity of rarityList) {
    cumulative += weights[rarity.key]
    if (roll <= cumulative) {
      return rarity
    }
  }
  return RARITIES.COMMON
}

function pickAffixes(rarity, weaponTags = []) {
  const count = rarity.legendary ? 1 : rarity.affixCount
  if (!count) return []
  const pool = rarity.legendary
    ? legendaryAffixes
    : AFFIX_POOL.filter(affix => !affix.tags?.includes('legendary'))
  const sortedPool = pool.sort((a, b) => {
    const aScore = a.tags?.some(tag => weaponTags.includes(tag)) ? 1 : 0
    const bScore = b.tags?.some(tag => weaponTags.includes(tag)) ? 1 : 0
    return bScore - aScore
  })
  const result = []
  for (let i = 0; i < sortedPool.length && result.length < count; i++) {
    const candidate = sortedPool[i]
    if (result.find(a => a.id === candidate.id)) continue
    result.push(candidate)
  }
  return result
}

export function rollWeaponInstance(weaponId, runState = {}) {
  const baseWeapon = WEAPONS[weaponId]
  if (!baseWeapon) {
    return null
  }
  const rarity = pickRarity(runState)
  const [min, max] = baseWeapon.damageRange || [baseWeapon.damage, baseWeapon.damage]
  const baseDamage = Math.floor(min + Math.random() * (max - min + 1))
  const rolledDamage = Math.round(baseDamage * (1 + (rarity.damageBonus || 0)))
  return {
    ...baseWeapon,
    instanceId: `${weaponId}-${Date.now()}-${Math.floor(Math.random() * 9999)}`,
    rarity: rarity.key,
    rarityData: rarity,
    rolledDamage,
    affixes: pickAffixes(rarity, baseWeapon.tags || [])
  }
}

export function pickScrollOptions() {
  const candidate = SCROLL_OPTION_SETS[Math.floor(Math.random() * SCROLL_OPTION_SETS.length)]
  return candidate.map(statKey => ({
    key: statKey,
    label: STAT_CONFIG[statKey].label,
    color: STAT_CONFIG[statKey].color,
    bonus: STAT_CONFIG[statKey].bonusPerLevel
  }))
}

export function applyScrollChoice(statKey, runState) {
  if (!runState?.stats?.[statKey]) return runState
  runState.stats[statKey].level += 1
  runState.scrollsFound += 1
  return runState
}

export function describeAffix(affix) {
  if (!affix) return ''
  return affix.description || affix.label
}

export function formatWeaponTooltip(instance) {
  if (!instance) return ''
  const rarity = instance.rarityData?.label || ''
  const affixText = instance.affixes?.map(a => `• ${a.label}`).join('\\n') || '无词条'
  return `${instance.name}（${rarity}）\\n基础伤害：${instance.rolledDamage}\\n${affixText}`
}

