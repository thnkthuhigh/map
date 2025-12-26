# 📱 Real-time Location Tracking App

Ứng dụng theo dõi vị trí thời gian thực cho 2 người (tiền đề cho app giao đồ ăn).

## 🎯 Tính năng

- ✅ Đăng nhập/Đăng ký với Firebase Auth
- ✅ Hiển thị bản đồ Google Maps
- ✅ Theo dõi vị trí GPS realtime
- ✅ Chia sẻ vị trí giữa 2 người
- ✅ Tính khoảng cách và thời gian di chuyển
- ✅ Chạy trên Android (qua Capacitor)

## 🛠️ Tech Stack

- **Frontend:** React 18 + Vite + Tailwind CSS
- **Backend:** Firebase (Auth + Firestore + Cloud Functions)
- **Maps:** Google Maps API
- **Mobile:** Capacitor
- **Geolocation:** @capacitor/geolocation

## 📋 Yêu cầu

- Node.js 16+
- Android Studio (cho emulator)
- Firebase account
- Google Maps API key

## 🚀 Cài đặt

### 1. Clone và cài dependencies
```bash
git clone <repo-url>
cd map
npm install
```

### 2. Setup Firebase
1. Tạo project trên [Firebase Console](https://console.firebase.google.com)
2. Enable Firebase Authentication (Email/Password)
3. Enable Firestore Database
4. Copy Firebase config vào `src/services/firebase.js`

### 3. Setup Google Maps
1. Lấy API key từ [Google Cloud Console](https://console.cloud.google.com)
2. Enable Maps JavaScript API và Distance Matrix API
3. Thêm API key vào `.env`:
```
VITE_GOOGLE_MAPS_API_KEY=your_api_key_here
```

### 4. Chạy Development Server
```bash
npm run dev
```

### 5. Chạy trên Android
```bash
# Đảm bảo emulator đã mở
npx cap run android
```

## 📁 Cấu trúc Project

```
src/
├── components/       # UI Components
├── contexts/        # React Context (Auth, Location)
├── services/        # Firebase services
├── pages/           # Screens/Pages
├── hooks/           # Custom hooks
└── utils/           # Helper functions
```

## 🔐 Bảo mật

- ✅ Firestore Security Rules được cấu hình đúng cách
- ✅ Cloud Functions xử lý logic server-side
- ✅ Firebase App Check chống fake requests
- ✅ API keys được restrict theo domain/app signature

Xem chi tiết trong [INSTRUCTIONS.md](INSTRUCTIONS.md)

## 📖 Tài liệu

- [Hướng dẫn chi tiết](INSTRUCTIONS.md) - Kế hoạch 5 bước triển khai
- [Quy tắc Agent](.cursorrules) - Quy tắc cho AI coding assistant

## 🎓 Demo & Đồ án

Project này được thiết kế để:
- Dễ demo và giải trình
- Code sạch, có comment tiếng Việt
- Bảo mật đúng chuẩn
- Hoạt động tốt trên mobile

## 📝 License

MIT License
