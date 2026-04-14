import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, Compass, Bookmark, Users, User } from 'lucide-react';

const Sidebar = () => {
  const Links = [
    { to: '/', icon: <Home size={24} />, label: 'Home' },
    { to: '/explore', icon: <Compass size={24} />, label: 'Explore' },
    { to: '/library', icon: <Bookmark size={24} />, label: 'Library' },
    { to: '/following', icon: <Users size={24} />, label: 'Following' },
    { to: '/profile', icon: <User size={24} />, label: 'Profile' },
  ];

  return (
    <aside className="w-20 lg:w-64 flex-shrink-0 sticky top-16 h-[calc(100vh-4rem)] bg-slate-50 p-4 border-r border-slate-200 hidden md:block">
      <div className="flex flex-col gap-6 mt-4">
        {Links.map(link => (
          <NavLink 
            key={link.to} 
            to={link.to} 
            className={({isActive}) => `flex items-center gap-4 text-slate-500 hover:text-slate-900 transition-colors p-2 rounded-xl group ${isActive ? 'text-slate-900 font-bold bg-white shadow-sm' : ''}`}
          >
            {link.icon}
            <span className="hidden lg:block text-lg">{link.label}</span>
          </NavLink>
        ))}
      </div>
    </aside>
  );
};

export default Sidebar;
