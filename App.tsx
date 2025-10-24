
import React, { useState, useEffect } from 'react';
import ChatPage from './components/ChatPage';
import LoginPage from './components/LoginPage';
import { getCurrentUser, logout } from './services/AuthService';
import type { User } from './services/AuthService';
// Fix: Import StoryPage and Navigation components to enable page switching.
import StoryPage from './components/StoryPage';
import Navigation from './components/Navigation';

// Fix: Export Page type to be used by the Navigation component.
export type Page = 'story' | 'chat';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  // Fix: Add state to manage the current page.
  const [currentPage, setCurrentPage] = useState<Page>('chat');

  useEffect(() => {
    const checkSession = async () => {
      const user = await getCurrentUser();
      setCurrentUser(user);
      setIsAuthLoading(false);
    };
    checkSession();
  }, []);

  const handleLogin = (user: User) => {
    setCurrentUser(user);
  };

  const handleLogout = async () => {
    await logout();
    setCurrentUser(null);
  };

  if (isAuthLoading) {
    // Basic loading state to prevent flicker
    return <div className="min-h-screen bg-gradient-to-br from-gray-900 to-slate-800" />;
  }

  if (!currentUser) {
    return <LoginPage onLogin={handleLogin} />;
  }
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-slate-800 text-white font-sans antialiased">
      <div className="container mx-auto px-4 py-8">
        {/* Fix: Replace static header with Navigation component to allow switching between Story and Chat pages. */}
        <Navigation
          currentPage={currentPage}
          setCurrentPage={setCurrentPage}
          user={currentUser}
          onLogout={handleLogout}
        />
        <main className="w-full">
          {currentPage === 'chat' && <ChatPage user={currentUser} />}
          {currentPage === 'story' && <StoryPage />}
        </main>
        <footer className="mt-8 text-center text-gray-500 text-sm">
          <p>Powered by Google's Gemini API for ENCG Students</p>
        </footer>
      </div>
    </div>
  );
};

export default App;
