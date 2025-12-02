import { WEAPON_TYPES } from '../../config/gameConfig'

export class Weapon {
  constructor(scene, player, weaponConfig) {
    this.scene = scene
    this.player = player
    this.config = weaponConfig
    this.cooldown = 0
    this.projectiles = []
    this.affixes = weaponConfig.affixes || []
    this.rarityData = weaponConfig.rarityData
    this.buildAffixIndex()
  }

  updatePlayerReference(player) {
    this.player = player
  }

  buildAffixIndex() {
    this.affixEffects = {
      dot: [],
      dotPercent: [],
      healOnKill: [],
      cooldown: [],
      conditionalBonus: [],
      shieldOnBlock: [],
      legendaryChain: []
    }
    this.affixes.forEach(affix => {
      if (affix.effect && this.affixEffects[affix.effect.type]) {
        this.affixEffects[affix.effect.type].push({ ...affix.effect })
      }
      if (affix.effect?.type === 'cooldown') {
        this.affixEffects.cooldown.push({ ...affix.effect })
      }
    })
    const cooldownDelta = this.affixEffects.cooldown.reduce((sum, eff) => sum + (eff.value || 0), 0)
    this.cooldownFactor = Math.max(0.3, 1 + cooldownDelta)
    this.legendaryChainEffect = this.affixEffects.legendaryChain[0]
    this.chainCounter = 0
    this.chainBonusActive = false
    this.chainBonusExpires = 0
    this.chainBonusValue = this.legendaryChainEffect ? this.legendaryChainEffect.bonus : 0
  }

  attack(enemies) {
    if (this.cooldown > 0) return

    this.cooldown = (this.config.cooldown || 500) * (this.cooldownFactor || 1)

    switch (this.config.type) {
      case WEAPON_TYPES.MELEE:
        this.meleeAttack(enemies)
        break
      case WEAPON_TYPES.RANGED:
        this.rangedAttack(enemies)
        break
      case WEAPON_TYPES.SPECIAL:
        this.specialAttack(enemies)
        break
    }
  }

  computeDamage(enemy = null) {
    let baseDamage = this.config.rolledDamage || this.config.damage
    // 应用武器等级加成（每级+2伤害，+5范围）
    const weaponLevel = this.config.weaponLevel || 1
    baseDamage += (weaponLevel - 1) * 2
    
    // 初始化伤害倍率
    let statMultiplier = 1
    if (this.chainBonusActive) {
      statMultiplier += this.chainBonusValue || 0
    }
    
    let conditionalBonus = 0
    if (enemy && this.affixEffects?.conditionalBonus?.length) {
      this.affixEffects.conditionalBonus.forEach(effect => {
        if (effect.condition === 'targetFull' && enemy.health >= enemy.maxHealth) {
          conditionalBonus += effect.multiplier || 0
        }
      })
    }
    const playerAttackBonus = 1 + (this.player.attack / 20)
    const attackMultiplier = this.player.attackMultiplier || 1
    let total = baseDamage * statMultiplier * (1 + conditionalBonus) * playerAttackBonus * attackMultiplier
    
    // 应用双倍伤害效果
    if (this.scene?.doubleDamageCount > 0) {
      total *= 2
      this.scene.doubleDamageCount--
      if (this.scene.doubleDamageCount === 0) {
        this.scene.showFloatingText(this.player.x, this.player.y - 50, '双倍伤害结束', 0xffff00)
      }
    }
    
    return Math.max(1, Math.floor(total))
  }

  applyAffixOnHit(enemy, damage, killed) {
    if (!this.affixEffects) return
    if (this.legendaryChainEffect) {
      this.chainCounter += 1
      if (this.chainCounter >= (this.legendaryChainEffect.stacks || 4)) {
        this.chainCounter = 0
        this.chainBonusActive = true
        this.chainBonusExpires = this.scene.time.now + (this.legendaryChainEffect.duration || 2000)
      }
    }
    this.affixEffects.dot.forEach(effect => {
      const dotDamage = Math.max(1, Math.floor(damage * (effect.multiplier || 0.2)))
      this.scene.time.delayedCall(effect.duration || 1500, () => {
        if (enemy && enemy.active && !enemy.isDead) {
          enemy.takeDamage(dotDamage)
        }
      })
    })
    this.affixEffects.dotPercent.forEach(effect => {
      const value = Math.max(1, Math.floor((enemy?.maxHealth || damage) * (effect.percent || 0.02)))
      this.scene.time.delayedCall(effect.duration || 2000, () => {
        if (enemy && enemy.active && !enemy.isDead) {
          enemy.takeDamage(value)
        }
      })
    })
    if (killed && this.affixEffects.healOnKill.length > 0) {
      const healValue = this.affixEffects.healOnKill.reduce((sum, eff) => sum + (eff.value || 1), 0)
      this.player.heal(healValue)
    }
  }

  meleeAttack(enemies) {
    // 播放攻击音效
    this.playAttackSound()
    
    // 近战攻击：检查范围内的敌人
    const attackRange = this.config.range || 40
    const attackDirection = this.player.flipX ? -1 : 1
    
    // 获取武器的实际位置（匹配Player.js中武器的位置）
    const weaponOffsetX = attackDirection * 12
    const weaponOffsetY = -8
    const weaponX = this.player.x + weaponOffsetX
    const weaponY = this.player.y + weaponOffsetY
    
    // 根据武器类型创建不同的攻击特效
    const weaponId = this.config.id
    let damageDelay = 100
    let attackShape = 'arc' // 默认弧形
    
    switch (weaponId) {
      case 'sword':
        this.createSwordSlash(weaponX, weaponY, attackDirection, attackRange)
        attackShape = 'arc'
        damageDelay = 100
        break
      case 'axe':
        this.createAxeSwing(weaponX, weaponY, attackDirection, attackRange)
        attackShape = 'wideArc'
        damageDelay = 150
        break
      case 'dagger':
        this.createDaggerStab(weaponX, weaponY, attackDirection, attackRange)
        attackShape = 'narrow'
        damageDelay = 50
        break
      case 'hammer':
        this.createHammerSmash(weaponX, weaponY, attackDirection, attackRange)
        attackShape = 'circle'
        damageDelay = 200
        break
      case 'spear':
        this.createSpearThrust(weaponX, weaponY, attackDirection, attackRange)
        attackShape = 'line'
        damageDelay = 80
        break
      default:
        this.createSwordSlash(weaponX, weaponY, attackDirection, attackRange)
        attackShape = 'arc'
        damageDelay = 100
    }
    
    // 创建攻击粒子效果
    const particleX = weaponX + (attackRange * attackDirection * 0.3)
    const particleY = weaponY
    this.createMeleeParticles(particleX, particleY, attackDirection, attackRange, weaponId)

    // 延迟伤害判定，根据武器类型调整延迟时间
    this.scene.time.delayedCall(damageDelay, () => {
      enemies.forEach(enemy => {
        if (!enemy || !enemy.active || enemy.isDead) return
        
        // 使用武器位置而不是玩家位置来计算距离
        const dx = enemy.x - weaponX
        const dy = enemy.y - weaponY
        const distance = Math.sqrt(dx * dx + dy * dy)
        
        // 根据武器类型使用不同的判定方式
        let isInRange = false
        // 改进的方向判定：更偏向水平方向，允许攻击前方更大范围
        // 计算角度：0度是正右方，90度是正上方，-90度是正下方
        const angle = Math.atan2(dy, dx) * (180 / Math.PI)
        // 方向判定：允许前方120度范围（-60度到60度），更偏向水平
        const isInDirection = (attackDirection > 0 && angle >= -60 && angle <= 60) || 
                              (attackDirection < 0 && (angle >= 120 || angle <= -120))
        
        switch (attackShape) {
          case 'arc':
            // 剑：标准弧形判定，使用武器位置
            // 特效会移动到很远（最远约175像素），并且会放大2.3倍，所以需要非常大的判定范围
            // 特效实际显示范围 = 移动距离(175) + 半径(range * 2.3) ≈ range * 2.3 + 175
            // 为了匹配特效，判定范围需要覆盖整个移动路径
            const arcMaxDistance = attackRange * 2.5 + 200  // 覆盖特效移动距离和放大后的范围
            const arcVerticalTolerance = attackRange * 2.0  // 大幅增加垂直范围，匹配特效的垂直显示
            // 完全放宽方向判定：只要在前方半球内都可以攻击
            const arcAngle = Math.atan2(dy, dx) * (180 / Math.PI)
            const arcIsInDirection = (attackDirection > 0 && arcAngle >= -120 && arcAngle <= 120) || 
                                     (attackDirection < 0 && (arcAngle >= 60 || arcAngle <= -60))
            // 使用更宽松的判定：只要在移动路径附近就可以攻击
            const arcHorizontalDistance = Math.abs(dx)
            const arcMaxHorizontalDistance = attackRange * 2.0 + 200  // 匹配特效移动距离
            isInRange = (distance <= arcMaxDistance && Math.abs(dy) <= arcVerticalTolerance && arcIsInDirection) ||
                       (arcHorizontalDistance <= arcMaxHorizontalDistance && Math.abs(dy) <= arcVerticalTolerance && arcIsInDirection)
            break
          case 'wideArc':
            // 斧：更宽的弧形（已删除，保留代码以防万一）
            const wideTolerance = attackRange * 1.5
            const wideVerticalTolerance = attackRange * 1.2
            const wideAngle = Math.atan2(dy, dx) * (180 / Math.PI)
            const wideIsInDirection = (attackDirection > 0 && wideAngle >= -90 && wideAngle <= 90) || 
                                      (attackDirection < 0 && (wideAngle >= 90 || wideAngle <= -90))
            isInRange = distance <= wideTolerance && Math.abs(dy) <= wideVerticalTolerance && wideIsInDirection
            break
          case 'narrow':
            // 匕首：窄而快，但确保能打到面前的敌人
            // 匕首特效也会移动，所以需要增加判定范围
            const narrowTolerance = attackRange * 2.0  // 大幅增加判定范围，匹配特效
            const narrowVerticalTolerance = attackRange * 1.5  // 增加垂直范围，可以攻击上下方的敌人
            // 对于正前方的敌人（包括上下方），放宽判定
            const narrowAngle = Math.atan2(dy, dx) * (180 / Math.PI)
            const narrowIsInDirection = (attackDirection > 0 && narrowAngle >= -120 && narrowAngle <= 120) || 
                                        (attackDirection < 0 && (narrowAngle >= 60 || narrowAngle <= -60))
            const isDirectlyAhead = Math.abs(dx) <= attackRange * 1.5 && Math.abs(dy) <= attackRange * 1.2
            isInRange = (distance <= narrowTolerance && Math.abs(dy) <= narrowVerticalTolerance && narrowIsInDirection) || isDirectlyAhead
            break
          case 'circle':
            // 战锤：圆形范围，可以攻击周围所有方向
            isInRange = distance <= attackRange * 1.2  // 增加判定范围，匹配特效
            break
          case 'line':
            // 长矛：直线范围，范围长但窄，但也要能攻击上下方的敌人
            // 长矛特效也会移动，所以需要增加判定范围
            const lineTolerance = attackRange * 1.8  // 大幅增加水平范围，匹配特效移动
            const lineVerticalTolerance = attackRange * 1.2  // 大幅增加垂直范围，可以攻击上下方的敌人
            const lineAngle = Math.atan2(dy, dx) * (180 / Math.PI)
            const lineIsInDirection = (attackDirection > 0 && lineAngle >= -90 && lineAngle <= 90) || 
                                      (attackDirection < 0 && (lineAngle >= 90 || lineAngle <= -90))
            isInRange = Math.abs(dx) <= lineTolerance && Math.abs(dy) <= lineVerticalTolerance && lineIsInDirection
            break
          default:
            // 默认：使用距离判定，增加垂直范围
            const defaultVerticalTolerance = attackRange * 1.0  // 增加垂直范围
            const defaultAngle = Math.atan2(dy, dx) * (180 / Math.PI)
            const defaultIsInDirection = (attackDirection > 0 && defaultAngle >= -90 && defaultAngle <= 90) || 
                                        (attackDirection < 0 && (defaultAngle >= 90 || defaultAngle <= -90))
            isInRange = distance <= attackRange * 1.2 && Math.abs(dy) <= defaultVerticalTolerance && defaultIsInDirection
        }
        
        if (isInRange) {
          if (enemy.isDead || !enemy.active) return
          
          // 计算基础伤害
          let totalDamage = this.computeDamage(enemy)
          
          // 应用冰冻效果
          if (this.scene?.activeItemEffects?.freeze && 
              Math.random() < this.scene.activeItemEffects.freeze.chance) {
            const freezeDuration = this.scene.activeItemEffects.freeze.duration || 2000
            enemy.freeze(freezeDuration)
            this.scene.showFloatingText(enemy.x, enemy.y - 30, '冰冻!', 0x00ffff)
          }
          
          // 检查暴击（只使用玩家属性，不使用武器加成）
          const totalCritRate = this.player.critRate || 5
          const totalCritDamage = this.player.critDamage || 150
          
          // 检查暴击
          const isCrit = Math.random() * 100 < totalCritRate
          if (isCrit) {
            totalDamage = Math.floor(totalDamage * (totalCritDamage / 100))
            // 显示暴击特效
            this.scene.showFloatingText(enemy.x, enemy.y - 30, `暴击! ${totalDamage}`, 0xff00ff, 24)
            
            // 应用永久道具的暴击连锁效果
            if (this.scene?.activeItemEffects?.critChain && 
                Math.random() < this.scene.activeItemEffects.critChain.chance) {
              this.createCritChainEffect(enemy.x, enemy.y, totalDamage)
            }
          }
          
          // 应用临时道具的闪电链效果
          if (this.scene?.tempItemEffects?.tempLightningChain && 
              Math.random() < this.scene.tempItemEffects.tempLightningChain.chance) {
            this.createLightningChainEffect(enemy.x, enemy.y, totalDamage)
          }
          
          const killed = enemy.takeDamage(totalDamage)
          this.applyAffixOnHit(enemy, totalDamage, killed)
          this.createHitEffect(enemy.x, enemy.y)
          
          // 应用穿透效果（继续攻击后面的敌人）
          if (this.scene?.activeItemEffects?.piercing) {
            // 穿透效果在攻击循环中处理，这里只标记
          }
        }
      })
    })
  }
  
  // 斧头：宽弧攻击特效
  createAxeSwing(x, y, direction, range = 60) {
    const baseRadius = Math.max(35, range * 1.2)
    const baseWidth = Math.max(8, range * 0.25)
    const layers = [
      { radius: baseRadius, width: baseWidth, color: 0xff6600, alpha: 0.7, delay: 0 },
      { radius: baseRadius * 0.9, width: baseWidth * 0.8, color: 0xff8800, alpha: 0.85, delay: 10 },
      { radius: baseRadius * 0.8, width: baseWidth * 0.6, color: 0xffaa00, alpha: 1.0, delay: 20 }
    ]
    
    const startAngle = -Math.PI * 0.35
    const endAngle = Math.PI * 0.35
    
    layers.forEach((layer, index) => {
      const slash = this.scene.add.graphics()
      slash.fillStyle(layer.color, layer.alpha)
      slash.beginPath()
      slash.arc(0, 0, layer.radius + layer.width, startAngle, endAngle, false)
      slash.arc(0, 0, layer.radius, endAngle, startAngle, true)
      slash.closePath()
      slash.fillPath()
      
      slash.x = x
      slash.y = y
      slash.setScale(direction * 0.2, 0.2)
      slash.setDepth(5 + index)
      
      this.scene.tweens.add({
        targets: slash,
        scaleX: direction * (1.8 + index * 0.2),
        scaleY: 1.8 + index * 0.2,
        x: slash.x + direction * (90 + index * 10),
        y: slash.y - 8 - index * 2,
        rotation: direction * (0.3 + index * 0.1),
        alpha: 0,
        duration: 500 + index * 50,
        delay: layer.delay,
        ease: 'Power2',
        onComplete: () => slash.destroy()
      })
    })
  }
  
  // 匕首：快速刺击特效
  createDaggerStab(x, y, direction, range = 40) {
    // 创建快速闪烁的刺击效果
    // 特效范围应该与实际判定范围匹配（使用完整范围）
    for (let i = 0; i < 3; i++) {
      const stab = this.scene.add.graphics()
      const length = range * (1.0 - i * 0.05)  // 使用完整范围
      const width = 4 - i
      
      stab.fillStyle(0x88ccff, 0.9 - i * 0.2)
      stab.fillRect(0, -width/2, length, width)
      stab.fillStyle(0xffffff, 1.0)
      stab.fillRect(length * 0.7, -width/3, length * 0.3, width * 2/3)
      
      stab.x = x
      stab.y = y
      stab.setScale(direction, 1)
      stab.setDepth(6 + i)
      
      this.scene.tweens.add({
        targets: stab,
        x: stab.x + direction * (range * 1.0 + i * 5),  // 使用完整范围
        alpha: 0,
        scaleX: direction * 0.3,
        duration: 150 + i * 20,
        delay: i * 15,
        ease: 'Power1',
        onComplete: () => stab.destroy()
      })
    }
    
    // 添加快速闪烁的粒子
    for (let i = 0; i < 8; i++) {
      const particle = this.scene.add.circle(
        x + direction * Phaser.Math.Between(0, range),
        y + Phaser.Math.Between(-10, 10),
        Phaser.Math.Between(2, 4),
        0x88ccff,
        0.9
      )
      particle.setDepth(7)
      
      this.scene.tweens.add({
        targets: particle,
        scale: 0,
        alpha: 0,
        duration: 100,
        delay: i * 10,
        onComplete: () => particle.destroy()
      })
    }
  }
  
  // 战锤：圆形范围攻击特效
  createHammerSmash(x, y, direction, range = 70) {
    // 创建圆形冲击波
    // 特效范围应该与实际判定范围匹配（使用完整范围）
    for (let i = 0; i < 4; i++) {
      const shockwave = this.scene.add.circle(x, y, 10 + i * 5, 0x8b4513, 0.8 - i * 0.15)
      shockwave.setDepth(6)
      shockwave.setStrokeStyle(3 - i, 0xff6600, 0.9 - i * 0.2)
      
      this.scene.tweens.add({
        targets: shockwave,
        radius: range * (0.8 + i * 0.2),  // 使用完整范围
        alpha: 0,
        scale: 1.5 + i * 0.3,
        duration: 400 + i * 50,
        delay: i * 40,
        ease: 'Power2',
        onComplete: () => shockwave.destroy()
      })
    }
    
    // 中心爆发效果
    const burst = this.scene.add.circle(x, y, 15, 0xff6600, 1.0)
    burst.setDepth(7)
    
    this.scene.tweens.add({
      targets: burst,
      radius: 30,
      alpha: 0,
      duration: 300,
      ease: 'Power2',
      onComplete: () => burst.destroy()
    })
    
    // 添加地面裂纹效果
    for (let i = 0; i < 6; i++) {
      const crack = this.scene.add.graphics()
      const angle = (i / 6) * Math.PI * 2
      const length = range * 0.8  // 增加裂纹长度，匹配特效范围
      
      crack.lineStyle(2, 0x8b4513, 0.7)
      crack.beginPath()
      crack.moveTo(0, 0)
      crack.lineTo(Math.cos(angle) * length, Math.sin(angle) * length)
      crack.strokePath()
      
      crack.x = x
      crack.y = y
      crack.setDepth(5)
      
      this.scene.tweens.add({
        targets: crack,
        alpha: 0,
        duration: 500,
        delay: 100,
        onComplete: () => crack.destroy()
      })
    }
  }
  
  // 长矛：直线突刺特效
  createSpearThrust(x, y, direction, range = 80) {
    // 创建长距离直线攻击效果
    // 特效范围应该与实际判定范围匹配（使用完整范围）
    for (let i = 0; i < 3; i++) {
      const thrust = this.scene.add.graphics()
      const length = range * (1.0 - i * 0.05)  // 使用完整范围
      const width = 6 - i * 1.5
      
      // 长矛主体
      thrust.fillStyle(0x88ccff, 0.9 - i * 0.2)
      thrust.fillRect(0, -width/2, length, width)
      
      // 矛尖高光
      thrust.fillStyle(0xffffff, 1.0)
      thrust.fillTriangle(length - 8, -width, length, 0, length - 8, width)
      
      // 能量核心
      thrust.fillStyle(0x44aaff, 0.8)
      thrust.fillCircle(length * 0.3, 0, width)
      
      thrust.x = x
      thrust.y = y
      thrust.setScale(direction, 1)
      thrust.setDepth(6 + i)
      
      this.scene.tweens.add({
        targets: thrust,
        x: thrust.x + direction * (range * 1.0 + i * 5),  // 使用完整范围
        alpha: 0,
        scaleX: direction * 0.2,
        duration: 200 + i * 30,
        delay: i * 20,
        ease: 'Power1',
        onComplete: () => thrust.destroy()
      })
    }
    
    // 添加能量轨迹
    for (let i = 0; i < 10; i++) {
      const trail = this.scene.add.circle(
        x + direction * (i * range / 10),
        y,
        3,
        0x88ccff,
        0.7
      )
      trail.setDepth(7)
      
      this.scene.tweens.add({
        targets: trail,
        alpha: 0,
        scale: 0,
        duration: 150,
        delay: i * 15,
        onComplete: () => trail.destroy()
      })
    }
  }
  
  createSwordSlash(x, y, direction, range = 60) {
    // 创建超华丽的剑气特效 - 多层光晕、能量波纹和拖尾效果
    
    // 创建多个剑气层，形成强烈渐变光晕效果
    // 特效范围应该与实际判定范围匹配（使用完整范围）
    const baseRadius = Math.max(25, range * 1.0)  // 使用完整范围
    const baseWidth = Math.max(6, range * 0.2)  // 稍微增加宽度
    const layers = [
      { radius: baseRadius, width: baseWidth, color: 0xffffff, alpha: 0.6, delay: 0 },
      { radius: baseRadius * 0.95, width: baseWidth * 0.85, color: 0x88ccff, alpha: 0.8, delay: 5 },
      { radius: baseRadius * 0.9, width: baseWidth * 0.7, color: 0x44aaff, alpha: 0.9, delay: 10 },
      { radius: baseRadius * 0.85, width: baseWidth * 0.55, color: 0xffffff, alpha: 1.0, delay: 15 },
      { radius: baseRadius * 0.8, width: baseWidth * 0.4, color: 0xffff88, alpha: 1.0, delay: 20 },
      { radius: baseRadius * 0.75, width: baseWidth * 0.3, color: 0xffff00, alpha: 1.0, delay: 25 }
    ]
    
    const startAngle = -Math.PI * 0.2  // 起始角度（约-36度）
    const endAngle = Math.PI * 0.2      // 结束角度（约+36度）
    
    layers.forEach((layer, index) => {
      const slash = this.scene.add.graphics()
      
      // 绘制弧形剑气
      slash.fillStyle(layer.color, layer.alpha)
      slash.beginPath()
      slash.arc(0, 0, layer.radius + layer.width, startAngle, endAngle, false)
      slash.arc(0, 0, layer.radius, endAngle, startAngle, true)
      slash.closePath()
      slash.fillPath()
      
      // 添加内部高光和能量核心
      if (index >= layers.length - 2) {
        slash.fillStyle(0xffffff, 0.95)
        slash.beginPath()
        slash.arc(0, 0, layer.radius + layer.width * 0.6, startAngle * 0.6, endAngle * 0.6, false)
        slash.arc(0, 0, layer.radius, endAngle * 0.6, startAngle * 0.6, true)
        slash.closePath()
        slash.fillPath()
      }
      
      slash.x = x
      slash.y = y
      slash.setScale(direction * 0.2, 0.2)
      slash.setDepth(5 + index)
      
      // 剑气动画 - 超长拖尾效果
      this.scene.tweens.add({
        targets: slash,
        scaleX: direction * (2.0 + index * 0.3),
        scaleY: 2.0 + index * 0.3,
        x: slash.x + direction * (100 + index * 15),
        y: slash.y - 5 - index * 3,
        rotation: direction * (0.2 + index * 0.08),
        alpha: 0,
        duration: 400 + index * 40,
        delay: layer.delay,
        ease: 'Power2',
        onComplete: () => slash.destroy()
      })
    })
    
    // 添加多层能量波纹效果
    for (let i = 0; i < 5; i++) {
      const ripple = this.scene.add.graphics()
      const rippleRadius = baseRadius * 0.8 - i * Math.max(4, baseRadius * 0.1)
      const rippleWidth = Math.max(2, baseWidth * 0.15 - i * 0.5)
      
      ripple.lineStyle(rippleWidth, 0x88ccff, 0.8 - i * 0.12)
      ripple.beginPath()
      ripple.arc(0, 0, rippleRadius + rippleWidth, startAngle, endAngle, false)
      ripple.strokePath()
      
      // 添加内部能量线
      ripple.lineStyle(rippleWidth * 0.6, 0xffffff, 0.9 - i * 0.1)
      ripple.beginPath()
      ripple.arc(0, 0, rippleRadius, startAngle * 0.8, endAngle * 0.8, false)
      ripple.strokePath()
      
      ripple.x = x + direction * 20
      ripple.y = y
      ripple.setScale(direction * 0.4, 0.4)
      ripple.setDepth(4)
      
      this.scene.tweens.add({
        targets: ripple,
        scaleX: ripple.scaleX * 5,
        scaleY: ripple.scaleY * 5,
        alpha: 0,
        x: ripple.x + direction * 120,
        y: ripple.y - 8,
        rotation: direction * 0.6,
        duration: 450 + i * 50,
        delay: i * 30,
        ease: 'Power2',
        onComplete: () => ripple.destroy()
      })
    }
    
    // 添加中心能量爆发点
    for (let i = 0; i < 3; i++) {
      const burst = this.scene.add.circle(
        x + direction * 10,
        y,
        8 - i * 2,
        [0xffffff, 0x88ccff, 0xffff88][i],
        1.0 - i * 0.2
      )
      burst.setDepth(9)
      
      this.scene.tweens.add({
        targets: burst,
        scale: 3.0 + i * 0.5,
        alpha: 0,
        x: burst.x + direction * 80,
        y: burst.y - 5,
        duration: 300 + i * 50,
        delay: i * 20,
        ease: 'Power1',
        onComplete: () => burst.destroy()
      })
    }
  }
  
  createMeleeParticles(x, y, direction, range = 60, weaponId = 'sword') {
    // 创建超华丽的粒子效果 - 多层火花、能量粒子和拖尾
    
    // 根据武器类型使用不同的粒子颜色和效果
    let particleColors = [0xffffff, 0x88ccff]
    let particleCount = 20
    let spreadAngle = Math.PI * 0.8
    
    switch (weaponId) {
      case 'axe':
        particleColors = [0xff6600, 0xff8800, 0xffaa00]
        particleCount = 25
        spreadAngle = Math.PI * 1.0
        break
      case 'dagger':
        particleColors = [0x88ccff, 0x44aaff, 0xffffff]
        particleCount = 15
        spreadAngle = Math.PI * 0.4
        break
      case 'hammer':
        particleColors = [0x8b4513, 0xff6600, 0xffaa00]
        particleCount = 30
        spreadAngle = Math.PI * 2.0 // 全方向
        break
      case 'spear':
        particleColors = [0x88ccff, 0x44aaff]
        particleCount = 18
        spreadAngle = Math.PI * 0.3
        break
    }
    
    // 第一层：快速飞溅的火花粒子（多色、大量）
    const sparkColors = particleColors.length > 0 ? particleColors : [0xffffff, 0xffff88, 0xffaa00, 0x88ccff, 0xff8844, 0x44aaff]
    for (let i = 0; i < particleCount; i++) {
      const baseAngle = direction > 0 ? 0 : Math.PI
      const angleOffset = weaponId === 'hammer' 
        ? (i / (particleCount - 1)) * Math.PI * 2 // 全方向
        : (i / (particleCount - 1) - 0.5) * spreadAngle
      const angle = baseAngle + angleOffset
      const distance = Phaser.Math.Between(range * 0.6, range * 1.1)
      const color = sparkColors[Phaser.Math.Between(0, sparkColors.length - 1)]
      const size = Phaser.Math.Between(3, 6)
      
      const particle = this.scene.add.circle(
        x,
        y,
        size,
        color,
        1.0
      )
      particle.setDepth(6)
      
      // 添加旋转和闪烁
      this.scene.tweens.add({
        targets: particle,
        rotation: Phaser.Math.Between(-Math.PI * 2, Math.PI * 2),
        scale: { from: 0.8, to: 1.2 },
        duration: 200,
        yoyo: true
      })
      
      this.scene.tweens.add({
        targets: particle,
        x: particle.x + Math.cos(angle) * distance,
        y: particle.y + Math.sin(angle) * distance - Phaser.Math.Between(0, 15),
        alpha: 0,
        scale: 0,
        rotation: Phaser.Math.Between(-Math.PI * 2, Math.PI * 2),
        duration: Phaser.Math.Between(250, 400),
        ease: 'Power2',
        onComplete: () => particle.destroy()
      })
    }
    
    // 第二层：能量粒子
    const energyCount = weaponId === 'hammer' ? 20 : 15
    for (let i = 0; i < energyCount; i++) {
      const baseAngle = direction > 0 ? 0 : Math.PI
      const energySpread = weaponId === 'hammer'
        ? (i / (energyCount - 1)) * Math.PI * 2
        : (i / (energyCount - 1) - 0.5) * Math.PI * 0.6
      const angle = baseAngle + energySpread
      const distance = Phaser.Math.Between(range * 0.7, range * 1.2)
      const size = Phaser.Math.Between(4, 7)
      const color = particleColors[Phaser.Math.Between(0, particleColors.length - 1)]
      
      const particle = this.scene.add.circle(
        x,
        y,
        size,
        color,
        0.9
      )
      particle.setDepth(6)
      
      // 添加强烈发光效果（通过缩放动画）
      this.scene.tweens.add({
        targets: particle,
        scale: { from: 0.3, to: 2.0 },
        duration: 200,
        yoyo: true,
        repeat: 1
      })
      
      // 添加颜色变化
      this.scene.tweens.add({
        targets: particle,
        alpha: { from: 0.5, to: 1.0 },
        duration: 100,
        yoyo: true
      })
      
      this.scene.tweens.add({
        targets: particle,
        x: particle.x + Math.cos(angle) * distance,
        y: particle.y + Math.sin(angle) * distance,
        alpha: 0,
        scale: 0,
        duration: Phaser.Math.Between(350, 550),
        ease: 'Power1',
        onComplete: () => particle.destroy()
      })
    }
    
    // 第三层：拖尾粒子（跟随剑气路径，更多数量）
    for (let i = 0; i < 12; i++) {
      const particle = this.scene.add.circle(
        x + direction * (i * 6),
        y - i * 1.5,
        Phaser.Math.Between(2, 4),
        0xffffff,
        0.8
      )
      particle.setDepth(5)
      
      // 添加闪烁
      this.scene.tweens.add({
        targets: particle,
        alpha: { from: 0.4, to: 1.0 },
        duration: 100,
        yoyo: true,
        repeat: 1
      })
      
      this.scene.tweens.add({
        targets: particle,
        x: particle.x + direction * 70,
        y: particle.y - 12,
        alpha: 0,
        scale: 0,
        duration: 300,
        delay: i * 15,
        ease: 'Power2',
        onComplete: () => particle.destroy()
      })
    }
    
    // 第四层：能量爆发点（中心强烈闪光）
    for (let i = 0; i < 5; i++) {
      const burst = this.scene.add.circle(
        x + direction * Phaser.Math.Between(-5, Math.max(15, range * 0.2)),
        y + Phaser.Math.Between(-5, 5),
        Phaser.Math.Between(4, 8),
        [0xffffff, 0x88ccff, 0xffff88, 0xffaa00, 0x44aaff][i],
        1.0
      )
      burst.setDepth(7)
      
      this.scene.tweens.add({
        targets: burst,
        scale: { from: 0.5, to: 2.5 },
        alpha: 0,
        duration: 250,
        delay: i * 30,
        ease: 'Power1',
        onComplete: () => burst.destroy()
      })
    }
  }
  
  createHitEffect(x, y) {
    // 创建超震撼的命中特效 - 多层冲击波、大量爆炸粒子和强烈闪光
    
    // 1. 主冲击波（多层同心圆，强烈颜色渐变）
    const waveLayers = [
      { radius: 15, color: 0xffffff, alpha: 1.0, scale: 4.5, delay: 0 },      // 白色外层
      { radius: 13, color: 0xff88ff, alpha: 0.95, scale: 4.0, delay: 15 },     // 粉白色
      { radius: 11, color: 0xff4444, alpha: 0.9, scale: 3.5, delay: 30 },      // 红色
      { radius: 9, color: 0xffaa00, alpha: 0.95, scale: 3.0, delay: 45 },      // 橙色
      { radius: 7, color: 0xffff88, alpha: 1.0, scale: 2.5, delay: 60 },       // 黄色
      { radius: 5, color: 0xffff00, alpha: 1.0, scale: 2.0, delay: 75 }        // 纯黄核心
    ]
    
    waveLayers.forEach((layer, index) => {
      const hit = this.scene.add.circle(
        x,
        y,
        layer.radius,
        layer.color,
        layer.alpha
      )
      hit.setDepth(7 + index)
      
      // 添加强烈外发光效果
      const glow = this.scene.add.circle(
        x,
        y,
        layer.radius + 4,
        layer.color,
        layer.alpha * 0.5
      )
      glow.setDepth(6)
      
      // 添加第二层外发光
      const outerGlow = this.scene.add.circle(
        x,
        y,
        layer.radius + 8,
        layer.color,
        layer.alpha * 0.2
      )
      outerGlow.setDepth(5)
      
      this.scene.tweens.add({
        targets: hit,
        scale: layer.scale,
        alpha: 0,
        duration: 300 + index * 40,
        delay: layer.delay,
        ease: 'Power2',
        onComplete: () => hit.destroy()
      })
      
      this.scene.tweens.add({
        targets: glow,
        scale: layer.scale * 1.4,
        alpha: 0,
        duration: 350 + index * 40,
        delay: layer.delay,
        ease: 'Power2',
        onComplete: () => glow.destroy()
      })
      
      this.scene.tweens.add({
        targets: outerGlow,
        scale: layer.scale * 1.8,
        alpha: 0,
        duration: 400 + index * 40,
        delay: layer.delay,
        ease: 'Power2',
        onComplete: () => outerGlow.destroy()
      })
    })
    
    // 2. 大量爆炸粒子（多色粒子，带速度变化和旋转）
    const particleColors = [0xff4444, 0xffaa00, 0xffff88, 0xff8844, 0xffffff, 0xff88ff, 0x88ccff]
    for (let i = 0; i < 40; i++) {
      const angle = (i / 40) * Math.PI * 2
      const distance = Phaser.Math.Between(40, 100)
      const color = particleColors[Phaser.Math.Between(0, particleColors.length - 1)]
      const size = Phaser.Math.Between(3, 7)
      
      const particle = this.scene.add.circle(
        x,
        y,
        size,
        color,
        1.0
      )
      particle.setDepth(7)
      
      // 添加旋转和缩放动画
      this.scene.tweens.add({
        targets: particle,
        rotation: Phaser.Math.Between(-Math.PI * 3, Math.PI * 3),
        scale: { from: 0.5, to: 1.5 },
        duration: 500,
        yoyo: true
      })
      
      // 添加闪烁
      this.scene.tweens.add({
        targets: particle,
        alpha: { from: 0.7, to: 1.0 },
        duration: 100,
        yoyo: true,
        repeat: 2
      })
      
      this.scene.tweens.add({
        targets: particle,
        x: particle.x + Math.cos(angle) * distance,
        y: particle.y + Math.sin(angle) * distance,
        alpha: 0,
        scale: 0,
        duration: Phaser.Math.Between(400, 700),
        ease: 'Power2',
        onComplete: () => particle.destroy()
      })
    }
    
    // 3. 中心强烈闪光（多层闪光效果，更强烈）
    for (let i = 0; i < 5; i++) {
      const flash = this.scene.add.circle(
        x,
        y,
        12 - i * 2,
        [0xffffff, 0xffff88, 0xffaa00, 0xff4444, 0xff88ff][i],
        1.0 - i * 0.15
      )
      flash.setDepth(8 + i)
      
      this.scene.tweens.add({
        targets: flash,
        scale: 3.5 + i * 0.8,
        alpha: 0,
        duration: 150 - i * 20,
        delay: i * 10,
        ease: 'Power1',
        onComplete: () => flash.destroy()
      })
    }
    
    // 4. 能量波纹（向外扩散的圆形波纹，多层）
    for (let i = 0; i < 4; i++) {
      const ripple = this.scene.add.graphics()
      ripple.lineStyle(4 - i * 0.8, 0x88ccff, 0.8 - i * 0.15)
      ripple.strokeCircle(0, 0, 18 + i * 3)
      
      // 添加内部能量线
      ripple.lineStyle(2 - i * 0.4, 0xffffff, 0.9 - i * 0.1)
      ripple.strokeCircle(0, 0, 12 + i * 2)
      
      ripple.x = x
      ripple.y = y
      ripple.setDepth(6)
      
      this.scene.tweens.add({
        targets: ripple,
        scale: 5 + i * 0.5,
        alpha: 0,
        duration: 500 + i * 50,
        delay: i * 60,
        ease: 'Power2',
        onComplete: () => ripple.destroy()
      })
    }
    
    // 5. 能量爆发点（随机位置的小爆发）
    for (let i = 0; i < 8; i++) {
      const burstX = x + Phaser.Math.Between(-20, 20)
      const burstY = y + Phaser.Math.Between(-20, 20)
      const burst = this.scene.add.circle(
        burstX,
        burstY,
        Phaser.Math.Between(3, 6),
        particleColors[Phaser.Math.Between(0, particleColors.length - 1)],
        1.0
      )
      burst.setDepth(7)
      
      this.scene.tweens.add({
        targets: burst,
        scale: { from: 0.5, to: 2.5 },
        alpha: 0,
        duration: 300,
        delay: i * 30,
        ease: 'Power1',
        onComplete: () => burst.destroy()
      })
    }
  }

  rangedAttack(enemies) {
    // 远程攻击：创建精细的投射物
    const direction = this.player.flipX ? -1 : 1
    const projectile = this.createProjectile(this.player.x, this.player.y, direction)
    
    this.scene.physics.add.existing(projectile)
    projectile.body.setAllowGravity?.(false)
    projectile.body.allowGravity = false
    
    // 远程武器统一使用直线弹道
    const baseSpeed = this.config.projectileSpeed || this.config.range * 0.8
    projectile.body.setVelocityX(baseSpeed * direction)
      projectile.body.setVelocityY(0)
    
    projectile.getDamage = target => this.computeDamage(target)
    projectile.weapon = this
    
    // 创建发射特效
    this.createShootEffect(this.player.x, this.player.y, direction)
    
    // 投射物碰撞检测
    const piercedEnemies = new Set() // 记录已穿透的敌人，避免重复伤害
    enemies.forEach(enemy => {
      if (!enemy || !enemy.active) return
      
      this.scene.physics.add.overlap(projectile, enemy, () => {
        // 检查敌人是否已死亡或投射物是否已销毁
        if (enemy.isDead || !enemy.active || !projectile.active) return
        
        // 如果已穿透过这个敌人，跳过
        if (piercedEnemies.has(enemy)) return
        
        const damage = projectile.getDamage(enemy)
        const killed = enemy.takeDamage(damage)
        this.applyAffixOnHit(enemy, damage, killed)
        
        // 标记已穿透
        piercedEnemies.add(enemy)
        
        // 检查是否有穿透效果
        const hasPiercing = this.scene?.activeItemEffects?.piercing
        if (hasPiercing) {
          // 穿透模式：不销毁投射物，继续前进
          // 创建较小的命中效果
          this.createProjectileHit(projectile.x, projectile.y)
        } else {
          // 普通模式：命中后销毁
        this.createProjectileHit(projectile.x, projectile.y)
        if (projectile.active) {
          projectile.destroy()
          }
        }
        // 注意：不在这里移除敌人，让GameScene统一处理
      })
    })
    
    // 投射物超出屏幕后销毁
    this.scene.time.delayedCall(2000, () => {
      if (projectile && projectile.active) {
        projectile.destroy()
      }
    })
    
    this.projectiles.push(projectile)
  }
  
  createProjectile(x, y, direction) {
    // 创建超华丽的投射物（能量球）带强烈光晕效果
    const graphics = this.scene.add.graphics()
    const size = 20
    
    if (this.config.id === 'staff') {
      // 法杖：魔法弹（紫色/蓝色能量球）
      // 最外层光晕
      graphics.fillStyle(0x6b77ff, 0.4)
      graphics.fillCircle(size/2, size/2, size/2 + 5)
      
      // 外层光晕
      graphics.fillStyle(0x8b88ff, 0.5)
      graphics.fillCircle(size/2, size/2, size/2 + 3)
      
      // 中层光晕
      graphics.fillStyle(0xaa88ff, 0.7)
      graphics.fillCircle(size/2, size/2, size/2 + 1)
      
      // 核心外层
      graphics.fillStyle(0xb077ff, 1)
      graphics.fillCircle(size/2, size/2, size/2)
      
      // 核心内层
      graphics.fillStyle(0xcc99ff, 1)
      graphics.fillCircle(size/2, size/2, size/2 * 0.7)
      
      // 内部高光
      graphics.fillStyle(0xffffff, 1.0)
      graphics.fillCircle(size/2, size/2, size/3)
      
      // 中心超亮点
      graphics.fillStyle(0xffffff, 1)
      graphics.fillCircle(size/2, size/2, size/5)
      
      // 添加魔法闪烁点
      graphics.fillStyle(0xaa88ff, 0.9)
      graphics.fillCircle(size/2 - 2, size/2 - 2, 1)
      graphics.fillCircle(size/2 + 2, size/2 + 2, 1)
    } else {
      // 其他远程武器：能量球 - 超多层光晕
      // 最外层光晕
      graphics.fillStyle(0x00ff00, 0.4)
      graphics.fillCircle(size/2, size/2, size/2 + 5)
      
      // 外层光晕
      graphics.fillStyle(0x44ff44, 0.5)
      graphics.fillCircle(size/2, size/2, size/2 + 3)
      
      // 中层光晕
      graphics.fillStyle(0x88ff88, 0.7)
      graphics.fillCircle(size/2, size/2, size/2 + 1)
      
      // 核心外层
      graphics.fillStyle(0x00ff00, 1)
      graphics.fillCircle(size/2, size/2, size/2)
      
      // 核心内层
      graphics.fillStyle(0x44ff44, 1)
      graphics.fillCircle(size/2, size/2, size/2 * 0.7)
      
      // 内部高光
      graphics.fillStyle(0xffffff, 1.0)
      graphics.fillCircle(size/2, size/2, size/3)
      
      // 中心超亮点
      graphics.fillStyle(0xffffff, 1)
      graphics.fillCircle(size/2, size/2, size/5)
      
      // 添加能量闪烁点
      graphics.fillStyle(0x88ff88, 0.9)
      graphics.fillCircle(size/2 - 2, size/2 - 2, 1)
      graphics.fillCircle(size/2 + 2, size/2 + 2, 1)
    }
    
    graphics.generateTexture('projectile_' + this.config.id, size, size)
    graphics.destroy()
    
    const projectile = this.scene.add.sprite(x, y, 'projectile_' + this.config.id)
    projectile.setScale(direction, 1)
    projectile.setDepth(6)
    
    // 添加旋转动画
    this.scene.tweens.add({
      targets: projectile,
      rotation: direction * Math.PI * 2,
      duration: 800,
      repeat: -1
    })
    
    // 添加强烈呼吸光效（能量球和法杖）
      this.scene.tweens.add({
        targets: projectile,
        scaleX: { from: direction * 0.85, to: direction * 1.15 },
        scaleY: { from: 0.85, to: 1.15 },
        duration: 400,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      })
      
      // 添加闪烁效果
      this.scene.tweens.add({
        targets: projectile,
        alpha: { from: 0.9, to: 1.0 },
        duration: 200,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      })
    
    // 创建拖尾粒子效果
    this.createProjectileTrail(projectile)
    
    // 添加持续光晕效果
    const glowTimer = this.scene.time.addEvent({
      delay: 100,
      callback: () => {
        if (!projectile || !projectile.active) {
          glowTimer.remove()
          return
        }
        
        const glowColor = this.config.id === 'staff'
          ? 0xaa88ff
          : 0x00ff00
        const glow = this.scene.add.circle(
          projectile.x,
          projectile.y,
          Phaser.Math.Between(8, 12),
          glowColor,
          0.3
        )
        glow.setDepth(5)
        
        this.scene.tweens.add({
          targets: glow,
          scale: 2,
          alpha: 0,
          duration: 300,
          ease: 'Power2',
          onComplete: () => glow.destroy()
        })
      },
      repeat: -1
    })
    
    // 投射物销毁时停止光晕
    const originalDestroy = projectile.destroy.bind(projectile)
    projectile.destroy = () => {
      glowTimer.remove()
      originalDestroy()
    }
    
    return projectile
  }
  
  createProjectileTrail(projectile) {
    // 为投射物创建超华丽的持续拖尾粒子效果
    const direction = projectile.scaleX > 0 ? 1 : -1
    const trailTimer = this.scene.time.addEvent({
      delay: 30, // 每30ms创建一个粒子（更密集）
      callback: () => {
        if (!projectile || !projectile.active) {
          trailTimer.remove()
          return
        }
        
        const baseColor = this.config.id === 'staff' ? 0xaa88ff : 0x00ff00
        const colors = this.config.id === 'staff'
          ? [0xaa88ff, 0x8866ff, 0xffffff, 0xccaaff]
          : [0x00ff00, 0x88ff88, 0xffffff, 0x44ff44]
        
        // 创建多个拖尾粒子（形成拖尾带）
        for (let i = 0; i < 3; i++) {
          const offsetX = direction * (-10 - i * 3)
          const offsetY = Phaser.Math.Between(-2, 2)
          const color = colors[Phaser.Math.Between(0, colors.length - 1)]
          const size = Phaser.Math.Between(2, 4)
          
          const trailParticle = this.scene.add.circle(
            projectile.x + offsetX,
            projectile.y + offsetY,
            size,
            color,
            0.8
          )
          trailParticle.setDepth(5)
          
          // 添加闪烁效果
          this.scene.tweens.add({
            targets: trailParticle,
            alpha: { from: 0.4, to: 1.0 },
            scale: { from: 0.8, to: 1.2 },
            duration: 100,
            yoyo: true
          })
          
          this.scene.tweens.add({
            targets: trailParticle,
            alpha: 0,
            scale: 0,
            x: trailParticle.x - direction * 20,
            y: trailParticle.y + Phaser.Math.Between(-5, 5),
            duration: 300 + i * 50,
            ease: 'Power2',
            onComplete: () => trailParticle.destroy()
          })
        }
        
        // 偶尔创建能量火花
        if (Math.random() < 0.3) {
          const spark = this.scene.add.circle(
            projectile.x - direction * 8,
            projectile.y,
            Phaser.Math.Between(3, 5),
            0xffffff,
            1.0
          )
          spark.setDepth(6)
          
          this.scene.tweens.add({
            targets: spark,
            scale: { from: 0.5, to: 2.0 },
            alpha: 0,
            x: spark.x - direction * 30,
            y: spark.y + Phaser.Math.Between(-10, 10),
            duration: 250,
            ease: 'Power1',
            onComplete: () => spark.destroy()
          })
        }
      },
      repeat: -1
    })
    
    // 投射物销毁时停止拖尾
    const originalDestroy = projectile.destroy.bind(projectile)
    projectile.destroy = () => {
      trailTimer.remove()
      originalDestroy()
    }
  }
  
  createShootEffect(x, y, direction) {
    // 超华丽的发射特效 - 多层闪光、大量能量粒子和能量波纹
    
    // 1. 多层强烈闪光效果
    const flashLayers = [
      { size: 16, color: 0xffffff, alpha: 1.0, scale: 3.5, delay: 0 },
      { size: 14, color: 0x00ff00, alpha: 1.0, scale: 3.0, delay: 8 },
      { size: 12, color: 0x88ff88, alpha: 0.95, scale: 2.5, delay: 15 },
      { size: 10, color: 0x44ff44, alpha: 0.9, scale: 2.2, delay: 22 },
      { size: 8, color: 0xffffff, alpha: 1.0, scale: 2.0, delay: 30 }
    ]
    
    flashLayers.forEach((layer) => {
      const flash = this.scene.add.circle(x, y, layer.size, layer.color, layer.alpha)
      flash.setDepth(6)
      
      // 添加外发光
      const glow = this.scene.add.circle(x, y, layer.size + 3, layer.color, layer.alpha * 0.4)
      glow.setDepth(5)
      
      this.scene.tweens.add({
        targets: flash,
        scale: layer.scale,
        alpha: 0,
        duration: 200,
        delay: layer.delay,
        ease: 'Power1',
        onComplete: () => flash.destroy()
      })
      
      this.scene.tweens.add({
        targets: glow,
        scale: layer.scale * 1.3,
        alpha: 0,
        duration: 250,
        delay: layer.delay,
        ease: 'Power1',
        onComplete: () => glow.destroy()
      })
    })
    
    // 2. 大量能量粒子（向前方扇形扩散）
    for (let i = 0; i < 25; i++) {
      const baseAngle = direction > 0 ? 0 : Math.PI
      const spreadAngle = (i / 24 - 0.5) * Math.PI * 0.6
      const angle = baseAngle + spreadAngle
      const distance = Phaser.Math.Between(20, 50)
      const colors = [0x00ff00, 0x88ff88, 0x44ff44, 0xffffff, 0xccffcc]
      const color = colors[Phaser.Math.Between(0, colors.length - 1)]
      const size = Phaser.Math.Between(3, 6)
      
      const particle = this.scene.add.circle(
        x,
        y,
        size,
        color,
        1.0
      )
      particle.setDepth(6)
      
      // 添加闪烁和旋转
      this.scene.tweens.add({
        targets: particle,
        scale: { from: 0.5, to: 1.5 },
        alpha: { from: 0.6, to: 1.0 },
        rotation: Phaser.Math.Between(-Math.PI, Math.PI),
        duration: 150,
        yoyo: true
      })
      
      this.scene.tweens.add({
        targets: particle,
        x: particle.x + Math.cos(angle) * distance,
        y: particle.y + Math.sin(angle) * distance,
        alpha: 0,
        scale: 0,
        duration: Phaser.Math.Between(250, 400),
        ease: 'Power2',
        onComplete: () => particle.destroy()
      })
    }
    
    // 3. 多层能量波纹（向后扩散）
    for (let i = 0; i < 3; i++) {
      const ripple = this.scene.add.graphics()
      ripple.lineStyle(3 - i, 0x00ff00, 0.8 - i * 0.2)
      ripple.strokeCircle(0, 0, 10 + i * 2)
      
      // 添加内部能量线
      ripple.lineStyle(2 - i * 0.5, 0xffffff, 0.9 - i * 0.15)
      ripple.strokeCircle(0, 0, 6 + i * 1.5)
      
      ripple.x = x
      ripple.y = y
      ripple.setDepth(5)
      
      this.scene.tweens.add({
        targets: ripple,
        scale: 4 + i * 0.5,
        alpha: 0,
        x: ripple.x - direction * (30 + i * 10),
        duration: 300 + i * 50,
        delay: i * 40,
        ease: 'Power2',
        onComplete: () => ripple.destroy()
      })
    }
    
    // 4. 能量爆发点（中心爆发）
    for (let i = 0; i < 4; i++) {
      const burst = this.scene.add.circle(
        x,
        y,
        Phaser.Math.Between(4, 8),
        [0xffffff, 0x00ff00, 0x88ff88, 0x44ff44][i],
        1.0
      )
      burst.setDepth(7)
      
      this.scene.tweens.add({
        targets: burst,
        scale: { from: 0.3, to: 3.0 },
        alpha: 0,
        x: burst.x - direction * Phaser.Math.Between(10, 30),
        y: burst.y + Phaser.Math.Between(-10, 10),
        duration: 300,
        delay: i * 25,
        ease: 'Power1',
        onComplete: () => burst.destroy()
      })
    }
  }
  
  createProjectileHit(x, y) {
    // 超华丽的投射物命中爆炸效果
    
    // 1. 多层强烈爆炸冲击波
    const explosionLayers = [
      { radius: 25, color: 0xffffff, alpha: 1.0, scale: 4.5, delay: 0 },
      { radius: 22, color: 0x00ff00, alpha: 0.95, scale: 4.0, delay: 15 },
      { radius: 20, color: 0x88ff88, alpha: 0.9, scale: 3.5, delay: 30 },
      { radius: 18, color: 0x44ff44, alpha: 0.85, scale: 3.0, delay: 45 },
      { radius: 15, color: 0xffffff, alpha: 1.0, scale: 2.5, delay: 60 }
    ]
    
    explosionLayers.forEach((layer, index) => {
      const explosion = this.scene.add.circle(x, y, layer.radius, layer.color, layer.alpha)
      explosion.setDepth(7 + index)
      
      // 添加外发光
      const glow = this.scene.add.circle(x, y, layer.radius + 5, layer.color, layer.alpha * 0.4)
      glow.setDepth(6)
      
      this.scene.tweens.add({
        targets: explosion,
        scale: layer.scale,
        alpha: 0,
        duration: 400 + index * 30,
        delay: layer.delay,
        ease: 'Power2',
        onComplete: () => explosion.destroy()
      })
      
      this.scene.tweens.add({
        targets: glow,
        scale: layer.scale * 1.4,
        alpha: 0,
        duration: 450 + index * 30,
        delay: layer.delay,
        ease: 'Power2',
        onComplete: () => glow.destroy()
      })
    })
    
    // 2. 大量爆炸粒子（多色能量粒子，带旋转）
    const particleColors = [0x00ff00, 0x88ff88, 0xffffff, 0x44ff44, 0xccffcc, 0x88ffff]
    for (let i = 0; i < 30; i++) {
      const angle = (i / 30) * Math.PI * 2
      const distance = Phaser.Math.Between(40, 90)
      const color = particleColors[Phaser.Math.Between(0, particleColors.length - 1)]
      const size = Phaser.Math.Between(4, 7)
      
      const particle = this.scene.add.circle(
        x,
        y,
        size,
        color,
        1.0
      )
      particle.setDepth(7)
      
      // 添加旋转和缩放动画
      this.scene.tweens.add({
        targets: particle,
        rotation: Phaser.Math.Between(-Math.PI * 3, Math.PI * 3),
        scale: { from: 0.6, to: 1.6 },
        duration: 600,
        yoyo: true
      })
      
      // 添加闪烁
      this.scene.tweens.add({
        targets: particle,
        alpha: { from: 0.7, to: 1.0 },
        duration: 120,
        yoyo: true,
        repeat: 2
      })
      
      this.scene.tweens.add({
        targets: particle,
        x: particle.x + Math.cos(angle) * distance,
        y: particle.y + Math.sin(angle) * distance,
        alpha: 0,
        scale: 0,
        duration: Phaser.Math.Between(500, 800),
        ease: 'Power2',
        onComplete: () => particle.destroy()
      })
    }
    
    // 3. 中心强烈闪光（多层）
    for (let i = 0; i < 4; i++) {
      const flash = this.scene.add.circle(
        x,
        y,
        14 - i * 3,
        [0xffffff, 0x00ff00, 0x88ff88, 0x44ff44][i],
        1.0 - i * 0.2
      )
      flash.setDepth(8 + i)
      
      this.scene.tweens.add({
        targets: flash,
        scale: 3.5 + i * 0.8,
        alpha: 0,
        duration: 180 - i * 30,
        delay: i * 15,
        ease: 'Power1',
        onComplete: () => flash.destroy()
      })
    }
    
    // 4. 多层能量波纹
    for (let i = 0; i < 3; i++) {
      const ripple = this.scene.add.graphics()
      ripple.lineStyle(4 - i, 0x00ff00, 0.8 - i * 0.2)
      ripple.strokeCircle(0, 0, 20 + i * 3)
      
      // 添加内部能量线
      ripple.lineStyle(2 - i * 0.5, 0xffffff, 0.9 - i * 0.15)
      ripple.strokeCircle(0, 0, 12 + i * 2)
      
      ripple.x = x
      ripple.y = y
      ripple.setDepth(6)
      
      this.scene.tweens.add({
        targets: ripple,
        scale: 5 + i * 0.5,
        alpha: 0,
        duration: 500 + i * 50,
        delay: i * 50,
        ease: 'Power2',
        onComplete: () => ripple.destroy()
      })
    }
    
    // 5. 能量爆发点（随机位置）
    for (let i = 0; i < 6; i++) {
      const burstX = x + Phaser.Math.Between(-15, 15)
      const burstY = y + Phaser.Math.Between(-15, 15)
      const burst = this.scene.add.circle(
        burstX,
        burstY,
        Phaser.Math.Between(4, 7),
        particleColors[Phaser.Math.Between(0, particleColors.length - 1)],
        1.0
      )
      burst.setDepth(7)
      
      this.scene.tweens.add({
        targets: burst,
        scale: { from: 0.4, to: 3.0 },
        alpha: 0,
        duration: 350,
        delay: i * 40,
        ease: 'Power1',
        onComplete: () => burst.destroy()
      })
    }
  }

  specialAttack(enemies) {
    if (this.config.id === 'bomb') {
      // 炸弹：范围伤害 - 精细效果
      const bomb = this.createBomb(this.player.x, this.player.y)
      
      this.scene.tweens.add({
        targets: bomb,
        scale: 1.2,
        duration: 200,
        yoyo: true,
        repeat: 4,
        onComplete: () => {
          // 爆炸效果
          this.createBombExplosion(bomb.x, bomb.y)
          
          // 伤害范围内的敌人
          enemies.forEach(enemy => {
            if (!enemy || !enemy.active) return
            
            const distance = Phaser.Math.Distance.Between(
              bomb.x,
              bomb.y,
              enemy.x,
              enemy.y
            )
            
            if (distance < this.config.range) {
              // 检查敌人是否已死亡
              if (enemy.isDead || !enemy.active) return
              
              // 计算伤害：武器基础伤害 + 玩家攻击力加成（确保至少造成1点伤害）
              const totalDamage = this.computeDamage(enemy)
        const killed = enemy.takeDamage(totalDamage)
              this.applyAffixOnHit(enemy, totalDamage, killed)
              this.createHitEffect(enemy.x, enemy.y)
              // 注意：不在这里移除敌人，让GameScene统一处理
            }
          })
          
          bomb.destroy()
        }
      })
    } else if (this.config.id === 'laser') {
      // 激光：直线穿透伤害 - 精细效果
      const direction = this.player.flipX ? -1 : 1
      this.createLaserBeam(this.player.x, this.player.y, direction)
      
      // 伤害直线上的敌人（只攻击前方，不攻击身后）
      // 激光特效宽度是80像素（width * 4），长度是range，所以判定范围要匹配
      enemies.forEach(enemy => {
        if (!enemy || !enemy.active) return
        
        const dx = enemy.x - this.player.x
        const dy = enemy.y - this.player.y
        const distance = Math.sqrt(dx * dx + dy * dy)
        
        // 只攻击前方的敌人（方向检查），包括身前很近的敌人
        const isInFront = (direction > 0 && dx >= -20) || (direction < 0 && dx <= 20)  // 允许身前20像素内的敌人
        if (!isInFront) return // 身后的敌人不攻击
        
        // 激光特效长度是range，宽度是80像素，所以判定范围要匹配
        const laserRange = this.config.range * 1.0  // 水平范围匹配激光长度
        const laserWidth = 80  // 垂直范围匹配激光宽度（width * 4）
        
        // 简化的判定：只要在激光路径的矩形范围内就可以攻击
        const horizontalDistance = Math.abs(dx)
        const verticalDistance = Math.abs(dy)
        
        // 水平方向：在激光长度范围内
        // 垂直方向：在激光宽度范围内（40像素上下各40像素）
        if (horizontalDistance <= laserRange && verticalDistance <= laserWidth / 2 && isInFront) {
          // 检查敌人是否已死亡
          if (enemy.isDead || !enemy.active) return
          
          // 计算伤害：武器基础伤害 + 玩家攻击力加成（确保至少造成1点伤害）
          const totalDamage = this.computeDamage(enemy)
          const killed = enemy.takeDamage(totalDamage)
          this.applyAffixOnHit(enemy, totalDamage, killed)
          this.createHitEffect(enemy.x, enemy.y)
          // 注意：不在这里移除敌人，让GameScene统一处理
        }
      })
    }
  }
  
  createBomb(x, y) {
    // 创建精细的炸弹
    const graphics = this.scene.add.graphics()
    graphics.fillStyle(0xff0000, 1)
    graphics.fillCircle(10, 10, 10)
    graphics.fillStyle(0x000000, 1)
    graphics.fillCircle(10, 10, 6)
    graphics.fillStyle(0xffff00, 1)
    graphics.fillRect(8, 8, 4, 4)
    graphics.generateTexture('bomb', 20, 20)
    graphics.destroy()
    
    const bomb = this.scene.add.sprite(x, y, 'bomb')
    return bomb
  }
  
  createBombExplosion(x, y) {
    // 创建超震撼的炸弹爆炸效果 - 多层冲击波、大量粒子和强烈闪光
    
    // 1. 多层强烈爆炸冲击波（从内到外）
    const explosionLayers = [
      { radius: this.config.range * 0.2, color: 0xffffff, alpha: 1.0, scale: 3.5, delay: 0 },      // 白色核心
      { radius: this.config.range * 0.22, color: 0xffff88, alpha: 1.0, scale: 3.2, delay: 20 },     // 亮黄色
      { radius: this.config.range * 0.25, color: 0xffff00, alpha: 0.95, scale: 3.0, delay: 40 },   // 黄色
      { radius: this.config.range * 0.28, color: 0xffaa00, alpha: 0.9, scale: 2.7, delay: 60 },     // 橙色
      { radius: this.config.range * 0.32, color: 0xff6600, alpha: 0.85, scale: 2.4, delay: 80 },    // 深橙
      { radius: this.config.range * 0.35, color: 0xff0000, alpha: 0.8, scale: 2.2, delay: 100 },    // 红色
      { radius: this.config.range * 0.4, color: 0xff4444, alpha: 0.6, scale: 2.0, delay: 120 }      // 暗红色外层
    ]
    
    explosionLayers.forEach((layer, index) => {
      const explosion = this.scene.add.circle(
        x,
        y,
        layer.radius,
        layer.color,
        layer.alpha
      )
      explosion.setDepth(7 + index)
      
      // 添加强烈外发光
      const glow = this.scene.add.circle(
        x,
        y,
        layer.radius + 8,
        layer.color,
        layer.alpha * 0.4
      )
      glow.setDepth(6)
      
      // 添加第二层外发光
      const outerGlow = this.scene.add.circle(
        x,
        y,
        layer.radius + 15,
        layer.color,
        layer.alpha * 0.2
      )
      outerGlow.setDepth(5)
      
      this.scene.tweens.add({
        targets: explosion,
        scale: layer.scale,
        alpha: 0,
        duration: 600 - index * 40,
        delay: layer.delay,
        ease: 'Power2',
        onComplete: () => explosion.destroy()
      })
      
      this.scene.tweens.add({
        targets: glow,
        scale: layer.scale * 1.5,
        alpha: 0,
        duration: 650 - index * 40,
        delay: layer.delay,
        ease: 'Power2',
        onComplete: () => glow.destroy()
      })
      
      this.scene.tweens.add({
        targets: outerGlow,
        scale: layer.scale * 2.0,
        alpha: 0,
        duration: 700 - index * 40,
        delay: layer.delay,
        ease: 'Power2',
        onComplete: () => outerGlow.destroy()
      })
    })
    
    // 2. 超大量爆炸粒子（多色、多速度、带旋转）
    const particleColors = [0xff0000, 0xffaa00, 0xffff00, 0xff8844, 0xffffff, 0xff6600, 0xffcc88]
    for (let i = 0; i < 60; i++) {
      const angle = (i / 60) * Math.PI * 2
      const distance = Phaser.Math.Between(50, 150)
      const color = particleColors[Phaser.Math.Between(0, particleColors.length - 1)]
      const size = Phaser.Math.Between(4, 9)
      
      const particle = this.scene.add.circle(
        x,
        y,
        size,
        color,
        1.0
      )
      particle.setDepth(7)
      
      // 添加强烈旋转和缩放动画
      this.scene.tweens.add({
        targets: particle,
        rotation: Phaser.Math.Between(-Math.PI * 4, Math.PI * 4),
        scale: { from: 0.5, to: 1.8 },
        duration: 800,
        yoyo: true
      })
      
      // 添加闪烁
      this.scene.tweens.add({
        targets: particle,
        alpha: { from: 0.6, to: 1.0 },
        duration: 150,
        yoyo: true,
        repeat: 2
      })
      
      this.scene.tweens.add({
        targets: particle,
        x: particle.x + Math.cos(angle) * distance,
        y: particle.y + Math.sin(angle) * distance,
        alpha: 0,
        scale: 0,
        duration: Phaser.Math.Between(600, 1000),
        ease: 'Power2',
        onComplete: () => particle.destroy()
      })
    }
    
    // 3. 中心超强烈闪光（多层）
    for (let i = 0; i < 5; i++) {
      const flash = this.scene.add.circle(
        x,
        y,
        20 - i * 3,
        [0xffffff, 0xffff88, 0xffff00, 0xffaa00, 0xff6600][i],
        1.0 - i * 0.15
      )
      flash.setDepth(9 + i)
      
      this.scene.tweens.add({
        targets: flash,
        scale: 4.0 + i * 0.8,
        alpha: 0,
        duration: 250 - i * 30,
        delay: i * 25,
        ease: 'Power1',
        onComplete: () => flash.destroy()
      })
    }
    
    // 4. 多层能量波纹（向外扩散的圆形波纹）
    for (let i = 0; i < 5; i++) {
      const ripple = this.scene.add.graphics()
      ripple.lineStyle(5 - i, 0xffaa00, 0.8 - i * 0.12)
      ripple.strokeCircle(0, 0, this.config.range * 0.3 + i * 5)
      
      // 添加内部能量线
      ripple.lineStyle(3 - i * 0.5, 0xffffff, 0.9 - i * 0.1)
      ripple.strokeCircle(0, 0, this.config.range * 0.2 + i * 3)
      
      ripple.x = x
      ripple.y = y
      ripple.setDepth(6)
      
      this.scene.tweens.add({
        targets: ripple,
        scale: 6 + i * 0.5,
        alpha: 0,
        duration: 800 + i * 50,
        delay: i * 60,
        ease: 'Power2',
        onComplete: () => ripple.destroy()
      })
    }
    
    // 5. 能量爆发点（随机位置的大量小爆发）
    for (let i = 0; i < 12; i++) {
      const burstX = x + Phaser.Math.Between(-this.config.range * 0.3, this.config.range * 0.3)
      const burstY = y + Phaser.Math.Between(-this.config.range * 0.3, this.config.range * 0.3)
      const burst = this.scene.add.circle(
        burstX,
        burstY,
        Phaser.Math.Between(5, 10),
        particleColors[Phaser.Math.Between(0, particleColors.length - 1)],
        1.0
      )
      burst.setDepth(7)
      
      this.scene.tweens.add({
        targets: burst,
        scale: { from: 0.3, to: 4.0 },
        alpha: 0,
        duration: 400,
        delay: i * 35,
        ease: 'Power1',
        onComplete: () => burst.destroy()
      })
    }
  }
  
  createLaserBeam(x, y, direction) {
    // 创建超华丽的激光束 - 多层光晕、大量能量粒子和强烈光效
    
    const length = this.config.range
    const width = 20
    
    // 1. 激光最外层光晕（紫色，最外层，更宽）
    const outerGlow = this.scene.add.graphics()
    outerGlow.fillStyle(0xff00ff, 0.5)
    outerGlow.fillRect(0, -width * 2, length, width * 4)
    outerGlow.x = x
    outerGlow.y = y
    outerGlow.setScale(direction, 1)
    outerGlow.setDepth(4)
    
    // 2. 激光外层光晕（亮紫色）
    const outerMidGlow = this.scene.add.graphics()
    outerMidGlow.fillStyle(0xff88ff, 0.6)
    outerMidGlow.fillRect(0, -width * 1.6, length, width * 3.2)
    outerMidGlow.x = x
    outerMidGlow.y = y
    outerMidGlow.setScale(direction, 1)
    outerMidGlow.setDepth(4)
    
    // 3. 激光中层光晕（亮紫色）
    const midGlow = this.scene.add.graphics()
    midGlow.fillStyle(0xffaaff, 0.7)
    midGlow.fillRect(0, -width * 1.3, length, width * 2.6)
    midGlow.x = x
    midGlow.y = y
    midGlow.setScale(direction, 1)
    midGlow.setDepth(5)
    
    // 4. 激光核心（超亮白色）
    const laser = this.scene.add.graphics()
    laser.fillStyle(0xffffff, 1.0)
    laser.fillRect(0, -width/2, length, width)
    // 添加内部高光
    laser.fillStyle(0x88ccff, 0.9)
    laser.fillRect(0, -width/3, length, width * 2/3)
    // 添加中心超亮核心
    laser.fillStyle(0xffffff, 1.0)
    laser.fillRect(0, -width/4, length, width/2)
    laser.x = x
    laser.y = y
    laser.setScale(direction, 1)
    laser.setDepth(6)
    
    // 5. 大量激光能量粒子（沿激光路径分布，更密集）
    for (let i = 0; i < 40; i++) {
      const particleX = x + (i / 40) * length * direction
      const particleY = y + Phaser.Math.Between(-12, 12)
      const size = Phaser.Math.Between(4, 8)
      const colors = [0xff00ff, 0xffffff, 0xff88ff, 0x88ccff]
      const color = colors[Phaser.Math.Between(0, colors.length - 1)]
      
      const particle = this.scene.add.circle(
        particleX,
        particleY,
        size,
        color,
        1.0
      )
      particle.setDepth(7)
      
      // 添加强烈闪烁和缩放动画
      this.scene.tweens.add({
        targets: particle,
        scale: { from: 0.3, to: 2.0 },
        alpha: { from: 0.4, to: 1.0 },
        duration: 200,
        yoyo: true,
        repeat: 1
      })
      
      // 添加旋转
      this.scene.tweens.add({
        targets: particle,
        rotation: Phaser.Math.Between(-Math.PI * 2, Math.PI * 2),
        duration: 300
      })
      
      this.scene.tweens.add({
        targets: particle,
        alpha: 0,
        scale: 0,
        duration: 400,
        delay: i * 8,
        onComplete: () => particle.destroy()
      })
    }
    
    // 6. 激光发射点超强闪光
    for (let i = 0; i < 4; i++) {
      const flash = this.scene.add.circle(
        x,
        y,
        16 - i * 3,
        [0xffffff, 0xff00ff, 0xff88ff, 0x88ccff][i],
        1.0 - i * 0.2
      )
      flash.setDepth(8 + i)
      
      this.scene.tweens.add({
        targets: flash,
        scale: 3.5 + i * 0.8,
        alpha: 0,
        duration: 200 - i * 30,
        delay: i * 15,
        ease: 'Power1',
        onComplete: () => flash.destroy()
      })
    }
    
    // 7. 多层激光能量波纹（从发射点向外）
    for (let i = 0; i < 4; i++) {
      const ripple = this.scene.add.graphics()
      ripple.lineStyle(4 - i, 0xff00ff, 0.8 - i * 0.15)
      ripple.strokeCircle(0, 0, 12 + i * 2)
      
      // 添加内部能量线
      ripple.lineStyle(2 - i * 0.4, 0xffffff, 0.9 - i * 0.1)
      ripple.strokeCircle(0, 0, 8 + i * 1.5)
      
      ripple.x = x
      ripple.y = y
      ripple.setDepth(5)
      
      this.scene.tweens.add({
        targets: ripple,
        scale: 4 + i * 0.5,
        alpha: 0,
        duration: 350 + i * 50,
        delay: i * 40,
        ease: 'Power2',
        onComplete: () => ripple.destroy()
      })
    }
    
    // 8. 激光路径上的能量爆发点
    for (let i = 0; i < 8; i++) {
      const burstX = x + (i / 8) * length * direction
      const burstY = y + Phaser.Math.Between(-10, 10)
      const burst = this.scene.add.circle(
        burstX,
        burstY,
        Phaser.Math.Between(5, 9),
        [0xff00ff, 0xffffff, 0xff88ff][Phaser.Math.Between(0, 2)],
        1.0
      )
      burst.setDepth(7)
      
      this.scene.tweens.add({
        targets: burst,
        scale: { from: 0.5, to: 2.5 },
        alpha: 0,
        duration: 300,
        delay: i * 30,
        ease: 'Power1',
        onComplete: () => burst.destroy()
      })
    }
    
    // 动画：所有激光层同时淡出
    const fadeOut = () => {
      this.scene.tweens.add({
        targets: [laser, midGlow, outerMidGlow, outerGlow],
        alpha: 0,
        duration: 400,
        onComplete: () => {
          laser.destroy()
          midGlow.destroy()
          outerMidGlow.destroy()
          outerGlow.destroy()
        }
      })
    }
    
    this.scene.time.delayedCall(250, fadeOut)
  }

  playAttackSound() {
    // 使用Web Audio API创建简单的攻击音效（挥剑声）
    try {
      // 尝试获取Phaser的音频上下文，如果没有则创建新的
      let audioContext
      if (this.scene.sound && this.scene.sound.context) {
        audioContext = this.scene.sound.context
      } else {
        audioContext = new (window.AudioContext || window.webkitAudioContext)()
      }
      
      // 检查 AudioContext 状态，如果已关闭则无法使用
      if (!audioContext || audioContext.state === 'closed') {
        return
      }
      
      // 如果处于 suspended 状态，尝试恢复（确保不是 closed 状态）
      if (audioContext.state === 'suspended') {
        audioContext.resume().catch((error) => {
          // 如果恢复失败（可能是 closed 状态），静默处理
          return
        })
      } else if (audioContext.state === 'closed') {
        // 如果已经关闭，无法使用
        return
      }
      
      const oscillator = audioContext.createOscillator()
      const gainNode = audioContext.createGain()
      
      oscillator.connect(gainNode)
      gainNode.connect(audioContext.destination)
      
      // 创建快速的"嗖"声（挥剑声）
      oscillator.type = 'sawtooth'
      oscillator.frequency.setValueAtTime(300, audioContext.currentTime)
      oscillator.frequency.exponentialRampToValueAtTime(150, audioContext.currentTime + 0.15)
      
      gainNode.gain.setValueAtTime(0.2, audioContext.currentTime)
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.15)
      
      oscillator.start(audioContext.currentTime)
      oscillator.stop(audioContext.currentTime + 0.15)
    } catch (e) {
      // 如果Web Audio API不可用，静默失败
      console.log('Audio not available')
    }
  }
  
  // 创建闪电链效果
  createLightningChainEffect(x, y, baseDamage) {
    if (!this.scene || !this.scene.tempItemEffects?.tempLightningChain) return
    
    const config = this.scene.tempItemEffects.tempLightningChain
    const radius = config.radius || 150
    const damageMultiplier = config.damage || 0.4
    const chainDamage = Math.floor(baseDamage * damageMultiplier)
    
    // 找到附近的敌人
    const nearbyEnemies = this.scene.enemies.filter(enemy => {
      if (!enemy || enemy.isDead || !enemy.active) return false
      const dx = enemy.x - x
      const dy = enemy.y - y
      const distance = Math.sqrt(dx * dx + dy * dy)
      return distance <= radius
    })
    
    if (nearbyEnemies.length === 0) return
    
    // 对每个附近敌人造成伤害
    nearbyEnemies.forEach(enemy => {
      const dx = enemy.x - x
      const dy = enemy.y - y
      const distance = Math.sqrt(dx * dx + dy * dy)
      
      // 创建闪电视觉效果
      const lightning = this.scene.add.graphics()
      lightning.lineStyle(3, 0xffff00, 0.9)
      lightning.beginPath()
      lightning.moveTo(x, y)
      
      // 创建锯齿状闪电路径
      const steps = 8
      for (let i = 1; i <= steps; i++) {
        const t = i / steps
        const targetX = x + dx * t + Phaser.Math.Between(-10, 10)
        const targetY = y + dy * t + Phaser.Math.Between(-10, 10)
        lightning.lineTo(targetX, targetY)
      }
      lightning.strokePath()
      
      // 添加闪电粒子
      for (let i = 0; i < 5; i++) {
        const t = Math.random()
        const px = x + dx * t
        const py = y + dy * t
        const spark = this.scene.add.circle(px, py, 4, 0xffff00, 1)
        this.scene.tweens.add({
          targets: spark,
          alpha: 0,
          scale: 0,
          duration: 200,
          onComplete: () => spark.destroy()
        })
      }
      
      // 淡出闪电
      this.scene.tweens.add({
        targets: lightning,
        alpha: 0,
        duration: 300,
        onComplete: () => lightning.destroy()
      })
      
      // 造成伤害
      enemy.takeDamage(chainDamage)
      this.scene.showFloatingText(enemy.x, enemy.y - 30, `闪电 ${chainDamage}`, 0xffff00)
    })
    
    this.scene.showFloatingText(x, y - 20, '⚡ 闪电链!', 0xffff00)
  }
  
  update(delta) {
    // 使用实际delta时间，如果没有提供则使用默认值（假设60fps）
    const deltaTime = delta || 16
    if (this.cooldown > 0) {
      this.cooldown -= deltaTime
    }
    
    // 清理已销毁的投射物
    this.projectiles = this.projectiles.filter(p => p && p.active)

    if (this.chainBonusActive && this.scene.time.now >= this.chainBonusExpires) {
      this.chainBonusActive = false
    }
  }
}

