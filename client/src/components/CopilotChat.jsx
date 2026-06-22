import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Mic, MicOff, Bot, User, Sparkles, FileText, ChevronRight } from 'lucide-react';
import { aiAPI } from '../services/api';

const SUGGESTIONS = [
  'What caused pump failures last year?',
  'Show maintenance history of compressor C101',
  'Which SOP covers gas leakage response?',
  'Summarize safety incidents this quarter',
];

export default function CopilotChat() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState(null);
  const [listening, setListening] = useState(false);
  const bottomRef = useRef(null);
  const recognitionRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.onresult = (e) => {
        setInput(e.results[0][0].transcript);
        setListening(false);
      };
      recognitionRef.current.onend = () => setListening(false);
    }
  }, []);

  const toggleVoice = () => {
    if (!recognitionRef.current) return;
    if (listening) {
      recognitionRef.current.stop();
      setListening(false);
    } else {
      recognitionRef.current.start();
      setListening(true);
    }
  };

  const sendMessage = async (text) => {
    const message = text || input;
    if (!message.trim() || loading) return;

    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: message }]);
    setLoading(true);

    try {
      const res = await aiAPI.chat(message, conversationId);
      if (!conversationId) setConversationId(res.data.conversationId);

      setMessages(prev => [...prev, {
        role: 'assistant',
        content: res.data.message || res.data.answer,
        confidence: res.data.confidence,
        sources: res.data.sources,
        suggestedActions: res.data.suggestedActions,
        agentUsed: res.data.agentUsed,
      }]);
    } catch {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'I apologize, but I encountered an error processing your request. Please try again.',
      }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-180px)]">
      <div className="flex-1 overflow-y-auto space-y-4 pr-2">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-ops-accent/20 to-ops-accent2/20 flex items-center justify-center mb-4">
              <Sparkles className="w-8 h-8 text-ops-accent" />
            </div>
            <h3 className="text-lg font-semibold">OpsBrain AI Copilot</h3>
            <p className="text-sm text-ops-muted mt-1 max-w-md">
              Your industrial intelligence assistant. Ask about assets, incidents, SOPs, compliance, and more.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-6 max-w-lg">
              {SUGGESTIONS.map(s => (
                <button
                  key={s}
                  onClick={() => sendMessage(s)}
                  className="text-left text-xs p-3 rounded-lg glass-card-hover text-ops-muted hover:text-white"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        <AnimatePresence>
          {messages.map((msg, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : ''}`}
            >
              {msg.role === 'assistant' && (
                <div className="w-8 h-8 rounded-lg bg-ops-accent/10 flex items-center justify-center flex-shrink-0">
                  <Bot className="w-4 h-4 text-ops-accent" />
                </div>
              )}
              <div className={`max-w-[75%] ${msg.role === 'user' ? 'order-first' : ''}`}>
                <div className={`p-4 rounded-xl text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-ops-accent/10 border border-ops-accent/20'
                    : 'glass-card'
                }`}>
                  {msg.content}
                </div>

                {msg.role === 'assistant' && (
                  <div className="mt-2 space-y-2">
                    {msg.confidence && (
                      <div className="flex items-center gap-2 text-[10px] text-ops-muted">
                        <span>Confidence: {(msg.confidence * 100).toFixed(0)}%</span>
                        {msg.agentUsed && <span>• {msg.agentUsed}</span>}
                      </div>
                    )}
                    {msg.sources?.length > 0 && (
                      <div className="space-y-1">
                        <p className="text-[10px] text-ops-muted uppercase tracking-wider">Sources</p>
                        {msg.sources.slice(0, 3).map((s, j) => (
                          <div key={j} className="flex items-center gap-2 text-xs p-2 rounded-lg bg-ops-surface/50">
                            <FileText className="w-3 h-3 text-ops-accent flex-shrink-0" />
                            <span className="truncate">{s.title}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    {msg.suggestedActions?.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {msg.suggestedActions.map((a, j) => (
                          <button key={j} onClick={() => sendMessage(a)} className="text-[10px] px-2 py-1 rounded-full bg-ops-accent/10 text-ops-accent hover:bg-ops-accent/20">
                            {a}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
              {msg.role === 'user' && (
                <div className="w-8 h-8 rounded-lg bg-ops-accent2/10 flex items-center justify-center flex-shrink-0">
                  <User className="w-4 h-4 text-ops-accent2" />
                </div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>

        {loading && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-lg bg-ops-accent/10 flex items-center justify-center">
              <Bot className="w-4 h-4 text-ops-accent animate-pulse" />
            </div>
            <div className="glass-card p-4 rounded-xl">
              <div className="flex gap-1">
                {[0, 1, 2].map(i => (
                  <div key={i} className="w-2 h-2 bg-ops-accent rounded-full animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                ))}
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="mt-4 flex gap-2">
        <button
          onClick={toggleVoice}
          className={`p-2.5 rounded-lg border transition-colors ${listening ? 'border-ops-danger text-ops-danger bg-ops-danger/10' : 'border-ops-border text-ops-muted hover:text-white'}`}
          title="Voice query"
        >
          {listening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>
        <input
          className="input-field flex-1"
          placeholder="Ask OpsBrain anything about your operations..."
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && sendMessage()}
        />
        <button onClick={() => sendMessage()} disabled={loading} className="btn-primary flex items-center gap-2">
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
