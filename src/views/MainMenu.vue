<template>
  <div class="main-menu">
    <!-- 动态背景 -->
    <div class="background-animation">
      <div class="stars"></div>
      <div class="stars2"></div>
      <div class="stars3"></div>
      <div class="moon"></div>
      <div class="clouds">
        <div class="cloud cloud1"></div>
        <div class="cloud cloud2"></div>
        <div class="cloud cloud3"></div>
      </div>
    </div>

    <!-- 右上角用户区域 -->
    <div class="top-right-actions">
      <div v-if="user" class="user-display">
        <span class="user-icon">👤</span>
        <span class="user-name">{{ displayName }}</span>
        <button @click="handleLogout" class="logout-btn-small" title="登出">
          🚪
        </button>
      </div>
      <button v-else @click="goToAuth" class="auth-btn-small" title="登录/注册">
        <span class="auth-icon">🔐</span>
        <span class="auth-text">登录/注册</span>
      </button>
    </div>

    <!-- 主要内容 -->
    <div class="menu-container">
      <!-- 标题区域 -->
      <div class="title-section">
        <div class="title-decoration">
          <div class="sword-icon left">⚔</div>
          <h1 class="game-title">
            <span class="title-char" v-for="(char, index) in titleChars" :key="index" :style="{ animationDelay: index * 0.1 + 's' }">
              {{ char === ' ' ? '\u00A0' : char }}
            </span>
          </h1>
          <div class="sword-icon right">⚔</div>
        </div>
        <p class="game-subtitle">踏上冒险之旅，成为传奇勇士</p>
      </div>

      <!-- 玩家信息卡片（如果有存档） -->
      <div v-if="hasSaveData && playerData" class="player-info-card">
        <div class="player-info-header">
          <span class="info-icon">📊</span>
          <span class="info-label">当前进度</span>
        </div>
        <div class="player-info-content">
          <div class="info-item">
            <span class="info-key">等级:</span>
            <span class="info-value">{{ playerData.level || 1 }}</span>
          </div>
          <div class="info-item">
            <span class="info-key">金币:</span>
            <span class="info-value">💰 {{ playerData.gold || 0 }}</span>
          </div>
          <div class="info-item">
            <span class="info-key">经验:</span>
            <span class="info-value">⭐ {{ playerData.exp || 0 }}</span>
          </div>
          <div class="info-item">
            <span class="info-key">灵魂碎片:</span>
            <span class="info-value">✨ {{ playerData.metaCurrency || 0 }}</span>
          </div>
        </div>
      </div>

      <!-- 菜单按钮 -->
      <div class="menu-buttons">
        <button @click="startGame" class="menu-btn primary">
          <span class="btn-icon">🎮</span>
          <span class="btn-text">开始游戏</span>
          <span class="btn-arrow">→</span>
        </button>
        <button @click="continueGame" class="menu-btn" :disabled="!hasSaveData">
          <span class="btn-icon">▶</span>
          <span class="btn-text">继续游戏</span>
          <span class="btn-arrow">→</span>
        </button>
        <button @click="openMetaLab" class="menu-btn" :disabled="!hasSaveData">
          <span class="btn-icon">⚗️</span>
          <span class="btn-text">进阶实验室</span>
          <span class="btn-arrow">→</span>
        </button>
        <button @click="showSettings" class="menu-btn">
          <span class="btn-icon">⚙️</span>
          <span class="btn-text">设置</span>
          <span class="btn-arrow">→</span>
        </button>
      </div>

      <!-- 底部信息 -->
      <div class="footer-info">
        <div class="version-info">v1.0.0</div>
        <div class="controls-hint">
          <span>💡 提示: 使用方向键/WASD移动，空格/W跳跃，J攻击</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { Storage } from '../utils/storage'
import { authService } from '../services/auth'

export default {
  name: 'MainMenu',
  data() {
    return {
      hasSaveData: false,
      playerData: null,
      titleChars: [],
      user: null,
      isLoading: true
    }
  },
  computed: {
    displayName() {
      if (!this.user) return ''
      // 优先显示用户名，如果没有则显示邮箱
      return this.user.user_metadata?.username || this.user.email || '用户'
    }
  },
  mounted() {
    console.log('MainMenu组件开始挂载')
    try {
      console.log('尝试加载本地玩家数据')
      const playerData = Storage.loadPlayerData()
      this.hasSaveData = !!playerData
      this.playerData = playerData
      console.log('本地玩家数据加载完成:', { hasSaveData: this.hasSaveData })
      
      this.titleChars = '迷途勇士'.split('')
      console.log('MainMenu组件准备订阅用户状态')
      
      // 订阅用户状态
      this.unsubscribe = authService.subscribe((user, isLoading) => {
        console.log('MainMenu接收到用户状态更新:', { userExists: !!user, isLoading })
        this.user = user
        this.isLoading = isLoading
      })
      
      console.log('MainMenu组件已成功挂载')
    } catch (error) {
      console.error('MainMenu组件挂载失败:', error)
      // 确保即使出现错误也能显示基本UI
      this.titleChars = '迷途勇士'.split('')
      // 设置默认值，防止UI渲染错误
      this.hasSaveData = false
      this.playerData = null
      this.user = null
      this.isLoading = false
    }
  },
  beforeUnmount() {
    // 取消订阅
    if (this.unsubscribe) {
      this.unsubscribe()
    }
  },
  methods: {
    async startGame() {
      // 开始新游戏：重置到第一关
      const playerData = Storage.getOrCreatePlayerData()
      playerData.currentLevel = 1
      await Storage.savePlayerData(playerData)
      this.$router.push('/levels')
    },
    continueGame() {
      // 继续游戏：从上次保存的关卡开始
      const playerData = Storage.getOrCreatePlayerData()
      const lastLevel = playerData.currentLevel || playerData.completedLevels?.length > 0 
        ? (playerData.completedLevels[playerData.completedLevels.length - 1] + 1)
        : 1
      // 直接进入上次的关卡
      this.$router.push(`/game/${lastLevel}`)
    },
    openMetaLab() {
      this.$router.push('/meta')
    },
    showSettings() {
      this.$router.push('/settings')
    },
    goToAuth() {
      this.$router.push('/auth')
    },
    async handleLogout() {
      if (confirm('确定要登出吗？')) {
        await authService.signOut()
        this.$router.push('/')
      }
    }
  }
}
</script>

<style scoped>
.main-menu {
  width: 100vw;
  height: 100vh;
  background: linear-gradient(135deg, #0a0e27 0%, #1a1a2e 50%, #16213e 100%);
  display: flex;
  justify-content: center;
  align-items: center;
  position: relative;
  overflow: hidden;
}

/* 动态背景 */
.background-animation {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 0;
}

/* 星星动画 */
.stars, .stars2, .stars3 {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: transparent;
}

.stars {
  background-image: 
    radial-gradient(2px 2px at 20% 30%, #fff, transparent),
    radial-gradient(2px 2px at 60% 70%, #fff, transparent),
    radial-gradient(1px 1px at 50% 50%, #fff, transparent),
    radial-gradient(1px 1px at 80% 10%, #fff, transparent),
    radial-gradient(2px 2px at 90% 60%, #fff, transparent),
    radial-gradient(1px 1px at 33% 80%, #fff, transparent),
    radial-gradient(1px 1px at 70% 20%, #fff, transparent);
  background-repeat: repeat;
  background-size: 200% 200%;
  animation: sparkle 20s linear infinite;
  opacity: 0.8;
}

.stars2 {
  background-image: 
    radial-gradient(1px 1px at 25% 25%, #fff, transparent),
    radial-gradient(1px 1px at 75% 75%, #fff, transparent),
    radial-gradient(1px 1px at 40% 60%, #fff, transparent);
  background-repeat: repeat;
  background-size: 300% 300%;
  animation: sparkle 15s linear infinite reverse;
  opacity: 0.6;
}

.stars3 {
  background-image: 
    radial-gradient(1px 1px at 15% 40%, #fff, transparent),
    radial-gradient(1px 1px at 85% 30%, #fff, transparent);
  background-repeat: repeat;
  background-size: 400% 400%;
  animation: sparkle 25s linear infinite;
  opacity: 0.4;
}

@keyframes sparkle {
  from { transform: translateY(0); }
  to { transform: translateY(-200px); }
}

/* 月亮 */
.moon {
  position: absolute;
  top: 10%;
  right: 10%;
  width: 120px;
  height: 120px;
  background: radial-gradient(circle at 30% 30%, #fff, #e0e0e0);
  border-radius: 50%;
  box-shadow: 0 0 40px rgba(255, 255, 255, 0.3),
              inset -20px -20px 0 rgba(0, 0, 0, 0.1);
  animation: moonGlow 4s ease-in-out infinite alternate;
}

@keyframes moonGlow {
  from { box-shadow: 0 0 40px rgba(255, 255, 255, 0.3), inset -20px -20px 0 rgba(0, 0, 0, 0.1); }
  to { box-shadow: 0 0 60px rgba(255, 255, 255, 0.5), inset -20px -20px 0 rgba(0, 0, 0, 0.1); }
}

/* 云朵 */
.clouds {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
}

.cloud {
  position: absolute;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 50px;
  opacity: 0.3;
}

.cloud:before,
.cloud:after {
  content: '';
  position: absolute;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 50px;
}

.cloud1 {
  width: 100px;
  height: 40px;
  top: 20%;
  left: 10%;
  animation: float 20s infinite ease-in-out;
}

.cloud1:before {
  width: 50px;
  height: 50px;
  top: -25px;
  left: 10px;
}

.cloud1:after {
  width: 60px;
  height: 40px;
  top: -15px;
  right: 10px;
}

.cloud2 {
  width: 80px;
  height: 30px;
  top: 30%;
  right: 15%;
  animation: float 25s infinite ease-in-out reverse;
}

.cloud2:before {
  width: 40px;
  height: 40px;
  top: -20px;
  left: 5px;
}

.cloud2:after {
  width: 50px;
  height: 30px;
  top: -10px;
  right: 5px;
}

.cloud3 {
  width: 120px;
  height: 50px;
  top: 15%;
  left: 50%;
  animation: float 30s infinite ease-in-out;
}

.cloud3:before {
  width: 60px;
  height: 60px;
  top: -30px;
  left: 15px;
}

.cloud3:after {
  width: 70px;
  height: 50px;
  top: -20px;
  right: 15px;
}

@keyframes float {
  0%, 100% { transform: translateX(0) translateY(0); }
  33% { transform: translateX(30px) translateY(-20px); }
  66% { transform: translateX(-20px) translateY(10px); }
}

/* 主容器 */
.menu-container {
  position: relative;
  z-index: 1;
  text-align: center;
  padding: 2rem;
  max-width: 600px;
  width: 100%;
}

/* 标题区域 */
.title-section {
  margin-bottom: 3rem;
}

.title-decoration {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  margin-bottom: 1rem;
}

.sword-icon {
  font-size: 2.5rem;
  animation: swordSwing 2s ease-in-out infinite;
  filter: drop-shadow(0 0 10px rgba(255, 215, 0, 0.5));
}

.sword-icon.left {
  animation-delay: 0s;
}

.sword-icon.right {
  animation-delay: 1s;
}

@keyframes swordSwing {
  0%, 100% { transform: rotate(0deg) scale(1); }
  50% { transform: rotate(15deg) scale(1.1); }
}

.game-title {
  font-size: 4.5rem;
  color: #ffd700;
  text-shadow: 
    0 0 10px rgba(255, 215, 0, 0.5),
    3px 3px 0px #000, 
    6px 6px 20px rgba(0,0,0,0.8);
  margin: 0;
  font-family: 'Courier New', monospace;
  letter-spacing: 0.2em;
  display: inline-block;
}

.title-char {
  display: inline-block;
  animation: titlePop 0.6s ease-out backwards;
}

@keyframes titlePop {
  0% {
    transform: scale(0) rotate(180deg);
    opacity: 0;
  }
  50% {
    transform: scale(1.2) rotate(90deg);
  }
  100% {
    transform: scale(1) rotate(0deg);
    opacity: 1;
  }
}

.game-subtitle {
  font-size: 1.2rem;
  color: #b8b8b8;
  margin-top: 1rem;
  text-shadow: 2px 2px 4px rgba(0,0,0,0.5);
  font-style: italic;
  animation: fadeIn 1s ease-out 0.8s backwards;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 右上角用户区域 */
.top-right-actions {
  position: fixed;
  top: 1.5rem;
  right: 1.5rem;
  z-index: 100;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.user-display {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  background: linear-gradient(135deg, rgba(15, 52, 96, 0.9) 0%, rgba(22, 33, 62, 0.9) 100%);
  border: 2px solid rgba(255, 215, 0, 0.3);
  border-radius: 12px;
  padding: 0.6rem 1rem;
  backdrop-filter: blur(10px);
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.3);
  color: #ffd700;
  font-weight: bold;
  font-size: 0.95rem;
}

.user-icon {
  font-size: 1.2rem;
}

.user-name {
  color: #eee;
  font-size: 0.9rem;
}

.logout-btn-small {
  background: none;
  border: 1px solid rgba(255, 215, 0, 0.3);
  border-radius: 6px;
  color: #ffd700;
  padding: 0.3rem 0.5rem;
  font-size: 0.9rem;
  cursor: pointer;
  transition: all 0.3s ease;
  margin-left: 0.3rem;
}

.logout-btn-small:hover {
  background: rgba(255, 215, 0, 0.1);
  border-color: #ffd700;
  transform: scale(1.1);
}

.auth-btn-small {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  background: linear-gradient(135deg, rgba(15, 52, 96, 0.9) 0%, rgba(22, 33, 62, 0.9) 100%);
  border: 2px solid rgba(255, 215, 0, 0.3);
  border-radius: 12px;
  padding: 0.6rem 1rem;
  backdrop-filter: blur(10px);
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.3);
  color: #ffd700;
  font-weight: bold;
  font-size: 0.95rem;
  cursor: pointer;
  transition: all 0.3s ease;
  font-family: 'Courier New', monospace;
}

.auth-btn-small:hover {
  background: linear-gradient(135deg, rgba(22, 33, 62, 0.95) 0%, rgba(15, 52, 96, 0.95) 100%);
  border-color: #ffd700;
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(255, 215, 0, 0.4);
}

.auth-icon {
  font-size: 1.2rem;
}

.auth-text {
  color: #eee;
  font-size: 0.9rem;
}

/* 玩家信息卡片 */
.player-info-card {
  background: linear-gradient(135deg, rgba(15, 52, 96, 0.8) 0%, rgba(22, 33, 62, 0.8) 100%);
  border: 2px solid rgba(255, 215, 0, 0.3);
  border-radius: 15px;
  padding: 1.5rem;
  margin-bottom: 2rem;
  backdrop-filter: blur(10px);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
  animation: slideIn 0.6s ease-out;
}

@keyframes slideIn {
  from {
    opacity: 0;
    transform: translateY(-20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.player-info-header {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  margin-bottom: 1rem;
  color: #ffd700;
  font-weight: bold;
  font-size: 1.1rem;
}

.info-icon {
  font-size: 1.5rem;
}

.player-info-content {
  display: flex;
  justify-content: space-around;
  gap: 1rem;
  flex-wrap: wrap;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.info-key {
  font-size: 0.9rem;
  color: #aaa;
}

.info-value {
  font-size: 1.2rem;
  color: #fff;
  font-weight: bold;
}

/* 菜单按钮 */
.menu-buttons {
  display: flex;
  flex-direction: column;
  gap: 1.2rem;
  align-items: center;
  margin-bottom: 2rem;
}

.menu-btn {
  min-width: 280px;
  padding: 1.2rem 2.5rem;
  font-size: 1.3rem;
  font-family: 'Courier New', monospace;
  background: linear-gradient(135deg, rgba(15, 52, 96, 0.9) 0%, rgba(22, 33, 62, 0.9) 100%);
  color: #eee;
  border: 3px solid #ffd700;
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.3s ease;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  position: relative;
  overflow: hidden;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.3);
}

.menu-btn::before {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  width: 0;
  height: 0;
  border-radius: 50%;
  background: rgba(255, 215, 0, 0.2);
  transform: translate(-50%, -50%);
  transition: width 0.6s, height 0.6s;
}

.menu-btn:hover:not(:disabled)::before {
  width: 300px;
  height: 300px;
}

.menu-btn:hover:not(:disabled) {
  background: linear-gradient(135deg, rgba(22, 33, 62, 0.95) 0%, rgba(15, 52, 96, 0.95) 100%);
  transform: translateY(-3px) scale(1.02);
  box-shadow: 0 8px 25px rgba(255, 215, 0, 0.4);
  border-color: #ffed4e;
}

.menu-btn.primary {
  background: linear-gradient(135deg, rgba(255, 215, 0, 0.2) 0%, rgba(255, 215, 0, 0.1) 100%);
  border-width: 4px;
  font-size: 1.4rem;
  padding: 1.4rem 2.5rem;
}

.menu-btn.primary:hover:not(:disabled) {
  background: linear-gradient(135deg, rgba(255, 215, 0, 0.3) 0%, rgba(255, 215, 0, 0.2) 100%);
  box-shadow: 0 10px 30px rgba(255, 215, 0, 0.5);
}

.menu-btn:active:not(:disabled) {
  transform: translateY(-1px) scale(0.98);
}

.menu-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  border-color: #666;
}

.btn-icon {
  font-size: 1.5rem;
  transition: transform 0.3s;
}

.menu-btn:hover:not(:disabled) .btn-icon {
  transform: scale(1.2) rotate(5deg);
}

.btn-text {
  flex: 1;
}

.btn-arrow {
  font-size: 1.5rem;
  transition: transform 0.3s;
  opacity: 0;
}

.menu-btn:hover:not(:disabled) .btn-arrow {
  opacity: 1;
  transform: translateX(5px);
}

/* 底部信息 */
.footer-info {
  margin-top: 2rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  align-items: center;
}

.version-info {
  font-size: 0.9rem;
  color: #666;
  font-family: 'Courier New', monospace;
}

.controls-hint {
  font-size: 0.85rem;
  color: #888;
  padding: 0.5rem 1rem;
  background: rgba(0, 0, 0, 0.3);
  border-radius: 20px;
  backdrop-filter: blur(5px);
}

/* 响应式设计 */
@media (max-width: 768px) {
  .game-title {
    font-size: 3rem;
  }
  
  .menu-btn {
    min-width: 240px;
    font-size: 1.1rem;
    padding: 1rem 2rem;
  }
  
  .moon {
    width: 80px;
    height: 80px;
    top: 5%;
    right: 5%;
  }
  
  .player-info-content {
    flex-direction: column;
    gap: 0.8rem;
  }
  
  .top-right-actions {
    top: 1rem;
    right: 1rem;
  }
  
  .user-display,
  .auth-btn-small {
    padding: 0.5rem 0.8rem;
    font-size: 0.85rem;
  }
}
</style>

