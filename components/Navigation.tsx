
import React from 'react';
import type { Page } from '../App';
import type { User } from '../services/AuthService';

interface NavigationProps {
  currentPage: Page;
  setCurrentPage: (page: Page) => void;
  user: User;
  onLogout: () => void;
}

const Navigation: React.FC<NavigationProps> = ({ currentPage, setCurrentPage, user, onLogout }) => {
  const navItemClasses = "px-4 py-2 rounded-md text-sm font-medium transition-colors duration-200 cursor-pointer";
  const activeClasses = "bg-purple-600 text-white";
  const inactiveClasses = "text-gray-300 hover:bg-gray-700 hover:text-white";

  return (
    <nav className="w-full flex justify-between items-center mb-8">
        <div className="text-sm text-gray-400 hidden sm:block">
            Logged in: <span className="font-medium text-gray-200">{user.email}</span>
        </div>
        <div className="flex space-x-2 sm:space-x-4 p-2 bg-gray-800/50 rounded-xl shadow-lg backdrop-blur-sm border border-gray-700">
            <button
            onClick={() => setCurrentPage('story')}
            className={`${navItemClasses} ${currentPage === 'story' ? activeClasses : inactiveClasses}`}
            aria-current={currentPage === 'story' ? 'page' : undefined}
            >
            Story Weaver
            </button>
            <button
            onClick={() => setCurrentPage('chat')}
            className={`${navItemClasses} ${currentPage === 'chat' ? activeClasses : inactiveClasses}`}
            aria-current={currentPage === 'chat' ? 'page' : undefined}
            >
            Study Buddy
            </button>
        </div>
        <div>
            <button
                onClick={onLogout}
                className="px-3 py-2 rounded-md text-sm font-medium text-gray-300 hover:bg-red-800/50 hover:text-white transition-colors duration-200 border border-gray-700 hover:border-red-700"
            >
                Logout
            </button>
        </div>
    </nav>
  );
};

export default Navigation;
