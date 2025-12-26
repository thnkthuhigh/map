# 🔥 HƯỚNG DẪN SETUP FIREBASE

## Bước 1: Tạo Firebase Project

1. Truy cập [Firebase Console](https://console.firebase.google.com/)
2. Click "Add project" (Thêm dự án)
3. Đặt tên project: `location-tracker` (hoặc tên bạn thích)
4. Tắt Google Analytics (không cần thiết cho đồ án)
5. Click "Create project"

## Bước 2: Enable Firebase Authentication

1. Vào sidebar bên trái, chọn **Build > Authentication**
2. Click "Get started"
3. Enable các phương thức đăng nhập:
   - **Email/Password**: Click vào > Enable > Save
   - **Google** (Optional): Click vào > Enable > Save

## Bước 3: Tạo Firestore Database

1. Vào sidebar, chọn **Build > Firestore Database**
2. Click "Create database"
3. Chọn location: `asia-southeast1` (Singapore - gần VN)
4. Chọn mode: **Start in test mode** (cho development)
   - Lưu ý: Sau này sẽ viết Security Rules ở Bước 5
5. Click "Enable"

## Bước 4: Lấy Firebase Config

1. Vào **Project Settings** (icon bánh răng ⚙️ góc trên bên trái)
2. Scroll xuống phần "Your apps"
3. Click icon Web `</>`
4. Đặt tên app: `Location Tracker Web`
5. KHÔNG check "Firebase Hosting" (không cần)
6. Click "Register app"
7. Copy đoạn config (giống như này):

```javascript
const firebaseConfig = {
  apiKey: "AIzaSyXXXXXXXXXXXXXXXXX",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:xxxxx"
};
```

## Bước 5: Cập nhật File .env

1. Mở file `.env.example` trong project
2. Copy nó thành file mới tên `.env`
3. Điền các giá trị từ Firebase Config vào:

```env
VITE_FIREBASE_API_KEY=AIzaSyXXXXXXXXXXXXXXXXX
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456789:web:xxxxx
```

4. Lưu file `.env`

## Bước 6: Test trên Web Browser

1. Chạy dev server:
```bash
npm run dev
```

2. Mở browser: `http://localhost:3000`

3. Test các tính năng:
   - ✅ Đăng ký tài khoản mới
   - ✅ Đăng nhập
   - ✅ Xem Dashboard
   - ✅ Đăng xuất

4. Kiểm tra trên Firebase Console:
   - **Authentication > Users**: Phải thấy user vừa đăng ký
   - **Firestore Database > users**: Phải thấy document với thông tin user

## ✅ Checklist

- [ ] Firebase project đã tạo
- [ ] Authentication đã enable (Email/Password)
- [ ] Firestore Database đã tạo
- [ ] File `.env` đã có config đầy đủ
- [ ] Đã test đăng ký/đăng nhập thành công
- [ ] User hiển thị trong Firebase Console

## 🚨 Lỗi thường gặp

### Lỗi: "Firebase: Error (auth/operation-not-allowed)"
- **Nguyên nhân:** Chưa enable Email/Password trong Authentication
- **Giải pháp:** Vào Authentication > Sign-in method > Enable Email/Password

### Lỗi: "Firebase: Error (auth/invalid-api-key)"
- **Nguyên nhân:** API key sai hoặc chưa cấu hình đúng
- **Giải pháp:** Kiểm tra lại file `.env`, đảm bảo không có khoảng trắng thừa

### Lỗi: App hiển thị loading mãi không vào được
- **Nguyên nhân:** Firebase config chưa đúng
- **Giải pháp:** Mở Console (F12) xem lỗi gì, kiểm tra lại `.env`

### Lỗi: "Missing or insufficient permissions"
- **Nguyên nhân:** Firestore Rules quá chặt
- **Giải pháp:** Vào Firestore > Rules, đảm bảo đang ở test mode:
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if request.time < timestamp.date(2025, 2, 1);
    }
  }
}
```

## 📝 Sau khi xong Bước 2

Bạn đã có:
- ✅ Firebase project hoạt động
- ✅ Hệ thống Authentication hoàn chỉnh
- ✅ UI Login/Register đẹp
- ✅ Protected routes

**Tiếp theo:** Bước 3 - Thêm Google Maps và Geolocation!
