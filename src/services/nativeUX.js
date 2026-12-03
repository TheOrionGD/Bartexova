import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { StatusBar, Style } from '@capacitor/status-bar';
import { Keyboard } from '@capacitor/keyboard';

/**
 * Trigger tactile haptic feedback safely across Native & Web environments.
 * @param {'light' | 'medium' | 'heavy'} level 
 */
export async function triggerHaptic(level = 'light') {
  if (!Capacitor.isNativePlatform()) return;
  try {
    const styleMap = {
      light: ImpactStyle.Light,
      medium: ImpactStyle.Medium,
      heavy: ImpactStyle.Heavy
    };
    await Haptics.impact({ style: styleMap[level] || ImpactStyle.Light });
  } catch {
    // Ignore web fallback or unsupported device error
  }
}

/**
 * Trigger haptic notification feedback for key events (success, warning, error).
 * @param {'success' | 'warning' | 'error'} type 
 */
export async function triggerHapticNotification(type = 'success') {
  if (!Capacitor.isNativePlatform()) return;
  try {
    const typeMap = {
      success: NotificationType.Success,
      warning: NotificationType.Warning,
      error: NotificationType.Error
    };
    await Haptics.notification({ type: typeMap[type] || NotificationType.Success });
  } catch {
    // Ignore fallback
  }
}

/**
 * Trigger subtle selection tick feedback (for tabs, radio toggles, selection changes).
 */
export async function triggerHapticSelection() {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await Haptics.selectionStart();
    await Haptics.selectionChanged();
  } catch {
    // Ignore fallback
  }
}

/**
 * Update native Android / iOS Status Bar to match dark / light app theme.
 * @param {'dark' | 'light'} theme 
 */
export async function syncStatusBarTheme(theme) {
  if (!Capacitor.isNativePlatform()) return;
  try {
    if (theme === 'dark') {
      await StatusBar.setStyle({ style: Style.Dark });
      await StatusBar.setBackgroundColor({ color: '#212121' });
    } else {
      await StatusBar.setStyle({ style: Style.Light });
      await StatusBar.setBackgroundColor({ color: '#fafafa' });
    }
  } catch (e) {
    console.warn('[NativeUX] StatusBar update skipped:', e.message);
  }
}

/**
 * Initialize Keyboard behavior for mobile forms (resizes, accessory bar).
 */
export function initNativeKeyboard() {
  if (!Capacitor.isNativePlatform()) return;
  try {
    Keyboard.addListener('keyboardWillShow', (_info) => {
      document.body.classList.add('keyboard-open');
    });
    Keyboard.addListener('keyboardWillHide', () => {
      document.body.classList.remove('keyboard-open');
    });
  } catch (e) {
    console.warn('[NativeUX] Keyboard listener initialization skipped:', e.message);
  }
}
