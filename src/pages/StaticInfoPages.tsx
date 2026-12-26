import React, { useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { db } from '../lib/firebase';

export const AboutPage: React.FC = () => (
  <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
    <h1 className="text-3xl font-bold border-b border-[#E4DCCB] dark:border-[#29251D] pb-4">
      ہمارے بارے میں — حسن پوئٹری ہب
    </h1>
    <p className="text-base leading-loose text-[#2C271F] dark:text-[#E6E0D3]">
      <strong>حسن پوئٹری ہب (HASSAN POETRY HUB)</strong> ایک مکمل اور جدید ادبی پلیٹ فارم ہے جس کا مقصد اردو، پنجابی، انگریزی، ہندی، عربی اور رومن رسم الخط میں اصل اور معیاری شاعری کو محفوظ، منظم اور ہر قاری تک باآسانی پہنچانا ہے۔
    </p>
    <p className="text-base leading-loose text-[#655E50] dark:text-[#A69F91]">
      ہمارے پلیٹ فارم پر ہر صارف کا ذاتی ڈیٹا، نجی شاعری، پسندیدہ کلام، کلیکشنز اور AI چیٹ ہسٹری مکمل طور پر الگ اور محفوظ رہتی ہے۔ منظور شدہ عوامی شاعری ایک مشترکہ پبلک لائبریری میں شائع کی جاتی ہے تاکہ دنیا بھر کے شاعری کے شائقین اس سے لطف اندوز ہو سکیں۔
    </p>
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-4">
      {[
        { title: '25 کیٹیگریز', desc: 'محبت، اداسی، عشق، حمد و نعت، غزل اور پنجابی سمیت 25 اقسام میں 1,250 اصل اشعار۔' },
        { title: 'آن لائن و آف لائن', desc: 'PWA اور IndexedDB کی مدد سے انٹرنیٹ کے بغیر بھی محفوظ شاعری کا مطالعہ۔' },
        { title: 'AI شاعری اسسٹنٹ', desc: 'Google Gemini API Free Tier کے ذریعے محفوظ اور تخلیقی ادبی رہنمائی۔' },
      ].map((item) => (
        <div key={item.title} className="surface-card rounded-xl p-5 space-y-2">
          <h2 className="font-bold text-[#9A7418] dark:text-[#D4AF37]">{item.title}</h2>
          <p className="text-sm text-[#655E50] dark:text-[#A69F91] leading-relaxed">{item.desc}</p>
        </div>
      ))}
    </div>
  </div>
);

export const ContactPage: React.FC<{ onToast: (msg: string) => void }> = ({ onToast }) => {
  const { account } = useAuth();
  const [name, setName] = useState(account?.fullName || '');
  const [email, setEmail] = useState(account?.email || '');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    if (account) {
      try {
        await addDoc(collection(db, 'notifications'), {
          userId: account.uid,
          audience: 'admin',
          type: 'contact',
          title: `رابطہ پیغام از ${name || account.fullName}`,
          message: `${email || account.email}: ${message.trim().slice(0, 600)}`,
          isRead: false,
          createdAt: serverTimestamp(),
        });
      } catch {
        // graceful non-blocking
      }
    }
    setSent(true);
    setMessage('');
    onToast('آپ کا پیغام وصول ہو گیا۔ شکریہ!');
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <h1 className="text-3xl font-bold border-b border-[#E4DCCB] dark:border-[#29251D] pb-4">
        رابطہ کریں
      </h1>
      <p className="text-sm text-[#655E50] dark:text-[#A69F91] leading-relaxed">
        کسی بھی تجویز، ادبی شراکت یا تکنیکی مدد کے لیے ہمیں پیغام ارسال کریں۔
      </p>
      {sent ? (
        <div className="surface-card rounded-2xl p-8 text-center space-y-3 border-[#15803D]/40">
          <p className="text-lg font-bold text-[#15803D] dark:text-[#4ADE80]">پیغام کامیابی سے بھیج دیا گیا</p>
          <p className="text-sm text-[#655E50] dark:text-[#A69F91]">ہم جلد از جلد آپ سے رابطہ کریں گے۔</p>
          <button
            type="button"
            onClick={() => setSent(false)}
            className="px-5 py-2 rounded-lg bg-[#D4AF37] text-[#0A0A0B] text-sm font-semibold"
          >
            نیا پیغام لکھیں
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="surface-card rounded-2xl p-6 sm:p-8 space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1.5">نام</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full surface-subtle rounded-xl px-4 py-2.5 text-sm border border-[#E4DCCB] dark:border-[#29251D] focus:outline-none focus:border-[#D4AF37]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5">ای میل</label>
            <input
              type="email"
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full surface-subtle rounded-xl px-4 py-2.5 text-sm text-left border border-[#E4DCCB] dark:border-[#29251D] focus:outline-none focus:border-[#D4AF37]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5">پیغام</label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={5}
              required
              className="w-full surface-subtle rounded-xl px-4 py-2.5 text-sm border border-[#E4DCCB] dark:border-[#29251D] focus:outline-none focus:border-[#D4AF37]"
            />
          </div>
          <button
            type="submit"
            className="px-7 py-2.5 rounded-xl bg-[#D4AF37] text-[#0A0A0B] font-semibold text-sm hover:bg-[#E6C65B]"
          >
            پیغام ارسال کریں
          </button>
        </form>
      )}
    </div>
  );
};

export const PrivacyPage: React.FC = () => (
  <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-5 leading-loose">
    <h1 className="text-3xl font-bold border-b border-[#E4DCCB] dark:border-[#29251D] pb-4">
      رازداری کی پالیسی (Privacy Policy)
    </h1>
    <p className="text-sm text-[#655E50] dark:text-[#A69F91]">
      حسن پوئٹری ہب آپ کی ذاتی معلومات اور نجی شاعری کی مکمل حفاظت کا پابند ہے۔
    </p>
    <ul className="space-y-3 text-sm sm:text-base text-[#2C271F] dark:text-[#E6E0D3] list-disc pr-5">
      <li>ہر صارف کا ای میل اور ذاتی پروفائل ڈیٹا صرف اسی صارف اور مجاز ایڈمن کو دکھائی دیتا ہے۔</li>
      <li>آپ کی پرائیویٹ شاعری، مسودات، پسندیدہ اشعار، کلیکشن اور AI چیٹ ہسٹری کسی دوسرے صارف کو کبھی نہیں دکھائی جاتی۔</li>
      <li>Google Gemini API کیز مکمل طور پر سرور پر محفوظ رہتی ہیں اور کبھی بھی براؤزر کو فراہم نہیں کی جاتیں۔</li>
      <li>آف لائن مطالعہ کے لیے محفوظ کردہ اشعار آپ کے اپنے براؤزر کے IndexedDB میں رہتے ہیں۔</li>
      <li>آپ کسی بھی وقت اپنی پروفائل سیٹنگز سے اپنا اکاؤنٹ حذف کر سکتے ہیں۔</li>
    </ul>
  </div>
);

export const TermsPage: React.FC = () => (
  <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-5 leading-loose">
    <h1 className="text-3xl font-bold border-b border-[#E4DCCB] dark:border-[#29251D] pb-4">
      شرائط و ضوابط (Terms & Conditions)
    </h1>
    <ul className="space-y-3 text-sm sm:text-base text-[#2C271F] dark:text-[#E6E0D3] list-disc pr-5">
      <li>پبلک لائبریری میں اشاعت کے لیے صرف اصل یا مناسب حوالے والی شاعری ارسال کریں؛ کاپی رائٹ کی خلاف ورزی ممنوع ہے۔</li>
      <li>پبلک جمع کرائی گئی تمام شاعری ایڈمن کی منظوری کے بعد مشترکہ لائبریری میں شائع ہوتی ہے۔</li>
      <li>نفرت انگیز، غیر اخلاقی یا توہین آمیز تبصرے یا شاعری فوری طور پر حذف اور اکاؤنٹ معطل کیا جا سکتا ہے۔</li>
      <li>AI شاعری اسسٹنٹ صرف فری ٹئیر (Free Tier) کوٹہ کے مطابق دستیاب ہے۔ کوٹہ ختم ہونے پر سروس عارضی طور پر رک جاتی ہے لیکن باقی ویب سائٹ فعال رہتی ہے۔</li>
    </ul>
  </div>
);
