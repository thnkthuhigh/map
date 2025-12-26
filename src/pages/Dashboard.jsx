// Dashboard Page - Trang chính với bản đồ Mapbox và realtime tracking 2 người
import { useAuth } from '../hooks/useAuth';
import { useLocation } from '../hooks/useLocation';
import { useLocationSharing } from '../contexts/LocationContext';
import { logoutUser } from '../services/auth';
import { updateUserLocation, formatDistance, calculateDistance } from '../services/location';
import { getDirections, formatDuration } from '../services/mapbox';
import { useNavigate } from 'react-router-dom';
import { useEffect, useState, useMemo, useCallback } from 'react';
import { 
  MapPin, 
  LogOut, 
  Users, 
  Navigation, 
  Clock,
  TrendingUp,
  Crosshair,
  AlertCircle,
  CheckCircle,
  Loader2,
  Zap,
  Target // Thêm icon này
} from 'lucide-react';
import Map from '../components/Map';
import UserSelector from '../components/UserSelector';
import FriendManager from '../components/FriendManager';
import FakeMovement from '../components/FakeMovement';

export default function Dashboard() {
  const { currentUser, userData } = useAuth();
  const navigate = useNavigate();
  
  // Lấy vị trí GPS của chính mình
  const { location, error: locationError, loading: locationLoading, permission } = useLocation({ 
    watch: true,
    enableHighAccuracy: true 
  });

  // Location sharing context
  const { trackedUserId, setTrackedUserId, trackedUserLocation, loading: trackingLoading } = useLocationSharing();

  const [updateStatus, setUpdateStatus] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [routeData, setRouteData] = useState(null);
  const [showFriendManager, setShowFriendManager] = useState(false);
  const [showFakeMovement, setShowFakeMovement] = useState(false);
  const [clickedLocation, setClickedLocation] = useState(null);
  const [friendRefresh, setFriendRefresh] = useState(0);
  const [manualLocation, setManualLocation] = useState(null); // VỊ TRÍ THỦ CÔNG
  const [clickMode, setClickMode] = useState('none'); // 'none', 'setLocation'
  const [demoDestination, setDemoDestination] = useState(null); // Điểm đến cho FakeMovement

  // Vị trí hiệu dụng = manual hoặc GPS
  const effectiveLocation = manualLocation || location;

  // Cập nhật vị trí của mình lên Firestore mỗi khi location thay đổi
  useEffect(() => {
    if (effectiveLocation && currentUser) {
      const updateLocation = async () => {
        const result = await updateUserLocation(currentUser.uid, effectiveLocation);
        if (result.success) {
          setUpdateStatus('✅ Vị trí đã cập nhật');
          setTimeout(() => setUpdateStatus(''), 2000);
        } else {
          setUpdateStatus('❌ Lỗi cập nhật vị trí');
        }
      };

      updateLocation();
    }
  }, [effectiveLocation, currentUser]);

  // Handle chọn user để theo dõi
  const handleSelectUser = (user) => {
    setSelectedUser(user);
    setTrackedUserId(user.id);
  };

  // Tính khoảng cách giữa 2 người
  const distance = useMemo(() => {
    if (effectiveLocation && trackedUserLocation) {
      return calculateDistance(
        effectiveLocation.latitude,
        effectiveLocation.longitude,
        trackedUserLocation.latitude,
        trackedUserLocation.longitude
      );
    }
    return null;
  }, [effectiveLocation, trackedUserLocation]);

  // Lấy route directions từ Mapbox khi có 2 vị trí
  useEffect(() => {
    if (effectiveLocation && trackedUserLocation) {
      const fetchRoute = async () => {
        const result = await getDirections(
          { longitude: effectiveLocation.longitude, latitude: effectiveLocation.latitude },
          { longitude: trackedUserLocation.longitude, latitude: trackedUserLocation.latitude },
          'driving' // hoặc 'walking', 'cycling'
        );
        
        if (result.success) {
          setRouteData(result);
        }
      };

      fetchRoute();
    } else {
      setRouteData(null);
    }
  }, [effectiveLocation, trackedUserLocation]);

  // Tạo markers cho cả 2 người (với Mapbox format)
  const markers = useMemo(() => {
    const markersList = [];
    
    // Marker của mình (màu xanh)
    if (effectiveLocation) {
      markersList.push({
        id: 'me',
        lat: effectiveLocation.latitude,
        lng: effectiveLocation.longitude,
        title: manualLocation ? 'Vị trí thủ công' : 'Vị trí của bạn',
        color: manualLocation ? '#10b981' : '#3b82f6', // Xanh lá nếu manual, xanh dương nếu GPS
        label: manualLocation ? 'Bạn (Thủ công)' : 'Bạn'
      });
    }

    // Marker của người được theo dõi (màu đỏ)
    if (trackedUserLocation) {
      markersList.push({
        id: 'tracked',
        lat: trackedUserLocation.latitude,
        lng: trackedUserLocation.longitude,
        title: selectedUser?.displayName || 'Người khác',
        color: '#ef4444', // Màu đỏ
        label: selectedUser?.displayName || 'Người khác'
      });
    }

    return markersList;
  }, [effectiveLocation, trackedUserLocation, selectedUser, manualLocation]);

  // Polyline path giữa 2 người (sử dụng route từ Mapbox Directions nếu có)
  const polylinePath = useMemo(() => {
    if (routeData?.geometry) {
      // Dùng route thực từ Mapbox Directions API
      return routeData.geometry.coordinates.map(coord => ({
        lng: coord[0],
        lat: coord[1]
      }));
    } else if (effectiveLocation && trackedUserLocation) {
      // Fallback: Đường thẳng nếu chưa có route
      return [
        { lat: effectiveLocation.latitude, lng: effectiveLocation.longitude },
        { lat: trackedUserLocation.latitude, lng: trackedUserLocation.longitude }
      ];
    }
    return [];
  }, [effectiveLocation, trackedUserLocation, routeData]);

  const handleLogout = async () => {
    const result = await logoutUser();
    if (result.success) {
      navigate('/login');
    }
  };

  // Center map: Nếu có 2 người, center giữa 2 điểm
  const mapCenter = useMemo(() => {
    if (effectiveLocation && trackedUserLocation) {
      return {
        lat: (effectiveLocation.latitude + trackedUserLocation.latitude) / 2,
        lng: (effectiveLocation.longitude + trackedUserLocation.longitude) / 2
      };
    }
    if (effectiveLocation) {
      return { lat: effectiveLocation.latitude, lng: effectiveLocation.longitude };
    }
    return null;
  }, [effectiveLocation, trackedUserLocation]);

  // Zoom level: Nếu có 2 người, zoom ra để thấy cả 2
  const zoomLevel = useMemo(() => {
    if (distance) {
      if (distance > 10) return 11;
      if (distance > 5) return 12;
      if (distance > 2) return 13;
      if (distance > 1) return 14;
      return 15;
    }
    return 16;
  }, [distance]);

  // Handler set vị trí thủ công
  const handleSetCurrentLocation = useCallback((newLocation) => {
    setManualLocation(newLocation);
    setClickMode('none');
    setUpdateStatus('📍 Đã đặt vị trí thủ công');
    setTimeout(() => setUpdateStatus(''), 3000);
  }, []);

  // Reset về GPS thật
  const handleResetToGPS = useCallback(() => {
    setManualLocation(null);
    setUpdateStatus('🛰️ Đã chuyển về vị trí GPS');
    setTimeout(() => setUpdateStatus(''), 3000);
  }, []);

  // Handler khi chọn điểm đến demo từ Map
  const handleSetDemoDestination = useCallback((location) => {
    setDemoDestination(location);
    setShowFakeMovement(true); // Tự động mở modal FakeMovement
  }, []);

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-lg border-b border-gray-200 z-10">
        <div className="px-4 py-3 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 bg-gray-900 rounded-lg flex items-center justify-center text-white font-bold shadow-md">
              {userData?.displayName?.charAt(0).toUpperCase() || 'U'}
            </div>
            <div>
              <h2 className="text-sm font-semibold text-gray-800 flex items-center gap-2">
                {userData?.displayName || 'User'}
                {effectiveLocation && <CheckCircle className="w-3.5 h-3.5 text-green-500" />}
                {manualLocation && (
                  <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
                    Thủ công
                  </span>
                )}
              </h2>
              <p className="text-xs text-gray-500 flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                {currentUser?.email}
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            {/* Nút đặt vị trí thủ công */}
            <button
              onClick={() => setClickMode(clickMode === 'setLocation' ? 'none' : 'setLocation')}
              className={`px-3 py-2 flex items-center gap-2 rounded-lg transition font-medium ${
                clickMode === 'setLocation' 
                  ? 'bg-green-600 text-white' 
                  : 'bg-green-100 text-green-700 hover:bg-green-200'
              }`}
              title="Chọn vị trí trên bản đồ"
            >
              <Target className="w-4 h-4" />
              <span className="text-sm hidden sm:inline">Đặt vị trí</span>
            </button>

            {/* Nút reset về GPS */}
            {manualLocation && (
              <button
                onClick={handleResetToGPS}
                className="px-3 py-2 flex items-center gap-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition font-medium"
                title="Quay về vị trí GPS thật"
              >
                <Crosshair className="w-4 h-4" />
                <span className="text-sm hidden sm:inline">GPS</span>
              </button>
            )}

            <button
              onClick={() => setShowFakeMovement(true)}
              className="px-3 py-2 flex items-center gap-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition font-medium"
              title="Fake Movement - Demo"
            >
              <Zap className="w-4 h-4" />
              <span className="text-sm">Demo</span>
            </button>
            
            <button
              onClick={() => setShowFriendManager(true)}
              className="px-3 py-2 flex items-center gap-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition shadow-md"
            >
              <Users className="w-4 h-4" />
              <span className="text-sm font-medium">Bạn bè</span>
            </button>
            
            <UserSelector 
              onSelectUser={handleSelectUser}
              selectedUserId={trackedUserId}
              refreshTrigger={friendRefresh}
            />
            
            <button
              onClick={handleLogout}
              className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
              title="Đăng xuất"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
        
        {/* Status bar */}
        {updateStatus && (
          <div className="px-4 py-2 bg-gray-100 text-center text-sm text-gray-600 border-t">
            {updateStatus}
          </div>
        )}
      </div>

      {/* Location Info Bar - Redesigned */}
      {location && (
        <div className="bg-gray-900 text-white px-4 py-2.5 shadow-lg">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Crosshair className="w-4 h-4" />
                <span className="font-medium">
                  {location.latitude.toFixed(5)}, {location.longitude.toFixed(5)}
                </span>
              </div>
              {trackedUserLocation && distance !== null && (
                <div className="flex items-center gap-2 px-3 py-1 bg-white/10 rounded-full backdrop-blur-sm">
                  <Navigation className="w-4 h-4" />
                  <span className="font-semibold">
                    {formatDistance(distance)}
                  </span>
                </div>
              )}
            </div>
            {updateStatus && (
              <div className="flex items-center gap-1.5 text-xs">
                {updateStatus.includes('✅') ? (
                  <CheckCircle className="w-3.5 h-3.5" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5" />
                )}
                <span>{updateStatus.replace(/[✅❌]/g, '')}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tracking Status - Redesigned */}
      {trackedUserId && (
        <div className="bg-gradient-to-r from-green-50 to-emerald-50 border-b border-green-200 px-4 py-2.5">
          <div className="flex items-center gap-2 text-sm text-green-800">
            <div className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
            </div>
            <TrendingUp className="w-4 h-4" />
            <span className="font-medium">
              Theo dõi: <strong>{selectedUser?.displayName}</strong>
            </span>
            {trackingLoading ? (
              <Loader2 className="w-4 h-4 animate-spin ml-1" />
            ) : trackedUserLocation ? (
              <CheckCircle className="w-4 h-4 ml-1" />
            ) : null}
          </div>
        </div>
      )}

      {/* Error/Loading State - Redesigned */}
      {(locationError || locationLoading || permission !== 'granted') && (
        <div className="bg-yellow-50 border-b border-yellow-200 px-4 py-3">
          <div className="flex items-center gap-2 text-sm">
            {locationLoading && (
              <>
                <Loader2 className="w-4 h-4 text-yellow-600 animate-spin" />
                <p className="text-yellow-800">Đang lấy vị trí GPS...</p>
              </>
            )}
            {locationError && (
              <>
                <AlertCircle className="w-4 h-4 text-red-600" />
                <p className="text-red-800">{locationError}</p>
              </>
            )}
            {permission === 'denied' && (
              <>
                <AlertCircle className="w-4 h-4 text-red-600" />
                <p className="text-red-800">
                  Quyền truy cập vị trí bị từ chối. Vui lòng bật Location trong Settings.
                </p>
              </>
            )}
          </div>
        </div>
      )}

      {/* Map Container */}
      <div className="flex-1 relative">
        {mapCenter ? (
          <Map
            center={mapCenter}
            zoom={zoomLevel}
            markers={markers}
            polyline={polylinePath}
            currentLocation={effectiveLocation}
            clickMode={clickMode}
            onSetCurrentLocation={handleSetCurrentLocation}
            onSetDemoDestination={handleSetDemoDestination}
            onMapClick={(e) => {
              // Send map click to FakeMovement component via message
              if (showFakeMovement) {
                window.postMessage({
                  type: 'MAP_CLICK',
                  lat: e.lngLat.lat,
                  lng: e.lngLat.lng
                }, '*');
              }
            }}
          />
        ) : (
          <div className="flex items-center justify-center h-full bg-gray-100">
            <div className="text-center p-6 max-w-md">
              <div className="text-6xl mb-4">📍</div>
              <h3 className="text-xl font-semibold text-gray-800 mb-2">
                Đang tải bản đồ...
              </h3>
              <p className="text-gray-600 text-sm mb-4">
                Cần quyền truy cập vị trí để hiển thị bản đồ
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Tracking info panel - sử dụng effectiveLocation */}
      {trackedUserId && trackedUserLocation && effectiveLocation && (
        <div className="absolute bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-96 bg-white rounded-xl shadow-2xl p-5 border border-gray-200">
          <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2 text-lg">
            <Navigation className="w-5 h-5 text-indigo-600" />
            Thông tin khoảng cách
          </h3>
          
          <div className="space-y-3">
            {/* User hiện tại */}
            <div className="flex items-center justify-between p-3 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-100">
              <div className="flex items-center gap-3">
                <div className={`w-2.5 h-2.5 rounded-full shadow-md ${manualLocation ? 'bg-green-500' : 'bg-blue-500'}`}></div>
                <div>
                  <p className="font-semibold text-gray-800 text-sm">
                    Bạn {manualLocation && <span className="text-xs text-green-600">(Thủ công)</span>}
                  </p>
                  <p className="text-xs text-gray-500 font-mono">
                    {effectiveLocation.latitude.toFixed(4)}, {effectiveLocation.longitude.toFixed(4)}
                  </p>
                </div>
              </div>
              <Crosshair className="w-4 h-4 text-blue-600" />
            </div>

            {/* User được theo dõi */}
            <div className="flex items-center justify-between p-3 bg-gradient-to-r from-red-50 to-pink-50 rounded-lg border border-red-100">
              <div className="flex items-center gap-3">
                <div className="w-2.5 h-2.5 bg-red-500 rounded-full shadow-md"></div>
                <div>
                  <p className="font-semibold text-gray-800 text-sm">{selectedUser?.displayName}</p>
                  <p className="text-xs text-gray-500 font-mono">
                    {trackedUserLocation.latitude.toFixed(4)}, {trackedUserLocation.longitude.toFixed(4)}
                  </p>
                </div>
              </div>
              <MapPin className="w-4 h-4 text-red-600" />
            </div>

            {/* Khoảng cách */}
            <div className="pt-3 border-t border-gray-200">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2 text-gray-600">
                  <Navigation className="w-4 h-4" />
                  <span className="text-sm font-medium">Khoảng cách:</span>
                </div>
                <span className="text-xl font-bold text-indigo-600">
                  {routeData ? formatDistance(routeData.distance) : formatDistance(distance)}
                </span>
              </div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2 text-gray-600">
                  <Clock className="w-4 h-4" />
                  <span className="text-sm font-medium">Thời gian đi xe:</span>
                </div>
                <span className="text-sm font-semibold text-gray-700">
                  {routeData ? formatDuration(routeData.duration) : `${Math.round((distance / 40) * 60)} phút`}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-gray-600">
                  <TrendingUp className="w-4 h-4" />
                  <span className="text-sm font-medium">Thời gian đi bộ:</span>
                </div>
                <span className="text-sm font-semibold text-gray-700">
                  {Math.round((distance / 5) * 60)} phút
                </span>
              </div>
              {routeData && (
                <div className="mt-3 p-2 bg-green-50 rounded-lg flex items-center gap-2 text-xs text-green-700">
                  <CheckCircle className="w-4 h-4" />
                  <span>Route thực từ Mapbox Directions</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Info Panel (chỉ hiện khi chưa track ai) - Redesigned */}
      {location && !trackedUserId && (
        <div className="absolute bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-96 bg-white rounded-xl shadow-2xl p-5 border border-gray-200">
          <h3 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
            <Crosshair className="w-5 h-5 text-indigo-600" />
            Vị trí của bạn
          </h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">Vĩ độ:</span>
              <span className="font-mono font-semibold">{location.latitude.toFixed(6)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Kinh độ:</span>
              <span className="font-mono font-semibold">{location.longitude.toFixed(6)}</span>
            </div>
            {location.accuracy && (
              <div className="flex justify-between">
                <span className="text-gray-600">Độ chính xác:</span>
                <span className="font-semibold">±{Math.round(location.accuracy)}m</span>
              </div>
            )}
            <p className="text-xs text-gray-400 mt-3 flex items-center gap-1.5">
              <Clock className="w-3 h-3" />
              {new Date(location.timestamp).toLocaleTimeString('vi-VN')}
            </p>
          </div>
          <div className="mt-4 p-3 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg flex items-start gap-2">
            <Users className="w-5 h-5 text-indigo-600 flex-shrink-0 mt-0.5" />
            <div className="text-xs text-indigo-800">
              <p className="font-semibold mb-1">Bắt đầu theo dõi bạn bè!</p>
              <p className="text-indigo-600">Thêm bạn bè và chọn trong dropdown để xem vị trí realtime</p>
            </div>
          </div>
        </div>
      )}

      {/* Friend Manager Modal */}
      {showFriendManager && (
        <FriendManager onClose={() => {
          setShowFriendManager(false);
          setFriendRefresh(prev => prev + 1); // Trigger friend list refresh
        }} />
      )}

      {/* Fake Movement Modal */}
      {showFakeMovement && (
        <FakeMovement 
          currentUser={currentUser}
          currentLocation={effectiveLocation}
          initialDestination={demoDestination}
          onClose={() => {
            setShowFakeMovement(false);
            setDemoDestination(null);
          }}
        />
      )}
    </div>
  );
}
