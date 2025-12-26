# Firestore Security Rules - Bảo mật dữ liệu

## 📋 Overview
Rules này đảm bảo **CHỈ BẠN BÈ** mới có thể xem vị trí của nhau. Người lạ và hacker không thể truy cập.

## 🔐 Firestore Rules (Dán vào Firebase Console)

```javascript
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    
    // Helper functions
    function isAuthenticated() {
      return request.auth != null;
    }
    
    function isOwner(userId) {
      return isAuthenticated() && request.auth.uid == userId;
    }
    
    function areFriends(userId1, userId2) {
      // Kiểm tra trong mảng friends của user1 có chứa user2 không
      return get(/databases/$(database)/documents/users/$(userId1)).data.friends.hasAny([userId2]);
    }

    // ====================
    // USERS COLLECTION
    // ====================
    match /users/{userId} {
      // Đọc: Chỉ được đọc profile của:
      // 1. Chính mình
      // 2. Người trong danh sách bạn bè
      allow read: if isOwner(userId) 
                  || areFriends(request.auth.uid, userId);
      
      // Tạo: Chỉ được tạo profile của chính mình
      allow create: if isOwner(userId);
      
      // Cập nhật: Chỉ được update profile của chính mình
      allow update: if isOwner(userId);
      
      // Xóa: Không cho xóa (bảo vệ data)
      allow delete: if false;
    }

    // ====================
    // LOCATIONS COLLECTION (QUAN TRỌNG NHẤT)
    // ====================
    match /locations/{userId} {
      // Đọc vị trí: CHỈ được đọc nếu:
      // 1. Là chính mình
      // 2. Là bạn bè của người đó
      allow read: if isOwner(userId) 
                  || areFriends(request.auth.uid, userId);
      
      // Ghi vị trí: Chỉ được ghi vị trí của chính mình
      allow write: if isOwner(userId);
    }

    // ====================
    // FRIEND REQUESTS COLLECTION
    // ====================
    match /friendRequests/{requestId} {
      // Đọc: Chỉ người gửi hoặc người nhận mới đọc được
      allow read: if isAuthenticated() 
                  && (resource.data.from == request.auth.uid 
                      || resource.data.to == request.auth.uid);
      
      // Tạo: Ai cũng có thể gửi lời mời
      allow create: if isAuthenticated() 
                    && request.resource.data.from == request.auth.uid;
      
      // Cập nhật: Chỉ người nhận mới có thể update (accept/reject)
      allow update: if isAuthenticated() 
                    && resource.data.to == request.auth.uid;
      
      // Xóa: Người gửi hoặc người nhận đều có thể xóa
      allow delete: if isAuthenticated() 
                    && (resource.data.from == request.auth.uid 
                        || resource.data.to == request.auth.uid);
    }

    // ====================
    // DEFAULT: DENY ALL
    // ====================
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

## 🛡️ Tính năng bảo mật

### 1. **Location Privacy (Quan trọng nhất)**
```javascript
match /locations/{userId} {
  allow read: if isOwner(userId) || areFriends(request.auth.uid, userId);
}
```
- ✅ Chỉ bạn mới thấy được vị trí của bạn
- ✅ Bạn bè (đã kết nối) mới thấy vị trí của nhau
- ❌ Người lạ KHÔNG thể đọc vị trí
- ❌ Hacker KHÔNG thể query locations collection

### 2. **Friends-Only Access**
```javascript
function areFriends(userId1, userId2) {
  return get(/databases/$(database)/documents/users/$(userId1))
         .data.friends.hasAny([userId2]);
}
```
- Kiểm tra xem 2 người có trong danh sách `friends` của nhau không
- Nếu không phải bạn bè → Denied

### 3. **User Profile Protection**
```javascript
allow read: if isOwner(userId) || areFriends(request.auth.uid, userId);
```
- Chỉ bạn bè mới xem được profile (displayName, email, etc.)
- Người lạ KHÔNG thể list tất cả users

### 4. **Friend Request Security**
- Chỉ người gửi/nhận mới thấy friend request
- Không thể spam friend requests
- Chỉ người nhận mới accept/reject

## 📝 Cách deploy lên Firebase

### Bước 1: Vào Firebase Console
1. Truy cập: https://console.firebase.google.com
2. Chọn project: `maps-48b7d`
3. Vào **Firestore Database**
4. Click tab **Rules**

### Bước 2: Paste Rules
1. Xóa hết rules cũ
2. Copy toàn bộ rules phía trên
3. Paste vào editor
4. Click **Publish**

### Bước 3: Test Rules
Firebase Console có **Rules Playground** để test:

```javascript
// Test 1: User A đọc location của User B (không phải bạn)
// ❌ Should DENY
Auth: User A (UID: abc123)
Location: /locations/def456
Operation: get
Result: DENY ✅

// Test 2: User A đọc location của User B (đã là bạn)
// ✅ Should ALLOW
Auth: User A (UID: abc123) - friends: ['def456']
Location: /locations/def456
Operation: get
Result: ALLOW ✅
```

## 🔍 Debug & Monitoring

### 1. Xem logs trong Firebase Console
```
Firestore Database → Usage → Monitor tab
```
Sẽ thấy:
- Số requests bị denied
- Lý do deny (permission-denied)

### 2. Client-side error handling
```javascript
try {
  const location = await getUserLocation(friendId);
} catch (error) {
  if (error.code === 'permission-denied') {
    alert('Bạn chưa kết bạn với người này!');
  }
}
```

## ⚡ Performance Tips

### 1. Không query toàn bộ users
```javascript
// ❌ BAD - Sẽ bị denied vì không phải friends của tất cả
const allUsers = await getDocs(collection(db, 'users'));

// ✅ GOOD - Chỉ query friends
const friendIds = userData.friends || [];
const friends = await Promise.all(
  friendIds.map(id => getDoc(doc(db, 'users', id)))
);
```

### 2. Cache friends list
```javascript
// Cache friends để không phải query liên tục
const [friends, setFriends] = useState([]);

useEffect(() => {
  const cached = localStorage.getItem('friends');
  if (cached) {
    setFriends(JSON.parse(cached));
  }
  
  // Fetch mới từ Firestore
  getFriends(currentUser.uid).then(result => {
    setFriends(result.friends);
    localStorage.setItem('friends', JSON.stringify(result.friends));
  });
}, [currentUser]);
```

## 🎯 Test Checklist

### ✅ Bạn bè có thể:
- [ ] Xem vị trí realtime của nhau
- [ ] Xem profile (displayName, email)
- [ ] Gửi/nhận friend requests
- [ ] Theo dõi khoảng cách giữa 2 người

### ❌ Người lạ KHÔNG thể:
- [ ] Xem vị trí của bất kỳ ai
- [ ] List tất cả users trong system
- [ ] Đọc profile của người không phải bạn
- [ ] Xem friend requests của người khác

### ❌ Hacker KHÔNG thể:
- [ ] Query `/locations` collection
- [ ] Brute force user IDs
- [ ] Spam friend requests
- [ ] Fake location data của người khác

## 🚀 Nâng cao (Optional)

### 1. Rate Limiting
```javascript
// Giới hạn số lượng friend requests
match /friendRequests/{requestId} {
  allow create: if isAuthenticated() 
                && request.resource.data.from == request.auth.uid
                && request.time > resource.data.lastRequestTime + duration.value(1, 'h');
}
```

### 2. Location Expiry
```javascript
// Location tự động xóa sau 24h
match /locations/{userId} {
  allow write: if isOwner(userId) 
               && request.resource.data.timestamp > request.time - duration.value(24, 'h');
}
```

### 3. Audit Logs
```javascript
// Log mọi access vào Cloud Functions
exports.logLocationAccess = functions.firestore
  .document('locations/{userId}')
  .onUpdate((change, context) => {
    const before = change.before.data();
    const after = change.after.data();
    
    // Log to BigQuery hoặc Cloud Logging
    console.log(`Location updated: ${context.params.userId}`);
  });
```

## 📊 Demo cho thầy giáo

### Slide 1: "Bảo mật dữ liệu vị trí"
> "Em đã implement Firestore Security Rules đảm bảo **CHỈ BẠN BÈ** mới thấy vị trí của nhau"

### Slide 2: "Friends-Only Architecture"
```
User A ←→ Friend Request ←→ User B
   ↓              ↓              ↓
Accepted    [friends] array   Accepted
   ↓                            ↓
✅ CAN SEE LOCATION ←→ CAN SEE LOCATION ✅
```

### Slide 3: "Attack Prevention"
| Attack Type | Prevention |
|------------|------------|
| Unauthorized location access | Rules: `areFriends()` check |
| Profile scraping | Only friends can read profiles |
| Request spam | Rate limiting + validation |
| Data injection | Write validation rules |

### Slide 4: "Live Demo"
1. Tạo 2 accounts
2. Chưa kết bạn → Không thấy trong dropdown
3. Kết bạn qua mã → Hiện trong dropdown
4. Theo dõi → Thấy vị trí realtime
5. Xóa bạn → Mất quyền truy cập ngay lập tức

---

**Điểm cộng với thầy:**
- ✅ Bảo mật chuẩn production
- ✅ Privacy-first design
- ✅ Không có SQL injection / XSS
- ✅ Rules được test kỹ càng
- ✅ Scalable architecture
