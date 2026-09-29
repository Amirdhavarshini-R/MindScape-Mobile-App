import { useEffect, useRef, useState } from 'react';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import type { ChatMessage } from '@/lib/types';
import { ArrowLeft, Send, Sparkles } from 'lucide-react';

interface Props {
  onBack: () => void;
}

interface UIMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  pending?: boolean;
}

const RESPONSES: { keywords: string[]; reply: string }[] = [
  { keywords: ['sad', 'down', 'depressed', 'unhappy'], reply: "I hear you — it takes courage to acknowledge when you're feeling down. Those feelings are valid. What do you think might help you feel even a little bit better right now? Sometimes a short walk or a few deep breaths can shift things." },
  { keywords: ['anxious', 'anxiety', 'worried', 'stress', 'stressed'], reply: "Anxiety can feel overwhelming. Let's try something simple: take a slow breath in for 4 counts, hold for 4, and exhale for 4. You're safe in this moment. What's the main thing on your mind?" },
  { keywords: ['happy', 'great', 'good', 'excited', 'joy'], reply: "That's wonderful to hear! Celebrating the good moments is just as important as working through the hard ones. What's making you feel this way?" },
  { keywords: ['angry', 'mad', 'frustrated', 'irritated'], reply: "Anger is a natural emotion — it often shows up when something matters to us. Try naming what's underneath the anger. Is it feeling unheard, overwhelmed, or something else?" },
  { keywords: ['tired', 'exhausted', 'sleepy', 'fatigue'], reply: "Rest is not a luxury — it's essential. Your body might be telling you it needs a break. Have you been getting enough sleep? Consider checking the Sleep section to track your rest." },
  { keywords: ['lonely', 'alone', 'isolated'], reply: "Feeling lonely is incredibly common, even when we're surrounded by people. Reaching out — even just through this chat — is a meaningful step. Is there someone in your Support Circle you could connect with?" },
  { keywords: ['help', 'cope', 'deal', 'handle'], reply: "You're already taking a great step by reaching out. Some things that often help: journaling your thoughts, breathing exercises, or talking to someone you trust. What feels most doable for you right now?" },
  { keywords: ['thanks', 'thank you', 'appreciate'], reply: "I'm glad I could be here for you. Remember, you're stronger than you think, and it's okay to ask for support whenever you need it." },
];

const DEFAULT_REPLY = "I'm here to listen and support you. Can you tell me more about what you're experiencing? You can also try the Breathing, Journal, or Games features for some relief.";

function generateReply(input: string): string {
  const lower = input.toLowerCase();
  for (const r of RESPONSES) {
    if (r.keywords.some((k) => lower.includes(k))) return r.reply;
  }
  return DEFAULT_REPLY;
}

export default function Chatbot({ onBack }: Props) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<UIMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;
    supabase
      .from('chat_messages')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: true })
      .limit(50)
      .then(({ data }) => {
        if (data && data.length > 0) {
          setMessages((data as ChatMessage[]).map((m) => ({ id: m.id, role: m.role, content: m.content })));
        } else {
          setMessages([{
            id: 'welcome',
            role: 'assistant',
            content: "Hi! I'm your wellness companion. I'm here to listen and support you. How are you feeling today?",
          }]);
        }
        setLoading(false);
      });
  }, [user]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  async function send() {
    if (!input.trim() || !user) return;
    const userMsg = input.trim();
    setInput('');

    const userMsgId = crypto.randomUUID();
    setMessages((prev) => [...prev, { id: userMsgId, role: 'user', content: userMsg }]);

    await supabase.from('chat_messages').insert({ user_id: user.id, role: 'user', content: userMsg });

    const pendingId = crypto.randomUUID();
    setMessages((prev) => [...prev, { id: pendingId, role: 'assistant', content: '', pending: true }]);

    const reply = generateReply(userMsg);
    await new Promise((r) => setTimeout(r, 800 + Math.random() * 600));

    setMessages((prev) => prev.map((m) => (m.id === pendingId ? { ...m, content: reply, pending: false } : m)));

    await supabase.from('chat_messages').insert({ user_id: user.id, role: 'assistant', content: reply });
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-green-50/30 flex flex-col">
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-100 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-5 py-4 flex items-center gap-3">
          <button onClick={onBack} className="p-2 rounded-xl hover:bg-slate-100 text-slate-500">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-400 to-green-500 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-slate-800 text-sm">Mindscape Companion</h1>
              <p className="text-xs text-emerald-500">Online</p>
            </div>
          </div>
        </div>
      </header>

      <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-6 scrollbar-hide">
        <div className="max-w-2xl mx-auto space-y-3">
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            messages.map((m) => (
              <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'} animate-fadeIn`}>
                <div
                  className={`max-w-[80%] px-4 py-3 rounded-2xl text-sm ${
                    m.role === 'user'
                      ? 'bg-gradient-to-r from-emerald-500 to-green-500 text-white rounded-br-md'
                      : 'bg-white text-slate-700 border border-slate-100 rounded-bl-md shadow-sm'
                  }`}
                >
                  {m.pending ? (
                    <div className="flex gap-1 py-1">
                      {[0, 1, 2].map((i) => (
                        <div key={i} className="w-2 h-2 rounded-full bg-slate-300" style={{ animation: `float 0.8s ease-in-out ${i * 0.15}s infinite` }} />
                      ))}
                    </div>
                  ) : (
                    m.content
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="bg-white/80 backdrop-blur-md border-t border-slate-100 p-4">
        <div className="max-w-2xl mx-auto flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && send()}
            placeholder="Share what's on your mind..."
            className="flex-1 px-4 py-3 rounded-2xl border border-slate-200 text-sm text-slate-700 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
          />
          <button
            onClick={send}
            disabled={!input.trim()}
            className="w-12 h-12 rounded-2xl bg-gradient-to-r from-emerald-500 to-green-500 text-white flex items-center justify-center disabled:opacity-40 shadow-sm"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
