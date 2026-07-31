import { PushNotifications } from '@capacitor/push-notifications';
import { App } from '@capacitor/app';
import { reconnectSocket } from './socket';

export async function initPushNotifications() {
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
    PushNotifications.addListener('registration', (token) => {
      console.log('[Barterly Push] FCM Registration Token:', token.value);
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

  // App resume listener: Android background JS suspension wake path
  try {
    App.addListener('resume', () => {
      console.log('[Barterly App] Woke up from background! Re-establishing Socket.IO connection...');
      reconnectSocket();
    });
  } catch (err) {
    console.warn('[Barterly App] Capacitor App resume listener not supported on web');
  }
}
