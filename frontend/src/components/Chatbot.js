import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';

const Chatbot = () => {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    { role: 'model', text: 'Hello! I am your Real Estate & Gold advisor. How can I help you today?' }
  ]);
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef(null);
  const [isOpen, setIsOpen] = useState(false);

  // Auto-scroll
  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage = { role: 'user', text: input };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const history = messages.map(msg => ({
        role: msg.role,
        parts: [{ text: msg.text }]
      }));

      const response = await axios.post('/api/chat', {
        message: input,
        history: history
      });

      setMessages((prev) => [...prev, { role: 'model', text: response.data.reply }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'model', text: '⚠️ Connection issue. Please try again.' }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Floating Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 z-50 w-14 h-14 
        bg-gradient-to-br from-purple-600 to-purple-800 
        rounded-full flex items-center justify-center 
        text-white text-2xl shadow-lg hover:scale-110 transition-all"
        style={{ boxShadow: '0 0 0 3px rgba(109,40,217,0.3), 0 8px 32px rgba(0,0,0,0.6)' }}
      >
        {isOpen ? '✕' : '💬'}
      </button>

      {/* Chat Window */}
      {isOpen && (
        <div
          className="fixed bottom-24 right-6 z-50 flex flex-col 
          h-[520px] w-[360px] 
          bg-[#0f0f1a] border border-purple-900/40 
          rounded-2xl overflow-hidden"
          style={{ boxShadow: '0 20px 60px rgba(0,0,0,0.8)' }}
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-purple-900 to-purple-700 px-4 py-3 flex items-center gap-3">
            <div className="w-9 h-9 bg-gradient-to-br from-purple-500 to-purple-700 rounded-full flex items-center justify-center text-sm">
              🤖
            </div>
            <div>
              <p className="text-white font-semibold text-sm">InvestBot</p>
              <p className="text-green-400 text-xs">Online</p>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-[#0b0b14]">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] px-3 py-2 text-sm rounded-2xl break-words ${
                    msg.role === 'user'
                      ? 'bg-purple-600 text-white rounded-br-sm'
                      : 'bg-[#1a1a2e] text-gray-200 border border-purple-800/30 rounded-bl-sm'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}

            {loading && (
              <div className="text-xs text-purple-400 italic">
                InvestBot is thinking...
              </div>
            )}

            <div ref={scrollRef} />
          </div>

          {/* Input */}
          <div className="p-3 border-t border-purple-900/30 bg-[#0f0f1a] flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Ask about gold, real estate..."
              className="flex-1 p-2 rounded-lg bg-[#12121c] 
              border border-purple-900/40 text-white 
              focus:outline-none focus:ring-2 focus:ring-purple-600 text-sm"
            />

            <button
              onClick={handleSend}
              disabled={loading}
              className="bg-purple-600 hover:bg-purple-500 
              text-white px-4 py-2 rounded-lg transition 
              disabled:opacity-40"
            >
              Send
            </button>
          </div>

          {/* Footer */}
          <div className="text-center text-xs text-purple-900 py-1 bg-[#0f0f1a]">
            AI Investment Assistant
          </div>
        </div>
      )}
    </>
  );
};

export default Chatbot;