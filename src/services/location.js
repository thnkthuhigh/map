// Location Service - Xử lý lưu/đọc vị trí từ Firestore
import { doc, setDoc, getDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';

/**
 * Cập nhật vị trí của user lên Firestore
 * @param {string} userId - ID của user
 * @param {object} location - Object chứa latitude, longitude, accuracy, etc.
 */
export const updateUserLocation = async (userId, location) => {
  try {
    if (!userId || !location) {
      throw new Error('userId và location là bắt buộc');
    }

    const locationRef = doc(db, 'locations', userId);
    
    await setDoc(locationRef, {
      latitude: location.latitude,
      longitude: location.longitude,
      accuracy: location.accuracy || null,
      altitude: location.altitude || null,
      heading: location.heading || null,
      speed: location.speed || null,
      timestamp: serverTimestamp(), // Server timestamp để đồng bộ
      updatedAt: new Date().toISOString() // Client timestamp để backup
    }, { merge: true });

    return { success: true };
  } catch (error) {
    console.error('Lỗi cập nhật vị trí:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Lấy vị trí hiện tại của user (1 lần)
 * @param {string} userId - ID của user
 */
export const getUserLocation = async (userId) => {
  try {
    if (!userId) {
      throw new Error('userId là bắt buộc');
    }

    const locationRef = doc(db, 'locations', userId);
    const locationSnap = await getDoc(locationRef);

    if (locationSnap.exists()) {
      return { success: true, data: locationSnap.data() };
    } else {
      return { success: false, error: 'Không tìm thấy vị trí' };
    }
  } catch (error) {
    console.error('Lỗi lấy vị trí:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Lắng nghe thay đổi vị trí của user realtime
 * @param {string} userId - ID của user cần theo dõi
 * @param {function} callback - Callback function nhận data khi có thay đổi
 * @returns {function} Unsubscribe function để dừng lắng nghe
 */
export const subscribeToUserLocation = (userId, callback) => {
  if (!userId) {
    console.error('userId là bắt buộc để subscribe');
    return () => {};
  }

  const locationRef = doc(db, 'locations', userId);

  // onSnapshot sẽ trigger callback mỗi khi có thay đổi
  const unsubscribe = onSnapshot(
    locationRef,
    (doc) => {
      if (doc.exists()) {
        callback({ success: true, data: doc.data() });
      } else {
        callback({ success: false, error: 'Không tìm thấy vị trí' });
      }
    },
    (error) => {
      console.error('Lỗi subscribe location:', error);
      callback({ success: false, error: error.message });
    }
  );

  return unsubscribe;
};

/**
 * Tính khoảng cách giữa 2 điểm (Haversine formula)
 * @param {number} lat1 - Latitude điểm 1
 * @param {number} lon1 - Longitude điểm 1
 * @param {number} lat2 - Latitude điểm 2
 * @param {number} lon2 - Longitude điểm 2
 * @returns {number} Khoảng cách tính bằng km
 */
export const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Bán kính trái đất (km)
  
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  
  return Math.round(distance * 100) / 100; // Làm tròn 2 chữ số thập phân
};

// Helper: Chuyển độ sang radian
const toRadians = (degrees) => {
  return degrees * (Math.PI / 180);
};

/**
 * Format khoảng cách cho dễ đọc
 * @param {number} distanceKm - Khoảng cách tính bằng km
 * @returns {string} - Ví dụ: "1.5 km" hoặc "500 m"
 */
export const formatDistance = (distanceKm) => {
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)} m`;
  }
  return `${distanceKm.toFixed(1)} km`;
};

/**
 * Ước tính thời gian di chuyển (giả sử đi bộ 5km/h)
 * @param {number} distanceKm - Khoảng cách tính bằng km
 * @param {number} speedKmh - Tốc độ (km/h), mặc định 5km/h (đi bộ)
 * @returns {string} - Ví dụ: "15 phút"
 */
export const estimateTime = (distanceKm, speedKmh = 5) => {
  const hours = distanceKm / speedKmh;
  const minutes = Math.round(hours * 60);
  
  if (minutes < 60) {
    return `${minutes} phút`;
  }
  
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h} giờ ${m} phút`;
};
