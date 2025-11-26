import { createClient } from '@supabase/supabase-js'

// Supabase配置
let supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://mkxhavnhydnsbrcmbsau.supabase.co'
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1reGhhdm5oeWRuc2JyY21ic2F1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQwMzExOTYsImV4cCI6MjA3OTYwNzE5Nn0.qyyKMPbq-dIs_XANaVF-rNDEnYW4G_Ay9KigaK2vipw'

// 确保 URL 格式正确（必须以 https:// 开头）
if (supabaseUrl && !supabaseUrl.startsWith('http://') && !supabaseUrl.startsWith('https://')) {
  supabaseUrl = 'https://' + supabaseUrl
}

// 验证配置
if (!supabaseUrl || !supabaseKey) {
  console.error('Supabase 配置错误: URL 或 Key 未设置')
}

console.log('Supabase 配置:', {
  url: supabaseUrl ? supabaseUrl.replace(/\/$/, '') : '未设置',
  hasKey: !!supabaseKey
})

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true
  }
})

// 数据库表结构
export const TABLES = {
  USERS: 'users',
  SAVE_DATA: 'save_data',
  WEAPONS: 'weapons',
  SKILLS: 'skills'
}

