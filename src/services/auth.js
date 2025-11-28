import { supabase } from '../config/supabase'
import { SupabaseService } from './supabaseService'
import { Storage } from '../utils/storage'

// 用户认证状态管理
class AuthService {
  constructor() {
    this.user = null
    this.isLoading = true
    this.listeners = []
    this.connectionStatus = {
      connected: false,
      databaseAccessible: false,
      message: '正在检查连接...',
      lastChecked: null
    }
    
    // 监听认证状态变化
    supabase.auth.onAuthStateChange((event, session) => {
      console.log('Auth state changed:', event, session?.user?.email)
      this.user = session?.user || null
      this.notifyListeners()
      
      if (event === 'SIGNED_IN' && this.user) {
        // 登录后同步云端存档
        this.syncCloudSave()
      } else if (event === 'SIGNED_OUT') {
        // 登出后清除用户数据和本地存储
        this.user = null
        // 清除本地存储的玩家数据
        localStorage.removeItem('playerData')
        console.log('已清除本地玩家数据')
      }
    })
    
    // 初始化时检查当前用户和连接状态
    this.init()
    this.checkConnectionStatus()
  }
  
  // 初始化，检查当前登录状态
  async init() {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      this.user = user
      if (user) {
        await this.syncCloudSave()
      }
    } catch (error) {
      console.error('初始化认证状态失败:', error)
    } finally {
      this.isLoading = false
      this.notifyListeners()
    }
  }
  
  // 注册
  async signUp(email, password, username = null) {
    try {
      const result = await SupabaseService.signUp(email, password, username)
      const { data, error } = result
      
      // 如果有错误，先处理错误
      if (error) {
        console.error('注册错误:', error)
        
        // 检查常见的错误类型
        if (error.message) {
          // 邮箱已被使用
          if (error.message.includes('already registered') || 
              error.message.includes('already exists') ||
              error.message.includes('User already registered')) {
            return { 
              success: false, 
              error: '该邮箱已被注册，请使用其他邮箱或直接登录' 
            }
          }
          
          // 密码不符合要求
          if (error.message.includes('Password') || 
              error.message.includes('password') ||
              error.message.includes('密码')) {
            return { 
              success: false, 
              error: '密码不符合要求，请使用至少6个字符的密码' 
            }
          }
          
          // 邮箱格式错误
          if (error.message.includes('email') || 
              error.message.includes('Email') ||
              error.message.includes('邮箱')) {
            return { 
              success: false, 
              error: '邮箱格式不正确，请检查后重试' 
            }
          }
        }
        
        throw error
      }
      
      // 检查是否需要邮箱验证
      // 如果 data.user 存在但 data.session 为 null，说明需要邮箱验证
      if (data && data.user && !data.session) {
        // 需要邮箱验证，不设置 user，返回特殊标识
        return { 
          success: true, 
          data,
          requiresEmailConfirmation: true,
          message: '注册成功！请检查您的邮箱并点击验证链接以完成注册。'
        }
      }
      
      // 如果用户已确认（有 session），设置用户并创建存档
      if (data && data.user && data.session) {
        this.user = data.user
        // 注册后创建初始存档
        await this.createInitialSave()
        return { success: true, data }
      }
      
      // 如果 data.user 为 null，可能是配置问题或其他原因
      if (!data || !data.user) {
        console.error('注册返回数据异常:', { 
          data, 
          hasUser: !!data?.user,
          hasSession: !!data?.session,
          dataKeys: data ? Object.keys(data) : null,
          fullData: JSON.stringify(data, null, 2)
        })
        
        // 检查是否是 Supabase 配置问题
        const connectionStatus = await this.checkConnectionStatus()
        if (!connectionStatus.connected) {
          return { 
            success: false, 
            error: '无法连接到服务器。请检查网络连接或 Supabase 配置是否正确。' 
          }
        }
        
        // 检查是否是数据库表问题
        if (!connectionStatus.databaseAccessible) {
          return { 
            success: false, 
            error: '数据库配置异常。请确认已在 Supabase 中创建 save_data 表。' 
          }
        }
        
        return { 
          success: false, 
          error: '注册失败：无法创建用户账户。请检查浏览器控制台的详细错误信息，或联系管理员。' 
        }
      }
      
      return { success: true, data }
    } catch (error) {
      console.error('注册失败:', error)
      
      // 提供更友好的错误信息
      let errorMessage = '注册失败，请稍后重试'
      if (error.message) {
        if (error.message.includes('network') || error.message.includes('fetch')) {
          errorMessage = '网络连接失败，请检查网络后重试'
        } else if (error.message.includes('timeout')) {
          errorMessage = '请求超时，请稍后重试'
        } else {
          errorMessage = error.message
        }
      }
      
      return { success: false, error: errorMessage }
    }
  }
  
  // 登录
  async signIn(email, password) {
    try {
      console.log('开始调用 Supabase 登录服务', { email: email })
      
      // 直接使用 supabase.auth 进行登录，绕过 SupabaseService 以获取更直接的错误信息
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      })
      
      console.log('Supabase 登录响应:', { hasData: !!data, hasError: !!error })
      
      if (error) {
        console.error('Supabase 登录错误:', {
          message: error.message,
          status: error.status,
          name: error.name,
          code: error.code
        })
        
        // 检查是否是邮箱未验证的错误
        if (error.message && (
          error.message.includes('Email not confirmed') || 
          error.message.includes('email_not_confirmed') ||
          error.message.includes('未确认') ||
          error.message.includes('验证') ||
          error.code === 'email_not_confirmed'
        )) {
          return { 
            success: false, 
            error: '请先验证您的邮箱。请检查您的邮箱并点击验证链接。',
            requiresEmailConfirmation: true,
            originalError: error
          }
        }
        
        // 检查是否是密码错误
        if (error.message && (
          error.message.includes('Invalid login credentials') ||
          error.message.includes('密码') ||
          error.message.includes('password') ||
          error.code === 'invalid_credentials'
        )) {
          return { 
            success: false, 
            error: '邮箱或密码错误，请检查后重试',
            originalError: error
          }
        }
        
        // 检查是否是网络错误
        if (error.message && (
          error.message.includes('network') ||
          error.message.includes('fetch') ||
          error.message.includes('connect')
        )) {
          return { 
            success: false, 
            error: '网络连接失败，请检查网络后重试',
            originalError: error
          }
        }
        
        // 其他错误
        throw error
      }
      
      if (data && data.user) {
        console.log('登录成功，用户信息:', { id: data.user.id, email: data.user.email })
        this.user = data.user
        
        try {
          // 登录后同步云端存档
          await this.syncCloudSave()
          console.log('存档同步完成')
        } catch (syncError) {
          console.error('存档同步失败:', syncError)
          // 存档同步失败不影响登录成功状态
        }
        
        return { success: true, data }
      }
      
      console.error('登录返回数据异常:', { 
        data, 
        hasUser: !!data?.user,
        hasSession: !!data?.session
      })
      
      return { success: false, error: '登录失败：无法获取用户信息' }
    } catch (error) {
      console.error('登录过程中捕获异常:', error)
      return { 
        success: false, 
        error: error.message || '登录失败，请稍后重试',
        originalError: error
      }
    }
  }
  
  // 登出
  async signOut() {
    try {
      // 清除本地存储的玩家数据
      localStorage.removeItem('playerData')
      console.log('登出时已清除本地玩家数据')
      await SupabaseService.signOut()
      this.user = null
      return { success: true }
    } catch (error) {
      console.error('登出失败:', error)
      // 即使登出失败，也清除本地数据
      localStorage.removeItem('playerData')
      return { success: false, error: error.message }
    }
  }
  
  // 修改密码
  async updatePassword(newPassword) {
    try {
      if (!this.user) {
        return { success: false, error: '请先登录' }
      }
      
      if (!newPassword || newPassword.length < 6) {
        return { success: false, error: '密码长度至少为6个字符' }
      }
      
      const { data, error } = await supabase.auth.updateUser({
        password: newPassword
      })
      
      if (error) {
        console.error('修改密码失败:', error)
        let errorMessage = '修改密码失败'
        if (error.message) {
          if (error.message.includes('same') || error.message.includes('相同')) {
            errorMessage = '新密码不能与旧密码相同'
          } else if (error.message.includes('weak') || error.message.includes('弱')) {
            errorMessage = '密码强度不足，请使用更复杂的密码'
          } else {
            errorMessage = error.message
          }
        }
        return { success: false, error: errorMessage }
      }
      
      return { success: true, message: '密码修改成功' }
    } catch (error) {
      console.error('修改密码异常:', error)
      return { success: false, error: error.message || '修改密码失败，请稍后重试' }
    }
  }
  
  // 创建初始存档
  async createInitialSave() {
    if (!this.user) return
    
    // 创建全新的初始存档，重置所有进度
    const defaultData = {
      userId: this.user.id, // 标记存档属于哪个用户
      level: 1,
      exp: 0,
      gold: 0,
      health: 100,
      attack: 10,
      defense: 5,
      speed: 200,
      critRate: 5,
      critDamage: 150,
      healthRegen: 0,
      attackSpeed: 100,
      lifeSteal: 0,
      damageReduction: 0,
      unlockedWeapons: ['sword', 'dagger'],
      currentWeapon: 'sword',
      weaponLevels: {}, // 武器等级
      completedLevels: [], // 新账号没有完成的关卡
      currentLevel: 1 // 从第一关开始
    }
    
    // 保存到本地和云端
    await Storage.savePlayerData(defaultData)
    await SupabaseService.saveGameData(this.user.id, defaultData)
    console.log('已创建新账号初始存档')
  }
  
  // 同步云端存档
  async syncCloudSave() {
    console.log('开始同步云端存档')
    if (!this.user) {
      console.log('用户未登录，跳过存档同步')
      return false
    }
    
    try {
      console.log(`尝试为用户 ${this.user.id} 同步云端存档`)
      
      // 从云端加载存档
      console.log('尝试从云端加载存档')
      const cloudData = await SupabaseService.loadGameData(this.user.id)
      
      if (cloudData) {
        console.log('云端有存档，准备加载到本地')
        // 如果云端有存档，使用云端存档（优先）
        // 确保userId标记正确
        cloudData.userId = this.user.id
        await Storage.savePlayerData(cloudData)
        console.log('已从云端加载存档')
        return true
      } else {
        console.log('云端没有存档，检查本地存档')
        // 如果云端没有存档，检查本地存档
        const localData = Storage.loadPlayerData()
        if (localData) {
          // 检查本地存档是否属于当前用户（通过检查是否有userId标记）
          // 如果没有userId标记或userId不匹配，说明是旧数据，应该创建新存档
          if (!localData.userId || localData.userId !== this.user.id) {
            console.log('本地存档不属于当前用户，创建新存档')
            await this.createInitialSave()
            return true
          }
          console.log('本地有存档，准备上传到云端')
          // 确保userId标记正确
          localData.userId = this.user.id
          await SupabaseService.saveGameData(this.user.id, localData)
          console.log('已将本地存档上传到云端')
          return true
        } else {
          console.log('本地也没有存档，创建初始存档')
          // 如果本地也没有存档，创建初始存档
          await this.createInitialSave()
          return true
        }
      }
    } catch (error) {
      console.error('同步云端存档失败:', {
        message: error.message,
        stack: error.stack
      })
      // 存档同步失败不应该阻止用户继续游戏
      console.log('存档同步失败，但不影响游戏继续进行')
      return false
    }
  }
  
  // 保存游戏数据到云端
  async saveGameData(gameData) {
    if (!this.user) {
      // 未登录时只保存到本地
      Storage.savePlayerData(gameData)
      return
    }
    
    try {
      // 同时保存到本地和云端
      Storage.savePlayerData(gameData)
      await SupabaseService.saveGameData(this.user.id, gameData)
      console.log('游戏数据已保存到云端')
    } catch (error) {
      console.error('保存游戏数据到云端失败:', error)
      // 即使云端保存失败，本地保存仍然成功
    }
  }
  
  // 订阅状态变化
  subscribe(callback) {
    this.listeners.push(callback)
    // 立即调用一次，传递当前状态
    callback(this.user, this.isLoading)
    
    // 返回取消订阅函数
    return () => {
      this.listeners = this.listeners.filter(listener => listener !== callback)
    }
  }
  
  // 通知所有监听器
  notifyListeners() {
    this.listeners.forEach(callback => {
      try {
        callback(this.user, this.isLoading)
      } catch (error) {
        console.error('通知监听器失败:', error)
      }
    })
  }
  
  // 获取当前用户
  getCurrentUser() {
    return this.user
  }
  
  // 检查是否已登录
  isAuthenticated() {
    return !!this.user
  }

  // 检查连接状态
  async checkConnectionStatus() {
    try {
      // 测试 Supabase 连接
      const connectionTest = await SupabaseService.testConnection()
      this.connectionStatus.connected = connectionTest.connected
      this.connectionStatus.message = connectionTest.message
      
      let dbTest = null
      // 如果连接正常，测试数据库访问
      if (connectionTest.connected) {
        dbTest = await SupabaseService.testDatabaseAccess()
        this.connectionStatus.databaseAccessible = dbTest.accessible
        if (!dbTest.accessible) {
          this.connectionStatus.message = dbTest.message
        }
      }
      
      this.connectionStatus.lastChecked = new Date()
      this.notifyListeners()
      
      // 输出连接状态到控制台
      console.log('=== Supabase 连接状态 ===')
      console.log('连接状态:', connectionTest.connected ? '✅ 已连接' : '❌ 未连接')
      console.log('连接信息:', connectionTest.message)
      if (connectionTest.connected && dbTest) {
        console.log('数据库访问:', dbTest.accessible ? '✅ 正常' : '❌ 异常')
        console.log('数据库信息:', dbTest.message)
      }
      console.log('检查时间:', this.connectionStatus.lastChecked.toLocaleString())
      console.log('========================')
      
      return this.connectionStatus
    } catch (error) {
      console.error('检查连接状态失败:', error)
      this.connectionStatus.connected = false
      this.connectionStatus.message = '检查连接状态失败: ' + error.message
      this.connectionStatus.lastChecked = new Date()
      this.notifyListeners()
      return this.connectionStatus
    }
  }

  // 获取连接状态
  getConnectionStatus() {
    return this.connectionStatus
  }
}

// 导出单例
export const authService = new AuthService()

