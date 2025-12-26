# Migration từ Google Maps sang Mapbox GL

## ✅ Hoàn thành

### 1. Package Updates
- ❌ Gỡ: `@react-google-maps/api`
- ✅ Cài: `mapbox-gl`, `react-map-gl`, `@mapbox/mapbox-gl-directions`

### 2. Environment Variables (.env)
```env
# Mapbox Access Token (thay thế Google Maps API Key)
VITE_MAPBOX_ACCESS_TOKEN=pk.eyJ1IjoibWFwYm94IiwiYSI6ImNpejY4NXVycTA2emYycXBndHRqcmZ3N3gifQ.rJcFIG214AriISLbB6B5aw
```

> **⚠️ QUAN TRỌNG:** Token mẫu phía trên chỉ để test. Cần đăng ký tài khoản tại https://mapbox.com và lấy token riêng!

### 3. Code Changes

#### Map.jsx Component
- **Trước:** `GoogleMap`, `useJsApiLoader`, `Marker` từ `@react-google-maps/api`
- **Sau:** `Map`, `Marker`, `Source`, `Layer` từ `react-map-gl`
- Thêm: NavigationControl (zoom buttons), GeolocateControl (nút về vị trí của tôi)
- Custom marker style với SVG pins (màu đỏ/xanh)
- Tự động fit bounds khi có nhiều markers

#### Dashboard.jsx
- Gỡ: `Polyline` từ Google Maps
- Thêm: `getDirections` từ `src/services/mapbox.js`
- Polyline giờ render qua `polyline` prop của Map component
- Sử dụng Mapbox Directions API cho route thực (không còn đường thẳng)

#### src/services/mapbox.js (MỚI)
Tạo file mới với các functions:
- `getDirections()` - Lấy route driving/walking/cycling giữa 2 điểm
- `getDistanceMatrix()` - Tính ma trận khoảng cách nhiều điểm
- `reverseGeocode()` - Tọa độ → địa chỉ
- `forwardGeocode()` - Địa chỉ → tọa độ
- `estimateTravelTime()` - Ước tính thời gian di chuyển
- `formatDuration()` - Format phút → text

## 🎨 Tính năng mới với Mapbox

### 1. Better Map Styles
```javascript
mapStyle="mapbox://styles/mapbox/streets-v12"
// Có thể thay bằng:
// - mapbox://styles/mapbox/satellite-v9 (vệ tinh)
// - mapbox://styles/mapbox/dark-v11 (tối)
// - mapbox://styles/mapbox/light-v11 (sáng)
```

### 2. Real Routing với Directions API
```javascript
const result = await getDirections(
  { longitude: lng1, latitude: lat1 },
  { longitude: lng2, latitude: lat2 },
  'driving' // hoặc 'walking', 'cycling'
);

// Trả về:
// - route.distance (km)
// - route.duration (phút)
// - route.geometry (GeoJSON LineString)
// - route.steps (turn-by-turn directions)
```

### 3. Built-in Controls
- **NavigationControl:** Zoom +/- buttons
- **GeolocateControl:** Nút "Về vị trí của tôi", tracking mode
- **Auto-fit bounds:** Map tự zoom để thấy tất cả markers

### 4. Custom Markers
Markers giờ là SVG pins với:
- Màu tùy chỉnh: `marker.color`
- Label hiện khi hover: `marker.label`
- Custom icons qua `marker.icon`

## 📊 So sánh hiệu năng

| Feature | Google Maps | Mapbox GL |
|---------|-------------|-----------|
| **Rendering** | Canvas/DOM | WebGL (GPU) |
| **Offline** | ❌ | ✅ (với vector tiles) |
| **Custom styles** | Hạn chế | Hoàn toàn tùy chỉnh |
| **Free tier** | $200/tháng | 50k loads/tháng |
| **3D buildings** | Có | ✅ Mạnh hơn |
| **Real routing** | ✅ Directions API | ✅ Directions API |

## 🔄 Cách test

### 1. Khởi động dev server
```bash
npm run dev
```

### 2. Mở trình duyệt
```
http://localhost:3000
```

### 3. Test các tính năng
- ✅ Map hiển thị với Mapbox style
- ✅ Marker hiện vị trí của bạn (màu xanh)
- ✅ Chọn user khác trong dropdown
- ✅ Marker người khác hiện (màu đỏ)
- ✅ Đường nối giữa 2 người (route thực từ Directions API)
- ✅ Panel hiện khoảng cách + thời gian đi xe/đi bộ
- ✅ Zoom controls hoạt động
- ✅ Geolocate button hoạt động

## ⚠️ Lưu ý quan trọng

### 1. Lấy Mapbox Access Token riêng
1. Truy cập: https://account.mapbox.com/auth/signup/
2. Đăng ký tài khoản miễn phí
3. Vào Account → Access tokens
4. Copy token và thay trong `.env`:
```env
VITE_MAPBOX_ACCESS_TOKEN=pk.eyJ1Ijoie...your_token_here...}
```

### 2. Quota giới hạn
- **Free tier:** 50,000 map loads/tháng
- Directions API: 100,000 requests/tháng
- Nếu vượt quá → cần nâng cấp plan

### 3. API format khác Google Maps
- Google: `{lat, lng}`
- Mapbox: `[longitude, latitude]` hoặc `{longitude, latitude}`
- **Chú ý thứ tự: longitude trước, latitude sau!**

## 🚀 Tính năng có thể mở rộng

### 1. Geocoding Search Box
```javascript
import { forwardGeocode } from '../services/mapbox';

const handleSearch = async (query) => {
  const result = await forwardGeocode(query);
  if (result.success) {
    // Zoom đến vị trí tìm được
    map.flyTo({
      center: [result.coordinates.longitude, result.coordinates.latitude],
      zoom: 14
    });
  }
};
```

### 2. Turn-by-Turn Navigation
```javascript
const route = await getDirections(origin, destination, 'driving');
route.steps.forEach(step => {
  console.log(step.maneuver.instruction); // "Turn left onto Main St"
});
```

### 3. Offline Maps
```javascript
// Download tiles trước, dùng offline
import mapboxgl from 'mapbox-gl';
// Configure offline tile storage
```

### 4. Heatmap cho nhiều users
```javascript
<Source type="geojson" data={usersGeoJSON}>
  <Layer 
    type="heatmap" 
    paint={{
      'heatmap-weight': 1,
      'heatmap-intensity': 1,
      'heatmap-radius': 20
    }}
  />
</Source>
```

## 🐛 Troubleshooting

### Lỗi: "Missing . specifier in react-map-gl"
```bash
npm install react-map-gl@7.1.7 --legacy-peer-deps
rm -rf node_modules package-lock.json
npm install
```

### Map không hiển thị
- Kiểm tra `VITE_MAPBOX_ACCESS_TOKEN` trong `.env`
- Restart dev server: `npm run dev`
- Check console for errors

### Polyline không hiện
- Đảm bảo có ít nhất 2 markers
- Check `polylinePath` array có data
- Verify `routeData` từ Directions API

### Markers không hiển thị
- Format đúng: `{lat, lng}` hoặc `{latitude, longitude}`
- Kiểm tra `markers` array trong Dashboard
- Check `location` state có giá trị

## 📚 Tài liệu tham khảo

- Mapbox GL JS Docs: https://docs.mapbox.com/mapbox-gl-js/
- React Map GL: https://visgl.github.io/react-map-gl/
- Directions API: https://docs.mapbox.com/api/navigation/directions/
- Geocoding API: https://docs.mapbox.com/api/search/geocoding/
