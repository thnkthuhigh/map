// Map Component - Hiển thị bản đồ Mapbox với markers và interactive features (OPTIMIZED)
import { useRef, useEffect, useMemo, useState, useCallback, memo } from 'react';
import Map, { Marker, Source, Layer, NavigationControl } from 'react-map-gl';
import 'mapbox-gl/dist/mapbox-gl.css';

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN || '';

// Map styles có sẵn
const MAP_STYLES = {
  custom3d: {
    name: '3D Custom',
    icon: '🏙️',
    url: 'mapbox://styles/danielevans23/cmjmkzcb7004601s6h2tedp2a'
  },
  streets: {
    name: 'Đường phố',
    icon: '🗺️',
    url: 'mapbox://styles/mapbox/streets-v12'
  },
  satellite: {
    name: 'Vệ tinh',
    icon: '🛰️',
    url: 'mapbox://styles/mapbox/satellite-streets-v12'
  },
  satellitePure: {
    name: 'Vệ tinh thuần',
    icon: '🌍',
    url: 'mapbox://styles/mapbox/satellite-v9'
  },
  dark: {
    name: 'Tối',
    icon: '🌙',
    url: 'mapbox://styles/mapbox/dark-v11'
  },
  light: {
    name: 'Sáng',
    icon: '☀️',
    url: 'mapbox://styles/mapbox/light-v11'
  },
  outdoors: {
    name: 'Ngoài trời',
    icon: '⛰️',
    url: 'mapbox://styles/mapbox/outdoors-v12'
  }
};

export default function MapComponent({ 
  center, 
  zoom = 15, 
  markers = [], 
  polyline = null, 
  onMapClick, 
  currentLocation,
  clickMode = 'none', // 'none', 'destination', 'setLocation'
  onSetCurrentLocation, // callback khi chọn vị trí hiện tại
  onSetDemoDestination // callback khi chọn điểm đến demo
}) {
  const mapRef = useRef(null);
  const [currentStyle, setCurrentStyle] = useState('custom3d');
  const [showStylePicker, setShowStylePicker] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [clickMarker, setClickMarker] = useState(null); // Marker tạm khi click

  // Default center nếu không có vị trí (Hà Nội)
  const defaultCenter = useMemo(() => ({
    longitude: 105.8542,
    latitude: 21.0285
  }), []);

  // State quản lý viewState cho map
  const [viewState, setViewState] = useState({
    longitude: center?.lng || center?.longitude || defaultCenter.longitude,
    latitude: center?.lat || center?.latitude || defaultCenter.latitude,
    zoom: zoom
  });

  // Cập nhật viewState khi center/zoom thay đổi từ props
  useEffect(() => {
    setViewState(prev => ({
      ...prev,
      longitude: center?.lng || center?.longitude || defaultCenter.longitude,
      latitude: center?.lat || center?.latitude || defaultCenter.latitude,
      zoom: zoom
    }));
  }, [center, zoom, defaultCenter]);

  // GeoJSON cho polyline
  const polylineGeoJSON = useMemo(() => {
    if (!polyline || polyline.length < 2) return null;
    
    return {
      type: 'Feature',
      geometry: {
        type: 'LineString',
        coordinates: polyline.map(point => [point.lng || point.longitude, point.lat || point.latitude])
      }
    };
  }, [polyline?.length, polyline?.[0]?.lng, polyline?.[polyline.length - 1]?.lng]);

  // Layer style cho polyline
  const lineStyle = {
    id: 'route',
    type: 'line',
    paint: {
      'line-color': '#3b82f6',
      'line-width': 4,
      'line-opacity': 0.8
    }
  };

  // Handlers
  const handleMove = useCallback((evt) => {
    setViewState(evt.viewState);
  }, []);

  const handleStyleChange = useCallback((key) => {
    setCurrentStyle(key);
    setShowStylePicker(false);
  }, []);

  const handleMyLocation = useCallback(() => {
    if (!currentLocation) return;
    
    setIsLocating(true);
    setViewState({
      longitude: currentLocation.longitude,
      latitude: currentLocation.latitude,
      zoom: 16
    });
    
    setTimeout(() => setIsLocating(false), 1000);
  }, [currentLocation]);

  // XỬ LÝ CLICK TRÊN MAP - Phân biệt click vs drag
  const handleMapClick = useCallback((e) => {
    const { lngLat } = e;
    
    // Nếu có onMapClick callback (cho FakeMovement)
    if (onMapClick) {
      onMapClick(e);
    }

    // Hiển thị click marker tạm thời
    setClickMarker({
      lng: lngLat.lng,
      lat: lngLat.lat
    });

    // Tự động ẩn sau 3 giây nếu không có action
    setTimeout(() => {
      setClickMarker(null);
    }, 5000);
  }, [onMapClick]);

  // Xác nhận set vị trí hiện tại
  const handleConfirmLocation = useCallback(() => {
    if (clickMarker && onSetCurrentLocation) {
      onSetCurrentLocation({
        latitude: clickMarker.lat,
        longitude: clickMarker.lng
      });
      setClickMarker(null);
    }
  }, [clickMarker, onSetCurrentLocation]);

  // Auto-fit bounds khi có nhiều markers
  useEffect(() => {
    if (!mapRef.current || markers.length === 0) return;

    const bounds = markers.reduce((acc, marker) => {
      const lng = marker.lng || marker.longitude;
      const lat = marker.lat || marker.latitude;
      
      if (!acc) {
        return { minLng: lng, maxLng: lng, minLat: lat, maxLat: lat };
      }
      
      return {
        minLng: Math.min(acc.minLng, lng),
        maxLng: Math.max(acc.maxLng, lng),
        minLat: Math.min(acc.minLat, lat),
        maxLat: Math.max(acc.maxLat, lat)
      };
    }, null);

    if (bounds && markers.length > 1) {
      try {
        mapRef.current?.fitBounds(
          [[bounds.minLng, bounds.minLat], [bounds.maxLng, bounds.maxLat]],
          { padding: 80, duration: 1000 }
        );
      } catch (error) {
        console.log('Error fitting bounds:', error);
      }
    }
  }, [markers]);

  if (!MAPBOX_TOKEN) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-100">
        <div className="text-center p-6">
          <p className="text-red-600 font-semibold mb-2">❌ Thiếu Mapbox Access Token</p>
          <p className="text-sm text-gray-600">Đăng ký miễn phí tại mapbox.com và thêm VITE_MAPBOX_ACCESS_TOKEN vào .env</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full relative">
      <Map
        ref={mapRef}
        {...viewState}
        onMove={handleMove}
        onClick={handleMapClick}
        mapboxAccessToken={MAPBOX_TOKEN}
        style={{ width: '100%', height: '100%' }}
        mapStyle={MAP_STYLES[currentStyle].url}
        attributionControl={false}
        dragPan={true}
        dragRotate={false}
        scrollZoom={true}
        doubleClickZoom={true}
        touchZoomRotate={true}
        touchPitch={false}
        keyboard={true}
        reuseMaps={true}
        maxZoom={20}
        minZoom={5}
        cursor={clickMode !== 'none' ? 'crosshair' : 'grab'}
      >
        {/* Style Picker Button */}
        <div className="absolute top-4 left-4 z-10">
          <div className="relative">
            <button
              onClick={() => setShowStylePicker(!showStylePicker)}
              className="bg-white rounded-lg shadow-lg px-3 py-2 flex items-center gap-2 hover:bg-gray-50 transition"
              title="Thay đổi kiểu bản đồ"
            >
              <span className="text-xl">{MAP_STYLES[currentStyle].icon}</span>
              <span className="text-sm font-medium hidden sm:inline">{MAP_STYLES[currentStyle].name}</span>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {/* Dropdown menu */}
            {showStylePicker && (
              <div className="absolute top-full left-0 mt-2 bg-white rounded-lg shadow-xl py-2 min-w-[200px]">
                {Object.entries(MAP_STYLES).map(([key, style]) => (
                  <button
                    key={key}
                    onClick={() => handleStyleChange(key)}
                    className={`w-full px-4 py-2 flex items-center gap-3 hover:bg-gray-100 transition ${
                      currentStyle === key ? 'bg-indigo-50 text-indigo-600' : ''
                    }`}
                  >
                    <span className="text-xl">{style.icon}</span>
                    <span className="text-sm font-medium">{style.name}</span>
                    {currentStyle === key && (
                      <svg className="w-4 h-4 ml-auto text-indigo-600" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Navigation Controls */}
        <NavigationControl position="top-right" showCompass={true} />
        
        {/* My Location Button */}
        <div className="absolute top-[120px] right-4 z-10">
          <button
            onClick={handleMyLocation}
            disabled={!currentLocation || isLocating}
            className={`bg-white rounded-md shadow-lg p-2.5 hover:bg-gray-50 transition ${
              !currentLocation ? 'opacity-50 cursor-not-allowed' : ''
            }`}
            title="Về vị trí của tôi"
          >
            {isLocating ? (
              <svg className="w-5 h-5 text-indigo-600 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
            ) : (
              <svg className="w-5 h-5 text-gray-700" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
              </svg>
            )}
          </button>
        </div>

        {/* Polyline */}
        {polylineGeoJSON && (
          <Source id="route" type="geojson" data={polylineGeoJSON}>
            <Layer {...lineStyle} />
          </Source>
        )}

        {/* Click Marker - Hiển thị khi user click trên map */}
        {clickMarker && (
          <Marker
            longitude={clickMarker.lng}
            latitude={clickMarker.lat}
            anchor="bottom"
          >
            <div className="relative animate-bounce">
              <svg
                width="40"
                height="40"
                viewBox="0 0 40 40"
                xmlns="http://www.w3.org/2000/svg"
                className="drop-shadow-lg"
              >
                <path
                  d="M20 0C11.716 0 5 6.716 5 15c0 8.284 15 25 15 25s15-16.716 15-25c0-8.284-6.716-15-15-15z"
                  fill="#10b981"
                  stroke="#fff"
                  strokeWidth="2"
                />
                <circle cx="20" cy="15" r="6" fill="#fff" />
              </svg>
              
              {/* Popup với options */}
              <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 bg-white rounded-lg shadow-xl p-3 min-w-[200px] z-50">
                <p className="text-xs text-gray-500 mb-2">
                  {clickMarker.lat.toFixed(6)}, {clickMarker.lng.toFixed(6)}
                </p>
                <div className="flex gap-2">
                  {onSetCurrentLocation && (
                    <button
                      onClick={handleConfirmLocation}
                      className="flex-1 px-3 py-2 bg-blue-600 text-white text-xs rounded-lg hover:bg-blue-700 transition font-medium"
                    >
                      📍 Đặt vị trí của tôi
                    </button>
                  )}
                  {onSetDemoDestination && (
                    <button
                      onClick={() => {
                        // Gọi callback để set destination và mở FakeMovement
                        onSetDemoDestination({
                          lat: clickMarker.lat,
                          lng: clickMarker.lng
                        });
                        setClickMarker(null);
                      }}
                      className="flex-1 px-3 py-2 bg-purple-600 text-white text-xs rounded-lg hover:bg-purple-700 transition font-medium"
                    >
                      🎯 Điểm đến Demo
                    </button>
                  )}
                </div>
                <button
                  onClick={() => setClickMarker(null)}
                  className="absolute -top-2 -right-2 w-6 h-6 bg-gray-200 rounded-full text-gray-600 hover:bg-gray-300 text-xs"
                >
                  ✕
                </button>
              </div>
            </div>
          </Marker>
        )}

        {/* Markers cho từng user */}
        {markers.map((marker, index) => {
          const lng = marker.lng || marker.longitude;
          const lat = marker.lat || marker.latitude;
          
          if (!lng || !lat) return null;

          return (
            <Marker
              key={marker.id || index}
              longitude={lng}
              latitude={lat}
              anchor="bottom"
              onClick={(e) => {
                e.originalEvent.stopPropagation();
                marker.onClick && marker.onClick(marker);
              }}
            >
              <div 
                className="cursor-pointer transform hover:scale-110 transition-transform"
                title={marker.title}
              >
                {marker.icon ? (
                  <div className="w-10 h-10 flex items-center justify-center">
                    {marker.icon}
                  </div>
                ) : (
                  <div className="relative">
                    <svg
                      width="40"
                      height="40"
                      viewBox="0 0 40 40"
                      xmlns="http://www.w3.org/2000/svg"
                      className="drop-shadow-lg"
                    >
                      <path
                        d="M20 0C11.716 0 5 6.716 5 15c0 8.284 15 25 15 25s15-16.716 15-25c0-8.284-6.716-15-15-15z"
                        fill={marker.color || '#ef4444'}
                        stroke="#fff"
                        strokeWidth="2"
                      />
                      <circle cx="20" cy="15" r="6" fill="#fff" />
                    </svg>
                    {marker.label && (
                      <div className="absolute top-full left-1/2 transform -translate-x-1/2 mt-1 bg-black text-white text-xs px-2 py-1 rounded whitespace-nowrap">
                        {marker.label}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </Marker>
          );
        })}
      </Map>

      {/* Hướng dẫn khi click mode active */}
      {clickMode !== 'none' && (
        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-black bg-opacity-75 text-white px-4 py-2 rounded-full text-sm">
          👆 Click trên bản đồ để chọn điểm
        </div>
      )}
    </div>
  );
}
