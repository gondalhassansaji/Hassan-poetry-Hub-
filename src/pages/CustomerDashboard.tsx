import React, { useMemo, useState } from 'react';
import {
  Bell,
  BookOpen,
  Bookmark,
  FolderHeart,
  Grid,
  Home,
  LogOut,
  PenLine,
  Plus,
  Search,
  Settings,
  Sparkles,
  Trash2,
  User,
  Wifi,
  WifiOff,
  FileText,
  Edit3,
  RefreshCw,
} from 'lucide-react';
import {
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { POETRY_CATEGORIES, POETRY_LANGUAGES, getCategoryNameUr } from '../data/categoriesAndLanguages';
import { db, formatUrduError, safeId } from '../lib/firebase';
import type { ReadingHistoryEntry, SavedCategorySnapshot } from '../lib/offlineDb';
import type {
  AppPage,
  CollectionItemRecord,
  CollectionRecord,
  CustomerPoemRecord,
  DashboardTab,
  NotificationRecord,
  PoemRecord,
  ThemeMode,
} from '../types';
import { PoemCard } from '../components/PoemCard';

interface CustomerDashboardProps {
  poems: PoemRecord[];
  myPoems: CustomerPoemRecord[];
  favourites: PoemRecord[];
  likedIds: Set<string>;
  favouriteIds: Set<string>;
  offlinePoems: PoemRecord[];
  savedCategoriesOffline: SavedCategorySnapshot[];
  readingHistory: ReadingHistoryEntry[];
  collections: CollectionRecord[];
  collectionItems: CollectionItemRecord[];
  notifications: NotificationRecord[];
  isOnline: boolean;
  pendingSyncCount: number;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onNavigate: (page: AppPage, categoryId?: string) => void;
  onToggleLike: (poem: PoemRecord) => void;
  onToggleFavourite: (poem: PoemRecord) => void;
  onSaveOffline: (poem: PoemRecord) => void;
  onRemoveOffline: (id: string) => void;
  onOpenDetail: (poem: PoemRecord) => void;
  onOpenStudio: (poem: PoemRecord) => void;
  onSyncNow: () => Promise<void>;
  onRefreshMyData: () => Promise<void>;
  onSaveCustomerPoem: (payload: {
    id?: string;
    title: string;
    poetName: string;
    text: string;
    language: string;
    categoryId: string;
    imageUrl?: string;
    visibility: 'private' | 'public_request';
    status: 'draft' | 'private' | 'pending';
  }) => Promise<void>;
  onDeleteCustomerPoem: (id: string) => Promise<void>;
  onToast: (msg: string) => void;
}

const STATUS_LABELS: Record<CustomerPoemRecord['status'], { label: string; color: string }> = {
  draft: { label: 'مسودہ', color: 'text-[#655E50] dark:text-[#A69F91]' },
  private: { label: 'پرائیویٹ', color: 'text-[#7C3AED] dark:text-[#C4B5FD]' },
  pending: { label: 'منظوری کے انتظار میں', color: 'text-[#B45309] dark:text-[#FBBF24]' },
  approved: { label: 'منظور شدہ و شائع', color: 'text-[#15803D] dark:text-[#4ADE80]' },
  rejected: { label: 'مسترد شدہ', color: 'text-[#B91C1C] dark:text-[#F87171]' },
};

export const CustomerDashboard: React.FC<CustomerDashboardProps> = ({
  poems,
  myPoems,
  favourites,
  likedIds,
  favouriteIds,
  offlinePoems,
  savedCategoriesOffline,
  readingHistory,
  collections,
  collectionItems,
  notifications,
  isOnline,
  pendingSyncCount,
  theme,
  onToggleTheme,
  onNavigate,
  onToggleLike,
  onToggleFavourite,
  onSaveOffline,
  onRemoveOffline,
  onOpenDetail,
  onOpenStudio,
  onSyncNow,
  onRefreshMyData,
  onSaveCustomerPoem,
  onDeleteCustomerPoem,
  onToast,
}) => {
  const {
    account,
    firebaseUser,
    logout,
    updateAccountProfile,
    resendVerificationEmail,
    changeUserPassword,
    deleteCurrentAccount,
  } = useAuth();

  const [tab, setTab] = useState<DashboardTab>('overview');
  const [offlineSearch, setOfflineSearch] = useState('');

  // Add/Edit poem form state
  const [editingPoemId, setEditingPoemId] = useState<string | undefined>(undefined);
  const [pTitle, setPTitle] = useState('');
  const [pPoet, setPPoet] = useState(account?.fullName || '');
  const [pText, setPText] = useState('');
  const [pLang, setPLang] = useState('Urdu');
  const [pCat, setPCat] = useState(POETRY_CATEGORIES[0].id);
  const [pImageUrl, setPImageUrl] = useState('');
  const [pVis, setPVis] = useState<'private' | 'public_request'>('private');
  const [savingPoem, setSavingPoem] = useState(false);

  // Collections state
  const [newColName, setNewColName] = useState('');
  const [newColDesc, setNewColDesc] = useState('');
  const [activeColId, setActiveColId] = useState<string>('');
  const [renamingColId, setRenamingColId] = useState<string>('');
  const [renameText, setRenameText] = useState('');

  // Profile state
  const [profName, setProfName] = useState(account?.fullName || '');
  const [profBio, setProfBio] = useState(account?.bio || '');
  const [profPhoto, setProfPhoto] = useState(account?.photoURL || '');
  const [profLang, setProfLang] = useState(account?.languagePref || 'Urdu');
  const [newPass, setNewPass] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const offlineIds = useMemo(() => new Set(offlinePoems.map((p) => p.id)), [offlinePoems]);
  const unreadNotifs = notifications.filter((n) => !n.isRead).length;

  const filteredOffline = useMemo(() => {
    const q = offlineSearch.trim().toLowerCase();
    if (!q) return offlinePoems;
    return offlinePoems.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.text.toLowerCase().includes(q) ||
        p.poetName.toLowerCase().includes(q),
    );
  }, [offlinePoems, offlineSearch]);

  if (!account) return null;

  const resetPoemForm = () => {
    setEditingPoemId(undefined);
    setPTitle('');
    setPPoet(account.fullName);
    setPText('');
    setPLang('Urdu');
    setPCat(POETRY_CATEGORIES[0].id);
    setPImageUrl('');
    setPVis('private');
  };

  const handleEditExistingPoem = (p: CustomerPoemRecord) => {
    setEditingPoemId(p.id);
    setPTitle(p.title);
    setPPoet(p.poetName);
    setPText(p.text);
    setPLang(p.language);
    setPCat(p.categoryId);
    setPImageUrl(p.imageUrl || '');
    setPVis(p.visibility);
    setTab('add-poetry');
  };

  const submitPoem = async (targetStatus: 'draft' | 'private' | 'pending') => {
    if (!pTitle.trim() || !pText.trim()) {
      onToast('براہِ کرم عنوان اور مکمل شاعری درج کریں۔');
      return;
    }
    setSavingPoem(true);
    try {
      await onSaveCustomerPoem({
        id: editingPoemId,
        title: pTitle.trim(),
        poetName: pPoet.trim() || account.fullName,
        text: pText.trim(),
        language: pLang,
        categoryId: pCat,
        imageUrl: pImageUrl.trim(),
        visibility: targetStatus === 'pending' ? 'public_request' : pVis,
        status: targetStatus,
      });
      resetPoemForm();
      setTab('my-poetry');
    } finally {
      setSavingPoem(false);
    }
  };

  const handleCreateCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newColName.trim()) return;
    const id = safeId('col');
    try {
      await setDoc(doc(db, 'collections', id), {
        ownerId: account.uid,
        name: newColName.trim().slice(0, 120),
        description: newColDesc.trim().slice(0, 400),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setNewColName('');
      setNewColDesc('');
      await onRefreshMyData();
      onToast('نئی کلیکشن بن گئی۔');
    } catch (err) {
      onToast(formatUrduError(err));
    }
  };

  const handleRenameCollection = async (colId: string) => {
    if (!renameText.trim()) return;
    try {
      await updateDoc(doc(db, 'collections', colId), {
        name: renameText.trim().slice(0, 120),
        updatedAt: serverTimestamp(),
      });
      setRenamingColId('');
      setRenameText('');
      await onRefreshMyData();
      onToast('کلیکشن کا نام تبدیل کر دیا گیا۔');
    } catch (err) {
      onToast(formatUrduError(err));
    }
  };

  const handleDeleteCollection = async (colId: string) => {
    try {
      await deleteDoc(doc(db, 'collections', colId));
      await onRefreshMyData();
      if (activeColId === colId) setActiveColId('');
      onToast('کلیکشن حذف کر دی گئی۔');
    } catch (err) {
      onToast(formatUrduError(err));
    }
  };

  const handleMarkNotifRead = async (n: NotificationRecord) => {
    if (n.isRead) return;
    try {
      await updateDoc(doc(db, 'notifications', n.id), { isRead: true });
      await onRefreshMyData();
    } catch {
      // ignore
    }
  };

  const menuItems: { id: DashboardTab | 'ai-link' | 'lib-link' | 'cat-link' | 'logout'; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'overview', label: 'ہوم', icon: <Home className="w-4 h-4" /> },
    { id: 'lib-link', label: 'تمام شاعری', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'my-poetry', label: 'میری شاعری', icon: <FileText className="w-4 h-4" /> },
    { id: 'add-poetry', label: 'نئی شاعری شامل کریں', icon: <PenLine className="w-4 h-4" /> },
    { id: 'cat-link', label: 'شاعری کی Categories', icon: <Grid className="w-4 h-4" /> },
    { id: 'ai-link', label: 'AI شاعری ایجنٹ', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'favourites', label: 'پسندیدہ شاعری', icon: <Bookmark className="w-4 h-4" /> },
    { id: 'collections', label: 'میری کلیکشن', icon: <FolderHeart className="w-4 h-4" /> },
    { id: 'offline', label: 'آف لائن شاعری', icon: <WifiOff className="w-4 h-4" /> },
    { id: 'online', label: 'آن لائن شاعری', icon: <Wifi className="w-4 h-4" /> },
    { id: 'notifications', label: 'نوٹیفکیشنز', icon: <Bell className="w-4 h-4" />, badge: unreadNotifs },
    { id: 'profile', label: 'میری پروفائل', icon: <User className="w-4 h-4" /> },
    { id: 'settings', label: 'سیٹنگز', icon: <Settings className="w-4 h-4" /> },
    { id: 'logout', label: 'لاگ آؤٹ', icon: <LogOut className="w-4 h-4" /> },
  ];

  const handleMenuClick = async (id: string) => {
    if (id === 'ai-link') {
      onNavigate('ai');
      return;
    }
    if (id === 'lib-link') {
      onNavigate('library');
      return;
    }
    if (id === 'cat-link') {
      onNavigate('categories');
      return;
    }
    if (id === 'logout') {
      await logout();
      onNavigate('home');
      return;
    }
    if (id === 'add-poetry') {
      resetPoemForm();
    }
    setTab(id as DashboardTab);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar */}
        <aside className="lg:col-span-3 surface-card rounded-2xl p-4 space-y-4">
          <div className="pb-4 border-b border-[#E4DCCB] dark:border-[#29251D]">
            <p className="text-xs text-[#9A7418] dark:text-[#D4AF37]">کسٹمر ڈیش بورڈ</p>
            <h2 className="text-lg font-bold truncate mt-0.5">{account.fullName}</h2>
            <p className="text-xs text-[#655E50] dark:text-[#A69F91] font-num">@{account.username}</p>
          </div>

          <nav className="space-y-1 flex lg:flex-col overflow-x-auto lg:overflow-visible gap-1 lg:gap-0 pb-2 lg:pb-0">
            {menuItems.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => void handleMenuClick(m.id)}
                className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm whitespace-nowrap shrink-0 transition-colors ${
                  tab === m.id
                    ? 'bg-[#D4AF37]/15 text-[#9A7418] dark:text-[#D4AF37] font-semibold'
                    : m.id === 'logout'
                    ? 'text-[#B91C1C] dark:text-[#F87171] hover:bg-[#B91C1C]/10'
                    : 'text-[#655E50] dark:text-[#A69F91] hover:text-[#161410] dark:hover:text-[#F5F2EB] hover:bg-black/5 dark:hover:bg-white/5'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  {m.icon}
                  {m.label}
                </span>
                {m.badge && m.badge > 0 ? (
                  <span className="font-num text-xs font-bold text-[#9A7418] dark:text-[#D4AF37]">
                    {m.badge}
                  </span>
                ) : null}
              </button>
            ))}
          </nav>
        </aside>

        {/* Content */}
        <section className="lg:col-span-9 space-y-6">
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="surface-card rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold">خوش آمدید، {account.fullName}</h1>
                  <p className="text-sm text-[#655E50] dark:text-[#A69F91] mt-1">
                    یہاں آپ کی تمام ذاتی شاعری، پسندیدہ کلام، کلیکشنز اور آف لائن لائبریری محفوظ ہیں۔
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    resetPoemForm();
                    setTab('add-poetry');
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D4AF37] text-[#0A0A0B] font-semibold text-sm hover:bg-[#E6C65B] shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  نئی شاعری شامل کریں
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { label: 'میری شاعری', value: myPoems.length },
                  { label: 'پسندیدہ', value: favourites.length },
                  { label: 'کلیکشنز', value: collections.length },
                  { label: 'آف لائن محفوظ', value: offlinePoems.length },
                ].map((s) => (
                  <div key={s.label} className="surface-card rounded-xl p-5">
                    <div className="text-2xl font-bold font-num text-[#9A7418] dark:text-[#D4AF37]">
                      {s.value}
                    </div>
                    <div className="text-xs text-[#655E50] dark:text-[#A69F91] mt-1">{s.label}</div>
                  </div>
                ))}
              </div>

              <div className="surface-card rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold">حالیہ ذاتی کلام</h2>
                  <button
                    type="button"
                    onClick={() => setTab('my-poetry')}
                    className="text-xs text-[#9A7418] dark:text-[#D4AF37] hover:underline"
                  >
                    تمام دیکھیں
                  </button>
                </div>
                {myPoems.length === 0 ? (
                  <p className="text-sm text-[#655E50] dark:text-[#A69F91]">
                    آپ نے ابھی تک اپنی کوئی شاعری شامل نہیں کی۔ اوپر دیے گئے بٹن سے پہلی تخلیق لکھیں۔
                  </p>
                ) : (
                  <ul className="divide-y divide-[#E4DCCB] dark:divide-[#29251D]">
                    {myPoems.slice(0, 4).map((p) => (
                      <li key={p.id} className="py-3 flex items-center justify-between gap-4">
                        <div>
                          <div className="font-semibold text-sm">{p.title}</div>
                          <div className="text-xs text-[#655E50] dark:text-[#A69F91] mt-0.5">
                            {getCategoryNameUr(p.categoryId)} · <span className={STATUS_LABELS[p.status].color}>{STATUS_LABELS[p.status].label}</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleEditExistingPoem(p)}
                          className="text-xs text-[#9A7418] dark:text-[#D4AF37] hover:underline"
                        >
                          دیکھیں / ترمیم
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {tab === 'my-poetry' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-2xl font-bold">میری شاعری ({myPoems.length})</h1>
                <button
                  type="button"
                  onClick={() => {
                    resetPoemForm();
                    setTab('add-poetry');
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#D4AF37] text-[#0A0A0B] text-sm font-semibold"
                >
                  <Plus className="w-4 h-4" />
                  نئی شاعری
                </button>
              </div>

              {myPoems.length === 0 ? (
                <div className="surface-card rounded-2xl p-10 text-center space-y-3">
                  <p className="font-semibold">ابھی آپ کی کوئی ذاتی شاعری محفوظ نہیں</p>
                  <p className="text-sm text-[#655E50] dark:text-[#A69F91]">
                    یہاں آپ اپنے مسودات، پرائیویٹ کلام اور پبلک اشاعت کی درخواستیں دیکھ اور منظم کر سکتے ہیں۔
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {myPoems.map((p) => (
                    <div key={p.id} className="surface-card rounded-2xl p-6 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex flex-wrap items-center gap-2 text-[#655E50] dark:text-[#A69F91]">
                          <span className="text-[#9A7418] dark:text-[#D4AF37] font-medium">
                            {getCategoryNameUr(p.categoryId)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{p.language}</span>
                          <span aria-hidden="true">·</span>
                          <span className={`font-semibold ${STATUS_LABELS[p.status].color}`}>
                            {STATUS_LABELS[p.status].label}
                          </span>
                        </div>
                        <span className="font-num text-[#655E50] dark:text-[#A69F91]">
                          {p.updatedAtIso.slice(0, 10)}
                        </span>
                      </div>

                      <h3 className="text-xl font-bold">{p.title}</h3>
                      <p className="whitespace-pre-line font-poetry text-lg leading-loose">
                        {p.text}
                      </p>
                      <p className="text-xs text-[#655E50] dark:text-[#A69F91]">— {p.poetName}</p>

                      {p.adminNote && (
                        <div className="rounded-xl surface-subtle border border-[#D4AF37]/30 p-3 text-xs leading-relaxed">
                          <strong className="text-[#9A7418] dark:text-[#D4AF37]">ایڈمن نوٹ: </strong>
                          {p.adminNote}
                        </div>
                      )}

                      <div className="pt-3 border-t border-[#E4DCCB] dark:border-[#29251D] flex flex-wrap items-center gap-3 text-xs">
                        {p.status !== 'approved' && (
                          <button
                            type="button"
                            onClick={() => handleEditExistingPoem(p)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E4DCCB] dark:border-[#29251D] hover:border-[#D4AF37]"
                          >
                            <Edit3 className="w-3.5 h-3.5" /> ترمیم
                          </button>
                        )}
                        {p.status === 'rejected' && (
                          <button
                            type="button"
                            onClick={() =>
                              void onSaveCustomerPoem({
                                id: p.id,
                                title: p.title,
                                poetName: p.poetName,
                                text: p.text,
                                language: p.language,
                                categoryId: p.categoryId,
                                imageUrl: p.imageUrl,
                                visibility: 'public_request',
                                status: 'pending',
                              })
                            }
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#D4AF37] text-[#0A0A0B] font-semibold"
                          >
                            <RefreshCw className="w-3.5 h-3.5" /> دوبارہ منظوری کے لیے بھیجیں
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            onOpenStudio({
                              id: p.id,
                              title: p.title,
                              poetName: p.poetName,
                              text: p.text,
                              language: p.language,
                              categoryId: p.categoryId,
                              authorId: p.ownerId,
                              authorUsername: p.ownerUsername,
                              status: 'approved',
                              likesCount: 0,
                              commentsCount: 0,
                              createdAtIso: p.createdAtIso,
                              source: 'community',
                            })
                          }
                          className="px-3 py-1.5 rounded-lg border border-[#E4DCCB] dark:border-[#29251D] hover:border-[#D4AF37]"
                        >
                          تصویر بنائیں
                        </button>
                        <button
                          type="button"
                          onClick={() => void onDeleteCustomerPoem(p.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[#B91C1C] dark:text-[#F87171] hover:bg-[#B91C1C]/10"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> حذف کریں
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'add-poetry' && (
            <div className="surface-card rounded-2xl p-6 sm:p-8 space-y-5">
              <h1 className="text-2xl font-bold">
                {editingPoemId ? 'شاعری میں ترمیم کریں' : 'نئی شاعری شامل کریں'}
              </h1>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1.5">عنوان</label>
                  <input
                    type="text"
                    value={pTitle}
                    onChange={(e) => setPTitle(e.target.value)}
                    placeholder="شاعری کا خوبصورت عنوان..."
                    className="w-full surface-subtle rounded-xl px-4 py-2.5 text-sm border border-[#E4DCCB] dark:border-[#29251D] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5">شاعر کا نام</label>
                  <input
                    type="text"
                    value={pPoet}
                    onChange={(e) => setPPoet(e.target.value)}
                    className="w-full surface-subtle rounded-xl px-4 py-2.5 text-sm border border-[#E4DCCB] dark:border-[#29251D] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5">مکمل شاعری</label>
                <textarea
                  value={pText}
                  onChange={(e) => setPText(e.target.value)}
                  rows={7}
                  placeholder="اپنے اشعار یہاں تحریر کریں..."
                  className="w-full surface-subtle rounded-xl p-4 text-base font-poetry border border-[#E4DCCB] dark:border-[#29251D] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1.5">زبان</label>
                  <select
                    value={pLang}
                    onChange={(e) => setPLang(e.target.value)}
                    className="w-full surface-subtle rounded-xl px-3 py-2.5 text-sm border border-[#E4DCCB] dark:border-[#29251D]"
                  >
                    {POETRY_LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code}>{l.nameUr}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5">Category</label>
                  <select
                    value={pCat}
                    onChange={(e) => setPCat(e.target.value)}
                    className="w-full surface-subtle rounded-xl px-3 py-2.5 text-sm border border-[#E4DCCB] dark:border-[#29251D]"
                  >
                    {POETRY_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>{c.nameUr}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5">دیکھنے کی اجازت</label>
                  <select
                    value={pVis}
                    onChange={(e) => setPVis(e.target.value as 'private' | 'public_request')}
                    className="w-full surface-subtle rounded-xl px-3 py-2.5 text-sm border border-[#E4DCCB] dark:border-[#29251D]"
                  >
                    <option value="private">پرائیویٹ (صرف میں)</option>
                    <option value="public_request">پبلک اشاعت کی درخواست</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5">تصویر کا لنک (اختیاری)</label>
                <input
                  type="url"
                  dir="ltr"
                  value={pImageUrl}
                  onChange={(e) => setPImageUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full surface-subtle rounded-xl px-4 py-2.5 text-sm text-left border border-[#E4DCCB] dark:border-[#29251D]"
                />
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  disabled={savingPoem}
                  onClick={() => void submitPoem('draft')}
                  className="px-5 py-2.5 rounded-xl border border-[#E4DCCB] dark:border-[#29251D] text-sm font-medium hover:border-[#D4AF37]"
                >
                  مسودہ محفوظ کریں
                </button>
                <button
                  type="button"
                  disabled={savingPoem}
                  onClick={() => void submitPoem('private')}
                  className="px-5 py-2.5 rounded-xl border border-[#D4AF37]/60 text-[#9A7418] dark:text-[#D4AF37] text-sm font-medium"
                >
                  پرائیویٹ محفوظ کریں
                </button>
                <button
                  type="button"
                  disabled={savingPoem}
                  onClick={() => void submitPoem('pending')}
                  className="px-6 py-2.5 rounded-xl bg-[#D4AF37] text-[#0A0A0B] text-sm font-semibold hover:bg-[#E6C65B]"
                >
                  منظوری کے لیے جمع کروائیں
                </button>
              </div>
            </div>
          )}

          {tab === 'favourites' && (
            <div className="space-y-5">
              <h1 className="text-2xl font-bold">پسندیدہ شاعری ({favourites.length})</h1>
              {favourites.length === 0 ? (
                <div className="surface-card rounded-2xl p-10 text-center text-sm text-[#655E50] dark:text-[#A69F91]">
                  ابھی کوئی شعر پسندیدہ فہرست میں محفوظ نہیں۔
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {favourites.map((p) => (
                    <PoemCard
                      key={p.id}
                      poem={p}
                      isLiked={likedIds.has(p.id)}
                      isFavourite={favouriteIds.has(p.id)}
                      isDownloadedOffline={offlineIds.has(p.id)}
                      onToggleLike={onToggleLike}
                      onToggleFavourite={onToggleFavourite}
                      onSaveOffline={onSaveOffline}
                      onOpenDetail={onOpenDetail}
                      onOpenStudio={onOpenStudio}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'collections' && (
            <div className="space-y-6">
              <h1 className="text-2xl font-bold">میری کلیکشن ({collections.length})</h1>
              <form onSubmit={handleCreateCollection} className="surface-card rounded-2xl p-5 flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  value={newColName}
                  onChange={(e) => setNewColName(e.target.value)}
                  placeholder="نئی کلیکشن کا نام (مثلاً: میری پسندیدہ شاعری)"
                  required
                  className="flex-1 surface-subtle rounded-xl px-4 py-2.5 text-sm border border-[#E4DCCB] dark:border-[#29251D]"
                />
                <input
                  type="text"
                  value={newColDesc}
                  onChange={(e) => setNewColDesc(e.target.value)}
                  placeholder="مختصر وضاحت (اختیاری)"
                  className="flex-1 surface-subtle rounded-xl px-4 py-2.5 text-sm border border-[#E4DCCB] dark:border-[#29251D]"
                />
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-[#D4AF37] text-[#0A0A0B] text-sm font-semibold whitespace-nowrap"
                >
                  کلیکشن بنائیں
                </button>
              </form>

              {collections.length === 0 ? (
                <div className="surface-card rounded-2xl p-8 text-center text-sm text-[#655E50] dark:text-[#A69F91]">
                  اپنی پسندیدہ شاعری ترتیب دینے کے لیے پہلی کلیکشن بنائیں۔
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {collections.map((c) => {
                    const items = collectionItems.filter((it) => it.collectionId === c.id);
                    return (
                      <div key={c.id} className="surface-card rounded-2xl p-5 space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          {renamingColId === c.id ? (
                            <div className="flex gap-2 flex-1">
                              <input
                                value={renameText}
                                onChange={(e) => setRenameText(e.target.value)}
                                className="flex-1 surface-subtle rounded-lg px-2 py-1 text-sm border"
                              />
                              <button
                                type="button"
                                onClick={() => void handleRenameCollection(c.id)}
                                className="px-3 py-1 rounded bg-[#D4AF37] text-[#0A0A0B] text-xs font-semibold"
                              >
                                محفوظ
                              </button>
                            </div>
                          ) : (
                            <div>
                              <h3 className="font-bold text-lg">{c.name}</h3>
                              {c.description && <p className="text-xs text-[#655E50] dark:text-[#A69F91] mt-0.5">{c.description}</p>}
                              <p className="text-xs text-[#9A7418] dark:text-[#D4AF37] font-num mt-1">{items.length} اشعار</p>
                            </div>
                          )}
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setRenamingColId(c.id);
                                setRenameText(c.name);
                              }}
                              className="p-1.5 text-[#655E50] hover:text-[#D4AF37]"
                              title="نام تبدیل کریں"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteCollection(c.id)}
                              className="p-1.5 text-[#655E50] hover:text-[#B91C1C]"
                              title="حذف کریں"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveColId(activeColId === c.id ? '' : c.id)}
                          className="text-xs text-[#9A7418] dark:text-[#D4AF37] hover:underline"
                        >
                          {activeColId === c.id ? 'فہرست چھپائیں' : 'محفوظ اشعار دیکھیں'}
                        </button>
                        {activeColId === c.id && (
                          <div className="pt-2 border-t border-[#E4DCCB] dark:border-[#29251D] space-y-2">
                            {items.length === 0 ? (
                              <p className="text-xs text-[#655E50] dark:text-[#A69F91]">اس کلیکشن میں ابھی کوئی شعر نہیں۔</p>
                            ) : (
                              items.map((it) => (
                                <div key={it.id} className="surface-subtle rounded-lg p-3 text-xs space-y-1 flex justify-between gap-2">
                                  <div>
                                    <div className="font-semibold">{it.title}</div>
                                    <div className="font-poetry text-sm mt-1 whitespace-pre-line">{it.text}</div>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await deleteDoc(doc(db, 'collectionItems', it.id));
                                      await onRefreshMyData();
                                    }}
                                    className="text-[#B91C1C] self-start"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ))
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === 'offline' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-bold">آف لائن شاعری ({offlinePoems.length})</h1>
                  <p className="text-xs text-[#655E50] dark:text-[#A69F91] mt-1">
                    یہ اشعار آپ کے براؤزر کے IndexedDB میں محفوظ ہیں اور انٹرنیٹ کے بغیر بھی پڑھے جا سکتے ہیں۔
                  </p>
                </div>
                <div className="text-xs font-semibold">
                  حالت:{' '}
                  <span className={isOnline ? 'text-[#15803D] dark:text-[#4ADE80]' : 'text-[#B45309] dark:text-[#FBBF24]'}>
                    {isOnline ? 'آن لائن' : 'آف لائن'}
                  </span>
                </div>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-[#655E50] absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={offlineSearch}
                  onChange={(e) => setOfflineSearch(e.target.value)}
                  placeholder="آف لائن محفوظ شاعری میں تلاش کریں..."
                  className="w-full surface-card rounded-xl pr-10 pl-4 py-2.5 text-sm"
                />
              </div>

              {savedCategoriesOffline.length > 0 && (
                <div className="surface-card rounded-xl p-4 space-y-2">
                  <h3 className="text-sm font-semibold">محفوظ کیٹیگریز</h3>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#655E50] dark:text-[#A69F91]">
                    {savedCategoriesOffline.map((sc) => (
                      <span key={sc.categoryId}>
                        <strong className="text-[#9A7418] dark:text-[#D4AF37]">{sc.nameUr}</strong> ({sc.count})
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {filteredOffline.length === 0 ? (
                <div className="surface-card rounded-2xl p-10 text-center text-sm text-[#655E50] dark:text-[#A69F91]">
                  لائبریری سے کسی بھی شعر یا پوری کیٹیگری پر ڈاؤن لوڈ بٹن دبا کر آف لائن مطالعے کے لیے محفوظ کریں۔
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredOffline.map((p) => (
                    <div key={p.id} className="surface-card rounded-xl p-5 space-y-3">
                      <div className="flex justify-between gap-2">
                        <h3 className="font-bold">{p.title}</h3>
                        <button
                          type="button"
                          onClick={() => onRemoveOffline(p.id)}
                          className="text-xs text-[#B91C1C] hover:underline"
                        >
                          ہٹائیں
                        </button>
                      </div>
                      <p className="whitespace-pre-line font-poetry text-base leading-loose">{p.text}</p>
                      <p className="text-xs text-[#655E50] dark:text-[#A69F91]">— {p.poetName}</p>
                    </div>
                  ))}
                </div>
              )}

              {readingHistory.length > 0 && (
                <div className="surface-card rounded-2xl p-5 space-y-3">
                  <h3 className="text-sm font-bold">آف لائن مطالعہ کی تاریخ</h3>
                  <ul className="divide-y divide-[#E4DCCB] dark:divide-[#29251D] text-xs">
                    {readingHistory.slice(0, 10).map((h) => (
                      <li key={h.poetryId} className="py-2 flex justify-between gap-2">
                        <span>{h.title} — {h.poetName}</span>
                        <span className="font-num text-[#655E50] dark:text-[#A69F91]">{h.viewedAt.slice(0, 10)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {tab === 'online' && (
            <div className="space-y-5">
              <div className="surface-card rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold">آن لائن شاعری اور ہم آہنگی (Sync)</h1>
                  <p className="text-sm text-[#655E50] dark:text-[#A69F91] mt-1">
                    انٹرنیٹ حالت: <strong>{isOnline ? 'آن لائن' : 'آف لائن'}</strong> · زیر التواء سنک: <strong className="font-num">{pendingSyncCount}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void onSyncNow()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D4AF37] text-[#0A0A0B] text-sm font-semibold"
                >
                  <RefreshCw className="w-4 h-4" />
                  ابھی ہم آہنگ کریں
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {poems.slice(0, 6).map((p) => (
                  <PoemCard
                    key={p.id}
                    poem={p}
                    isLiked={likedIds.has(p.id)}
                    isFavourite={favouriteIds.has(p.id)}
                    isDownloadedOffline={offlineIds.has(p.id)}
                    onToggleLike={onToggleLike}
                    onToggleFavourite={onToggleFavourite}
                    onSaveOffline={onSaveOffline}
                    onOpenDetail={onOpenDetail}
                    onOpenStudio={onOpenStudio}
                  />
                ))}
              </div>
            </div>
          )}

          {tab === 'notifications' && (
            <div className="space-y-4">
              <h1 className="text-2xl font-bold">نوٹیفکیشنز ({notifications.length})</h1>
              {notifications.length === 0 ? (
                <div className="surface-card rounded-2xl p-10 text-center text-sm text-[#655E50] dark:text-[#A69F91]">
                  کوئی نیا نوٹیفکیشن موجود نہیں۔
                </div>
              ) : (
                <div className="space-y-3">
                  {notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => void handleMarkNotifRead(n)}
                      className={`w-full text-right surface-card rounded-xl p-5 transition-colors ${
                        n.isRead ? 'opacity-70' : 'border-[#D4AF37]/60'
                      }`}
                    >
                      <div className="flex justify-between text-xs text-[#655E50] dark:text-[#A69F91] mb-1">
                        <span className="font-semibold text-[#9A7418] dark:text-[#D4AF37]">{n.title}</span>
                        <span className="font-num">{n.createdAtIso.slice(0, 10)}</span>
                      </div>
                      <p className="text-sm">{n.message}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'profile' && (
            <div className="space-y-6">
              <div className="surface-card rounded-2xl p-6 sm:p-8 space-y-5">
                <h1 className="text-2xl font-bold">میری پروفائل</h1>
                <div className="text-xs text-[#655E50] dark:text-[#A69F91] flex flex-wrap gap-3">
                  <span>ای میل: <strong dir="ltr">{account.email}</strong></span>
                  <span aria-hidden="true">·</span>
                  <span>یوزر نیم: <strong className="font-num">@{account.username}</strong></span>
                  <span aria-hidden="true">·</span>
                  <span>اکاؤنٹ تاریخ: <strong className="font-num">{account.createdAtIso.slice(0, 10)}</strong></span>
                </div>

                {!firebaseUser?.emailVerified && (
                  <div className="rounded-xl border border-[#B45309]/40 bg-[#B45309]/10 p-3 text-xs flex flex-wrap items-center justify-between gap-2">
                    <span>آپ کا ای میل ابھی تصدیق شدہ نہیں ہے۔</span>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await resendVerificationEmail();
                          onToast('تصدیقی لنک ای میل کر دیا گیا ہے۔');
                        } catch (err) {
                          onToast(formatUrduError(err));
                        }
                      }}
                      className="underline font-semibold"
                    >
                      تصدیقی ای میل دوبارہ بھیجیں
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm mb-1">پورا نام</label>
                    <input
                      value={profName}
                      onChange={(e) => setProfName(e.target.value)}
                      className="w-full surface-subtle rounded-xl px-4 py-2.5 text-sm border border-[#E4DCCB] dark:border-[#29251D]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm mb-1">تصویر کا لنک</label>
                    <input
                      dir="ltr"
                      value={profPhoto}
                      onChange={(e) => setProfPhoto(e.target.value)}
                      className="w-full surface-subtle rounded-xl px-4 py-2.5 text-sm text-left border border-[#E4DCCB] dark:border-[#29251D]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm mb-1">تعارف (Bio)</label>
                  <textarea
                    rows={3}
                    value={profBio}
                    onChange={(e) => setProfBio(e.target.value)}
                    className="w-full surface-subtle rounded-xl p-3 text-sm border border-[#E4DCCB] dark:border-[#29251D]"
                  />
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await updateAccountProfile({
                        fullName: profName,
                        bio: profBio,
                        photoURL: profPhoto,
                        languagePref: profLang,
                        themePref: theme,
                      });
                      onToast('پروفائل محفوظ ہو گئی۔');
                    } catch (err) {
                      onToast(formatUrduError(err));
                    }
                  }}
                  className="px-6 py-2.5 rounded-xl bg-[#D4AF37] text-[#0A0A0B] text-sm font-semibold"
                >
                  پروفائل محفوظ کریں
                </button>
              </div>

              <div className="surface-card rounded-2xl p-6 space-y-4">
                <h2 className="font-bold">پاس ورڈ تبدیل کریں</h2>
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="password"
                    dir="ltr"
                    value={newPass}
                    onChange={(e) => setNewPass(e.target.value)}
                    placeholder="نیا پاس ورڈ (کم از کم 6 حروف)"
                    className="flex-1 surface-subtle rounded-xl px-4 py-2.5 text-sm text-left border border-[#E4DCCB] dark:border-[#29251D]"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      if (newPass.length < 6) {
                        onToast('پاس ورڈ کم از کم 6 حروف کا ہو۔');
                        return;
                      }
                      try {
                        await changeUserPassword(newPass);
                        setNewPass('');
                        onToast('پاس ورڈ تبدیل ہو گیا۔');
                      } catch (err) {
                        onToast(formatUrduError(err));
                      }
                    }}
                    className="px-5 py-2.5 rounded-xl border border-[#D4AF37] text-sm font-medium"
                  >
                    تبدیل کریں
                  </button>
                </div>
              </div>

              <div className="surface-card rounded-2xl p-6 space-y-3 border-[#B91C1C]/30">
                <h2 className="font-bold text-[#B91C1C] dark:text-[#F87171]">اکاؤنٹ حذف کریں</h2>
                <p className="text-xs text-[#655E50] dark:text-[#A69F91]">
                  اکاؤنٹ حذف کرنے کے بعد آپ کی پروفائل واپس حاصل نہیں ہو سکے گی۔
                </p>
                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="px-4 py-2 rounded-lg border border-[#B91C1C]/50 text-[#B91C1C] dark:text-[#F87171] text-xs font-semibold"
                  >
                    اکاؤنٹ حذف کرنے کی درخواست
                  </button>
                ) : (
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await deleteCurrentAccount();
                          onNavigate('home');
                          onToast('آپ کا اکاؤنٹ حذف کر دیا گیا۔');
                        } catch (err) {
                          onToast(formatUrduError(err));
                        }
                      }}
                      className="px-4 py-2 rounded-lg bg-[#B91C1C] text-white text-xs font-semibold"
                    >
                      جی ہاں، مستقل حذف کریں
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="px-4 py-2 rounded-lg border text-xs"
                    >
                      منسوخ
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'settings' && (
            <div className="surface-card rounded-2xl p-6 sm:p-8 space-y-6">
              <h1 className="text-2xl font-bold">سیٹنگز</h1>
              <div className="flex items-center justify-between py-3 border-b border-[#E4DCCB] dark:border-[#29251D]">
                <div>
                  <div className="font-medium text-sm">تھیم موڈ</div>
                  <div className="text-xs text-[#655E50] dark:text-[#A69F91]">ڈارک (سیاہ و سنہری) یا لائٹ موڈ منتخب کریں</div>
                </div>
                <button
                  type="button"
                  onClick={onToggleTheme}
                  className="px-4 py-2 rounded-lg border border-[#D4AF37] text-sm font-medium"
                >
                  {theme === 'dark' ? 'لائٹ موڈ کریں' : 'ڈارک موڈ کریں'}
                </button>
              </div>
              <div className="flex items-center justify-between py-3 border-b border-[#E4DCCB] dark:border-[#29251D]">
                <div>
                  <div className="font-medium text-sm">پسندیدہ زبان</div>
                  <div className="text-xs text-[#655E50] dark:text-[#A69F91]">شاعری اور AI کے لیے بنیادی زبان</div>
                </div>
                <select
                  value={profLang}
                  onChange={(e) => setProfLang(e.target.value)}
                  className="surface-subtle rounded-lg px-3 py-2 text-sm border border-[#E4DCCB] dark:border-[#29251D]"
                >
                  {POETRY_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>{l.nameUr}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-center justify-between py-3">
                <div>
                  <div className="font-medium text-sm">براؤزر نوٹیفکیشنز</div>
                  <div className="text-xs text-[#655E50] dark:text-[#A69F91]">شاعری کی منظوری اور نئی اپ ڈیٹس کی اطلاع</div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (!('Notification' in window)) {
                      onToast('آپ کا براؤزر پش نوٹیفکیشن سپورٹ نہیں کرتا۔');
                      return;
                    }
                    const res = await Notification.requestPermission();
                    onToast(res === 'granted' ? 'نوٹیفکیشنز فعال ہو گئیں۔' : 'نوٹیفکیشن کی اجازت نہیں دی گئی۔');
                  }}
                  className="px-4 py-2 rounded-lg bg-[#D4AF37] text-[#0A0A0B] text-sm font-semibold"
                >
                  فعال کریں
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
