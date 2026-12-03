import React, { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { ChatMessage, DatasetItem, ToolCallExecution } from '../types.js';
import { IncidentCard } from './IncidentCard.js';
import {
  Send,
  Bot,
  User,
  Wrench,
  Clock,
  Sparkles,
  RotateCcw,
  AlertCircle,
  FileText,
  Search,
  CheckCircle2,
  Loader2,
} from 'lucide-react';

interface ChatViewProps {
  onSelectReport: (item: DatasetItem) => void;
  reportChanges: Record<string, DatasetItem | null>;
}

const EXAMPLE_QUERIES = [
  {
    label: 'Reports: primary problems',
    query: 'For reports from California in August 2018, count the reports by recorded primary problem and show the top five categories. Use counts from all matching reports, not just a sample.',
  },
  {
    label: 'Events & places: runway incursions',
    query: 'Find five reports involving runway incursions. For each, give the ASRS accession number, airport or reported location, state, and a brief summary of the event. Mark missing locations as not reported.',
  },
  {
    label: 'Environment: Arizona IMC',
    query: 'Find five Arizona reports with instrument meteorological conditions (IMC). For each, give the ASRS accession number, event month, location, flight conditions, and a brief synopsis. Distinguish recorded conditions from any inference about their role in the event.',
  },
  {
    label: 'Aircraft: B737-700 descent',
    query: 'Find five reports involving B737-700 aircraft during descent. For each, give the ASRS accession number, event month, aircraft model, flight phase, and a brief synopsis. Note if the model and phase refer to different aircraft in the same report.',
  },
  {
    label: 'Narratives: report 1574675',
    query: 'For ASRS report 1574675, summarize the reporter narrative and the synopsis separately. Explain what each adds to understanding the event, and distinguish the reporter account from your analysis.',
  },
];

export const ChatView: React.FC<ChatViewProps> = ({ onSelectReport, reportChanges }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Hello, I\'m **AeroSafety**, your assistant for exploring **NASA ASRS Database** (~47.7k records)!\n\nAsk me about specific report accession numbers (e.g. `1574675`), aircraft models (`B737-700`), weather/flight conditions (`IMC`), locations, or safety topics like runway incursions and unstable approaches. I query the database and cite reports by their ASRS accession number (ACN).',
      timestamp: Date.now(),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [currentStatus, setCurrentStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, currentStatus]);

  const handleSubmit = async (textToSend?: string) => {
    const text = (textToSend || input).trim();
    if (!text || loading) return;

    setInput('');
    setError(null);

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: Date.now(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    // Update query status indicators
    if (text.toLowerCase().includes('1574675') || /\b\d{6,8}\b/.test(text)) {
      setCurrentStatus('Loading report...');
    } else if (text.toLowerCase().includes('search') || text.toLowerCase().includes('find')) {
      setCurrentStatus('Searching reports...');
    } else {
      setCurrentStatus('Reviewing your question...');
    }

    try {
      const historyPayload = messages
        .filter((m) => m.id !== 'welcome')
        .slice(-6)
        .map((m) => ({
          role: m.role as 'user' | 'assistant',
          content: m.content,
        }));

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: historyPayload,
        }),
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.message || `Server returned error HTTP ${res.status}`);
      }

      setCurrentStatus('Results ready');
      const data = await res.json();

      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: data.reply || 'No textual explanation returned.',
        timestamp: Date.now(),
        toolCalls: data.toolCalls,
        records: data.records,
        error: data.warnings ? data.warnings.join(' | ') : undefined,
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      console.error('[ChatView] Error:', err);
      setError(err.message || String(err));
      const errorMsg: ChatMessage = {
        id: `err-${Date.now()}`,
        role: 'assistant',
        content: `**Research Query Error:** ${err.message || 'Failed to complete research request.'}`,
        timestamp: Date.now(),
        status: 'error',
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
      setTimeout(() => setCurrentStatus(null), 3000);
    }
  };

  const handleReset = () => {
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        content:
          'New conversation with **AeroSafety**. Ask me to find or analyze NASA ASRS reports in your Neon PostgreSQL database.',
        timestamp: Date.now(),
      },
    ]);
    setError(null);
    setCurrentStatus(null);
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col max-w-5xl mx-auto w-full p-4 sm:p-6 overflow-hidden">
      
      {/* Current Query Status Tracker */}
      {currentStatus && (
        <div className="mb-3 px-4 py-2 rounded-xl bg-sky-950/40 border border-sky-800/60 flex items-center justify-between text-xs text-sky-300">
          <div className="flex items-center gap-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-400" />
            <span className="font-medium">{currentStatus}</span>
          </div>
        </div>
      )}

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto pr-1 space-y-6">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-3.5 ${
              msg.role === 'user' ? 'justify-end' : 'justify-start'
            }`}
          >
            {msg.role === 'assistant' && (
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-sky-600 to-indigo-600 flex items-center justify-center text-white shrink-0 shadow-md">
                <Bot className="w-4 h-4" />
              </div>
            )}

            <div
              className={`max-w-[90%] sm:max-w-[85%] rounded-2xl p-4 sm:p-5 shadow-sm space-y-4 ${
                msg.role === 'user'
                  ? 'bg-sky-600 text-white rounded-tr-sm'
                  : 'bg-slate-900/90 border border-slate-800 text-slate-200 rounded-tl-sm'
              }`}
            >
              {/* Message Text Content */}
              {msg.role === 'assistant' ? (
                <div className="chat-md text-sm font-sans">
                  <ReactMarkdown>{msg.content}</ReactMarkdown>
                </div>
              ) : (
                <div className="text-sm leading-relaxed whitespace-pre-wrap font-sans">
                  {msg.content}
                </div>
              )}

              {/* Tool Execution Inspector */}
              {msg.toolCalls && msg.toolCalls.length > 0 && (
                <div className="pt-2 border-t border-slate-800/80 space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Wrench className="w-3.5 h-3.5 text-sky-400" />
                    <span>Database Queries ({msg.toolCalls.length})</span>
                  </div>

                  <div className="space-y-1.5">
                    {msg.toolCalls.map((tc, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800 text-xs font-mono flex items-center justify-between flex-wrap gap-2"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sky-400">{tc.name}</span>
                          <span className="text-slate-400 text-[11px] truncate max-w-xs sm:max-w-md">
                            {JSON.stringify(tc.args)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-slate-400 text-[11px]">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3 text-slate-500" />
                            {tc.durationMs}ms
                          </span>
                          {tc.recordsFound !== undefined && (
                            <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                              {tc.recordsFound} record{tc.recordsFound === 1 ? '' : 's'}
                            </span>
                          )}
                          {tc.error && (
                            <span className="text-amber-400 font-semibold text-[10px] bg-amber-950/60 px-1.5 py-0.5 rounded border border-amber-800">
                              Error
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Associated Incident Cards */}
              {msg.records && msg.records.length > 0 && (
                <div className="pt-3 border-t border-slate-800/80 space-y-3">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
                    <span>Cited Incident Reports ({msg.records.length})</span>
                    <span className="text-[10px] text-slate-400">Click card for full narrative</span>
                  </div>

                  <div className="grid grid-cols-1 gap-3">
                    {msg.records.map((item, idx) => reportChanges[item.row.acn_num_ACN] === null ? (
                      <p key={`${item.row.acn_num_ACN}-${idx}`} className="text-xs text-slate-400">Report {item.row.acn_num_ACN} was deleted.</p>
                    ) : (
                      <IncidentCard
                        key={`${item.row.acn_num_ACN}-${idx}`}
                        item={reportChanges[item.row.acn_num_ACN] ?? item}
                        onSelect={onSelectReport}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            {msg.role === 'user' && (
              <div className="w-8 h-8 rounded-xl bg-slate-800 flex items-center justify-center text-slate-300 shrink-0">
                <User className="w-4 h-4" />
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex gap-3 items-center text-slate-400 text-xs">
            <div className="w-8 h-8 rounded-xl bg-slate-800 flex items-center justify-center text-sky-400 animate-pulse">
              <Bot className="w-4 h-4" />
            </div>
            <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-900 border border-slate-800">
              <Loader2 className="w-4 h-4 animate-spin text-sky-400" />
              <span>AeroSafety is searching the database and analyzing reports...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Quick Example Queries */}
      <div className="pt-3 pb-2">
        <div className="flex flex-wrap items-center gap-1.5 pb-1 text-xs">
          <span className="text-slate-400 text-[11px] uppercase font-semibold shrink-0 mr-1 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-sky-400" />
            Examples:
          </span>
          {EXAMPLE_QUERIES.map((eq, i) => (
            <button
              key={i}
              onClick={() => handleSubmit(eq.query)}
              disabled={loading}
              title={eq.query}
              className="px-2.5 py-1 rounded-full bg-slate-900/90 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-300 text-xs whitespace-nowrap transition-colors shrink-0 disabled:opacity-50"
            >
              {eq.label}
            </button>
          ))}
        </div>
      </div>

      {/* Input Box */}
      <div className="pt-1">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit();
          }}
          className="relative flex items-center"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={loading}
            placeholder="Ask about ASRS incident reports, e.g. 'Show report 1574675' or 'Runway incursions at ORD'..."
            className="w-full bg-slate-900 border border-slate-800 focus:border-sky-500 rounded-xl px-4 py-3.5 pr-24 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-sky-500 transition-all shadow-lg"
          />

          <div className="absolute right-2 flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleReset}
              title="Reset conversation"
              className="p-2 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="p-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white disabled:opacity-40 disabled:hover:bg-sky-600 transition-colors shadow-sm"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </form>
        <p className="text-[11px] text-slate-400 mt-1.5 text-center">
          AeroSafety queries NASA ASRS reports stored in Neon PostgreSQL • ASRS reports are voluntary submissions and not official NTSB accident findings.
        </p>
      </div>
    </div>
  );
};
