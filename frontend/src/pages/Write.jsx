import React, { useState, useRef, useEffect } from 'react';
import { useSelector } from 'react-redux';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Upload, Plus, Image as ImageIcon, X } from 'lucide-react';

const Write = () => {
    const { user, token } = useSelector(state => state.auth);
    const [title, setTitle] = useState('');
    const [coverImage, setCoverImage] = useState(null);
    const [previewImg, setPreviewImg] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [publishError, setPublishError] = useState('');
    const navigate = useNavigate();

    const editorRef = useRef(null);
    const titleRef = useRef(null);

    // Redirect non-authors
    useEffect(() => {
        if (user && user.role !== 'Author') {
            navigate('/');
        }
    }, [user, navigate]);

    // Auto-resize title textarea
    useEffect(() => {
        if (titleRef.current) {
            titleRef.current.style.height = 'auto';
            titleRef.current.style.height = Math.min(titleRef.current.scrollHeight, 200) + 'px';
        }
    }, [title]);

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        setCoverImage(file);
        setPreviewImg(URL.createObjectURL(file));
    };

    const removeCoverImage = () => {
        setCoverImage(null);
        setPreviewImg(null);
    };

    const handlePublish = async () => {
        if (!title.trim()) {
            setPublishError('Please provide a title');
            return;
        }
        if (!editorRef.current || !editorRef.current.innerHTML.trim() || editorRef.current.innerHTML === '<br>') {
            setPublishError('Story cannot be empty');
            return;
        }
        
        setPublishError('');
        setUploading(true);
        let imageUrl = null;

        try {
            if (coverImage) {
                const formData = new FormData();
                formData.append('image', coverImage);
                const uploadRes = await axios.post('http://localhost:3000/api/upload', formData, {
                    headers: { 'Content-Type': 'multipart/form-data', Authorization: `Bearer ${token}` }
                });
                imageUrl = uploadRes.data.url;
            }

            const postData = {
                title,
                content: editorRef.current.innerHTML,
                coverImage: imageUrl,
                tags: ['story', 'blog'],
                status: 'published'
            };

            const res = await axios.post('http://localhost:3000/api/posts', postData, {
                headers: { Authorization: `Bearer ${token}` }
            });

            navigate(`/post/${res.data._id}`);

        } catch (error) {
            console.error('Failed to publish', error);
            setPublishError(error.response?.data?.message || 'Failed to publish post');
        } finally {
            setUploading(false);
        }
    };

    const formatText = (command, value = null) => {
        document.execCommand(command, false, value);
        editorRef.current.focus();
    };

    return (
        <div className="min-h-screen bg-white flex flex-col">
            {/* Top Bar */}
            <div className="bg-white border-b border-slate-100 sticky top-0 z-40">
                <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <span onClick={() => navigate('/')} className="font-serif font-black text-2xl tracking-tighter cursor-pointer text-slate-900 hover:opacity-80 transition">
                            Bloggs.
                        </span>
                        <span className="text-slate-400 text-sm hidden sm:inline">Draft in {user?.username}</span>
                    </div>
                    <div className="flex items-center gap-4">
                         <button 
                             onClick={handlePublish}
                             disabled={uploading}
                             className="bg-green-600 text-white rounded-full px-4 py-1.5 text-sm font-medium hover:bg-green-700 transition disabled:opacity-50"
                         >
                            {uploading ? 'Publishing...' : 'Publish'}
                         </button>
                         <button 
                             onClick={() => navigate('/profile')}
                             className="w-8 h-8 rounded-full bg-slate-800 text-white flex items-center justify-center font-bold text-xs cursor-pointer hover:ring-2 hover:ring-slate-300 transition"
                         >
                              {user?.username?.[0]?.toUpperCase()}
                         </button>
                    </div>
                </div>
            </div>

            {/* Main Content Area */}
            <main className="flex-1 overflow-y-auto">
                <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 1">
                    {publishError && (
                        <div className="mb-6 p-3 bg-red-50 text-red-600 rounded-md text-sm border border-red-100 flex items-center justify-between">
                            {publishError}
                            <button onClick={() => setPublishError('')} className="font-bold hover:text-red-700">&times;</button>
                        </div>
                    )}

                    {/* Cover Image Section - Full width, responsive */}
                    {previewImg && (
                        <div className="relative mb-8 group rounded-lg overflow-hidden max-h-96">
                            <img src={previewImg} alt="Cover" className="w-full h-auto object-cover max-h-96" />
                            <button 
                                onClick={removeCoverImage}
                                className="absolute top-3 right-3 p-1 bg-black/50 hover:bg-black/70 rounded-full text-white transition"
                            >
                                <X size={20} />
                            </button>
                        </div>
                    )}

                    {/* Add Cover Button */}
                    {!previewImg && (
                        <div className="mb-8">
                            <label className="inline-flex items-center gap-2 text-slate-400 cursor-pointer hover:text-slate-600 transition p-4 border-2 border-dashed border-slate-200 rounded-lg">
                                <ImageIcon size={32} className="font-light" strokeWidth={1.5} />
                                <div>
                                    <span className="text-lg font-serif block">Add cover image</span>
                                    <span className="text-xs text-slate-300">Optional - makes your story stand out</span>
                                </div>
                                <input type="file" className="hidden" accept="image/*" onChange={handleImageChange} />
                            </label>
                        </div>
                    )}

                    {/* Title - stays visible with truncation */}
                    <div className="mb-4">
                        <textarea 
                            ref={titleRef}
                            placeholder="Title" 
                            className="text-4xl sm:text-5xl font-serif font-bold text-slate-900 outline-none bg-transparent placeholder-slate-300 w-full resize-none leading-snug"
                            value={title}
                            onChange={e => setTitle(e.target.value)}
                            rows={1}
                            maxLength={200}
                        />
                        <p className="text-xs text-slate-400 mt-1">{title.length}/200</p>
                    </div>

                    {/* Post Body Editor */}
                    <div className="relative mt-8">
                        {/* Formatting Toolbar */}
                        <div className="mb-4 flex gap-2 p-3 bg-slate-50 rounded-lg border border-slate-100 overflow-x-auto">
                            <button 
                                onClick={() => formatText('bold')}
                                title="Bold (Ctrl+B)"
                                className="px-3 py-1.5 text-sm font-bold bg-white border border-slate-200 rounded hover:border-slate-400 transition"
                            >
                                B
                            </button>
                            <button 
                                onClick={() => formatText('italic')}
                                title="Italic (Ctrl+I)"
                                className="px-3 py-1.5 text-sm italic bg-white border border-slate-200 rounded hover:border-slate-400 transition"
                            >
                                I
                            </button>
                            <button 
                                onClick={() => formatText('underline')}
                                title="Underline (Ctrl+U)"
                                className="px-3 py-1.5 text-sm underline bg-white border border-slate-200 rounded hover:border-slate-400 transition"
                            >
                                U
                            </button>
                            <div className="w-px bg-slate-200"></div>
                            <button 
                                onClick={() => formatText('insertUnorderedList')}
                                title="Bullet List"
                                className="px-3 py-1.5 text-sm bg-white border border-slate-200 rounded hover:border-slate-400 transition"
                            >
                                • List
                            </button>
                            <button 
                                onClick={() => formatText('createLink', prompt('Enter URL:'))}
                                title="Link"
                                className="px-3 py-1.5 text-sm bg-white border border-slate-200 rounded hover:border-slate-400 transition"
                            >
                                Link
                            </button>
                        </div>
                        
                        {/* Content Editor */}
                        <div 
                            ref={editorRef}
                            contentEditable
                            suppressContentEditableWarning
                            className="border border-slate-200 rounded-lg p-6 font-serif text-lg sm:text-xl leading-relaxed text-slate-800 focus:outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100 empty:before:content-[attr(data-placeholder)] empty:before:text-slate-300 min-h-[400px]"
                            data-placeholder="Tell your story..."
                        />
                    </div>

                    <div className="my-8 p-4 bg-slate-50 rounded-lg border border-slate-100">
                        <h3 className="font-semibold text-slate-900 mb-2">Publishing Tips:</h3>
                        <ul className="text-sm text-slate-600 space-y-1">
                            <li>• Write a compelling title that captures your story</li>
                            <li>• Use clear formatting with bold and lists for readability</li>
                            <li>• Add a cover image to increase engagement</li>
                            <li>• Proofread before publishing</li>
                        </ul>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default Write;
