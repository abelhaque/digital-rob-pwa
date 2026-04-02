// Digital Rob PWA - Push Notifications Hook
import { useState, useCallback, useEffect, useRef } from 'react';
import { subscribeToNotifications, registerDeviceForPush } from '@/lib/supabase';
import type { PushNotification } from '@/types';

interface UsePushNotificationsReturn {
  isSupported: boolean;
  permission: NotificationPermission | null;
  requestPermission: () => Promise<boolean>;
  notifications: PushNotification[];
  clearNotifications: () => void;
}

export function usePushNotifications(): UsePushNotificationsReturn {
  const [isSupported, setIsSupported] = useState(true);
  const [permission, setPermission] = useState<NotificationPermission | null>(null);
  const [notifications, setNotifications] = useState<PushNotification[]>([]);
  const unsubscribeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    // Check if notifications are supported
    if (!('Notification' in window)) {
      setIsSupported(false);
      return;
    }

    setPermission(Notification.permission);

    // Subscribe to Supabase realtime notifications
    unsubscribeRef.current = subscribeToNotifications((notification) => {
      setNotifications(prev => [notification, ...prev]);
      
      // Show browser notification
      if (Notification.permission === 'granted') {
        new Notification(notification.title, {
          body: notification.body,
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
          tag: notification.id,
          requireInteraction: true
        });
      }
    });

    return () => {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
      }
    };
  }, []);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    if (!('Notification' in window)) {
      return false;
    }

    try {
      const result = await Notification.requestPermission();
      setPermission(result);

      if (result === 'granted') {
        // Register for push notifications if supported
        if ('serviceWorker' in navigator && 'PushManager' in window) {
          try {
            const registration = await navigator.serviceWorker.ready;
            
            // Check for existing subscription
            let subscription = await registration.pushManager.getSubscription();
            
            if (!subscription) {
              // Create new subscription
              // Note: In production, you'd get VAPID keys from your server
              // For now, we just register the device in Supabase
              subscription = await registration.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: urlBase64ToUint8Array(
                  'BEl62iTMgU2L1P6l4g6l6g6l6g6l6g6l6g6l6g6l6g6l6g6l6g6l6g6l6g6l6g6l6g6l6g6l6g6l6g6l6g6l6g6l6g6l6g6l6g6l6g6l6g='
                ) as BufferSource
              });
            }

            // Register device in Supabase
            await registerDeviceForPush(subscription);
          } catch (error) {
            console.error('Error registering push:', error);
          }
        }

        return true;
      }

      return false;
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      return false;
    }
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  return {
    isSupported,
    permission,
    requestPermission,
    notifications,
    clearNotifications
  };
}

// Helper function to convert VAPID key
function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding)
    .replace(/\-/g, '+')
    .replace(/_/g, '/');

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }

  return outputArray;
}
