// Authentication Service - Các hàm xử lý đăng nhập/đăng ký
import { 
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  GoogleAuthProvider,
  signInWithPopup
} from 'firebase/auth';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from './firebase';

// Đăng ký user mới với Email/Password
export const registerUser = async (email, password, displayName) => {
  try {
    // Tạo tài khoản Firebase Auth
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    // Update tên hiển thị
    await updateProfile(user, { displayName });

    // Lưu thông tin user vào Firestore (để query sau này)
    await setDoc(doc(db, 'users', user.uid), {
      uid: user.uid,
      email: user.email,
      displayName: displayName,
      photoURL: user.photoURL || null,
      createdAt: serverTimestamp(),
      lastActive: serverTimestamp(),
      role: 'user' // Có thể là 'shipper' hoặc 'customer'
    });

    return { success: true, user };
  } catch (error) {
    console.error('Lỗi đăng ký:', error);
    return { success: false, error: error.message };
  }
};

// Đăng nhập với Email/Password
export const loginUser = async (email, password) => {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    
    // Update lastActive timestamp
    await setDoc(doc(db, 'users', userCredential.user.uid), {
      lastActive: serverTimestamp()
    }, { merge: true });

    return { success: true, user: userCredential.user };
  } catch (error) {
    console.error('Lỗi đăng nhập:', error);
    return { success: false, error: error.message };
  }
};

// Đăng nhập với Google
export const loginWithGoogle = async () => {
  try {
    const provider = new GoogleAuthProvider();
    const result = await signInWithPopup(auth, provider);
    const user = result.user;

    // Kiểm tra xem user đã có trong Firestore chưa
    const userDoc = await getDoc(doc(db, 'users', user.uid));
    
    if (!userDoc.exists()) {
      // User mới - Lưu vào Firestore
      await setDoc(doc(db, 'users', user.uid), {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        photoURL: user.photoURL,
        createdAt: serverTimestamp(),
        lastActive: serverTimestamp(),
        role: 'user'
      });
    } else {
      // User cũ - Chỉ update lastActive
      await setDoc(doc(db, 'users', user.uid), {
        lastActive: serverTimestamp()
      }, { merge: true });
    }

    return { success: true, user };
  } catch (error) {
    console.error('Lỗi đăng nhập Google:', error);
    return { success: false, error: error.message };
  }
};

// Đăng xuất
export const logoutUser = async () => {
  try {
    await signOut(auth);
    return { success: true };
  } catch (error) {
    console.error('Lỗi đăng xuất:', error);
    return { success: false, error: error.message };
  }
};

// Lấy thông tin user từ Firestore
export const getUserData = async (uid) => {
  try {
    const userDoc = await getDoc(doc(db, 'users', uid));
    if (userDoc.exists()) {
      return { success: true, data: userDoc.data() };
    }
    return { success: false, error: 'User not found' };
  } catch (error) {
    console.error('Lỗi lấy dữ liệu user:', error);
    return { success: false, error: error.message };
  }
};
