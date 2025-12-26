// LocationContext - Quản lý location sharing giữa nhiều users
import { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { subscribeToUserLocation } from '../services/location';

const LocationContext = createContext({});

export const useLocationSharing = () => {
  const context = useContext(LocationContext);
  if (!context) {
    throw new Error('useLocationSharing phải được dùng trong LocationProvider');
  }
  return context;
};

export const LocationProvider = ({ children }) => {
  const { currentUser } = useAuth();
  const [trackedUserId, setTrackedUserId] = useState(null);
  const [trackedUserLocation, setTrackedUserLocation] = useState(null);
  const [loading, setLoading] = useState(false);

  // Subscribe to tracked user's location khi có user được chọn
  useEffect(() => {
    if (!trackedUserId) {
      setTrackedUserLocation(null);
      return;
    }

    setLoading(true);

    // Lắng nghe vị trí của user được track realtime
    const unsubscribe = subscribeToUserLocation(trackedUserId, (result) => {
      if (result.success) {
        setTrackedUserLocation(result.data);
      } else {
        console.error('Lỗi lắng nghe vị trí:', result.error);
        setTrackedUserLocation(null);
      }
      setLoading(false);
    });

    // Cleanup khi unmount hoặc thay đổi tracked user
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [trackedUserId]);

  const value = {
    trackedUserId,
    setTrackedUserId,
    trackedUserLocation,
    loading,
    isTracking: !!trackedUserId
  };

  return (
    <LocationContext.Provider value={value}>
      {children}
    </LocationContext.Provider>
  );
};

export default LocationContext;
