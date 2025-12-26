// Mapbox Services - Directions API, Distance Matrix, Geocoding, etc.

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN || '';

/**
 * Lấy route directions giữa 2 điểm (thay vì đường thẳng)
 * @param {Object} origin - {longitude, latitude}
 * @param {Object} destination - {longitude, latitude}
 * @param {String} profile - 'driving', 'walking', 'cycling', 'driving-traffic'
 * @returns {Object} - {route, distance, duration, geometry}
 */
export async function getDirections(origin, destination, profile = 'driving') {
  try {
    const url = `https://api.mapbox.com/directions/v5/mapbox/${profile}/${origin.longitude},${origin.latitude};${destination.longitude},${destination.latitude}?geometries=geojson&access_token=${MAPBOX_TOKEN}`;
    
    const response = await fetch(url);
    const data = await response.json();

    if (data.code !== 'Ok' || !data.routes || data.routes.length === 0) {
      throw new Error('Không tìm thấy route');
    }

    const route = data.routes[0];
    
    return {
      success: true,
      route: route,
      distance: route.distance / 1000, // km
      duration: route.duration / 60, // minutes
      geometry: route.geometry, // GeoJSON LineString
      steps: route.legs[0].steps // Turn-by-turn directions
    };
  } catch (error) {
    console.error('Mapbox Directions API error:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Tính khoảng cách và thời gian giữa nhiều điểm (Matrix API)
 * @param {Array} origins - [{longitude, latitude}, ...]
 * @param {Array} destinations - [{longitude, latitude}, ...]
 * @param {String} profile - 'driving', 'walking', 'cycling'
 * @returns {Object} - {distances, durations}
 */
export async function getDistanceMatrix(origins, destinations, profile = 'driving') {
  try {
    // Format: lon,lat;lon,lat;...
    const coordinates = [...origins, ...destinations]
      .map(coord => `${coord.longitude},${coord.latitude}`)
      .join(';');
    
    const sources = origins.map((_, i) => i).join(';');
    const dest = destinations.map((_, i) => origins.length + i).join(';');

    const url = `https://api.mapbox.com/directions-matrix/v1/mapbox/${profile}/${coordinates}?sources=${sources}&destinations=${dest}&access_token=${MAPBOX_TOKEN}`;
    
    const response = await fetch(url);
    const data = await response.json();

    if (data.code !== 'Ok') {
      throw new Error('Matrix API request failed');
    }

    return {
      success: true,
      distances: data.distances, // meters
      durations: data.durations, // seconds
      sources: data.sources,
      destinations: data.destinations
    };
  } catch (error) {
    console.error('Mapbox Matrix API error:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Geocoding: Tìm địa chỉ từ tọa độ (reverse geocoding)
 * @param {Number} longitude
 * @param {Number} latitude
 * @returns {Object} - {address, place}
 */
export async function reverseGeocode(longitude, latitude) {
  try {
    const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${longitude},${latitude}.json?access_token=${MAPBOX_TOKEN}`;
    
    const response = await fetch(url);
    const data = await response.json();

    if (!data.features || data.features.length === 0) {
      return {
        success: false,
        error: 'Không tìm thấy địa chỉ'
      };
    }

    const place = data.features[0];
    
    return {
      success: true,
      address: place.place_name,
      place: place,
      context: place.context
    };
  } catch (error) {
    console.error('Mapbox Geocoding error:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Forward Geocoding: Tìm tọa độ từ địa chỉ
 * @param {String} query - Địa chỉ cần tìm
 * @returns {Object} - {coordinates, place}
 */
export async function forwardGeocode(query) {
  try {
    const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?access_token=${MAPBOX_TOKEN}`;
    
    const response = await fetch(url);
    const data = await response.json();

    if (!data.features || data.features.length === 0) {
      return {
        success: false,
        error: 'Không tìm thấy địa điểm'
      };
    }

    const place = data.features[0];
    
    return {
      success: true,
      coordinates: {
        longitude: place.center[0],
        latitude: place.center[1]
      },
      place: place,
      address: place.place_name
    };
  } catch (error) {
    console.error('Mapbox Geocoding error:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Tính thời gian ước tính theo loại di chuyển
 * @param {Number} distanceKm - Khoảng cách (km)
 * @param {String} mode - 'walking', 'cycling', 'driving'
 * @returns {Number} - Thời gian (phút)
 */
export function estimateTravelTime(distanceKm, mode = 'driving') {
  // Tốc độ trung bình (km/h)
  const speeds = {
    walking: 5,
    cycling: 15,
    driving: 40,
    'driving-traffic': 30
  };

  const speed = speeds[mode] || speeds.driving;
  const hours = distanceKm / speed;
  const minutes = hours * 60;
  
  return Math.round(minutes);
}

/**
 * Format thời gian từ phút sang text
 * @param {Number} minutes
 * @returns {String}
 */
export function formatDuration(minutes) {
  if (minutes < 1) return '< 1 phút';
  if (minutes < 60) return `${Math.round(minutes)} phút`;
  
  const hours = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}
