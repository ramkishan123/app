
import React, { useState, useEffect, ReactNode } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { auth } from '../../services/firebase';
import { LayoutDashboard, Users, Trash2, LogOut, Menu, X } from '../Icons';
import { AnimatePresence, motion } from 'framer-motion';

export const MainLayout: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  const navItems = [
    { name: 'Dashboard', path: '/', icon: <LayoutDashboard size={20} /> },
    { name: 'Suppliers', path: '/suppliers', icon: <Users size={20} /> },
    { name: 'Recycle Bin', path: '/recycle-bin', icon: <Trash2 size={20} /> },
  ];

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-gray-800 text-white">
      <div className="p-4 flex items-center justify-between border-b border-gray-700">
        <h1 className="text-2xl font-bold text-white">Ledger Pro</h1>
        <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-gray-400 hover:text-white">
          <X size={24} />
        </button>
      </div>
      <nav className="flex-1 px-2 py-4 space-y-2">
        {navItems.map(item => (
          <Link
            key={item.name}
            to={item.path}
            className={`flex items-center px-4 py-2.5 rounded-lg transition-colors duration-200 ${
              location.pathname === item.path
                ? 'bg-blue-600 text-white'
                : 'text-gray-300 hover:bg-gray-700 hover:text-white'
            }`}
          >
            {item.icon}
            <span className="ml-4">{item.name}</span>
          </Link>
        ))}
      </nav>
      <div className="p-4 border-t border-gray-700">
        <button
          onClick={() => auth.signOut()}
          className="flex w-full items-center px-4 py-2.5 rounded-lg text-gray-300 hover:bg-red-600 hover:text-white transition-colors duration-200"
        >
          <LogOut size={20} />
          <span className="ml-4">Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-gray-100 dark:bg-gray-900">
      <aside className="hidden lg:block lg:w-64">
          <SidebarContent />
      </aside>
       <AnimatePresence>
        {isSidebarOpen && (
            <motion.div
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="fixed inset-y-0 left-0 w-64 z-50 lg:hidden"
            >
             <SidebarContent />
            </motion.div>
        )}
      </AnimatePresence>

      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="flex items-center justify-between p-4 bg-white dark:bg-gray-800 shadow-md lg:hidden">
          <h1 className="text-xl font-bold text-gray-800 dark:text-white">Ledger Pro</h1>
          <button onClick={() => setSidebarOpen(true)}>
            <Menu size={24} className="text-gray-600 dark:text-gray-300" />
          </button>
        </header>
        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-100 dark:bg-gray-900 p-4 md:p-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
};