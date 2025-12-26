# 🗺️ HƯỚNG DẪN LẤY GOOGLE MAPS API KEY

## Bước 1: Tạo Google Cloud Project

1. Truy cập [Google Cloud Console](https://console.cloud.google.com/)
2. Đăng nhập bằng tài khoản Google
3. Click "Select a project" ở góc trên
4. Click "NEW PROJECT"
5. Đặt tên: `Location Tracker` (hoặc tên bạn thích)
6. Click "CREATE"

## Bước 2: Enable Billing (Bắt buộc nhưng FREE)

⚠️ **Quan trọng:** Bạn cần enable billing nhưng Google cho FREE $200/tháng, đủ dùng cho đồ án!

1. Vào **Billing** từ menu bên trái
2. Click "Link a billing account"
3. Nếu chưa có: Click "Create billing account"
4. Nhập thông tin thẻ (thẻ Visa/Mastercard)
   - Google sẽ KHÔNG TRỪ TIỀN nếu bạn không vượt quá $200/tháng
   - App nhỏ như này chỉ tốn vài đô/tháng thôi

## Bước 3: Enable APIs cần thiết

1. Vào **APIs & Services > Library**
2. Tìm và enable các APIs sau:

### a) Maps JavaScript API
- Search: "Maps JavaScript API"
- Click vào
- Click "ENABLE"

### b) Geocoding API (Optional nhưng nên có)
- Search: "Geocoding API"
- Click "ENABLE"

### c) Distance Matrix API (Dùng cho Bước 5)
- Search: "Distance Matrix API"
- Click "ENABLE"

## Bước 4: Tạo API Key

1. Vào **APIs & Services > Credentials**
2. Click "CREATE CREDENTIALS"
3. Chọn "API key"
4. Copy API key (dạng: `AIzaSyXXXXXXXXXXXXX`)

## Bước 5: Restrict API Key (BẢO MẬT!)

⚠️ **Quan trọng:** Không restrict = Ai cũng có thể dùng key của bạn!

### Cho Web Development (Test trên localhost):
1. Click vào API key vừa tạo
2. Chọn tab "Application restrictions"
3. Chọn "HTTP referrers (web sites)"
4. Add referrers:
   ```
   http://localhost:3000/*
   http://localhost:*
   ```

### Cho Android App:
1. Chọn "Android apps"
2. Thêm package name: `com.project.app` (giống trong capacitor.config.json)
3. Thêm SHA-1 fingerprint:
   
   **Lấy SHA-1:**
   ```bash
   # Windows
   cd android
   ./gradlew signingReport
   
   # Tìm dòng SHA1: XX:XX:XX:...
   # Copy và paste vào Google Cloud Console
   ```

### API Restrictions:
Scroll xuống "API restrictions" > Chọn "Restrict key"
- Chọn: Maps JavaScript API
- Chọn: Geocoding API
- Chọn: Distance Matrix API

Click "SAVE"

## Bước 6: Cập nhật file .env

Mở file `.env` trong project và thêm:

```env
VITE_GOOGLE_MAPS_API_KEY=AIzaSyXXXXXXXXXXXXXXX
```

(Thay `AIzaSyXXX` bằng API key của bạn)

## Bước 7: Test Google Maps

1. Restart dev server:
```bash
# Stop server cũ (Ctrl+C)
npm run dev
```

2. Mở browser: `http://localhost:3000`
3. Đăng nhập
4. Bạn sẽ thấy:
   - Bản đồ Google Maps
   - Marker xanh tại vị trí bạn
   - Panel thông tin vị trí (lat/lng/accuracy)

## ✅ Checklist

- [ ] Google Cloud Project đã tạo
- [ ] Billing account đã enable
- [ ] Maps JavaScript API đã enable
- [ ] API key đã tạo
- [ ] API key đã restrict (HTTP referrers cho localhost)
- [ ] API key đã thêm vào file `.env`
- [ ] Đã restart dev server
- [ ] Bản đồ hiển thị thành công

## 🚨 Lỗi thường gặp

### Lỗi: "This page can't load Google Maps correctly"
**Nguyên nhân:** 
- API key sai
- Chưa enable Maps JavaScript API
- Chưa enable Billing

**Giải pháp:**
1. Kiểm tra API key trong `.env` có đúng không
2. Vào Google Cloud Console > APIs & Services > Enabled APIs
3. Đảm bảo "Maps JavaScript API" có trong list
4. Check Billing có active không

### Lỗi: "RefererNotAllowedMapError"
**Nguyên nhân:** API key bị restrict không đúng

**Giải pháp:**
1. Vào Credentials > Click vào API key
2. Xóa hết restrictions
3. Hoặc thêm `http://localhost:*` vào HTTP referrers

### Bản đồ hiển thị màu xám (Grey screen)
**Nguyên nhân:** 
- Billing chưa enable
- Hoặc API quota hết

**Giải pháp:**
- Enable Billing (cần thiết!)
- Check quota tại: APIs & Services > Quotas

### Marker không hiển thị
**Nguyên nhân:** GPS chưa cho phép

**Giải pháp:**
- Trên browser: Allow location khi hỏi
- Trên Android: Check Settings > Apps > Location Tracker > Permissions > Location

## 💡 Tips

### 1. Monitor Usage (Giám sát quota)
- Vào **APIs & Services > Dashboard**
- Xem biểu đồ sử dụng API
- Free tier: 28,000 map loads/tháng (quá đủ!)

### 2. Nếu lo về chi phí
- Set budget alerts tại Billing
- Set $5/month alert để nhận email nếu vượt

### 3. Alternative miễn phí (Nếu không muốn dùng thẻ)
- Dùng Leaflet + OpenStreetMap (free 100%)
- Nhưng không đẹp bằng Google Maps

## 📝 Sau khi xong

Bạn đã có:
- ✅ Google Maps hoạt động
- ✅ GPS tracking realtime
- ✅ Vị trí tự động cập nhật lên Firestore
- ✅ UI bản đồ fullscreen đẹp mắt

**Tiếp theo:** Bước 4 - Realtime Location Sharing giữa 2 người! 🚀
