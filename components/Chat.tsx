
import React, { useState, useEffect, useRef } from 'react';
import { UserProfile, ChatMessage } from '../types';
import { getMessages, saveMessage } from '../db';
import { getChatResponse } from '../gemini';
import { Send, Bot, User as UserIcon, Loader2 } from 'lucide-react';

interface ChatProps {
  user: UserProfile | null;
}

const Chat: React.FC<ChatProps> = ({ user }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const loadChat = async () => {
      const history = await getMessages();
      if (history.length === 0) {
        const welcome: ChatMessage = {
          id: 'welcome',
          role: 'model',
          text: `Namaste ${user?.name}! I am your health friend. You can ask me about symptoms, nutrition, or hygiene. How are you feeling today?`,
          timestamp: Date.now()
        };
        await saveMessage(welcome);
        setMessages([welcome]);
      } else {
        setMessages(history);
      }
    };
    loadChat();
  }, [user]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const handleSend = async () => {
    if (!input.trim() || isTyping) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: input,
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);
    await saveMessage(userMsg);

    try {
      const history = messages.map(m => ({ role: m.role, text: m.text }));
      const responseText = await getChatResponse(history, input);
      
      const aiMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: responseText || "I'm sorry, I'm having trouble connecting right now.",
        timestamp: Date.now()
      };
      
      setMessages(prev => [...prev, aiMsg]);
      await saveMessage(aiMsg);
    } catch (err) {
      console.error(err);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-50">
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`flex gap-3 max-w-[85%] ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                msg.role === 'user' ? 'bg-emerald-600 text-white' : 'bg-white text-slate-600 border'
              }`}>
                {msg.role === 'user' ? <UserIcon size={16} /> : <Bot size={16} />}
              </div>
              <div className={`p-3 rounded-2xl text-sm leading-relaxed shadow-sm ${
                msg.role === 'user' 
                ? 'bg-emerald-600 text-white rounded-tr-none' 
                : 'bg-white text-slate-700 rounded-tl-none border border-slate-100'
              }`}>
                {msg.text}
              </div>
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="flex justify-start">
            <div className="flex gap-3 max-w-[85%]">
              <div className="w-8 h-8 rounded-full bg-white border flex items-center justify-center">
                <Bot size={16} className="text-slate-400" />
              </div>
              <div className="p-4 bg-white rounded-2xl rounded-tl-none border border-slate-100 shadow-sm flex items-center">
                <Loader2 className="animate-spin text-emerald-500" size={18} />
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="p-4 bg-white border-t border-slate-100 flex gap-2">
        <input
          type="text"
          className="flex-1 px-4 py-3 rounded-2xl bg-slate-100 border-none focus:ring-2 focus:ring-emerald-500 outline-none text-sm"
          placeholder="Ask me anything about health..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
        />
        <button
          onClick={handleSend}
          disabled={!input.trim() || isTyping}
          className="w-12 h-12 bg-emerald-600 text-white rounded-full flex items-center justify-center hover:bg-emerald-700 transition-colors disabled:bg-slate-300 disabled:cursor-not-allowed shadow-lg shadow-emerald-100"
        >
          <Send size={20} />
        </button>
      </div>
    </div>
  );
};

export default Chat;
