import React, { useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  Download,
  Heart,
  Image as ImageIcon,
  MessageSquare,
  Share2,
  Volume2,
} from 'lucide-react';
import { getCategoryNameUr } from '../data/categoriesAndLanguages';
import type { PoemRecord } from '../types';

interface PoemCardProps {
  poem: PoemRecord;
  isLiked: boolean;
  isFavourite: boolean;
  isDownloadedOffline?: boolean;
  onToggleLike: (poem: PoemRecord) => void;
  onToggleFavourite: (poem: PoemRecord) => void;
  onSaveOffline: (poem: PoemRecord) => void;
  onOpenDetail: (poem: PoemRecord) => void;
  onOpenStudio: (poem: PoemRecord) => void;
}

export const PoemCard: React.FC<PoemCardProps> = ({
  poem,
  isLiked,
  isFavourite,
  isDownloadedOffline = false,
  onToggleLike,
  onToggleFavourite,
  onSaveOffline,
  onOpenDetail,
  onOpenStudio,
}) => {
  const [copied, setCopied] = useState(false);
  const isLtr =
    poem.language === 'English' ||
    poem.language === 'Roman Urdu' ||
    poem.language === 'Roman Punjabi' ||
    poem.language === 'Hindi' ||
    poem.language === 'Punjabi Gurmukhi';

  const handleCopy = async () => {
    const payload = `${poem.title}\n\n${poem.text}\n\n— ${poem.poetName} (حسن پوئٹری ہب)`;
    try {
      await navigator.clipboard.writeText(payload);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard fallback
    }
  };

  const handleShare = async () => {
    const text = `${poem.title}\n\n${poem.text}\n— ${poem.poetName}\nHASSAN POETRY HUB`;
    if (navigator.share) {
      try {
        await navigator.share({ title: poem.title, text });
        return;
      } catch {
        // user canceled share
      }
    }
    await handleCopy();
  };

  const handleSpeak = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(poem.text);
    utter.lang =
      poem.language === 'English'
        ? 'en-US'
        : poem.language === 'Hindi'
        ? 'hi-IN'
        : poem.language === 'Arabic'
        ? 'ar-SA'
        : 'ur-PK';
    utter.rate = 0.88;
    window.speechSynthesis.speak(utter);
  };

  return (
    <article className="surface-card rounded-xl p-5 sm:p-6 flex flex-col justify-between transition-colors hover:border-[#D4AF37]/50">
      <div>
        {/* Clean unboxed metadata kicker — no pills */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#655E50] dark:text-[#A69F91] mb-3">
          <span className="text-[#9A7418] dark:text-[#D4AF37] font-medium">
            {getCategoryNameUr(poem.categoryId)}
          </span>
          <span aria-hidden="true">·</span>
          <span>{poem.language}</span>
          <span aria-hidden="true">·</span>
          <span className="truncate max-w-[140px]">@{poem.authorUsername}</span>
        </div>

        <button
          type="button"
          onClick={() => onOpenDetail(poem)}
          className="text-right w-full group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] rounded"
        >
          <h3 className="text-lg font-semibold text-[#161410] dark:text-[#F5F2EB] group-hover:text-[#9A7418] dark:group-hover:text-[#D4AF37] transition-colors mb-3">
            {poem.title}
          </h3>
          <div
            dir={isLtr ? 'ltr' : 'rtl'}
            className={`whitespace-pre-line text-base sm:text-lg ${
              isLtr
                ? 'text-left font-serif leading-relaxed text-[#2C271F] dark:text-[#EDE8DC]'
                : 'text-right font-poetry text-[#1F1B14] dark:text-[#F5F2EB]'
            } mb-4`}
          >
            {poem.text}
          </div>
        </button>

        <p className="text-sm font-medium text-[#655E50] dark:text-[#B8B0A0] mb-5">
          — {poem.poetName}
        </p>
      </div>

      <div className="pt-4 border-t border-[#E4DCCB] dark:border-[#29251D] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onToggleLike(poem)}
            aria-label="پسند کریں"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs transition-colors min-h-[36px] whitespace-nowrap ${
              isLiked
                ? 'text-[#B91C1C] dark:text-[#F87171] bg-[#B91C1C]/10'
                : 'text-[#655E50] dark:text-[#A69F91] hover:text-[#161410] dark:hover:text-[#F5F2EB] hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
            <span className="font-num">{poem.likesCount + (isLiked && poem.source === 'anthology' ? 1 : 0)}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenDetail(poem)}
            aria-label="تبصرے دیکھیں"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-[#655E50] dark:text-[#A69F91] hover:text-[#161410] dark:hover:text-[#F5F2EB] hover:bg-black/5 dark:hover:bg-white/5 transition-colors min-h-[36px] whitespace-nowrap"
          >
            <MessageSquare className="w-4 h-4" />
            <span className="font-num">{poem.commentsCount}</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleFavourite(poem)}
            aria-label="پسندیدہ میں محفوظ کریں"
            className={`p-2 rounded-lg transition-colors min-h-[36px] min-w-[36px] flex items-center justify-center ${
              isFavourite
                ? 'text-[#9A7418] dark:text-[#D4AF37] bg-[#D4AF37]/15'
                : 'text-[#655E50] dark:text-[#A69F91] hover:text-[#D4AF37] hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${isFavourite ? 'fill-current' : ''}`} />
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleSpeak}
            aria-label="آواز میں سنیں"
            title="آواز میں سنیں"
            className="p-2 rounded-lg text-[#655E50] dark:text-[#A69F91] hover:text-[#D4AF37] hover:bg-black/5 dark:hover:bg-white/5 transition-colors min-h-[36px] min-w-[36px] flex items-center justify-center"
          >
            <Volume2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onSaveOffline(poem)}
            aria-label={isDownloadedOffline ? 'آف لائن محفوظ ہے' : 'آف لائن محفوظ کریں'}
            title={isDownloadedOffline ? 'آف لائن محفوظ ہے' : 'آف لائن محفوظ کریں'}
            className={`p-2 rounded-lg transition-colors min-h-[36px] min-w-[36px] flex items-center justify-center ${
              isDownloadedOffline
                ? 'text-[#15803D] dark:text-[#4ADE80] bg-[#15803D]/10'
                : 'text-[#655E50] dark:text-[#A69F91] hover:text-[#D4AF37] hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            {isDownloadedOffline ? <Check className="w-4 h-4" /> : <Download className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => onOpenStudio(poem)}
            aria-label="امیج اسٹوڈیو میں کھولیں"
            title="تصویر بنائیں"
            className="p-2 rounded-lg text-[#655E50] dark:text-[#A69F91] hover:text-[#D4AF37] hover:bg-black/5 dark:hover:bg-white/5 transition-colors min-h-[36px] min-w-[36px] flex items-center justify-center"
          >
            <ImageIcon className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleCopy}
            aria-label="کاپی کریں"
            title="کاپی کریں"
            className="p-2 rounded-lg text-[#655E50] dark:text-[#A69F91] hover:text-[#D4AF37] hover:bg-black/5 dark:hover:bg-white/5 transition-colors min-h-[36px] min-w-[36px] flex items-center justify-center"
          >
            {copied ? <Check className="w-4 h-4 text-[#15803D] dark:text-[#4ADE80]" /> : <Copy className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={handleShare}
            aria-label="شیئر کریں"
            title="شیئر کریں"
            className="p-2 rounded-lg text-[#655E50] dark:text-[#A69F91] hover:text-[#D4AF37] hover:bg-black/5 dark:hover:bg-white/5 transition-colors min-h-[36px] min-w-[36px] flex items-center justify-center"
          >
            <Share2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </article>
  );
};
