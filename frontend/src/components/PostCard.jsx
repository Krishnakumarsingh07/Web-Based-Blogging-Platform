import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useSelector } from 'react-redux';
import { Heart, MessageSquare, Bookmark } from 'lucide-react';

// Utility to approximate reading time based on word count
const getReadingTime = (text) => {
  const wpm = 225;
  const words = text.trim().split(/\s+/).length;
  return Math.ceil(words / wpm);
};

const PostCard = ({ post }) => {
  const navigate = useNavigate();
  const { token } = useSelector(state => state.auth);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [bookmarking, setBookmarking] = useState(false);
  const [likes, setLikes] = useState(0);
  const [hasLiked, setHasLiked] = useState(false);
  const [liking, setLiking] = useState(false);

  useEffect(() => {
    const checkStatus = async () => {
      if (!post?._id) return;
      try {
        // Check bookmark
        if (token) {
          const bRes = await axios.get(`http://localhost:3000/api/bookmarks/${post._id}/check`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          setIsBookmarked(bRes.data.isBookmarked);
        }

        // Check likes - fetch real count always
        const lRes = await axios.get(`http://localhost:3000/api/likes/post/${post._id}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        });
        setLikes(lRes.data.count);
        setHasLiked(lRes.data.userHasLiked);
      } catch (error) {
        console.error('Failed to check post status:', error);
      }
    };
    checkStatus();
  }, [post?._id, token]);

  const stripHtml = (html) => {
    let tmp = document.createElement("DIV");
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || "";
  };
  const pureText = stripHtml(post.content || '');
  const handleLike = async (e) => {
    e.stopPropagation();
    if (!token) {
      alert('Please log in to like posts');
      return;
    }
    setLiking(true);
    try {
      const res = await axios.post(`http://localhost:3000/api/likes/post/${post._id}`, { 
        postAuthorId: post.authorId 
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setLikes(res.data.likeCount);
      setHasLiked(res.data.action === 'LIKE');
    } catch (error) {
      console.error('Failed to like post:', error);
    } finally {
      setLiking(false);
    }
  };

  const handleBookmark = async (e) => {
    e.stopPropagation();
    if (!token) {
      alert('Please log in to bookmark posts');
      return;
    }
    
    setBookmarking(true);
    try {
      if (isBookmarked) {
        await axios.delete(`http://localhost:3000/api/bookmarks/${post._id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
      } else {
        await axios.post('http://localhost:3000/api/bookmarks', {
          postId: post._id,
          postTitle: post.title,
          postAuthorName: post.authorName,
          postCoverImage: post.coverImage
        }, {
          headers: { Authorization: `Bearer ${token}` }
        });
      }
      setIsBookmarked(!isBookmarked);
    } catch(error) {
      console.error('Failed to bookmark post:', error);
      alert('Failed to bookmark post');
    } finally {
      setBookmarking(false);
    }
  };

  const [authorName, setAuthorName] = useState(post.authorName);

  // Fetch real username if placeholder
  useEffect(() => {
    const fetchUsername = async () => {
      if (!post?.authorId) return;
      if (!authorName.startsWith('user_')) return;
      try {
        const res = await axios.get(`http://localhost:3000/api/users/${post.authorId}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        });
        if (res.data && res.data.username) {
          setAuthorName(res.data.username);
        }
      } catch (e) {
        console.error('Failed to fetch username', e);
      }
    };
    fetchUsername();
  }, [post?.authorId, token]);
  const readTime = getReadingTime(pureText);

  return (
    <article className="border-b border-slate-100 py-8 group">
      <div className="flex items-center gap-3 mb-3">
        <div className="w-6 h-6 rounded-full bg-slate-800 text-white flex items-center justify-center text-xs font-bold">
           {authorName?.[0]?.toUpperCase()}
        </div>
        <span className="text-sm font-medium text-slate-800">{authorName}</span>
        <span className="text-slate-400 text-sm">·</span>
        <span className="text-sm text-slate-500">{new Date(post.createdAt).toLocaleDateString(undefined, {month: 'short', day: 'numeric'})}</span>
      </div>

      <div className="flex gap-6 cursor-pointer" onClick={() => navigate(`/post/${post._id}`)}>
        <div className="flex-1 w-full overflow-hidden">
          <h2 className="text-xl md:text-2xl font-bold font-serif text-slate-900 group-hover:underline line-clamp-2 leading-tight mb-2">
            {post.title}
          </h2>
          <p className="hidden text-slate-600 line-clamp-3 mb-4 leading-relaxed font-serif">
            {pureText}
          </p>
          <p className="block md:hidden text-slate-600 line-clamp-2 mb-4 leading-relaxed font-serif">
            {pureText}
          </p>
        </div>
        {post.coverImage && (
          <div className="w-24 md:w-40 flex-shrink-0">
             <img 
               src={post.coverImage.startsWith('http') ? post.coverImage : `http://localhost:3000${post.coverImage.startsWith('/') ? '' : '/'}${post.coverImage}`} 
               alt={post.title} 
               className="w-full h-24 md:h-28 object-cover rounded shadow-sm bg-slate-100" 
             />
          </div>
        )}
      </div>

      <div className="flex items-center justify-between mt-6">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 bg-slate-100 rounded-full px-3 py-1 text-xs font-medium text-slate-600">
             {post.tags && post.tags.length > 0 ? post.tags[0] : 'General'}
          </div>
          <span className="text-xs text-slate-500">{readTime} min read</span>
        </div>
        
        <div className="flex items-center gap-4 text-slate-400">
           <button 
             onClick={handleLike}
             disabled={liking}
             className={`flex items-center gap-1.5 transition ${hasLiked ? 'text-red-500' : 'hover:text-red-500'}`}
           >
             <Heart size={20} strokeWidth={1.5} fill={hasLiked ? 'currentColor' : 'none'} className={liking ? 'animate-pulse' : ''} />
             <span className="text-xs font-medium">{likes}</span>
           </button>
           <button 
             onClick={handleBookmark}
             disabled={bookmarking}
             className={`transition ${isBookmarked ? 'text-amber-500' : 'hover:text-amber-500'}`}
           >
             <Bookmark size={20} strokeWidth={1.5} fill={isBookmarked ? 'currentColor' : 'none'} />
           </button>
        </div>
      </div>
    </article>
  );
};

export default PostCard;
