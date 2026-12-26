import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { formatUrduError } from '../lib/firebase';
import type { AppPage } from '../types';
import { BrandLogo } from '../components/BrandLogo';

interface AuthPageProps {
  mode: 'login' | 'register';
  onNavigate: (page: AppPage) => void;
  onSuccess: () => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ mode, onNavigate, onSuccess }) => {
  const { registerWithEmail, loginWithEmailOrUsername, loginWithGoogle, resetPassword } = useAuth();

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');

    if (forgotMode) {
      if (!identifier.trim() || !identifier.includes('@')) {
        setError('پاس ورڈ بحالی کے لیے درست ای میل ایڈریس درج کریں۔');
        return;
      }
      setBusy(true);
      try {
        await resetPassword(identifier);
        setInfo('پاس ورڈ تبدیل کرنے کا لنک آپ کے ای میل پر بھیج دیا گیا ہے۔');
      } catch (err) {
        setError(formatUrduError(err));
      } finally {
        setBusy(false);
      }
      return;
    }

    if (mode === 'register') {
      if (fullName.trim().length < 2) {
        setError('براہِ کرم اپنا پورا نام درج کریں۔');
        return;
      }
      if (!/^[a-zA-Z0-9_]{3,32}$/.test(username.trim())) {
        setError('منفرد یوزر نیم کم از کم 3 انگریزی حروف، نمبرز یا انڈرسکور پر مشتمل ہونا چاہیے۔');
        return;
      }
      if (!identifier.includes('@')) {
        setError('براہِ کرم درست ای میل ایڈریس درج کریں۔');
        return;
      }
      if (password.length < 6) {
        setError('پاس ورڈ کم از کم 6 حروف کا ہونا چاہیے۔');
        return;
      }
      if (password !== confirmPassword) {
        setError('پاس ورڈ اور پاس ورڈ کی تصدیق آپس میں میل نہیں کھاتے۔');
        return;
      }

      setBusy(true);
      try {
        await registerWithEmail({
          fullName: fullName.trim(),
          username: username.trim().toLowerCase(),
          email: identifier.trim(),
          password,
        });
        onSuccess();
      } catch (err) {
        setError(err instanceof Error && err.message.startsWith('یہ') ? err.message : formatUrduError(err));
      } finally {
        setBusy(false);
      }
      return;
    }

    // Login
    if (!identifier.trim() || !password) {
      setError('براہِ کرم ای میل اور پاس ورڈ دونوں درج کریں۔');
      return;
    }
    setBusy(true);
    try {
      await loginWithEmailOrUsername(identifier, password);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error && err.message.includes('لاگ اِن کے لیے') ? err.message : formatUrduError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setBusy(true);
    try {
      await loginWithGoogle();
      onSuccess();
    } catch (err) {
      setError(formatUrduError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-12 sm:py-16">
      <div className="surface-card rounded-2xl p-6 sm:p-10 space-y-6 animate-settle">
        <div className="text-center space-y-2">
          <div className="flex justify-center mb-3">
            <BrandLogo />
          </div>
          <h1 className="text-2xl font-bold">
            {forgotMode
              ? 'پاس ورڈ کی بحالی'
              : mode === 'register'
              ? 'نیا اکاؤنٹ بنائیں'
              : 'اپنے اکاؤنٹ میں لاگ اِن کریں'}
          </h1>
          <p className="text-sm text-[#655E50] dark:text-[#A69F91]">
            {forgotMode
              ? 'اپنا رجسٹرڈ ای میل ایڈریس درج کریں تاکہ بحالی لنک بھیجا جا سکے۔'
              : mode === 'register'
              ? 'اپنی پرائیویٹ شاعری، کلیکشن اور AI چیٹ ہسٹری محفوظ رکھیں۔'
              : 'خوش آمدید! اپنی شاعری اور محفوظ کلیکشن تک رسائی حاصل کریں۔'}
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-[#B91C1C]/40 bg-[#B91C1C]/10 p-3.5 text-sm text-[#991B1B] dark:text-[#FCA5A5] leading-relaxed">
            {error}
          </div>
        )}

        {info && (
          <div className="rounded-xl border border-[#15803D]/40 bg-[#15803D]/10 p-3.5 text-sm text-[#166534] dark:text-[#86EFAC]">
            {info}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {!forgotMode && mode === 'register' && (
            <>
              <div>
                <label className="block text-sm font-medium mb-1.5">پورا نام</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="مثلاً: حسن ساجد"
                  required
                  className="w-full surface-subtle rounded-xl px-4 py-2.5 text-sm border border-[#E4DCCB] dark:border-[#29251D] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5">منفرد یوزر نیم (انگریزی حروف میں)</label>
                <input
                  type="text"
                  dir="ltr"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.replace(/\s/g, ''))}
                  placeholder="hassan_poet"
                  required
                  className="w-full surface-subtle rounded-xl px-4 py-2.5 text-sm text-left border border-[#E4DCCB] dark:border-[#29251D] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-sm font-medium mb-1.5">
              {mode === 'login' && !forgotMode ? 'ای میل یا یوزر نیم' : 'ای میل ایڈریس'}
            </label>
            <input
              type="text"
              dir="ltr"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="name@example.com"
              required
              className="w-full surface-subtle rounded-xl px-4 py-2.5 text-sm text-left border border-[#E4DCCB] dark:border-[#29251D] focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          {!forgotMode && (
            <div>
              <label className="block text-sm font-medium mb-1.5">پاس ورڈ</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  dir="ltr"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full surface-subtle rounded-xl px-4 pl-10 py-2.5 text-sm text-left border border-[#E4DCCB] dark:border-[#29251D] focus:outline-none focus:border-[#D4AF37]"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  aria-label="پاس ورڈ دکھائیں یا چھپائیں"
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#655E50]"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          {!forgotMode && mode === 'register' && (
            <div>
              <label className="block text-sm font-medium mb-1.5">پاس ورڈ کی تصدیق</label>
              <input
                type={showPass ? 'text' : 'password'}
                dir="ltr"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full surface-subtle rounded-xl px-4 py-2.5 text-sm text-left border border-[#E4DCCB] dark:border-[#29251D] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full py-3 rounded-xl bg-[#D4AF37] text-[#0A0A0B] font-semibold text-sm hover:bg-[#E6C65B] disabled:opacity-50 transition-colors"
          >
            {busy
              ? 'انتظار فرمائیں...'
              : forgotMode
              ? 'بحالی لنک ارسال کریں'
              : mode === 'register'
              ? 'رجسٹر کریں'
              : 'لاگ اِن کریں'}
          </button>
        </form>

        {!forgotMode && (
          <>
            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-[#E4DCCB] dark:border-[#29251D]" />
              <span className="shrink-0 mx-3 text-xs text-[#655E50] dark:text-[#A69F91]">یا</span>
              <div className="flex-grow border-t border-[#E4DCCB] dark:border-[#29251D]" />
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={handleGoogle}
              className="w-full py-2.5 rounded-xl border border-[#E4DCCB] dark:border-[#29251D] hover:border-[#D4AF37] text-sm font-medium transition-colors"
            >
              Google کے ذریعے جاری رکھیں
            </button>
          </>
        )}

        <div className="text-center space-y-2 text-sm text-[#655E50] dark:text-[#A69F91]">
          {mode === 'login' && !forgotMode && (
            <button
              type="button"
              onClick={() => {
                setForgotMode(true);
                setError('');
                setInfo('');
              }}
              className="text-[#9A7418] dark:text-[#D4AF37] hover:underline"
            >
              پاس ورڈ بھول گئے؟
            </button>
          )}
          {forgotMode && (
            <button
              type="button"
              onClick={() => {
                setForgotMode(false);
                setError('');
                setInfo('');
              }}
              className="text-[#9A7418] dark:text-[#D4AF37] hover:underline"
            >
              لاگ اِن پر واپس جائیں
            </button>
          )}
          <p>
            {mode === 'login' ? 'اکاؤنٹ موجود نہیں؟ ' : 'پہلے سے اکاؤنٹ موجود ہے؟ '}
            <button
              type="button"
              onClick={() => {
                setForgotMode(false);
                setError('');
                onNavigate(mode === 'login' ? 'register' : 'login');
              }}
              className="text-[#9A7418] dark:text-[#D4AF37] font-semibold hover:underline"
            >
              {mode === 'login' ? 'رجسٹر کریں' : 'لاگ اِن کریں'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};
