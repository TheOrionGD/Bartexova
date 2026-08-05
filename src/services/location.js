/**
 * Smart Geolocation service with high accuracy, low accuracy fallback,
 * permissions check, and reverse geocoding via OpenStreetMap (Nominatim).
 */
export async function getGPSLocation() {
  if (!navigator.geolocation) {
    throw new Error('Geolocation is not supported by your browser.');
  }

  // Check secure context (Geolocation requires HTTPS or localhost)
  if (
    typeof window !== 'undefined' &&
    window.isSecureContext === false &&
    !window.location.hostname.includes('localhost') &&
    window.location.hostname !== '127.0.0.1'
  ) {
    throw new Error('GPS Geolocation requires a secure (HTTPS) connection or localhost. Please check your site URL.');
  }

  // Differentiate permissions state if supported by browser
  if (navigator.permissions && navigator.permissions.query) {
    try {
      const permStatus = await navigator.permissions.query({ name: 'geolocation' });
      if (permStatus.state === 'denied') {
        throw new Error('Location permission is currently blocked in your browser site settings. Click the site settings/lock icon in your browser address bar to allow location access.');
      }
    } catch (e) {
      // Permission API query failed or unsupported permission name, proceed to getCurrentPosition
    }
  }

  const tryGetPosition = (options) => {
    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, options);
    });
  };

  let position;
  try {
    // Attempt 1: High Accuracy with 10s timeout
    position = await tryGetPosition({
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 30000
    });
  } catch (err) {
    // If user explicitly denied permission (code 1), do not retry with low accuracy
    if (err.code === 1) {
      throw new Error('Location permission was denied. Please click the lock/settings icon in your browser address bar and grant Location access for this website.');
    }

    // Attempt 2: Fallback to Low Accuracy (Wi-Fi/Cell/IP triangulation) with 15s timeout
    try {
      position = await tryGetPosition({
        enableHighAccuracy: false,
        timeout: 15000,
        maximumAge: 60000
      });
    } catch (fallbackErr) {
      if (fallbackErr.code === 1) {
        throw new Error('Location permission was denied. Please allow location access in your browser site settings.');
      } else if (fallbackErr.code === 3) {
        throw new Error('GPS positioning timed out. Please make sure location services are turned on on your device.');
      } else if (fallbackErr.code === 2) {
        throw new Error('GPS position unavailable. Please type your neighborhood name manually.');
      } else {
        throw new Error(fallbackErr.message || 'Unable to retrieve GPS position. Please enter your neighborhood manually.');
      }
    }
  }

  const lat = position.coords.latitude;
  const lon = position.coords.longitude;

  // Reverse geocoding via OpenStreetMap (Nominatim)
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
