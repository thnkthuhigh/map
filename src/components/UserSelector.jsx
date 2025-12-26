// UserSelector Component - Chọn bạn bè để theo dõi vị trí (CHỈ HIỆN BẠN BÈ)
import { useState, useEffect } from 'react';
import { UserCheck, ChevronDown } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { getFriends } from '../services/friends';
import { onSnapshot, collection, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';

export default function UserSelector({ onSelectUser, selectedUserId, refreshTrigger }) {
  const { currentUser } = useAuth();
  const [friends, setFriends] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showDropdown, setShowDropdown] = useState(false);

  // Auto reload when refreshTrigger changes
  useEffect(() => {
    loadFriends();
  }, [currentUser, refreshTrigger]);

  // Load chỉ danh sách BẠN BÈ (không phải tất cả users)
  const loadFriends = async () => {
    if (!currentUser) return;
    
    try {
      setLoading(true);
      const result = await getFriends(currentUser.uid);
      
      if (result.success) {
        setFriends(result.friends);
      }
      setLoading(false);
    } catch (error) {
      console.error('Lỗi load friends:', error);
      setLoading(false);
    }
  };

  const handleSelect = (user) => {
    onSelectUser(user);
    setShowDropdown(false);
  };

  const selectedFriend = friends.find(f => f.id === selectedUserId);

  return (
    <div className="relative">
      <button
        onClick={() => setShowDropdown(!showDropdown)}
        className="flex items-center gap-2 px-4 py-2 bg-white rounded-lg shadow hover:shadow-md transition border border-gray-200"
      >
        <UserCheck className="w-5 h-5 text-indigo-600" />
        <div className="text-left">
          <p className="text-xs text-gray-500">Theo dõi</p>
          <p className="text-sm font-semibold text-gray-800">
            {selectedFriend ? selectedFriend.displayName : 'Chọn bạn bè'}
          </p>
        </div>
        <ChevronDown 
          className={`w-4 h-4 text-gray-400 transition-transform ${showDropdown ? 'rotate-180' : ''}`}
        />
      </button>

      {/* Dropdown */}
      {showDropdown && (
        <div className="absolute top-full mt-2 right-0 w-72 bg-white rounded-lg shadow-2xl border border-gray-200 max-h-80 overflow-y-auto z-[100]">
          {loading ? (
            <div className="p-4 text-center text-gray-500">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900 mx-auto mb-2"></div>
              Đang tải...
            </div>
          ) : friends.length === 0 ? (
            <div className="p-6 text-center text-gray-500">
              <UserCheck className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-sm font-medium mb-1">Chưa có bạn bè</p>
              <p className="text-xs">Thêm bạn để theo dõi vị trí realtime</p>
            </div>
          ) : (
            <>
              <div className="p-2 border-b border-gray-100 bg-gray-50">
                <p className="text-xs text-gray-600 px-2 font-medium">
                  Danh sách bạn bè ({friends.length})
                </p>
              </div>
              {friends.map(friend => (
                <button
                  key={friend.id}
                  onClick={() => handleSelect(friend)}
                  className={`w-full px-4 py-3 flex items-center gap-3 hover:bg-gray-50 transition ${
                    selectedUserId === friend.id ? 'bg-gray-100 border-l-4 border-gray-900' : ''
                  }`}
                >
                  <div className="w-10 h-10 rounded-full bg-gray-900 flex items-center justify-center text-white font-bold">
                    {friend.displayName?.charAt(0).toUpperCase() || 'F'}
                  </div>
                  <div className="flex-1 text-left">
                    <p className="text-sm font-semibold text-gray-800">{friend.displayName}</p>
                    <p className="text-xs text-gray-500">{friend.email}</p>
                  </div>
                  {selectedUserId === friend.id && (
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  )}
                </button>
              ))}
            </>
          )}
        </div>
      )}

      {/* Click outside để đóng dropdown */}
      {showDropdown && (
        <div 
          className="fixed inset-0 z-[90]" 
          onClick={() => setShowDropdown(false)}
        />
      )}
    </div>
  );
}
