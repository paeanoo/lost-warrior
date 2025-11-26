<template>
  <div class="diagnostic-container">
    <h2>🔍 系统诊断工具</h2>
    
    <div class="diagnostic-panel">
      <div class="section">
        <h3>连接状态检查</h3>
        <button @click="testSupabaseConnection" class="btn-check">
          测试 Supabase 连接
        </button>
        <div v-if="connectionResult" class="result">
          <p :class="connectionResult.connected ? 'success' : 'error'">
            {{ connectionResult.connected ? '✅ 连接成功' : '❌ 连接失败' }}
          </p>
          <pre v-if="connectionResult.details">{{ JSON.stringify(connectionResult.details, null, 2) }}</pre>
        </div>
      </div>

      <div class="section">
        <h3>数据库表访问</h3>
        <button @click="testDatabaseAccess" class="btn-check">
          测试数据库表访问
        </button>
        <div v-if="databaseResult" class="result">
          <p :class="databaseResult.accessible ? 'success' : 'error'">
            {{ databaseResult.accessible ? '✅ 数据库可访问' : '❌ 数据库访问失败' }}
          </p>
          <p v-if="databaseResult.message">{{ databaseResult.message }}</p>
          <pre v-if="databaseResult.details">{{ JSON.stringify(databaseResult.details, null, 2) }}</pre>
        </div>
      </div>

      <div class="section">
        <h3>用户认证测试</h3>
        <div class="input-group">
          <input 
            v-model="testEmail" 
            type="email" 
            placeholder="输入测试邮箱" 
            class="input-field"
          />
          <input 
            v-model="testPassword" 
            type="password" 
            placeholder="输入测试密码" 
            class="input-field"
          />
          <button @click="testLogin" class="btn-check btn-login">
            测试登录
          </button>
        </div>
        <div v-if="loginResult" class="result">
          <p :class="loginResult.success ? 'success' : 'error'">
            {{ loginResult.success ? '✅ 登录成功' : '❌ 登录失败' }}
          </p>
          <p v-if="loginResult.error">{{ loginResult.error }}</p>
          <pre v-if="loginResult.details">{{ JSON.stringify(loginResult.details, null, 2) }}</pre>
        </div>
      </div>

      <div class="section">
        <h3>配置信息</h3>
        <button @click="showConfigInfo" class="btn-check">
          查看配置信息
        </button>
        <div v-if="configInfo" class="result">
          <pre>{{ JSON.stringify(configInfo, null, 2) }}</pre>
        </div>
      </div>
    </div>

    <div class="troubleshooting-guide">
      <h3>常见问题排查指南</h3>
      <div class="faq">
        <div class="faq-item">
          <h4>连接失败 - 网络问题</h4>
          <p>请检查您的网络连接，确保能访问 Supabase 服务。</p>
        </div>
        <div class="faq-item">
          <h4>数据库访问失败 - 表不存在</h4>
          <p>请确认数据库中已创建 game_saves 表。</p>
        </div>
        <div class="faq-item">
          <h4>登录失败 - 邮箱未验证</h4>
          <p>请检查您的邮箱并点击验证链接。</p>
        </div>
        <div class="faq-item">
          <h4>登录失败 - 凭据错误</h4>
          <p>请确认邮箱和密码是否正确。</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref } from 'vue'
import { SupabaseService } from '../services/supabaseService'
import { authService } from '../services/auth'

export default {
  name: 'Diagnostic',
  setup() {
    const connectionResult = ref(null)
    const databaseResult = ref(null)
    const loginResult = ref(null)
    const configInfo = ref(null)
    const testEmail = ref('')
    const testPassword = ref('')

    const testSupabaseConnection = async () => {
      try {
        connectionResult.value = { loading: true }
        const result = await SupabaseService.testConnection()
        connectionResult.value = result
      } catch (error) {
        connectionResult.value = {
          connected: false,
          message: '连接测试异常',
          details: error.message
        }
      }
    }

    const testDatabaseAccess = async () => {
      try {
        databaseResult.value = { loading: true }
        const result = await SupabaseService.testDatabaseAccess()
        databaseResult.value = result
      } catch (error) {
        databaseResult.value = {
          accessible: false,
          message: '数据库测试异常',
          details: error.message
        }
      }
    }

    const testLogin = async () => {
      if (!testEmail.value || !testPassword.value) {
        loginResult.value = {
          success: false,
          error: '请输入邮箱和密码'
        }
        return
      }

      try {
        loginResult.value = { loading: true }
        const result = await authService.signIn(testEmail.value, testPassword.value)
        loginResult.value = {
          success: result.success,
          error: result.error,
          details: result.data || result.originalError
        }
      } catch (error) {
        loginResult.value = {
          success: false,
          error: error.message,
          details: error
        }
      }
    }

    const showConfigInfo = () => {
      try {
        // 安全地显示配置信息（不显示敏感信息）
        const config = {
          supabaseInitialized: typeof SupabaseService !== 'undefined',
      authServiceInitialized: typeof authService !== 'undefined',
          environment: process.env.NODE_ENV || 'development',
          timestamp: new Date().toISOString()
        }
        configInfo.value = config
      } catch (error) {
        configInfo.value = { error: error.message }
      }
    }

    return {
      connectionResult,
      databaseResult,
      loginResult,
      configInfo,
      testEmail,
      testPassword,
      testSupabaseConnection,
      testDatabaseAccess,
      testLogin,
      showConfigInfo
    }
  }
}
</script>

<style scoped>
.diagnostic-container {
  max-width: 800px;
  margin: 0 auto;
  padding: 20px;
  color: #fff;
  font-family: 'Arial', sans-serif;
}

h2 {
  text-align: center;
  margin-bottom: 30px;
  color: #ffd700;
}

h3 {
  color: #ffd700;
  margin-bottom: 15px;
}

.diagnostic-panel {
  background: rgba(0, 0, 0, 0.8);
  border-radius: 10px;
  padding: 20px;
  margin-bottom: 30px;
}

.section {
  margin-bottom: 25px;
  padding-bottom: 20px;
  border-bottom: 1px solid #333;
}

.section:last-child {
  border-bottom: none;
  margin-bottom: 0;
  padding-bottom: 0;
}

.btn-check {
  background: #4a6fa5;
  color: white;
  border: none;
  padding: 10px 20px;
  border-radius: 5px;
  cursor: pointer;
  font-size: 16px;
  margin-bottom: 15px;
  transition: background 0.3s;
}

.btn-check:hover {
  background: #5a7fb5;
}

.btn-login {
  margin-top: 10px;
  background: #28a745;
}

.btn-login:hover {
  background: #34ce57;
}

.input-group {
  margin-bottom: 15px;
}

.input-field {
  display: block;
  width: 100%;
  padding: 10px;
  margin-bottom: 10px;
  border-radius: 5px;
  border: 1px solid #444;
  background: #222;
  color: white;
  font-size: 16px;
}

.result {
  background: rgba(0, 0, 0, 0.7);
  padding: 15px;
  border-radius: 5px;
  border-left: 3px solid #4a6fa5;
}

.result .success {
  color: #28a745;
  font-weight: bold;
}

.result .error {
  color: #dc3545;
  font-weight: bold;
}

pre {
  background: #111;
  padding: 10px;
  border-radius: 5px;
  overflow-x: auto;
  font-size: 12px;
  margin-top: 10px;
}

.troubleshooting-guide {
  background: rgba(0, 0, 0, 0.8);
  border-radius: 10px;
  padding: 20px;
}

.faq {
  margin-top: 15px;
}

.faq-item {
  margin-bottom: 15px;
  padding: 10px;
  background: rgba(74, 111, 165, 0.1);
  border-radius: 5px;
}

.faq-item h4 {
  margin: 0 0 5px 0;
  color: #ffd700;
}

.faq-item p {
  margin: 0;
  color: #ccc;
}

/* 加载状态 */
.result.loading::before {
  content: '加载中...';
  display: inline-block;
  width: 20px;
  height: 20px;
  border: 3px solid #f3f3f3;
  border-top: 3px solid #3498db;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}
</style>