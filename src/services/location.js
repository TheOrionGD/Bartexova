import { Geolocation } from '@capacitor/geolocation';
import { Capacitor } from '@capacitor/core';

/**
 * Smart Geolocation service supporting native Capacitor consent dialogs (Android/iOS)
 * and HTML5 browser fallback, combined with OpenStreetMap (Nominatim) reverse geocoding.
 */
export async function getGPSLocation() {
  let lat = null;
  let lon = null;

  // 1. Native Capacitor Platform Handling
  if (Capacitor.isNativePlatform()) {
    try {
      const permStatus = await Geolocation.checkPermissions();
      if (permStatus.location === 'prompt' || permStatus.location === 'prompt-with-rationale') {
        const req = await Geolocation.requestPermissions();
        if (req.location !== 'granted') {
          throw new Error('Location permission was denied. Please allow location access in your device settings.');
        }
      } else if (permStatus.location === 'denied') {
        throw new Error('Location permission is denied in App Settings. Please grant Location access in Android App Settings.');
      }

      const position = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 30000
      });
      lat = position.coords.latitude;
      lon = position.coords.longitude;
    } catch (err) {
      console.warn('[Capacitor Geolocation] Native fetch error, falling back to browser API:', err.message);
      if (err.message && err.message.includes('denied')) {
        throw err;
      }
    }
  }

  // 2. Web Browser Geolocation Fallback
  if (lat === null || lon === null) {
    if (!navigator.geolocation) {
      throw new Error('Geolocation is not supported by your browser.');
    }

    if (
      typeof window !== 'undefined' &&
      window.isSecureContext === false &&
      !window.location.hostname.includes('localhost') &&
      window.location.hostname !== '127.0.0.1'
    ) {
      throw new Error('GPS Geolocation requires a secure (HTTPS) connection or localhost. Please check your site URL.');
    }

    if (navigator.permissions && navigator.permissions.query) {
      try {
        const permStatus = await navigator.permissions.query({ name: 'geolocation' });
        if (permStatus.state === 'denied') {
          throw new Error('Location permission is currently blocked in your browser site settings. Click the site settings/lock icon in your browser address bar to allow location access.');
        }
      } catch {
        // Ignore
      }
    }

    const tryGetPosition = (options) => {
      return new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, options);
      });
    };

    let position;
    try {
      position = await tryGetPosition({
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 30000
      });
    } catch (err) {
      if (err.code === 1) {
        throw new Error('Location permission was denied. Please click the lock/settings icon in your browser address bar and grant Location access for this website.', { cause: err });
      }

      try {
        position = await tryGetPosition({
          enableHighAccuracy: false,
          timeout: 15000,
          maximumAge: 60000
        });
      } catch (fallbackErr) {
        if (fallbackErr.code === 1) {
          throw new Error('Location permission was denied. Please allow location access in your browser site settings.', { cause: fallbackErr });
        } else if (fallbackErr.code === 3) {
          throw new Error('GPS positioning timed out. Please make sure location services are turned on on your device.', { cause: fallbackErr });
        } else if (fallbackErr.code === 2) {
          throw new Error('GPS position unavailable. Please type your neighborhood name manually.', { cause: fallbackErr });
        } else {
          throw new Error(fallbackErr.message || 'Unable to retrieve GPS position. Please enter your neighborhood manually.', { cause: fallbackErr });
        }
      }
    }

    lat = position.coords.latitude;
    lon = position.coords.longitude;
  }

  // 3. Reverse Geocoding via OpenStreetMap (Nominatim)
  let area = '';
  let fullAddress = '';
  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`, {
      headers: { 'Accept-Language': 'en' }
    });
    if (res.ok) {
      const data = await res.json();
      if (data) {
        if (data.display_name) {
          fullAddress = data.display_name;
        }
        if (data.address) {
          const addr = data.address;
          const local = addr.neighbourhood || addr.suburb || addr.residential || addr.road || addr.quarter || addr.village || '';
          const cityOrTown = addr.city || addr.town || addr.city_district || addr.county || addr.state_district || '';
          
          if (local && cityOrTown && local.toLowerCase() !== cityOrTown.toLowerCase()) {
            area = `${local}, ${cityOrTown}`;
          } else {
            area = local || cityOrTown || addr.state || '';
          }
        }
      }
    }
  } catch (e) {
    console.warn('OpenStreetMap reverse geocode failed:', e);
  }

  if (!area && fullAddress) {
    area = fullAddress.split(',').slice(0, 3).join(',').trim();
  }

  return {
    latitude: lat,
    longitude: lon,
    neighborhood: area,
    fullAddress: fullAddress
  };
}
