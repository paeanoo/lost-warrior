-- ============================================
-- PostgreSQL 数据库建表 SQL 语句
-- 适用于 Supabase PostgreSQL 数据库
-- ============================================

-- ============================================
-- 1. save_data 表 - 游戏存档表（必需）
-- ============================================

-- 创建游戏存档表
CREATE TABLE IF NOT EXISTS save_data (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  game_data JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id)
);

-- 创建索引以提高查询性能
CREATE INDEX IF NOT EXISTS idx_save_data_user_id ON save_data(user_id);
CREATE INDEX IF NOT EXISTS idx_save_data_created_at ON save_data(created_at);
CREATE INDEX IF NOT EXISTS idx_save_data_updated_at ON save_data(updated_at);

-- 启用 Row Level Security (RLS)
ALTER TABLE save_data ENABLE ROW LEVEL SECURITY;

-- 创建 RLS 策略：用户只能访问自己的数据
CREATE POLICY "Users can view own save data"
  ON save_data FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own save data"
  ON save_data FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own save data"
  ON save_data FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own save data"
  ON save_data FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================
-- 2. 触发器函数 - 自动更新 updated_at
-- ============================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 为 save_data 表创建触发器
CREATE TRIGGER update_save_data_updated_at
  BEFORE UPDATE ON save_data
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- 3. weapons 表 - 武器数据表（可选，用于未来扩展）
-- ============================================

CREATE TABLE IF NOT EXISTS weapons (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  type VARCHAR(50) NOT NULL,
  damage INTEGER NOT NULL DEFAULT 0,
  damage_range_min INTEGER NOT NULL DEFAULT 0,
  damage_range_max INTEGER NOT NULL DEFAULT 0,
  range_value INTEGER NOT NULL DEFAULT 0,
  cooldown INTEGER NOT NULL DEFAULT 0,
  scaling JSONB DEFAULT '{}',
  tags TEXT[] DEFAULT '{}',
  unlocked BOOLEAN DEFAULT false,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_weapons_type ON weapons(type);
CREATE INDEX IF NOT EXISTS idx_weapons_unlocked ON weapons(unlocked);

-- 启用 RLS（如果需要用户特定的武器数据）
-- ALTER TABLE weapons ENABLE ROW LEVEL SECURITY;

-- ============================================
-- 4. skills 表 - 技能数据表（可选，用于未来扩展）
-- ============================================

CREATE TABLE IF NOT EXISTS skills (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  type VARCHAR(50) NOT NULL,
  description TEXT,
  effect JSONB DEFAULT '{}',
  cooldown INTEGER DEFAULT 0,
  duration INTEGER DEFAULT 0,
  cost INTEGER DEFAULT 0,
  unlocked BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_skills_type ON skills(type);
CREATE INDEX IF NOT EXISTS idx_skills_unlocked ON skills(unlocked);

-- 启用 RLS（如果需要用户特定的技能数据）
-- ALTER TABLE skills ENABLE ROW LEVEL SECURITY;

-- ============================================
-- 5. user_progress 表 - 用户进度表（可选，用于统计和分析）
-- ============================================

CREATE TABLE IF NOT EXISTS user_progress (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  level INTEGER NOT NULL DEFAULT 1,
  exp BIGINT NOT NULL DEFAULT 0,
  total_playtime INTEGER NOT NULL DEFAULT 0, -- 总游戏时间（秒）
  highest_level_reached INTEGER NOT NULL DEFAULT 1,
  total_kills INTEGER NOT NULL DEFAULT 0,
  total_deaths INTEGER NOT NULL DEFAULT 0,
  achievements JSONB DEFAULT '[]',
  statistics JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id)
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_user_progress_user_id ON user_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_user_progress_level ON user_progress(level);
CREATE INDEX IF NOT EXISTS idx_user_progress_highest_level ON user_progress(highest_level_reached);

-- 启用 RLS
ALTER TABLE user_progress ENABLE ROW LEVEL SECURITY;

-- 创建 RLS 策略
CREATE POLICY "Users can view own progress"
  ON user_progress FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own progress"
  ON user_progress FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own progress"
  ON user_progress FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own progress"
  ON user_progress FOR DELETE
  USING (auth.uid() = user_id);

-- 为 user_progress 表创建触发器
CREATE TRIGGER update_user_progress_updated_at
  BEFORE UPDATE ON user_progress
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- 6. game_sessions 表 - 游戏会话记录表（可选，用于分析）
-- ============================================

CREATE TABLE IF NOT EXISTS game_sessions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  session_start TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  session_end TIMESTAMP WITH TIME ZONE,
  duration INTEGER, -- 会话时长（秒）
  level_reached INTEGER,
  score INTEGER DEFAULT 0,
  kills INTEGER DEFAULT 0,
  deaths INTEGER DEFAULT 0,
  session_data JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_game_sessions_user_id ON game_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_game_sessions_session_start ON game_sessions(session_start);
CREATE INDEX IF NOT EXISTS idx_game_sessions_level_reached ON game_sessions(level_reached);

-- 启用 RLS
ALTER TABLE game_sessions ENABLE ROW LEVEL SECURITY;

-- 创建 RLS 策略
CREATE POLICY "Users can view own sessions"
  ON game_sessions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own sessions"
  ON game_sessions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own sessions"
  ON game_sessions FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own sessions"
  ON game_sessions FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================
-- 验证查询
-- ============================================

-- 检查所有表是否创建成功
SELECT 
  table_name,
  table_type
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('save_data', 'weapons', 'skills', 'user_progress', 'game_sessions')
ORDER BY table_name;

-- 检查 RLS 是否启用
SELECT 
  tablename, 
  rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename IN ('save_data', 'weapons', 'skills', 'user_progress', 'game_sessions')
ORDER BY tablename;

-- 检查索引
SELECT 
  tablename,
  indexname,
  indexdef
FROM pg_indexes
WHERE schemaname = 'public'
AND tablename IN ('save_data', 'weapons', 'skills', 'user_progress', 'game_sessions')
ORDER BY tablename, indexname;

-- ============================================
-- 说明
-- ============================================
-- 1. save_data 表：必需，用于存储游戏存档数据
-- 2. weapons 表：可选，目前代码中使用配置数据，但可以用于未来扩展
-- 3. skills 表：可选，目前代码中使用配置数据，但可以用于未来扩展
-- 4. user_progress 表：可选，用于统计和分析用户进度
-- 5. game_sessions 表：可选，用于记录和分析游戏会话
-- 6. users 表：由 Supabase Auth 系统自动管理，无需手动创建
--
-- 注意：
-- - 所有包含 user_id 的表都启用了 RLS（Row Level Security）
-- - RLS 策略确保用户只能访问自己的数据
-- - 触发器自动更新 updated_at 字段
-- - 可以根据实际需求选择创建哪些表

