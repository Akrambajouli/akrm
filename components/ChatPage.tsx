
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { generateSpeech, fileToDataUrl, startChatSession, decode, decodeAudioData } from '../services/geminiService';
import { saveConversations } from '../services/AuthService';
import type { User, Message as StorableMessage, Conversation } from '../services/AuthService';
import type { Chat } from '@google/genai';
import Loader from './Loader';
import SendIcon from './icons/SendIcon';
import PaperclipIcon from './icons/PaperclipIcon';
import SpeakerIcon from './icons/SpeakerIcon';
import StopIcon from './icons/StopIcon';
import ChatHistorySidebar from './ChatHistorySidebar';

// Extend the storable message type with runtime-only properties
interface ChatMessage extends StorableMessage {
  audioBuffer?: AudioBuffer;
}

type VoiceLanguage = 'en' | 'ar' | 'ma';

const ChatPage: React.FC<{ user: User }> = ({ user }) => {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [filesToUpload, setFilesToUpload] = useState<File[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [chat, setChat] = useState<Chat | null>(null);
  const [voiceLanguage, setVoiceLanguage] = useState<VoiceLanguage>('en');
  const [playingMessageIndex, setPlayingMessageIndex] = useState<number | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const activeAudioSourceRef = useRef<AudioBufferSourceNode | null>(null);

  const activeConversation = useMemo(() => 
    conversations.find(c => c.id === activeConversationId),
    [conversations, activeConversationId]
  );
  
  const messages: ChatMessage[] = activeConversation?.messages || [];

  // Initialize conversations from user prop
  useEffect(() => {
    const initialConversations = user.conversations || [];
    setConversations(initialConversations);

    if (initialConversations.length > 0) {
      setActiveConversationId(initialConversations[0].id);
    } else {
      // If no conversations, create one
      const newId = Date.now().toString();
      const newConv: Conversation = { id: newId, title: 'New Chat', messages: [] };
      setConversations([newConv]);
      setActiveConversationId(newId);
    }

    try {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    } catch (e) {
      const message = "Web Audio API is not supported in this browser. Audio playback will be disabled.";
      console.error(message, e);
      setError(message);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // Re-initialize chat session when active conversation changes
  useEffect(() => {
    if (activeConversation) {
      setChat(startChatSession(activeConversation.messages));
    }
  }, [activeConversation]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(scrollToBottom, [messages, isLoading]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      const newFiles = Array.from(event.target.files);
      const imageFiles = newFiles.filter(file => (file as File).type.startsWith('image/'));
      setFilesToUpload(prev => [...prev, ...imageFiles]);
    }
    event.target.value = '';
  };

  const removeFile = (fileToRemove: File) => {
    setFilesToUpload(prev => prev.filter(file => file !== fileToRemove));
  };
  
  const stopAudio = () => {
    if (activeAudioSourceRef.current) {
        activeAudioSourceRef.current.onended = null; 
        activeAudioSourceRef.current.stop();
        activeAudioSourceRef.current = null;
    }
    setPlayingMessageIndex(null);
  };


  const playAudio = (buffer: AudioBuffer, index: number) => {
    if (!audioContextRef.current) return;
    stopAudio(); 

    const source = audioContextRef.current.createBufferSource();
    source.buffer = buffer;
    source.connect(audioContextRef.current.destination);
    
    source.onended = () => {
        if (playingMessageIndex === index) {
            setPlayingMessageIndex(null);
        }
        activeAudioSourceRef.current = null;
    };
    
    source.start();
    activeAudioSourceRef.current = source;
    setPlayingMessageIndex(index);
  };

  const handleSelectConversation = (id: string) => {
    if (id !== activeConversationId) {
      stopAudio();
      setActiveConversationId(id);
      setError(null);
    }
  };

  const handleNewConversation = () => {
    stopAudio();
    const newId = Date.now().toString();
    const newConv: Conversation = { id: newId, title: 'New Chat', messages: [] };
    const updatedConversations = [newConv, ...conversations];
    setConversations(updatedConversations);
    setActiveConversationId(newId);
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if ((!input.trim() && filesToUpload.length === 0) || isLoading || !chat || !activeConversationId) return;

    setIsLoading(true);
    setError(null);
    stopAudio();

    const userMessageFiles = await Promise.all(
        filesToUpload.map(async file => ({
            name: file.name,
            type: file.type,
            dataUrl: await fileToDataUrl(file),
        }))
    );

    const userMessage: ChatMessage = { role: 'user', text: input, files: userMessageFiles };
    
    const activeConvIndex = conversations.findIndex(c => c.id === activeConversationId);
    if (activeConvIndex === -1) {
        setIsLoading(false);
        return;
    }

    const oldConversation = conversations[activeConvIndex];
    const isFirstMessage = oldConversation.messages.length === 0;
    const newTitle = isFirstMessage && input.trim() ? input.trim().substring(0, 40) + (input.trim().length > 40 ? '...' : '') : oldConversation.title;

    const updatedConversation = {
        ...oldConversation,
        title: newTitle,
        messages: [...oldConversation.messages, userMessage],
    };
    
    const updatedConversations = conversations.map(c => c.id === activeConversationId ? updatedConversation : c);
    setConversations(updatedConversations);

    const currentInput = input;
    setInput('');
    setFilesToUpload([]);

    try {
      const apiParts: any[] = [];
      userMessageFiles.forEach(file => {
          apiParts.push({ inlineData: { mimeType: file.type, data: file.dataUrl.split(',')[1] } });
      });
      if (currentInput.trim()) {
        apiParts.push({ text: currentInput });
      }
      
      const response = await chat.sendMessage({ message: apiParts });
      const responseText = response.text;
      
      let audioBuffer: AudioBuffer | undefined;
      const modelMessageIndex = updatedConversation.messages.length;
      try {
        if (responseText && audioContextRef.current) {
          const base64Audio = await generateSpeech(responseText, voiceLanguage);
          const audioData = decode(base64Audio);
          audioBuffer = await decodeAudioData(audioData, audioContextRef.current, 24000, 1);
          playAudio(audioBuffer, modelMessageIndex);
        }
      } catch (speechError) {
        console.error("Failed to generate or play speech:", speechError);
      }

      const modelMessage: ChatMessage = { role: 'model', text: responseText, audioBuffer };
      
      const finalConversation = { ...updatedConversation, messages: [...updatedConversation.messages, modelMessage] };
      const finalConversations = conversations.map(c => c.id === activeConversationId ? finalConversation : c);
      setConversations(finalConversations);
      
      const storableConversations = finalConversations.map(conv => ({
        ...conv,
        messages: conv.messages.map(({ audioBuffer: _, ...rest }) => rest as StorableMessage)
      }));
      await saveConversations(user.email, storableConversations);

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to call the Gemini API. Please try again.';
      setError(errorMessage);
      const errorModelMessage: ChatMessage = { role: 'model', text: `Sorry, I encountered an error: ${errorMessage}` };
      
      const finalConversation = { ...updatedConversation, messages: [...updatedConversation.messages, errorModelMessage] };
      const finalConversations = conversations.map(c => c.id === activeConversationId ? finalConversation : c);
      setConversations(finalConversations);
      
       const storableConversations = finalConversations.map(conv => ({
        ...conv,
        messages: conv.messages.map(({ audioBuffer: _, ...rest }) => rest as StorableMessage)
      }));
      await saveConversations(user.email, storableConversations);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSendMessage();
    }
  };

  const langButtonBase = "px-3 py-1 rounded-md text-sm font-medium transition-colors duration-200";
  const langButtonActive = "bg-blue-600 text-white";
  const langButtonInactive = "bg-gray-700 text-gray-300 hover:bg-gray-600";

  return (
    <div className="w-full flex h-[calc(100vh-150px)] gap-4">
      <ChatHistorySidebar 
        conversations={conversations}
        activeConversationId={activeConversationId}
        onSelectConversation={handleSelectConversation}
        onNewConversation={handleNewConversation}
      />
      <div className="flex-grow w-full flex flex-col">
        <header className="w-full mb-4">
            <div className='flex justify-between items-start'>
                <div>
                    <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight">
                        <span className="bg-gradient-to-r from-cyan-400 to-blue-500 text-transparent bg-clip-text">
                        ENCG Marrakech Assistant
                        </span>
                    </h1>
                </div>
                <div className='flex flex-col items-end'>
                    <label className='text-xs text-gray-400 mb-1'>AI Voice</label>
                    <div className="flex space-x-2 p-1 bg-gray-900/50 rounded-lg border border-gray-700">
                        <button onClick={() => setVoiceLanguage('en')} className={`${langButtonBase} ${voiceLanguage === 'en' ? langButtonActive : langButtonInactive}`}>English</button>
                        <button onClick={() => setVoiceLanguage('ar')} className={`${langButtonBase} ${voiceLanguage === 'ar' ? langButtonActive : langButtonInactive}`}>Arabic</button>
                        <button onClick={() => setVoiceLanguage('ma')} className={`${langButtonBase} ${voiceLanguage === 'ma' ? langButtonActive : langButtonInactive}`}>Darija</button>
                    </div>
                </div>
            </div>
            <p className="mt-3 text-lg md:text-xl text-gray-400 max-w-2xl">
                Your AI partner for Commerce and Management. Get course explanations, solve exercises, and prepare for exams.
            </p>
        </header>
        <div className="flex-grow w-full bg-gray-800/50 rounded-xl shadow-inner backdrop-blur-sm border border-gray-700 p-4 overflow-y-auto flex flex-col space-y-4">
          {messages.map((msg, index) => {
            const isPlaying = playingMessageIndex === index;
            return (
            <div
              key={index}
              className={`flex items-end gap-2 ${
                msg.role === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              {msg.role === 'model' && msg.audioBuffer && (
                <button 
                    onClick={() => isPlaying ? stopAudio() : playAudio(msg.audioBuffer!, index)} 
                    className="p-2 rounded-full text-gray-400 hover:text-white hover:bg-gray-700/50 focus:outline-none transition-colors"
                    aria-label={isPlaying ? "Stop audio" : "Play audio response"}
                  >
                  {isPlaying ? <StopIcon className="w-5 h-5" /> : <SpeakerIcon className="w-5 h-5" />}
                </button>
              )}
              <div
                className={`max-w-xs md:max-w-md lg:max-w-lg p-3 rounded-2xl flex flex-col ${
                  msg.role === 'user'
                    ? 'bg-blue-600 text-white rounded-br-none ml-auto'
                    : 'bg-gray-700 text-gray-200 rounded-bl-none'
                }`}
              >
                {msg.files && msg.files.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-2">
                      {msg.files.map((file, i) => (
                        <img key={i} src={file.dataUrl} alt={file.name} className="max-h-40 rounded-lg" />
                      ))}
                  </div>
                )}
                {msg.text && <p className="text-left whitespace-pre-wrap">{msg.text}</p>}
              </div>
            </div>
          )})}
          {isLoading && (
            <div className="flex justify-start">
              <div className="max-w-xs md:max-w-md lg:max-w-lg p-3 rounded-2xl bg-gray-700 text-gray-200 rounded-bl-none flex items-center space-x-2">
                  <Loader/>
                  <span className="text-gray-400 text-sm">AI is thinking...</span>
              </div>
            </div>
          )}
          {error && (
              <div className="flex justify-center p-4 bg-red-900/50 border border-red-700 rounded-lg">
                  <p className="text-red-300 mt-1">{error}</p>
              </div>
          )}
          <div ref={messagesEndRef} />
        </div>
        <form onSubmit={handleSendMessage} className="mt-4 w-full bg-gray-800/50 rounded-xl shadow-lg backdrop-blur-sm border border-gray-700 flex flex-col">
          {filesToUpload.length > 0 && (
            <div className="p-2 flex flex-wrap gap-2 border-b border-gray-700">
              {filesToUpload.map((file, index) => (
                <div key={index} className="bg-gray-600 rounded-full px-3 py-1 text-sm flex items-center gap-2">
                  <span>{file.name}</span>
                  <button type="button" onClick={() => removeFile(file)} className="text-gray-300 hover:text-white font-bold">&times;</button>
                </div>
              ))}
            </div>
          )}
          <div className="flex items-center w-full">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="p-3 rounded-full text-gray-400 hover:text-white hover:bg-gray-700 focus:outline-none transition-colors"
                aria-label="Attach file"
              >
                <PaperclipIcon className="w-6 h-6" />
              </button>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                className="hidden"
                multiple
                accept="image/*"
              />
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="e.g., Explain the marketing mix for a Moroccan company..."
                className="w-full p-3 bg-transparent focus:outline-none text-gray-200 placeholder-gray-500"
                disabled={isLoading}
                onKeyDown={handleKeyDown}
              />
              <button
                type="submit"
                disabled={isLoading || (!input.trim() && filesToUpload.length === 0)}
                className="p-3 rounded-full text-white bg-blue-600 hover:bg-blue-700 disabled:bg-gray-500 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 focus:ring-blue-500 transition-all duration-300"
                aria-label="Send message"
              >
                <SendIcon className="w-6 h-6" />
              </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ChatPage;
