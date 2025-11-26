<template>
  <div class="auth-container">
    <!-- 动态背景 -->
    <div class="background-animation">
      <div class="stars"></div>
      <div class="stars2"></div>
      <div class="stars3"></div>
    </div>

    <!-- 主要内容 -->
    <div class="auth-card">
      <div class="auth-header">
        <h1 class="auth-title">
          <span class="title-icon">⚔</span>
          {{ isLogin ? '登录' : '注册' }}
        </h1>
        <p class="auth-subtitle">{{ isLogin ? '欢迎回来，勇士！' : '创建新账号，开始冒险' }}</p>
      </div>

      <!-- 表单 -->
      <form @submit.prevent="handleSubmit" class="auth-form">
        <div v-if="!isLogin" class="form-group">
          <label for="username" class="form-label">
            <span class="label-icon">👤</span>
            用户名
          </label>
          <input
            id="username"
            v-model="username"
            type="text"
            class="form-input"
            placeholder="请输入用户名（2-20个字符）"
            required
            minlength="2"
            maxlength="20"
            :disabled="loading"
          />
        </div>
        <div class="form-group">
          <label for="email" class="form-label">
            <span class="label-icon">📧</span>
            邮箱
          </label>
          <input
            id="email"
            v-model="email"
            type="email"
            class="form-input"
            placeholder="请输入邮箱地址"
            required
            :disabled="loading"
          />
        </div>

        <div class="form-group">
          <label for="password" class="form-label">
            <span class="label-icon">🔒</span>
            密码
          </label>
          <input
            id="password"
            v-model="password"
            type="password"
            class="form-input"
            placeholder="请输入密码（至少6位）"
            required
            minlength="6"
            :disabled="loading"
          />
        </div>

        <div v-if="!isLogin" class="form-group">
          <label for="confirmPassword" class="form-label">
            <span class="label-icon">🔒</span>
            确认密码
          </label>
          <input
            id="confirmPassword"
            v-model="confirmPassword"
            type="password"
            class="form-input"
            placeholder="请再次输入密码"
            required
            minlength="6"
            :disabled="loading"
          />
        </div>

        <!-- 错误提示 -->
        <div v-if="error" class="error-message">
          <span class="error-icon">⚠️</span>
          {{ error }}
        </div>

        <!-- 成功提示 -->
        <div v-if="success" class="success-message" :class="{ 'email-confirmation': success.includes('邮箱') }">
          <span class="success-icon">✅</span>
          <div class="success-content">
            <div class="success-text">{{ success }}</div>
            <div v-if="success.includes('邮箱')" class="email-tip">
              <span class="tip-icon">📧</span>
              <div class="email-tip-content">
                <div class="email-tip-text">请前往您的邮箱查找验证邮件：</div>
                <div class="email-address">{{ registeredEmail }}</div>
                <div class="email-tip-text">点击邮件中的链接完成验证后即可登录。</div>
              </div>
            </div>
          </div>
        </div>

        <!-- 提交按钮 -->
        <button type="submit" class="submit-btn" :disabled="loading">
          <span v-if="loading" class="loading-spinner">⏳</span>
          <span v-else class="btn-icon">{{ isLogin ? '🚪' : '✨' }}</span>
          <span class="btn-text">{{ loading ? '处理中...' : (isLogin ? '登录' : '注册') }}</span>
        </button>
      </form>

      <!-- 切换登录/注册 -->
      <div class="auth-switch">
        <span class="switch-text">
          {{ isLogin ? '还没有账号？' : '已有账号？' }}
        </span>
        <button @click="toggleMode" class="switch-btn" :disabled="loading">
          {{ isLogin ? '立即注册' : '立即登录' }}
        </button>
      </div>

      <!-- 返回主菜单 -->
      <div class="auth-footer">
        <button @click="goBack" class="back-btn" :disabled="loading">
          <span class="back-icon">←</span>
          返回主菜单
        </button>
      </div>
    </div>
  </div>
</template>

<script>
import { authService } from '../services/auth'

export default {
  name: 'Auth',
  data() {
    return {
      isLogin: true,
      username: '',
      email: '',
      password: '',
      confirmPassword: '',
      loading: false,
      error: '',
      success: '',
      registeredEmail: '' // 保存注册的邮箱地址，用于显示提示
    }
  },
  methods: {
    async handleSubmit() {
      this.error = ''
      this.success = ''
      
      // 验证密码确认
      if (!this.isLogin && this.password !== this.confirmPassword) {
        this.error = '两次输入的密码不一致'
        return
      }
      
      // 基本输入验证
      if (!this.email || !this.password) {
        this.error = this.isLogin ? '请输入邮箱和密码' : '请填写所有必填字段'
        return
      }
      
      this.loading = true
      
      try {
        console.log('开始登录流程', { email: this.email, isLogin: this.isLogin })
        
        let result
        if (this.isLogin) {
          result = await authService.signIn(this.email, this.password)
        } else {
          // 验证用户名
          if (!this.username || this.username.trim().length < 2) {
            this.error = '用户名至少需要2个字符'
            this.loading = false
            return
          }
          if (this.username.trim().length > 20) {
            this.error = '用户名不能超过20个字符'
            this.loading = false
            return
          }
          result = await authService.signUp(this.email, this.password, this.username.trim())
        }
        
        console.log('认证结果:', result)
        
        if (result.success) {
          // 检查是否需要邮箱验证
          if (result.requiresEmailConfirmation) {
            // 保存邮箱地址，用于显示提示
            this.registeredEmail = this.email
            this.success = result.message || '注册成功！请检查您的邮箱并点击验证链接以完成注册。验证后即可登录。'
            // 不跳转，让用户看到提示信息
            // 清空表单
            this.email = ''
            this.password = ''
            this.confirmPassword = ''
            this.username = ''
          } else {
            this.success = this.isLogin ? '登录成功！' : '注册成功！正在登录...'
            
            // 添加更多的路由状态检查
            console.log('当前路由状态:', {
              currentRoute: this.$route.path,
              routerInstance: !!this.$router,
              routesAvailable: this.$router && this.$router.getRoutes ? this.$router.getRoutes().map(r => r.path).join(', ') : '无路由'
            })
            
            // 延迟跳转，让用户看到成功消息
            setTimeout(() => {
              console.log('准备执行路由跳转')
              try {
                if (this.$router) {
                  console.log('执行路由跳转:', '/')
                  this.$router.push('/').then(() => {
                    console.log('路由跳转成功完成')
                  }).catch(err => {
                    console.error('路由跳转失败:', err)
                    // 跳转失败时的备选方案
                    console.log('尝试使用window.location.href作为备选方案')
                    window.location.href = '/'
                  })
                } else {
                  console.error('Router实例不存在，尝试直接跳转')
                  window.location.href = '/'
                }
              } catch (navError) {
                console.error('导航过程中发生异常:', navError)
                window.location.href = '/'
              }
            }, 1000)
          }
        } else {
          // 如果是需要邮箱验证的错误，显示特殊提示
          if (result.requiresEmailConfirmation) {
            this.error = result.error || '请先验证您的邮箱。请检查您的邮箱并点击验证链接。'
          } else {
            this.error = result.error || (this.isLogin ? '登录失败，请检查邮箱和密码' : '注册失败，请稍后重试')
          }
        }
      } catch (error) {
        console.error('登录过程中捕获异常:', error)
        this.error = '登录失败，请检查网络连接或稍后重试'
        // 显示更详细的错误信息在控制台
        if (error.response) {
          console.error('响应错误:', error.response.data)
        }
      } finally {
        this.loading = false
        console.log('登录流程结束')
      }
    },
    
    toggleMode() {
      this.isLogin = !this.isLogin
      this.error = ''
      this.success = ''
      this.username = ''
      this.password = ''
      this.confirmPassword = ''
      this.registeredEmail = ''
    },
    
    goBack() {
      this.$router.push('/')
    }
  }
}
</script>

<style scoped>
.auth-container {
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

/* 认证卡片 */
.auth-card {
  position: relative;
  z-index: 1;
  background: linear-gradient(135deg, rgba(15, 52, 96, 0.9) 0%, rgba(22, 33, 62, 0.9) 100%);
  border: 3px solid rgba(255, 215, 0, 0.3);
  border-radius: 20px;
  padding: 3rem;
  max-width: 450px;
  width: 90%;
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
.auth-header {
  text-align: center;
  margin-bottom: 2rem;
}

.auth-title {
  font-size: 2.5rem;
  color: #ffd700;
  text-shadow: 
    0 0 10px rgba(255, 215, 0, 0.5),
    2px 2px 0px #000;
  margin-bottom: 0.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
}

.title-icon {
  font-size: 2.5rem;
  animation: swordSwing 2s ease-in-out infinite;
}

@keyframes swordSwing {
  0%, 100% { transform: rotate(0deg); }
  50% { transform: rotate(15deg); }
}

.auth-subtitle {
  color: #b8b8b8;
  font-size: 1rem;
  margin-top: 0.5rem;
}

/* 表单 */
.auth-form {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.form-label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: #eee;
  font-size: 1rem;
  font-weight: bold;
}

.label-icon {
  font-size: 1.2rem;
}

.form-input {
  padding: 0.9rem 1.2rem;
  background: rgba(0, 0, 0, 0.3);
  border: 2px solid rgba(255, 215, 0, 0.2);
  border-radius: 10px;
  color: #eee;
  font-size: 1rem;
  font-family: 'Courier New', monospace;
  transition: all 0.3s ease;
}

.form-input:focus {
  outline: none;
  border-color: #ffd700;
  box-shadow: 0 0 15px rgba(255, 215, 0, 0.3);
  background: rgba(0, 0, 0, 0.5);
}

.form-input:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.form-input::placeholder {
  color: #888;
}

/* 错误和成功消息 */
.error-message,
.success-message {
  padding: 1rem;
  border-radius: 10px;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.95rem;
  animation: fadeIn 0.3s ease-out;
}

.error-message {
  background: rgba(220, 53, 69, 0.2);
  border: 2px solid rgba(220, 53, 69, 0.5);
  color: #ff6b6b;
}

.success-message {
  background: rgba(40, 167, 69, 0.2);
  border: 2px solid rgba(40, 167, 69, 0.5);
  color: #51cf66;
}

.success-message.email-confirmation {
  background: rgba(255, 193, 7, 0.2);
  border: 2px solid rgba(255, 193, 7, 0.5);
  color: #ffc107;
}

.success-content {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  flex: 1;
}

.success-text {
  font-weight: bold;
}

.email-tip {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  font-size: 0.9rem;
  color: #ffd700;
  margin-top: 0.5rem;
  padding-top: 0.75rem;
  border-top: 1px solid rgba(255, 215, 0, 0.3);
}

.tip-icon {
  font-size: 1.1rem;
  flex-shrink: 0;
  margin-top: 0.1rem;
}

.email-tip-content {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  flex: 1;
  line-height: 1.6;
}

.email-tip-text {
  color: #ffd700;
  font-size: 0.9rem;
}

.email-address {
  background: rgba(255, 215, 0, 0.15);
  border: 1px solid rgba(255, 215, 0, 0.4);
  border-radius: 6px;
  padding: 0.5rem 0.75rem;
  font-family: 'Courier New', monospace;
  font-size: 0.95rem;
  color: #ffed4e;
  font-weight: bold;
  word-break: break-all;
  margin: 0.25rem 0;
}

.error-icon,
.success-icon {
  font-size: 1.2rem;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 提交按钮 */
.submit-btn {
  padding: 1.2rem;
  background: linear-gradient(135deg, rgba(255, 215, 0, 0.2) 0%, rgba(255, 215, 0, 0.1) 100%);
  border: 3px solid #ffd700;
  border-radius: 10px;
  color: #eee;
  font-size: 1.2rem;
  font-weight: bold;
  font-family: 'Courier New', monospace;
  cursor: pointer;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  margin-top: 0.5rem;
}

.submit-btn:hover:not(:disabled) {
  background: linear-gradient(135deg, rgba(255, 215, 0, 0.3) 0%, rgba(255, 215, 0, 0.2) 100%);
  box-shadow: 0 0 20px rgba(255, 215, 0, 0.5);
  transform: translateY(-2px);
}

.submit-btn:active:not(:disabled) {
  transform: translateY(0);
}

.submit-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-icon {
  font-size: 1.3rem;
}

.loading-spinner {
  font-size: 1.3rem;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

/* 切换登录/注册 */
.auth-switch {
  margin-top: 2rem;
  text-align: center;
  padding-top: 1.5rem;
  border-top: 1px solid rgba(255, 215, 0, 0.2);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
}

.switch-text {
  color: #b8b8b8;
  font-size: 0.95rem;
}

.switch-btn {
  background: none;
  border: none;
  color: #ffd700;
  font-size: 0.95rem;
  font-weight: bold;
  cursor: pointer;
  text-decoration: underline;
  transition: color 0.3s ease;
}

.switch-btn:hover:not(:disabled) {
  color: #ffed4e;
}

.switch-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* 底部返回按钮 */
.auth-footer {
  margin-top: 1.5rem;
  text-align: center;
}

.back-btn {
  background: none;
  border: 2px solid rgba(255, 215, 0, 0.3);
  border-radius: 8px;
  color: #b8b8b8;
  padding: 0.7rem 1.5rem;
  font-size: 0.95rem;
  font-family: 'Courier New', monospace;
  cursor: pointer;
  transition: all 0.3s ease;
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
}

.back-btn:hover:not(:disabled) {
  border-color: #ffd700;
  color: #ffd700;
  background: rgba(255, 215, 0, 0.1);
}

.back-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.back-icon {
  font-size: 1.1rem;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .auth-card {
    padding: 2rem 1.5rem;
  }
  
  .auth-title {
    font-size: 2rem;
  }
  
  .form-input {
    padding: 0.8rem 1rem;
  }
  
  .submit-btn {
    padding: 1rem;
    font-size: 1rem;
  }
}
</style>

