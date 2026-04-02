// Digital Rob PWA - Offline Message Queue Hook
import { useState, useCallback, useEffect, useRef } from 'react';
import type { Message, QueuedMessage } from '@/types';

interface UseOfflineQueueReturn {
  messages: Message[];
  queuedMessages: QueuedMessage[];
  isOnline: boolean;
  isSyncing: boolean;
  addMessage: (content: string, role: 'user' | 'assistant') => void;
  syncMessages: () => Promise<void>;
  clearMessages: () => void;
}

const STORAGE_KEY = 'digital-rob-messages';
const QUEUE_KEY = 'digital-rob-queue';
const MAX_LOCAL_MESSAGES = 50;

export function useOfflineQueue(
  saveToSupabase: (message: Omit<Message, 'id'>) => Promise<Message | null>,
  sendToAI: (messages: { role: 'user' | 'assistant'; content: string }[]) => Promise<{ response: string }>
): UseOfflineQueueReturn {
  const [messages, setMessages] = useState<Message[]>([]);
  const [queuedMessages, setQueuedMessages] = useState<QueuedMessage[]>([]);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isSyncing, setIsSyncing] = useState(false);
  const syncInProgress = useRef(false);

  // Load messages from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setMessages(parsed);
      } catch (e) {
        console.error('Error parsing stored messages:', e);
      }
    }

    const queued = localStorage.getItem(QUEUE_KEY);
    if (queued) {
      try {
        const parsed = JSON.parse(queued);
        setQueuedMessages(parsed);
      } catch (e) {
        console.error('Error parsing queued messages:', e);
      }
    }
  }, []);

  // Save messages to localStorage when they change
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
  }, [messages]);

  // Save queue to localStorage
  useEffect(() => {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(queuedMessages));
  }, [queuedMessages]);

  // Listen for online/offline events
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      // Auto-sync when coming back online
      if (queuedMessages.length > 0) {
        syncMessages();
      }
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [queuedMessages]);

  const addMessage = useCallback((content: string, role: 'user' | 'assistant') => {
    const newMessage: Message = {
      id: `local-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      role,
      content,
      createdAt: new Date().toISOString(),
      synced: false
    };

    setMessages(prev => {
      const updated = [...prev, newMessage];
      // Keep only last 50 messages
      if (updated.length > MAX_LOCAL_MESSAGES) {
        return updated.slice(-MAX_LOCAL_MESSAGES);
      }
      return updated;
    });

    // If user message and offline, add to queue
    if (role === 'user' && !navigator.onLine) {
      const queued: QueuedMessage = {
        id: newMessage.id,
        content,
        timestamp: Date.now()
      };
      setQueuedMessages(prev => [...prev, queued]);
    }
  }, []);

  const syncMessages = useCallback(async () => {
    if (syncInProgress.current || !navigator.onLine) return;
    
    syncInProgress.current = true;
    setIsSyncing(true);

    try {
      // Process queued messages
      for (const queued of queuedMessages) {
        // Save user message to Supabase
        await saveToSupabase({
          role: 'user',
          content: queued.content,
          createdAt: new Date(queued.timestamp).toISOString(),
          synced: true
        });

        // Get AI response
        const recentMessages = messages.slice(-5).map(m => ({
          role: m.role,
          content: m.content
        }));
        
        const { response } = await sendToAI([...recentMessages, { role: 'user', content: queued.content }]);

        // Save AI response
        await saveToSupabase({
          role: 'assistant',
          content: response,
          createdAt: new Date().toISOString(),
          synced: true
        });

        // Add AI response to local messages
        const aiMessage: Message = {
          id: `local-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          role: 'assistant',
          content: response,
          createdAt: new Date().toISOString(),
          synced: true
        };

        setMessages(prev => {
          const updated = [...prev, aiMessage];
          if (updated.length > MAX_LOCAL_MESSAGES) {
            return updated.slice(-MAX_LOCAL_MESSAGES);
          }
          return updated;
        });
      }

      // Clear queue after successful sync
      setQueuedMessages([]);

      // Mark all messages as synced
      setMessages(prev => prev.map(m => ({ ...m, synced: true })));

    } catch (error) {
      console.error('Error syncing messages:', error);
    } finally {
      syncInProgress.current = false;
      setIsSyncing(false);
    }
  }, [queuedMessages, messages, saveToSupabase, sendToAI]);

  const clearMessages = useCallback(() => {
    setMessages([]);
    setQueuedMessages([]);
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(QUEUE_KEY);
  }, []);

  return {
    messages,
    queuedMessages,
    isOnline,
    isSyncing,
    addMessage,
    syncMessages,
    clearMessages
  };
}
