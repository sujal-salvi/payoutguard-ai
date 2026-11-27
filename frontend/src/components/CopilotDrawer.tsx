import React, { useState, useRef, useEffect } from 'react';
import { useWorkspace, DEMO_RESTAURANT_ID } from '../context/WorkspaceContext';
import { useT, useLang } from '../i18n';
import { startSpeechRecognition, isSpeechSupported } from '../lib/speech';
import { apiClient } from '../lib/api';
import { 
  Bot, 
  X, 
  Send, 
  Sparkles, 
  CheckCircle2, 
  AlertCircle, 
  FileText, 
  ArrowRight,
  ExternalLink,
  RotateCcw,
  HelpCircle,
  Mic,
  MicOff
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface ActionButton {
  label: string;
  url: string;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
  referencedOrders?: string[];
  evidenceTrail?: string[];
  suggestedActions?: string[];
  actionButtons?: ActionButton[];
  disputeDraft?: any;
}

interface CopilotDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  initialQuery?: string;
  onClearInitialQuery?: () => void;
}

export const CopilotDrawer: React.FC<CopilotDrawerProps> = ({ 
  isOpen, 
  onClose, 
  initialQuery,
  onClearInitialQuery 
}) => {
  const t = useT();
  const { lang } = useLang();
  const { currentRestaurant, selectedOutletId } = useWorkspace();
  const navigate = useNavigate();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const getLocalizedInitialMessage = (): Message => ({
    role: 'assistant',
    content: t(
      'copilot_welcome',
      "Namaste! I am your PayoutGuard Assistant.\n\n" +
      "I read your restaurant's order bills, platform payout sheets, and official commission agreements to make sure no platform underpays you.\n\n" +
      "Ask me anything in plain words: Why was an order cut? Which payments are missing? Or let me draft a claim letter for you."
    ),
    suggestedActions: [
      lang === 'hi' ? "भुगतान में कटौती क्यों हुई?" : lang === 'mr' ? "पेमेंटमध्ये कपात का झाली?" : "Why is my payment less?",
      lang === 'hi' ? "कौन से ऑर्डर्स की जाँच करनी चाहिए?" : lang === 'mr' ? "कोणत्या ऑर्डर्स तपासणे आवश्यक आहे?" : "Which orders need checking?",
      lang === 'hi' ? "मुझे कितने पैसे मिलने चाहिए?" : lang === 'mr' ? "मला किती पैसे मिळायला हवेत?" : "How much money should I receive?",
      lang === 'hi' ? "प्लेटफॉर्म फीस का विवरण समझाएं" : lang === 'mr' ? "प्लॅटफॉर्म शुल्काचा तपशील सांगा" : "Explain my platform fees"
    ],
    actionButtons: [
      { label: t('check_payouts_cta', "Check My Payouts"), url: "/audit" },
      { label: t('nav_overview', "My Business Overview"), url: "/" }
    ]
  });

  const [inputQuery, setInputQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speechActive, setSpeechActive] = useState(false);
  const [messages, setMessages] = useState<Message[]>([getLocalizedInitialMessage()]);
  const activeRecognitionRef = useRef<any>(null);

  // Sync initial message language when user toggles language if conversation hasn't started
  useEffect(() => {
    if (messages.length === 1 && messages[0].role === 'assistant') {
      setMessages([getLocalizedInitialMessage()]);
    }
  }, [lang]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [messages, isOpen]);

  const handleResetConversation = () => {
    setMessages([getLocalizedInitialMessage()]);
    setInputQuery('');
  };

  const handleToggleVoice = () => {
    if (!isSpeechSupported()) {
      alert(t('speech_unsupported', 'Voice recognition is not supported in this browser. Please use Chrome or Edge.'));
      return;
    }

    if (isListening) {
      activeRecognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    setIsListening(true);
    const recognition = startSpeechRecognition({
      lang,
      onInterim: (text) => {
        setInputQuery(text);
      },
      onFinal: (text) => {
        setInputQuery(text);
        setIsListening(false);
        handleSend(text);
      },
      onError: (err) => {
        console.warn('Speech error:', err);
        setIsListening(false);
      },
      onEnd: () => {
        setIsListening(false);
      }
    });

    activeRecognitionRef.current = recognition;
  };

  const handleSend = async (queryText?: string) => {
    const q = (queryText || inputQuery).trim();
    if (!q || isLoading) return;

    // Stop listening if speaking
    if (isListening) {
      activeRecognitionRef.current?.stop();
      setIsListening(false);
    }

    // Use active restaurant or safe fallback
    const effectiveRestId = currentRestaurant?.id || DEMO_RESTAURANT_ID;

    // Add user message
    const userMsg: Message = { role: 'user', content: q };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setInputQuery('');
    setIsLoading(true);

    // Format conversation history for context awareness
    const historyPayload = messages.map((m) => ({
      role: m.role,
      content: m.content,
      referenced_order_ids: m.referencedOrders || []
    }));

    try {
      const res = await apiClient('/copilot/query', {
        method: 'POST',
        body: JSON.stringify({
          restaurant_id: effectiveRestId,
          outlet_id: selectedOutletId === 'all' ? null : selectedOutletId,
          query: q,
          lang: lang,
          conversation_history: historyPayload
        }),
      });

      const assistantMsg: Message = {
        role: 'assistant',
        content: res.response,
        referencedOrders: res.referenced_order_ids,
        evidenceTrail: res.evidence_trail,
        suggestedActions: res.suggested_actions,
        actionButtons: res.action_buttons,
        disputeDraft: res.generated_dispute_draft,
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `Sorry, there was a problem checking that: ${err.message || 'Failed to process question'}.`,
          actionButtons: [
            { label: t('check_payouts_cta', "Check My Payouts"), url: "/audit" },
            { label: t('nav_overview', "My Business Overview"), url: "/" }
          ]
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && initialQuery) {
      handleSend(initialQuery);
      if (onClearInitialQuery) onClearInitialQuery();
    }
  }, [isOpen, initialQuery]);

  const handleActionClick = (url: string) => {
    onClose();
    navigate(url);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 w-full sm:w-[440px] md:w-[480px] bg-white shadow-2xl z-50 flex flex-col border-l border-slate-200 animate-in slide-in-from-right duration-200">
      {/* Header */}
      <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between bg-brand-900 text-white shrink-0">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold flex items-center gap-1.5">
              Ask PayoutGuard <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            </h2>
            <p className="text-[10px] text-brand-300">Your Restaurant Financial Assistant</p>
          </div>
        </div>

        <div className="flex items-center space-x-1">
          <button
            onClick={handleResetConversation}
            title="Start New Conversation"
            className="text-brand-300 hover:text-white p-1.5 rounded-md hover:bg-brand-800 transition"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            onClick={onClose}
            className="text-brand-300 hover:text-white p-1.5 rounded-md hover:bg-brand-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[92%] rounded-xl px-4 py-3 text-xs leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-brand-900 text-white shadow-sm'
                  : 'bg-white text-slate-800 border border-slate-200 shadow-sm'
              }`}
            >
              {msg.role === 'assistant' && (
                <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-slate-100 text-[10px] text-emerald-700 font-semibold font-mono">
                  <span>{t('copilot_checked_contract', 'CHECKED AGAINST CONTRACT')}</span>
                  <span>{t('copilot_verified_record', 'VERIFIED RECORD')}</span>
                </div>
              )}

              <div className="whitespace-pre-line prose prose-xs">
                {msg.content}
              </div>

              {/* Referenced Evidence Trail */}
              {msg.evidenceTrail && msg.evidenceTrail.length > 0 && (
                <div className="mt-3 pt-2 border-t border-slate-100 space-y-1">
                  <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block">
                    {t('copilot_proof_title', 'Supporting Proof from Platform Reports:')}
                  </span>
                  {msg.evidenceTrail.slice(0, 4).map((ev, i) => (
                    <div key={i} className="text-[11px] text-slate-600 bg-slate-50 px-2 py-1 rounded border border-slate-100 font-mono">
                      {ev}
                    </div>
                  ))}
                </div>
              )}

              {/* Action Buttons (Deep Navigation) */}
              {msg.actionButtons && msg.actionButtons.length > 0 && (
                <div className="mt-3 pt-2 border-t border-slate-100 flex flex-wrap gap-2">
                  {msg.actionButtons.map((btn, bIdx) => (
                    <button
                      key={bIdx}
                      onClick={() => handleActionClick(btn.url)}
                      className="px-2.5 py-1.5 bg-brand-50 hover:bg-brand-100 text-brand-900 border border-brand-200 text-[11px] font-medium rounded-lg shadow-2xs flex items-center space-x-1.5 transition"
                    >
                      <span>{btn.label}</span>
                      <ArrowRight className="w-3 h-3 text-brand-700" />
                    </button>
                  ))}
                </div>
              )}

              {/* Dispute Draft Action */}
              {msg.disputeDraft && (
                <div className="mt-3 p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[11px] font-semibold text-emerald-900 block">
                        Claim Letter Draft Ready
                      </span>
                      <span className="text-[10px] text-emerald-700">
                        Payment Difference: ₹{msg.disputeDraft.amount} ({msg.disputeDraft.platform_order_id})
                      </span>
                    </div>
                    <button
                      onClick={() => handleActionClick('/disputes')}
                      className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-medium rounded shadow-sm flex items-center space-x-1 transition"
                    >
                      <span>Review Claim Letter</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Action Suggestion Chips */}
            {msg.suggestedActions && (
              <div className="mt-2 flex flex-wrap gap-1.5 max-w-[92%]">
                {msg.suggestedActions.map((action, i) => (
                  <button
                    key={i}
                    onClick={() => handleSend(action)}
                    className="text-[11px] text-slate-700 hover:text-brand-900 bg-white hover:bg-slate-100 border border-slate-300 rounded-full px-2.5 py-1 transition shadow-2xs"
                  >
                    {action}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}

        {isLoading && (
          <div className="flex items-center space-x-2 text-slate-500 text-xs py-2">
            <Bot className="w-4 h-4 animate-bounce text-brand-600" />
            <span>{t('copilot_checking', 'Checking your orders and platform statements...')}</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Form */}
      <div className="p-3 border-t border-slate-200 bg-white shrink-0">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center space-x-2"
        >
          <button
            type="button"
            onClick={handleToggleVoice}
            title={isListening ? t('copilot_listening', 'Listening...') : t('copilot_voice_btn', 'Voice Input')}
            className={`p-2 rounded-lg border transition cursor-pointer ${
              isListening
                ? 'bg-rose-500 text-white border-rose-600 animate-pulse'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'
            }`}
          >
            {isListening ? <MicOff className="w-4 h-4 animate-bounce" /> : <Mic className="w-4 h-4" />}
          </button>
          <input
            ref={inputRef}
            type="text"
            value={inputQuery}
            onChange={(e) => setInputQuery(e.target.value)}
            placeholder={isListening ? t('copilot_listening', 'Listening... speak now') : t('copilot_ask_placeholder', 'Ask in English, Hindi, or Marathi...')}
            className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-700 text-slate-800"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={!inputQuery.trim() || isLoading}
            title={t('copilot_send_btn', 'Send Question')}
            className="p-2 bg-brand-900 hover:bg-brand-800 disabled:opacity-50 text-white rounded-lg transition cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
