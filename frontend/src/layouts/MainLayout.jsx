import React from 'react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import TrendingSidebar from '../components/TrendingSidebar';

const MainLayout = ({ children, hideSidebars = false }) => {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <Navbar />
      <div className="flex-1 w-full max-w-7xl mx-auto flex">
        {!hideSidebars && <Sidebar />}
        
        <main className={`flex-1 p-4 md:p-6 lg:p-8 ${hideSidebars ? 'max-w-4xl mx-auto w-full' : 'max-w-3xl border-l border-r border-slate-200 bg-white min-h-screen'}`}>
          {children}
        </main>
        
        {!hideSidebars && <TrendingSidebar />}
      </div>
    </div>
  );
};

export default MainLayout;
