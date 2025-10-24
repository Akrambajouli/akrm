
import React from 'react';

const Header: React.FC = () => {
  return (
    <header className="w-full">
      <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight">
        <span className="bg-gradient-to-r from-purple-400 to-pink-500 text-transparent bg-clip-text">
          AI Story Weaver
        </span>
      </h1>
      <p className="mt-4 text-lg md:text-xl text-gray-400 max-w-2xl mx-auto">
        Turn your fleeting thoughts into captivating tales. What story will you weave today?
      </p>
    </header>
  );
};

export default Header;
