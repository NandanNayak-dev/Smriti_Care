import { useState, useRef, useEffect } from 'react';
import { MessageCircle, Send, X, Sparkles } from 'lucide-react';
import { api } from '@/lib/api';
import { useLanguage } from '@/lib/LanguageContext';

export default function ChatBot() {
  const { lang } = useLanguage();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: 'Hello! I am SmritiCare Assistant. How can I help you today?',
    },
  ]);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  const detectRole = () => {
    if (typeof window !== 'undefined' && window.location.pathname.includes('caregiver')) {
      return 'caregiver';
    }
    return 'patient';
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || sending) return;

    const nextMessages = [...messages, { role: 'user', content: text }];
    setMessages(nextMessages);
    setInput('');
    setSending(true);

    try {
      const res = await api.chat({
        message: text,
        role: detectRole(),
        lang,
        history: nextMessages.slice(1, -1),
      });
      setMessages((prev) => [...prev, { role: 'assistant', content: res.reply }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: err instanceof Error ? err.message : 'Sorry, I could not respond right now.',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed right-5 bottom-5 z-50">
      {open ? (
        <div className="flex h-[28rem] w-80 flex-col overflow-hidden rounded-2xl border border-line200 bg-surface-card shadow-xl sm:w-96">
          <div className="flex items-center justify-between bg-primary px-4 py-3 text-ink-inverse">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5" />
              <span className="text-base font-bold">SmritiCare Assistant</span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg p-1 hover:bg-white/15"
              aria-label="Close chat"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                  m.role === 'user'
                    ? 'ml-auto bg-primary text-ink-inverse'
                    : 'bg-surface-muted text-ink'
                }`}
              >
                {m.content}
              </div>
            ))}
            {sending && (
              <div className="max-w-[70%] rounded-2xl bg-surface-muted px-3.5 py-2.5 text-ink-muted">
                Thinking…
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form onSubmit={sendMessage} className="flex items-center gap-2 border-t border-line200 bg-white p-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask anything…"
              className="min-h-10 flex-1 rounded-control border border-line200 px-3 text-sm text-ink focus:border-primary-dark focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="flex h-10 w-10 items-center justify-center rounded-control bg-primary text-ink-inverse hover:bg-primary-dark disabled:opacity-50"
              aria-label="Send message"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex h-14 w-14 items-center justify-center rounded-full bg-primary text-ink-inverse shadow-lg transition hover:scale-105 hover:bg-primary-dark"
          aria-label="Open SmritiCare Assistant"
        >
          <MessageCircle className="h-6 w-6" />
        </button>
      )}
    </div>
  );
}
