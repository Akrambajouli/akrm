import React from 'react';
import type { Conversation } from '../services/AuthService';
import PlusIcon from './icons/PlusIcon';

interface ChatHistorySidebarProps {
  conversations: Conversation[];
  activeConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onNewConversation: () => void;
}

const ChatHistorySidebar: React.FC<ChatHistorySidebarProps> = ({
  conversations,
  activeConversationId,
  onSelectConversation,
  onNewConversation,
}) => {
  const baseButtonClasses = "w-full text-left p-2 rounded-md text-sm text-gray-300 truncate transition-colors duration-200 focus:outline-none";
  const activeButtonClasses = "bg-blue-600 text-white";
  const inactiveButtonClasses = "hover:bg-gray-700";

  return (
    <aside className="w-64 flex-shrink-0 bg-gray-800/50 rounded-xl shadow-inner backdrop-blur-sm border border-gray-700 p-2 flex flex-col">
      <button
        onClick={onNewConversation}
        className="flex items-center justify-center w-full p-2 mb-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors duration-200"
      >
        <PlusIcon className="w-5 h-5 mr-2" />
        New Chat
      </button>
      <div className="flex-grow overflow-y-auto space-y-1 pr-1">
        {conversations.map(conv => (
          <button
            key={conv.id}
            onClick={() => onSelectConversation(conv.id)}
            className={`${baseButtonClasses} ${
              conv.id === activeConversationId ? activeButtonClasses : inactiveButtonClasses
            }`}
          >
            {conv.title}
          </button>
        ))}
      </div>
    </aside>
  );
};

export default ChatHistorySidebar;
