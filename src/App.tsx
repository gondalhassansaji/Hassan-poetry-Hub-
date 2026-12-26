import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { WifiOff } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { getAnthologyPoems } from './data/poetryCatalog';
import {
  db,
  formatUrduError,
  safeId,
  timestampToIso,
} from './lib/firebase';
import {
  getOfflinePoems,
  getPendingSyncItems,
  getReadingHistory,
  getSavedCategoriesOffline,
  queuePendingSync,
  recordReadingHistory,
  removePendingSyncItem,
  removePoemOffline,
  saveCategoryOffline,
  savePoemOffline,
  type ReadingHistoryEntry,
  type SavedCategorySnapshot,
} from './lib/offlineDb';
import { useOnlineStatus } from './lib/usePWA';
import type {
  AppPage,
  CollectionItemRecord,
  CollectionRecord,
  CustomerPoemRecord,
  NotificationRecord,
  PoemRecord,
  ThemeMode,
} from './types';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PoemDetailModal } from './components/PoemDetailModal';
import { HomePage } from './pages/HomePage';
import { LibraryPage } from './pages/LibraryPage';
import { CategoriesPage } from './pages/CategoriesPage';
import { AuthPage } from './pages/AuthPages';
import { AiPoetryPage } from './pages/AiPoetryPage';
import { ImageStudioPage } from './pages/ImageStudioPage';
import { CustomerDashboard } from './pages/CustomerDashboard';
import { AdminDashboard } from './pages/AdminDashboard';
import { AboutPage, ContactPage, PrivacyPage, TermsPage } from './pages/StaticInfoPages';

const PAGE_TITLES: Record<AppPage, string> = {
  home: 'حسن پوئٹری ہب — HASSAN POETRY HUB | شاعری کی دنیا',
  library: 'مشترکہ لائبریری — حسن پوئٹری ہب',
  categories: '25 کیٹیگریز — حسن پوئٹری ہب',
  trending: 'مقبول شاعری — حسن پوئٹری ہب',
  daily: 'آج کا شعر — حسن پوئٹری ہب',
  ai: 'میرا AI شاعری اسسٹنٹ — حسن پوئٹری ہب',
  studio: 'پوئٹری امیج اسٹوڈیو — حسن پوئٹری ہب',
  about: 'ہمارے بارے میں — حسن پوئٹری ہب',
  contact: 'رابطہ کریں — حسن پوئٹری ہب',
  privacy: 'رازداری کی پالیسی — حسن پوئٹری ہب',
  terms: 'شرائط و ضوابط — حسن پوئٹری ہب',
  login: 'لاگ اِن — حسن پوئٹری ہب',
  register: 'رجسٹر — حسن پوئٹری ہب',
  dashboard: 'کسٹمر ڈیش بورڈ — حسن پوئٹری ہب',
  admin: 'ایڈمن پینل — حسن پوئٹری ہب',
};

function AppInner() {
  const { account, authReady } = useAuth();
  const isOnline = useOnlineStatus();

  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('hph_theme');
    return saved === 'light' ? 'light' : 'dark';
  });
  const [page, setPage] = useState<AppPage>(() => {
    const params = new URLSearchParams(window.location.search);
    const p = params.get('page') as AppPage | null;
    return p && p in PAGE_TITLES ? p : 'home';
  });
  const [libraryCategory, setLibraryCategory] = useState('');
  const [communityPoems, setCommunityPoems] = useState<PoemRecord[]>([]);
  const [announcement, setAnnouncement] = useState('');

  // Private user state
  const [myPoems, setMyPoems] = useState<CustomerPoemRecord[]>([]);
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set());
  const [favourites, setFavourites] = useState<PoemRecord[]>([]);
  const [collections, setCollections] = useState<CollectionRecord[]>([]);
  const [collectionItems, setCollectionItems] = useState<CollectionItemRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);

  // Offline IndexedDB state
  const [offlinePoems, setOfflinePoems] = useState<PoemRecord[]>([]);
  const [savedCategoriesOffline, setSavedCategoriesOffline] = useState<SavedCategorySnapshot[]>([]);
  const [readingHistory, setReadingHistory] = useState<ReadingHistoryEntry[]>([]);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);

  // Modal & studio handoff
  const [selectedPoem, setSelectedPoem] = useState<PoemRecord | null>(null);
  const [studioText, setStudioText] = useState('');
  const [studioPoet, setStudioPoet] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const anthologyPoems = useMemo(() => getAnthologyPoems(), []);
  const allPoems = useMemo(
    () => [...communityPoems, ...anthologyPoems],
    [communityPoems, anthologyPoems],
  );
  const favouriteIds = useMemo(() => new Set(favourites.map((f) => f.id)), [favourites]);
  const offlineIds = useMemo(() => new Set(offlinePoems.map((o) => o.id)), [offlinePoems]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 3200);
  }, []);

  // Theme sync
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('hph_theme', theme);
  }, [theme]);

  // SEO document title
  useEffect(() => {
    document.title = PAGE_TITLES[page] || PAGE_TITLES.home;
  }, [page]);

  const navigate = useCallback((target: AppPage, categoryId?: string) => {
    if (target === 'library') {
      setLibraryCategory(categoryId || '');
    }
    setPage(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Load offline IndexedDB cache on mount
  const loadOfflineState = useCallback(async () => {
    const [poemsCache, catsCache, histCache, pending] = await Promise.all([
      getOfflinePoems(),
      getSavedCategoriesOffline(),
      getReadingHistory(),
      getPendingSyncItems(),
    ]);
    setOfflinePoems(poemsCache);
    setSavedCategoriesOffline(catsCache);
    setReadingHistory(histCache);
    setPendingSyncCount(pending.length);
  }, []);

  useEffect(() => {
    void loadOfflineState();
  }, [loadOfflineState]);

  // Load approved community poetry & public settings
  const loadPublicData = useCallback(async () => {
    try {
      const q = query(
        collection(db, 'poetry'),
        where('status', '==', 'approved'),
        limit(120),
      );
      const snap = await getDocs(q);
      const rows: PoemRecord[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title || ''),
          poetName: String(data.poetName || ''),
          text: String(data.text || ''),
          language: String(data.language || 'Urdu'),
          categoryId: String(data.categoryId || 'cat-love'),
          authorId: String(data.authorId || ''),
          authorUsername: String(data.authorUsername || 'poet'),
          status: 'approved',
          isFeatured: Boolean(data.isFeatured),
          isDaily: Boolean(data.isDaily),
          isTrending: Boolean(data.isTrending),
          likesCount: Number(data.likesCount || 0),
          commentsCount: Number(data.commentsCount || 0),
          imageUrl: data.imageUrl ? String(data.imageUrl) : undefined,
          createdAtIso: timestampToIso(data.createdAt),
          source: 'community',
        };
      });
      setCommunityPoems(rows);
    } catch {
      // gracefully fallback to bundled anthology if offline
    }

    try {
      const settingsSnap = await getDoc(doc(db, 'websiteSettings', 'public'));
      if (settingsSnap.exists()) {
        const d = settingsSnap.data();
        setAnnouncement(String(d.announcementUr || ''));
      }
    } catch {
      // non-blocking
    }
  }, []);

  useEffect(() => {
    void loadPublicData();
  }, [loadPublicData]);

  // Load current user's private data strictly scoped to account.uid
  const loadMyPrivateData = useCallback(async () => {
    if (!authReady || !account?.uid) {
      setMyPoems([]);
      setLikedIds(new Set());
      setFavourites([]);
      setCollections([]);
      setCollectionItems([]);
      setNotifications([]);
      return;
    }

    const uid = account.uid;
    try {
      const [cpSnap, likesSnap, favSnap, colSnap, colItemsSnap, notifSnap] = await Promise.all([
        getDocs(query(collection(db, 'customerPoetry'), where('ownerId', '==', uid), limit(100))),
        getDocs(query(collection(db, 'likes'), where('userId', '==', uid), limit(150))),
        getDocs(query(collection(db, 'favourites'), where('userId', '==', uid), limit(100))),
        getDocs(query(collection(db, 'collections'), where('ownerId', '==', uid), limit(50))),
        getDocs(query(collection(db, 'collectionItems'), where('ownerId', '==', uid), limit(150))),
        getDocs(query(collection(db, 'notifications'), where('userId', '==', uid), limit(50))),
      ]);

      setMyPoems(
        cpSnap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              title: String(data.title || ''),
              poetName: String(data.poetName || ''),
              text: String(data.text || ''),
              language: String(data.language || 'Urdu'),
              categoryId: String(data.categoryId || 'cat-love'),
              ownerId: String(data.ownerId || uid),
              ownerUsername: String(data.ownerUsername || account.username),
              visibility: data.visibility === 'public_request' ? ('public_request' as const) : ('private' as const),
              status: (data.status || 'draft') as CustomerPoemRecord['status'],
              adminNote: String(data.adminNote || ''),
              publicPoetryId: String(data.publicPoetryId || ''),
              imageUrl: data.imageUrl ? String(data.imageUrl) : undefined,
              createdAtIso: timestampToIso(data.createdAt),
              updatedAtIso: timestampToIso(data.updatedAt),
            };
          })
          .sort((a, b) => b.updatedAtIso.localeCompare(a.updatedAtIso)),
      );

      setLikedIds(new Set(likesSnap.docs.map((d) => String(d.data().poetryId || ''))));

      setFavourites(
        favSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: String(data.poetryId || d.id),
            title: String(data.title || ''),
            poetName: String(data.poetName || ''),
            text: String(data.text || ''),
            language: String(data.language || 'Urdu'),
            categoryId: String(data.categoryId || 'cat-love'),
            authorId: 'saved',
            authorUsername: 'favourite',
            status: 'approved',
            likesCount: 0,
            commentsCount: 0,
            createdAtIso: timestampToIso(data.createdAt),
            source: 'anthology',
          };
        }),
      );

      setCollections(
        colSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: uid,
            name: String(data.name || ''),
            description: String(data.description || ''),
            createdAtIso: timestampToIso(data.createdAt),
            updatedAtIso: timestampToIso(data.updatedAt),
          };
        }),
      );

      setCollectionItems(
        colItemsSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: uid,
            collectionId: String(data.collectionId || ''),
            poetryId: String(data.poetryId || ''),
            title: String(data.title || ''),
            poetName: String(data.poetName || ''),
            text: String(data.text || ''),
            categoryId: String(data.categoryId || 'cat-love'),
            language: String(data.language || 'Urdu'),
            createdAtIso: timestampToIso(data.createdAt),
          };
        }),
      );

      setNotifications(
        notifSnap.docs
          .filter((d) => d.data().audience === 'user')
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              userId: uid,
              audience: 'user' as const,
              type: String(data.type || ''),
              title: String(data.title || ''),
              message: String(data.message || ''),
              isRead: Boolean(data.isRead),
              createdAtIso: timestampToIso(data.createdAt),
            };
          })
          .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso)),
      );
    } catch (err) {
      console.error('Failed loading user data:', err);
    }
  }, [authReady, account]);

  useEffect(() => {
    void loadMyPrivateData();
  }, [loadMyPrivateData]);

  // Auto-sync pending offline queue when online returns
  const syncPendingQueue = useCallback(async () => {
    if (!isOnline || !account) return;
    const queue = await getPendingSyncItems();
    if (queue.length === 0) return;

    let synced = 0;
    for (const item of queue) {
      try {
        if (item.type === 'favourite_add') {
          const p = item.payload as unknown as PoemRecord;
          await setDoc(doc(db, 'favourites', `${p.id}_${account.uid}`), {
            poetryId: p.id,
            userId: account.uid,
            title: p.title.slice(0, 200),
            poetName: p.poetName.slice(0, 120),
            text: p.text.slice(0, 10000),
            categoryId: p.categoryId,
            language: String(p.language),
            createdAt: serverTimestamp(),
          });
        } else if (item.type === 'favourite_remove') {
          const id = String(item.payload.poetryId || '');
          await deleteDoc(doc(db, 'favourites', `${id}_${account.uid}`));
        }
        await removePendingSyncItem(item.id);
        synced += 1;
      } catch {
        // leave in queue for retry
      }
    }
    if (synced > 0) {
      await Promise.all([loadMyPrivateData(), loadOfflineState()]);
      showToast(`${synced} آف لائن تبدیلیاں کامیابی سے ہم آہنگ ہو گئیں۔`);
    }
  }, [isOnline, account, loadMyPrivateData, loadOfflineState, showToast]);

  useEffect(() => {
    if (isOnline && account) {
      void syncPendingQueue();
    }
  }, [isOnline, account, syncPendingQueue]);

  // Actions
  const handleToggleLike = async (poem: PoemRecord) => {
    if (!account) {
      showToast('لائک کرنے کے لیے براہِ کرم لاگ اِن کریں۔');
      navigate('login');
      return;
    }
    const likeId = `${poem.id}_${account.uid}`;
    const already = likedIds.has(poem.id);
    try {
      if (already) {
        await deleteDoc(doc(db, 'likes', likeId));
        setLikedIds((prev) => {
          const next = new Set(prev);
          next.delete(poem.id);
          return next;
        });
        if (poem.source === 'community') {
          await updateDoc(doc(db, 'poetry', poem.id), {
            likesCount: increment(-1),
            updatedAt: serverTimestamp(),
          }).catch(() => undefined);
          setCommunityPoems((prev) =>
            prev.map((x) => (x.id === poem.id ? { ...x, likesCount: Math.max(0, x.likesCount - 1) } : x)),
          );
        }
      } else {
        await setDoc(doc(db, 'likes', likeId), {
          poetryId: poem.id,
          userId: account.uid,
          createdAt: serverTimestamp(),
        });
        setLikedIds((prev) => new Set(prev).add(poem.id));
        if (poem.source === 'community') {
          await updateDoc(doc(db, 'poetry', poem.id), {
            likesCount: increment(1),
            updatedAt: serverTimestamp(),
          }).catch(() => undefined);
          setCommunityPoems((prev) =>
            prev.map((x) => (x.id === poem.id ? { ...x, likesCount: x.likesCount + 1 } : x)),
          );
        }
      }
    } catch (err) {
      showToast(formatUrduError(err));
    }
  };

  const handleToggleFavourite = async (poem: PoemRecord) => {
    if (!account) {
      showToast('پسندیدہ میں محفوظ کرنے کے لیے لاگ اِن کریں۔');
      navigate('login');
      return;
    }
    const favId = `${poem.id}_${account.uid}`;
    const already = favouriteIds.has(poem.id);

    if (!isOnline) {
      await queuePendingSync({
        id: safeId('sync'),
        type: already ? 'favourite_remove' : 'favourite_add',
        payload: already ? { poetryId: poem.id } : (poem as unknown as Record<string, unknown>),
        createdAt: new Date().toISOString(),
      });
      await loadOfflineState();
      showToast('آف لائن تبدیلی محفوظ ہو گئی، انٹرنیٹ آتے ہی سنک ہو جائے گی۔');
      return;
    }

    try {
      if (already) {
        await deleteDoc(doc(db, 'favourites', favId));
        setFavourites((prev) => prev.filter((f) => f.id !== poem.id));
        showToast('پسندیدہ فہرست سے ہٹا دیا گیا۔');
      } else {
        await setDoc(doc(db, 'favourites', favId), {
          poetryId: poem.id,
          userId: account.uid,
          title: poem.title.slice(0, 200),
          poetName: poem.poetName.slice(0, 120),
          text: poem.text.slice(0, 10000),
          categoryId: poem.categoryId,
          language: String(poem.language),
          createdAt: serverTimestamp(),
        });
        setFavourites((prev) => [poem, ...prev]);
        showToast('پسندیدہ شاعری میں محفوظ ہو گیا۔');
      }
    } catch (err) {
      showToast(formatUrduError(err));
    }
  };

  const handleSaveOffline = async (poem: PoemRecord) => {
    await savePoemOffline(poem);
    await loadOfflineState();
    showToast('یہ شعر آف لائن مطالعے کے لیے محفوظ ہو گیا۔');
  };

  const handleRemoveOffline = async (id: string) => {
    await removePoemOffline(id);
    await loadOfflineState();
    showToast('آف لائن ذخیرے سے ہٹا دیا گیا۔');
  };

  const handleSaveCategoryOffline = async (
    categoryId: string,
    nameUr: string,
    catPoems: PoemRecord[],
  ) => {
    await saveCategoryOffline(categoryId, nameUr, catPoems);
    await loadOfflineState();
    showToast(`"${nameUr}" (${catPoems.length} اشعار) آف لائن محفوظ ہو گئی۔`);
  };

  const handleOpenDetail = (poem: PoemRecord) => {
    setSelectedPoem(poem);
    void recordReadingHistory(poem).then(() => loadOfflineState());
  };

  const handleOpenStudio = (poem: PoemRecord) => {
    setStudioText(poem.text);
    setStudioPoet(poem.poetName);
    setSelectedPoem(null);
    navigate('studio');
  };

  const handleAddToCollection = async (collectionId: string, poem: PoemRecord) => {
    if (!account) return;
    try {
      await setDoc(doc(db, 'collectionItems', safeId('ci')), {
        ownerId: account.uid,
        collectionId,
        poetryId: poem.id,
        title: poem.title.slice(0, 200),
        poetName: poem.poetName.slice(0, 120),
        text: poem.text.slice(0, 10000),
        categoryId: poem.categoryId,
        language: String(poem.language),
        createdAt: serverTimestamp(),
      });
      await loadMyPrivateData();
      showToast('شعر کلیکشن میں شامل کر دیا گیا۔');
    } catch (err) {
      showToast(formatUrduError(err));
    }
  };

  const handleSaveCustomerPoem = async (payload: {
    id?: string;
    title: string;
    poetName: string;
    text: string;
    language: string;
    categoryId: string;
    imageUrl?: string;
    visibility: 'private' | 'public_request';
    status: 'draft' | 'private' | 'pending';
  }) => {
    if (!account) {
      navigate('login');
      return;
    }
    const id = payload.id || safeId('cp');
    try {
      if (payload.id) {
        await updateDoc(doc(db, 'customerPoetry', id), {
          title: payload.title.slice(0, 200),
          poetName: payload.poetName.slice(0, 120),
          text: payload.text.slice(0, 10000),
          language: payload.language,
          categoryId: payload.categoryId,
          visibility: payload.visibility,
          status: payload.status,
          ...(payload.imageUrl ? { imageUrl: payload.imageUrl.slice(0, 1000) } : {}),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'customerPoetry', id), {
          title: payload.title.slice(0, 200),
          poetName: payload.poetName.slice(0, 120),
          text: payload.text.slice(0, 10000),
          language: payload.language,
          categoryId: payload.categoryId,
          ownerId: account.uid,
          ownerUsername: account.username.slice(0, 60),
          visibility: payload.visibility,
          status: payload.status,
          adminNote: '',
          ...(payload.imageUrl ? { imageUrl: payload.imageUrl.slice(0, 1000) } : {}),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      if (payload.status === 'pending') {
        await setDoc(doc(db, 'notifications', safeId('notif_sub')), {
          userId: account.uid,
          audience: 'admin',
          type: 'new_submission',
          title: 'نئی شاعری منظوری کے لیے آئی ہے',
          message: `"${payload.title}" از @${account.username} جائزے کی منتظر ہے۔`,
          isRead: false,
          createdAt: serverTimestamp(),
        }).catch(() => undefined);
      }

      await loadMyPrivateData();
      showToast(
        payload.status === 'pending'
          ? 'آپ کی شاعری ایڈمن کی منظوری کے لیے ارسال کر دی گئی۔'
          : 'آپ کی شاعری کامیابی سے محفوظ ہو گئی۔',
      );
    } catch (err) {
      showToast(formatUrduError(err));
    }
  };

  const handleDeleteCustomerPoem = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'customerPoetry', id));
      setMyPoems((prev) => prev.filter((p) => p.id !== id));
      showToast('شاعری حذف کر دی گئی۔');
    } catch (err) {
      showToast(formatUrduError(err));
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4] text-[#161410] dark:bg-[#0A0A0B] dark:text-[#F5F2EB] transition-colors">
      <Header
        currentPage={page}
        onNavigate={(p) => navigate(p)}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
      />

      {!isOnline && (
        <div className="bg-[#B45309] text-white text-xs py-2 px-4 text-center flex items-center justify-center gap-2">
          <WifiOff className="w-4 h-4" />
          آف لائن موڈ — آپ کی محفوظ شدہ اور بنڈلڈ شاعری انٹرنیٹ کے بغیر دستیاب ہے۔
        </div>
      )}

      <main className="flex-1">
        {page === 'home' && (
          <HomePage
            poems={allPoems}
            likedIds={likedIds}
            favouriteIds={favouriteIds}
            offlineIds={offlineIds}
            announcement={announcement}
            onNavigate={navigate}
            onToggleLike={(p) => void handleToggleLike(p)}
            onToggleFavourite={(p) => void handleToggleFavourite(p)}
            onSaveOffline={(p) => void handleSaveOffline(p)}
            onOpenDetail={handleOpenDetail}
            onOpenStudio={handleOpenStudio}
          />
        )}

        {page === 'library' && (
          <LibraryPage
            poems={allPoems}
            initialCategory={libraryCategory}
            likedIds={likedIds}
            favouriteIds={favouriteIds}
            offlineIds={offlineIds}
            onToggleLike={(p) => void handleToggleLike(p)}
            onToggleFavourite={(p) => void handleToggleFavourite(p)}
            onSaveOffline={(p) => void handleSaveOffline(p)}
            onSaveCategoryOffline={(id, name, list) => void handleSaveCategoryOffline(id, name, list)}
            onOpenDetail={handleOpenDetail}
            onOpenStudio={handleOpenStudio}
          />
        )}

        {page === 'categories' && (
          <CategoriesPage
            poems={allPoems}
            onSelectCategory={(catId) => navigate('library', catId)}
            onSaveCategoryOffline={(id, name, list) => void handleSaveCategoryOffline(id, name, list)}
          />
        )}

        {page === 'trending' && (
          <LibraryPage
            poems={allPoems}
            defaultSort="likes"
            title="مقبول اور ٹرینڈنگ شاعری"
            subtitle="سب سے زیادہ پسند کی جانے والی شاعری کی ترتیب"
            likedIds={likedIds}
            favouriteIds={favouriteIds}
            offlineIds={offlineIds}
            onToggleLike={(p) => void handleToggleLike(p)}
            onToggleFavourite={(p) => void handleToggleFavourite(p)}
            onSaveOffline={(p) => void handleSaveOffline(p)}
            onSaveCategoryOffline={(id, name, list) => void handleSaveCategoryOffline(id, name, list)}
            onOpenDetail={handleOpenDetail}
            onOpenStudio={handleOpenStudio}
          />
        )}

        {page === 'daily' && (
          <LibraryPage
            poems={allPoems.filter((p) => p.isDaily || p.isFeatured)}
            title="آج کی منتخب شاعری"
            subtitle="روزانہ کا ادبی و روح پرور انتخاب"
            likedIds={likedIds}
            favouriteIds={favouriteIds}
            offlineIds={offlineIds}
            onToggleLike={(p) => void handleToggleLike(p)}
            onToggleFavourite={(p) => void handleToggleFavourite(p)}
            onSaveOffline={(p) => void handleSaveOffline(p)}
            onSaveCategoryOffline={(id, name, list) => void handleSaveCategoryOffline(id, name, list)}
            onOpenDetail={handleOpenDetail}
            onOpenStudio={handleOpenStudio}
          />
        )}

        {page === 'ai' && (
          <AiPoetryPage
            onToast={showToast}
            onRequireLogin={() => navigate('login')}
            onOpenStudioWithText={(txt) => {
              setStudioText(txt);
              setStudioPoet(account?.fullName || 'حسن پوئٹری ہب');
              navigate('studio');
            }}
            onSaveToMyPoetry={async (p) => {
              await handleSaveCustomerPoem({
                title: p.title,
                poetName: account?.fullName || 'AI تخلیق',
                text: p.text,
                language: p.language,
                categoryId: p.categoryId,
                visibility: p.submitForApproval ? 'public_request' : 'private',
                status: p.submitForApproval ? 'pending' : 'private',
              });
            }}
          />
        )}

        {page === 'studio' && (
          <ImageStudioPage
            initialText={studioText || undefined}
            initialPoet={studioPoet || undefined}
            onToast={showToast}
          />
        )}

        {(page === 'login' || page === 'register') && (
          <AuthPage
            mode={page}
            onNavigate={(p) => navigate(p)}
            onSuccess={() => {
              showToast('خوش آمدید! آپ کامیابی سے لاگ اِن ہو گئے۔');
              navigate('dashboard');
            }}
          />
        )}

        {page === 'dashboard' &&
          (account ? (
            <CustomerDashboard
              poems={allPoems}
              myPoems={myPoems}
              favourites={favourites}
              likedIds={likedIds}
              favouriteIds={favouriteIds}
              offlinePoems={offlinePoems}
              savedCategoriesOffline={savedCategoriesOffline}
              readingHistory={readingHistory}
              collections={collections}
              collectionItems={collectionItems}
              notifications={notifications}
              isOnline={isOnline}
              pendingSyncCount={pendingSyncCount}
              theme={theme}
              onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              onNavigate={navigate}
              onToggleLike={(p) => void handleToggleLike(p)}
              onToggleFavourite={(p) => void handleToggleFavourite(p)}
              onSaveOffline={(p) => void handleSaveOffline(p)}
              onRemoveOffline={(id) => void handleRemoveOffline(id)}
              onOpenDetail={handleOpenDetail}
              onOpenStudio={handleOpenStudio}
              onSyncNow={syncPendingQueue}
              onRefreshMyData={loadMyPrivateData}
              onSaveCustomerPoem={handleSaveCustomerPoem}
              onDeleteCustomerPoem={handleDeleteCustomerPoem}
              onToast={showToast}
            />
          ) : (
            <AuthPage
              mode="login"
              onNavigate={(p) => navigate(p)}
              onSuccess={() => navigate('dashboard')}
            />
          ))}

        {page === 'admin' && (
          <AdminDashboard
            communityPoems={communityPoems}
            anthologyCount={anthologyPoems.length}
            onNavigate={(p) => navigate(p)}
            onRefreshPublic={loadPublicData}
            onToast={showToast}
          />
        )}

        {page === 'about' && <AboutPage />}
        {page === 'contact' && <ContactPage onToast={showToast} />}
        {page === 'privacy' && <PrivacyPage />}
        {page === 'terms' && <TermsPage />}
      </main>

      <Footer onNavigate={(p) => navigate(p)} />

      <PoemDetailModal
        poem={selectedPoem}
        onClose={() => setSelectedPoem(null)}
        isLiked={selectedPoem ? likedIds.has(selectedPoem.id) : false}
        isFavourite={selectedPoem ? favouriteIds.has(selectedPoem.id) : false}
        collections={collections}
        onToggleLike={(p) => void handleToggleLike(p)}
        onToggleFavourite={(p) => void handleToggleFavourite(p)}
        onOpenStudio={handleOpenStudio}
        onAddToCollection={handleAddToCollection}
        onRequireLogin={() => {
          setSelectedPoem(null);
          navigate('login');
        }}
        onToast={showToast}
      />

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 left-5 sm:left-auto sm:max-w-md z-50 rounded-xl bg-[#161410] text-[#F5F2EB] dark:bg-[#D4AF37] dark:text-[#0A0A0B] px-5 py-3 text-sm font-medium shadow-xl border border-[#D4AF37]/40 animate-settle"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppInner />
      </AuthProvider>
    </ErrorBoundary>
  );
}
