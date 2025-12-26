// useLocation Hook - Lấy và theo dõi vị trí GPS realtime
import { useState, useEffect } from 'react';
import { Geolocation } from '@capacitor/geolocation';
import { Capacitor } from '@capacitor/core';

export const useLocation = (options = {}) => {
  const {
    enableHighAccuracy = true,
    timeout = 10000,
    maximumAge = 0,
    watch = false // Nếu true, sẽ liên tục cập nhật vị trí
  } = options;

  const [location, setLocation] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [permission, setPermission] = useState(null);

  // Kiểm tra và xin quyền truy cập location
  const checkPermission = async () => {
    try {
      const perm = await Geolocation.checkPermissions();
      setPermission(perm.location);

      if (perm.location !== 'granted') {
        const requested = await Geolocation.requestPermissions();
        setPermission(requested.location);
        return requested.location === 'granted';
      }

      return true;
    } catch (err) {
      console.error('Lỗi kiểm tra quyền location:', err);
      setError('Không thể kiểm tra quyền truy cập vị trí');
      return false;
    }
  };

  // Lấy vị trí hiện tại (1 lần)
  const getCurrentPosition = async () => {
    setLoading(true);
    setError(null);

    try {
      const hasPermission = await checkPermission();
      
      if (!hasPermission) {
        throw new Error('Quyền truy cập vị trí bị từ chối');
      }

      const position = await Geolocation.getCurrentPosition({
        enableHighAccuracy,
        timeout,
        maximumAge
      });

      const locationData = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
        altitude: position.coords.altitude,
        heading: position.coords.heading,
        speed: position.coords.speed,
        timestamp: position.timestamp
      };

      setLocation(locationData);
      setLoading(false);
      return locationData;
    } catch (err) {
      console.error('Lỗi lấy vị trí:', err);
      const errorMessage = getErrorMessage(err);
      setError(errorMessage);
      setLoading(false);
      throw new Error(errorMessage);
    }
  };

  // Watch position - Cập nhật liên tục
  useEffect(() => {
    let watchId = null;

    const startWatching = async () => {
      const hasPermission = await checkPermission();
      
      if (!hasPermission) {
        setError('Quyền truy cập vị trí bị từ chối');
        setLoading(false);
        return;
      }

      if (watch) {
        try {
          watchId = await Geolocation.watchPosition(
            {
              enableHighAccuracy,
              timeout,
              maximumAge
            },
            (position, err) => {
              if (err) {
                console.error('Lỗi watch position:', err);
                setError(getErrorMessage(err));
                return;
              }

              if (position) {
                const locationData = {
                  latitude: position.coords.latitude,
                  longitude: position.coords.longitude,
                  accuracy: position.coords.accuracy,
                  altitude: position.coords.altitude,
                  heading: position.coords.heading,
                  speed: position.coords.speed,
                  timestamp: position.timestamp
                };
                setLocation(locationData);
                setError(null);
              }
            }
          );
          setLoading(false);
        } catch (err) {
          console.error('Lỗi bắt đầu watch position:', err);
          setError(getErrorMessage(err));
          setLoading(false);
        }
      } else {
        // Nếu không watch, chỉ lấy 1 lần
        getCurrentPosition();
      }
    };

    startWatching();

    // Cleanup khi unmount
    return () => {
      if (watchId) {
        Geolocation.clearWatch({ id: watchId });
      }
    };
  }, [watch, enableHighAccuracy, timeout, maximumAge]);

  // Chuyển đổi error message sang tiếng Việt
  const getErrorMessage = (err) => {
    const message = err.message || err.toString();
    
    if (message.includes('denied') || message.includes('permission')) {
      return 'Quyền truy cập vị trí bị từ chối';
    }
    if (message.includes('timeout')) {
      return 'Hết thời gian chờ lấy vị trí';
    }
    if (message.includes('unavailable')) {
      return 'Không thể lấy vị trí. Kiểm tra GPS/Location có bật không';
    }
    
    return 'Lỗi không xác định khi lấy vị trí';
  };

  return {
    location,          // Object chứa lat, lng, accuracy, etc.
    error,             // Error message (nếu có)
    loading,           // Đang load hay không
    permission,        // Trạng thái permission: 'granted', 'denied', 'prompt'
    getCurrentPosition, // Function để lấy vị trí manually
    checkPermission    // Function để check/request permission
  };
};
