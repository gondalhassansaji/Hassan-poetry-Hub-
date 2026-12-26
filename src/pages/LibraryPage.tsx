import React, { useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { POETRY_CATEGORIES, POETRY_LANGUAGES, getCategoryNameUr } from '../data/categoriesAndLanguages';
import type { PoemRecord } from '../types';
import { PoemCard } from '../components/PoemCard';

interface LibraryPageProps {
  poems: PoemRecord[];
  initialCategory?: string;
  title?: string;
  subtitle?: string;
  defaultSort?: 'latest' | 'likes';
  likedIds: Set<string>;
  favouriteIds: Set<string>;
  offlineIds: Set<string>;
  onToggleLike: (poem: PoemRecord) => void;
  onToggleFavourite: (poem: PoemRecord) => void;
  onSaveOffline: (poem: PoemRecord) => void;
  onSaveCategoryOffline: (categoryId: string, nameUr: string, catPoems: PoemRecord[]) => void;
  onOpenDetail: (poem: PoemRecord) => void;
  onOpenStudio: (poem: PoemRecord) => void;
}

export const LibraryPage: React.FC<LibraryPageProps> = ({
  poems,
  initialCategory = '',
  title = 'مشترکہ پبلک پوئٹری لائبریری',
  subtitle = 'تمام منظور شدہ عوامی کلام اور 25 کیٹیگریز کی 1,250 اصل شاعری یہاں بلا امتیاز دستیاب ہے۔',
  defaultSort = 'latest',
  likedIds,
  favouriteIds,
  offlineIds,
  onToggleLike,
  onToggleFavourite,
  onSaveOffline,
  onSaveCategoryOffline,
  onOpenDetail,
  onOpenStudio,
}) => {
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState(initialCategory);
  const [language, setLanguage] = useState('');
  const [sortBy, setSortBy] = useState<'latest' | 'likes'>(defaultSort);
  const [visibleCount, setVisibleCount] = useState(18);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const out = poems.filter((p) => {
      if (categoryId && p.categoryId !== categoryId) return false;
      if (language && p.language !== language) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.text.toLowerCase().includes(q) ||
        p.poetName.toLowerCase().includes(q) ||
        p.authorUsername.toLowerCase().includes(q) ||
        String(p.language).toLowerCase().includes(q)
      );
    });
    if (sortBy === 'likes') {
      return [...out].sort((a, b) => b.likesCount - a.likesCount);
    }
    return [...out].sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
  }, [poems, search, categoryId, language, sortBy]);

  const shown = filtered.slice(0, visibleCount);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E4DCCB] dark:border-[#29251D] pb-6">
        <div>
          <h1 className="text-3xl font-bold">{title}</h1>
          <p className="text-sm text-[#655E50] dark:text-[#A69F91] mt-2">{subtitle}</p>
        </div>
        <div className="text-xs text-[#655E50] dark:text-[#A69F91] font-num">
          کل نتائج: <span className="text-[#9A7418] dark:text-[#D4AF37] font-semibold">{filtered.length}</span>
        </div>
      </div>

      {/* Filters toolbar */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-[#655E50] dark:text-[#A69F91] absolute right-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setVisibleCount(18);
            }}
            placeholder="عنوان، شاعر، شعر یا زبان تلاش کریں..."
            className="w-full surface-card rounded-xl pr-10 pl-4 py-2.5 text-sm focus:outline-none focus:border-[#D4AF37]"
          />
        </div>

        <select
          value={categoryId}
          onChange={(e) => {
            setCategoryId(e.target.value);
            setVisibleCount(18);
          }}
          className="md:col-span-3 surface-card rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#D4AF37]"
        >
          <option value="">تمام کیٹیگریز (25)</option>
          {POETRY_CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nameUr}
            </option>
          ))}
        </select>

        <select
          value={language}
          onChange={(e) => {
            setLanguage(e.target.value);
            setVisibleCount(18);
          }}
          className="md:col-span-2 surface-card rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#D4AF37]"
        >
          <option value="">تمام زبانیں (8)</option>
          {POETRY_LANGUAGES.map((l) => (
            <option key={l.code} value={l.code}>
              {l.nameUr}
            </option>
          ))}
        </select>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'latest' | 'likes')}
          className="md:col-span-2 surface-card rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#D4AF37]"
        >
          <option value="latest">تازہ ترین</option>
          <option value="likes">سب سے مقبول</option>
        </select>
      </div>

      {categoryId && (
        <div className="flex flex-wrap items-center justify-between gap-3 surface-subtle rounded-xl px-4 py-3 border border-[#E4DCCB] dark:border-[#29251D]">
          <div className="text-sm">
            منتخب قسم: <strong className="text-[#9A7418] dark:text-[#D4AF37]">{getCategoryNameUr(categoryId)}</strong>
            <span className="text-xs text-[#655E50] dark:text-[#A69F91] mr-2 font-num">({filtered.length} اشعار)</span>
          </div>
          <button
            type="button"
            onClick={() => onSaveCategoryOffline(categoryId, getCategoryNameUr(categoryId), filtered)}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-lg bg-[#D4AF37] text-[#0A0A0B] text-xs font-semibold hover:bg-[#E6C65B]"
          >
            <Download className="w-3.5 h-3.5" />
            پوری کیٹیگری آف لائن محفوظ کریں
          </button>
        </div>
      )}

      {shown.length === 0 ? (
        <div className="surface-card rounded-2xl p-12 text-center space-y-3">
          <p className="text-lg font-semibold">کوئی شاعری نہیں ملی</p>
          <p className="text-sm text-[#655E50] dark:text-[#A69F91]">
            تلاش کے الفاظ تبدیل کر کے دوبارہ کوشش کریں یا تمام فلٹرز صاف کریں۔
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCategoryId('');
              setLanguage('');
            }}
            className="px-5 py-2 rounded-lg bg-[#D4AF37] text-[#0A0A0B] text-sm font-semibold"
          >
            فلٹرز صاف کریں
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {shown.map((p) => (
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

          {filtered.length > shown.length && (
            <div className="text-center pt-4">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + 18)}
                className="px-8 py-3 rounded-xl border border-[#D4AF37] text-[#9A7418] dark:text-[#D4AF37] text-sm font-semibold hover:bg-[#D4AF37]/10 transition-colors"
              >
                مزید اشعار دیکھیں ({filtered.length - shown.length} باقی)
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};
