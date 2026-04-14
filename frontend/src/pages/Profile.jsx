import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useSelector, useDispatch } from 'react-redux';
import { loginSuccess } from '../redux/authSlice';
import MainLayout from '../layouts/MainLayout';
import { User, Mail } from 'lucide-react';

const Profile = () => {
    const { userId: urlUserId } = useParams();
    const { user, token } = useSelector(state => state.auth);
    const dispatch = useDispatch();
    const navigate = useNavigate();
    
    // Simple logic: 
    // - If accessing /profile with no URL param, show logged-in user's profile (must be logged in)
    // - If accessing /profile/:userId, show that user's profile
    const isOwnProfile = !urlUserId;
    const userIdToFetch = urlUserId || user?.id || user?._id;
    
    const [profile, setProfile] = useState(null);
    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isFollowing, setIsFollowing] = useState(false);
    const [error, setError] = useState('');
    const [showEditModal, setShowEditModal] = useState(false);
    const [editBio, setEditBio] = useState('');
    const [editRole, setEditRole] = useState('Reader');

    useEffect(() => {
        const fetchData = async () => {
            // No user ID to load
            if (!userIdToFetch) {
                if (!token) {
                    setError('not-logged-in');
                    setLoading(false);
                    return;
                }
                setError('no-user');
                setLoading(false);
                return;
            }

            try {
                // For own profile, fetch from /me endpoint (has auto-create logic on backend)
                const endpoint = isOwnProfile 
                    ? 'http://localhost:3000/api/users/me' 
                    : `http://localhost:3000/api/users/${userIdToFetch}`;
                    
                const profileRes = await axios.get(endpoint, {
                    headers: token ? { Authorization: `Bearer ${token}` } : {}
                });
                
                setProfile(profileRes.data);
                setError('');
                
                // Check if following (only for other users)
                if (!isOwnProfile && token && user) {
                    setIsFollowing(profileRes.data.followers?.includes(user.id) || profileRes.data.followers?.includes(user._id) || false);
                }
                
                // Fetch user's posts
                try {
                    const postsRes = await axios.get(`http://localhost:3000/api/posts?authorId=${profileRes.data.userId}`, {
                        headers: token ? { Authorization: `Bearer ${token}` } : {}
                    });
                    setPosts(Array.isArray(postsRes.data) ? postsRes.data : []);
                } catch (postsError) {
                    console.error("Failed to fetch posts:", postsError);
                    setPosts([]);
                }
            } catch (error) {
                console.error("Failed to fetch profile:", error);
                setError('profile-not-found');
                setProfile(null);
            } finally {
                setLoading(false);
            }
        };
        
        fetchData();
    }, [userIdToFetch, user?.id, user?._id, token, isOwnProfile]);

    const handleFollow = async () => {
        if (!token) {
            alert('Please log in to follow users');
            return;
        }
        
        try {
            const res = await axios.post(`http://localhost:3000/api/users/${profile.userId}/follow`, {}, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setIsFollowing(res.data.followed);
            
            // Re-fetch profile to update follower count
            const profileRes = await axios.get(`http://localhost:3000/api/users/${profile.userId}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setProfile(profileRes.data);
        } catch(error) {
            console.error("Failed to follow", error);
        }
    };

    const openEditModal = () => {
        setEditBio(profile.bio || '');
        setEditRole(profile.role || 'Reader');
        setShowEditModal(true);
    };

    const handleSaveProfile = async () => {
        if (!token) return;
        try {
            const authRes = await axios.post(`http://localhost:3000/api/auth/update-role`, {
                role: editRole
            }, { headers: { Authorization: `Bearer ${token}` } });
            
            const { user: updatedUser, token: newToken } = authRes.data;

            const res = await axios.post(`http://localhost:3000/api/users/setup`, { 
                bio: editBio,
                role: editRole 
            }, {
                headers: { Authorization: `Bearer ${newToken}` }
            });
            
            setProfile(res.data);
            dispatch(loginSuccess({ user: updatedUser, token: newToken }));
            setShowEditModal(false);
        } catch (error) {
            console.error("Failed to update profile", error);
        }
    };

    if (loading) {
        return (
            <MainLayout>
                <div className="py-20 text-center">
                    <div className="animate-pulse">
                        <div className="w-32 h-32 rounded-full bg-slate-200 mx-auto mb-4"></div>
                        <div className="h-8 bg-slate-200 w-48 mx-auto mb-4 rounded"></div>
                        <div className="h-4 bg-slate-100 w-64 mx-auto mb-4 rounded"></div>
                    </div>
                </div>
            </MainLayout>
        );
    }

    if (error === 'not-logged-in') {
        return (
            <MainLayout>
                <div className="py-20 max-w-2xl mx-auto text-center">
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-8">
                        <User size={48} className="mx-auto mb-4 text-blue-600" />
                        <h1 className="text-3xl font-serif font-bold text-slate-900 mb-2">Sign In Required</h1>
                        <p className="text-slate-600 mb-6">Please log in to view your profile.</p>
                        <button 
                            onClick={() => navigate('/login')}
                            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-full font-medium transition"
                        >
                            Sign In
                        </button>
                    </div>
                </div>
            </MainLayout>
        );
    }

    if (!profile || error) {
        return (
            <MainLayout>
                <div className="py-20 max-w-2xl mx-auto text-center">
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-8">
                        <User size={48} className="mx-auto mb-4 text-amber-600" />
                        <h1 className="text-3xl font-serif font-bold text-slate-900 mb-2">Profile Not Found</h1>
                        <p className="text-slate-600 mb-6">The profile you're looking for doesn't exist.</p>
                        <button 
                            onClick={() => navigate('/')}
                            className="bg-slate-900 hover:bg-slate-800 text-white px-6 py-2 rounded-full font-medium transition"
                        >
                            Return Home
                        </button>
                    </div>
                </div>
            </MainLayout>
        );
    }

    const isCurrentUserProfile = user && profile && (user.id === profile.userId || user._id === profile.userId);

    return (
        <MainLayout>
             <div className="py-10 max-w-2xl mx-auto">
                 {/* Profile Header Card */}
                 <div className="border border-slate-100 rounded-xl p-8 mb-8 bg-gradient-to-br from-slate-50 to-white">
                     <div className="flex flex-col items-center text-center">
                         {/* Avatar */}
                         <div className="w-32 h-32 rounded-full overflow-hidden flex items-center justify-center font-bold text-5xl mb-6 shadow-lg bg-slate-100 flex-shrink-0 border-4 border-white">
                            {profile.avatar ? (
                                <img src={profile.avatar} alt={profile.username} className="w-full h-full object-cover" />
                            ) : (
                                <span className="bg-gradient-to-br from-slate-700 to-slate-900 text-white w-full h-full flex items-center justify-center">
                                    {profile.username?.[0]?.toUpperCase() || <User size={48}/>}
                                </span>
                            )}
                         </div>

                         {/* User Info */}
                         <h1 className="text-4xl font-serif font-black text-slate-900 mb-2">{profile.username}</h1>
                         
                         <div className="flex items-center gap-3 justify-center mb-2">
                             <span className="px-3 py-1 bg-blue-100 text-blue-800 text-xs font-bold uppercase rounded-full tracking-wide">
                                 {profile.role || 'Reader'}
                             </span>
                         </div>

                         {profile.email && (
                             <div className="flex items-center gap-2 text-slate-600 mb-4 justify-center">
                                 <Mail size={16} />
                                 <span className="text-sm">{profile.email}</span>
                             </div>
                         )}
                         
                         <p className="text-slate-600 mb-6 max-w-md">{profile.bio || 'No bio yet. This author prefers to let their work speak for itself.'}</p>
                         
                         
                         {/* Stats */}
                         <div className="flex gap-8 mb-8 w-full justify-center">
                            <div className="flex flex-col items-center">
                                <span className="text-2xl font-bold text-slate-900">{profile.followers?.length || 0}</span>
                                <span className="text-sm text-slate-600">Followers</span>
                            </div>
                            <div className="flex flex-col items-center">
                                <span className="text-2xl font-bold text-slate-900">{profile.following?.length || 0}</span>
                                <span className="text-sm text-slate-600">Following</span>
                            </div>
                            <div className="flex flex-col items-center">
                                <span className="text-2xl font-bold text-slate-900">{posts.length}</span>
                                <span className="text-sm text-slate-600">Posts</span>
                            </div>
                         </div>

                         {/* Action Buttons */}
                         <div className="flex gap-3">
                             {!isCurrentUserProfile && (
                                 <button 
                                    onClick={handleFollow}
                                    className={`px-8 py-2 rounded-full font-medium transition ${
                                        isFollowing 
                                        ? 'bg-slate-200 text-slate-900 hover:bg-slate-300' 
                                        : 'bg-slate-900 text-white hover:bg-slate-800'
                                    }`}
                                 >
                                     {isFollowing ? 'Following' : 'Follow'}
                                 </button>
                             )}
                             {isCurrentUserProfile && (
                                 <button onClick={openEditModal} className="px-8 py-2 border border-slate-300 text-slate-900 rounded-full font-medium hover:bg-slate-100 transition cursor-pointer">
                                     Edit Profile
                                 </button>
                             )}
                         </div>
                     </div>
                 </div>

                 {/* Posts Section */}
                 <div className="mt-12">
                     <h2 className="text-2xl font-serif font-bold text-slate-900 mb-6">Stories by {profile.username}</h2>
                     
                     {posts.length === 0 ? (
                         <div className="py-12 flex flex-col items-center justify-center bg-slate-50 rounded-xl border border-slate-100">
                             <div className="w-16 h-16 bg-white rounded-full shadow-sm flex items-center justify-center mb-4 text-slate-300">
                                 <User size={32} />
                             </div>
                             <p className="text-slate-600 text-center">
                                 {isCurrentUserProfile ? "You haven't published any stories yet." : `${profile.username} hasn't published any stories yet.`}
                             </p>
                             {isCurrentUserProfile && (
                                 <button 
                                     onClick={() => navigate('/write')}
                                     className="mt-4 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-full font-medium text-sm transition"
                                 >
                                     Write Your First Story
                                 </button>
                             )}
                         </div>
                     ) : (
                         <div className="space-y-4">
                             {posts.map(post => (
                                 <div 
                                     key={post._id} 
                                     onClick={() => navigate(`/post/${post._id}`)}
                                     className="p-5 border border-slate-100 rounded-lg hover:shadow-md hover:border-slate-200 transition cursor-pointer bg-white"
                                 >
                                     <h3 className="text-xl font-serif font-bold text-slate-900 mb-2">{post.title}</h3>
                                     <p className="text-slate-600 mb-3 line-clamp-2">{post.content?.replace(/<[^>]*>/g, '') || 'No content'}</p>
                                     <div className="flex items-center justify-between text-xs text-slate-500">
                                         <span>{new Date(post.createdAt).toLocaleDateString()}</span>
                                         <span>{Math.ceil((post.content?.split(' ').length || 100) / 225)} min read</span>
                                     </div>
                                 </div>
                             ))}
                         </div>
                     )}
                 </div>
             </div>

             {/* Edit Profile Modal */}
             {showEditModal && (
                 <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                     <div className="bg-white rounded-xl p-8 max-w-md w-full shadow-2xl">
                         <h2 className="text-2xl font-serif font-bold text-slate-900 mb-6">Edit Profile</h2>
                         
                         <div className="space-y-4">
                             <div>
                                 <label className="block text-sm font-medium text-slate-700 mb-1">Bio</label>
                                 <textarea 
                                     value={editBio}
                                     onChange={(e) => setEditBio(e.target.value)}
                                     rows={3}
                                     className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition resize-none"
                                     placeholder="Tell us a little about yourself..."
                                 ></textarea>
                             </div>
                             
                             <div>
                                 <label className="block text-sm font-medium text-slate-700 mb-2">Role</label>
                                 <div className="flex gap-4">
                                     <label className="flex items-center cursor-pointer">
                                         <input 
                                             type="radio" 
                                             value="Reader" 
                                             checked={editRole === 'Reader'}
                                             onChange={(e) => setEditRole(e.target.value)}
                                             className="mr-2 cursor-pointer text-blue-600 focus:ring-blue-500"
                                         />
                                         Reader
                                     </label>
                                     <label className="flex items-center cursor-pointer">
                                         <input 
                                             type="radio" 
                                             value="Author" 
                                             checked={editRole === 'Author'}
                                             onChange={(e) => setEditRole(e.target.value)}
                                             className="mr-2 cursor-pointer text-blue-600 focus:ring-blue-500"
                                         />
                                         Author
                                     </label>
                                 </div>
                             </div>
                         </div>
                         
                         <div className="mt-8 flex justify-end gap-3">
                             <button 
                                 onClick={() => setShowEditModal(false)}
                                 className="px-6 py-2 border border-slate-300 text-slate-700 rounded-full font-medium hover:bg-slate-50 transition"
                             >
                                 Cancel
                             </button>
                             <button 
                                 onClick={handleSaveProfile}
                                 className="px-6 py-2 bg-slate-900 text-white rounded-full font-medium hover:bg-slate-800 transition"
                             >
                                 Save Changes
                             </button>
                         </div>
                     </div>
                 </div>
             )}
        </MainLayout>
    );
};

export default Profile;
