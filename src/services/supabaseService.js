import { supabase, TABLES } from '../config/supabase'

// Supabase服务
export const SupabaseService = {
  // 保存游戏数据
  async saveGameData(userId, gameData) {
    try {
      console.log('开始保存游戏数据', { userId, gameDataKeys: Object.keys(gameData || {}) })
      
      // 验证 supabase 客户端连接
      if (!supabase || !supabase.from) {
        throw new Error('Supabase 客户端未正确初始化')
      }
      
      // 验证 userId
      if (!userId) {
        throw new Error('用户ID不能为空')
      }
      
      // 验证 gameData
      if (!gameData || typeof gameData !== 'object') {
        throw new Error('游戏数据格式错误')
      }
      
      const { data, error } = await supabase
        .from(TABLES.SAVE_DATA)
        .upsert({
          user_id: userId,
          game_data: gameData,
          updated_at: new Date().toISOString()
        }, {
          onConflict: 'user_id'
        })
        
      console.log('保存游戏数据响应:', { hasData: !!data, hasError: !!error })
      
      if (error) {
        console.error('保存游戏数据错误详情:', {
          message: error.message,
          code: error.code,
          status: error.status,
          details: error.details
        })
        throw error
      }
      return data
    } catch (error) {
      console.error('保存游戏数据异常:', error)
      return null
    }
  },

  // 加载游戏数据
  async loadGameData(userId) {
    try {
      console.log('开始加载游戏数据', { userId })
      
      // 验证 supabase 客户端连接
      if (!supabase || !supabase.from) {
        throw new Error('Supabase 客户端未正确初始化')
      }
      
      // 验证 userId
      if (!userId) {
        throw new Error('用户ID不能为空')
      }
      
      const { data, error } = await supabase
        .from(TABLES.SAVE_DATA)
        .select('game_data')
        .eq('user_id', userId)
        .single()
      
      console.log('加载游戏数据响应:', { hasData: !!data, hasError: !!error })
      
      if (error) {
        console.error('加载游戏数据错误详情:', {
          message: error.message,
          code: error.code,
          status: error.status
        })
        
        // 如果记录不存在，返回空数据
        if (error.code === 'PGRST116') {
          console.log('用户尚无游戏存档')
          return null
        }
        throw error
      }
      return data?.game_data || null
    } catch (error) {
      console.error('加载游戏数据异常:', error)
      return null
    }
  },

  // 用户注册
  async signUp(email, password, username = null) {
    try {
      const signUpData = {
        email,
        password
      }
      
      // 如果提供了用户名，将其存储在 user_metadata 中
      if (username) {
        signUpData.options = {
          data: {
            username: username
          }
        }
      }
      
      console.log('开始注册，邮箱:', email, '用户名:', username || '未提供')
      
      const { data, error } = await supabase.auth.signUp(signUpData)
      
      // 详细记录返回数据
      console.log('注册返回数据:', {
        hasData: !!data,
        hasUser: !!data?.user,
        hasSession: !!data?.session,
        userEmail: data?.user?.email,
        userId: data?.user?.id,
        error: error ? {
          message: error.message,
          status: error.status,
          name: error.name
        } : null
      })
      
      if (error) {
        console.error('注册错误详情:', {
          message: error.message,
          status: error.status,
          name: error.name,
          stack: error.stack
        })
        throw error
      }
      
      return { data, error: null }
    } catch (error) {
      console.error('注册失败:', error)
      // 返回错误对象，而不是抛出，让调用者处理
      return { data: null, error }
    }
  },

  // 用户登录
  async signIn(email, password) {
    try {
      console.log('开始 Supabase 登录', { email: email.substring(0, 3) + '***@' + email.split('@')[1] })
      
      // 验证 supabase 客户端连接
      if (!supabase || !supabase.auth) {
        throw new Error('Supabase 客户端未正确初始化')
      }
      
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      })
      
      console.log('Supabase 登录结果:', { hasData: !!data, hasError: !!error })
      
      if (error) {
        console.error('Supabase 登录错误详情:', {
          message: error.message,
          code: error.code,
          status: error.status
        })
        throw error
      }
      return data
    } catch (error) {
      console.error('Supabase 登录异常:', error)
      throw error
    }
  },

  // 用户登出
  async signOut() {
    try {
      const { error } = await supabase.auth.signOut()
      if (error) throw error
    } catch (error) {
      console.error('登出失败:', error)
      throw error
    }
  },

  // 获取当前用户
  getCurrentUser() {
    return supabase.auth.getUser()
  },

  // 测试 Supabase 连接
  async testConnection() {
    try {
      console.log('开始检查数据库连接')
      
      // 验证 supabase 客户端是否存在
      if (!supabase) {
        throw new Error('Supabase 客户端未初始化')
      }
      
      // 尝试执行一个简单的查询来验证连接
      try {
        const { data: authData } = await supabase.auth.getSession()
        console.log('Auth session check:', { hasSession: !!authData.session })
      } catch (authError) {
        console.error('Auth service check failed:', authError)
      }
      
      // 尝试访问一个公共表（如果存在）
      try {
        if (TABLES.SAVE_DATA) {
          const { data: tableData, error: tableError } = await supabase
            .from(TABLES.SAVE_DATA)
            .select('*')
            .limit(1)
          console.log('Table access check:', { hasData: !!tableData, error: !!tableError })
        }
      } catch (tableError) {
        console.error('Table access failed:', tableError)
      }
      
      // 检查配置信息（不输出敏感信息）
      console.log('Supabase client configuration check:', {
        isInitialized: !!supabase
      })
      
      // 尝试获取当前用户（这是一个轻量级的 API 调用）
      const { data, error } = await supabase.auth.getUser()
      
      // 如果返回错误但不是网络错误，说明连接是正常的
      if (error && error.message && !error.message.includes('fetch')) {
        return { 
          connected: true, 
          message: 'Supabase 连接正常',
          error: null 
        }
      }
      
      // 如果没有错误，连接正常
      if (!error) {
        return { 
          connected: true, 
          message: 'Supabase 连接正常',
          error: null 
        }
      }
      
      // 检查是否是网络错误
      if (error.message && error.message.includes('fetch')) {
        return { 
          connected: false, 
          message: '无法连接到 Supabase 服务器',
          error: error.message 
        }
      }
      
      return { 
        connected: true, 
        message: 'Supabase 连接正常',
        error: null 
      }
    } catch (error) {
      console.error('连接测试异常:', error)
      return { 
        connected: false, 
        message: '连接测试失败: ' + error.message,
        error: error.message 
      }
    }
  },

  // 测试数据库表访问
  async testDatabaseAccess() {
    try {
      console.log('开始测试数据库表访问')
      
      // 验证表名是否存在
      if (!TABLES.SAVE_DATA) {
        console.error('TABLES.SAVE_DATA 未定义')
        return { 
          accessible: false, 
          message: '数据库表配置错误：表名未定义',
          error: 'TABLES.SAVE_DATA is undefined' 
        }
      }
      
      const tableName = TABLES.SAVE_DATA
      console.log('测试数据库表访问，表名:', tableName)
      
      // 验证 supabase 客户端
      if (!supabase || !supabase.from) {
        console.error('Supabase 客户端未正确初始化')
        return { 
          accessible: false, 
          message: 'Supabase 客户端未正确初始化',
          error: 'Supabase client is not properly initialized' 
        }
      }
      
      // 尝试查询 save_data 表（即使没有数据，也能测试表是否存在）
      // 使用更简单的查询，避免可能的 URL 构建问题
      const query = supabase
        .from(tableName)
        .select('id')
        .limit(1)
      
      // 检查查询对象是否正确构建
      if (!query || typeof query.select !== 'function') {
        console.error('Supabase 查询对象构建失败')
        return { 
          accessible: false, 
          message: '数据库查询构建失败',
          error: 'Query object is invalid' 
        }
      }
      
      console.log('执行数据库查询...')
      const { data, error } = await query
      
      console.log('数据库查询结果:', { hasData: !!data, hasError: !!error })
      
      if (error) {
        console.error('数据库访问错误详情:', {
          message: error.message,
          code: error.code,
          status: error.status,
          details: error.details
        })
        
        // 检查是否是表不存在的错误
        if (error.message && (
          error.message.includes('relation') && error.message.includes('does not exist') ||
          error.message.includes('relation') && error.message.includes('不存在') ||
          error.code === 'PGRST116' || // PostgREST 表不存在错误代码
          error.status === 404
        )) {
          return { 
            accessible: false, 
            message: '数据库表不存在，请执行数据库设置脚本',
            error: error.message 
          }
        }
        
        // 检查是否是权限错误
        if (error.message && (
          error.message.includes('permission') ||
          error.message.includes('权限') ||
          error.code === 'PGRST301' || // PostgREST 权限错误代码
          error.status === 403
        )) {
          return { 
            accessible: false, 
            message: '数据库表权限不足，请检查 RLS 策略设置',
            error: error.message 
          }
        }
        
        // 检查是否是网络错误
        if (error.message && error.message.includes('fetch')) {
          return { 
            accessible: false, 
            message: '网络连接错误，无法访问数据库',
            error: error.message 
          }
        }
        
        // 其他错误
        return { 
          accessible: false, 
          message: '无法访问数据库表: ' + (error.message || error.toString()),
          error: error.message || error.toString() 
        }
      }
      
      return { 
        accessible: true, 
        message: '数据库表访问正常',
        error: null 
      }
    } catch (error) {
      console.error('数据库访问测试异常:', error)
      return { 
        accessible: false, 
        message: '数据库访问测试失败: ' + (error.message || error.toString()),
        error: error.message || error.toString() 
      }
    }
  }
}

