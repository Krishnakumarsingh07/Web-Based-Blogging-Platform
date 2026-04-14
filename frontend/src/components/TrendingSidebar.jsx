import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

// Component to display a single trending post with real author name
const TrendingPostItem = ({ post, index, realLikes }) => {
  const [authorName, setAuthorName] = useState(post.authorName);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchAuthor = async () => {
      if (!authorName?.startsWith('user_')) return;
      try {
        const res = await axios.get(`http://localhost:3000/api/users/${post.authorId}`);
        if (res.data && res.data.username) setAuthorName(res.data.username);
      } catch (e) {
        console.error('Failed to fetch author name', e);
      }
    };
    fetchAuthor();
  }, [authorName, post.authorId]);

  return (
    <div className="group cursor-pointer flex items-start gap-4" onClick={() => navigate(`/post/${post._id}`)}>
      <span className="text-3xl font-black text-slate-200 mt-[-4px]">
        {String(index + 1).padStart(2, '0')}
      </span>
      <div className="flex-1">
        <div className="flex items-center gap-2 mb-1">
          <div className="w-5 h-5 rounded-full bg-slate-800 flex items-center justify-center text-white text-[10px] font-bold">
            {authorName?.[0]?.toUpperCase() || 'U'}
          </div>
          <span className="text-xs font-medium text-slate-700">{authorName}</span>
        </div>
        <h3 className="font-bold text-slate-900 leading-tight group-hover:underline line-clamp-2 mb-1">
          {post.title}
        </h3>
        <span className="text-[10px] uppercase font-bold text-slate-400">{realLikes} likes</span>
      </div>
    </div>
  );
};

const TrendingSidebar = () => {
  const [trending, setTrending] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTrending = async (isInitial = false) => {
      try {
        if (isInitial) setLoading(true);
        // 1. Get posts from post-service (initially sorted by DB likesCount)
        const res = await axios.get('http://localhost:3000/api/posts/search?type=trending');
        const posts = res.data;

        // 2. Fetch real counts for all posts in parallel
        const enrichedPosts = await Promise.all(
          posts.map(async (post) => {
            try {
              const likeRes = await axios.get(`http://localhost:3000/api/likes/post/${post._id}`);
              return { ...post, realLikes: likeRes.data.count || 0 };
            } catch (e) {
              return { ...post, realLikes: post.likesCount || 0 };
            }
          })
        );

        // 3. Re-sort in frontend to handle any sync lag between services
        enrichedPosts.sort((a, b) => b.realLikes - a.realLikes);
        
        setTrending(enrichedPosts);
      } catch (e) {
        console.error(e);
      } finally {
        if (isInitial) setLoading(false);
      }
    };

    fetchTrending(true);

    // Refresh every 10 seconds to show live ranking changes
    const interval = setInterval(() => fetchTrending(false), 10000);
    return () => clearInterval(interval);
  }, []);

  return (
    <aside className="w-80 flex-shrink-0 sticky top-16 h-[calc(100vh-4rem)] bg-slate-50 p-8 hidden xl:block border-l border-slate-200">
      <h2 className="font-bold text-slate-900 mb-6">Staff Picks & Trending</h2>
      <div className="flex flex-col gap-6 mb-10">
        {!loading && trending.map((post, index) => (
          <TrendingPostItem key={post._id} post={post} index={index} realLikes={post.realLikes} />
        ))}
        {loading && <div className="animate-pulse space-y-4">
            {[...Array(5)].map((_, i) => (
               <div key={i} className="h-20 bg-slate-100 rounded"></div>
            ))}
        </div>}
        {!loading && trending.length === 0 && <p className="text-sm text-slate-500">No trending posts yet.</p>}
      </div>
    </aside>
  );
};

export default TrendingSidebar;
