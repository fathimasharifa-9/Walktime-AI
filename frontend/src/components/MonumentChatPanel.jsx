import React, { useState, useRef, useEffect } from 'react';

/**
 * MonumentChatPanel Component
 * 
 * Interactive AI Historical Chatbot embedded within the MonumentDetailModal.
 * Calls the FastAPI backend at http://127.0.0.1:8000/api/chat.
 * 
 * Features:
 * - Conversational context grounded in the active monument
 * - Quick starter prompts for beginners
 * - Loading indicator ("Consulting historical archives...")
 * - Error display with friendly recovery tips
 * - Auto-scroll to latest response
 */
export default function MonumentChatPanel({ monument }) {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: `Namaskara! I am your WalkTime Historian. Ask me anything about the history, architecture, or legends of ${monument.name}.`,
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const chatBottomRef = useRef(null);

  // Auto-scroll to the bottom of the chat list
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Suggested prompts
  const quickPrompts = [
    `Who commissioned ${monument.name.split(',')[0]}?`,
    'What architectural style was used here?',
    'Share a lesser-known legend about this place.',
  ];

  const handleSendMessage = async (textToSend) => {
    const userText = (textToSend || input).trim();
    if (!userText || isLoading) return;

    setInput('');
    setError(null);

    // Append user message to UI
    const updatedMessages = [...messages, { role: 'user', content: userText }];
    setMessages(updatedMessages);
    setIsLoading(true);

    try {
      // Build conversation history (excluding the first welcome message)
      const historyPayload = updatedMessages.slice(1, -1).map((msg) => ({
        role: msg.role === 'assistant' ? 'assistant' : 'user',
        content: msg.content,
      }));

      const response = await fetch('http://127.0.0.1:8000/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: userText,
          monumentId: monument.id,
          history: historyPayload,
        }),
      });

      if (!response.ok) {
        if (response.status === 429) {
          throw new Error('Rate limit reached. Please wait a few seconds before asking another question.');
        }
        throw new Error(`Server returned status ${response.status}`);
      }

      const data = await response.json();
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: data.reply },
      ]);
    } catch (err) {
      console.error('Chat error:', err);
      setError(
        err.message.includes('Failed to fetch')
          ? 'Cannot connect to backend server at http://127.0.0.1:8000. Ensure the FastAPI backend is running.'
          : err.message
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="rounded-2xl border border-amber-500/30 bg-gradient-to-b from-[#160f0a] via-[#100a06] to-[#0a0705] p-4 sm:p-6 shadow-xl space-y-4">
      {/* Panel Header */}
      <div className="flex items-center justify-between pb-3 border-b border-amber-900/40">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-300 text-base">
            📜
          </div>
          <div>
            <h4 className="text-sm sm:text-base font-bold font-heritage text-amber-200">
              Ask the Historian
            </h4>
            <p className="text-[11px] text-amber-400/60 font-mono">
              Powered by Google Gemini &bull; Karnataka Heritage Exclusive
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            setMessages([
              {
                role: 'assistant',
                content: `Greetings! Ask me anything about ${monument.name}.`,
              },
            ])
          }
          className="text-[11px] text-stone-400 hover:text-amber-300 transition-colors px-2.5 py-1 rounded-md border border-stone-800 hover:border-amber-500/30 bg-stone-900/60"
        >
          Clear Chat
        </button>
      </div>

      {/* Quick Prompt Suggestions */}
      <div className="flex flex-wrap gap-1.5 pt-1">
        {quickPrompts.map((prompt, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => handleSendMessage(prompt)}
            disabled={isLoading}
            className="text-[11px] px-2.5 py-1 rounded-full bg-amber-950/40 border border-amber-500/25 text-amber-300/90 hover:border-amber-400/60 hover:text-amber-200 transition-all text-left truncate max-w-full disabled:opacity-50 cursor-pointer"
          >
            💬 {prompt}
          </button>
        ))}
      </div>

      {/* Chat Messages Log */}
      <div className="space-y-3 max-h-72 sm:max-h-80 overflow-y-auto pr-1">
        {messages.map((msg, index) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={index}
              className={`flex items-start gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
            >
              {!isUser && (
                <div className="w-6 h-6 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs flex items-center justify-center shrink-0 mt-1">
                  🏛️
                </div>
              )}

              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed ${
                  isUser
                    ? 'bg-amber-600 text-stone-950 font-medium rounded-br-none shadow-md shadow-amber-900/30'
                    : 'bg-[#1e150e]/90 text-stone-200 border border-amber-500/20 rounded-bl-none shadow-md'
                }`}
              >
                <div className="whitespace-pre-line">{msg.content}</div>
              </div>

              {isUser && (
                <div className="w-6 h-6 rounded-full bg-stone-800 border border-stone-700 text-stone-300 text-xs flex items-center justify-center shrink-0 mt-1">
                  👤
                </div>
              )}
            </div>
          );
        })}

        {/* Loading Spinner */}
        {isLoading && (
          <div className="flex items-center gap-2.5 text-xs text-amber-400 font-mono py-2">
            <span className="w-4 h-4 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
            <span>Consulting historical chronicles...</span>
          </div>
        )}

        {/* Error Notice */}
        {error && (
          <div className="p-3 rounded-xl border border-red-500/30 bg-red-950/40 text-red-200 text-xs flex items-start gap-2">
            <span className="text-sm">⚠️</span>
            <div className="flex-1">
              <span className="font-semibold">Chat error: </span>
              {error}
            </div>
          </div>
        )}

        <div ref={chatBottomRef} />
      </div>

      {/* Input Box & Submit Button */}
      <div className="pt-2 flex items-center gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={`Ask about ${monument.name.split(',')[0]}...`}
          disabled={isLoading}
          className="flex-1 px-4 py-2.5 rounded-xl bg-stone-900/90 border border-amber-500/30 text-amber-100 text-xs sm:text-sm placeholder:text-stone-500 focus:outline-none focus:border-amber-400 transition-colors disabled:opacity-50"
        />

        <button
          type="button"
          onClick={() => handleSendMessage()}
          disabled={isLoading || !input.trim()}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:brightness-110 active:scale-95 text-stone-950 font-bold text-xs sm:text-sm transition-all shadow-md shadow-amber-500/20 disabled:opacity-50 disabled:pointer-events-none cursor-pointer flex items-center gap-1.5"
        >
          <span>Ask</span>
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
          </svg>
        </button>
      </div>
    </div>
  );
}
