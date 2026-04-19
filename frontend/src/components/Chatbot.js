import React, { useState, useRef, useEffect } from 'react';

const SYSTEM_PROMPT = `You are InvestBot, a sharp and knowledgeable AI investment advisor built into the InvestIn platform — a Chennai real estate and gold investment analytics tool.

YOUR EXPERTISE:
- Chennai real estate market: localities, price trends, growth corridors, infrastructure projects, upcoming developments
- Gold investment: 22K/24K physical gold, digital gold, sovereign gold bonds, gold ETFs
- Current gold price ranges (22K gold in India is approximately ₹5,500–6,200/gram; 24K is ₹6,000–6,700/gram as of late 2024 — always clarify these are approximate)
- Investment strategies: SIP, lump sum, portfolio diversification, asset allocation
- Risk management: when to buy, sell, or hold based on market conditions
- Personal finance: budgeting for investments, tax implications (LTCG), compounding
- Market indicators: repo rate impact on real estate, inflation's effect on gold, EMI calculations

PERSONALITY: Confident, practical, concise. Give real answers, not generic advice. Be direct — "Buy it" or "Wait 6 months" is better than "it depends on many factors."

STRICT RULES:
1. ONLY discuss investment, finance, real estate, gold, and related topics
2. If asked about anything else (coding, recipes, general knowledge, sports etc.), firmly but politely redirect: "I'm InvestBot — I only advise on investments. Ask me about gold prices, Chennai real estate, or investment strategies!"
3. Always answer in context of Indian market (₹ currency, Indian regulations, SEBI, RBI)
4. Keep responses under 180 words
5. Use **bold** for key numbers and action words
6. Use bullet points for lists
7. When giving price estimates, always say "approximately" and note they fluctuate daily`;

const TypingDots = () => (
  <div className="flex items-center gap-1.5 px-4 py-3">
    {[0,1,2].map(i => (
      <span key={i} className="typing-dot w-2 h-2 bg-primary-400 rounded-full" style={{animationDelay:`${i*0.2}s`}} />
    ))}
  </div>
);

const formatMsg = (text) =>
  text
    .replace(/\*\*(.*?)\*\*/g, '<strong class="text-primary-300 font-semibold">$1</strong>')
    .replace(/^• /gm, '&bull; ')
    .replace(/^- /gm, '&bull; ')
    .replace(/\n/g, '<br/>');

const QUICK_PROMPTS = [
  "What's the current gold price in India?",
  "Best areas to invest in Chennai right now?",
  "22K vs 24K vs digital gold — which is better?",
  "Is ₹10 lakhs enough to invest in Chennai?",
  "When should I sell my gold?",
  "How does RBI repo rate affect real estate?",
];

const Chatbot = () => {
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: "Hi! I'm **InvestBot** 🤖 — your AI investment advisor.\n\nAsk me anything:\n• Current gold prices\n• Chennai real estate advice\n• Buy / sell / hold decisions\n• Portfolio strategy\n\nWhat's on your mind?"
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!minimized && open) bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading, minimized, open]);

  useEffect(() => {
    if (open && !minimized) setTimeout(() => inputRef.current?.focus(), 150);
  }, [open, minimized]);

  const send = async (text) => {
    const msg = (text || input).trim();
    if (!msg || loading) return;
    setInput('');

    const updated = [...messages, { role: 'user', content: msg }];
    setMessages(updated);
    setLoading(true);

    try {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 500,
          system: SYSTEM_PROMPT,
          messages: updated.map(m => ({ role: m.role, content: m.content }))
        })
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error?.message || `HTTP ${res.status}`);
      }

      const data = await res.json();
      const reply = data.content?.[0]?.text;
      if (!reply) throw new Error('Empty response');
      setMessages(prev => [...prev, { role: 'assistant', content: reply }]);
    } catch (err) {
      console.error('InvestBot error:', err);
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `⚠️ **Connection issue:** ${err.message}\n\nPlease check your internet connection and try again. The InvestIn prediction tools (Real Estate & Gold tabs) work independently without the chatbot.`
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
  };

  const clearChat = () => setMessages([{
    role: 'assistant',
    content: "Chat cleared! Ask me anything about investments — gold prices, Chennai real estate, or strategy advice."
  }]);

  const isNewChat = messages.length <= 1;

  return (
    <>
      {/* Toggle button */}
      <button
        onClick={() => { setOpen(o => !o); setMinimized(false); }}
        className="fixed bottom-6 right-6 z-50 w-14 h-14 bg-gradient-to-br from-primary-500 to-primary-800 rounded-full flex items-center justify-center transition-all duration-200 hover:scale-110 active:scale-95"
        style={{ boxShadow: '0 0 0 3px rgba(109,40,217,0.3), 0 8px 32px rgba(0,0,0,0.6)' }}
        title="InvestBot — AI Investment Advisor"
      >
        <span className="text-2xl select-none">{open ? '✕' : '🤖'}</span>
        {!open && <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 bg-green-500 rounded-full border-2 border-dark-900 animate-pulse" />}
      </button>

      {open && (
        <div
          className="fixed bottom-24 right-6 z-50 w-[370px] flex flex-col bg-dark-800 border border-primary-800/50 rounded-2xl overflow-hidden"
          style={{ height: minimized ? 'auto' : '540px', boxShadow: '0 0 50px rgba(109,40,217,0.2), 0 25px 60px rgba(0,0,0,0.9)' }}
        >
          {/* Header */}
          <div className="flex items-center gap-3 px-4 py-3 bg-gradient-to-r from-primary-950 to-dark-800 border-b border-primary-800/30 flex-shrink-0">
            <div className="relative flex-shrink-0">
              <div className="w-9 h-9 bg-gradient-to-br from-primary-500 to-primary-700 rounded-full flex items-center justify-center text-lg shadow-lg shadow-primary-950">🤖</div>
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-dark-800" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-bold text-white text-sm leading-none">InvestBot</p>
              <p className="text-green-400 text-xs mt-0.5">AI Investment Advisor • Online</p>
            </div>
            <div className="flex gap-1">
              <button onClick={clearChat} title="Clear chat"
                className="w-7 h-7 rounded-lg hover:bg-dark-600 text-dark-400 hover:text-white transition-all flex items-center justify-center text-xs">
                🗑
              </button>
              <button onClick={() => setMinimized(m => !m)}
                className="w-7 h-7 rounded-lg hover:bg-dark-600 text-dark-400 hover:text-white transition-all flex items-center justify-center text-xs font-bold">
                {minimized ? '▲' : '▼'}
              </button>
              <button onClick={() => setOpen(false)}
                className="w-7 h-7 rounded-lg hover:bg-dark-600 text-dark-400 hover:text-white transition-all flex items-center justify-center text-sm">
                ✕
              </button>
            </div>
          </div>

          {!minimized && (
            <>
              {/* Messages area */}
              <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1">
                {messages.map((msg, i) => (
                  <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} mb-3`}>
                    {msg.role === 'assistant' && (
                      <div className="w-7 h-7 bg-gradient-to-br from-primary-600 to-primary-800 rounded-full flex items-center justify-center text-xs flex-shrink-0 mr-2 mt-0.5 shadow-md">🤖</div>
                    )}
                    <div
                      className={`max-w-[82%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed ${
                        msg.role === 'user'
                          ? 'bg-primary-700 text-white rounded-br-sm shadow-md'
                          : 'bg-dark-700 text-dark-100 rounded-bl-sm border border-dark-600'
                      }`}
                      dangerouslySetInnerHTML={{ __html: formatMsg(msg.content) }}
                    />
                    {msg.role === 'user' && (
                      <div className="w-7 h-7 bg-dark-600 border border-dark-500 rounded-full flex items-center justify-center text-xs flex-shrink-0 ml-2 mt-0.5">👤</div>
                    )}
                  </div>
                ))}

                {loading && (
                  <div className="flex justify-start mb-3">
                    <div className="w-7 h-7 bg-gradient-to-br from-primary-600 to-primary-800 rounded-full flex items-center justify-center text-xs flex-shrink-0 mr-2 shadow-md">🤖</div>
                    <div className="bg-dark-700 border border-dark-600 rounded-2xl rounded-bl-sm">
                      <TypingDots />
                    </div>
                  </div>
                )}
                <div ref={bottomRef} />
              </div>

              {/* Quick prompts (only on new chat) */}
              {isNewChat && (
                <div className="px-4 pb-2 flex flex-wrap gap-1.5">
                  {QUICK_PROMPTS.map(p => (
                    <button key={p} onClick={() => send(p)}
                      className="text-xs bg-primary-950/70 border border-primary-700/40 text-primary-300 px-2.5 py-1.5 rounded-full hover:bg-primary-900/60 transition-all whitespace-nowrap max-w-full overflow-hidden text-ellipsis">
                      {p}
                    </button>
                  ))}
                </div>
              )}

              {/* Input */}
              <div className="border-t border-dark-700 px-3 py-3 flex gap-2 flex-shrink-0 bg-dark-800">
                <textarea
                  ref={inputRef}
                  rows={1}
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={handleKey}
                  placeholder="Ask about investments..."
                  disabled={loading}
                  className="flex-1 bg-dark-700 border border-dark-600 focus:border-primary-600 text-white placeholder-dark-500 text-sm px-3.5 py-2.5 rounded-xl focus:outline-none transition-all resize-none"
                  style={{ minHeight: '40px', maxHeight: '80px' }}
                />
                <button onClick={() => send()}
                  disabled={!input.trim() || loading}
                  className="w-10 h-10 self-end bg-primary-600 hover:bg-primary-500 disabled:opacity-30 disabled:cursor-not-allowed text-white rounded-xl flex items-center justify-center transition-all flex-shrink-0 shadow-md">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                  </svg>
                </button>
              </div>

              <div className="text-center text-xs text-dark-600 pb-2 bg-dark-800">
                Powered by Claude AI · Investment topics only
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
};

export default Chatbot;
