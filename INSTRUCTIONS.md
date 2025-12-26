# 📋 INSTRUCTIONS - Hướng dẫn Dự án Định vị Thời gian Thực

## 🎯 MỤC TIÊU DỰ ÁN
Xây dựng ứng dụng web/mobile cho phép 2 người theo dõi vị trí của nhau trong thời gian thực (tiền đề cho app giao đồ ăn: shipper - khách hàng).

**Yêu cầu cốt lõi:**
- ✅ Đăng nhập/đăng ký bằng Firebase Authentication
- ✅ Hiển thị bản đồ Google Maps
- ✅ Lấy vị trí thực bằng GPS (Geolocation)
- ✅ Cập nhật vị trí realtime giữa 2 người
- ✅ Tính khoảng cách và thời gian di chuyển
- ✅ Chạy được trên Android (qua Capacitor)
- ✅ Bảo mật đúng chuẩn (không lộ data)

---

## 🛠️ TECH STACK

### Frontend
- **Framework:** React 18 + Vite
- **Styling:** Tailwind CSS
- **Maps:** @react-google-maps/api
- **State Management:** React Hooks + Context API

### Backend & Database
- **Authentication:** Firebase Auth (Email/Password + Google)
- **Database:** Firebase Firestore (Realtime với onSnapshot)
- **Storage:** Firebase Storage (nếu cần avatar)
- **Cloud Functions:** Firebase Functions (cho logic server-side)
- **Security:** Firebase App Check

### Mobile
- **Wrapper:** Capacitor
- **Plugins:** 
  - @capacitor/geolocation (GPS)
  - @capacitor/status-bar
  - @capacitor/network (check connection)

---

## 📁 CẤU TRÚC FOLDER

```
map/
├── src/
│   ├── components/          # UI Components
│   │   ├── Map.jsx         # Google Maps component
│   │   ├── LocationTracker.jsx  # Real-time location tracking
│   │   └── UserCard.jsx    # Display user info
│   ├── contexts/           # Context API
│   │   ├── AuthContext.jsx # Firebase Auth state
│   │   └── LocationContext.jsx  # Location sharing state
│   ├── services/           # Business Logic
│   │   ├── firebase.js     # Firebase config
│   │   ├── auth.js         # Authentication functions
│   │   ├── location.js     # Firestore location operations
│   │   └── distance.js     # Distance calculation
│   ├── pages/              # Screen/Pages
│   │   ├── Login.jsx
│   │   ├── Dashboard.jsx   # Main tracking screen
│   │   └── Profile.jsx
│   ├── hooks/              # Custom Hooks
│   │   ├── useAuth.js
│   │   ├── useLocation.js
│   │   └── useFirestore.js
│   ├── utils/              # Helper functions
│   │   └── helpers.js
│   ├── App.jsx
│   └── main.jsx
├── functions/              # Firebase Cloud Functions
│   ├── index.js
│   └── package.json
├── firestore.rules         # Security Rules
├── storage.rules           # Storage Security Rules
├── firebase.json           # Firebase config
├── capacitor.config.json   # Capacitor config
└── INSTRUCTIONS.md         # File này!
```

---

## 📝 KẾ HOẠCH 5 BƯỚC TRIỂN KHAI "MÌ ĂN LIỀN"

### ✅ BƯỚC 1: SETUP CƠ BẢN (HOÀN THÀNH)
**Trạng thái:** ✅ DONE

- [x] Cài Capacitor + Android platform
- [x] Cấu hình Live Reload
- [x] Setup CSS mobile-friendly
- [x] Setup Status Bar plugin

**Ghi chú:** Đã có base project React + Vite + Tailwind + Capacitor sẵn sàng.

---

### 🔄 BƯỚC 2: FIREBASE SETUP & AUTHENTICATION
**Trạng thái:** ✅ DONE

**Việc cần làm:**
- [x] ~~Tạo Firebase project trên console.firebase.google.com~~ (User cần tự làm)
- [x] Cài packages: `firebase`, `react-firebase-hooks`
- [x] Tạo file `src/services/firebase.js` với config
- [x] Implement Firebase Auth với Email/Password
- [x] Tạo AuthContext để quản lý trạng thái đăng nhập
- [x] Build UI Login/Register page
- [x] Tích hợp Google Sign-In
- [x] Setup Protected Routes với React Router

**Output đã hoàn thành:**
- ✅ User có thể đăng ký/đăng nhập
- ✅ Lưu user info vào Firestore (`users` collection)
- ✅ Protected routes (chỉ user login mới vào được)
- ✅ UI đẹp, responsive, có error handling tiếng Việt

**Ghi chú:** 
- User cần tạo Firebase project và điền config vào file `.env`
- Copy `.env.example` thành `.env` và điền thông tin Firebase
- Sau đó test đăng ký/đăng nhập trên web browser trước

---

### 🔄 BƯỚC 3: GOOGLE MAPS & GEOLOCATION
**Trạng thái:** ✅ DONE

**Việc cần làm:**
- [x] ~~Lấy Google Maps API key~~ (User cần tự làm - xem GOOGLE_MAPS_SETUP.md)
- [x] Cài package: `@react-google-maps/api`
- [x] Tạo component `Map.jsx` hiển thị bản đồ
- [x] Implement Geolocation với Capacitor
- [x] Xin quyền truy cập Location trên Android (AndroidManifest.xml)
- [x] Tạo hook `useLocation()` để lấy tọa độ realtime
- [x] Hiển thị marker của user hiện tại trên map
- [x] Tạo service `location.js` để lưu/đọc vị trí từ Firestore

**Output đã hoàn thành:**
- ✅ Bản đồ Google Maps hiển thị fullscreen
- ✅ Tự động lấy vị trí GPS và cập nhật realtime
- ✅ Lưu vị trí lên Firestore mỗi khi thay đổi
- ✅ Hiển thị marker xanh cho vị trí hiện tại
- ✅ Có xử lý lỗi (GPS tắt, permission denied)
- ✅ UI floating panel hiển thị thông tin chi tiết
- ✅ Android permissions đã cấu hình đúng

**Ghi chú:** 
- User cần lấy Google Maps API key và thêm vào `.env`
- Test trên web browser trước (sẽ hỏi quyền Location)
- Test trên Android sau: `npx cap run android`

---

### 🔄 BƯỚC 4: REALTIME LOCATION SHARING (CỐT LÕI)
**Trạng thái:** ⏱️ PENDING

**Việc cần làm:**
- [ ] Thiết kế Firestore schema:
  ```
  locations/{userId}
    - latitude: number
    - longitude: number
    - timestamp: timestamp
    - accuracy: number
    - heading: number (optional)
  ```
- [ ] Implement hàm update location lên Firestore
- [ ] Dùng `onSnapshot()` để lắng nghe vị trí của người khác
- [ ] Tạo component `LocationTracker.jsx` để:
  - Tự động gửi vị trí của mình mỗi 5-10 giây
  - Nhận vị trí của người được share với
- [ ] Hiển thị 2 markers trên map (màu khác nhau)
- [ ] Vẽ polyline giữa 2 người

**Output mong đợi:**
- User A thấy được vị trí của User B realtime
- Cập nhật mượt mà không lag

---

### 🔄 BƯỚC 5: TÍNH KHOẢNG CÁCH & BẢO MẬT
**Trạng thái:** ⏱️ PENDING

**Việc cần làm:**

#### A. Tính khoảng cách
- [ ] Tích hợp Google Distance Matrix API (hoặc dùng Haversine formula)
- [ ] Hiển thị:
  - Khoảng cách (km)
  - Thời gian di chuyển dự kiến
  - ETA (Estimated Time of Arrival)

#### B. Bảo mật (QUAN TRỌNG!)
- [ ] Viết `firestore.rules`:
  ```
  rules_version = '2';
  service cloud.firestore {
    match /databases/{database}/documents {
      // Chỉ user đã login mới được đọc/ghi location của chính họ
      match /locations/{userId} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }
      
      // Share location với người được chỉ định
      match /shared_locations/{shareId} {
        allow read: if request.auth != null && 
                      (resource.data.fromUserId == request.auth.uid || 
                       resource.data.toUserId == request.auth.uid);
        allow write: if request.auth != null && 
                       request.resource.data.fromUserId == request.auth.uid;
      }
    }
  }
  ```

- [ ] Tạo Cloud Function để tính giá (nếu làm thêm):
  ```js
  exports.calculateDeliveryPrice = functions.https.onCall((data, context) => {
    // Kiểm tra auth
    if (!context.auth) throw new Error('Unauthorized');
    
    // Logic tính giá ở server, không phải client
    const distance = data.distance;
    const price = distance * 5000; // 5k/km
    return { price };
  });
  ```

- [ ] Setup Firebase App Check (prevent fake requests)

**Output mong đợi:**
- Bảo mật chặt chẽ, không ai đọc được data của người khác
- Logic giá cả không thể fake từ client

---

## 🔐 QUY TẮC BẢO MẬT (PHẢI TUÂN THỦ)

### ❌ CẤM TUYỆT ĐỐI:
1. **KHÔNG BAO GIỜ** dùng `allow read, write: if true;` trong Firestore Rules
2. **KHÔNG BAO GIỜ** để API key không có restrict trên Firebase Console
3. **KHÔNG BAO GIỜ** tính giá tiền ở Frontend (dễ bị hack)
4. **KHÔNG BAO GIỜ** lưu sensitive data (password, token) vào Firestore

### ✅ PHẢI LÀM:
1. Luôn check `request.auth != null` trong Rules
2. Validate data với `request.resource.data`
3. Dùng Cloud Functions cho logic quan trọng
4. Enable Firebase App Check
5. Test Security Rules bằng Firebase Emulator

---

## 📱 CHECKLIST TRƯỚC KHI DEMO

- [ ] App chạy mượt trên Android Emulator
- [ ] Realtime tracking hoạt động < 5s delay
- [ ] UI/UX đẹp, không bị vỡ layout trên mobile
- [ ] Security Rules đã deploy và test
- [ ] Có xử lý lỗi (mất mạng, GPS tắt, etc.)
- [ ] Code có comment tiếng Việt ở chỗ quan trọng
- [ ] File README.md hướng dẫn cài đặt đầy đủ

---

## 📌 GHI CHÚ QUAN TRỌNG

### Về Capacitor:
- Mỗi lần sửa Capacitor config phải chạy: `npx cap sync`
- Xin quyền Location trên Android: thêm vào `AndroidManifest.xml`
- Test trên máy thật nếu emulator không có GPS

### Về Firebase:
- Firestore có hạn chế 50,000 read/day ở free tier
- Optimize bằng cách chỉ update location khi di chuyển > 10m
- Dùng `serverTimestamp()` thay vì `new Date()`

### Về Google Maps:
- API key cần enable billing (nhưng có $200 free/tháng)
- Restrict API key theo app signature để bảo mật
- Nếu hết quota, dùng Leaflet + OpenStreetMap (free)

---

## 🚀 LỆNH NHANH

```bash
# Cài thêm package
npm install firebase react-firebase-hooks @react-google-maps/api

# Build và sync
npm run build && npx cap sync

# Run trên Android
npx cap run android

# Deploy Security Rules
firebase deploy --only firestore:rules

# Deploy Cloud Functions
cd functions && npm run deploy
```

---

## 🎓 TÀI LIỆU THAM KHẢO

- [Firebase Docs](https://firebase.google.com/docs)
- [React Google Maps API](https://react-google-maps-api-docs.netlify.app/)
- [Capacitor Geolocation](https://capacitorjs.com/docs/apis/geolocation)
- [Firestore Security Rules](https://firebase.google.com/docs/firestore/security/get-started)

---

**Cập nhật lần cuối:** 26/12/2025
**Người thực hiện:** GitHub Copilot + User
**Trạng thái tổng thể:** 60% hoàn thành (3/5 bước)
