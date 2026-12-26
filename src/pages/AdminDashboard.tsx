import React, { useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  BookOpen,
  Check,
  Database,
  Flag,
  Grid,
  LayoutDashboard,
  LogOut,
  Plus,
  Settings,
  Shield,
  Sparkles,
  Trash2,
  User,
  Users,
  X,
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
import { POETRY_CATEGORIES, POETRY_LANGUAGES, getCategoryNameUr } from '../data/categoriesAndLanguages';
import { FIREBASE_CONFIG_META, db, formatUrduError, safeId, timestampToIso } from '../lib/firebase';
import type {
  AdminLogRecord,
  AdminTab,
  AiServerStatus,
  AppPage,
  ContentReportRecord,
  CustomerPoemRecord,
  NotificationRecord,
  PoemRecord,
} from '../types';

interface AdminUserRow {
  uid: string;
  fullName: string;
  username: string;
  email: string;
  status: 'active' | 'blocked';
  createdAtIso: string;
}

interface AdminDashboardProps {
  communityPoems: PoemRecord[];
  anthologyCount: number;
  onNavigate: (page: AppPage) => void;
  onRefreshPublic: () => Promise<void>;
  onToast: (msg: string) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  communityPoems,
  anthologyCount,
  onNavigate,
  onRefreshPublic,
  onToast,
}) => {
  const { account, isAdmin, logout } = useAuth();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [submissions, setSubmissions] = useState<CustomerPoemRecord[]>([]);
  const [reports, setReports] = useState<ContentReportRecord[]>([]);
  const [logs, setLogs] = useState<AdminLogRecord[]>([]);
  const [adminNotifs, setAdminNotifs] = useState<NotificationRecord[]>([]);
  const [aiStatus, setAiStatus] = useState<AiServerStatus | null>(null);
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [commentsCount, setCommentsCount] = useState(0);

  // Add new public poetry form
  const [pTitle, setPTitle] = useState('');
  const [pPoet, setPPoet] = useState('حسن ساجد');
  const [pText, setPText] = useState('');
  const [pLang, setPLang] = useState('Urdu');
  const [pCat, setPCat] = useState(POETRY_CATEGORIES[0].id);
  const [pFeatured, setPFeatured] = useState(false);
  const [pDaily, setPDaily] = useState(false);

  // Website settings
  const [siteAnnouncement, setSiteAnnouncement] = useState('');
  const [siteTagline, setSiteTagline] = useState('شاعری کی دنیا، آپ کے اپنے انداز میں');

  // New category form
  const [catNameUr, setCatNameUr] = useState('');
  const [catNameEn, setCatNameEn] = useState('');

  const writeAdminLog = async (action: string, targetType: string, targetId: string, details: string) => {
    if (!account) return;
    try {
      await setDoc(doc(db, 'adminLogs', safeId('log')), {
        adminId: account.uid,
        adminEmail: account.email,
        action: action.slice(0, 100),
        targetType: targetType.slice(0, 60),
        targetId: targetId.slice(0, 128),
        details: details.slice(0, 600),
        createdAt: serverTimestamp(),
      });
    } catch {
      // non-blocking
    }
  };

  const loadAll = async () => {
    if (!isAdmin) return;
    try {
      const [uSnap, sSnap, rSnap, lSnap, nSnap, cSnap] = await Promise.all([
        getDocs(query(collection(db, 'users'), limit(100))),
        getDocs(query(collection(db, 'customerPoetry'), limit(100))),
        getDocs(query(collection(db, 'contentReports'), limit(60))),
        getDocs(query(collection(db, 'adminLogs'), limit(60))),
        getDocs(query(collection(db, 'notifications'), where('audience', '==', 'admin'), limit(50))),
        getDocs(query(collection(db, 'comments'), limit(100))),
      ]);

      setUsers(
        uSnap.docs.map((d) => {
          const data = d.data();
          return {
            uid: d.id,
            fullName: String(data.fullName || ''),
            username: String(data.username || ''),
            email: String(data.email || ''),
            status: data.status === 'blocked' ? 'blocked' : 'active',
            createdAtIso: timestampToIso(data.createdAt),
          };
        }),
      );

      setSubmissions(
        sSnap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              title: String(data.title || ''),
              poetName: String(data.poetName || ''),
              text: String(data.text || ''),
              language: String(data.language || 'Urdu'),
              categoryId: String(data.categoryId || POETRY_CATEGORIES[0].id),
              ownerId: String(data.ownerId || ''),
              ownerUsername: String(data.ownerUsername || ''),
              visibility: data.visibility === 'public_request' ? ('public_request' as const) : ('private' as const),
              status: (data.status || 'draft') as CustomerPoemRecord['status'],
              adminNote: String(data.adminNote || ''),
              publicPoetryId: String(data.publicPoetryId || ''),
              createdAtIso: timestampToIso(data.createdAt),
              updatedAtIso: timestampToIso(data.updatedAt),
            };
          })
          .sort((a, b) => b.updatedAtIso.localeCompare(a.updatedAtIso)),
      );

      setReports(
        rSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            reporterId: String(data.reporterId || ''),
            poetryId: String(data.poetryId || ''),
            reason: String(data.reason || ''),
            details: String(data.details || ''),
            status: (data.status || 'open') as ContentReportRecord['status'],
            createdAtIso: timestampToIso(data.createdAt),
          };
        }),
      );

      setLogs(
        lSnap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              adminId: String(data.adminId || ''),
              adminEmail: String(data.adminEmail || ''),
              action: String(data.action || ''),
              targetType: String(data.targetType || ''),
              targetId: String(data.targetId || ''),
              details: String(data.details || ''),
              createdAtIso: timestampToIso(data.createdAt),
            };
          })
          .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso)),
      );

      setAdminNotifs(
        nSnap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              userId: String(data.userId || ''),
              audience: 'admin' as const,
              type: String(data.type || ''),
              title: String(data.title || ''),
              message: String(data.message || ''),
              isRead: Boolean(data.isRead),
              createdAtIso: timestampToIso(data.createdAt),
            };
          })
          .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso)),
      );

      setCommentsCount(cSnap.size);
    } catch (err) {
      console.error('Admin load failed:', err);
    }

    try {
      const res = await fetch('/api/ai/status');
      if (res.ok) setAiStatus((await res.json()) as AiServerStatus);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    void loadAll();
  }, [isAdmin]);

  if (!account || !isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="surface-card rounded-2xl p-10 space-y-4">
          <Shield className="w-10 h-10 text-[#B91C1C] mx-auto" />
          <h1 className="text-2xl font-bold">ایڈمن رسائی محدود ہے</h1>
          <p className="text-sm text-[#655E50] dark:text-[#A69F91] leading-relaxed">
            یہ صفحہ صرف تصدیق شدہ ایڈمن اکاؤنٹ کے لیے محفوظ ہے۔ عوامی صارفین خود کو ایڈمن مقرر نہیں کر سکتے۔
          </p>
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="px-6 py-2.5 rounded-xl bg-[#D4AF37] text-[#0A0A0B] text-sm font-semibold"
          >
            ہوم پیج پر واپس جائیں
          </button>
        </div>
      </div>
    );
  }

  const handleApproveSubmission = async (sub: CustomerPoemRecord) => {
    const publicId = safeId('pub');
    const note = (reviewNotes[sub.id] || 'بہت عمدہ کلام! پبلک لائبریری میں شامل کر دیا گیا۔').slice(0, 1000);
    try {
      await setDoc(doc(db, 'poetry', publicId), {
        title: sub.title,
        poetName: sub.poetName,
        text: sub.text,
        language: sub.language,
        categoryId: sub.categoryId,
        authorId: sub.ownerId,
        authorUsername: sub.ownerUsername,
        status: 'approved',
        isFeatured: false,
        isDaily: false,
        isTrending: false,
        likesCount: 0,
        commentsCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'customerPoetry', sub.id), {
        status: 'approved',
        adminNote: note,
        publicPoetryId: publicId,
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'notifications', safeId('notif')), {
        userId: sub.ownerId,
        audience: 'user',
        type: 'poetry_approved',
        title: 'آپ کی شاعری منظور ہو گئی',
        message: `"${sub.title}" پبلک لائبریری میں شائع کر دی گئی ہے۔`,
        isRead: false,
        createdAt: serverTimestamp(),
      });
      await writeAdminLog('approve_poetry', 'customerPoetry', sub.id, `Approved ${sub.title}`);
      await Promise.all([loadAll(), onRefreshPublic()]);
      onToast('شاعری منظور اور پبلک لائبریری میں شائع کر دی گئی۔');
    } catch (err) {
      onToast(formatUrduError(err));
    }
  };

  const handleRejectSubmission = async (sub: CustomerPoemRecord) => {
    const note = (reviewNotes[sub.id] || 'براہِ کرم املا یا موضوع کی درستگی کر کے دوبارہ ارسال کریں۔').slice(0, 1000);
    try {
      await updateDoc(doc(db, 'customerPoetry', sub.id), {
        status: 'rejected',
        adminNote: note,
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'notifications', safeId('notif')), {
        userId: sub.ownerId,
        audience: 'user',
        type: 'poetry_rejected',
        title: 'شاعری پر نظرثانی درکار ہے',
        message: `"${sub.title}" مسترد ہوئی۔ نوٹ: ${note}`,
        isRead: false,
        createdAt: serverTimestamp(),
      });
      await writeAdminLog('reject_poetry', 'customerPoetry', sub.id, note);
      await loadAll();
      onToast('شاعری مسترد کر دی گئی اور صارف کو نوٹ بھیج دیا گیا۔');
    } catch (err) {
      onToast(formatUrduError(err));
    }
  };

  const handleCreatePublicPoem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pTitle.trim() || !pText.trim()) return;
    const id = safeId('pub');
    try {
      await setDoc(doc(db, 'poetry', id), {
        title: pTitle.trim().slice(0, 200),
        poetName: pPoet.trim().slice(0, 120) || 'حسن ساجد',
        text: pText.trim().slice(0, 10000),
        language: pLang,
        categoryId: pCat,
        authorId: account.uid,
        authorUsername: account.username,
        status: 'approved',
        isFeatured: pFeatured,
        isDaily: pDaily,
        isTrending: false,
        likesCount: 0,
        commentsCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await writeAdminLog('create_public_poetry', 'poetry', id, pTitle.trim());
      setPTitle('');
      setPText('');
      setPFeatured(false);
      setPDaily(false);
      await Promise.all([loadAll(), onRefreshPublic()]);
      onToast('نئی پبلک شاعری شامل ہو گئی۔');
    } catch (err) {
      onToast(formatUrduError(err));
    }
  };

  const handleToggleBlockUser = async (u: AdminUserRow) => {
    const nextStatus = u.status === 'active' ? 'blocked' : 'active';
    try {
      await updateDoc(doc(db, 'users', u.uid), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      await writeAdminLog(nextStatus === 'blocked' ? 'block_user' : 'unblock_user', 'users', u.uid, u.email);
      await loadAll();
      onToast(nextStatus === 'blocked' ? 'صارف بلاک کر دیا گیا۔' : 'صارف فعال کر دیا گیا۔');
    } catch (err) {
      onToast(formatUrduError(err));
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await setDoc(doc(db, 'websiteSettings', 'public'), {
        siteNameUr: 'حسن پوئٹری ہب',
        siteNameEn: 'HASSAN POETRY HUB',
        taglineUr: siteTagline.trim().slice(0, 240) || 'شاعری کی دنیا، آپ کے اپنے انداز میں',
        announcementUr: siteAnnouncement.trim().slice(0, 500),
        aiModel: aiStatus?.selectedModel || 'gemini-helium',
        aiEnabled: true,
        updatedAt: serverTimestamp(),
      });
      await writeAdminLog('update_settings', 'websiteSettings', 'public', siteAnnouncement.slice(0, 80));
      onToast('ویب سائٹ سیٹنگز محفوظ ہو گئیں۔');
    } catch (err) {
      onToast(formatUrduError(err));
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catNameUr.trim() || !catNameEn.trim()) return;
    const slug = catNameEn.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 50) || safeId('cat');
    try {
      await setDoc(doc(db, 'categories', slug), {
        slug,
        nameUr: catNameUr.trim().slice(0, 120),
        nameEn: catNameEn.trim().slice(0, 120),
        sortOrder: POETRY_CATEGORIES.length + 1,
        isActive: true,
        updatedAt: serverTimestamp(),
      });
      await writeAdminLog('add_category', 'categories', slug, catNameUr);
      setCatNameUr('');
      setCatNameEn('');
      onToast('نئی کیٹیگری محفوظ ہو گئی۔');
    } catch (err) {
      onToast(formatUrduError(err));
    }
  };

  const pendingSubs = submissions.filter((s) => s.status === 'pending');
  const approvedSubs = submissions.filter((s) => s.status === 'approved');
  const rejectedSubs = submissions.filter((s) => s.status === 'rejected');
  const totalLikes = communityPoems.reduce((sum, p) => sum + p.likesCount, 0);

  const nav: { id: AdminTab | 'logout'; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'overview', label: 'ڈیش بورڈ', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'submissions', label: 'کسٹمر شاعری درخواستیں', icon: <Check className="w-4 h-4" />, badge: pendingSubs.length },
    { id: 'poetry', label: 'شاعری مینجمنٹ', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'add-poetry', label: 'نئی شاعری شامل کریں', icon: <Plus className="w-4 h-4" /> },
    { id: 'categories', label: 'Categories Management', icon: <Grid className="w-4 h-4" /> },
    { id: 'users', label: 'User Management', icon: <Users className="w-4 h-4" /> },
    { id: 'ai-settings', label: 'AI Agent Settings', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'ai-reports', label: 'AI Usage Reports', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'notifications', label: 'نوٹیفکیشنز', icon: <Bell className="w-4 h-4" /> },
    { id: 'reports', label: 'Content Reports', icon: <Flag className="w-4 h-4" /> },
    { id: 'logs', label: 'Activity Logs', icon: <Activity className="w-4 h-4" /> },
    { id: 'settings', label: 'Website Settings', icon: <Settings className="w-4 h-4" /> },
    { id: 'database', label: 'Database Management', icon: <Database className="w-4 h-4" /> },
    { id: 'profile', label: 'Admin Profile', icon: <User className="w-4 h-4" /> },
    { id: 'logout', label: 'Logout', icon: <LogOut className="w-4 h-4" /> },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-3 surface-card rounded-2xl p-4 space-y-4">
          <div className="pb-4 border-b border-[#E4DCCB] dark:border-[#29251D]">
            <p className="text-xs text-[#9A7418] dark:text-[#D4AF37]">محفوظ ایڈمن پینل</p>
            <h2 className="text-lg font-bold mt-0.5 truncate">{account.fullName}</h2>
            <p className="text-xs text-[#655E50] dark:text-[#A69F91] truncate" dir="ltr">{account.email}</p>
          </div>
          <nav className="flex lg:flex-col overflow-x-auto lg:overflow-visible gap-1 pb-2 lg:pb-0">
            {nav.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={async () => {
                  if (item.id === 'logout') {
                    await logout();
                    onNavigate('home');
                    return;
                  }
                  setTab(item.id);
                }}
                className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm whitespace-nowrap shrink-0 transition-colors ${
                  tab === item.id
                    ? 'bg-[#D4AF37]/15 text-[#9A7418] dark:text-[#D4AF37] font-semibold'
                    : item.id === 'logout'
                    ? 'text-[#B91C1C] dark:text-[#F87171]'
                    : 'text-[#655E50] dark:text-[#A69F91] hover:text-[#161410] dark:hover:text-[#F5F2EB]'
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  {item.icon}
                  {item.label}
                </span>
                {item.badge && item.badge > 0 ? (
                  <span className="font-num text-xs font-bold text-[#9A7418] dark:text-[#D4AF37]">
                    {item.badge}
                  </span>
                ) : null}
              </button>
            ))}
          </nav>
        </aside>

        <section className="lg:col-span-9 space-y-6">
          {tab === 'overview' && (
            <div className="space-y-6">
              <h1 className="text-2xl font-bold">ایڈمن ڈیش بورڈ خلاصہ</h1>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {[
                  { label: 'کل صارفین', value: users.length },
                  { label: 'فعال صارفین', value: users.filter((u) => u.status === 'active').length },
                  { label: 'کل شاعری (بمعہ ذخیرہ)', value: anthologyCount + communityPoems.length },
                  { label: 'زیرِ التواء درخواستیں', value: pendingSubs.length },
                  { label: 'منظور شدہ کمیونٹی کلام', value: approvedSubs.length + communityPoems.length },
                  { label: 'مسترد شدہ شاعری', value: rejectedSubs.length },
                  { label: 'کل لائکس (کمیونٹی)', value: totalLikes },
                  { label: 'کل تبصرے', value: commentsCount },
                  { label: 'AI جنریشنز', value: aiStatus?.usage.totalRequests ?? 0 },
                ].map((k) => (
                  <div key={k.label} className="surface-card rounded-xl p-5">
                    <div className="text-2xl font-bold font-num text-[#9A7418] dark:text-[#D4AF37]">
                      {k.value}
                    </div>
                    <div className="text-xs text-[#655E50] dark:text-[#A69F91] mt-1">{k.label}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'submissions' && (
            <div className="space-y-5">
              <h1 className="text-2xl font-bold">کسٹمر شاعری کی درخواستیں ({pendingSubs.length})</h1>
              {pendingSubs.length === 0 ? (
                <div className="surface-card rounded-2xl p-10 text-center text-sm text-[#655E50] dark:text-[#A69F91]">
                  اس وقت کوئی درخواست منظوری کے انتظار میں نہیں ہے۔
                </div>
              ) : (
                pendingSubs.map((sub) => (
                  <div key={sub.id} className="surface-card rounded-2xl p-6 space-y-4">
                    <div className="text-xs text-[#655E50] dark:text-[#A69F91]">
                      <strong className="text-[#9A7418] dark:text-[#D4AF37]">{getCategoryNameUr(sub.categoryId)}</strong> · {sub.language} · @{sub.ownerUsername}
                    </div>
                    <h3 className="text-xl font-bold">{sub.title}</h3>
                    <p className="whitespace-pre-line font-poetry text-lg leading-loose">{sub.text}</p>
                    <input
                      type="text"
                      value={reviewNotes[sub.id] || ''}
                      onChange={(e) => setReviewNotes((prev) => ({ ...prev, [sub.id]: e.target.value }))}
                      placeholder="صارف کے لیے ریویو نوٹ لکھیں..."
                      className="w-full surface-subtle rounded-xl px-4 py-2 text-sm border border-[#E4DCCB] dark:border-[#29251D]"
                    />
                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => void handleApproveSubmission(sub)}
                        className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#15803D] text-white text-sm font-semibold"
                      >
                        <Check className="w-4 h-4" /> منظور کریں و شائع کریں
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleRejectSubmission(sub)}
                        className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#B91C1C] text-white text-sm font-semibold"
                      >
                        <X className="w-4 h-4" /> مسترد کریں
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'poetry' && (
            <div className="space-y-4">
              <h1 className="text-2xl font-bold">پبلک شاعری مینجمنٹ ({communityPoems.length} Firestore کلام)</h1>
              {communityPoems.length === 0 ? (
                <div className="surface-card rounded-2xl p-8 text-center text-sm text-[#655E50] dark:text-[#A69F91]">
                  ابھی Firestore میں کوئی کمیونٹی کلام شامل نہیں ہوا۔ "نئی شاعری شامل کریں" سے شامل کریں۔
                </div>
              ) : (
                <div className="space-y-3">
                  {communityPoems.map((p) => (
                    <div key={p.id} className="surface-card rounded-xl p-5 flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <div className="text-xs text-[#655E50] dark:text-[#A69F91]">
                          {getCategoryNameUr(p.categoryId)} · {p.language} · @{p.authorUsername}
                        </div>
                        <h3 className="font-bold mt-1">{p.title}</h3>
                        <p className="text-xs text-[#655E50] dark:text-[#A69F91] mt-1 line-clamp-2">{p.text}</p>
                      </div>
                      <div className="flex flex-wrap gap-2 text-xs">
                        <button
                          type="button"
                          onClick={async () => {
                            await updateDoc(doc(db, 'poetry', p.id), {
                              isFeatured: !p.isFeatured,
                              updatedAt: serverTimestamp(),
                            });
                            await onRefreshPublic();
                            onToast('منتخب حالت تبدیل ہو گئی۔');
                          }}
                          className={`px-3 py-1.5 rounded-lg border ${p.isFeatured ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#D4AF37]' : ''}`}
                        >
                          {p.isFeatured ? 'منتخب شدہ' : 'منتخب بنائیں'}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await updateDoc(doc(db, 'poetry', p.id), {
                              isDaily: !p.isDaily,
                              updatedAt: serverTimestamp(),
                            });
                            await onRefreshPublic();
                            onToast('آج کا شعر اپ ڈیٹ ہوا۔');
                          }}
                          className={`px-3 py-1.5 rounded-lg border ${p.isDaily ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#D4AF37]' : ''}`}
                        >
                          {p.isDaily ? 'آج کا شعر' : 'آج کا شعر بنائیں'}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteDoc(doc(db, 'poetry', p.id));
                            await writeAdminLog('delete_poetry', 'poetry', p.id, p.title);
                            await onRefreshPublic();
                            onToast('شاعری حذف ہو گئی۔');
                          }}
                          className="p-1.5 text-[#B91C1C]"
                          title="حذف کریں"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'add-poetry' && (
            <form onSubmit={handleCreatePublicPoem} className="surface-card rounded-2xl p-6 sm:p-8 space-y-4">
              <h1 className="text-2xl font-bold">پبلک لائبریری میں نئی شاعری شامل کریں</h1>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input value={pTitle} onChange={(e) => setPTitle(e.target.value)} required placeholder="عنوان" className="surface-subtle rounded-xl px-4 py-2.5 text-sm border border-[#E4DCCB] dark:border-[#29251D]" />
                <input value={pPoet} onChange={(e) => setPPoet(e.target.value)} required placeholder="شاعر کا نام" className="surface-subtle rounded-xl px-4 py-2.5 text-sm border border-[#E4DCCB] dark:border-[#29251D]" />
              </div>
              <textarea value={pText} onChange={(e) => setPText(e.target.value)} required rows={6} placeholder="مکمل شاعری..." className="w-full surface-subtle rounded-xl p-4 text-base font-poetry border border-[#E4DCCB] dark:border-[#29251D]" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <select value={pCat} onChange={(e) => setPCat(e.target.value)} className="surface-subtle rounded-xl px-3 py-2.5 text-sm border border-[#E4DCCB] dark:border-[#29251D]">
                  {POETRY_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.nameUr}</option>)}
                </select>
                <select value={pLang} onChange={(e) => setPLang(e.target.value)} className="surface-subtle rounded-xl px-3 py-2.5 text-sm border border-[#E4DCCB] dark:border-[#29251D]">
                  {POETRY_LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.nameUr}</option>)}
                </select>
              </div>
              <div className="flex gap-6 text-sm">
                <label className="inline-flex items-center gap-2"><input type="checkbox" checked={pFeatured} onChange={(e) => setPFeatured(e.target.checked)} className="accent-[#D4AF37]" /> منتخب شاعری</label>
                <label className="inline-flex items-center gap-2"><input type="checkbox" checked={pDaily} onChange={(e) => setPDaily(e.target.checked)} className="accent-[#D4AF37]" /> آج کا شعر</label>
              </div>
              <button type="submit" className="px-6 py-2.5 rounded-xl bg-[#D4AF37] text-[#0A0A0B] font-semibold text-sm">
                شائع کریں
              </button>
            </form>
          )}

          {tab === 'categories' && (
            <div className="space-y-6">
              <h1 className="text-2xl font-bold">کیٹیگریز مینجمنٹ ({POETRY_CATEGORIES.length} بنیادی)</h1>
              <form onSubmit={handleSaveCategory} className="surface-card rounded-2xl p-5 flex flex-col sm:flex-row gap-3">
                <input value={catNameUr} onChange={(e) => setCatNameUr(e.target.value)} required placeholder="اردو نام" className="flex-1 surface-subtle rounded-xl px-4 py-2 text-sm border" />
                <input value={catNameEn} onChange={(e) => setCatNameEn(e.target.value)} required dir="ltr" placeholder="English Name" className="flex-1 surface-subtle rounded-xl px-4 py-2 text-sm text-left border" />
                <button type="submit" className="px-5 py-2 rounded-xl bg-[#D4AF37] text-[#0A0A0B] text-sm font-semibold">شامل کریں</button>
              </form>
              <div className="surface-card rounded-2xl divide-y divide-[#E4DCCB] dark:divide-[#29251D]">
                {POETRY_CATEGORIES.map((c) => (
                  <div key={c.id} className="px-5 py-3 flex items-center justify-between text-sm">
                    <span><strong className="font-num text-[#9A7418] dark:text-[#D4AF37] ml-2">{c.sortOrder}.</strong>{c.nameUr}</span>
                    <span className="text-xs text-[#655E50] dark:text-[#A69F91] font-num">50 ابتدائی اشعار</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'users' && (
            <div className="space-y-4">
              <h1 className="text-2xl font-bold">یوزر مینجمنٹ ({users.length})</h1>
              <div className="surface-card rounded-2xl overflow-x-auto">
                <table className="w-full text-sm text-right">
                  <thead className="border-b border-[#E4DCCB] dark:border-[#29251D] text-xs text-[#655E50] dark:text-[#A69F91]">
                    <tr>
                      <th className="p-4">نام</th>
                      <th className="p-4">یوزر نیم</th>
                      <th className="p-4">ای میل</th>
                      <th className="p-4">حالت</th>
                      <th className="p-4">عمل</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4DCCB] dark:divide-[#29251D]">
                    {users.map((u) => (
                      <tr key={u.uid}>
                        <td className="p-4 font-medium">{u.fullName}</td>
                        <td className="p-4 font-num">@{u.username}</td>
                        <td className="p-4 font-num text-xs" dir="ltr">{u.email}</td>
                        <td className="p-4">
                          <span className={u.status === 'active' ? 'text-[#15803D] dark:text-[#4ADE80]' : 'text-[#B91C1C]'}>
                            {u.status === 'active' ? 'فعال' : 'بلاک'}
                          </span>
                        </td>
                        <td className="p-4">
                          <button
                            type="button"
                            onClick={() => void handleToggleBlockUser(u)}
                            className="text-xs px-3 py-1 rounded-lg border border-[#E4DCCB] dark:border-[#29251D] hover:border-[#D4AF37]"
                          >
                            {u.status === 'active' ? 'بلاک کریں' : 'ان بلاک کریں'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {(tab === 'ai-settings' || tab === 'ai-reports') && (
            <div className="space-y-6">
              <h1 className="text-2xl font-bold">
                {tab === 'ai-settings' ? 'AI ایجنٹ و فری ٹئیر سیٹنگز' : 'AI استعمال کی رپورٹس'}
              </h1>
              <div className="surface-card rounded-2xl p-6 space-y-4 text-sm">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="surface-subtle rounded-xl p-4">
                    <div className="text-xs text-[#655E50] dark:text-[#A69F91]">بلنگ پالیسی</div>
                    <div className="font-bold text-[#9A7418] dark:text-[#D4AF37] mt-1">Free Tier Only</div>
                  </div>
                  <div className="surface-subtle rounded-xl p-4">
                    <div className="text-xs text-[#655E50] dark:text-[#A69F91]">منتخب ماڈل</div>
                    <div className="font-bold font-num mt-1">{aiStatus?.selectedModel || 'gemini-helium'}</div>
                  </div>
                  <div className="surface-subtle rounded-xl p-4">
                    <div className="text-xs text-[#655E50] dark:text-[#A69F91]">API کنکشن</div>
                    <div className="font-bold mt-1">
                      {aiStatus?.apiKeyConfigured ? 'سرور پر فعال' : 'Settings > Secrets درکار'}
                    </div>
                  </div>
                </div>
                <p className="text-xs text-[#655E50] dark:text-[#A69F91] leading-relaxed">
                  GEMINI_API_KEY مکمل طور پر سرور کے ماحولیاتی متغیرات (Environment Secrets) میں محفوظ رہتی ہے۔ کسی پیڈ ماڈل پر خودکار سوئچ مکمل طور پر بند ہے۔
                </p>
                {aiStatus && (
                  <div className="pt-3 border-t border-[#E4DCCB] dark:border-[#29251D] grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                    <div><div className="text-xl font-bold font-num">{aiStatus.usage.totalRequests}</div><div className="text-xs text-[#655E50]">کل درخواستیں</div></div>
                    <div><div className="text-xl font-bold font-num text-[#15803D]">{aiStatus.usage.successfulRequests}</div><div className="text-xs text-[#655E50]">کامیاب</div></div>
                    <div><div className="text-xl font-bold font-num text-[#B45309]">{aiStatus.usage.quotaErrors}</div><div className="text-xs text-[#655E50]">کوٹہ الرٹ</div></div>
                    <div><div className="text-xl font-bold font-num text-[#B91C1C]">{aiStatus.usage.otherErrors}</div><div className="text-xs text-[#655E50]">دیگر خرابیاں</div></div>
                  </div>
                )}
                {tab === 'ai-reports' && aiStatus?.usage.history.length ? (
                  <ul className="divide-y divide-[#E4DCCB] dark:divide-[#29251D] text-xs pt-2">
                    {aiStatus.usage.history.map((h) => (
                      <li key={h.id} className="py-2 flex justify-between gap-2">
                        <span>{h.feature} · {h.language} · <span className="font-num">{h.model}</span></span>
                        <span className="font-num">{h.status}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </div>
          )}

          {tab === 'notifications' && (
            <div className="space-y-3">
              <h1 className="text-2xl font-bold">ایڈمن نوٹیفکیشنز ({adminNotifs.length})</h1>
              {adminNotifs.map((n) => (
                <div key={n.id} className="surface-card rounded-xl p-4 space-y-1">
                  <div className="flex justify-between text-xs"><strong className="text-[#9A7418] dark:text-[#D4AF37]">{n.title}</strong><span className="font-num">{n.createdAtIso.slice(0, 10)}</span></div>
                  <p className="text-sm">{n.message}</p>
                </div>
              ))}
            </div>
          )}

          {tab === 'reports' && (
            <div className="space-y-3">
              <h1 className="text-2xl font-bold">مواد کی رپورٹس ({reports.length})</h1>
              {reports.length === 0 ? (
                <div className="surface-card rounded-2xl p-8 text-center text-sm text-[#655E50]">کوئی رپورٹ موجود نہیں۔</div>
              ) : (
                reports.map((r) => (
                  <div key={r.id} className="surface-card rounded-xl p-5 flex flex-wrap justify-between gap-3">
                    <div>
                      <div className="font-bold text-sm">{r.reason}</div>
                      <p className="text-xs text-[#655E50] dark:text-[#A69F91] mt-1">{r.details || r.poetryId}</p>
                    </div>
                    <div className="flex gap-2 text-xs">
                      <button
                        type="button"
                        onClick={async () => {
                          await updateDoc(doc(db, 'contentReports', r.id), { status: 'resolved' });
                          await loadAll();
                          onToast('رپورٹ حل شدہ قرار دے دی گئی۔');
                        }}
                        className="px-3 py-1 rounded bg-[#15803D] text-white"
                      >
                        حل شدہ
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await updateDoc(doc(db, 'contentReports', r.id), { status: 'dismissed' });
                          await loadAll();
                          onToast('رپورٹ خارج کر دی گئی۔');
                        }}
                        className="px-3 py-1 rounded border"
                      >
                        خارج
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'logs' && (
            <div className="space-y-3">
              <h1 className="text-2xl font-bold">Activity Logs ({logs.length})</h1>
              <div className="surface-card rounded-2xl divide-y divide-[#E4DCCB] dark:divide-[#29251D]">
                {logs.map((l) => (
                  <div key={l.id} className="p-4 flex flex-wrap justify-between text-xs gap-2">
                    <span><strong className="text-[#9A7418] dark:text-[#D4AF37]">{l.action}</strong> — {l.details}</span>
                    <span className="font-num text-[#655E50]">{l.createdAtIso.slice(0, 16).replace('T', ' ')}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'settings' && (
            <form onSubmit={handleSaveSettings} className="surface-card rounded-2xl p-6 space-y-4">
              <h1 className="text-2xl font-bold">ویب سائٹ سیٹنگز</h1>
              <div>
                <label className="block text-sm mb-1">ٹیگ لائن</label>
                <input value={siteTagline} onChange={(e) => setSiteTagline(e.target.value)} className="w-full surface-subtle rounded-xl px-4 py-2.5 text-sm border" />
              </div>
              <div>
                <label className="block text-sm mb-1">ہوم پیج اعلان (Announcement Banner)</label>
                <input value={siteAnnouncement} onChange={(e) => setSiteAnnouncement(e.target.value)} placeholder="مثلاً: نئے شعرا کرام کو خوش آمدید!" className="w-full surface-subtle rounded-xl px-4 py-2.5 text-sm border" />
              </div>
              <button type="submit" className="px-6 py-2.5 rounded-xl bg-[#D4AF37] text-[#0A0A0B] font-semibold text-sm">
                سیٹنگز محفوظ کریں
              </button>
            </form>
          )}

          {tab === 'database' && (
            <div className="surface-card rounded-2xl p-6 space-y-4">
              <h1 className="text-2xl font-bold">ڈیٹا بیس مینجمنٹ</h1>
              <div className="text-sm space-y-2 font-num">
                <p>Firebase Project ID: <strong>{FIREBASE_CONFIG_META.projectId}</strong></p>
                <p>Firestore Database ID: <strong>{FIREBASE_CONFIG_META.databaseId}</strong></p>
                <p>ابتدائی بنڈلڈ ذخیرہ: <strong>{anthologyCount} اشعار (25 کیٹیگریز × 50)</strong></p>
                <p>لائیو Firestore کلام: <strong>{communityPoems.length}</strong></p>
              </div>
              <button
                type="button"
                onClick={() => void loadAll()}
                className="px-5 py-2.5 rounded-xl bg-[#D4AF37] text-[#0A0A0B] text-sm font-semibold"
              >
                ڈیٹا تازہ کریں
              </button>
            </div>
          )}

          {tab === 'profile' && (
            <div className="surface-card rounded-2xl p-6 space-y-2">
              <h1 className="text-2xl font-bold">ایڈمن پروفائل</h1>
              <p className="text-sm">نام: <strong>{account.fullName}</strong></p>
              <p className="text-sm" dir="ltr">Email: <strong>{account.email}</strong></p>
              <p className="text-xs text-[#9A7418] dark:text-[#D4AF37]">کردار: تصدیق شدہ منتظم (Verified Admin)</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
