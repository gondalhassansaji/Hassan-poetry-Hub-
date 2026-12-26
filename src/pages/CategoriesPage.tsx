import React from 'react';
import { Download } from 'lucide-react';
import { POETRY_CATEGORIES } from '../data/categoriesAndLanguages';
import type { PoemRecord } from '../types';

interface CategoriesPageProps {
  poems: PoemRecord[];
  onSelectCategory: (categoryId: string) => void;
  onSaveCategoryOffline: (categoryId: string, nameUr: string, catPoems: PoemRecord[]) => void;
}

export const CategoriesPage: React.FC<CategoriesPageProps> = ({
  poems,
  onSelectCategory,
  onSaveCategoryOffline,
}) => {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="border-b border-[#E4DCCB] dark:border-[#29251D] pb-6">
        <h1 className="text-3xl font-bold">شاعری کی 25 کیٹیگریز</h1>
        <p className="text-sm text-[#655E50] dark:text-[#A69F91] mt-2">
          ہر قسم میں 50 اصل اشعار (کل 1,250 ابتدائی اشعار) کے علاوہ کمیونٹی کے منظور شدہ کلام شامل ہیں۔
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {POETRY_CATEGORIES.map((cat) => {
          const catPoems = poems.filter((p) => p.categoryId === cat.id);
          return (
            <div
              key={cat.id}
              className="surface-card rounded-xl p-6 flex flex-col justify-between gap-4 hover:border-[#D4AF37]/60 transition-colors"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-[#655E50] dark:text-[#A69F91] mb-2">
                  <span className="font-num text-[#9A7418] dark:text-[#D4AF37]">
                    {String(cat.sortOrder).padStart(2, '0')}
                  </span>
                  <span className="font-num">{catPoems.length} اشعار</span>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectCategory(cat.id)}
                  className="text-right w-full group"
                >
                  <h2 className="text-xl font-bold text-[#161410] dark:text-[#F5F2EB] group-hover:text-[#9A7418] dark:group-hover:text-[#D4AF37] transition-colors">
                    {cat.nameUr}
                  </h2>
                  <p className="text-xs font-display-en text-[#655E50] dark:text-[#A69F91] mt-0.5">
                    {cat.nameEn}
                  </p>
                  <p className="text-sm text-[#655E50] dark:text-[#A69F91] mt-3 leading-relaxed">
                    {cat.descriptionUr}
                  </p>
                </button>
              </div>

              <div className="pt-4 border-t border-[#E4DCCB] dark:border-[#29251D] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onSelectCategory(cat.id)}
                  className="text-sm font-semibold text-[#9A7418] dark:text-[#D4AF37] hover:underline"
                >
                  شاعری پڑھیں
                </button>
                <button
                  type="button"
                  onClick={() => onSaveCategoryOffline(cat.id, cat.nameUr, catPoems)}
                  className="inline-flex items-center gap-1.5 text-xs text-[#655E50] dark:text-[#A69F91] hover:text-[#D4AF37]"
                >
                  <Download className="w-3.5 h-3.5" />
                  آف لائن محفوظ کریں
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
