
import React, { useState, useCallback } from 'react';
import Header from './Header';
import PromptInput from './PromptInput';
import StoryDisplay from './StoryDisplay';
import { generateStory } from '../services/geminiService';

const StoryPage: React.FC = () => {
  const [prompt, setPrompt] = useState<string>('');
  const [story, setStory] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerateStory = useCallback(async () => {
    if (!prompt.trim()) {
      setError('Please enter a story idea.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setStory('');

    try {
      const result = await generateStory(prompt);
      setStory(result);
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('An unknown error occurred.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [prompt]);

  return (
    <>
      <Header />
      <div className="w-full mt-8 md:mt-12 space-y-8">
        <PromptInput
          prompt={prompt}
          setPrompt={setPrompt}
          onSubmit={handleGenerateStory}
          isLoading={isLoading}
        />
        <StoryDisplay story={story} isLoading={isLoading} error={error} />
      </div>
    </>
  );
};

export default StoryPage;
