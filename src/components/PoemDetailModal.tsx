import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  Copy,
  Flag,
  FolderPlus,
  Heart,
  Image as ImageIcon,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { getCategoryNameUr } from '../data/categoriesAndLanguages';
import {
  db,
  formatUrduError,
  handleFirestoreError,
  OperationType,
  safeId,
  timestampToIso,
} from '../lib/firebase';
import type { CollectionRecord, CommentRecord, PoemRecord } from '../types';

interface PoemDetailModalProps {
  poem: PoemRecord | null;
  onClose: () => void;
  isLiked: boolean;
  isFavourite: boolean;
  collections: CollectionRecord[];
  onToggleLike: (poem: PoemRecord) => void;
  onToggleFavourite: (poem: PoemRecord) => void;
  onOpenStudio: (poem: PoemRecord) => void;
  onAddToCollection: (collectionId: string, poem: PoemRecord) => Promise<void>;
  onRequireLogin: () => void;
  onToast: (msg: string) => void;
}

export const PoemDetailModal: React.FC<PoemDetailModalProps> = ({
  poem,
  onClose,
  isLiked,
  isFavourite,
  collections,
  onToggleLike,
  onToggleFavourite,
  onOpenStudio,
  onAddToCollection,
  onRequireLogin,
  onToast,
}) => {
  const { account, isAdmin } = useAuth();
  const [comments, setComments] = useState<CommentRecord[]>([]);
  const [commentText, setCommentText] = useState('');
  const [loadingComments, setLoadingComments] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState('نامناسب مواد');
  const [reportDetails, setReportDetails] = useState('');
  const [selectedCollection, setSelectedCollection] = useState('');

  useEffect(() => {
    if (!poem) return;
    let active = true;
    const loadComments = async () => {
      setLoadingComments(true);
      try {
        const q = query(
          collection(db, 'comments'),
          where('poetryId', '==', poem.id),
          limit(40),
        );
        const snap = await getDocs(q);
        if (!active) return;
        const rows: CommentRecord[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            poetryId: String(data.poetryId || poem.id),
            authorId: String(data.authorId || ''),
            authorUsername: String(data.authorUsername || 'صارف'),
            text: String(data.text || ''),
            createdAtIso: timestampToIso(data.createdAt),
          };
        });
        rows.sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
        setComments(rows);
      } catch {
        // gracefully keep empty if offline
        if (active) setComments([]);
      } finally {
        if (active) setLoadingComments(false);
      }
    };
    void loadComments();
    return () => {
      active = false;
    };
  }, [poem]);

  if (!poem) return null;

  const isLtr =
    poem.language === 'English' ||
    poem.language === 'Roman Urdu' ||
    poem.language === 'Roman Punjabi' ||
    poem.language === 'Hindi' ||
    poem.language === 'Punjabi Gurmukhi';

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!account) {
      onRequireLogin();
      return;
    }
    const clean = commentText.trim();
    if (!clean) return;
    setSubmitting(true);
    const id = safeId('cmt');
    try {
      await setDoc(doc(db, 'comments', id), {
        poetryId: poem.id,
        authorId: account.uid,
        authorUsername: account.username.slice(0, 60),
        text: clean.slice(0, 1000),
        createdAt: serverTimestamp(),
      });
      if (poem.source === 'community') {
        try {
          await updateDoc(doc(db, 'poetry', poem.id), {
            commentsCount: increment(1),
            updatedAt: serverTimestamp(),
          });
        } catch {
          // non-blocking counter update
        }
      }
      setComments((prev) => [
        {
          id,
          poetryId: poem.id,
          authorId: account.uid,
          authorUsername: account.username,
          text: clean,
          createdAtIso: new Date().toISOString(),
        },
        ...prev,
      ]);
      setCommentText('');
      onToast('آپ کا تبصرہ شائع ہو گیا۔');
    } catch (err) {
      onToast(formatUrduError(err));
      handleFirestoreError(err, OperationType.CREATE, `comments/${id}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      await deleteDoc(doc(db, 'comments', commentId));
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      onToast('تبصرہ حذف کر دیا گیا۔');
    } catch (err) {
      onToast(formatUrduError(err));
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!account) {
      onRequireLogin();
      return;
    }
    try {
      const id = safeId('rpt');
      await setDoc(doc(db, 'contentReports', id), {
        reporterId: account.uid,
        poetryId: poem.id,
        reason: reportReason.slice(0, 120),
        details: reportDetails.trim().slice(0, 1000),
        status: 'open',
        createdAt: serverTimestamp(),
      });
      setShowReport(false);
      setReportDetails('');
      onToast('آپ کی رپورٹ ایڈمن کو ارسال کر دی گئی ہے۔');
    } catch (err) {
      onToast(formatUrduError(err));
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="surface-card w-full max-w-2xl rounded-2xl p-6 sm:p-8 max-h-[90vh] overflow-y-auto animate-settle"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="text-xs text-[#655E50] dark:text-[#A69F91] flex flex-wrap items-center gap-2">
            <span className="text-[#9A7418] dark:text-[#D4AF37] font-medium">
              {getCategoryNameUr(poem.categoryId)}
            </span>
            <span aria-hidden="true">·</span>
            <span>{poem.language}</span>
            <span aria-hidden="true">·</span>
            <span>@{poem.authorUsername}</span>
            <span aria-hidden="true">·</span>
            <span className="font-num">{poem.createdAtIso.slice(0, 10)}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بند کریں"
            className="p-2 rounded-lg text-[#655E50] dark:text-[#A69F91] hover:text-[#161410] dark:hover:text-[#F5F2EB] hover:bg-black/5 dark:hover:bg-white/5"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <h2 className="text-2xl font-bold text-[#161410] dark:text-[#F5F2EB] mb-5">
          {poem.title}
        </h2>

        <div
          dir={isLtr ? 'ltr' : 'rtl'}
          className={`whitespace-pre-line py-6 border-y border-[#E4DCCB] dark:border-[#29251D] text-lg sm:text-xl ${
            isLtr ? 'text-left font-serif leading-relaxed' : 'text-right font-poetry'
          } text-[#161410] dark:text-[#F5F2EB]`}
        >
          {poem.text}
        </div>

        <p className="mt-4 text-sm font-semibold text-[#9A7418] dark:text-[#D4AF37]">
          شاعر: {poem.poetName}
        </p>

        {/* Actions */}
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleLike(poem)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm border transition-colors ${
              isLiked
                ? 'border-[#B91C1C]/40 bg-[#B91C1C]/10 text-[#B91C1C] dark:text-[#F87171]'
                : 'border-[#E4DCCB] dark:border-[#29251D] hover:border-[#D4AF37]'
            }`}
          >
            <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
            پسند کریں
          </button>
          <button
            type="button"
            onClick={() => onToggleFavourite(poem)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm border transition-colors ${
              isFavourite
                ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#9A7418] dark:text-[#D4AF37]'
                : 'border-[#E4DCCB] dark:border-[#29251D] hover:border-[#D4AF37]'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${isFavourite ? 'fill-current' : ''}`} />
            پسندیدہ
          </button>
          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(`${poem.title}\n\n${poem.text}\n— ${poem.poetName}`);
              onToast('شاعری کاپی کر لی گئی۔');
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm border border-[#E4DCCB] dark:border-[#29251D] hover:border-[#D4AF37]"
          >
            <Copy className="w-4 h-4" />
            کاپی
          </button>
          <button
            type="button"
            onClick={() => onOpenStudio(poem)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm border border-[#D4AF37]/50 text-[#9A7418] dark:text-[#D4AF37] hover:bg-[#D4AF37]/10"
          >
            <ImageIcon className="w-4 h-4" />
            تصویر بنائیں
          </button>
          <button
            type="button"
            onClick={() => setShowReport((s) => !s)}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-[#655E50] dark:text-[#A69F91] hover:text-[#B91C1C]"
          >
            <Flag className="w-4 h-4" />
            رپورٹ
          </button>
        </div>

        {/* Add to personal collection */}
        {account && collections.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <select
              value={selectedCollection}
              onChange={(e) => setSelectedCollection(e.target.value)}
              className="surface-subtle rounded-lg px-3 py-2 text-sm border border-[#E4DCCB] dark:border-[#29251D] focus:outline-none focus:border-[#D4AF37]"
            >
              <option value="">کلیکشن منتخب کریں</option>
              {collections.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={!selectedCollection}
              onClick={async () => {
                if (!selectedCollection) return;
                await onAddToCollection(selectedCollection, poem);
                setSelectedCollection('');
              }}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm bg-[#D4AF37] text-[#0A0A0B] font-medium disabled:opacity-40"
            >
              <FolderPlus className="w-4 h-4" />
              کلیکشن میں محفوظ کریں
            </button>
          </div>
        )}

        {/* Report form */}
        {showReport && (
          <form
            onSubmit={handleReportSubmit}
            className="mt-5 p-4 rounded-xl surface-subtle border border-[#E4DCCB] dark:border-[#29251D] space-y-3"
          >
            <h4 className="text-sm font-semibold">اس شاعری کی رپورٹ درج کریں</h4>
            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="w-full surface-card rounded-lg px-3 py-2 text-sm"
            >
              <option value="نامناسب مواد">نامناسب مواد</option>
              <option value="کاپی رائٹ کا مسئلہ">کاپی رائٹ کا مسئلہ</option>
              <option value="غلط کیٹیگری">غلط کیٹیگری</option>
              <option value="دیگر">دیگر</option>
            </select>
            <textarea
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              placeholder="مزید تفصیل (اختیاری)..."
              rows={2}
              className="w-full surface-card rounded-lg px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-sm bg-[#B91C1C] text-white font-medium"
            >
              رپورٹ ارسال کریں
            </button>
          </form>
        )}

        {/* Comments section */}
        <div className="mt-8 pt-6 border-t border-[#E4DCCB] dark:border-[#29251D]">
          <h3 className="text-base font-semibold mb-4">تبصرے ({comments.length})</h3>
          <form onSubmit={handleSubmitComment} className="flex gap-2 mb-5">
            <input
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder={account ? 'اپنا تبصرہ یہاں لکھیں...' : 'تبصرہ لکھنے کے لیے لاگ اِن کریں'}
              className="flex-1 surface-subtle rounded-lg px-4 py-2.5 text-sm border border-[#E4DCCB] dark:border-[#29251D] focus:outline-none focus:border-[#D4AF37]"
            />
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#D4AF37] text-[#0A0A0B] text-sm font-semibold hover:bg-[#E6C65B] disabled:opacity-50 whitespace-nowrap"
            >
              <Send className="w-4 h-4" />
              بھیجیں
            </button>
          </form>

          {loadingComments ? (
            <p className="text-sm text-[#655E50] dark:text-[#A69F91]">تبصرے لوڈ ہو رہے ہیں...</p>
          ) : comments.length === 0 ? (
            <p className="text-sm text-[#655E50] dark:text-[#A69F91]">
              ابھی تک کوئی تبصرہ نہیں۔ پہلی رائے آپ دیں!
            </p>
          ) : (
            <ul className="space-y-3">
              {comments.map((c) => (
                <li
                  key={c.id}
                  className="surface-subtle rounded-lg px-4 py-3 flex items-start justify-between gap-3"
                >
                  <div>
                    <div className="text-xs text-[#655E50] dark:text-[#A69F91] flex items-center gap-2 mb-1">
                      <span className="font-semibold text-[#9A7418] dark:text-[#D4AF37]">
                        @{c.authorUsername}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-num">{c.createdAtIso.slice(0, 10)}</span>
                    </div>
                    <p className="text-sm leading-relaxed">{c.text}</p>
                  </div>
                  {(account?.uid === c.authorId || isAdmin) && (
                    <button
                      type="button"
                      onClick={() => handleDeleteComment(c.id)}
                      aria-label="تبصرہ حذف کریں"
                      className="p-1.5 text-[#655E50] hover:text-[#B91C1C]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
