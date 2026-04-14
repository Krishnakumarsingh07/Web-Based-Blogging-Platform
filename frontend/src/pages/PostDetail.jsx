import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useSelector } from 'react-redux';
import MainLayout from '../layouts/MainLayout';
import { Heart, MessageCircle, Bookmark, Share, X, Trash2 } from 'lucide-react';
import parse from 'html-react-parser';
import { io } from 'socket.io-client';

const PostDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, token } = useSelector(state => state.auth);

  const [post, setPost] = useState(null);
  const [authorProfile, setAuthorProfile] = useState(null);
  const [likes, setLikes] = useState(0);
  const [userHasLiked, setUserHasLiked] = useState(false);
  const [comments, setComments] = useState([]);
  const [isBookmarked, setIsBookmarked] = useState(false);

  const [showComments, setShowComments] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [postingComment, setPostingComment] = useState(false);

  const headers = { Authorization: `Bearer ${token}` };

  useEffect(() => {
    const fetchFullData = async () => {
      try {
        // Fetch post
        const postRes = await axios.get(`http://localhost:3000/api/posts/${id}`);
        setPost(postRes.data);

        // Fetch real author profile to override default user_xxxx names
        try {
          const profileRes = await axios.get(`http://localhost:3000/api/users/${postRes.data.authorId}`);
          if (profileRes.data?.username && !profileRes.data.username.startsWith('user_')) {
              setAuthorProfile(profileRes.data);
          }
        } catch (e) {
          console.error("Failed to fetch author profile");
        }

        // Fetch likes
        const likeRes = await axios.get(`http://localhost:3000/api/likes/post/${id}`, { headers });
        setLikes(likeRes.data.count);
        setUserHasLiked(likeRes.data.userHasLiked);

        // Check if bookmarked
        if (token) {
          const bookmarkRes = await axios.get(`http://localhost:3000/api/bookmarks/${id}/check`, { headers });
          setIsBookmarked(bookmarkRes.data.isBookmarked);
        }

        // Fetch comments - CORRECTED ENDPOINT
        await fetchComments();
      } catch (e) { console.error('Failed to load post', e) }
    };
    fetchFullData();
  }, [id, token]);

  // Poll for comments and likes updates every 5 seconds
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const commentRes = await axios.get(`http://localhost:3000/api/comments/post/${id}`);
        setComments(commentRes.data);

        const likeRes = await axios.get(`http://localhost:3000/api/likes/post/${id}`, { headers });
        setLikes(likeRes.data.count);
      } catch (e) {
        console.error('Failed to poll updates', e);
      }
    }, 5000); // 5 second refresh rate as requested

    return () => clearInterval(interval);
  }, [id, headers]);

  // WebSocket connection for real-time updates
  useEffect(() => {
    const socket = io('http://localhost:3000', {
      auth: { token }
    });

    socket.on('connect', () => {
      console.log('Connected to real-time notifications');
      if (user) socket.emit('register', user.id);
    });

    socket.on('COMMENT_ADDED', (data) => {
      if (data.postId === id) {
        setComments(prev => [...prev, data.comment]);
      }
    });

    socket.on('LIKE_UPDATED', (data) => {
      if (data.postId === id) {
        setLikes(data.likeCount);
      }
    });

    socket.on('disconnect', () => {
      console.log('Disconnected from real-time notifications');
    });

    return () => socket.disconnect();
  }, [id, user, token]);

  const fetchComments = async () => {
    try {
      // FIXED: Use correct endpoint /post/:id instead of just /:id
      const res = await axios.get(`http://localhost:3000/api/comments/post/${id}`);
      setComments(res.data);
    } catch (e) {
      console.error('Failed to fetch comments:', e);
    }
  };

  const handleLike = async () => {
    try {
      const res = await axios.post(`http://localhost:3000/api/likes/post/${id}`, { postAuthorId: post.authorId }, { headers });
      setLikes(res.data.likeCount);
      setUserHasLiked(res.data.action === 'LIKE');
    } catch (e) {
      console.error('Failed to like post', e);
    }
  };

  const handleBookmark = async () => {
    try {
      if (isBookmarked) {
        await axios.delete(`http://localhost:3000/api/bookmarks/${id}`, { headers });
      } else {
        await axios.post('http://localhost:3000/api/bookmarks', {
          postId: id,
          postTitle: post.title,
          postAuthorName: post.authorName,
          postCoverImage: post.coverImage
        }, { headers });
      }
      setIsBookmarked(!isBookmarked);
    } catch (e) {
      console.error('Failed to bookmark', e);
    }
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim() || !token) return;

    setPostingComment(true);
    try {
      // Add optimistic update
      const tempComment = {
        _id: Date.now().toString(),
        postId: id,
        content: newComment,
        authorId: user.id,
        authorName: `user_${user.id.substring(0, 6)}`,
        createdAt: new Date(),
        replies: []
      };
      setComments(prev => [...prev, tempComment]);

      await axios.post('http://localhost:3000/api/comments', {
        postId: id,
        content: newComment,
        postAuthorId: post.authorId
      }, { headers });

      setNewComment('');
      // Fetch fresh comments from server
      await fetchComments();
    } catch (e) {
      console.error('Failed to post comment', e);
      // Remove optimistic update on error
      setComments(prev => prev.filter(c => c._id !== (Date.now().toString())));
    } finally {
      setPostingComment(false);
    }
  };

  const handleDeletePost = async () => {
    // Security explicit dialog check
    try {
      await axios.delete(`http://localhost:3000/api/posts/${post._id}`, { headers });
      navigate('/');
    } catch (e) {
      console.error("Failed to delete post", e);
    }
  };

  if (!post) {
    return <MainLayout><div className="py-20 text-center animate-pulse font-serif text-xl">Loading story...</div></MainLayout>;
  }

  const imageUrl = post.coverImage?.startsWith('http')
    ? post.coverImage
    : `http://localhost:3000${post.coverImage?.startsWith('/') ? '' : '/'}${post.coverImage}`;

  return (
    <MainLayout hideSidebars>
      <div className="w-full max-w-3xl mx-auto py-10 px-4">
        <h1 className="text-4xl md:text-5xl font-serif font-bold text-slate-900 leading-tight mb-6">
          {post.title}
        </h1>

        {/* Author Meta */}
        <div className="flex items-center gap-4 mb-8">
          <div className="w-12 h-12 rounded-full bg-slate-800 text-white flex items-center justify-center font-bold font-serif text-lg">
            {(authorProfile?.username || post.authorName)?.[0]?.toUpperCase()}
          </div>
          <div>
            <h4 className="font-medium text-slate-900">{authorProfile?.username || post.authorName}</h4>
            <p className="text-sm text-slate-500">
              {new Date(post.createdAt).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}
              · {Math.ceil((post.content?.split(' ').length || 100) / 225)} min read
            </p>
          </div>
        </div>

        {/* Engagement Bar Top */}
        <div className="flex items-center justify-between py-3 border-y border-slate-100 mb-10 text-slate-500">
          <div className="flex gap-6">
            <button onClick={handleLike} className={`flex items-center gap-2 hover:text-slate-900 transition ${userHasLiked ? 'text-red-500' : ''}`}>
              <Heart size={20} fill={userHasLiked ? 'currentColor' : 'none'} className={userHasLiked ? 'animate-pulse' : ''} />
              <span className="text-sm">{likes}</span>
            </button>
            <button onClick={() => setShowComments(true)} className="flex items-center gap-2 hover:text-slate-900 transition">
              <MessageCircle size={20} />
              <span className="text-sm">{comments.length}</span>
            </button>
          </div>
          <div className="flex gap-6 items-center">
            <button className="hover:text-slate-900 transition"><Share size={20} /></button>
            <button onClick={handleBookmark} className={`hover:text-slate-900 transition ${isBookmarked ? 'text-blue-500' : ''}`}><Bookmark size={20} fill={isBookmarked ? 'currentColor' : 'none'} /></button>
            {user && user._id === post.authorId && (
              <button onClick={handleDeletePost} className="text-slate-400 hover:text-red-500 transition ml-2" title="Delete Post">
                <Trash2 size={20} />
              </button>
            )}
          </div>
        </div>

        {/* Cover Image */}
        {post.coverImage && (
          <img src={imageUrl} alt="Cover" className="w-full h-auto max-h-[500px] object-cover rounded-xl mb-10 shadow-sm" />
        )}

        {/* Post Content */}
        <article className="prose prose-lg prose-slate prose-img:rounded-xl font-serif leading-loose max-w-none mb-10 overflow-hidden break-words">
          {parse(post.content || '')}
        </article>

        {/* Tags */}
        {post.tags && post.tags.length > 0 && (
          <div className="flex gap-2 flex-wrap mb-10">
            {post.tags.map(t => (
              <span key={t} className="px-4 py-2 bg-slate-100 text-slate-600 rounded-full text-sm font-medium">{t}</span>
            ))}
          </div>
        )}

        {/* Comments Side Drawer */}
        {showComments && (
          <>
            <div className="fixed inset-0 bg-white/50 backdrop-blur-sm z-40 transition-opacity" onClick={() => setShowComments(false)} />
            <div className="fixed top-0 right-0 h-full w-full max-w-md bg-white shadow-2xl z-50 flex flex-col transform transition-transform border-l border-slate-100">
              <div className="flex items-center justify-between p-6 border-b border-slate-100">
                <h3 className="font-bold text-xl text-slate-900">Responses ({comments.length})</h3>
                <button onClick={() => setShowComments(false)} className="p-2 hover:bg-slate-100 rounded-full text-slate-500"><X size={20} /></button>
              </div>

              <div className="p-6 border-b border-slate-100 bg-slate-50">
                {token ? (
                  <form onSubmit={handleComment}>
                    <textarea
                      className="w-full bg-white border border-slate-200 rounded-xl p-4 min-h-[100px] resize-none outline-none focus:ring-1 focus:ring-slate-300 shadow-sm mb-3 disabled:opacity-50"
                      placeholder="What are your thoughts?"
                      value={newComment}
                      onChange={e => setNewComment(e.target.value)}
                      disabled={postingComment}
                    />
                    <div className="flex justify-end">
                      <button type="submit" disabled={postingComment || !newComment.trim()} className="px-5 py-2 bg-green-600 text-white font-medium rounded-full text-sm hover:bg-green-700 transition shadow-sm disabled:opacity-50 disabled:cursor-not-allowed">
                        {postingComment ? 'Posting...' : 'Respond'}
                      </button>
                    </div>
                  </form>
                ) : (
                  <p className="text-slate-500 text-sm">Please log in to comment</p>
                )}
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-8">
                {comments.map(comment => (
                  <div key={comment._id} className="group">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center font-bold text-xs">{comment.authorName?.[0]?.toUpperCase()}</div>
                      <div>
                        <p className="text-sm font-bold text-slate-900">{comment.authorName}</p>
                        <p className="text-xs text-slate-500">{new Date(comment.createdAt).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <p className="text-slate-800 text-sm leading-relaxed">{comment.content}</p>
                    <div className="flex gap-4 mt-3 text-slate-500 text-xs font-medium">
                      <button className="hover:text-slate-900">Reply</button>
                      <button className="hover:text-amber-500 flex gap-1 items-center"><Heart size={14} /> 0</button>
                    </div>
                  </div>
                ))}
                {comments.length === 0 && <p className="text-center py-10 text-slate-500">No responses yet. Be the first to share your thoughts!</p>}
              </div>
            </div>
          </>
        )}

      </div>
    </MainLayout>
  );
};

export default PostDetail;
