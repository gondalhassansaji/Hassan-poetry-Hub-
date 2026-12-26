import React, { useState } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { AppPage, ThemeMode } from '../types';
import { BrandLogo } from './BrandLogo';

interface HeaderProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

const NAV_LINKS: { page: AppPage; label: string }[] = [
  { page: 'home', label: 'ہوم' },
  { page: 'library', label: 'لائبریری' },
  { page: 'categories', label: 'اقسام' },
  { page: 'ai', label: 'AI شاعر' },
  { page: 'studio', label: 'امیج اسٹوڈیو' },
];

export const Header: React.FC<HeaderProps> = ({
  currentPage,
  onNavigate,
  theme,
  onToggleTheme,
}) => {
  const { account, isAdmin } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const go = (p: AppPage) => {
    onNavigate(p);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E4DCCB] dark:border-[#29251D] bg-[#FAF8F4]/95 dark:bg-[#0A0A0B]/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Brand mark */}
        <button
          type="button"
          onClick={() => go('home')}
          className="focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] rounded-lg"
        >
          <BrandLogo />
        </button>

        {/* Zone 2: 5 clean single-line navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#655E50] dark:text-[#A69F91]">
          {NAV_LINKS.map((link) => (
            <button
              key={link.page}
              type="button"
              onClick={() => go(link.page)}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                currentPage === link.page
                  ? 'border-[#9A7418] dark:border-[#D4AF37] text-[#161410] dark:text-[#F5F2EB]'
                  : 'border-transparent hover:text-[#161410] dark:hover:text-[#F5F2EB]'
              }`}
            >
              {link.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Auth buttons (strictly لاگ اِن & رجسٹر when signed out) */}
        <div className="hidden md:flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'لائٹ موڈ' : 'ڈارک موڈ'}
            title={theme === 'dark' ? 'لائٹ موڈ' : 'ڈارک موڈ'}
            className="p-2 rounded-lg text-[#655E50] dark:text-[#A69F91] hover:text-[#9A7418] dark:hover:text-[#D4AF37] transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {account ? (
            <>
              <button
                type="button"
                onClick={() => go('dashboard')}
                className="px-4 py-2 rounded-lg text-sm font-medium border border-[#E4DCCB] dark:border-[#29251D] hover:border-[#D4AF37] whitespace-nowrap shrink-0 transition-colors"
              >
                ڈیش بورڈ
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => go('admin')}
                  className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#D4AF37] text-[#0A0A0B] hover:bg-[#E6C65B] whitespace-nowrap shrink-0 transition-colors"
                >
                  ایڈمن پینل
                </button>
              )}
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => go('login')}
                className="px-4 py-2 rounded-lg text-sm font-medium border border-[#9A7418]/50 dark:border-[#D4AF37]/50 text-[#9A7418] dark:text-[#D4AF37] hover:bg-[#D4AF37]/10 whitespace-nowrap shrink-0 transition-colors"
              >
                لاگ اِن
              </button>
              <button
                type="button"
                onClick={() => go('register')}
                className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#D4AF37] text-[#0A0A0B] hover:bg-[#E6C65B] whitespace-nowrap shrink-0 transition-colors"
              >
                رجسٹر
              </button>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <div className="flex md:hidden items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="تھیم تبدیل کریں"
            className="p-2 rounded-lg text-[#655E50] dark:text-[#A69F91]"
          >
            {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((s) => !s)}
            aria-label="مینو کھولیں"
            className="p-2 rounded-lg text-[#161410] dark:text-[#F5F2EB]"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#E4DCCB] dark:border-[#29251D] bg-[#FAF8F4] dark:bg-[#0A0A0B] px-4 py-4 space-y-2 animate-settle">
          {NAV_LINKS.map((link) => (
            <button
              key={link.page}
              type="button"
              onClick={() => go(link.page)}
              className={`block w-full text-right px-3 py-2.5 rounded-lg text-sm font-medium ${
                currentPage === link.page
                  ? 'bg-[#D4AF37]/15 text-[#9A7418] dark:text-[#D4AF37]'
                  : 'text-[#161410] dark:text-[#F5F2EB]'
              }`}
            >
              {link.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => go('trending')}
            className="block w-full text-right px-3 py-2.5 rounded-lg text-sm font-medium"
          >
            مقبول شاعری
          </button>
          <button
            type="button"
            onClick={() => go('daily')}
            className="block w-full text-right px-3 py-2.5 rounded-lg text-sm font-medium"
          >
            آج کا شعر
          </button>
          <div className="pt-3 border-t border-[#E4DCCB] dark:border-[#29251D] grid grid-cols-2 gap-2">
            {account ? (
              <>
                <button
                  type="button"
                  onClick={() => go('dashboard')}
                  className="px-3 py-2.5 rounded-lg text-sm font-medium border border-[#E4DCCB] dark:border-[#29251D]"
                >
                  ڈیش بورڈ
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => go('admin')}
                    className="px-3 py-2.5 rounded-lg text-sm font-semibold bg-[#D4AF37] text-[#0A0A0B]"
                  >
                    ایڈمن پینل
                  </button>
                )}
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => go('login')}
                  className="px-3 py-2.5 rounded-lg text-sm font-medium border border-[#D4AF37]/60 text-[#9A7418] dark:text-[#D4AF37]"
                >
                  لاگ اِن
                </button>
                <button
                  type="button"
                  onClick={() => go('register')}
                  className="px-3 py-2.5 rounded-lg text-sm font-semibold bg-[#D4AF37] text-[#0A0A0B]"
                >
                  رجسٹر
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
