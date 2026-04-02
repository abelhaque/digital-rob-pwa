// Digital Rob PWA - TypeScript Types

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  synced: boolean;
}

export interface QueuedMessage {
  id: string;
  content: string;
  timestamp: number;
}

export interface DeviceInfo {
  id: string;
  registeredAt: string;
  lastSeen: string;
}

export interface PushNotification {
  id: string;
  title: string;
  body: string;
  sentAt: string;
}

export interface ChatResponse {
  response: string;
  source?: 'knowledge_base' | 'ai';
  error?: boolean;
}

export interface SpeechRecognitionResult {
  transcript: string;
  confidence: number;
  isFinal: boolean;
}

export type ConnectionStatus = 'online' | 'offline' | 'connecting';
