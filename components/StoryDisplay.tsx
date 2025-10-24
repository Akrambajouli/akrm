
import React from 'react';
import Loader from './Loader';

interface StoryDisplayProps {
  story: string;
  isLoading: boolean;
  error: string | null;
}

const StoryDisplay: React.FC<StoryDisplayProps> = ({ story, isLoading, error }) => {
  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="flex flex-col items-center justify-center text-gray-400">
          <Loader />
          <p className="mt-4 text-lg">The AI is pondering your prompt...</p>
        </div>
      );
    }

    if (error) {
      return (
        <div className="text-center p-4 bg-red-900/50 border border-red-700 rounded-lg">
          <p className="font-bold text-red-400">An Error Occurred</p>
          <p className="text-red-300 mt-1">{error}</p>
        </div>
      );
    }

    if (story) {
        // Split by newline and wrap each paragraph in a <p> tag
      const paragraphs = story.split('\n').filter(p => p.trim() !== '');
      return (
        <div className="space-y-4 text-left">
          {paragraphs.map((paragraph, index) => (
             <p key={index} className="text-gray-300 leading-relaxed">{paragraph}</p>
          ))}
        </div>
      );
    }

    return (
      <div className="text-center text-gray-500">
        <p className="text-lg">Your enchanting story will appear here.</p>
        <p>Let your imagination take flight!</p>
      </div>
    );
  };

  return (
    <div className="w-full min-h-[20rem] p-6 bg-gray-800/50 rounded-xl shadow-inner backdrop-blur-sm border border-gray-700 flex items-center justify-center">
      {renderContent()}
    </div>
  );
};

export default StoryDisplay;
