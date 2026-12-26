import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { usePWAInstall } from '../lib/usePWA';
import type { AppPage } from '../types';
import { BrandLogo } from './BrandLogo';

interface FooterProps {
  onNavigate: (page: AppPage) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  return (
    <footer className="border-t border-[#E4DCCB] dark:border-[#29251D] bg-[#F3EEE4]/60 dark:bg-[#0E0E10] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-10 border-b border-[#E4DCCB] dark:border-[#29251D]">
          <div className="md:col-span-2 space-y-3">
            <BrandLogo />
            <p className="text-sm text-[#655E50] dark:text-[#A69F91] max-w-md leading-relaxed">
              شاعری کی دنیا، آپ کے اپنے انداز میں۔ اردو، پنجابی، انگریزی، ہندی اور عربی شاعری کا ایک خوبصورت، محفوظ اور جدید آن لائن و آف لائن پلیٹ فارم۔
            </p>

            {!isInstalled && (isInstallable || isIOS) && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => (isInstallable ? void install() : setShowIOSGuide(true))}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border border-[#D4AF37]/60 text-[#9A7418] dark:text-[#D4AF37] hover:bg-[#D4AF37]/10 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  ویب ایپ انسٹال کریں
                </button>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-[#161410] dark:text-[#F5F2EB]">اہم صفحات</h4>
            <ul className="space-y-2 text-sm text-[#655E50] dark:text-[#A69F91]">
              <li><button type="button" onClick={() => onNavigate('library')} className="hover:text-[#D4AF37]">تمام شاعری</button></li>
              <li><button type="button" onClick={() => onNavigate('categories')} className="hover:text-[#D4AF37]">25 کیٹیگریز</button></li>
              <li><button type="button" onClick={() => onNavigate('trending')} className="hover:text-[#D4AF37]">مقبول شاعری</button></li>
              <li><button type="button" onClick={() => onNavigate('daily')} className="hover:text-[#D4AF37]">آج کی شاعری</button></li>
              <li><button type="button" onClick={() => onNavigate('ai')} className="hover:text-[#D4AF37]">AI شاعری اسسٹنٹ</button></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-[#161410] dark:text-[#F5F2EB]">معلومات</h4>
            <ul className="space-y-2 text-sm text-[#655E50] dark:text-[#A69F91]">
              <li><button type="button" onClick={() => onNavigate('about')} className="hover:text-[#D4AF37]">ہمارے بارے میں</button></li>
              <li><button type="button" onClick={() => onNavigate('contact')} className="hover:text-[#D4AF37]">رابطہ کریں</button></li>
              <li><button type="button" onClick={() => onNavigate('privacy')} className="hover:text-[#D4AF37]">رازداری کی پالیسی</button></li>
              <li><button type="button" onClick={() => onNavigate('terms')} className="hover:text-[#D4AF37]">شرائط و ضوابط</button></li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#655E50] dark:text-[#A69F91]">
          <p>© 2026 حسن پوئٹری ہب (HASSAN POETRY HUB) — جملہ حقوق محفوظ ہیں۔</p>
          <p className="font-display-en tracking-wide text-[#9A7418] dark:text-[#D4AF37]">
            HASSAN POETRY HUB
          </p>
        </div>
      </div>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="surface-card rounded-2xl max-w-sm w-full p-6 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold">آئی فون یا آئی پیڈ پر انسٹال کریں</h3>
            <p className="text-sm text-[#655E50] dark:text-[#A69F91] leading-relaxed">
              1. سفاری براؤزر میں <strong>Share</strong> بٹن دبائیں۔
              <br />
              2. نیچے اسکرول کر کے <strong>Add to Home Screen</strong> منتخب کریں۔
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full py-2 rounded-lg bg-[#D4AF37] text-[#0A0A0B] text-sm font-semibold"
            >
              بند کریں
            </button>
          </div>
        </div>
      )}
    </footer>
  );
};
