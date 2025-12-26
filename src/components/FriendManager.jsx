// FriendManager Component - Quản lý bạn bè và lời mời kết bạn
import { useState, useEffect } from 'react';
import { 
  UserPlus, 
  Users, 
  Copy, 
  Check, 
  X, 
  Loader2,
  UserMinus,
  Mail
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import {
  getUserFriendCode,
  sendFriendRequest,
  getPendingFriendRequests,
  acceptFriendRequest,
  rejectFriendRequest,
  getFriends,
  removeFriend
} from '../services/friends';

export default function FriendManager({ onClose }) {
  const { currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState('friends'); // 'friends', 'requests', 'add'
  
  const [myCode, setMyCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [friendCode, setFriendCode] = useState('');
  
  const [friends, setFriends] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  // Load dữ liệu khi mở
  useEffect(() => {
    loadMyCode();
    loadFriends();
    loadPendingRequests();
  }, [currentUser]);

  const loadMyCode = async () => {
    if (!currentUser) return;
    const result = await getUserFriendCode(currentUser.uid);
    if (result.success) {
      setMyCode(result.code);
    }
  };

  const loadFriends = async () => {
    if (!currentUser) return;
    const result = await getFriends(currentUser.uid);
    if (result.success) {
      setFriends(result.friends);
    }
  };

  const loadPendingRequests = async () => {
    if (!currentUser) return;
    const result = await getPendingFriendRequests(currentUser.uid);
    if (result.success) {
      setPendingRequests(result.requests);
    }
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(myCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSendRequest = async (e) => {
    e.preventDefault();
    if (!friendCode.trim()) return;

    setLoading(true);
    setMessage({ type: '', text: '' });

    const result = await sendFriendRequest(currentUser.uid, friendCode.trim());
    
    if (result.success) {
      setMessage({ type: 'success', text: result.message });
      setFriendCode('');
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    } else {
      setMessage({ type: 'error', text: result.error });
    }

    setLoading(false);
  };

  const handleAcceptRequest = async (requestId) => {
    setLoading(true);
    const result = await acceptFriendRequest(requestId, currentUser.uid);
    
    if (result.success) {
      setMessage({ type: 'success', text: result.message });
      loadFriends();
      loadPendingRequests();
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    } else {
      setMessage({ type: 'error', text: result.error });
    }
    
    setLoading(false);
  };

  const handleRejectRequest = async (requestId) => {
    setLoading(true);
    const result = await rejectFriendRequest(requestId, currentUser.uid);
    
    if (result.success) {
      loadPendingRequests();
    }
    
    setLoading(false);
  };

  const handleRemoveFriend = async (friendId) => {
    if (!confirm('Bạn có chắc muốn xóa bạn bè này?')) return;
    
    setLoading(true);
    const result = await removeFriend(currentUser.uid, friendId);
    
    if (result.success) {
      setMessage({ type: 'success', text: result.message });
      loadFriends();
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    } else {
      setMessage({ type: 'error', text: result.error });
    }
    
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-fadeIn">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b bg-gradient-to-r from-indigo-600 to-purple-600">
          <h2 className="text-2xl font-bold text-white flex items-center gap-3">
            <Users className="w-7 h-7" />
            Quản lý bạn bè
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/20 rounded-lg transition text-white"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Message */}
        {message.text && (
          <div className={`mx-6 mt-4 p-4 rounded-xl shadow-md animate-slideDown ${
            message.type === 'success' 
              ? 'bg-gradient-to-r from-green-50 to-emerald-50 text-green-800 border border-green-200' 
              : 'bg-gradient-to-r from-red-50 to-rose-50 text-red-800 border border-red-200'
          }`}>
            <div className="flex items-center gap-2">
              {message.type === 'success' ? (
                <Check className="w-5 h-5" />
              ) : (
                <X className="w-5 h-5" />
              )}
              <span className="font-medium">{message.text}</span>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="flex border-b px-6 bg-gray-50">
          <button
            onClick={() => setActiveTab('friends')}
            className={`px-6 py-4 font-semibold transition relative ${
              activeTab === 'friends' 
                ? 'text-indigo-600 bg-white' 
                : 'text-gray-600 hover:text-gray-800 hover:bg-gray-100'
            }`}
          >
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              <span>Bạn bè</span>
              <span className="ml-1 px-2 py-0.5 bg-indigo-100 text-indigo-600 rounded-full text-xs font-bold">
                {friends.length}
              </span>
            </div>
            {activeTab === 'friends' && (
              <div className="absolute bottom-0 left-0 right-0 h-1 bg-indigo-600 rounded-t-full" />
            )}
          </button>
          
          <button
            onClick={() => setActiveTab('requests')}
            className={`px-6 py-4 font-semibold transition relative ${
              activeTab === 'requests' 
                ? 'text-indigo-600 bg-white' 
                : 'text-gray-600 hover:text-gray-800 hover:bg-gray-100'
            }`}
          >
            <div className="flex items-center gap-2">
              <Mail className="w-5 h-5" />
              <span>Lời mời</span>
              {pendingRequests.length > 0 && (
                <span className="ml-1 px-2 py-0.5 bg-red-500 text-white rounded-full text-xs font-bold animate-pulse">
                  {pendingRequests.length}
                </span>
              )}
            </div>
            {activeTab === 'requests' && (
              <div className="absolute bottom-0 left-0 right-0 h-1 bg-indigo-600 rounded-t-full" />
            )}
          </button>
          
          <button
            onClick={() => setActiveTab('add')}
            className={`px-6 py-4 font-semibold transition relative ${
              activeTab === 'add' 
                ? 'text-indigo-600 bg-white' 
                : 'text-gray-600 hover:text-gray-800 hover:bg-gray-100'
            }`}
          >
            <div className="flex items-center gap-2">
              <UserPlus className="w-5 h-5" />
              <span>Thêm bạn</span>
            </div>
            {activeTab === 'add' && (
              <div className="absolute bottom-0 left-0 right-0 h-1 bg-indigo-600 rounded-t-full" />
            )}
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* Tab: Danh sách bạn bè */}
          {activeTab === 'friends' && (
            <div className="space-y-3">
              {friends.length === 0 ? (
                <div className="text-center py-16">
                  <div className="w-20 h-20 bg-gradient-to-br from-indigo-100 to-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Users className="w-10 h-10 text-indigo-600" />
                  </div>
                  <p className="text-gray-600 font-medium mb-2">Chưa có bạn bè</p>
                  <p className="text-sm text-gray-500 mb-4">Thêm bạn bè để theo dõi vị trí realtime</p>
                  <button
                    onClick={() => setActiveTab('add')}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg hover:shadow-lg transition font-medium"
                  >
                    <UserPlus className="w-5 h-5" />
                    Thêm bạn bè ngay
                  </button>
                </div>
              ) : (
                friends.map(friend => (
                  <div
                    key={friend.id}
                    className="flex items-center justify-between p-4 bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl hover:shadow-md transition-all border border-gray-200 hover:border-indigo-300"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-full flex items-center justify-center text-white font-bold text-xl shadow-lg">
                        {friend.displayName?.charAt(0).toUpperCase() || 'U'}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900 text-lg">{friend.displayName}</p>
                        <p className="text-sm text-gray-600">{friend.email}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleRemoveFriend(friend.id)}
                      className="p-3 text-red-600 hover:bg-red-50 rounded-xl transition group"
                      title="Xóa bạn"
                    >
                      <UserMinus className="w-5 h-5 group-hover:scale-110 transition-transform" />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Tab: Lời mời kết bạn */}
          {activeTab === 'requests' && (
            <div className="space-y-3">
              {pendingRequests.length === 0 ? (
                <div className="text-center py-16">
                  <div className="w-20 h-20 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Mail className="w-10 h-10 text-blue-600" />
                  </div>
                  <p className="text-gray-600 font-medium">Không có lời mời nào</p>
                  <p className="text-sm text-gray-500 mt-2">Lời mời kết bạn sẽ hiển thị ở đây</p>
                </div>
              ) : (
                pendingRequests.map(request => (
                  <div
                    key={request.id}
                    className="flex items-center justify-between p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border-2 border-blue-200 shadow-sm"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-full flex items-center justify-center text-white font-bold text-xl shadow-lg relative">
                        {request.fromUser?.displayName?.charAt(0).toUpperCase() || 'U'}
                        <div className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full border-2 border-white"></div>
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900 text-lg">
                          {request.fromUser?.displayName || 'Unknown'}
                        </p>
                        <p className="text-sm text-gray-600">
                          {request.fromUser?.email}
                        </p>
                        <p className="text-xs text-blue-600 font-medium mt-1">
                          Muốn kết bạn với bạn
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleAcceptRequest(request.id)}
                        disabled={loading}
                        className="p-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white hover:shadow-lg rounded-xl transition disabled:opacity-50 group"
                        title="Chấp nhận"
                      >
                        <Check className="w-5 h-5 group-hover:scale-110 transition-transform" />
                      </button>
                      <button
                        onClick={() => handleRejectRequest(request.id)}
                        disabled={loading}
                        className="p-3 bg-gradient-to-r from-red-600 to-rose-600 text-white hover:shadow-lg rounded-xl transition disabled:opacity-50 group"
                        title="Từ chối"
                      >
                        <X className="w-5 h-5 group-hover:scale-110 transition-transform" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Tab: Thêm bạn */}
          {activeTab === 'add' && (
            <div className="space-y-6">
              {/* Mã kết nối của tôi */}
              <div className="bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 rounded-2xl p-6 border-2 border-indigo-200 shadow-lg">
                <h3 className="font-bold text-gray-900 mb-2 flex items-center gap-2 text-lg">
                  <Copy className="w-6 h-6 text-indigo-600" />
                  Mã kết nối của bạn
                </h3>
                <p className="text-sm text-gray-600 mb-5">
                  Chia sẻ mã này với người khác để họ thêm bạn
                </p>
                <div className="flex gap-3">
                  <div className="flex-1 bg-white px-6 py-4 rounded-xl font-mono text-3xl font-bold text-indigo-600 text-center tracking-widest shadow-inner border-2 border-indigo-100">
                    {myCode || '---'}
                  </div>
                  <button
                    onClick={handleCopyCode}
                    className="px-6 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl hover:shadow-xl transition-all flex items-center gap-2 font-semibold group"
                  >
                    {copied ? (
                      <>
                        <Check className="w-5 h-5 group-hover:scale-110 transition-transform" />
                        Đã sao
                      </>
                    ) : (
                      <>
                        <Copy className="w-5 h-5 group-hover:scale-110 transition-transform" />
                        Sao chép
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Nhập mã của người khác */}
              <div className="border-2 border-dashed border-indigo-300 rounded-2xl p-6 bg-gradient-to-br from-white to-indigo-50">
                <h3 className="font-bold text-gray-900 mb-2 flex items-center gap-2 text-lg">
                  <UserPlus className="w-6 h-6 text-indigo-600" />
                  Thêm bạn bằng mã
                </h3>
                <p className="text-sm text-gray-600 mb-5">
                  Nhập mã kết nối của người bạn muốn thêm
                </p>
                <form onSubmit={handleSendRequest} className="flex gap-3">
                  <input
                    type="text"
                    value={friendCode}
                    onChange={(e) => setFriendCode(e.target.value.toUpperCase())}
                    placeholder="VD: ABC-123"
                    className="flex-1 px-6 py-4 border-2 border-indigo-200 rounded-xl focus:ring-2 focus:ring-indigo-600 focus:border-transparent font-mono text-xl uppercase font-semibold text-center shadow-sm"
                    maxLength={7}
                  />
                  <button
                    type="submit"
                    disabled={loading || !friendCode.trim()}
                    className="px-6 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 font-semibold group"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        Đang gửi...
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-5 h-5 group-hover:scale-110 transition-transform" />
                        Gửi lời mời
                      </>
                    )}
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
