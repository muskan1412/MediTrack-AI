import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  Send,
  Bot,
  User,
  Shield,
  Clock,
  AlertCircle,
  HelpCircle,
  ChevronRight,
  Search,
  BookOpen,
  Pill,
  ThermometerSnowflake,
  FileCheck,
  AlertTriangle,
  Info,
  RefreshCw,
  Copy,
  Check,
  ExternalLink,
  Lock,
} from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import ConfirmModal from '../../components/common/ConfirmModal';
import { useToast } from '../../context/ToastContext';

export default function AIMedicineAssistant() {
  const toast = useToast();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('chat'); // 'chat' | 'search'
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  // AI Backend Status
  const [aiStatus, setAiStatus] = useState({
    isConfigured: false,
    mode: 'DEMO_MODE',
    statusLabel: 'Checking AI status...',
    message: '',
  });

  // Chat State
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: `Hello ${user?.name || 'there'}! I am **MEDTRACK AI**, your clinical pharmacology and medicine safety assistant.

I can assist with:
- **General Medicine Uses & Indications**: Evidence-based therapeutic classes and mechanisms.
- **Common Side Effects**: Anticipated adverse reaction profiles.
- **Precautions & Contraindications**: Renal, hepatic, geriatric, and drug-drug cautions.
- **Proper Storage Instructions**: Room temperature vs. cold-chain refrigeration guidelines.
- **Prescription Requirements**: Identification of Rx-only vs. OTC formulations.

*Ask a question below or switch to the **Medicine Information Search** tab for structured monographs.*`,
      source: 'MEDTRACK Clinical Formulary Engine',
      isDemoMode: true,
      timestamp: new Date(),
    },
  ]);

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState(null);
  const messagesEndRef = useRef(null);

  // Search Monograph State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);
  const [monograph, setMonograph] = useState(null);
  const [searchError, setSearchError] = useState('');

  const suggestedPrompts = [
    'Uses and common side effects of Metformin',
    'Explain the interaction between Warfarin and Aspirin',
    'How should reconstituted Amoxicillin suspension be stored?',
    'What are the black-box warnings for Lisinopril in pregnancy?',
    'What happens if someone takes expired antibiotics?',
    'Storage temperature requirements for Insulin glargine',
  ];

  const quickMonographs = [
    'Amoxicillin',
    'Metformin',
    'Warfarin',
    'Lisinopril',
    'Atorvastatin',
    'Albuterol',
  ];

  useEffect(() => {
    fetchAiStatus();
  }, []);

  const fetchAiStatus = async () => {
    try {
      const res = await api.get('/ai/status');
      if (res.data.success && res.data.status) {
        setAiStatus(res.data.status);
      }
    } catch (e) {
      console.warn('Failed to fetch AI status, assuming Demo Mode:', e);
      setAiStatus({
        isConfigured: false,
        mode: 'DEMO_MODE',
        statusLabel: 'DEMO MODE: Gemini API Key Not Configured (Using Clinical Formulary Knowledge Base)',
        message: 'System is operating via curated pharmacological safety monographs and clinical rules.',
      });
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (activeTab === 'chat') {
      scrollToBottom();
    }
  }, [messages, loading, activeTab]);

  const handleSend = async (queryText) => {
    const q = queryText || input;
    if (!q.trim() || loading) return;

    const userMsg = {
      role: 'user',
      text: q,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      // Pass recent messages as history for context
      const historyPayload = messages.slice(-4).map((m) => ({
        role: m.role,
        text: m.text,
      }));

      const res = await api.post('/ai/chat', { prompt: q, history: historyPayload });
      if (res.data.success) {
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            text: res.data.answer,
            source: res.data.source || 'MEDTRACK AI Clinical Engine',
            isDemoMode: res.data.isDemoMode,
            timestamp: new Date(),
          },
        ]);
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: 'Apologies, I encountered an issue querying the clinical pharmacology engine. Please verify network connectivity or check system settings.',
          source: 'Error Handler',
          isDemoMode: true,
          timestamp: new Date(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleCopyMessage = (text, idx) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(idx);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const handleClearChat = () => {
    setClearConfirmOpen(true);
  };

  const executeClearChat = () => {
    setMessages([
      {
        role: 'assistant',
        text: `Conversation cleared. How can I assist your clinical practice or medicine safety review today?`,
        source: 'MEDTRACK Clinical Formulary Engine',
        isDemoMode: aiStatus.mode === 'DEMO_MODE',
        timestamp: new Date(),
      },
    ]);
    setClearConfirmOpen(false);
    toast.info('Conversation history cleared');
  };

  const handleSearchMedicine = async (name) => {
    const target = name || searchQuery;
    if (!target.trim()) return;

    setSearchLoading(true);
    setSearchError('');
    setMonograph(null);

    try {
      const res = await api.post('/ai/medicine-info', { medicineName: target.trim() });
      if (res.data.success && res.data.data) {
        setMonograph(res.data.data);
      } else {
        setSearchError('No pharmacological monograph found for this query.');
      }
    } catch (err) {
      setSearchError(err.response?.data?.message || 'Failed to retrieve medicine information.');
    } finally {
      setSearchLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Header & AI Integration Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-teal-600 to-sky-500 text-white flex items-center justify-center shadow-md shadow-teal-500/20">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-navy-950">AI Medicine Assistant</h1>
              {aiStatus.isConfigured ? (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                  Live Gemini 1.5 Connected
                </span>
              ) : (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-200 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-600" />
                  DEMO MODE (Clinical Knowledge Base)
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">
              Pharmacology reference, storage instructions, side effects, and clinical drug safety verification
            </p>
          </div>
        </div>

        {/* Demo Mode Notice Pill */}
        {!aiStatus.isConfigured && (
          <div className="text-[11px] bg-amber-50 border border-amber-200 text-amber-900 px-3 py-1.5 rounded-xl flex items-center gap-1.5 max-w-md">
            <Info className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong>Demo Mode Active:</strong> Operating via curated clinical monographs. Configure{' '}
              <code className="bg-amber-100 px-1 rounded font-mono text-[10px]">GEMINI_API_KEY</code> in{' '}
              <code className="bg-amber-100 px-1 rounded font-mono text-[10px]">.env</code> for live generative AI.
            </span>
          </div>
        )}
      </div>

      {/* Tabs Switcher */}
      <div className="flex items-center gap-2 border-b border-slate-200">
        <button
          onClick={() => setActiveTab('chat')}
          className={`pb-3 px-3 text-xs font-bold transition-all border-b-2 flex items-center gap-2 ${
            activeTab === 'chat'
              ? 'border-teal-600 text-teal-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Bot className="w-4 h-4" />
          <span>Conversational Safety Chatbot</span>
        </button>
        <button
          onClick={() => setActiveTab('search')}
          className={`pb-3 px-3 text-xs font-bold transition-all border-b-2 flex items-center gap-2 ${
            activeTab === 'search'
              ? 'border-teal-600 text-teal-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Search className="w-4 h-4" />
          <span>Medicine Information Search</span>
        </button>
      </div>

      {activeTab === 'chat' ? (
        /* CHATBOT VIEW */
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm flex flex-col h-[calc(100vh-14rem)] min-h-[520px] overflow-hidden">
          {/* Messages Stream */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
            {messages.map((m, idx) => {
              const isUser = m.role === 'user';
              return (
                <div
                  key={idx}
                  className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : ''}`}
                >
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 font-bold text-xs ${
                      isUser
                        ? 'bg-navy-900 text-white'
                        : 'bg-teal-50 text-teal-700 border border-teal-200'
                    }`}
                  >
                    {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                  </div>

                  <div
                    className={`max-w-2xl rounded-2xl p-4 text-xs leading-relaxed space-y-2.5 ${
                      isUser
                        ? 'bg-navy-900 text-white rounded-tr-none'
                        : 'bg-slate-50 border border-slate-200/80 text-slate-800 rounded-tl-none'
                    }`}
                  >
                    <div className="whitespace-pre-wrap leading-relaxed">{m.text}</div>

                    {!isUser && (
                      <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-[10px] text-slate-400">
                        <div className="flex items-center gap-1.5">
                          {m.isDemoMode ? (
                            <span className="font-semibold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                              Demo Mode
                            </span>
                          ) : (
                            <span className="font-semibold text-teal-700 bg-teal-50 px-1.5 py-0.5 rounded border border-teal-200">
                              Live AI
                            </span>
                          )}
                          <span>{m.source}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleCopyMessage(m.text, idx)}
                            className="hover:text-slate-600 transition-colors flex items-center gap-1"
                            title="Copy response"
                          >
                            {copiedIndex === idx ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-600" />
                                <span className="text-emerald-600">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                          <span>{new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {loading && (
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0 border border-teal-200">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs text-slate-500 rounded-tl-none flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-teal-500 animate-bounce" />
                  <div className="w-2 h-2 rounded-full bg-teal-500 animate-bounce [animation-delay:0.2s]" />
                  <div className="w-2 h-2 rounded-full bg-teal-500 animate-bounce [animation-delay:0.4s]" />
                  <span className="text-[11px] font-medium ml-1">Evaluating pharmacological evidence...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Suggested Queries Chips */}
          <div className="px-4 py-2 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between gap-2 overflow-x-auto text-xs">
            <div className="flex items-center gap-2 overflow-x-auto py-0.5">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider shrink-0">
                Suggested Questions:
              </span>
              {suggestedPrompts.map((prompt, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleSend(prompt)}
                  className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:border-teal-400 hover:text-teal-700 text-[11px] shrink-0 transition-colors shadow-2xs font-medium"
                >
                  {prompt}
                </button>
              ))}
            </div>

            <button
              onClick={handleClearChat}
              className="text-[11px] text-slate-400 hover:text-rose-600 font-medium shrink-0 ml-2"
              title="Clear Chat"
            >
              Clear Chat
            </button>
          </div>

          {/* Input Bar */}
          <div className="p-4 border-t border-slate-100 bg-white space-y-2">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about medicine safety, side effects, precautions, storage rules, or interactions..."
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="px-4 py-2.5 rounded-xl bg-navy-900 text-white font-bold text-xs hover:bg-navy-800 disabled:opacity-50 transition-all flex items-center gap-1.5 shadow-sm"
              >
                <span>Ask AI</span>
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>

            {/* Strict AI Safety Medical Disclaimer */}
            <div className="flex items-center justify-center gap-1.5 text-[10px] text-slate-400">
              <Shield className="w-3.5 h-3.5 text-teal-600 shrink-0" />
              <span>
                <strong>Clinical AI Safety Rule:</strong> MEDTRACK AI does not diagnose conditions, prescribe medications, or recommend dosage changes. Consult a licensed physician or pharmacist.
              </span>
            </div>
          </div>
        </div>
      ) : (
        /* STRUCTURED MEDICINE INFORMATION SEARCH VIEW */
        <div className="space-y-6">
          {/* Search Box */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm space-y-4">
            <div>
              <h3 className="font-bold text-navy-950 text-sm flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-teal-600" />
                <span>Search Clinical Medicine Monograph</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Retrieve structured clinical data: therapeutic category, general uses, side effects, precautions, storage instructions, and prescription requirements
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSearchMedicine();
              }}
              className="flex items-center gap-2"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Enter brand or generic medicine name (e.g., Amoxicillin, Metformin, Warfarin, Lipitor)..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={searchLoading || !searchQuery.trim()}
                className="px-5 py-2.5 rounded-xl bg-navy-900 text-white font-bold text-xs hover:bg-navy-800 disabled:opacity-50 transition-all shadow-md flex items-center gap-1.5"
              >
                {searchLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                <span>{searchLoading ? 'Searching...' : 'Search Monograph'}</span>
              </button>
            </form>

            {/* Quick buttons */}
            <div className="flex items-center gap-2 overflow-x-auto pt-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider shrink-0">
                Quick Lookups:
              </span>
              {quickMonographs.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => {
                    setSearchQuery(name);
                    handleSearchMedicine(name);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 hover:border-teal-400 hover:text-teal-700 text-[11px] font-medium transition-colors"
                >
                  {name}
                </button>
              ))}
            </div>
          </div>

          {searchError && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{searchError}</span>
            </div>
          )}

          {/* Monograph Display */}
          {monograph && (
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-6 animate-fade-in">
              {/* Monograph Header */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-navy-950">{monograph.medicineName}</h2>
                    <span className="font-mono text-xs text-slate-500">
                      ({monograph.genericName})
                    </span>
                    {monograph.isVerified ? (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                        Clinical Verified
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                        Unverified Compound
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mt-1.5">
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-semibold">
                      Category: {monograph.category}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-800 text-[11px] font-bold border border-teal-200">
                      {monograph.prescriptionRequirement}
                    </span>
                    {monograph.brandNames && monograph.brandNames.length > 0 && (
                      <span className="text-[11px] text-slate-400">
                        Brands: {monograph.brandNames.join(', ')}
                      </span>
                    )}
                  </div>
                </div>

                <div className="text-[10px] text-slate-400 text-right">
                  <div>Source: {monograph.source}</div>
                  {monograph.isDemoMode && (
                    <span className="text-amber-700 font-semibold">Demo Clinical Monograph</span>
                  )}
                </div>
              </div>

              {/* Grid of Monograph Sections */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* General Medicine Uses */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <h4 className="font-bold text-xs text-navy-950 uppercase tracking-wider flex items-center gap-1.5">
                    <FileCheck className="w-4 h-4 text-teal-600" />
                    <span>General Medicine Uses & Approved Indications</span>
                  </h4>
                  <ul className="space-y-1.5 text-xs text-slate-700 pl-4 list-disc marker:text-teal-600">
                    {monograph.generalUses?.map((use, i) => (
                      <li key={i}>{use}</li>
                    ))}
                  </ul>
                </div>

                {/* Common Side Effects */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <h4 className="font-bold text-xs text-navy-950 uppercase tracking-wider flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                    <span>Common Side Effects & Adverse Reactions</span>
                  </h4>
                  <ul className="space-y-1.5 text-xs text-slate-700 pl-4 list-disc marker:text-amber-500">
                    {monograph.commonSideEffects?.map((se, i) => (
                      <li key={i}>{se}</li>
                    ))}
                  </ul>
                </div>

                {/* Precautions & Contraindications */}
                <div className="p-4 rounded-xl bg-rose-50/50 border border-rose-200 space-y-2">
                  <h4 className="font-bold text-xs text-rose-900 uppercase tracking-wider flex items-center gap-1.5">
                    <Shield className="w-4 h-4 text-rose-600" />
                    <span>Precautions & Clinical Contraindications</span>
                  </h4>
                  <ul className="space-y-1.5 text-xs text-rose-800 pl-4 list-disc marker:text-rose-500">
                    {monograph.precautions?.map((pre, i) => (
                      <li key={i}>{pre}</li>
                    ))}
                  </ul>
                </div>

                {/* Storage Instructions */}
                <div className="p-4 rounded-xl bg-sky-50/50 border border-sky-200 space-y-2">
                  <h4 className="font-bold text-xs text-sky-900 uppercase tracking-wider flex items-center gap-1.5">
                    <ThermometerSnowflake className="w-4 h-4 text-sky-600" />
                    <span>Clinical Storage Instructions</span>
                  </h4>
                  <p className="text-xs text-sky-950 leading-relaxed font-medium">
                    {monograph.storageInstructions}
                  </p>
                </div>
              </div>

              {/* Reliable References */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-bold text-[10px] text-slate-500 uppercase tracking-wider block">
                    Verified Compendia References:
                  </span>
                  <span className="text-slate-700 font-medium">
                    {monograph.reliableReferences?.join(' • ')}
                  </span>
                </div>
              </div>

              {/* Mandatory Medical Disclaimer */}
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] leading-relaxed flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  <strong>CLINICAL DISCLAIMER:</strong> {monograph.disclaimer}
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Clear Chat Confirmation */}
      <ConfirmModal
        isOpen={clearConfirmOpen}
        title="Clear Consultation Session"
        message="Are you sure you want to clear your current AI clinical consultation conversation? This session's temporary chat history will be reset."
        confirmText="Clear Chat"
        cancelText="Cancel"
        variant="warning"
        onClose={() => setClearConfirmOpen(false)}
        onConfirm={executeClearChat}
      />
    </div>
  );
}
