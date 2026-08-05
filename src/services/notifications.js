import { PushNotifications } from '@capacitor/push-notifications';
import { App } from '@capacitor/app';
import { reconnectSocket } from './socket';
import { api } from './api';

export async function requestWebNotificationPermission() {
  if (typeof window !== 'undefined' && 'Notification' in window) {
    if (Notification.permission === 'default') {
      try {
        await Notification.requestPermission();
      } catch {
        // ignore
      }
    }
  }
}

export function showWebNotification(title, body) {
  if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
    try {
      new Notification(title, {
        body,
        icon: '/favicon.ico',
      });
    } catch {
      // ignore
    }
  }
}

export async function syncFcmToken(tokenValue) {
  if (!tokenValue) return;
  try {
    const authToken = localStorage.getItem('barterly_token');
    if (authToken) {
      await api.saveFcmToken(tokenValue);
      localStorage.setItem('barterly_fcm_token', tokenValue);
      console.log('[Barterly Push] FCM token synced with backend successfully.');
    }
  } catch (err) {
    console.warn('[Barterly Push] Failed to sync FCM token with backend:', err.message);
  }
}

export async function initPushNotifications() {
  requestWebNotificationPermission();
  try {
    const permStatus = await PushNotifications.checkPermissions();
    
    if (permStatus.receive === 'prompt') {
      const requestStatus = await PushNotifications.requestPermissions();
      if (requestStatus.receive !== 'granted') {
        console.warn('[Barterly Push] FCM Notification permission not granted');
        return;
      }
    }

    if (permStatus.receive === 'granted') {
      await PushNotifications.register();
    }

    // Listen for FCM registration token
    PushNotifications.addListener('registration', async (token) => {
      console.log('[Barterly Push] FCM Registration Token:', token.value);
      await syncFcmToken(token.value);
    });

    // Listen for incoming FCM push notification
    PushNotifications.addListener('pushNotificationReceived', (notification) => {
      console.log('[Barterly Push] Notification received:', notification);
    });

    // Handle push notification tap (Wake path)
    PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
      console.log('[Barterly Push] Notification action performed:', action);
      reconnectSocket();
    });

  } catch (err) {
    console.warn('[Barterly Push] Web environment or native push unavailable:', err.message);
  }

  // Sync token if already cached on app launch
  const cachedToken = localStorage.getItem('barterly_fcm_token');
  if (cachedToken) {
    syncFcmToken(cachedToken);
  }

  // App resume listener: Android background JS suspension wake path
  try {
    App.addListener('resume', () => {
      console.log('[Barterly App] Woke up from background! Re-establishing Socket.IO connection...');
      reconnectSocket();
      const currentToken = localStorage.getItem('barterly_fcm_token');
      if (currentToken) {
        syncFcmToken(currentToken);
      }
    });
  } catch {
    console.warn('[Barterly App] Capacitor App resume listener not supported on web');
  }
}
