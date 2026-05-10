-- Run this SQL in your Supabase SQL Editor to create the required tables

CREATE TABLE IF NOT EXISTS events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT,
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    type TEXT NOT NULL,
    description TEXT NOT NULL,
    severity_level TEXT CHECK (severity_level IN ('low', 'medium', 'high') OR severity_level IS NULL)
);

CREATE TABLE IF NOT EXISTS analysis_results (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT,
    image_ref TEXT,
    video_frame_ref TEXT,
    is_threat BOOLEAN NOT NULL,
    description TEXT NOT NULL,
    confidence FLOAT NOT NULL CHECK (confidence >= 0 AND confidence <= 1),
    severity_level TEXT NOT NULL CHECK (severity_level IN ('low', 'medium', 'high')),
    timestamp TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS alert_screenshots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT,
    alert_id TEXT NOT NULL,
    image_data TEXT NOT NULL,
    timestamp TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ai_rate_limits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT UNIQUE NOT NULL,
    daily_count INTEGER DEFAULT 0,
    hourly_count INTEGER DEFAULT 0,
    last_call_time TIMESTAMPTZ,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_labels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL,
    image_data TEXT,
    video_frame_ref TEXT,
    label TEXT NOT NULL CHECK (label IN ('normal', 'suspicious', 'ignore')),
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE events ADD COLUMN IF NOT EXISTS media_ref TEXT;
ALTER TABLE events ADD COLUMN IF NOT EXISTS confidence FLOAT CHECK (confidence >= 0 AND confidence <= 1);
ALTER TABLE analysis_results ADD COLUMN IF NOT EXISTS behavior_prediction TEXT;
ALTER TABLE analysis_results ADD COLUMN IF NOT EXISTS audio_ref TEXT;

CREATE INDEX IF NOT EXISTS idx_events_user_id ON events(user_id);
CREATE INDEX IF NOT EXISTS idx_events_timestamp ON events(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_analysis_user_id ON analysis_results(user_id);
CREATE INDEX IF NOT EXISTS idx_analysis_timestamp ON analysis_results(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_screenshots_user_id ON alert_screenshots(user_id);
CREATE INDEX IF NOT EXISTS idx_screenshots_alert_id ON alert_screenshots(alert_id);
CREATE INDEX IF NOT EXISTS idx_screenshots_timestamp ON alert_screenshots(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_rate_limits_user_id ON ai_rate_limits(user_id);
CREATE INDEX IF NOT EXISTS idx_rate_limits_last_call ON ai_rate_limits(last_call_time DESC);
CREATE INDEX IF NOT EXISTS idx_user_labels_user_id ON user_labels(user_id);
CREATE INDEX IF NOT EXISTS idx_user_labels_created_at ON user_labels(created_at DESC);

ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE analysis_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE alert_screenshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_rate_limits ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own events" ON events;
CREATE POLICY "Users can view own events" ON events
    FOR SELECT USING (auth.uid()::text = user_id OR user_id IS NULL);

DROP POLICY IF EXISTS "Users can insert own events" ON events;
CREATE POLICY "Users can insert own events" ON events
    FOR INSERT WITH CHECK (auth.uid()::text = user_id OR user_id IS NULL);

DROP POLICY IF EXISTS "Users can update own events" ON events;
CREATE POLICY "Users can update own events" ON events
    FOR UPDATE USING (auth.uid()::text = user_id OR user_id IS NULL);

DROP POLICY IF EXISTS "Users can view own analysis_results" ON analysis_results;
CREATE POLICY "Users can view own analysis_results" ON analysis_results
    FOR SELECT USING (auth.uid()::text = user_id OR user_id IS NULL);

DROP POLICY IF EXISTS "Users can insert own analysis_results" ON analysis_results;
CREATE POLICY "Users can insert own analysis_results" ON analysis_results
    FOR INSERT WITH CHECK (auth.uid()::text = user_id OR user_id IS NULL);

DROP POLICY IF EXISTS "Users can view own screenshots" ON alert_screenshots;
CREATE POLICY "Users can view own screenshots" ON alert_screenshots
    FOR SELECT USING (auth.uid()::text = user_id OR user_id IS NULL);

DROP POLICY IF EXISTS "Users can insert own screenshots" ON alert_screenshots;
CREATE POLICY "Users can insert own screenshots" ON alert_screenshots
    FOR INSERT WITH CHECK (auth.uid()::text = user_id OR user_id IS NULL);

DROP POLICY IF EXISTS "Users can view own rate limits" ON ai_rate_limits;
CREATE POLICY "Users can view own rate limits" ON ai_rate_limits
    FOR SELECT USING (auth.uid()::text = user_id);

DROP POLICY IF EXISTS "Users can update own rate limits" ON ai_rate_limits;
CREATE POLICY "Users can update own rate limits" ON ai_rate_limits
    FOR UPDATE USING (auth.uid()::text = user_id);

DROP POLICY IF EXISTS "Users can insert own rate limits" ON ai_rate_limits;
CREATE POLICY "Users can insert own rate limits" ON ai_rate_limits
    FOR INSERT WITH CHECK (auth.uid()::text = user_id);

ALTER TABLE user_labels ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own labels" ON user_labels;
CREATE POLICY "Users can view own labels" ON user_labels
    FOR SELECT USING (auth.uid()::text = user_id);

DROP POLICY IF EXISTS "Users can insert own labels" ON user_labels;
CREATE POLICY "Users can insert own labels" ON user_labels
    FOR INSERT WITH CHECK (auth.uid()::text = user_id);

DROP POLICY IF EXISTS "Users can delete own labels" ON user_labels;
CREATE POLICY "Users can delete own labels" ON user_labels
    FOR DELETE USING (auth.uid()::text = user_id);
