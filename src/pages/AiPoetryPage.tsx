import React, { useEffect, useRef, useState } from 'react';
import {
  Copy,
  Mic,
  MicOff,
  Plus,
  RefreshCw,
  Save,
  Send,
  Sparkles,
  Trash2,
  Volume2,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { POETRY_CATEGORIES, POETRY_LANGUAGES } from '../data/categoriesAndLanguages';
import { db, safeId, timestampToIso } from '../lib/firebase';
import type { AiConversationRecord, AiMessageRecord, AiServerStatus } from '../types';

const AI_FEATURES = [
  { id: 'urdu_poetry', label: 'اردو شاعری لکھیں', sample: 'محبت پر چار خوبصورت اشعار لکھو۔' },
  { id: 'punjabi_poetry', label: 'پنجابی شاعری', sample: 'پنجابی شاہ مکھی میں اداس غزل لکھو۔' },
  { id: 'two_line', label: 'دو سطری شعر', sample: 'انتظار پر ایک گہرا دو سطری شعر کہو۔' },
  { id: 'four_line', label: 'چار اشعار (قطعہ)', sample: 'وفا اور دوستی پر چار اشعار لکھو۔' },
  { id: 'ghazal', label: 'مکمل غزل', sample: 'شامِ تنہائی پر پانچ اشعار کی غزل لکھو۔' },
  { id: 'english_poetry', label: 'English Poetry', sample: 'Write beautiful poetry about friendship.' },
  { id: 'translate', label: 'شاعری کا ترجمہ', sample: 'اس شعر کا انگریزی میں شاعرانہ ترجمہ کرو۔' },
  { id: 'improve', label: 'شاعری بہتر بنائیں', sample: 'اس شاعری کے وزن اور الفاظ کو بہتر بنا دو۔' },
  { id: 'rhyme', label: 'قافیہ تلاش کریں', sample: 'شام، نام، پیغام کے ہم قافیہ الفاظ بتائیں۔' },
  { id: 'explain', label: 'تشریح کریں', sample: 'اس شعر کی آسان اردو میں تشریح کرو۔' },
  { id: 'title', label: 'عنوان تجویز کریں', sample: 'اداس شاعری کے لیے پانچ خوبصورت عنوانات دو۔' },
  { id: 'image_text', label: 'امیج کے لیے مختصر شعر', sample: 'سوشل میڈیا تصویر کے لیے مختصر سنہری شعر لکھو۔' },
];

interface AiPoetryPageProps {
  onToast: (msg: string) => void;
  onSaveToMyPoetry: (payload: { title: string; text: string; language: string; categoryId: string; submitForApproval: boolean }) => Promise<void>;
  onOpenStudioWithText: (text: string, title?: string) => void;
  onRequireLogin: () => void;
}

export const AiPoetryPage: React.FC<AiPoetryPageProps> = ({
  onToast,
  onSaveToMyPoetry,
  onOpenStudioWithText,
  onRequireLogin,
}) => {
  const { account } = useAuth();
  const [status, setStatus] = useState<AiServerStatus | null>(null);
  const [selectedModel, setSelectedModel] = useState<string>('gemini-helium');
  const [selectedLanguage, setSelectedLanguage] = useState<string>('Urdu');
  const [selectedFeature, setSelectedFeature] = useState<string>('urdu_poetry');
  const [conversations, setConversations] = useState<AiConversationRecord[]>([]);
  const [activeConvId, setActiveConvId] = useState<string>('local_conv_1');
  const [messages, setMessages] = useState<AiMessageRecord[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [listening, setListening] = useState(false);
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  const loadServerStatus = async () => {
    try {
      const res = await fetch('/api/ai/status');
      if (res.ok) {
        const data = (await res.json()) as AiServerStatus;
        setStatus(data);
        setSelectedModel(data.selectedModel || 'gemini-helium');
      }
    } catch {
      // ignore offline status fetch
    }
  };

  useEffect(() => {
    void loadServerStatus();
  }, []);

  // Load user's private AI conversations from Firestore
  useEffect(() => {
    if (!account) {
      setConversations([]);
      setActiveConvId('guest_conv');
      return;
    }
    let active = true;
    const load = async () => {
      try {
        const q = query(
          collection(db, 'aiConversations'),
          where('ownerId', '==', account.uid),
          limit(30),
        );
        const snap = await getDocs(q);
        if (!active) return;
        const list: AiConversationRecord[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              ownerId: String(data.ownerId || ''),
              title: String(data.title || 'نئی گفتگو'),
              model: String(data.model || 'gemini-helium'),
              createdAtIso: timestampToIso(data.createdAt),
              updatedAtIso: timestampToIso(data.updatedAt),
            };
          })
          .sort((a, b) => b.updatedAtIso.localeCompare(a.updatedAtIso));
        setConversations(list);
        if (list.length > 0) {
          setActiveConvId(list[0].id);
        } else {
          setActiveConvId('');
        }
      } catch {
        // non-blocking
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [account]);

  // Load messages for active conversation
  useEffect(() => {
    if (!account || !activeConvId || activeConvId === 'guest_conv') return;
    let active = true;
    const loadMsgs = async () => {
      try {
        const q = query(
          collection(db, 'aiMessages'),
          where('ownerId', '==', account.uid),
          where('conversationId', '==', activeConvId),
          limit(60),
        );
        const snap = await getDocs(q);
        if (!active) return;
        const rows: AiMessageRecord[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              ownerId: String(data.ownerId || ''),
              conversationId: String(data.conversationId || ''),
              role: data.role === 'assistant' ? ('assistant' as const) : ('user' as const),
              content: String(data.content || ''),
              language: String(data.language || 'Urdu'),
              createdAtIso: timestampToIso(data.createdAt),
            };
          })
          .sort((a, b) => a.createdAtIso.localeCompare(b.createdAtIso));
        setMessages(rows);
      } catch {
        if (active) setMessages([]);
      }
    };
    void loadMsgs();
    return () => {
      active = false;
    };
  }, [account, activeConvId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const startNewChat = () => {
    setActiveConvId(account ? '' : 'guest_conv');
    setMessages([]);
    setErrorMsg('');
  };

  const handleDeleteConversation = async (convId: string) => {
    if (!account) return;
    try {
      await deleteDoc(doc(db, 'aiConversations', convId));
      setConversations((prev) => prev.filter((c) => c.id !== convId));
      if (activeConvId === convId) {
        setActiveConvId('');
        setMessages([]);
      }
      onToast('چیٹ ہسٹری حذف کر دی گئی۔');
    } catch {
      onToast('چیٹ حذف نہ ہو سکی۔');
    }
  };

  const toggleVoiceInput = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (ev: { results: ArrayLike<{ 0: { transcript: string } }> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (ev: { results: ArrayLike<{ 0: { transcript: string } }> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
    };

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Rec) {
      onToast('آپ کا براؤزر وائس ان پٹ کو سپورٹ نہیں کرتا۔');
      return;
    }
    const rec = new Rec();
    rec.lang = selectedLanguage === 'English' ? 'en-US' : selectedLanguage === 'Hindi' ? 'hi-IN' : 'ur-PK';
    rec.interimResults = false;
    rec.onresult = (ev) => {
      const transcript = ev.results[0]?.[0]?.transcript || '';
      if (transcript) {
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const sendPrompt = async (promptText: string, isRegenerate = false) => {
    const clean = promptText.trim();
    if (!clean || loading) return;
    setErrorMsg('');
    setLoading(true);

    let convId = activeConvId;

    // Create private Firestore conversation if logged in
    if (account && (!convId || convId === 'guest_conv')) {
      convId = safeId('conv');
      const title = clean.slice(0, 48);
      try {
        await setDoc(doc(db, 'aiConversations', convId), {
          ownerId: account.uid,
          title,
          model: selectedModel,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setConversations((prev) => [
          {
            id: convId,
            ownerId: account.uid,
            title,
            model: selectedModel,
            createdAtIso: new Date().toISOString(),
            updatedAtIso: new Date().toISOString(),
          },
          ...prev,
        ]);
        setActiveConvId(convId);
      } catch {
        // continue gracefully
      }
    }

    const userMsg: AiMessageRecord = {
      id: safeId('msg_u'),
      ownerId: account?.uid || 'guest',
      conversationId: convId || 'guest_conv',
      role: 'user',
      content: clean,
      language: selectedLanguage,
      createdAtIso: new Date().toISOString(),
    };

    const nextHistory = isRegenerate ? messages.slice(0, -1) : [...messages, userMsg];
    if (!isRegenerate) {
      setMessages(nextHistory);
      setInput('');
      if (account && convId) {
        try {
          await setDoc(doc(db, 'aiMessages', userMsg.id), {
            ownerId: account.uid,
            conversationId: convId,
            role: 'user',
            content: clean.slice(0, 12000),
            language: selectedLanguage,
            createdAt: serverTimestamp(),
          });
        } catch {
          // non-blocking
        }
      }
    }

    try {
      const apiMessages = nextHistory.slice(-12).map((m) => ({
        role: m.role,
        content: m.content,
      }));
      if (isRegenerate) {
        apiMessages.push({ role: 'user', content: clean });
      }

      const featureLabel = AI_FEATURES.find((f) => f.id === selectedFeature)?.label || 'poetry_chat';
      const endpoint = apiMessages.length <= 1 ? '/api/ai/poetry' : '/api/ai/chat';
      const body =
        endpoint === '/api/ai/poetry'
          ? {
              prompt: clean,
              feature: featureLabel,
              language: selectedLanguage,
              model: selectedModel,
            }
          : {
              messages: apiMessages,
              language: selectedLanguage,
              model: selectedModel,
            };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as { text?: string; error?: string; code?: string };

      if (!res.ok || !data.text) {
        const msg = data.error || 'AI جواب حاصل نہیں ہو سکا۔';
        setErrorMsg(msg);
        if (account) {
          try {
            await setDoc(doc(db, 'aiUsageRecords', safeId('aiu')), {
              ownerId: account.uid,
              feature: featureLabel,
              model: selectedModel,
              status: data.code === 'QUOTA_EXHAUSTED' ? 'quota_exceeded' : 'error',
              createdAt: serverTimestamp(),
            });
          } catch {
            // ignore
          }
        }
        await loadServerStatus();
        return;
      }

      const assistantMsg: AiMessageRecord = {
        id: safeId('msg_a'),
        ownerId: account?.uid || 'guest',
        conversationId: convId || 'guest_conv',
        role: 'assistant',
        content: data.text,
        language: selectedLanguage,
        createdAtIso: new Date().toISOString(),
      };
      setMessages([...nextHistory, assistantMsg]);

      if (account && convId) {
        try {
          await setDoc(doc(db, 'aiMessages', assistantMsg.id), {
            ownerId: account.uid,
            conversationId: convId,
            role: 'assistant',
            content: data.text.slice(0, 12000),
            language: selectedLanguage,
            createdAt: serverTimestamp(),
          });
          await updateDoc(doc(db, 'aiConversations', convId), {
            updatedAt: serverTimestamp(),
          });
          await setDoc(doc(db, 'aiUsageRecords', safeId('aiu')), {
            ownerId: account.uid,
            feature: featureLabel,
            model: selectedModel,
            status: 'success',
            createdAt: serverTimestamp(),
          });
        } catch {
          // non-blocking
        }
      }
      await loadServerStatus();
    } catch {
      setErrorMsg('انٹرنیٹ یا سرور سے رابطہ قائم نہ ہو سکا۔ براہِ کرم دوبارہ کوشش کریں۔');
    } finally {
      setLoading(false);
    }
  };

  const speakText = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = selectedLanguage === 'English' ? 'en-US' : selectedLanguage === 'Hindi' ? 'hi-IN' : 'ur-PK';
    u.rate = 0.88;
    window.speechSynthesis.speak(u);
  };

  const handleSaveAiPoem = async (text: string, submitForApproval: boolean) => {
    if (!account) {
      onRequireLogin();
      return;
    }
    const firstLine = text.split('\n').map((s) => s.trim()).find(Boolean) || 'AI کی تخلیق کردہ شاعری';
    await onSaveToMyPoetry({
      title: firstLine.slice(0, 80),
      text,
      language: selectedLanguage,
      categoryId: POETRY_CATEGORIES[0].id,
      submitForApproval,
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E4DCCB] dark:border-[#29251D] pb-5">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2.5">
            <Sparkles className="w-7 h-7 text-[#9A7418] dark:text-[#D4AF37]" />
            میرا AI شاعری اسسٹنٹ
          </h1>
          <p className="text-sm text-[#655E50] dark:text-[#A69F91] mt-1.5">
            Google Gemini API فری ٹئیر (Free Tier Only) پر محفوظ سرور کنکشن · ہر صارف کی چیٹ ہسٹری پرائیویٹ ہے۔
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-[#655E50] dark:text-[#A69F91]">
          <span>
            ماڈل: <strong className="font-num text-[#9A7418] dark:text-[#D4AF37]">{selectedModel}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            حالت:{' '}
            <strong className={status?.quotaExhausted ? 'text-[#B91C1C] dark:text-[#F87171]' : status?.apiKeyConfigured ? 'text-[#15803D] dark:text-[#4ADE80]' : 'text-[#B45309] dark:text-[#FBBF24]'}>
              {status?.quotaExhausted
                ? 'کوٹہ مکمل'
                : status?.apiKeyConfigured
                ? 'منسلک (فری ٹئیر)'
                : 'سرور کنفیگریشن درکار'}
            </strong>
          </span>
          {status?.quotaExhausted && (
            <button
              type="button"
              onClick={async () => {
                await fetch('/api/ai/reset-quota-state', { method: 'POST' });
                await loadServerStatus();
                setErrorMsg('');
                onToast('کوٹہ حالت دوبارہ چیک کی گئی۔');
              }}
              className="underline text-[#D4AF37]"
            >
              دوبارہ چیک کریں
            </button>
          )}
        </div>
      </div>

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Sidebar: Private chat history + controls */}
        <aside className="lg:col-span-3 space-y-5">
          <div className="surface-card rounded-2xl p-4 space-y-4">
            <button
              type="button"
              onClick={startNewChat}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#D4AF37] text-[#0A0A0B] font-semibold text-sm hover:bg-[#E6C65B]"
            >
              <Plus className="w-4 h-4" />
              نیا چیٹ
            </button>

            <div className="space-y-2">
              <label className="block text-xs text-[#655E50] dark:text-[#A69F91]">زبان منتخب کریں</label>
              <select
                value={selectedLanguage}
                onChange={(e) => setSelectedLanguage(e.target.value)}
                className="w-full surface-subtle rounded-lg px-3 py-2 text-sm border border-[#E4DCCB] dark:border-[#29251D]"
              >
                {POETRY_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nameUr}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="block text-xs text-[#655E50] dark:text-[#A69F91]">فری ماڈل</label>
              <select
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                className="w-full surface-subtle rounded-lg px-3 py-2 text-sm font-num border border-[#E4DCCB] dark:border-[#29251D]"
              >
                <option value="gemini-helium">gemini-helium</option>
                <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite</option>
              </select>
            </div>
          </div>

          <div className="surface-card rounded-2xl p-4 space-y-3">
            <h2 className="text-sm font-semibold">چیٹ ہسٹری</h2>
            {!account ? (
              <p className="text-xs text-[#655E50] dark:text-[#A69F91] leading-relaxed">
                اپنی نجی چیٹ ہسٹری محفوظ رکھنے کے لیے لاگ اِن کریں۔
              </p>
            ) : conversations.length === 0 ? (
              <p className="text-xs text-[#655E50] dark:text-[#A69F91]">ابھی کوئی محفوظ چیٹ نہیں۔</p>
            ) : (
              <ul className="space-y-1.5 max-h-72 overflow-y-auto">
                {conversations.map((c) => (
                  <li
                    key={c.id}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs cursor-pointer transition-colors ${
                      activeConvId === c.id
                        ? 'bg-[#D4AF37]/15 text-[#9A7418] dark:text-[#D4AF37]'
                        : 'hover:bg-black/5 dark:hover:bg-white/5'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveConvId(c.id)}
                      className="text-right flex-1 truncate"
                    >
                      {c.title}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteConversation(c.id)}
                      aria-label="چیٹ حذف کریں"
                      className="text-[#655E50] hover:text-[#B91C1C]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>

        {/* Main Chat Area */}
        <section className="lg:col-span-9 surface-card rounded-2xl flex flex-col min-h-[600px] max-h-[78vh]">
          {/* Quick feature buttons */}
          <div className="p-4 border-b border-[#E4DCCB] dark:border-[#29251D] flex items-center gap-2 overflow-x-auto">
            {AI_FEATURES.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  setSelectedFeature(f.id);
                  setInput(f.sample);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors border ${
                  selectedFeature === f.id
                    ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#9A7418] dark:text-[#D4AF37]'
                    : 'border-[#E4DCCB] dark:border-[#29251D] text-[#655E50] dark:text-[#A69F91] hover:border-[#D4AF37]/60'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {messages.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
                <p className="text-xl font-bold text-[#9A7418] dark:text-[#D4AF37]">
                  آج آپ کیسا شعر لکھوانا چاہتے ہیں؟
                </p>
                <p className="text-sm text-[#655E50] dark:text-[#A69F91] max-w-md leading-relaxed">
                  نیچے اپنا موضوع لکھیں یا اوپر دیے گئے فوری بٹنوں میں سے کسی ایک کا انتخاب کریں۔
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-w-xl w-full pt-2">
                  {[
                    'محبت پر چار اشعار لکھو۔',
                    'پنجابی میں اداس غزل لکھو۔',
                    'Write beautiful poetry about friendship.',
                    'خاموشی پر دو سطری گہرا شعر لکھو۔',
                  ].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setInput(s)}
                      className="surface-subtle rounded-xl p-3 text-right text-xs border border-[#E4DCCB] dark:border-[#29251D] hover:border-[#D4AF37]"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m, idx) => (
              <div
                key={m.id}
                className={`flex ${m.role === 'user' ? 'justify-start' : 'justify-end'}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl p-4 sm:p-5 space-y-3 ${
                    m.role === 'user'
                      ? 'bg-[#D4AF37]/15 border border-[#D4AF37]/30'
                      : 'surface-subtle border border-[#E4DCCB] dark:border-[#29251D]'
                  }`}
                >
                  <div className="text-xs text-[#655E50] dark:text-[#A69F91]">
                    {m.role === 'user' ? 'آپ' : 'میرا AI شاعری اسسٹنٹ'}
                  </div>

                  {editingMsgId === m.id ? (
                    <div className="space-y-2">
                      <textarea
                        value={editingText}
                        onChange={(e) => setEditingText(e.target.value)}
                        rows={5}
                        className="w-full surface-card rounded-lg p-3 text-sm"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setMessages((prev) =>
                              prev.map((row) => (row.id === m.id ? { ...row, content: editingText } : row)),
                            );
                            setEditingMsgId(null);
                          }}
                          className="px-3 py-1 rounded-lg bg-[#D4AF37] text-[#0A0A0B] text-xs font-semibold"
                        >
                          محفوظ کریں
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingMsgId(null)}
                          className="px-3 py-1 rounded-lg border text-xs"
                        >
                          منسوخ
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className={`whitespace-pre-line text-base ${m.role === 'assistant' ? 'font-poetry text-lg leading-loose' : 'leading-relaxed'}`}>
                      {m.content}
                    </div>
                  )}

                  {m.role === 'assistant' && editingMsgId !== m.id && (
                    <div className="pt-2 border-t border-[#E4DCCB] dark:border-[#29251D] flex flex-wrap items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={async () => {
                          await navigator.clipboard.writeText(m.content);
                          onToast('جواب کاپی کر لیا گیا۔');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded hover:bg-black/5 dark:hover:bg-white/5"
                      >
                        <Copy className="w-3.5 h-3.5" /> کاپی
                      </button>
                      <button
                        type="button"
                        onClick={() => speakText(m.content)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded hover:bg-black/5 dark:hover:bg-white/5"
                      >
                        <Volume2 className="w-3.5 h-3.5" /> سنیں
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingMsgId(m.id);
                          setEditingText(m.content);
                        }}
                        className="px-2.5 py-1 rounded hover:bg-black/5 dark:hover:bg-white/5"
                      >
                        ترمیم
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleSaveAiPoem(m.content, false)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded hover:bg-black/5 dark:hover:bg-white/5 text-[#9A7418] dark:text-[#D4AF37]"
                      >
                        <Save className="w-3.5 h-3.5" /> میری شاعری میں محفوظ کریں
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleSaveAiPoem(m.content, true)}
                        className="px-2.5 py-1 rounded border border-[#D4AF37]/40 text-[#9A7418] dark:text-[#D4AF37]"
                      >
                        اشاعت کے لیے بھیجیں
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenStudioWithText(m.content)}
                        className="px-2.5 py-1 rounded hover:bg-black/5 dark:hover:bg-white/5"
                      >
                        تصویر بنائیں
                      </button>
                      {idx === messages.length - 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const lastUser = [...messages].reverse().find((x) => x.role === 'user');
                            if (lastUser) void sendPrompt(lastUser.content, true);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded hover:bg-black/5 dark:hover:bg-white/5"
                        >
                          <RefreshCw className="w-3.5 h-3.5" /> دوبارہ لکھوائیں
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-end">
                <div className="surface-subtle border border-[#D4AF37]/30 rounded-2xl px-5 py-3 text-sm text-[#9A7418] dark:text-[#D4AF37]">
                  شاعری تخلیق کی جا رہی ہے...
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="rounded-xl border border-[#B91C1C]/40 bg-[#B91C1C]/10 p-4 text-sm text-[#991B1B] dark:text-[#FCA5A5] leading-relaxed">
                {errorMsg}
              </div>
            )}

            <div ref={endRef} />
          </div>

          {/* Input composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendPrompt(input);
            }}
            className="p-4 border-t border-[#E4DCCB] dark:border-[#29251D] flex items-end gap-2"
          >
            <button
              type="button"
              onClick={toggleVoiceInput}
              aria-label="مائیکروفون ان پٹ"
              title="بول کر لکھیں"
              className={`p-3 rounded-xl border transition-colors shrink-0 ${
                listening
                  ? 'border-[#B91C1C] bg-[#B91C1C]/15 text-[#B91C1C]'
                  : 'border-[#E4DCCB] dark:border-[#29251D] hover:border-[#D4AF37]'
              }`}
            >
              {listening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void sendPrompt(input);
                }
              }}
              rows={2}
              placeholder="میسج لکھیں... (مثلاً: محبت پر چار اشعار لکھو)"
              className="flex-1 surface-subtle rounded-xl px-4 py-2.5 text-sm border border-[#E4DCCB] dark:border-[#29251D] focus:outline-none focus:border-[#D4AF37] resize-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="px-5 py-3 rounded-xl bg-[#D4AF37] text-[#0A0A0B] font-semibold text-sm hover:bg-[#E6C65B] disabled:opacity-40 inline-flex items-center gap-1.5 shrink-0"
            >
              <Send className="w-4 h-4" />
              بھیجیں
            </button>
          </form>
        </section>
      </div>
    </div>
  );
};
