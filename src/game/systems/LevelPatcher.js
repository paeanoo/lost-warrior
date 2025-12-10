// 动态关卡修补器
// 在关卡加载时对静态数据进行二次处理，修复死路并增强机制差异

import { SPECIAL_PLATFORM_TYPES } from '../entities/SpecialPlatform'
import { AREA_CONFIG } from '../../config/gameConfig'

/**
 * 智能深渊填充算法
 * 检测平台间隙，如果超过最大跳跃距离，自动填充辅助平台
 */
export class LevelPatcher {
  constructor(scene) {
    this.scene = scene
    // 玩家配置的跳跃力度：550，估算最大跳跃距离约为 250px - 300px
    this.maxJumpDistance = 250 
    this.patchedPlatforms = [] // 记录修补时添加的平台
    this.Y_TOLERANCE = 80 // Y坐标容差（平台视为同一层级的最大垂直距离）
    this.SAFETY_JUMP_DISTANCE = 220 // 确保可以跳过的最大距离
  }

  /**
   * 修补关卡数据
   * @param {Object} levelConfig - 关卡配置
   * @param {Array} staticPlatforms - 静态平台数组
   */
  patchLevelData(levelConfig, staticPlatforms) {
    const levelId = levelConfig?.id || this.scene.levelId || 1
    
    console.log(`[LevelPatcher] 开始修补关卡 ${levelId}`)
    
    // 0. 检查是否为空白关卡（平台过少）
    if (!staticPlatforms || staticPlatforms.length < 5) {
      console.log(`[LevelPatcher] 检测到空白关卡（${staticPlatforms?.length || 0}个平台），生成基础平台`)
      this.generateBasicPlatforms(levelId)
      // 重新获取平台列表
      staticPlatforms = this.scene.getStaticPlatforms?.() || []
    }
    
    const skipGapFilling = this.scene?.prepatchedGaps

    // 1. 智能深渊填充
    if (skipGapFilling) {
      console.log(`[LevelPatcher] 关卡 ${levelId} 已通过数据预处理，跳过深渊填充`)
    } else {
      this.patchGaps(levelId, staticPlatforms)
    }

    // 2. 确保传送门前有平台（无论是否有 boss 区域）
    this.scene.ensurePortalReachable(this.scene.portal?.x || (this.scene.worldWidth - 200), this.scene.portal?.y || (this.scene.groundY - 90))

    // 3. 强化机制差异 (仅处理关卡 3 的黑暗模式)
    this.applyMechanicDifferences(levelId)
    
    // 4. 清理传送门后的多余内容
    this.scene.trimAfterPortal(this.scene.portal?.x || (this.scene.worldWidth - 200))
    
    console.log(`[LevelPatcher] 关卡 ${levelId} 修补完成`)
  }

  /**
   * 修补平台间隙
   */
  patchGaps(levelId, staticPlatforms) {
    if (!staticPlatforms || staticPlatforms.length === 0) return
    
    const gaps = this.detectGaps(staticPlatforms, this.Y_TOLERANCE) 
    
    if (gaps.length === 0) {
      console.log(`[LevelPatcher] 关卡 ${levelId} 未检测到需要填充的间隙`)
      return
    }
    
    console.log(`[LevelPatcher] 检测到 ${gaps.length} 个需要填充的间隙`)
    
    gaps.forEach((gap, index) => {
      const [gapStart, gapEnd, avgY] = gap
      const gapSize = gapEnd - gapStart
      
      console.log(`[LevelPatcher] 填充间隙 ${index + 1}: [${Math.round(gapStart)}, ${Math.round(gapEnd)}], 大小: ${Math.round(gapSize)}px, Y=${Math.round(avgY)}`)

      // 只要超过安全跳跃距离，就强制填充静态桥接平台
      if (gapSize > this.SAFETY_JUMP_DISTANCE) {
        this.fillGapWithStaticBridge(gapStart, gapEnd, avgY, gapSize)
      }
    })
  }

  /**
   * 静态桥接平台填充
   */
  fillGapWithStaticBridge(gapStart, gapEnd, avgY, gapSize) {
    if (!this.scene.platforms || !this.scene.spawnPlatform) return
    const centerX = (gapStart + gapEnd) / 2
    // 确保平台宽度能覆盖整个间隙，并向两边延伸 80px
    const platformWidth = gapSize + 80 
    const scale = platformWidth / 100 // 平台纹理基础宽度是100
    
    // 修正 Y 坐标：确保桥接平台在地面层或在合理的中间层
    const targetY = (avgY > this.scene.groundY - 10) ? this.scene.groundY : avgY
    
    const newPlatform = this.scene.spawnPlatform(centerX, targetY, scale, 1, 0)
    
    if (newPlatform) {
      this.patchedPlatforms.push({ type: 'static-bridge', x: centerX, y: targetY, scale, platform: newPlatform })
      console.log(`[LevelPatcher] 静态桥接：x=${Math.round(centerX)}, 宽度=${Math.round(platformWidth)}px, scale=${scale.toFixed(2)}, Y=${Math.round(targetY)}`)
    }
  }

  /**
   * 检测平台间隙 - 核心逻辑修正
   * @param {Array} staticPlatforms - 静态平台数组
   * @param {number} yTolerance - Y坐标容差
   * @returns {Array} 间隙数组，每个元素为 [gapStart, gapEnd, avgY]
   */
  detectGaps(staticPlatforms, yTolerance) {
    const gaps = []
    const platforms = staticPlatforms
      .map(platform => {
        // 确保只处理可见、非空气墙的平台
        if (!platform || !platform.active || !platform.visible || platform.alpha < 0.1) return null
        
        const bounds = this.scene.getPlatformBounds?.(platform)
        if (!bounds) return null
        return {
          left: bounds.left,
          right: bounds.right,
          y: bounds.top, // 使用平台顶部Y坐标
          centerY: bounds.centerY
        }
      })
      .filter(p => p !== null)
      .sort((a, b) => a.left - b.left)

    if (platforms.length < 2) return gaps

    const maxJumpDistance = this.maxJumpDistance

    // 1. 检测相邻平台之间的间隙
    for (let i = 0; i < platforms.length - 1; i++) {
      const current = platforms[i]
      const next = platforms[i + 1]

      const gapStart = current.right
      const gapEnd = next.left
      const gapSize = gapEnd - gapStart
      const yDiff = Math.abs(current.y - next.y)
      
      // 只有平台在同一“层级”或相邻层级（垂直距离小于容差）才考虑桥接
      if (yDiff > yTolerance) continue 
      
      // 间隙超过安全跳跃距离
      if (gapSize > this.SAFETY_JUMP_DISTANCE) {
        // 忽略间隙太大的情况（超过 1500px，可能是关卡故意设计的大深渊）
        if (gapSize > 1500) continue 
        
        // 桥接平台的Y坐标应该位于当前平台层级的平均Y坐标
        const avgY = (current.centerY + next.centerY) / 2
        
        // 检查这个间隙上方是否有其他平台可以跳过
        const hasUpperPlatform = platforms.some(p => {
          // 检查上层平台是否覆盖这个间隙
          const isUpper = p.centerY < current.centerY - yTolerance // 至少比当前平台高一个容差距离
          const overlapsGap = p.left < gapEnd && p.right > gapStart
          return isUpper && overlapsGap
        })
        
        // 如果上方没有平台可以跳过，填充间隙
        if (!hasUpperPlatform) {
            gaps.push([gapStart, gapEnd, avgY])
        }
      }
    }
    
    // 2. 检查起始区域（第一个平台之前）
    const firstPlatform = platforms[0]
    const startX = 200 // 玩家出生点的安全区
    const startGap = firstPlatform.left - startX
    if (startGap > this.SAFETY_JUMP_DISTANCE) {
        // 检查起始区域上方是否有平台
        const hasUpperPlatform = platforms.some(p => {
            const isUpper = p.centerY < firstPlatform.centerY - yTolerance
            const overlapsGap = p.left < firstPlatform.left && p.right > startX
            return isUpper && overlapsGap
        })
        if (!hasUpperPlatform) {
            gaps.push([startX, firstPlatform.left, firstPlatform.centerY])
        }
    }
    
    // 3. 检查结尾区域（最后一个平台到传送门/世界末尾）
    const lastPlatform = platforms[platforms.length - 1]
    const portalX = this.scene.portal?.x || this.scene.worldWidth - 200 
    const endGap = portalX - lastPlatform.right
    if (endGap > this.SAFETY_JUMP_DISTANCE) {
        // 检查结尾区域上方是否有平台
        const hasUpperPlatform = platforms.some(p => {
            const isUpper = p.centerY < lastPlatform.centerY - yTolerance
            const overlapsGap = p.left < portalX && p.right > lastPlatform.right
            return isUpper && overlapsGap
        })
        if (!hasUpperPlatform) {
            gaps.push([lastPlatform.right, portalX, lastPlatform.centerY])
        }
    }
    
    return gaps
  }

  /**
   * 强化机制差异
   */
  applyMechanicDifferences(levelId) {
    switch (levelId) {
      case 3: // 黑暗洞穴：平台间歇性隐形
        this.applyDarknessMode()
        break
      // 其他关卡的特殊处理...
    }
  }

  /**
   * 应用黑暗模式（关卡3）
   * 让平台间歇性隐形，增加记忆难度
   */
  applyDarknessMode() {
    if (!this.scene.platforms) return
    
    const platforms = this.scene.getStaticPlatforms?.() || []
    const blinkingInterval = 3000 // 3秒
    
    console.log(`[LevelPatcher] 应用黑暗模式，${platforms.length} 个平台将间歇性隐形`)
    
    platforms.forEach((platform, index) => {
      if (!platform || !platform.active) return
      
      // 为每个平台设置不同的延迟，避免同时隐形
      const delay = (index % 10) * 200 
      
      this.scene.time.delayedCall(delay, () => {
        if (!platform.active) return
        
        // 创建闪烁循环
        const blinkTween = this.scene.tweens.add({
          targets: platform,
          alpha: { from: 1, to: 0.2 }, // 从完全不透明到几乎透明
          duration: 500,
          yoyo: true,
          repeat: -1,
          repeatDelay: blinkingInterval - 1000, // 停留时间
          ease: 'Sine.easeInOut'
        })
        
        platform._darknessTween = blinkTween
        
        // 添加轮廓效果（可选）
        if (platform.setStrokeStyle) {
          platform.setStrokeStyle(2, 0x00ffff, 0.8) // 荧光青轮廓
        }
      })
    })
  }
  
  /**
   * 为空白关卡生成基础平台
   */
  generateBasicPlatforms(levelId) {
    console.log(`[LevelPatcher] 为关卡${levelId}生成基础平台`)
    
    const groundY = this.scene.groundY || 680
    const worldWidth = this.scene.worldWidth || (AREA_CONFIG.AREA_WIDTH * AREA_CONFIG.TOTAL_AREAS)
    const platforms = this.scene.platforms
    
    if (!platforms) {
      console.error(`[LevelPatcher] 平台组不存在，无法生成基础平台`)
      return
    }
    
    // 生成一个基础平台条
    this.generateForestBasicPlatforms(groundY, worldWidth)
  }

  /**
   * 生成森林基础平台（新手友好）
   */
  generateForestBasicPlatforms(groundY, worldWidth) {
    const platformSpacing = 400 
    const startX = 300
    const endX = worldWidth - 200 
    
    for (let x = startX; x < endX; x += platformSpacing) {
      const scale = 1.8 
      this.scene.spawnPlatform(x, groundY, scale, 1, 0)
      this.patchedPlatforms.push({ type: 'basic_static', x, y: groundY })
    }
  }

  /**
   * 清理修补时添加的平台
   */
  cleanup() {
    this.patchedPlatforms.forEach(patched => {
      // 如果平台有保存的引用，尝试销毁它
      if (patched.platform && patched.platform.destroy) {
        try {
          patched.platform.destroy()
        } catch (e) {
          console.warn('销毁修补平台失败:', e)
        }
      }
    })
    this.patchedPlatforms = []
  }
}