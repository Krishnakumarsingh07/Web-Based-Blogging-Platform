import React, { useEffect, useState } from 'react';
import axios from 'axios';
import MainLayout from '../layouts/MainLayout';
import PostCard from '../components/PostCard';
import { Sparkles, TrendingUp } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';

const Explore = () => {
  const navigate = useNavigate();
  const { token } = useSelector(state => state.auth);
  const [trendingPosts, setTrendingPosts] = useState([]);
  const [recentPosts, setRecentPosts] = useState([]);
  const [recommendedAuthors, setRecommendedAuthors] = useState([]);
  const [currentUserProfile, setCurrentUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);


  useEffect(() => {
    fetchExploreData();
    fetchCurrentUserProfile();
  }, []);

  const fetchCurrentUserProfile = async () => {
    try {
      const res = await axios.get('http://localhost:3000/api/users/me', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCurrentUserProfile(res.data);
    } catch (error) {
      console.error('Failed to fetch current user profile:', error);
    }
  };

  const fetchExploreData = async () => {
    setLoading(true);
    try {
      // Fetch trending posts
      const trendingRes = await axios.get('http://localhost:3000/api/posts?type=trending');
      setTrendingPosts(trendingRes.data);

      // Fetch recent posts
      const recentRes = await axios.get('http://localhost:3000/api/posts');
      setRecentPosts(recentRes.data);

      // Fetch recommended authors (Shuffle once here)
      const authorsRes = await axios.get('http://localhost:3000/api/users/list/all');
      const shuffled = authorsRes.data.sort(() => 0.5 - Math.random()).slice(0, 5);
      setRecommendedAuthors(shuffled);
    } catch (error) {
      console.error('Failed to fetch explore data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFollowAuthor = async (userId) => {
    try {
      // Optimistically update UI if we had a toggle mechanism, 
      // but here we'll just refetch the profile which is very fast
      await axios.post(`http://localhost:3000/api/users/${userId}/follow`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      // ONLY refetch the user profile to update follow status, DON'T refresh explore data
      fetchCurrentUserProfile();
    } catch (error) {
      console.error('Failed to follow author:', error);
    }
  };



  return (
    <MainLayout>
      <div className="py-8">
        {/* Hero Section */}
        <div className="mb-12 p-8 bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-2xl">
          <div className="flex items-center gap-3 mb-3">
            <TrendingUp size={28} />
            <span className="text-sm font-semibold uppercase tracking-wider">Explore</span>
          </div>
          <h1 className="text-4xl font-serif font-bold mb-2">Discover Great Stories</h1>
          <p className="text-slate-200 max-w-2xl">Find inspiring content from authors around the world</p>
        </div>

        {loading ? (
          <div className="py-20 text-center text-slate-400 animate-pulse">Loading content...</div>
        ) : (
          <>
            {/* Trending Section */}
            <div className="mb-16">
              <h2 className="text-2xl font-serif font-bold text-slate-900 mb-6 flex items-center gap-2">
                <Sparkles size={24} className="text-amber-500" />
                Trending Now
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {trendingPosts.slice(0, 4).map(post => (
                  <PostCard key={post._id} post={post} />
                ))}
              </div>
              {trendingPosts.length === 0 && (
                <p className="text-slate-500 text-center py-8">No trending posts yet</p>
              )}
            </div>



            {/* Recommended Authors */}
            <div className="mb-16">
              <h2 className="text-2xl font-serif font-bold text-slate-900 mb-6">Recommended Authors</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {recommendedAuthors.map(author => (
                  <div key={author._id || author.userId} className="p-4 border border-slate-100 rounded-lg hover:shadow-sm transition bg-slate-50">
                    <div className="flex items-start gap-3 mb-3">
                      {author.avatar ? (
                        <img 
                          src={author.avatar.startsWith('http') ? author.avatar : `http://localhost:3000${author.avatar.startsWith('/') ? '' : '/'}${author.avatar}`} 
                          alt={author.username} 
                          className="w-12 h-12 rounded-full object-cover" 
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-slate-800 text-white flex items-center justify-center font-bold">
                          {author.username?.[0]?.toUpperCase()}
                        </div>
                      )}
                      <div className="flex-1">
                        <h3 className="font-semibold text-slate-900">{author.username}</h3>
                        <p className="text-xs text-slate-500">{author.followers?.length || 0} followers</p>
                      </div>
                    </div>
                    <p className="text-sm text-slate-600 mb-3">{author.bio || 'Writer and storyteller'}</p>
                    {currentUserProfile?.following?.includes(author.userId) ? (
                      <button
                        onClick={() => handleFollowAuthor(author.userId)}
                        className="w-full py-2 text-sm font-medium rounded-full bg-slate-900 text-white hover:bg-slate-800 transition"
                      >
                        Following
                      </button>
                    ) : (
                      <button
                        onClick={() => handleFollowAuthor(author.userId)}
                        className="w-full py-2 text-sm font-medium rounded-full border border-slate-900 text-slate-900 hover:bg-slate-900 hover:text-white transition"
                      >
                        Follow
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Posts */}
            <div>
              <h2 className="text-2xl font-serif font-bold text-slate-900 mb-6">Recent Stories</h2>
              <div className="space-y-3">
                {recentPosts.map(post => (
                  <PostCard key={post._id} post={post} />
                ))}
              </div>
              {recentPosts.length === 0 && (
                <div className="py-20 text-center text-slate-400">
                  <Sparkles size={40} className="mx-auto mb-4 text-slate-300" />
                  <p>No stories published yet. Be the first!</p>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </MainLayout>
  );
};

export default Explore;
