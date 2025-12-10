const MAX_JUMP_DISTANCE = 250

export const LEVEL_THEMES = {
  FOREST: 'FOREST',
  CAVE: 'CAVE',
  LAVA: 'LAVA',
  MECH: 'MECH'
}

export const LEVEL_TYPE_BY_ID = {
  1: LEVEL_THEMES.FOREST,
  2: LEVEL_THEMES.FOREST,
  3: LEVEL_THEMES.CAVE,
  4: LEVEL_THEMES.FOREST,
  5: LEVEL_THEMES.LAVA,
  6: LEVEL_THEMES.MECH
}

/**
 * 根据 levelId 或显式 levelType 解析主题类型
 * @param {number|string} levelTypeOrId
 * @returns {'FOREST'|'CAVE'|'LAVA'|'MECH'}
 */
export function resolveLevelType(levelTypeOrId) {
  if (typeof levelTypeOrId === 'string') {
    const normalized = levelTypeOrId.toUpperCase()
    return LEVEL_THEMES[normalized] || LEVEL_THEMES.FOREST
  }
  return LEVEL_TYPE_BY_ID[levelTypeOrId] || LEVEL_THEMES.FOREST
}

/**
 * 统一处理关卡数据：扫描深渊并填充主题化的交互对象
 * @param {Object} levelData
 * @param {number|string} levelType
 * @returns {Object} patched level data
 */
export function patchLevelData(levelData, levelType, levelId = null) {
  const normalized = normalizeLevelData(levelData)
  const resolvedLevelType = resolveLevelType(levelType)

  const patched = {
    ...normalized,
    staticPlatforms: [...normalized.staticPlatforms],
    interactiveObjects: [...normalized.interactiveObjects],
    gapAnnotations: []
  }

  const platformsByLayer = groupPlatformsByLayer(patched.staticPlatforms)

  Object.entries(platformsByLayer).forEach(([layer, platforms]) => {
    const sorted = platforms
      .filter(p => typeof p.x === 'number' && typeof p.width === 'number')
      .sort((a, b) => a.x - b.x)

    for (let i = 0; i < sorted.length - 1; i += 1) {
      const current = sorted[i]
      const next = sorted[i + 1]
      const currentRight = current.x + (current.width || 0) / 2
      const nextLeft = next.x - (next.width || 0) / 2
      const gapDistance = nextLeft - currentRight

      if (gapDistance <= MAX_JUMP_DISTANCE) continue

      const gapInfo = {
        layer,
        fromId: current.id ?? i,
        toId: next.id ?? i + 1,
        start: currentRight,
        end: nextLeft,
        distance: gapDistance,
        y: current.y ?? next.y ?? 0
      }

      patched.gapAnnotations.push(gapInfo)
      const fillers = createFiller({
        gapStart: currentRight,
        gapEnd: nextLeft,
        y: gapInfo.y,
        layer,
        levelType: resolvedLevelType,
        levelId
      })
      patched.interactiveObjects.push(...fillers)
    }
  })

  return patched
}

function normalizeLevelData(levelData) {
  if (!levelData) {
    return {
      staticPlatforms: [],
      interactiveObjects: []
    }
  }
  return {
    ...levelData,
    staticPlatforms: Array.isArray(levelData.staticPlatforms) ? levelData.staticPlatforms : [],
    interactiveObjects: Array.isArray(levelData.interactiveObjects) ? levelData.interactiveObjects : []
  }
}

function groupPlatformsByLayer(platforms) {
  return platforms.reduce((acc, platform) => {
    const layer = platform.layer || 'default'
    if (!acc[layer]) {
      acc[layer] = []
    }
    acc[layer].push(platform)
    return acc
  }, {})
}

function createFiller({ gapStart, gapEnd, y = 0, layer = 'default', levelType, levelId = null }) {
  const safeStart = Number.isFinite(gapStart) ? gapStart : 0
  const safeEnd = Number.isFinite(gapEnd) ? gapEnd : safeStart
  const span = Math.max(0, safeEnd - safeStart)
  if (span <= 0) return []

  const center = safeStart + span / 2

  // 强制静态桥接：间隙超出跳跃距离则生成超宽静态平台
  if (span > MAX_JUMP_DISTANCE) {
    const bridgeWidth = span
    return [{
      type: 'BridgingPlatform', // GameScene 中识别为静态平台
      layer,
      x: center,
      y,
      width: bridgeWidth,
      scale: bridgeWidth / 100,
      variant: 3
    }]
  }

  // 可跳跃的小间隙不需要填充
  return []
}

function buildBlinkingPlatforms({ gapStart, gapEnd, y, layer }) {
  const span = Math.max(0, gapEnd - gapStart)
  if (span <= 0) return []

  const segmentWidth = 80
  const count = Math.min(3, Math.max(2, Math.floor(span / 160)))
  const step = span / (count + 1)

  return Array.from({ length: count }).map((_, index) => {
    const center = gapStart + step * (index + 1)
    return {
      type: 'BlinkingPlatform',
      layer,
      x: center,
      y,
      width: segmentWidth,
      periodMs: 2000,
      phaseOffset: index * 200
    }
  })
}

