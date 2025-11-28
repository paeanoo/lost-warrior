import {
  WEAPONS,
  RARITIES,
  AFFIX_POOL
} from '../../config/gameConfig'

const rarityList = Object.values(RARITIES)

const baseRarityWeights = {
  [RARITIES.COMMON.key]: 0.55,
  [RARITIES.RARE.key]: 0.3,
  [RARITIES.EPIC.key]: 0.12,
  [RARITIES.LEGENDARY.key]: 0.03
}

const legendaryAffixes = AFFIX_POOL.filter(a => a.tags?.includes('legendary'))

export function createRunState(playerData = {}) {
  // 属性系统已删除，返回空对象
  return {}
}

export function pickRarity(runState) {
  const weights = { ...baseRarityWeights }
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

// 卷轴系统已删除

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

