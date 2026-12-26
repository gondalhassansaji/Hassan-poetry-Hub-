import React from 'react';
import { ArrowLeft, BookOpen, Download, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { POETRY_CATEGORIES } from '../data/categoriesAndLanguages';
import type { AppPage, PoemRecord } from '../types';
import { BrandLogo } from '../components/BrandLogo';
import { PoemCard } from '../components/PoemCard';

const HERO_IMG = '/src/assets/images/hero_poetry_book_1798294501512.jpg';
const DAILY_IMG = '/src/assets/images/daily_poetry_bg_1798294504290.jpg';
const EMBLEM_IMG = '/src/assets/images/quill_star_emblem_1798294504452.jpg';

interface HomePageProps {
  poems: PoemRecord[];
  likedIds: Set<string>;
  favouriteIds: Set<string>;
  offlineIds: Set<string>;
  announcement?: string;
  onNavigate: (page: AppPage, categoryId?: string) => void;
  onToggleLike: (poem: PoemRecord) => void;
  onToggleFavourite: (poem: PoemRecord) => void;
  onSaveOffline: (poem: PoemRecord) => void;
  onOpenDetail: (poem: PoemRecord) => void;
  onOpenStudio: (poem: PoemRecord) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  poems,
  likedIds,
  favouriteIds,
  offlineIds,
  announcement,
  onNavigate,
  onToggleLike,
  onToggleFavourite,
  onSaveOffline,
  onOpenDetail,
  onOpenStudio,
}) => {
  const { account } = useAuth();
  const dailyPoem = poems.find((p) => p.isDaily) || poems[0];
  const featured = poems.filter((p) => p.isFeatured).slice(0, 3);
  const trending = [...poems].sort((a, b) => b.likesCount - a.likesCount).slice(0, 3);
  const latest = [...poems].sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso)).slice(0, 6);

  return (
    <div className="space-y-20">
      {announcement && (
        <div className="border-b border-[#D4AF37]/30 bg-[#D4AF37]/10 px-4 py-2.5 text-center text-sm text-[#7A5B0E] dark:text-[#E6C65B]">
          {announcement}
        </div>
      )}

      {/* Hero Split */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <div className="space-y-3">
              <p className="text-xs sm:text-sm font-display-en tracking-[0.22em] text-[#9A7418] dark:text-[#D4AF37]">
                HASSAN POETRY HUB
              </p>
              <h1 className="text-4xl sm:text-5xl font-bold leading-[1.35] text-[#161410] dark:text-[#F5F2EB] text-balance">
                شاعری کی دنیا، آپ کے اپنے انداز میں
              </h1>
              <p className="text-base text-[#655E50] dark:text-[#A69F91] leading-relaxed max-w-xl">
                حسن پوئٹری ہب میں خوش آمدید — جہاں کلاسیکی اردو غزلیں، پنجابی، انگریزی، ہندی اور عربی کلام، آپ کی ذاتی شاعری اور جدید AI شاعری اسسٹنٹ ایک ہی باوقار پلیٹ فارم پر یکجا ہیں۔
              </p>
            </div>

            {/* Strictly two main auth buttons when signed out */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {account ? (
                <>
                  <button
                    type="button"
                    onClick={() => onNavigate('dashboard')}
                    className="px-7 py-3 rounded-xl bg-[#D4AF37] text-[#0A0A0B] font-semibold text-sm hover:bg-[#E6C65B] transition-colors whitespace-nowrap"
                  >
                    میرا ڈیش بورڈ
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('library')}
                    className="px-7 py-3 rounded-xl border border-[#D4AF37]/60 text-[#9A7418] dark:text-[#D4AF37] font-semibold text-sm hover:bg-[#D4AF37]/10 transition-colors whitespace-nowrap"
                  >
                    لائبریری دیکھیں
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onNavigate('login')}
                    className="px-8 py-3 rounded-xl border border-[#9A7418]/60 dark:border-[#D4AF37]/70 text-[#9A7418] dark:text-[#D4AF37] font-semibold text-sm hover:bg-[#D4AF37]/10 transition-colors whitespace-nowrap"
                  >
                    لاگ اِن
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('register')}
                    className="px-8 py-3 rounded-xl bg-[#D4AF37] text-[#0A0A0B] font-semibold text-sm hover:bg-[#E6C65B] transition-colors whitespace-nowrap"
                  >
                    رجسٹر
                  </button>
                </>
              )}
            </div>

            <div className="pt-2 text-xs text-[#655E50] dark:text-[#A69F91] flex flex-wrap items-center gap-x-3 gap-y-1">
              <button
                type="button"
                onClick={() => onNavigate('library')}
                className="inline-flex items-center gap-1.5 hover:text-[#D4AF37] underline underline-offset-4"
              >
                <BookOpen className="w-3.5 h-3.5" />
                بغیر رجسٹریشن کے شاعری پڑھیں
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onNavigate('ai')}
                className="inline-flex items-center gap-1.5 hover:text-[#D4AF37]"
              >
                <Sparkles className="w-3.5 h-3.5" />
                AI شاعری اسسٹنٹ آزمائیں
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 relative min-h-[280px] sm:min-h-[380px] rounded-2xl overflow-hidden border border-[#E4DCCB] dark:border-[#29251D] bg-[#121214]">
            <img
              src={HERO_IMG}
              alt="سنہری قلم اور کھلی شاعری کی کتاب"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover lg:h-full"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent flex items-end p-6">
              <div className="text-[#F5F2EB] space-y-1">
                <BrandLogo compact className="[&_span]:text-[#F5F2EB]" />
                <p className="text-xs text-[#D4AF37]">
                  25 کیٹیگریز · 8 زبانیں · آن لائن و آف لائن
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Full-width 4-stat bar below hero split */}
        <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 border-y border-[#E4DCCB] dark:border-[#29251D] divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-[#E4DCCB] dark:divide-[#29251D]">
          {[
            { value: String(poems.length), label: 'منظور شدہ اشعار' },
            { value: '25', label: 'شاعری کی کیٹیگریز' },
            { value: '8', label: 'زبانوں کی سپورٹ' },
            { value: '100%', label: 'آف لائن ریڈنگ سہولت' },
          ].map((stat) => (
            <div key={stat.label} className="py-5 px-4 text-center">
              <div className="text-2xl sm:text-3xl font-bold font-num text-[#9A7418] dark:text-[#D4AF37]">
                {stat.value}
              </div>
              <div className="text-xs sm:text-sm text-[#655E50] dark:text-[#A69F91] mt-1">
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Daily Poetry Spotlight */}
      {dailyPoem && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative rounded-2xl overflow-hidden border border-[#E4DCCB] dark:border-[#29251D] min-h-[300px] flex items-center">
            <img
              src={DAILY_IMG}
              alt="چاندنی رات میں مغل محراب"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-l from-black/90 via-black/75 to-black/45" />
            <div className="relative z-10 max-w-2xl p-8 sm:p-12 space-y-4">
              <p className="text-xs text-[#E6C65B] tracking-wide">آج کی منتخب شاعری · روزانہ تازہ انتخاب</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#F5F2EB]">{dailyPoem.title}</h2>
              <p className="whitespace-pre-line font-poetry text-xl sm:text-2xl text-[#F5F2EB] leading-loose">
                {dailyPoem.text}
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-4">
                <span className="text-sm text-[#D4AF37]">— {dailyPoem.poetName}</span>
                <button
                  type="button"
                  onClick={() => onOpenDetail(dailyPoem)}
                  className="inline-flex items-center gap-1.5 text-sm text-[#F5F2EB] hover:text-[#D4AF37] underline underline-offset-4"
                >
                  مکمل دیکھیں و تبصرہ کریں
                  <ArrowLeft className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Featured Poetry */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex items-end justify-between gap-4 border-b border-[#E4DCCB] dark:border-[#29251D] pb-4">
          <div>
            <h2 className="text-2xl font-bold">منتخب شاعری</h2>
            <p className="text-sm text-[#655E50] dark:text-[#A69F91] mt-1">مدیرِ اعلیٰ کا خصوصی انتخاب</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('library')}
            className="text-sm text-[#9A7418] dark:text-[#D4AF37] hover:underline whitespace-nowrap"
          >
            تمام دیکھیں
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {featured.map((p) => (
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
      </section>

      {/* Popular Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex items-end justify-between gap-4 border-b border-[#E4DCCB] dark:border-[#29251D] pb-4">
          <div>
            <h2 className="text-2xl font-bold">شاعری کی مقبول اقسام</h2>
            <p className="text-sm text-[#655E50] dark:text-[#A69F91] mt-1">ہر کیٹیگری میں 50 اصل اشعار دستیاب ہیں</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('categories')}
            className="text-sm text-[#9A7418] dark:text-[#D4AF37] hover:underline whitespace-nowrap"
          >
            تمام 25 کیٹیگریز
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {POETRY_CATEGORIES.slice(0, 10).map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onNavigate('library', cat.id)}
              className="surface-card rounded-xl p-4 text-right hover:border-[#D4AF37] transition-colors group"
            >
              <div className="text-xs font-num text-[#9A7418] dark:text-[#D4AF37] mb-1">
                {String(cat.sortOrder).padStart(2, '0')} · {cat.initialCount} اشعار
              </div>
              <div className="text-base font-semibold text-[#161410] dark:text-[#F5F2EB] group-hover:text-[#9A7418] dark:group-hover:text-[#D4AF37]">
                {cat.nameUr}
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Trending */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex items-end justify-between gap-4 border-b border-[#E4DCCB] dark:border-[#29251D] pb-4">
          <div>
            <h2 className="text-2xl font-bold">مقبول اور ٹرینڈنگ کلام</h2>
            <p className="text-sm text-[#655E50] dark:text-[#A69F91] mt-1">قارئین کی جانب سے سب سے زیادہ پسند کی جانے والی شاعری</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('trending')}
            className="text-sm text-[#9A7418] dark:text-[#D4AF37] hover:underline whitespace-nowrap"
          >
            مزید دیکھیں
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {trending.map((p) => (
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
      </section>

      {/* AI Poetry Assistant Spotlight */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="surface-card rounded-2xl p-8 sm:p-12 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-3 flex justify-center">
            <img
              src={EMBLEM_IMG}
              alt="میرا AI شاعری اسسٹنٹ نشان"
              referrerPolicy="no-referrer"
              className="w-36 h-36 sm:w-44 sm:h-44 rounded-2xl object-cover border border-[#D4AF37]/40"
            />
          </div>
          <div className="md:col-span-9 space-y-4">
            <p className="text-xs text-[#9A7418] dark:text-[#D4AF37] font-medium">
              Google Gemini API Free Tier · محفوظ سرور کنکشن
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold">میرا AI شاعری اسسٹنٹ</h2>
            <p className="text-sm sm:text-base text-[#655E50] dark:text-[#A69F91] leading-relaxed max-w-2xl">
              محبت، اداسی، دوستی یا پنجابی غزل کے اشعار تخلیق کریں، پرانے کلام کی اصلاح کروائیں، قافیہ تلاش کریں، تراجم حاصل کریں یا آواز کے ذریعے اپنے جذبات لکھوائیں۔ ہر صارف کی چیٹ ہسٹری مکمل طور پر پرائیویٹ رہتی ہے۔
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('ai')}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#D4AF37] text-[#0A0A0B] font-semibold text-sm hover:bg-[#E6C65B]"
              >
                <Sparkles className="w-4 h-4" />
                AI شاعر کھولیں
              </button>
              <button
                type="button"
                onClick={() => onNavigate('studio')}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl border border-[#E4DCCB] dark:border-[#29251D] hover:border-[#D4AF37] text-sm font-medium"
              >
                <Download className="w-4 h-4" />
                پوئٹری امیج اسٹوڈیو
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Latest Public Poetry */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex items-end justify-between gap-4 border-b border-[#E4DCCB] dark:border-[#29251D] pb-4">
          <div>
            <h2 className="text-2xl font-bold">تازہ ترین پبلک شاعری</h2>
            <p className="text-sm text-[#655E50] dark:text-[#A69F91] mt-1">کمیونٹی کے منظور شدہ اور دیوانِ حسن کے جدید اشعار</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('library')}
            className="text-sm text-[#9A7418] dark:text-[#D4AF37] hover:underline whitespace-nowrap"
          >
            مکمل لائبریری
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {latest.map((p) => (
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
      </section>
    </div>
  );
};
