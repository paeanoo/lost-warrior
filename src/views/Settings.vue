<template>
  <div class="settings-container">
    <!-- 动态背景 -->
    <div class="background-animation">
      <div class="stars"></div>
      <div class="stars2"></div>
      <div class="stars3"></div>
    </div>

    <!-- 主要内容 -->
    <div class="settings-card">
      <!-- 头部 -->
      <div class="settings-header">
        <button @click="goBack" class="back-button" title="返回">
          <span class="back-icon">←</span>
        </button>
        <h1 class="settings-title">
          <span class="title-icon">⚙️</span>
          设置
        </h1>
      </div>

      <!-- 标签页 -->
      <div class="tabs">
        <button 
          v-for="tab in tabs" 
          :key="tab.id"
          @click="activeTab = tab.id"
          :class="['tab-button', { active: activeTab === tab.id }]"
        >
          <span class="tab-icon">{{ tab.icon }}</span>
          <span class="tab-text">{{ tab.label }}</span>
        </button>
      </div>

      <!-- 游戏设置 -->
      <div v-if="activeTab === 'game'" class="tab-content">
        <div class="settings-section">
          <h2 class="section-title">
            <span class="section-icon">🎮</span>
            游戏设置
          </h2>
          
          <div class="setting-item">
            <label class="setting-label">
              <span class="label-icon">🔊</span>
              音量
            </label>
            <div class="slider-container">
              <input 
                type="range" 
                v-model.number="gameSettings.volume" 
                min="0" 
                max="1" 
                step="0.01"
                class="slider"
                @input="saveGameSettings"
              />
              <span class="slider-value">{{ Math.round(gameSettings.volume * 100) }}%</span>
            </div>
          </div>

          <div class="setting-item">
            <label class="setting-label">
              <span class="label-icon">💡</span>
              显示提示
            </label>
            <label class="toggle-switch">
              <input 
                type="checkbox" 
                v-model="gameSettings.showHints"
                @change="saveGameSettings"
              />
              <span class="toggle-slider"></span>
            </label>
          </div>
        </div>
      </div>

      <!-- 存档管理 -->
      <div v-if="activeTab === 'save'" class="tab-content">
        <div class="settings-section">
          <h2 class="section-title">
            <span class="section-icon">💾</span>
            存档管理
          </h2>

          <!-- 存档信息 -->
          <div v-if="saveData" class="save-info-card">
            <div class="save-info-header">
              <span class="info-icon">📊</span>
              <span class="info-label">当前存档信息</span>
            </div>
            <div class="save-info-content">
              <div class="info-row">
                <span class="info-key">等级:</span>
                <span class="info-value">{{ saveData.level || 1 }}</span>
              </div>
              <div class="info-row">
                <span class="info-key">经验:</span>
                <span class="info-value">{{ saveData.exp || 0 }}</span>
              </div>
              <div class="info-row">
                <span class="info-key">金币:</span>
                <span class="info-value">💰 {{ saveData.gold || 0 }}</span>
              </div>
              <div class="info-row">
                <span class="info-key">当前关卡:</span>
                <span class="info-value">第 {{ saveData.currentLevel || 1 }} 关</span>
              </div>
              <div class="info-row">
                <span class="info-key">已完成关卡:</span>
                <span class="info-value">{{ (saveData.completedLevels || []).length }} 个</span>
              </div>
              <div v-if="user" class="info-row">
                <span class="info-key">云端同步:</span>
                <span class="info-value cloud-status">
                  <span class="status-icon">☁️</span>
                  已绑定账号
                </span>
              </div>
              <div v-else class="info-row">
                <span class="info-key">云端同步:</span>
                <span class="info-value cloud-status offline">
                  <span class="status-icon">💾</span>
                  仅本地存储
                </span>
              </div>
            </div>
          </div>

          <div v-else class="no-save-data">
            <span class="no-save-icon">📭</span>
            <p>暂无存档数据</p>
          </div>

          <!-- 自定义金币 -->
          <div v-if="saveData" class="setting-item gold-setting">
            <label class="setting-label">
              <span class="label-icon">💰</span>
              自定义金币
            </label>
            <div class="gold-input-container">
              <input 
                type="number" 
                v-model.number="goldInput" 
                min="0"
                class="gold-input"
                placeholder="输入金币数量"
                :disabled="loading"
              />
              <button 
                @click="setCustomGold" 
                class="gold-btn"
                :disabled="loading || goldInput === null || goldInput < 0"
              >
                设置
              </button>
            </div>
          </div>

          <!-- 存档操作 -->
          <div class="save-actions">
            <button @click="exportSave" class="action-btn export" :disabled="!saveData || loading">
              <span class="btn-icon">📤</span>
              <span class="btn-text">导出存档</span>
            </button>
            <button @click="importSave" class="action-btn import" :disabled="loading">
              <span class="btn-icon">📥</span>
              <span class="btn-text">导入存档</span>
            </button>
            <button @click="deleteSave" class="action-btn delete" :disabled="!saveData || loading">
              <span class="btn-icon">🗑️</span>
              <span class="btn-text">删除存档</span>
            </button>
            <button v-if="user" @click="syncCloudSave" class="action-btn sync" :disabled="loading">
              <span class="btn-icon">🔄</span>
              <span class="btn-text">同步云端</span>
            </button>
          </div>

          <!-- 提示信息 -->
          <div v-if="message" :class="['message', messageType]">
            <span class="message-icon">{{ messageType === 'success' ? '✅' : '⚠️' }}</span>
            <span class="message-text">{{ message }}</span>
          </div>
        </div>
      </div>

      <!-- 账号设置 -->
      <div v-if="activeTab === 'account'" class="tab-content">
        <div class="settings-section">
          <h2 class="section-title">
            <span class="section-icon">👤</span>
            账号设置
          </h2>

          <div v-if="user" class="account-info">
            <div class="account-info-card">
              <div class="account-info-header">
                <span class="info-icon">📧</span>
                <span class="info-label">邮箱</span>
              </div>
              <div class="account-info-value">{{ user.email }}</div>
            </div>

            <div class="account-info-card">
              <div class="account-info-header">
                <span class="info-icon">👤</span>
                <span class="info-label">用户名</span>
              </div>
              <div class="account-info-value">
                {{ user.user_metadata?.username || '未设置' }}
              </div>
            </div>

            <div class="account-info-card">
              <div class="account-info-header">
                <span class="info-icon">🆔</span>
                <span class="info-label">用户ID</span>
              </div>
              <div class="account-info-value user-id">{{ user.id }}</div>
            </div>

            <div class="account-actions">
              <button @click="changePassword" class="account-btn" :disabled="loading">
                <span class="btn-icon">🔑</span>
                <span class="btn-text">修改密码</span>
              </button>
              <button @click="handleLogout" class="account-btn logout" :disabled="loading">
                <span class="btn-icon">🚪</span>
                <span class="btn-text">登出</span>
              </button>
              
              <!-- 诊断工具按钮 - 仅在开发环境显示或通过特殊操作触发 -->
              <button 
                class="account-btn"
                @click="goToDiagnostic"
                :style="{ borderColor: 'rgba(72, 187, 120, 0.5)' }"
              >
                <span class="btn-icon">🔍</span>
                <span class="btn-text">系统诊断</span>
              </button>
            </div>
          </div>

          <div v-else class="no-account">
            <span class="no-account-icon">🔐</span>
            <p>您尚未登录</p>
            <button @click="goToAuth" class="auth-button">
              <span class="btn-icon">🔑</span>
              <span class="btn-text">前往登录/注册</span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 密码修改对话框 -->
    <div v-if="showPasswordModal" class="modal-overlay" @click="closePasswordModal">
      <div class="modal-content" @click.stop>
        <div class="modal-header">
          <h3 class="modal-title">修改密码</h3>
          <button @click="closePasswordModal" class="modal-close">×</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label for="newPassword" class="form-label">
              <span class="label-icon">🔒</span>
              新密码
            </label>
            <input
              id="newPassword"
              v-model="passwordForm.newPassword"
              type="password"
              class="form-input"
              placeholder="请输入新密码（至少6位）"
              :disabled="passwordLoading"
            />
          </div>
          <div class="form-group">
            <label for="confirmPassword" class="form-label">
              <span class="label-icon">🔒</span>
              确认密码
            </label>
            <input
              id="confirmPassword"
              v-model="passwordForm.confirmPassword"
              type="password"
              class="form-input"
              placeholder="请再次输入新密码"
              :disabled="passwordLoading"
              @keyup.enter="handleUpdatePassword"
            />
          </div>
          <div v-if="passwordError" class="error-message">
            <span class="error-icon">⚠️</span>
            {{ passwordError }}
          </div>
        </div>
        <div class="modal-footer">
          <button @click="closePasswordModal" class="modal-btn cancel" :disabled="passwordLoading">
            取消
          </button>
          <button @click="handleUpdatePassword" class="modal-btn confirm" :disabled="passwordLoading">
            <span v-if="passwordLoading">处理中...</span>
            <span v-else>确认修改</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { Storage } from '../utils/storage'
import { authService } from '../services/auth'

export default {
  name: 'Settings',
  data() {
    return {
      activeTab: 'game',
      tabs: [
        { id: 'game', label: '游戏设置', icon: '🎮' },
        { id: 'save', label: '存档管理', icon: '💾' },
        { id: 'account', label: '账号设置', icon: '👤' }
      ],
      gameSettings: {
        volume: 1,
        showHints: true
      },
      saveData: null,
      user: null,
      loading: false,
      message: '',
      messageType: 'success',
      unsubscribe: null,
      showPasswordModal: false,
      passwordForm: {
        newPassword: '',
        confirmPassword: ''
      },
      passwordError: '',
      passwordLoading: false,
      goldInput: null
    }
  },
  mounted() {
    this.loadGameSettings()
    this.loadSaveData()
    
    // 订阅用户状态
    this.unsubscribe = authService.subscribe((user, isLoading) => {
      this.user = user
    })
  },
  beforeUnmount() {
    if (this.unsubscribe) {
      this.unsubscribe()
    }
  },
  methods: {
    // 加载游戏设置
    loadGameSettings() {
      const saved = localStorage.getItem('gameSettings')
      if (saved) {
        this.gameSettings = { ...this.gameSettings, ...JSON.parse(saved) }
      }
    },
    
    // 保存游戏设置
    saveGameSettings() {
      localStorage.setItem('gameSettings', JSON.stringify(this.gameSettings))
      this.showMessage('设置已保存', 'success')
    },
    
    // 加载存档数据
    loadSaveData() {
      this.saveData = Storage.loadPlayerData()
      if (this.saveData) {
        this.goldInput = this.saveData.gold || 0
      }
    },
    
    // 设置自定义金币
    async setCustomGold() {
      if (this.goldInput === null || this.goldInput < 0) {
        this.showMessage('请输入有效的金币数量', 'error')
        return
      }
      
      if (!this.saveData) {
        this.showMessage('没有存档数据', 'error')
        return
      }
      
      try {
        this.loading = true
        const newGold = Math.floor(this.goldInput)
        
        // 更新本地存档
        const updatedData = {
          ...this.saveData,
          gold: newGold
        }
        await Storage.savePlayerData(updatedData)
        
        // 如果已登录，同步到云端
        if (this.user) {
          await authService.saveGameData(updatedData)
        }
        
        this.loadSaveData()
        this.showMessage(`金币已设置为 ${newGold}`, 'success')
      } catch (error) {
        console.error('设置金币失败:', error)
        this.showMessage('设置金币失败：' + error.message, 'error')
      } finally {
        this.loading = false
      }
    },
    
    // 导出存档
    exportSave() {
      if (!this.saveData) {
        this.showMessage('没有存档可导出', 'error')
        return
      }
      
      try {
        const dataStr = JSON.stringify(this.saveData, null, 2)
        const dataBlob = new Blob([dataStr], { type: 'application/json' })
        const url = URL.createObjectURL(dataBlob)
        const link = document.createElement('a')
        link.href = url
        link.download = `save_${new Date().toISOString().split('T')[0]}.json`
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        URL.revokeObjectURL(url)
        this.showMessage('存档已导出', 'success')
      } catch (error) {
        console.error('导出存档失败:', error)
        this.showMessage('导出存档失败', 'error')
      }
    },
    
    // 导入存档
    importSave() {
      const input = document.createElement('input')
      input.type = 'file'
      input.accept = '.json'
      input.onchange = async (e) => {
        const file = e.target.files[0]
        if (!file) return
        
        try {
          this.loading = true
          const text = await file.text()
          const data = JSON.parse(text)
          
          // 验证数据格式
          if (!data || typeof data !== 'object') {
            throw new Error('无效的存档格式')
          }
          
          if (confirm('导入存档将覆盖当前存档，确定要继续吗？')) {
            await Storage.savePlayerData(data)
            this.loadSaveData()
            this.showMessage('存档已导入', 'success')
          }
        } catch (error) {
          console.error('导入存档失败:', error)
          this.showMessage('导入存档失败：' + error.message, 'error')
        } finally {
          this.loading = false
        }
      }
      input.click()
    },
    
    // 删除存档
    async deleteSave() {
      if (!confirm('确定要删除存档吗？此操作不可恢复！')) {
        return
      }
      
      try {
        this.loading = true
        localStorage.removeItem('playerData')
        
        // 如果已登录，也删除云端存档
        if (this.user) {
          await authService.saveGameData({})
        }
        
        this.saveData = null
        this.showMessage('存档已删除', 'success')
      } catch (error) {
        console.error('删除存档失败:', error)
        this.showMessage('删除存档失败', 'error')
      } finally {
        this.loading = false
      }
    },
    
    // 同步云端存档
    async syncCloudSave() {
      if (!this.user) {
        this.showMessage('请先登录', 'error')
        return
      }
      
      try {
        this.loading = true
        await authService.syncCloudSave()
        this.loadSaveData()
        this.showMessage('云端存档已同步', 'success')
      } catch (error) {
        console.error('同步云端存档失败:', error)
        this.showMessage('同步失败：' + error.message, 'error')
      } finally {
        this.loading = false
      }
    },
    
    // 修改密码
    changePassword() {
      this.showPasswordModal = true
      this.passwordForm = {
        newPassword: '',
        confirmPassword: ''
      }
      this.passwordError = ''
    },
    
    // 关闭密码修改对话框
    closePasswordModal() {
      if (this.passwordLoading) return
      this.showPasswordModal = false
      this.passwordForm = {
        newPassword: '',
        confirmPassword: ''
      }
      this.passwordError = ''
    },
    
    // 处理密码修改
    async handleUpdatePassword() {
      this.passwordError = ''
      
      // 验证输入
      if (!this.passwordForm.newPassword) {
        this.passwordError = '请输入新密码'
        return
      }
      
      if (this.passwordForm.newPassword.length < 6) {
        this.passwordError = '密码长度至少为6个字符'
        return
      }
      
      if (this.passwordForm.newPassword !== this.passwordForm.confirmPassword) {
        this.passwordError = '两次输入的密码不一致'
        return
      }
      
      try {
        this.passwordLoading = true
        const result = await authService.updatePassword(this.passwordForm.newPassword)
        
        if (result.success) {
          this.showMessage('密码修改成功', 'success')
          this.closePasswordModal()
        } else {
          this.passwordError = result.error || '修改密码失败，请稍后重试'
        }
      } catch (error) {
        console.error('修改密码异常:', error)
        this.passwordError = error.message || '修改密码失败，请稍后重试'
      } finally {
        this.passwordLoading = false
      }
    },
    
    // 登出
    async handleLogout() {
      if (confirm('确定要登出吗？')) {
        await authService.signOut()
        this.$router.push('/')
      }
    },
    
    // 前往登录/注册
    goToAuth() {
      this.$router.push('/auth')
    },
    
    // 返回
    goBack() {
      this.$router.push('/')
    },
    
    // 显示消息
    showMessage(text, type = 'success') {
      this.message = text
      this.messageType = type
      setTimeout(() => {
        this.message = ''
      }, 3000)
    },
    
    // 前往诊断页面
    goToDiagnostic() {
      this.$router.push('/diagnostic')
    }
  }
}
</script>

<style scoped>
.settings-container {
  width: 100vw;
  height: 100vh;
  background: linear-gradient(135deg, #0a0e27 0%, #1a1a2e 50%, #16213e 100%);
  display: flex;
  justify-content: center;
  align-items: center;
  position: relative;
  overflow: auto;
  padding: 2rem 1rem;
}

/* 动态背景 */
.background-animation {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 0;
}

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
    radial-gradient(2px 2px at 90% 60%, #fff, transparent);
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

/* 设置卡片 */
.settings-card {
  position: relative;
  z-index: 1;
  background: linear-gradient(135deg, rgba(15, 52, 96, 0.95) 0%, rgba(22, 33, 62, 0.95) 100%);
  border: 3px solid rgba(255, 215, 0, 0.3);
  border-radius: 20px;
  padding: 2rem;
  max-width: 800px;
  width: 100%;
  backdrop-filter: blur(10px);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
  animation: slideIn 0.5s ease-out;
}

@keyframes slideIn {
  from {
    opacity: 0;
    transform: translateY(-30px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 头部 */
.settings-header {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-bottom: 2rem;
  padding-bottom: 1rem;
  border-bottom: 2px solid rgba(255, 215, 0, 0.2);
}

.back-button {
  background: none;
  border: 2px solid rgba(255, 215, 0, 0.3);
  border-radius: 8px;
  color: #ffd700;
  padding: 0.5rem 1rem;
  font-size: 1.2rem;
  cursor: pointer;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.back-button:hover {
  border-color: #ffd700;
  background: rgba(255, 215, 0, 0.1);
  transform: translateX(-3px);
}

.back-icon {
  font-size: 1.5rem;
}

.settings-title {
  font-size: 2.5rem;
  color: #ffd700;
  text-shadow: 
    0 0 10px rgba(255, 215, 0, 0.5),
    2px 2px 0px #000;
  margin: 0;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.title-icon {
  font-size: 2.5rem;
}

/* 标签页 */
.tabs {
  display: flex;
  gap: 1rem;
  margin-bottom: 2rem;
  border-bottom: 2px solid rgba(255, 215, 0, 0.2);
}

.tab-button {
  background: none;
  border: none;
  border-bottom: 3px solid transparent;
  color: #b8b8b8;
  padding: 1rem 1.5rem;
  font-size: 1.1rem;
  font-weight: bold;
  cursor: pointer;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-family: 'Courier New', monospace;
}

.tab-button:hover {
  color: #ffd700;
}

.tab-button.active {
  color: #ffd700;
  border-bottom-color: #ffd700;
}

.tab-icon {
  font-size: 1.3rem;
}

/* 标签内容 */
.tab-content {
  min-height: 400px;
}

.settings-section {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.section-title {
  font-size: 1.8rem;
  color: #ffd700;
  margin: 0 0 1rem 0;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.section-icon {
  font-size: 2rem;
}

/* 设置项 */
.setting-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem;
  background: rgba(0, 0, 0, 0.3);
  border: 2px solid rgba(255, 215, 0, 0.2);
  border-radius: 10px;
  transition: all 0.3s ease;
}

.setting-item:hover {
  border-color: rgba(255, 215, 0, 0.4);
  background: rgba(0, 0, 0, 0.4);
}

.setting-label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: #eee;
  font-size: 1.1rem;
  font-weight: bold;
  min-width: 150px;
}

.label-icon {
  font-size: 1.3rem;
}

.slider-container {
  display: flex;
  align-items: center;
  gap: 1rem;
  flex: 1;
  max-width: 300px;
}

.slider {
  flex: 1;
  height: 8px;
  background: rgba(255, 215, 0, 0.2);
  border-radius: 5px;
  outline: none;
  -webkit-appearance: none;
}

.slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 20px;
  height: 20px;
  background: #ffd700;
  border-radius: 50%;
  cursor: pointer;
  box-shadow: 0 0 10px rgba(255, 215, 0, 0.5);
}

.slider::-moz-range-thumb {
  width: 20px;
  height: 20px;
  background: #ffd700;
  border-radius: 50%;
  cursor: pointer;
  border: none;
  box-shadow: 0 0 10px rgba(255, 215, 0, 0.5);
}

.slider-value {
  color: #ffd700;
  font-weight: bold;
  min-width: 50px;
  text-align: right;
}

.select-input {
  padding: 0.7rem 1rem;
  background: rgba(0, 0, 0, 0.5);
  border: 2px solid rgba(255, 215, 0, 0.3);
  border-radius: 8px;
  color: #eee;
  font-size: 1rem;
  font-family: 'Courier New', monospace;
  cursor: pointer;
  transition: all 0.3s ease;
}

.select-input:focus {
  outline: none;
  border-color: #ffd700;
  box-shadow: 0 0 15px rgba(255, 215, 0, 0.3);
}

.toggle-switch {
  position: relative;
  display: inline-block;
  width: 60px;
  height: 30px;
}

.toggle-switch input {
  opacity: 0;
  width: 0;
  height: 0;
}

.toggle-slider {
  position: absolute;
  cursor: pointer;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(255, 215, 0, 0.2);
  transition: 0.3s;
  border-radius: 30px;
}

.toggle-slider:before {
  position: absolute;
  content: "";
  height: 22px;
  width: 22px;
  left: 4px;
  bottom: 4px;
  background-color: #fff;
  transition: 0.3s;
  border-radius: 50%;
}

.toggle-switch input:checked + .toggle-slider {
  background-color: #ffd700;
}

.toggle-switch input:checked + .toggle-slider:before {
  transform: translateX(30px);
}

/* 存档信息卡片 */
.save-info-card {
  background: rgba(0, 0, 0, 0.3);
  border: 2px solid rgba(255, 215, 0, 0.3);
  border-radius: 15px;
  padding: 1.5rem;
  margin-bottom: 1.5rem;
}

.save-info-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 1rem;
  color: #ffd700;
  font-weight: bold;
  font-size: 1.2rem;
}

.info-icon {
  font-size: 1.5rem;
}

.save-info-content {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1rem;
}

.info-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.5rem;
  background: rgba(0, 0, 0, 0.2);
  border-radius: 8px;
}

.info-key {
  color: #aaa;
  font-size: 0.95rem;
}

.info-value {
  color: #fff;
  font-weight: bold;
  font-size: 1rem;
}

.cloud-status {
  display: flex;
  align-items: center;
  gap: 0.3rem;
}

.cloud-status.offline {
  color: #888;
}

.status-icon {
  font-size: 1.1rem;
}

.no-save-data {
  text-align: center;
  padding: 3rem;
  color: #888;
}

.no-save-icon {
  font-size: 4rem;
  display: block;
  margin-bottom: 1rem;
}

/* 存档操作按钮 */
.save-actions {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 1rem;
  margin-bottom: 1rem;
}

.action-btn {
  padding: 1rem;
  background: linear-gradient(135deg, rgba(15, 52, 96, 0.9) 0%, rgba(22, 33, 62, 0.9) 100%);
  border: 2px solid rgba(255, 215, 0, 0.3);
  border-radius: 10px;
  color: #eee;
  font-size: 1rem;
  font-weight: bold;
  cursor: pointer;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  font-family: 'Courier New', monospace;
}

.action-btn:hover:not(:disabled) {
  border-color: #ffd700;
  background: linear-gradient(135deg, rgba(22, 33, 62, 0.95) 0%, rgba(15, 52, 96, 0.95) 100%);
  transform: translateY(-2px);
  box-shadow: 0 4px 15px rgba(255, 215, 0, 0.3);
}

.action-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.action-btn.export {
  border-color: rgba(40, 167, 69, 0.5);
}

.action-btn.export:hover:not(:disabled) {
  border-color: #28a745;
  box-shadow: 0 4px 15px rgba(40, 167, 69, 0.3);
}

.action-btn.import {
  border-color: rgba(0, 123, 255, 0.5);
}

.action-btn.import:hover:not(:disabled) {
  border-color: #007bff;
  box-shadow: 0 4px 15px rgba(0, 123, 255, 0.3);
}

.action-btn.delete {
  border-color: rgba(220, 53, 69, 0.5);
}

.action-btn.delete:hover:not(:disabled) {
  border-color: #dc3545;
  box-shadow: 0 4px 15px rgba(220, 53, 69, 0.3);
}

.action-btn.sync {
  border-color: rgba(255, 193, 7, 0.5);
}

  .action-btn.sync:hover:not(:disabled) {
    border-color: #ffc107;
    box-shadow: 0 4px 15px rgba(255, 193, 7, 0.3);
  }

  .btn-icon {
    font-size: 1.2rem;
  }

  /* 自定义金币设置 */
  .gold-setting {
    margin-bottom: 1.5rem;
  }

  .gold-input-container {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    flex: 1;
    max-width: 300px;
  }

  .gold-input {
    flex: 1;
    padding: 0.7rem 1rem;
    background: rgba(0, 0, 0, 0.5);
    border: 2px solid rgba(255, 215, 0, 0.3);
    border-radius: 8px;
    color: #eee;
    font-size: 1rem;
    font-family: 'Courier New', monospace;
    transition: all 0.3s ease;
  }

  .gold-input:focus {
    outline: none;
    border-color: #ffd700;
    box-shadow: 0 0 15px rgba(255, 215, 0, 0.3);
    background: rgba(0, 0, 0, 0.7);
  }

  .gold-input:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .gold-btn {
    padding: 0.7rem 1.5rem;
    background: linear-gradient(135deg, rgba(255, 215, 0, 0.2) 0%, rgba(255, 215, 0, 0.1) 100%);
    border: 2px solid rgba(255, 215, 0, 0.5);
    border-radius: 8px;
    color: #ffd700;
    font-size: 1rem;
    font-weight: bold;
    cursor: pointer;
    transition: all 0.3s ease;
    font-family: 'Courier New', monospace;
    white-space: nowrap;
  }

  .gold-btn:hover:not(:disabled) {
    border-color: #ffd700;
    background: linear-gradient(135deg, rgba(255, 215, 0, 0.3) 0%, rgba(255, 215, 0, 0.2) 100%);
    box-shadow: 0 0 15px rgba(255, 215, 0, 0.3);
    transform: translateY(-2px);
  }

  .gold-btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    transform: none;
  }

/* 消息提示 */
.message {
  padding: 1rem;
  border-radius: 10px;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  animation: fadeIn 0.3s ease-out;
}

.message.success {
  background: rgba(40, 167, 69, 0.2);
  border: 2px solid rgba(40, 167, 69, 0.5);
  color: #51cf66;
}

.message.error {
  background: rgba(220, 53, 69, 0.2);
  border: 2px solid rgba(220, 53, 69, 0.5);
  color: #ff6b6b;
}

.message-icon {
  font-size: 1.2rem;
}

/* 账号信息 */
.account-info {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.account-info-card {
  background: rgba(0, 0, 0, 0.3);
  border: 2px solid rgba(255, 215, 0, 0.3);
  border-radius: 10px;
  padding: 1rem;
}

.account-info-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
  color: #ffd700;
  font-weight: bold;
}

.account-info-value {
  color: #eee;
  font-size: 1.1rem;
  word-break: break-all;
}

.user-id {
  font-family: 'Courier New', monospace;
  font-size: 0.9rem;
  color: #aaa;
}

.account-actions {
  display: flex;
  gap: 1rem;
  margin-top: 1rem;
}

.account-btn {
  flex: 1;
  padding: 1rem;
  background: linear-gradient(135deg, rgba(15, 52, 96, 0.9) 0%, rgba(22, 33, 62, 0.9) 100%);
  border: 2px solid rgba(255, 215, 0, 0.3);
  border-radius: 10px;
  color: #eee;
  font-size: 1rem;
  font-weight: bold;
  cursor: pointer;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  font-family: 'Courier New', monospace;
}

.account-btn:hover:not(:disabled) {
  border-color: #ffd700;
  background: linear-gradient(135deg, rgba(22, 33, 62, 0.95) 0%, rgba(15, 52, 96, 0.95) 100%);
  transform: translateY(-2px);
  box-shadow: 0 4px 15px rgba(255, 215, 0, 0.3);
}

.account-btn.logout {
  border-color: rgba(220, 53, 69, 0.5);
}

.account-btn.logout:hover:not(:disabled) {
  border-color: #dc3545;
  box-shadow: 0 4px 15px rgba(220, 53, 69, 0.3);
}

.no-account {
  text-align: center;
  padding: 3rem;
  color: #888;
}

.no-account-icon {
  font-size: 4rem;
  display: block;
  margin-bottom: 1rem;
}

.auth-button {
  margin-top: 1.5rem;
  padding: 1rem 2rem;
  background: linear-gradient(135deg, rgba(255, 215, 0, 0.2) 0%, rgba(255, 215, 0, 0.1) 100%);
  border: 3px solid #ffd700;
  border-radius: 10px;
  color: #ffd700;
  font-size: 1.2rem;
  font-weight: bold;
  cursor: pointer;
  transition: all 0.3s ease;
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  font-family: 'Courier New', monospace;
}

.auth-button:hover {
  background: linear-gradient(135deg, rgba(255, 215, 0, 0.3) 0%, rgba(255, 215, 0, 0.2) 100%);
  box-shadow: 0 0 20px rgba(255, 215, 0, 0.5);
  transform: translateY(-2px);
}

/* 响应式设计 */
@media (max-width: 768px) {
  .settings-card {
    padding: 1.5rem;
  }
  
  .tabs {
    flex-wrap: wrap;
  }
  
  .tab-button {
    padding: 0.8rem 1rem;
    font-size: 0.95rem;
  }
  
  .setting-item {
    flex-direction: column;
    align-items: flex-start;
    gap: 1rem;
  }
  
  .slider-container {
    width: 100%;
    max-width: 100%;
  }
  
  .save-actions {
    grid-template-columns: 1fr;
  }
  
  .account-actions {
    flex-direction: column;
  }
}

/* 密码修改对话框样式 */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 10000;
  backdrop-filter: blur(4px);
}

.modal-content {
  background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
  border: 2px solid #ffd700;
  border-radius: 12px;
  padding: 2rem;
  min-width: 400px;
  max-width: 500px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
  animation: modalSlideIn 0.3s ease-out;
}

@keyframes modalSlideIn {
  from {
    opacity: 0;
    transform: translateY(-20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
  padding-bottom: 1rem;
  border-bottom: 2px solid #ffd700;
}

.modal-title {
  color: #ffd700;
  font-size: 1.5rem;
  margin: 0;
}

.modal-close {
  background: transparent;
  border: none;
  color: #ffd700;
  font-size: 2rem;
  cursor: pointer;
  padding: 0;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  transition: all 0.2s;
}

.modal-close:hover {
  background: rgba(255, 215, 0, 0.1);
  transform: rotate(90deg);
}

.modal-body {
  margin-bottom: 1.5rem;
}

.form-group {
  margin-bottom: 1.5rem;
}

.form-label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: #ffd700;
  font-weight: bold;
  margin-bottom: 0.5rem;
  font-size: 1rem;
}

.label-icon {
  font-size: 1.2rem;
}

.form-input {
  width: 100%;
  padding: 0.75rem;
  background: rgba(15, 52, 96, 0.7);
  border: 2px solid #444;
  border-radius: 6px;
  color: #eee;
  font-size: 1rem;
  font-family: inherit;
  transition: all 0.3s;
  box-sizing: border-box;
}

.form-input:focus {
  outline: none;
  border-color: #ffd700;
  background: rgba(15, 52, 96, 0.9);
}

.form-input:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.error-message {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: #ff6b6b;
  background: rgba(255, 107, 107, 0.1);
  border: 1px solid #ff6b6b;
  padding: 0.75rem;
  border-radius: 6px;
  font-size: 0.9rem;
  margin-top: 1rem;
}

.error-icon {
  font-size: 1.2rem;
}

.modal-footer {
  display: flex;
  gap: 1rem;
  justify-content: flex-end;
}

.modal-btn {
  padding: 0.75rem 1.5rem;
  border: 2px solid;
  border-radius: 6px;
  font-size: 1rem;
  font-weight: bold;
  cursor: pointer;
  transition: all 0.3s;
  font-family: inherit;
}

.modal-btn.cancel {
  background: transparent;
  color: #aaa;
  border-color: #666;
}

.modal-btn.cancel:hover:not(:disabled) {
  background: rgba(102, 102, 102, 0.2);
  border-color: #888;
  color: #eee;
}

.modal-btn.confirm {
  background: linear-gradient(135deg, #00ff00, #00cc00);
  color: #000;
  border-color: #00ff00;
}

.modal-btn.confirm:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 255, 0, 0.3);
}

.modal-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  transform: none;
}

@media (max-width: 600px) {
  .modal-content {
    min-width: 90%;
    margin: 1rem;
  }
  
  .modal-footer {
    flex-direction: column;
  }
  
  .modal-btn {
    width: 100%;
  }
}
</style>

