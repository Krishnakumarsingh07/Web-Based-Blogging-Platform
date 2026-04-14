import React, { useState, useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../redux/authSlice';
import { LogOut, PenSquare, Bell, Search, User, Library as LibraryIcon } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';

const NotificationItem = ({ notif }) => {
  const [message, setMessage] = useState(notif.message);

  useEffect(() => {
    const fetchActor = async () => {
      if (notif.actorName?.startsWith('user_')) {
        try {
          const res = await axios.get(`http://localhost:3000/api/users/${notif.actorId}`);
          if (res.data?.username && !res.data.username.startsWith('user_')) {
            setMessage(notif.message.replace(notif.actorName, res.data.username));
          }
        } catch (e) {
          console.error('Failed to fetch real actor name', e);
        }
      }
    };
    fetchActor();
  }, [notif]);

  return (
    <div className={`px-4 py-3 border-b border-slate-50 text-sm ${!notif.read ? 'bg-slate-50/50' : ''}`}>
      <p className="text-slate-800">{message}</p>
      <p className="text-xs text-slate-400 mt-1">{new Date(notif.createdAt).toLocaleDateString()}</p>
    </div>
  );
};

const Navbar = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user, token } = useSelector(state => state.auth);
  const [query, setQuery] = useState('');
  
  const [notifications, setNotifications] = useState([]);
  const [showNotifs, setShowNotifs] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const profileMenuRef = useRef(null);
  const notifMenuRef = useRef(null);

  useEffect(() => {
    const fetchNotifs = async () => {
      if(!token) return;
      try {
        const res = await axios.get('http://localhost:3000/api/notifications', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setNotifications(res.data);
      } catch (e) {
         console.error('Failed to load notifications', e);
      }
    };
    fetchNotifs();
  }, [token]);

  // Close menus when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setShowProfileMenu(false);
      }
      if (notifMenuRef.current && !notifMenuRef.current.contains(e.target)) {
        setShowNotifs(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (query.trim()) {
       navigate(`/?q=${encodeURIComponent(query)}`);
    } else {
       navigate(`/`);
    }
  };

  const handleLogout = () => {
    dispatch(logout());
    setShowProfileMenu(false);
    navigate('/login');
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <nav className="bg-white border-b border-slate-100 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <div onClick={() => navigate('/')} className="flex items-center gap-2 text-slate-900 font-serif font-black text-2xl tracking-tighter cursor-pointer hover:opacity-80 transition">
            Bloggs.
          </div>
          <form onSubmit={handleSearch} className="hidden md:flex items-center relative text-slate-600 focus-within:text-slate-900">
            <Search className="absolute left-3 w-4 h-4" />
            <input 
              type="text" 
              placeholder="Search" 
              value={query}
              onChange={e => setQuery(e.target.value)}
              className="bg-slate-50 appearance-none rounded-full py-2 pl-10 pr-4 outline-none w-64 focus:bg-white focus:ring-1 focus:ring-slate-300 transition-all font-sans text-sm"
            />
          </form>
        </div>
        
        <div className="flex items-center gap-6 text-slate-600">
          {user?.role === 'Author' && (
            <Link to="/write" className="flex items-center gap-2 hover:text-slate-900 transition font-medium text-sm">
              <PenSquare size={20} />
              <span className="hidden md:inline">Write</span>
            </Link>
          )}
          
          {/* Notifications */}
          <div className="relative" ref={notifMenuRef}>
            <button onClick={() => setShowNotifs(!showNotifs)} className="hover:text-slate-900 transition relative p-2">
              <Bell size={20} />
              {unreadCount > 0 && <span className="absolute top-0 right-0 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white"></span>}
            </button>
            
            {showNotifs && (
              <div className="absolute top-full right-0 mt-2 w-80 bg-white border border-slate-100 shadow-xl rounded-xl overflow-hidden py-2 max-h-96 z-50">
                 <div className="px-4 py-2 border-b border-slate-100 mb-2">
                    <p className="font-bold text-slate-900">Notifications</p>
                 </div>
                 <div className="overflow-y-auto">
                   {notifications.length === 0 ? (
                     <p className="text-sm text-slate-500 px-4 py-4 text-center">You're all caught up.</p>
                   ) : (
                     notifications.map(n => (
                       <NotificationItem key={n._id} notif={n} />
                     ))
                   )}
                 </div>
              </div>
            )}
          </div>

          {/* Profile Dropdown */}
          <div className="relative" ref={profileMenuRef}>
            <button 
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              className="w-8 h-8 rounded-full bg-slate-800 text-white flex items-center justify-center font-bold text-xs ring-2 ring-transparent hover:ring-slate-300 transition cursor-pointer"
            >
              {user?.username?.[0]?.toUpperCase()}
            </button>
            
            {showProfileMenu && (
              <div className="absolute top-full right-0 mt-2 w-48 bg-white border border-slate-100 shadow-xl rounded-xl overflow-hidden py-2 z-50">
                 <div className="px-4 py-2 border-b border-slate-100 mb-2 whitespace-nowrap">
                    <p className="font-bold text-slate-900 truncate">{user?.username}</p>
                    <p className="text-xs text-slate-500 truncate">{user?.email}</p>
                 </div>
                 
                 <Link to="/profile" onClick={() => setShowProfileMenu(false)} className="px-4 py-2 text-left text-sm hover:bg-slate-50 flex items-center gap-3 text-slate-700 transition">
                   <User size={16}/> <span>Profile</span>
                 </Link>
                 
                 <Link to="/library" onClick={() => setShowProfileMenu(false)} className="px-4 py-2 text-left text-sm hover:bg-slate-50 flex items-center gap-3 text-slate-700 transition">
                   <LibraryIcon size={16}/> <span>Library</span>
                 </Link>
                 
                 <Link to="/explore" onClick={() => setShowProfileMenu(false)} className="px-4 py-2 text-left text-sm hover:bg-slate-50 flex items-center gap-3 text-slate-700 transition">
                   <LibraryIcon size={16}/> <span>Explore</span>
                 </Link>



                 <button 
                   onClick={handleLogout}
                   className="w-full px-4 py-2 text-left text-sm hover:bg-red-50 flex items-center gap-3 text-red-600 border-t border-slate-100 mt-2 pt-2 transition"
                 >
                   <LogOut size={16}/> <span>Sign out</span>
                 </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
