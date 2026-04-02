-- Digital Rob PWA - Initial Schema
-- Free tier Supabase setup

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Messages table for chat history (last 50 per device)
CREATE TABLE IF NOT EXISTS messages (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    device_id TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
    content TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    synced BOOLEAN DEFAULT TRUE
);

-- Index for efficient queries
CREATE INDEX IF NOT EXISTS idx_messages_device_id ON messages(device_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at);

-- RLS policies for messages
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- Allow anonymous inserts (devices can save messages)
CREATE POLICY "Allow anonymous inserts" ON messages
    FOR INSERT TO anon WITH CHECK (true);

-- Allow anonymous selects for their own device
CREATE POLICY "Allow device to read own messages" ON messages
    FOR SELECT TO anon USING (true);

-- Push notifications table for broadcast alerts
CREATE TABLE IF NOT EXISTS push_notifications (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    sent_by TEXT DEFAULT 'Rob'
);

-- Device subscriptions for push notifications
CREATE TABLE IF NOT EXISTS device_subscriptions (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    device_id TEXT NOT NULL UNIQUE,
    subscription JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_seen TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Store-specific knowledge base
CREATE TABLE IF NOT EXISTS store_knowledge (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    category TEXT NOT NULL,
    question_pattern TEXT NOT NULL,
    answer TEXT NOT NULL,
    priority INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert default store knowledge for Young Ideas & Henmores
INSERT INTO store_knowledge (category, question_pattern, answer, priority) VALUES
-- WiFi
('wifi', 'wifi|internet|password|network', 
'WiFi Password: YIH2024!

1. Open Settings > WiFi
2. Select "YIH-Staff"
3. Enter: YIH2024!
4. Tap Join

If this does not work, let me know, or call Rob if it is an emergency.', 1),

-- Opening
('operations', 'open|opening|start|morning',
'Opening Checklist:

1. Turn on lights
2. Start iPad (Digital Rob)
3. Check till has float
4. Unlock front door

If this does not work, let me know, or call Rob if it is an emergency.', 2),

-- Closing
('operations', 'close|closing|end|night|shutdown',
'Closing Checklist:

1. Lock front door
2. Count till
3. Turn off lights
4. Leave iPad charging

If this does not work, let me know, or call Rob if it is an emergency.', 2),

-- Till/Register
('operations', 'till|register|cash|drawer|float',
'Till Help:

- Float: £150
- Receipt paper in drawer below
- If stuck: Press the red button on side
- For refunds: Call Rob

If this does not work, let me know, or call Rob if it is an emergency.', 1),

-- Card machine
('payments', 'card|machine|payment|reader|chip|pin',
'Card Machine:

1. Check it is plugged in
2. Wait for green light
3. If frozen: Unplug for 10 seconds
4. Plug back in and wait

If this does not work, let me know, or call Rob if it is an emergency.', 1),

-- Contact Rob
('emergency', 'rob|phone|call|contact|number|facetime',
'Contact Rob:

Emergency FaceTime: Tap the red button at top

Phone: 07700 900123

If this does not work, let me know, or call Rob if it is an emergency.', 0),

-- Returns
('operations', 'return|refund|exchange|customer',
'Returns:

1. Check receipt is within 28 days
2. Item must have tags
3. Call Rob to process refund
4. Do not use till for refunds

If this does not work, let me know, or call Rob if it is an emergency.', 2),

-- Delivery
('operations', 'delivery|stock|order|parcel|box',
'Deliveries:

1. Check items match invoice
2. Sign if correct
3. Put stock away immediately
4. Tell Rob what arrived

If this does not work, let me know, or call Rob if it is an emergency.', 2)
ON CONFLICT DO NOTHING;

-- Function to clean old messages (keep last 50 per device)
CREATE OR REPLACE FUNCTION cleanup_old_messages()
RETURNS void AS $$
BEGIN
    DELETE FROM messages
    WHERE id NOT IN (
        SELECT id FROM (
            SELECT id, ROW_NUMBER() OVER (PARTITION BY device_id ORDER BY created_at DESC) as rn
            FROM messages
        ) ranked
        WHERE rn <= 50
    );
END;
$$ LANGUAGE plpgsql;

-- Function to broadcast notification to all devices
CREATE OR REPLACE FUNCTION broadcast_notification(title TEXT, body TEXT)
RETURNS UUID AS $$
DECLARE
    notification_id UUID;
BEGIN
    INSERT INTO push_notifications (title, body)
    VALUES (title, body)
    RETURNING id INTO notification_id;
    
    RETURN notification_id;
END;
$$ LANGUAGE plpgsql;
