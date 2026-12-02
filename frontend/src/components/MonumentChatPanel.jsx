import React, { useState, useRef, useEffect } from 'react';
import { apiUrl } from '../api';

// Minimal, XSS-safe rendering of the **bold** and *italic* markdown the
// historian replies use (no dangerouslySetInnerHTML, no extra dependency).
function renderInlineMarkdown(text) {
  return text.split(/(\*\*[^*]+\*\*|\*[^*\n]+\*)/g).map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={i} className="font-semibold">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={i}>{part.slice(1, -1)}</em>;
    }
    return part;
  });
}

/**
 * MonumentChatPanel Component
 * 
 * Interactive AI Historical Chatbot embedded within the MonumentDetailModal.
 * Calls the FastAPI backend at the backend /api/chat endpoint.
 * 
 * Features:
 * - Conversational context grounded in the active monument
 * - Quick starter prompts for beginners
 * - Loading indicator ("Consulting historical archives...")
 * - Error display with friendly recovery tips
 * - Auto-scroll to latest response
 */
export default function MonumentChatPanel({ monument, component = null }) {
  const subject = component ? component.name : monument.name.split(',')[0];
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: component
        ? 'Ask about this part of the temple: its history, what the sources disagree on, or how it was modelled.'
        : `Namaskara. Ask me anything about the history, architecture or legends of ${subject}.`,
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const chatBottomRef = useRef(null);
  // In-flight request; aborted on Clear Chat or unmount so a late reply can't
  // land in a new conversation or another monument's panel.
  const abortRef = useRef(null);
  useEffect(() => () => abortRef.current?.abort(), []);

  // Auto-scroll to the bottom of the chat list
  useEffect(() => {
    // Scroll only the message log, never the surrounding dialog/page.
    const log = chatBottomRef.current?.parentElement;
    if (log) log.scrollTop = log.scrollHeight;
  }, [messages, isLoading]);

  // Suggested prompts
  const quickPrompts = component
    ? ['Who built this, and when?', 'What does it look like?', 'How accurate is the model here?']
    : [
        `Who commissioned ${subject}?`,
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
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      // Build conversation history (excluding the first welcome message)
      const historyPayload = updatedMessages.slice(1, -1).map((msg) => ({
        role: msg.role === 'assistant' ? 'assistant' : 'user',
        content: msg.content,
      }));

      const response = await fetch(apiUrl('/api/chat'), {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: userText,
          monumentId: monument.id,
          componentId: component?.id,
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
      if (err.name === 'AbortError') return;
      console.error('Chat error:', err);
      setError(
        err.message.includes('Failed to fetch')
          ? 'Cannot connect to the backend server. Ensure the FastAPI backend is running.'
          : err.message
      );
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setIsLoading(false);
      }
    }
  };


  const clearChat = () => {
    abortRef.current?.abort();
    setIsLoading(false);
    setError(null);
    setMessages([{ role: 'assistant', content: `Ask me anything about ${subject}.` }]);
  };

  return (
    <section aria-labelledby="chat-heading" className="rounded-sm border border-line bg-paper">
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
        <div>
          <h3 id="chat-heading" className="text-xl font-medium">Ask the historian</h3>
          <p className="text-xs text-ink-3">AI answers, focused on Karnataka's heritage. Check anything important.</p>
        </div>
        {messages.length > 1 && (
          <button type="button" onClick={clearChat} className="text-xs font-medium text-ink-2 hover:text-ink">
            Clear
          </button>
        )}
      </div>

      <div role="log" aria-live="polite" className="max-h-80 space-y-4 overflow-y-auto px-5 py-4">
        {messages.map((msg, index) => {
          const isUser = msg.role === 'user';
          return (
            <div key={index} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] whitespace-pre-line text-sm leading-relaxed ${
                  isUser ? 'rounded-2xl rounded-br-sm bg-ink px-4 py-2.5 text-paper' : 'text-ink'
                }`}
              >
                {isUser ? msg.content : renderInlineMarkdown(msg.content)}
              </div>
            </div>
          );
        })}

        {isLoading && <p className="text-sm text-ink-3">Thinking…</p>}

        {error && (
          <p role="alert" className="rounded-sm border border-accent/30 bg-accent-soft px-3 py-2 text-sm text-accent-2">
            {error}
          </p>
        )}

        {messages.length === 1 && !isLoading && (
          <div className="flex flex-wrap gap-2 pt-1">
            {quickPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => handleSendMessage(prompt)}
                className="rounded-full border border-line bg-card px-3 py-1.5 text-xs text-ink-2 hover:border-ink hover:text-ink"
              >
                {prompt}
              </button>
            ))}
          </div>
        )}

        <div ref={chatBottomRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSendMessage();
        }}
        className="flex items-center gap-2 border-t border-line p-3"
      >
        <label htmlFor="chat-input" className="sr-only">
          Your question
        </label>
        <input
          id="chat-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`Ask about ${subject}…`}
          className="min-w-0 flex-1 rounded-full border border-line bg-card px-4 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-ink focus:outline-none"
        />
        <button
          type="submit"
          disabled={!input.trim() || isLoading}
          className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-paper transition hover:bg-accent disabled:opacity-40"
        >
          Ask
        </button>
      </form>
    </section>
  );
}
