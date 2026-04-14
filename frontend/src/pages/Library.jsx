import React, { useState, useEffect } from 'react';
import MainLayout from '../layouts/MainLayout';
import { Bookmark } from 'lucide-react';
import axios from 'axios';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';

const Library = () => {
  const navigate = useNavigate();
  const { token } = useSelector(state => state.auth);
  const [bookmarks, setBookmarks] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchLibraryData();
  }, [token]);

  const fetchLibraryData = async () => {
    setLoading(true);
    try {
      const res = await axios.get('http://localhost:3000/api/bookmarks', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setBookmarks(res.data);
    } catch (error) {
      console.error('Failed to fetch library data:', error);
    } finally {
      setLoading(false);
    }
  };

  const removeBookmark = async (postId) => {
    try {
      await axios.delete(`http://localhost:3000/api/bookmarks/${postId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setBookmarks(bookmarks.filter(b => b.postId !== postId));
    } catch (error) {
      console.error('Failed to remove bookmark:', error);
    }
  };



  return (
    <MainLayout>
      <div className="py-10 max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-8">
            <h1 className="text-4xl font-serif font-black text-slate-900 tracking-tight">Your library</h1>
        </div>
        
        <div className="border-b border-slate-100 mb-8 mt-4">
            <div className="pb-3 font-semibold text-slate-900 border-b-2 border-slate-900 w-fit">
              Saved
            </div>
        </div>

        {loading ? (
          <div className="py-16 text-center text-slate-400">Loading...</div>
        ) : (
          <>
            {bookmarks.length === 0 ? (
              <div className="py-16 flex flex-col items-center justify-center bg-slate-50 rounded-xl border border-slate-100">
                <div className="w-16 h-16 bg-white rounded-full shadow-sm flex items-center justify-center mb-4 text-slate-300">
                    <Bookmark size={32} />
                </div>
                <h3 className="text-xl font-bold font-serif text-slate-800 mb-2">Save your favorite stories.</h3>
                <p className="text-slate-500 text-center max-w-sm">Tap the bookmark icon on any story to save it to your reading list.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {bookmarks.map(bookmark => (
                  <div key={bookmark._id} className="p-4 border border-slate-100 rounded-lg hover:border-slate-200 hover:shadow-sm transition flex justify-between items-start">
                    <div className="flex-1 cursor-pointer" onClick={() => navigate(`/post/${bookmark.postId}`)}>
                      <h3 className="font-serif text-lg font-bold text-slate-900 mb-1 group-hover:underline">{bookmark.postTitle}</h3>
                      <p className="text-sm text-slate-600 mb-2">by {bookmark.postAuthorName}</p>
                      <p className="text-xs text-slate-400">Saved {new Date(bookmark.savedAt).toLocaleDateString()}</p>
                    </div>
                    <button
                      onClick={() => removeBookmark(bookmark.postId)}
                      className="text-slate-400 hover:text-red-600 transition ml-4"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}


      </div>
    </MainLayout>
  );
};

export default Library;
