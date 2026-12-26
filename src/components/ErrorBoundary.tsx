import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'ویب سائٹ لوڈ کرنے میں عارضی مسئلہ پیش آیا۔',
    };
  }

  componentDidCatch(error: Error) {
    console.error('App ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#0A0A0B] text-[#F5F2EB] text-center" dir="rtl">
          <div className="max-w-md space-y-4 border border-[#29251D] rounded-2xl p-8 bg-[#121214]">
            <h1 className="text-xl font-bold text-[#D4AF37]">حسن پوئٹری ہب</h1>
            <p className="text-sm text-[#A69F91] leading-relaxed">
              معذرت! اس صفحے کو ظاہر کرتے وقت ایک تکنیکی مسئلہ پیش آیا۔ براہِ کرم صفحہ دوبارہ لوڈ کریں۔
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 rounded-lg bg-[#D4AF37] text-[#0A0A0B] text-sm font-semibold"
            >
              دوبارہ لوڈ کریں
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
