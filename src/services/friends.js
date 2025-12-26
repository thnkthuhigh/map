// Friends Service - Hệ thống kết bạn với mã code bảo mật

import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  updateDoc, 
  deleteDoc,
  query, 
  where,
  arrayUnion,
  arrayRemove,
  serverTimestamp 
} from 'firebase/firestore';
import { db } from './firebase';

/**
 * Tạo mã kết nối ngẫu nhiên 6 ký tự (dạng ABC-123)
 */
function generateFriendCode() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const part1 = Array(3).fill(0).map(() => chars[Math.floor(Math.random() * chars.length)]).join('');
  const part2 = Array(3).fill(0).map(() => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `${part1}-${part2}`;
}

/**
 * Tạo hoặc lấy mã kết nối của user
 * @param {String} userId 
 * @returns {Object} - {success, code}
 */
export async function getUserFriendCode(userId) {
  try {
    const userDocRef = doc(db, 'users', userId);
    const userDoc = await getDoc(userDocRef);
    
    if (!userDoc.exists()) {
      return { success: false, error: 'User không tồn tại' };
    }

    let friendCode = userDoc.data().friendCode;
    
    // Nếu chưa có mã, tạo mới
    if (!friendCode) {
      friendCode = generateFriendCode();
      
      // Kiểm tra trùng (rất hiếm)
      const existingQuery = query(collection(db, 'users'), where('friendCode', '==', friendCode));
      const existingDocs = await getDocs(existingQuery);
      
      if (!existingDocs.empty) {
        // Trùng, tạo lại
        friendCode = generateFriendCode() + Math.floor(Math.random() * 10);
      }
      
      await updateDoc(userDocRef, { friendCode });
    }

    return { success: true, code: friendCode };
  } catch (error) {
    console.error('Get friend code error:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Gửi lời mời kết bạn qua mã code
 * @param {String} fromUserId - User gửi lời mời
 * @param {String} friendCode - Mã của người nhận
 * @returns {Object}
 */
export async function sendFriendRequest(fromUserId, friendCode) {
  try {
    // Tìm user có mã code này
    const usersQuery = query(collection(db, 'users'), where('friendCode', '==', friendCode.toUpperCase()));
    const userDocs = await getDocs(usersQuery);
    
    if (userDocs.empty) {
      return { success: false, error: 'Mã kết nối không tồn tại' };
    }

    const toUserId = userDocs.docs[0].id;
    const toUserData = userDocs.docs[0].data();

    if (toUserId === fromUserId) {
      return { success: false, error: 'Không thể kết bạn với chính mình' };
    }

    // Kiểm tra đã là bạn chưa
    const fromUserDoc = await getDoc(doc(db, 'users', fromUserId));
    const friends = fromUserDoc.data().friends || [];
    
    if (friends.includes(toUserId)) {
      return { success: false, error: 'Đã là bạn bè rồi' };
    }

    // Kiểm tra đã gửi lời mời chưa
    const requestId = `${fromUserId}_${toUserId}`;
    const requestDoc = await getDoc(doc(db, 'friendRequests', requestId));
    
    if (requestDoc.exists()) {
      return { success: false, error: 'Đã gửi lời mời rồi' };
    }

    // Tạo friend request
    await setDoc(doc(db, 'friendRequests', requestId), {
      from: fromUserId,
      to: toUserId,
      status: 'pending',
      createdAt: serverTimestamp()
    });

    return { 
      success: true, 
      message: `Đã gửi lời mời kết bạn đến ${toUserData.displayName}`,
      toUser: toUserData
    };
  } catch (error) {
    console.error('Send friend request error:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Lấy danh sách lời mời kết bạn đang chờ
 * @param {String} userId 
 * @returns {Object} - {success, requests: [{id, from, fromUser, createdAt}]}
 */
export async function getPendingFriendRequests(userId) {
  try {
    const requestsQuery = query(
      collection(db, 'friendRequests'),
      where('to', '==', userId),
      where('status', '==', 'pending')
    );
    
    const requestDocs = await getDocs(requestsQuery);
    const requests = [];

    for (const requestDoc of requestDocs.docs) {
      const data = requestDoc.data();
      
      // Lấy thông tin người gửi
      const fromUserDoc = await getDoc(doc(db, 'users', data.from));
      const fromUserData = fromUserDoc.exists() ? fromUserDoc.data() : null;

      requests.push({
        id: requestDoc.id,
        from: data.from,
        fromUser: fromUserData,
        createdAt: data.createdAt
      });
    }

    return { success: true, requests };
  } catch (error) {
    console.error('Get pending requests error:', error);
    return { success: false, error: error.message, requests: [] };
  }
}

/**
 * Chấp nhận lời mời kết bạn
 * @param {String} requestId 
 * @param {String} userId - User chấp nhận
 * @returns {Object}
 */
export async function acceptFriendRequest(requestId, userId) {
  try {
    const requestDoc = await getDoc(doc(db, 'friendRequests', requestId));
    
    if (!requestDoc.exists()) {
      return { success: false, error: 'Lời mời không tồn tại' };
    }

    const { from, to } = requestDoc.data();

    if (to !== userId) {
      return { success: false, error: 'Không có quyền chấp nhận' };
    }

    // Thêm vào danh sách bạn bè của cả 2 người
    await updateDoc(doc(db, 'users', from), {
      friends: arrayUnion(to)
    });

    await updateDoc(doc(db, 'users', to), {
      friends: arrayUnion(from)
    });

    // Xóa friend request
    await deleteDoc(doc(db, 'friendRequests', requestId));

    return { success: true, message: 'Đã chấp nhận lời mời kết bạn' };
  } catch (error) {
    console.error('Accept friend request error:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Từ chối lời mời kết bạn
 * @param {String} requestId 
 * @param {String} userId 
 * @returns {Object}
 */
export async function rejectFriendRequest(requestId, userId) {
  try {
    const requestDoc = await getDoc(doc(db, 'friendRequests', requestId));
    
    if (!requestDoc.exists()) {
      return { success: false, error: 'Lời mời không tồn tại' };
    }

    const { to } = requestDoc.data();

    if (to !== userId) {
      return { success: false, error: 'Không có quyền từ chối' };
    }

    await deleteDoc(doc(db, 'friendRequests', requestId));

    return { success: true, message: 'Đã từ chối lời mời' };
  } catch (error) {
    console.error('Reject friend request error:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Lấy danh sách bạn bè
 * @param {String} userId 
 * @returns {Object} - {success, friends: [{id, displayName, email, ...}]}
 */
export async function getFriends(userId) {
  try {
    const userDoc = await getDoc(doc(db, 'users', userId));
    
    if (!userDoc.exists()) {
      return { success: false, error: 'User không tồn tại', friends: [] };
    }

    const friendIds = userDoc.data().friends || [];
    
    if (friendIds.length === 0) {
      return { success: true, friends: [] };
    }

    // Lấy thông tin từng friend
    const friends = [];
    for (const friendId of friendIds) {
      const friendDoc = await getDoc(doc(db, 'users', friendId));
      if (friendDoc.exists()) {
        friends.push({
          id: friendId,
          ...friendDoc.data()
        });
      }
    }

    return { success: true, friends };
  } catch (error) {
    console.error('Get friends error:', error);
    return { success: false, error: error.message, friends: [] };
  }
}

/**
 * Xóa bạn bè
 * @param {String} userId 
 * @param {String} friendId 
 * @returns {Object}
 */
export async function removeFriend(userId, friendId) {
  try {
    // Xóa khỏi danh sách của cả 2
    await updateDoc(doc(db, 'users', userId), {
      friends: arrayRemove(friendId)
    });

    await updateDoc(doc(db, 'users', friendId), {
      friends: arrayRemove(userId)
    });

    return { success: true, message: 'Đã xóa bạn bè' };
  } catch (error) {
    console.error('Remove friend error:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Kiểm tra 2 user có phải bạn bè không
 * @param {String} userId1 
 * @param {String} userId2 
 * @returns {Boolean}
 */
export async function areFriends(userId1, userId2) {
  try {
    const user1Doc = await getDoc(doc(db, 'users', userId1));
    
    if (!user1Doc.exists()) return false;

    const friends = user1Doc.data().friends || [];
    return friends.includes(userId2);
  } catch (error) {
    console.error('Check friends error:', error);
    return false;
  }
}
