// Digital Rob PWA - Supabase Client
import { createClient } from '@supabase/supabase-js';
import type { Message, PushNotification } from '@/types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

// Check if Supabase is properly configured
export const isSupabaseConfigured = !!(supabaseUrl && supabaseKey);

// Create client only if configured
export const supabase = isSupabaseConfigured 
  ? createClient(supabaseUrl, supabaseKey)
  : createClient('https://placeholder.supabase.co', 'placeholder');

// Generate or retrieve device ID
export function getDeviceId(): string {
  let deviceId = localStorage.getItem('digital-rob-device-id');
  if (!deviceId) {
    deviceId = `device-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    localStorage.setItem('digital-rob-device-id', deviceId);
  }
  return deviceId;
}

// Save message to Supabase
export async function saveMessage(message: Omit<Message, 'id'>): Promise<Message | null> {
  if (!isSupabaseConfigured) {
    return null;
  }
  
  try {
    const deviceId = getDeviceId();
    const { data, error } = await supabase
      .from('messages')
      .insert([{
        device_id: deviceId,
        role: message.role,
        content: message.content,
        synced: true
      }])
      .select()
      .single();

    if (error) throw error;

    return {
      id: data.id,
      role: data.role,
      content: data.content,
      createdAt: data.created_at,
      synced: data.synced
    };
  } catch (error) {
    console.error('Error saving message:', error);
    return null;
  }
}

// Load messages from Supabase
export async function loadMessages(limit: number = 50): Promise<Message[]> {
  if (!isSupabaseConfigured) {
    return [];
  }
  
  try {
    const deviceId = getDeviceId();
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('device_id', deviceId)
      .order('created_at', { ascending: true })
      .limit(limit);

    if (error) throw error;

    return data.map(msg => ({
      id: msg.id,
      role: msg.role,
      content: msg.content,
      createdAt: msg.created_at,
      synced: msg.synced
    }));
  } catch (error) {
    console.error('Error loading messages:', error);
    return [];
  }
}

// Call chat edge function
export async function sendChatMessage(messages: { role: 'user' | 'assistant'; content: string }[]): Promise<{ response: string; error?: boolean }> {
  if (!isSupabaseConfigured) {
    return {
      response: 'Supabase not configured. Please set up the app first.',
      error: true
    };
  }
  
  try {
    const deviceId = getDeviceId();
    
    // Get the edge function URL
    const functionUrl = `${supabaseUrl}/functions/v1/chat`;
    
    const response = await fetch(functionUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${supabaseKey}`
      },
      body: JSON.stringify({ messages, deviceId })
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return { response: data.response, error: data.error };
  } catch (error) {
    console.error('Error calling chat function:', error);
    return {
      response: 'I am sorry, I cannot connect right now. Please check your internet or call Rob.',
      error: true
    };
  }
}

// Subscribe to push notifications
export function subscribeToNotifications(callback: (notification: PushNotification) => void) {
  if (!isSupabaseConfigured) {
    return () => {};
  }
  
  const subscription = supabase
    .channel('push-notifications')
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'push_notifications'
      },
      (payload) => {
        callback({
          id: payload.new.id,
          title: payload.new.title,
          body: payload.new.body,
          sentAt: payload.new.sent_at
        });
      }
    )
    .subscribe();

  return () => {
    subscription.unsubscribe();
  };
}

// Register device for push notifications
export async function registerDeviceForPush(subscription: PushSubscription): Promise<boolean> {
  if (!isSupabaseConfigured) {
    return false;
  }
  
  try {
    const deviceId = getDeviceId();
    const { error } = await supabase
      .from('device_subscriptions')
      .upsert({
        device_id: deviceId,
        subscription: subscription.toJSON(),
        last_seen: new Date().toISOString()
      });

    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Error registering device:', error);
    return false;
  }
}

// Check connection status
export async function checkConnection(): Promise<boolean> {
  if (!isSupabaseConfigured) {
    return false;
  }
  
  try {
    const { error } = await supabase.from('messages').select('id').limit(1);
    return !error;
  } catch {
    return false;
  }
}
