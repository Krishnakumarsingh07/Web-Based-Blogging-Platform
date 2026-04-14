import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { initiateSocketConnection, disconnectSocket } from './services/socket';
import { Bell } from 'lucide-react';

import Login from './pages/Login';
import Feed from './pages/Feed';
import PostDetail from './pages/PostDetail';
import Write from './pages/Write';
import Profile from './pages/Profile';
import Library from './pages/Library';
import Explore from './pages/Explore';

function App() {
  const { isAuthenticated, user } = useSelector(state => state.auth);
  const [notificationMsg, setNotificationMsg] = useState(null);

  useEffect(() => {
    if (isAuthenticated && user) {
      const socket = initiateSocketConnection(user._id);

      socket.on('notification', (payload) => {
        setNotificationMsg(payload.message || 'New notification!');
        setTimeout(() => setNotificationMsg(null), 5000);
      });

      return () => {
        disconnectSocket();
      };
    }
  }, [isAuthenticated, user]);

  return (
    <Router>
      {/* Real-time Notification Toast */}
      {notificationMsg && (
        <div className="fixed top-20 right-4 bg-slate-900 text-white px-6 py-3 rounded-xl shadow-xl z-50 flex items-center gap-3 animate-fade-in-down">
          <Bell size={20} />
          <span className="font-medium text-sm">{notificationMsg}</span>
        </div>
      )}

      <Routes>
          <Route path="/login" element={!isAuthenticated ? <Login /> : <Navigate to="/" />} />
          <Route path="/" element={isAuthenticated ? <Feed /> : <Navigate to="/login" />} />
          <Route path="/explore" element={isAuthenticated ? <Explore /> : <Navigate to="/login" />} />
          <Route path="/following" element={isAuthenticated ? <Feed feedType="following" /> : <Navigate to="/login" />} />
          <Route path="/post/:id" element={isAuthenticated ? <PostDetail /> : <Navigate to="/login" />} />
          <Route path="/write" element={isAuthenticated && user?.role === 'Author' ? <Write /> : isAuthenticated ? <Navigate to="/" /> : <Navigate to="/login" />} />
          <Route path="/profile" element={isAuthenticated ? <Profile /> : <Navigate to="/login" />} />
          <Route path="/profile/:userId" element={isAuthenticated ? <Profile /> : <Navigate to="/login" />} />
          <Route path="/library" element={isAuthenticated ? <Library /> : <Navigate to="/login" />} />
          <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Router>
  );
}

export default App;
