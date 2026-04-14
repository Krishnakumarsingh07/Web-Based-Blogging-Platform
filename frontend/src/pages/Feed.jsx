import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useLocation, useNavigate } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';
import PostCard from '../components/PostCard';
import { Sparkles, Hash } from 'lucide-react';
import { useSelector } from 'react-redux';

const Feed = ({ feedType = 'default' }) => {
  const [posts, setPosts] = useState([]);
  const [followingUsers, setFollowingUsers] = useState([]);
  const [suggestedUsers, setSuggestedUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [allUsers, setAllUsers] = useState([]);
  const [userProfile, setUserProfile] = useState(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { token, user } = useSelector(state => state.auth);

  const searchParams = new URLSearchParams(location.search);
  const tagQuery = searchParams.get('tag');
  const searchQuery = searchParams.get('q');

  // Determine which view we're on
  const isFollowing = location.pathname === '/following' || feedType === 'following';

  useEffect(() => {
    if (isFollowing) {
      fetchFollowingData();
    } else {
      fetchPosts();
    }
  }, [tagQuery, searchQuery, isFollowing, token]);

  const fetchUserProfile = async () => {
    try {
      const res = await axios.get(`http://localhost:3000/api/users/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUserProfile(res.data);
      return res.data;
    } catch (error) {
      console.error('Failed to fetch user profile:', error);
      return null;
    }
  };

  const fetchFollowingData = async () => {
    setLoading(true);
    try {
      // 1. Fetch people we follow
      const res = await axios.get('http://localhost:3000/api/users/following', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const currentFollowing = res.data;
      setFollowingUsers(currentFollowing);

      // 2. Fetch all to find suggestions
      const allRes = await axios.get('http://localhost:3000/api/users/list/all');
      const followingIds = currentFollowing.map(u => u.userId);
      const filtered = allRes.data.filter(u => 
        u.userId !== user?.id && !followingIds.includes(u.userId)
      ).sort(() => 0.5 - Math.random()).slice(0, 3);
      
      setSuggestedUsers(filtered);
    } catch (error) {
      console.error('Failed to fetch following data:', error);
      setFollowingUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchPosts = async () => {
    setLoading(true);
    try {
      let endpoint = 'http://localhost:3000/api/posts/search?';
      
      if (tagQuery) {
        endpoint += `tag=${tagQuery}&`;
      } else if (searchQuery) {
        endpoint += `q=${searchQuery}&`;
      }

      const res = await axios.get(endpoint, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      setPosts(res.data);
    } catch (error) {
      console.error('Failed to fetch posts:', error);
      setPosts([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <MainLayout>
      <div className="py-2 mb-6 border-b border-slate-100 pb-6">
        {tagQuery ? (
           <h1 className="text-3xl font-bold font-serif flex items-center gap-3">
             <div className="p-3 bg-slate-100 rounded-full"><Hash size={24} className="text-slate-600"/></div>
             {tagQuery}
           </h1>
        ) : searchQuery ? (
           <h1 className="text-3xl font-bold font-serif text-slate-800">
             Results for <span className="text-slate-400">"{searchQuery}"</span>
           </h1>
        ) : (
           <div className="flex gap-8">
              <button 
                onClick={() => navigate('/')}
                className={`pb-3 font-semibold transition ${!isFollowing ? 'text-slate-900 border-b border-slate-900' : 'text-slate-500 hover:text-slate-900'}`}
              >
                For you
              </button>
              <button 
                onClick={() => navigate('/following')}
                className={`pb-3 font-semibold transition ${isFollowing ? 'text-slate-900 border-b border-slate-900' : 'text-slate-500 hover:text-slate-900'}`}
              >
                Following
              </button>
           </div>
        )}
      </div>

      <div className="space-y-4">
        {loading ? (
           <div className="py-10 text-center text-slate-400 font-medium animate-pulse">Loading...</div>
        ) : isFollowing ? (
           <>
             {followingUsers.length > 0 ? (
                followingUsers.map(u => (
                  <div key={u.userId} className="flex items-center justify-between p-4 border border-slate-100 rounded-xl hover:bg-slate-50 transition group">
                    <div className="flex items-center gap-4 cursor-pointer" onClick={() => navigate(`/profile/${u.userId}`)}>
                       <img 
                          src={u.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${u.username}`} 
                          alt={u.username} 
                          className="w-12 h-12 rounded-full object-cover"
                       />
                       <div>
                          <h4 className="font-bold text-slate-900 group-hover:underline">{u.username}</h4>
                          <p className="text-sm text-slate-500 line-clamp-1">{u.bio || 'Storyteller on Bloggs'}</p>
                       </div>
                    </div>
                    <button 
                      onClick={async () => {
                         try {
                           await axios.post(`http://localhost:3000/api/users/${u.userId}/follow`, {}, {
                             headers: { Authorization: `Bearer ${token}` }
                           });
                           fetchFollowingData();
                         } catch (e) { console.error(e) }
                      }}
                      className="px-4 py-1.5 rounded-full border border-slate-900 text-sm font-medium hover:bg-slate-900 hover:text-white transition"
                    >
                      Unfollow
                    </button>
                  </div>
                ))
             ) : (
                <div className="py-10 text-center flex flex-col items-center justify-center bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
                  <p className="text-slate-500 font-medium">You're not following anyone yet</p>
                </div>
             )}

             {/* Suggested Users Section */}
             {suggestedUsers.length > 0 && (
                <div className="mt-12">
                   <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                      <Sparkles size={20} className="text-amber-500" />
                      Suggested for you
                   </h3>
                   <div className="space-y-3">
                      {suggestedUsers.map(u => (
                        <div key={u.userId} className="flex items-center justify-between p-4 bg-slate-50 border border-slate-100 rounded-xl hover:shadow-sm transition">
                           <div className="flex items-center gap-4 cursor-pointer" onClick={() => navigate(`/profile/${u.userId}`)}>
                              <img 
                                 src={u.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${u.username}`} 
                                 alt={u.username} 
                                 className="w-10 h-10 rounded-full object-cover"
                              />
                              <div>
                                 <h4 className="font-semibold text-slate-900 text-sm hover:underline">{u.username}</h4>
                                 <p className="text-xs text-slate-500 line-clamp-1">{u.bio || 'Suggested author'}</p>
                              </div>
                           </div>
                           <button 
                             onClick={async () => {
                                try {
                                  await axios.post(`http://localhost:3000/api/users/${u.userId}/follow`, {}, {
                                    headers: { Authorization: `Bearer ${token}` }
                                  });
                                  fetchFollowingData();
                                } catch (e) { console.error(e) }
                             }}
                             className="px-4 py-1.5 rounded-full bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 transition"
                           >
                             Follow
                           </button>
                        </div>
                      ))}
                   </div>
                </div>
             )}
           </>
        ) : posts.length > 0 ? (
           posts.map(post => (
             <PostCard key={post._id} post={post} />
           ))
        ) : (
           <div className="py-20 text-center flex flex-col items-center justify-center">
             <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4 text-slate-300">
                <Sparkles size={32} />
             </div>
             <p className="text-slate-500 font-medium text-lg">No stories found.</p>
           </div>
        )}
      </div>
    </MainLayout>
  );
};

export default Feed;
