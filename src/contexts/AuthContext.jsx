// AuthContext - Quản lý trạng thái đăng nhập toàn app
import { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../services/firebase';
import { getUserData } from '../services/auth';

// Tạo Context
const AuthContext = createContext({});

// Custom hook để sử dụng AuthContext
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth phải được dùng trong AuthProvider');
  }
  return context;
};

// Provider component
export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Lắng nghe thay đổi trạng thái authentication
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      
      if (user) {
        // User đã đăng nhập - Lấy thêm data từ Firestore
        const result = await getUserData(user.uid);
        if (result.success) {
          setUserData(result.data);
        }
      } else {
        // User chưa đăng nhập
        setUserData(null);
      }
      
      setLoading(false);
    });

    // Cleanup subscription khi unmount
    return unsubscribe;
  }, []);

  const value = {
    currentUser,      // User object từ Firebase Auth
    userData,         // Data từ Firestore
    loading,          // Trạng thái đang load
    isAuthenticated: !!currentUser  // Boolean check đã login chưa
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
