// FakeMovement Component - Giả lập di chuyển để demo
import { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Target, Zap, Info, Route } from 'lucide-react';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../services/firebase';
import { getDirections } from '../services/mapbox';

export default function FakeMovement({ currentUser, currentLocation, initialDestination, onClose }) {
  const [destination, setDestination] = useState(initialDestination || null);
  const [isMoving, setIsMoving] = useState(false);
  const [speed, setSpeed] = useState(50); // km/h
  const [progress, setProgress] = useState(0);
  const [mode, setMode] = useState(initialDestination ? 'select' : 'select'); // 'select', 'moving', 'completed'
  const [routePath, setRoutePath] = useState(null); // Route từ Mapbox Directions
  const [loadingRoute, setLoadingRoute] = useState(false);
  
  const intervalRef = useRef(null);
  const startLocationRef = useRef(null);

  // Cập nhật destination khi initialDestination thay đổi
  useEffect(() => {
    if (initialDestination) {
      setDestination(initialDestination);
    }
  }, [initialDestination]);

  // Lấy route từ Mapbox khi có destination
  useEffect(() => {
    if (!destination || !currentLocation) {
      setRoutePath(null);
      return;
    }

    const fetchRoute = async () => {
      setLoadingRoute(true);
      const result = await getDirections(
        { longitude: currentLocation.longitude, latitude: currentLocation.latitude },
        { longitude: destination.lng, latitude: destination.lat },
        'driving'
      );
      
      if (result.success && result.geometry) {
        // Convert geometry coordinates to path
        const path = result.geometry.coordinates.map(coord => ({
          lng: coord[0],
          lat: coord[1]
        }));
        setRoutePath(path);
      } else {
        // Fallback: đường thẳng nếu không lấy được route
        setRoutePath([
          { lng: currentLocation.longitude, lat: currentLocation.latitude },
          { lng: destination.lng, lat: destination.lat }
        ]);
      }
      setLoadingRoute(false);
    };

    fetchRoute();
  }, [destination, currentLocation]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  // Linear interpolation between two points
  const interpolate = (start, end, progress) => {
    return {
      lat: start.lat + (end.lat - start.lat) * progress,
      lng: start.lng + (end.lng - start.lng) * progress
    };
  };

  // Calculate distance in meters (Haversine formula)
  const calculateDistance = (point1, point2) => {
    const R = 6371e3; // Earth radius in meters
    const φ1 = (point1.lat * Math.PI) / 180;
    const φ2 = (point2.lat * Math.PI) / 180;
    const Δφ = ((point2.lat - point1.lat) * Math.PI) / 180;
    const Δλ = ((point2.lng - point1.lng) * Math.PI) / 180;

    const a =
      Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
      Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c; // Distance in meters
  };

  // Start fake movement
  const startMovement = () => {
    if (!currentLocation || !destination || !routePath || routePath.length < 2) return;

    startLocationRef.current = {
      lat: currentLocation.latitude,
      lng: currentLocation.longitude
    };

    setIsMoving(true);
    setMode('moving');
    setProgress(0);

    // Tính tổng khoảng cách theo route
    let totalDistance = 0;
    for (let i = 0; i < routePath.length - 1; i++) {
      totalDistance += calculateDistance(routePath[i], routePath[i + 1]);
    }

    const speedMps = (speed * 1000) / 3600; // Convert km/h to m/s
    const totalTime = totalDistance / speedMps; // seconds
    const updateInterval = 1000; // Update every 1 second
    const totalSteps = Math.ceil(totalTime / (updateInterval / 1000));
    
    let step = 0;

    intervalRef.current = setInterval(async () => {
      step++;
      const currentProgress = Math.min(step / totalSteps, 1);
      setProgress(currentProgress);

      // Tính vị trí hiện tại dựa trên progress và routePath
      const targetDistance = totalDistance * currentProgress;
      let accumulatedDistance = 0;
      let newPosition = routePath[0];

      // Tìm segment hiện tại trên route
      for (let i = 0; i < routePath.length - 1; i++) {
        const segmentDistance = calculateDistance(routePath[i], routePath[i + 1]);
        
        if (accumulatedDistance + segmentDistance >= targetDistance) {
          // Vị trí nằm trong segment này
          const segmentProgress = (targetDistance - accumulatedDistance) / segmentDistance;
          newPosition = interpolate(routePath[i], routePath[i + 1], segmentProgress);
          break;
        }
        
        accumulatedDistance += segmentDistance;
      }

      // Update Firestore with new position
      try {
        await updateDoc(doc(db, 'locations', currentUser.uid), {
          latitude: newPosition.lat,
          longitude: newPosition.lng,
          lat: newPosition.lat,
          lng: newPosition.lng,
          accuracy: 10,
          timestamp: serverTimestamp()
        });
      } catch (error) {
        console.error('Error updating fake location:', error);
      }

      // Check if completed
      if (currentProgress >= 1) {
        clearInterval(intervalRef.current);
        setIsMoving(false);
        setMode('completed');
      }
    }, updateInterval);
  };

  // Stop movement
  const stopMovement = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setIsMoving(false);
  };

  // Reset
  const reset = () => {
    stopMovement();
    setDestination(null);
    setRoutePath(null);
    setProgress(0);
    setMode('select');
  };

  // Handle map click (from parent via message)
  useEffect(() => {
    const handleMessage = (event) => {
      if (event.data.type === 'MAP_CLICK' && mode === 'select') {
        setDestination({
          lat: event.data.lat,
          lng: event.data.lng
        });
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [mode]);

  const distance = destination && currentLocation 
    ? calculateDistance(
        { lat: currentLocation.latitude, lng: currentLocation.longitude },
        destination
      )
    : 0;

  const estimatedTime = distance > 0 ? (distance / ((speed * 1000) / 3600)) : 0;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-fadeIn">
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-600 to-pink-600 p-6">
          <div className="flex items-center justify-between text-white">
            <div className="flex items-center gap-3">
              <Zap className="w-7 h-7" />
              <div>
                <h2 className="text-2xl font-bold">Fake Movement</h2>
                <p className="text-sm text-purple-100">Giả lập di chuyển để demo</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/20 rounded-lg transition"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Info Banner */}
        <div className="bg-blue-50 border-l-4 border-blue-500 p-4 m-6 rounded-lg">
          <div className="flex items-start gap-3">
            <Info className="w-5 h-5 text-blue-600 mt-0.5" />
            <div className="text-sm text-blue-800">
              <p className="font-semibold mb-1">Cách sử dụng:</p>
              <ol className="list-decimal ml-4 space-y-1">
                <li>Đóng cửa sổ này và click trên bản đồ để chọn điểm đến</li>
                <li>Mở lại và nhấn "Bắt đầu" để giả lập di chuyển</li>
                <li>Bạn bè sẽ thấy bạn di chuyển realtime!</li>
              </ol>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Destination */}
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-sm font-semibold text-gray-700">
              <Target className="w-4 h-4" />
              Điểm đến
            </label>
            {destination ? (
              <div className="bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-200 rounded-xl p-4">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <p className="text-sm text-gray-600">Tọa độ</p>
                    <p className="font-mono text-sm font-bold text-green-700">
                      {destination.lat.toFixed(6)}, {destination.lng.toFixed(6)}
                    </p>
                    {loadingRoute && (
                      <p className="text-xs text-blue-600 mt-2 flex items-center gap-1">
                        <Route className="w-3 h-3 animate-pulse" />
                        Đang tính đường đi...
                      </p>
                    )}
                    {routePath && !loadingRoute && (
                      <p className="text-xs text-green-600 mt-2 flex items-center gap-1">
                        <Route className="w-3 h-3" />
                        Đã tính route theo đường ({routePath.length} điểm)
                      </p>
                    )}
                    {distance > 0 && (
                      <p className="text-xs text-gray-600 mt-1">
                        📏 Khoảng cách: <span className="font-semibold">{(distance / 1000).toFixed(2)} km</span>
                      </p>
                    )}
                  </div>
                  <button
                    onClick={() => {
                      setDestination(null);
                      setRoutePath(null);
                    }}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                    title="Xóa"
                  >
                    ✕
                  </button>
                </div>
              </div>
            ) : (
              <div className="border-2 border-dashed border-gray-300 rounded-xl p-6 text-center">
                <Target className="w-12 h-12 text-gray-300 mx-auto mb-2" />
                <p className="text-sm text-gray-500">Chưa chọn điểm đến</p>
                <p className="text-xs text-gray-400 mt-1">Click trên bản đồ để chọn</p>
              </div>
            )}
          </div>

          {/* Speed Control */}
          <div className="space-y-3">
            <label className="flex items-center justify-between text-sm font-semibold text-gray-700">
              <span className="flex items-center gap-2">
                <Zap className="w-4 h-4" />
                Tốc độ
              </span>
              <span className="text-purple-600 font-bold text-lg">{speed} km/h</span>
            </label>
            <input
              type="range"
              min="5"
              max="120"
              step="5"
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              disabled={isMoving}
              className="w-full h-3 bg-gradient-to-r from-purple-200 to-pink-200 rounded-lg appearance-none cursor-pointer disabled:opacity-50"
              style={{
                background: `linear-gradient(to right, #9333EA 0%, #EC4899 ${(speed / 120) * 100}%, #E5E7EB ${(speed / 120) * 100}%, #E5E7EB 100%)`
              }}
            />
            <div className="flex justify-between text-xs text-gray-500">
              <span>Chậm (5)</span>
              <span>Vừa (60)</span>
              <span>Nhanh (120)</span>
            </div>
            {estimatedTime > 0 && (
              <p className="text-sm text-gray-600 text-center bg-gray-50 rounded-lg py-2">
                ⏱️ Thời gian ước tính: <span className="font-bold text-purple-600">
                  {estimatedTime < 60 ? `${Math.ceil(estimatedTime)} giây` : `${Math.ceil(estimatedTime / 60)} phút`}
                </span>
              </p>
            )}
          </div>

          {/* Progress */}
          {mode === 'moving' && (
            <div className="space-y-3 animate-slideDown">
              <label className="text-sm font-semibold text-gray-700">Tiến độ</label>
              <div className="relative">
                <div className="h-4 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-purple-600 to-pink-600 transition-all duration-1000 flex items-center justify-end pr-2"
                    style={{ width: `${progress * 100}%` }}
                  >
                    {progress > 0.1 && (
                      <span className="text-xs font-bold text-white">
                        {Math.round(progress * 100)}%
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <p className="text-xs text-center text-gray-600">
                Đang di chuyển... Bạn bè có thể thấy bạn di chuyển realtime!
              </p>
            </div>
          )}

          {/* Completed */}
          {mode === 'completed' && (
            <div className="bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-300 rounded-xl p-4 text-center animate-slideDown">
              <div className="text-4xl mb-2">🎉</div>
              <p className="font-bold text-green-700">Hoàn thành!</p>
              <p className="text-sm text-gray-600 mt-1">Đã đến điểm đến</p>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="p-6 pt-0 flex gap-3">
          {mode === 'select' && (
            <button
              onClick={startMovement}
              disabled={!destination || !currentLocation || loadingRoute || !routePath}
              className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 text-white py-4 rounded-xl font-semibold hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 group"
            >
              {loadingRoute ? (
                <>
                  <Route className="w-5 h-5 animate-pulse" />
                  Đang tính đường...
                </>
              ) : (
                <>
                  <Play className="w-5 h-5 group-hover:scale-110 transition-transform" />
                  Bắt đầu di chuyển
                </>
              )}
            </button>
          )}

          {mode === 'moving' && (
            <>
              <button
                onClick={stopMovement}
                className="flex-1 bg-gradient-to-r from-red-600 to-rose-600 text-white py-4 rounded-xl font-semibold hover:shadow-xl transition-all flex items-center justify-center gap-2"
              >
                <Pause className="w-5 h-5" />
                Dừng lại
              </button>
              <button
                onClick={reset}
                className="px-6 bg-gray-200 hover:bg-gray-300 text-gray-700 py-4 rounded-xl font-semibold transition-all flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-5 h-5" />
              </button>
            </>
          )}

          {mode === 'completed' && (
            <button
              onClick={reset}
              className="flex-1 bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-4 rounded-xl font-semibold hover:shadow-xl transition-all flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-5 h-5" />
              Thử lại
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
