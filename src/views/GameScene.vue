<template>
  <div>
  <div id="game-container"></div>
    <div v-if="showAttributes" class="attributes-overlay">
      <div class="attributes-panel">
        <div class="attributes-header">
          <h2>属性详情</h2>
          <button class="close-btn" @click="closeAttributes">返回游戏</button>
        </div>
        <div class="attributes-section">
          <h3>基本信息</h3>
          <div class="attr-grid">
            <div class="attr-item">
              <span class="attr-label">等级</span>
              <span class="attr-value">{{ attributesData.level || 1 }}</span>
            </div>
            <div class="attr-item">
              <span class="attr-label">金币</span>
              <span class="attr-value">{{ attributesData.gold || 0 }}</span>
            </div>
            <div class="attr-item">
              <span class="attr-label">经验</span>
              <span class="attr-value">{{ attributesData.exp || 0 }}</span>
            </div>
            <div class="attr-item">
            </div>
          </div>
        </div>
        <div class="attributes-section">
          <h3>属性</h3>
          <div class="attr-grid">
            <div class="attr-item">
              <span class="attr-label">生命值</span>
              <span class="attr-value">{{ formatNumber(attributesData.health || 100) }}</span>
            </div>
            <div class="attr-item">
              <span class="attr-label">攻击力</span>
              <span class="attr-value">{{ formatNumber(attributesData.attack || 10) }}</span>
            </div>
            <div class="attr-item">
              <span class="attr-label">防御力</span>
              <span class="attr-value">{{ formatNumber(attributesData.defense || 5) }}</span>
            </div>
            <div class="attr-item">
              <span class="attr-label">速度</span>
              <span class="attr-value">{{ formatNumber(attributesData.speed || 200) }}</span>
            </div>
            <div class="attr-item">
              <span class="attr-label">暴击率</span>
              <span class="attr-value">{{ formatNumber(attributesData.critRate || 5) }}%</span>
            </div>
            <div class="attr-item">
              <span class="attr-label">暴击伤害</span>
              <span class="attr-value">{{ formatNumber(attributesData.critDamage || 150) }}%</span>
            </div>
            <div class="attr-item">
              <span class="attr-label">攻速</span>
              <span class="attr-value">{{ formatNumber(attributesData.attackSpeed || 100) }}%</span>
            </div>
            <div class="attr-item">
              <span class="attr-label">生命恢复</span>
              <span class="attr-value">{{ formatNumber(attributesData.healthRegen || 0) }}/s</span>
            </div>
            <div class="attr-item">
              <span class="attr-label">生命偷取</span>
              <span class="attr-value">{{ formatNumber(attributesData.lifeSteal || 0) }}%</span>
            </div>
            <div class="attr-item">
              <span class="attr-label">伤害减免</span>
              <span class="attr-value">{{ formatNumber(attributesData.damageReduction || 0) }}%</span>
            </div>
          </div>
        </div>
        <!-- 永久道具 -->
        <div v-if="activeItems.length > 0" class="attributes-section">
          <h3>🎁 道具</h3>
          <div class="items-grid">
            <div 
              v-for="item in activeItems" 
              :key="item.id"
              class="item-card"
            >
              <div class="item-header">
                <span class="item-icon">{{ item.icon }}</span>
                <span class="item-name">{{ item.name }}</span>
              </div>
              <div class="item-description">{{ item.description }}</div>
              <div v-if="item.details && item.details.length > 0" class="item-details">
                <div v-for="(detail, index) in item.details" :key="index" class="item-detail">
                  {{ detail }}
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 仅在本局生效的道具 -->
        <div v-if="tempActiveItems.length > 0" class="attributes-section">
          <h3>🧪 仅在本局生效的道具</h3>
          <div class="items-grid">
            <div 
              v-for="item in tempActiveItems" 
              :key="item.id"
              class="item-card"
            >
              <div class="item-header">
                <span class="item-icon">{{ item.icon }}</span>
                <span class="item-name">{{ item.name }}</span>
              </div>
              <div class="item-description">{{ item.description }}</div>
              <div v-if="item.details && item.details.length > 0" class="item-details">
                <div v-for="(detail, index) in item.details" :key="index" class="item-detail">
                  {{ detail }}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { onMounted, onUnmounted, ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Phaser from 'phaser'
import { GameScene as PhaserGameScene } from '../game/scenes/GameScene'
import { GAME_CONFIG, SHOP_ITEMS } from '../config/gameConfig'
import { Storage } from '../utils/storage'
import { patchLevelData, resolveLevelType } from '../game/utils/patchLevelData'

export default {
  name: 'GameScene',
  setup() {
    const route = useRoute()
    const router = useRouter()
    let game = null
    let gameEndHandler = null
    let restartLevelHandler = null
    let openAttributesHandler = null
    let resizeHandler = null
    let isNavigating = false // 移到外部，防止重复导航
    const showAttributes = ref(false)
    const attributesData = ref(Storage.getOrCreatePlayerData())

    const resumeGame = () => {
      if (game && game.scene) {
        try {
          game.scene.resume('GameScene')
        } catch (error) {
          console.warn('恢复游戏场景失败:', error)
        }
        try {
          const activeScene = game.scene.getScene('GameScene')
          if (activeScene?.physics?.resume) {
            activeScene.physics.resume()
          }
          if (activeScene?.sys?.resume) {
            activeScene.sys.resume()
          }
        } catch (error) {
          console.warn('恢复游戏系统失败:', error)
        }
      }
    }

    const closeAttributes = () => {
      showAttributes.value = false
      resumeGame()
    }

    // 处理键盘事件（T键关闭属性界面）
    const handleKeyDown = (event) => {
      if (event.key === 'T' || event.key === 't') {
        if (showAttributes.value) {
          closeAttributes()
        }
      }
    }

    onMounted(() => {
      const levelId = parseInt(route.params.levelId) || 1
      console.log('GameScene组件挂载，关卡ID:', levelId)
      let preprocessedLevelData = null
      const customLayout = Storage.getLevelLayout?.(levelId)
      if (customLayout) {
        try {
          preprocessedLevelData = patchLevelData(customLayout, resolveLevelType(levelId))
          console.log('应用自定义关卡数据补丁', preprocessedLevelData)
        } catch (error) {
          console.warn('预处理关卡数据失败，使用默认布局', error)
          preprocessedLevelData = null
        }
      }
      
      // 确保之前的游戏实例已销毁
      const existingContainer = document.getElementById('game-container')
      if (existingContainer) {
        // 清空容器
        existingContainer.innerHTML = ''
      }
      
      const config = {
        ...GAME_CONFIG,
        width: window.innerWidth,
        height: window.innerHeight,
        parent: 'game-container',
        scene: [PhaserGameScene],
        scale: {
          mode: Phaser.Scale.RESIZE,
          autoCenter: Phaser.Scale.CENTER_BOTH,
          resizeInterval: 0
        }
      }
      
      try {
        game = new Phaser.Game(config)
        console.log('Phaser游戏实例创建成功')
      } catch (error) {
        console.error('创建Phaser游戏实例失败:', error)
        return
      }
      
      // 监听窗口大小变化
      resizeHandler = () => {
        if (game && game.scale) {
          game.scale.resize(window.innerWidth, window.innerHeight)
        }
      }
      window.addEventListener('resize', resizeHandler)
      
      // 启动场景时传递关卡ID
      game.scene.start('GameScene', { levelId, patchedLevelData: preprocessedLevelData })
      
      // 监听游戏结束事件
      gameEndHandler = (event) => {
        if (isNavigating) {
          console.log('已经在导航中，忽略重复事件')
          return
        }
        isNavigating = true
        
        const { victory, levelId, gold, exp, unlockedItems = [] } = event.detail
        
        console.log('收到gameEnd事件，准备导航', { victory, levelId })
        
        // 立即销毁游戏，防止继续运行
        if (game) {
          try {
            // 停止所有场景
            if (game.scene && game.scene.getScene('GameScene')) {
              const scene = game.scene.getScene('GameScene')
              if (scene.physics) scene.physics.pause()
              if (scene.sys) scene.sys.pause()
              game.scene.stop('GameScene')
            }
            // 销毁游戏实例
            game.destroy(true)
            game = null
            console.log('游戏实例已销毁')
          } catch (e) {
            console.error('销毁游戏时出错:', e)
          }
        }
        
        // 移除事件监听器，防止重复触发
        window.removeEventListener('gameEnd', gameEndHandler)
        
        // 清空游戏容器
        const container = document.getElementById('game-container')
        if (container) {
          container.innerHTML = ''
        }
        
        // 跳转到GameOver页面显示结果
        setTimeout(() => {
          const queryParams = {
            victory: victory ? 'true' : 'false',
            levelId: levelId.toString(),
            gold: gold.toString(),
            exp: exp.toString()
          }
          if (unlockedItems && unlockedItems.length > 0) {
            queryParams.unlocked = JSON.stringify(unlockedItems)
          }
          router.push({
            path: '/gameover',
            query: queryParams
          }).catch(err => {
            console.error('路由跳转失败:', err)
            isNavigating = false
          })
        }, 50)
      }
      window.addEventListener('gameEnd', gameEndHandler)
      
      // 监听重新挑战事件
      restartLevelHandler = (event) => {
        if (isNavigating) {
          console.log('已经在导航中，忽略重复事件')
          return
        }
        isNavigating = true
        
        const { levelId } = event.detail
        console.log('收到restartLevel事件，准备重新开始关卡', { levelId })
        
        // 立即销毁游戏，防止继续运行
        if (game) {
          try {
            // 停止所有场景
            if (game.scene && game.scene.getScene('GameScene')) {
              const scene = game.scene.getScene('GameScene')
              if (scene.physics) scene.physics.pause()
              if (scene.sys) scene.sys.pause()
              game.scene.stop('GameScene')
            }
            // 销毁游戏实例
            game.destroy(true)
            game = null
            console.log('游戏实例已销毁')
          } catch (e) {
            console.error('销毁游戏时出错:', e)
          }
        }
        
        // 移除事件监听器，防止重复触发
        window.removeEventListener('restartLevel', restartLevelHandler)
        
        // 清空游戏容器
        const container = document.getElementById('game-container')
        if (container) {
          container.innerHTML = ''
        }
        
        // 重新开始关卡 - 使用location.reload确保完全重新加载
        setTimeout(() => {
          // 先尝试路由跳转
          router.push(`/game/${levelId}`).then(() => {
            // 路由跳转成功后，强制刷新页面以确保完全重新加载
            window.location.reload()
          }).catch(err => {
            console.error('路由跳转失败:', err)
            // 如果路由跳转失败，直接刷新页面
            window.location.reload()
            isNavigating = false
          })
        }, 100)
      }
      window.addEventListener('restartLevel', restartLevelHandler)
      
      // 监听打开属性页面事件
      openAttributesHandler = () => {
        attributesData.value = Storage.getOrCreatePlayerData()
        showAttributes.value = true
      }
      window.addEventListener('openAttributes', openAttributesHandler)
      
      // 监听键盘事件（T键关闭属性界面）
      window.addEventListener('keydown', handleKeyDown)
    })

    onUnmounted(() => {
      console.log('GameScene组件卸载，清理资源')
      
      // 移除所有事件监听器
      if (resizeHandler) {
        window.removeEventListener('resize', resizeHandler)
      }
      if (gameEndHandler) {
        window.removeEventListener('gameEnd', gameEndHandler)
      }
      if (restartLevelHandler) {
        window.removeEventListener('restartLevel', restartLevelHandler)
      }
      if (openAttributesHandler) {
        window.removeEventListener('openAttributes', openAttributesHandler)
      }
      window.removeEventListener('keydown', handleKeyDown)
      
      // 销毁游戏实例
      if (game) {
        try {
          // 先停止所有场景
          if (game.scene) {
            game.scene.stop('GameScene')
          }
          // 然后销毁游戏
          game.destroy(true)
          game = null
        } catch (e) {
          console.error('卸载时销毁游戏失败:', e)
        }
      }
      showAttributes.value = false
    })

    const formatNumber = (value) => {
      if (value === null || value === undefined) return '0'
      const num = Number(value)
      if (isNaN(num)) return '0'
      // 如果是整数，直接返回整数形式
      if (num % 1 === 0) return num.toString()
      // 否则最多保留两位小数
      return num.toFixed(2).replace(/\.?0+$/, '')
    }

    const activeItems = computed(() => {
      if (!attributesData.value || !attributesData.value.activeItemEffects) {
        return []
      }
      
      const effects = attributesData.value.activeItemEffects
      const items = []
      
      // 根据效果匹配道具
      if (effects.shield && effects.shield > 0) {
        items.push({
          id: 'shieldGenerator',
          name: '护盾发生器',
          icon: '🛡️',
          description: `进入关卡时获得可吸收${effects.shield}点伤害的护盾`,
          details: [`护盾值: ${effects.shield}`]
        })
      }
      
      if (effects.expBonus && effects.expBonus > 0) {
        items.push({
          id: 'expAmplifier',
          name: '经验增幅器',
          icon: '⭐',
          description: `获得的经验值+${(effects.expBonus * 100).toFixed(0)}%`,
          details: [`经验加成: +${(effects.expBonus * 100).toFixed(0)}%`]
        })
      }
      
      if (effects.goldBonus && effects.goldBonus > 0) {
        items.push({
          id: 'luckCharm',
          name: '幸运符',
          icon: '🍀',
          description: `金币和经验掉落+${(effects.goldBonus * 100).toFixed(0)}%`,
          details: [`金币加成: +${(effects.goldBonus * 100).toFixed(0)}%`, `经验加成: +${(effects.goldBonus * 100).toFixed(0)}%`]
        })
      }
      
      if (effects.piercing) {
        items.push({
          id: 'piercingShot',
          name: '穿透弹',
          icon: '➡️',
          description: '远程武器攻击可以穿透敌人，对一条直线上的所有敌人造成伤害（仅对远程武器生效）',
          details: ['仅对远程武器生效', '攻击可穿透敌人', '对直线上的敌人造成伤害']
        })
      }
      
      if (effects.multiStrike && effects.multiStrike > 0) {
        items.push({
          id: 'multiStrike',
          name: '多重攻击',
          icon: '⚡',
          description: `每次攻击有${(effects.multiStrike * 100).toFixed(0)}%概率触发额外一次攻击`,
          details: [`触发概率: ${(effects.multiStrike * 100).toFixed(0)}%`]
        })
      }
      
      if (effects.freeze) {
        items.push({
          id: 'freezeBullet',
          name: '冰冻弹',
          icon: '❄️',
          description: `攻击有${(effects.freeze.chance * 100).toFixed(0)}%概率冰冻敌人${(effects.freeze.duration / 1000).toFixed(0)}秒`,
          details: [`冰冻概率: ${(effects.freeze.chance * 100).toFixed(0)}%`, `持续时间: ${(effects.freeze.duration / 1000).toFixed(0)}秒`]
        })
      }
      
      if (effects.enemySlow && effects.enemySlow > 0) {
        items.push({
          id: 'slowField',
          name: '减速力场',
          icon: '🐌',
          description: `所有敌人移动速度-${(effects.enemySlow * 100).toFixed(0)}%`,
          details: [`减速效果: -${(effects.enemySlow * 100).toFixed(0)}%`]
        })
      }
      
      if (effects.reflectDamage && effects.reflectDamage > 0) {
        items.push({
          id: 'damageReflect',
          name: '伤害反弹',
          icon: '↩️',
          description: `受到伤害时，反弹${(effects.reflectDamage * 100).toFixed(0)}%伤害给攻击者`,
          details: [`反弹比例: ${(effects.reflectDamage * 100).toFixed(0)}%`]
        })
      }
      
      if (effects.explosionOnKill) {
        items.push({
          id: 'explosionOnKill',
          name: '范围爆炸',
          icon: '💥',
          description: `击败敌人时有${(effects.explosionOnKill.chance * 100).toFixed(0)}%概率产生范围爆炸`,
          details: [`触发概率: ${(effects.explosionOnKill.chance * 100).toFixed(0)}%`, `爆炸范围: ${effects.explosionOnKill.radius || 100}px`]
        })
      }
      
      if (effects.lifeStealMultiplier && effects.lifeStealMultiplier > 1) {
        items.push({
          id: 'lifeStealBoost',
          name: '生命窃取增强',
          icon: '🩸',
          description: `生命偷取效果×${effects.lifeStealMultiplier.toFixed(1)}`,
          details: [`倍率: ×${effects.lifeStealMultiplier.toFixed(1)}`]
        })
      }
      
      if (effects.invincibility && effects.invincibility > 0) {
        items.push({
          id: 'invincibilityPotion',
          name: '无敌药水',
          icon: '✨',
          description: `进入关卡后前${(effects.invincibility / 1000).toFixed(0)}秒无敌`,
          details: [`无敌时间: ${(effects.invincibility / 1000).toFixed(0)}秒`]
        })
      }
      
      if (effects.critChain) {
        items.push({
          id: 'critChain',
          name: '暴击连锁',
          icon: '🔗',
          description: `暴击时有${(effects.critChain.chance * 100).toFixed(0)}%概率触发连锁暴击`,
          details: [`触发概率: ${(effects.critChain.chance * 100).toFixed(0)}%`, `连锁范围: ${effects.critChain.radius || 120}px`]
        })
      }
      
      if (effects.doubleDamage && effects.doubleDamage > 0) {
        items.push({
          id: 'doubleDamage',
          name: '双倍伤害',
          icon: '⚔️',
          description: `前${effects.doubleDamage}次攻击造成双倍伤害`,
          details: [`剩余次数: ${effects.doubleDamage}`]
        })
      }
      
      if (effects.rangeMultiplier && effects.rangeMultiplier > 1) {
        items.push({
          id: 'rangeBoost',
          name: '范围攻击',
          icon: '📏',
          description: `攻击范围扩大${((effects.rangeMultiplier - 1) * 100).toFixed(0)}%`,
          details: [`范围加成: +${((effects.rangeMultiplier - 1) * 100).toFixed(0)}%`]
        })
      }
      
      return items
    })

    const tempActiveItems = computed(() => {
      if (!attributesData.value) {
        return []
      }
      
      // 检查 tempItemEffects 是否存在且不为空
      const tempEffects = attributesData.value.tempItemEffects
      
      // 如果 tempItemEffects 不存在、为 null 或为空对象，返回空数组
      if (!tempEffects || tempEffects === null || (typeof tempEffects === 'object' && Object.keys(tempEffects).length === 0)) {
        return []
      }
      
      const effects = tempEffects
      const items = []
      
      // 根据临时效果匹配道具
      if (effects.tempExtraGoldDrop) {
        items.push({
          id: 'extraGoldDrop',
          name: '金币掉落',
          icon: '💰',
          description: `击败敌人时有${(effects.tempExtraGoldDrop.chance * 100).toFixed(0)}%概率额外掉落${effects.tempExtraGoldDrop.min || 5}-${effects.tempExtraGoldDrop.max || 15}金币`,
          details: [`触发概率: ${(effects.tempExtraGoldDrop.chance * 100).toFixed(0)}%`, `金币范围: ${effects.tempExtraGoldDrop.min || 5}-${effects.tempExtraGoldDrop.max || 15}`]
        })
      }
      
      if (effects.tempExpOrbDrop) {
        items.push({
          id: 'expOrbDrop',
          name: '经验球',
          icon: '💎',
          description: `击败敌人时有${(effects.tempExpOrbDrop.chance * 100).toFixed(0)}%概率掉落经验球，拾取获得${effects.tempExpOrbDrop.min || 10}-${effects.tempExpOrbDrop.max || 20}经验`,
          details: [`触发概率: ${(effects.tempExpOrbDrop.chance * 100).toFixed(0)}%`, `经验范围: ${effects.tempExpOrbDrop.min || 10}-${effects.tempExpOrbDrop.max || 20}`]
        })
      }
      
      if (effects.tempLightningChain) {
        items.push({
          id: 'lightningChain',
          name: '闪电链',
          icon: '⚡',
          description: `攻击有${(effects.tempLightningChain.chance * 100).toFixed(0)}%概率触发闪电链，对附近敌人造成伤害`,
          details: [`触发概率: ${(effects.tempLightningChain.chance * 100).toFixed(0)}%`, `连锁范围: ${effects.tempLightningChain.radius || 150}px`]
        })
      }
      
      if (effects.tempKillHeal) {
        items.push({
          id: 'killHeal',
          name: '击杀回血',
          icon: '💚',
          description: `击败敌人时有${(effects.tempKillHeal.chance * 100).toFixed(0)}%概率恢复${effects.tempKillHeal.min || 5}-${effects.tempKillHeal.max || 15}点生命值`,
          details: [`触发概率: ${(effects.tempKillHeal.chance * 100).toFixed(0)}%`, `回血范围: ${effects.tempKillHeal.min || 5}-${effects.tempKillHeal.max || 15}`]
        })
      }
      
      if (effects.tempEnemySlow && effects.tempEnemySlow > 0) {
        items.push({
          id: 'tempEnemySlow',
          name: '减速力场（临时）',
          icon: '🐌',
          description: `所有敌人移动速度-${(effects.tempEnemySlow * 100).toFixed(0)}%`,
          details: [`减速效果: -${(effects.tempEnemySlow * 100).toFixed(0)}%`]
        })
      }
      
      if (effects.tempShield && effects.tempShield > 0) {
        items.push({
          id: 'tempShield',
          name: '伤害护盾',
          icon: '🛡️',
          description: `进入关卡时获得可吸收${effects.tempShield}点伤害的护盾`,
          details: [`护盾值: ${effects.tempShield}`]
        })
      }
      
      return items
    })

    return {
      showAttributes,
      attributesData,
      closeAttributes,
      formatNumber,
      activeItems,
      tempActiveItems
    }
  }
}
</script>

<style scoped>
#game-container {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  margin: 0;
  padding: 0;
  overflow: hidden;
  background: #000;
}

#game-container canvas {
  display: block;
  width: 100% !important;
  height: 100% !important;
  margin: 0;
  padding: 0;
}

.attributes-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background: rgba(0, 0, 0, 0.75);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 999;
}

.attributes-panel {
  width: 80vw;
  max-width: 960px;
  max-height: 90vh;
  overflow-y: auto;
  background: rgba(15, 52, 96, 0.95);
  border: 3px solid #ffd700;
  border-radius: 16px;
  padding: 2rem;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
  color: #eee;
}

.attributes-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
}

.attributes-header h2 {
  color: #ffd700;
  margin: 0;
}

.close-btn {
  padding: 0.5rem 1.5rem;
  background: #ffd700;
  border: none;
  border-radius: 8px;
  font-family: 'Courier New', monospace;
  cursor: pointer;
  color: #1a1a2e;
  font-weight: bold;
}

.close-btn:hover {
  background: #ffe666;
}

.attributes-section {
  margin-bottom: 1.5rem;
}

.attributes-section h3 {
  color: #ffd700;
  margin-bottom: 0.8rem;
  border-bottom: 1px solid rgba(255, 215, 0, 0.3);
  padding-bottom: 0.5rem;
}

.attr-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 0.8rem;
}

.attr-item {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 215, 0, 0.2);
  border-radius: 10px;
  padding: 0.8rem;
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.attr-label {
  font-size: 0.85rem;
  color: #b5b5b5;
}

.attr-value {
  font-size: 1.1rem;
  color: #fff;
  font-weight: bold;
}

.items-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 1rem;
}

.item-card {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 215, 0, 0.3);
  border-radius: 10px;
  padding: 1rem;
  transition: all 0.3s;
}

.item-card:hover {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(255, 215, 0, 0.6);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(255, 215, 0, 0.2);
}

.item-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
}

.item-icon {
  font-size: 1.5rem;
}

.item-name {
  color: #ffd700;
  font-size: 1rem;
  font-weight: bold;
}

.item-description {
  color: #ddd;
  font-size: 0.85rem;
  line-height: 1.4;
  margin-bottom: 0.5rem;
}

.item-details {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  margin-top: 0.5rem;
  padding-top: 0.5rem;
  border-top: 1px solid rgba(255, 215, 0, 0.2);
}

.item-detail {
  color: #aaa;
  font-size: 0.75rem;
  padding-left: 0.5rem;
  position: relative;
}

.item-detail::before {
  content: '•';
  color: #ffd700;
  position: absolute;
  left: 0;
}
</style>

