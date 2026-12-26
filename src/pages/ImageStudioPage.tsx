import React, { useEffect, useRef, useState } from 'react';
import { Download, Share2, Upload } from 'lucide-react';

interface StudioTemplate {
  id: string;
  label: string;
  image?: string;
  bgColor: string;
  textColor: string;
  accentColor: string;
}

const TEMPLATES: StudioTemplate[] = [
  {
    id: 'obsidian-gold',
    label: 'سیاہ اور سنہری سنگِ مرمر',
    image: '/src/assets/images/studio_obsidian_gold_1798294503153.jpg',
    bgColor: '#0A0A0B',
    textColor: '#F5F2EB',
    accentColor: '#D4AF37',
  },
  {
    id: 'emerald-gold',
    label: 'زمرد سبز و سنہری',
    image: '/src/assets/images/studio_royal_emerald_1798294502902.jpg',
    bgColor: '#0A1C16',
    textColor: '#F5F2EB',
    accentColor: '#E6C65B',
  },
  {
    id: 'mughal-moon',
    label: 'چاندنی محراب',
    image: '/src/assets/images/daily_poetry_bg_1798294504290.jpg',
    bgColor: '#0B0F19',
    textColor: '#F5F2EB',
    accentColor: '#D4AF37',
  },
  {
    id: 'pure-obsidian',
    label: 'سادہ سیاہ شاہی',
    bgColor: '#0D0D0F',
    textColor: '#F5F2EB',
    accentColor: '#D4AF37',
  },
  {
    id: 'ivory-gold',
    label: 'قدیمی ورق (لائٹ)',
    bgColor: '#F7F2E7',
    textColor: '#1B160E',
    accentColor: '#9A7418',
  },
];

interface ImageStudioPageProps {
  initialText?: string;
  initialPoet?: string;
  onToast: (msg: string) => void;
}

export const ImageStudioPage: React.FC<ImageStudioPageProps> = ({
  initialText = 'شام ڈھلتے ہی اداسی اتر آتی ہے یہاں\nتمھارے نام کا روشن چراغ رہنے دو',
  initialPoet = 'حسن ساجد',
  onToast,
}) => {
  const [poetryText, setPoetryText] = useState(initialText);
  const [poetName, setPoetName] = useState(initialPoet);
  const [templateId, setTemplateId] = useState(TEMPLATES[0].id);
  const [customBg, setCustomBg] = useState<string | null>(null);
  const [fontSize, setFontSize] = useState(44);
  const [verticalPos, setVerticalPos] = useState(48);
  const [textColor, setTextColor] = useState('#F5F2EB');
  const [showBorder, setShowBorder] = useState(true);
  const [showBrand, setShowBrand] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (initialText) setPoetryText(initialText);
    if (initialPoet) setPoetName(initialPoet);
  }, [initialText, initialPoet]);

  const template = TEMPLATES.find((t) => t.id === templateId) || TEMPLATES[0];

  useEffect(() => {
    setTextColor(template.textColor);
  }, [template.id, template.textColor]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 1080;
    const H = 1080;
    canvas.width = W;
    canvas.height = H;

    const drawOverlay = () => {
      // Subtle contrast scrim
      ctx.fillStyle = customBg || template.image ? 'rgba(0,0,0,0.46)' : 'rgba(0,0,0,0)';
      ctx.fillRect(0, 0, W, H);

      if (showBorder) {
        ctx.strokeStyle = template.accentColor;
        ctx.lineWidth = 3;
        ctx.strokeRect(48, 48, W - 96, H - 96);
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 1;
        ctx.strokeRect(64, 64, W - 128, H - 128);
        ctx.globalAlpha = 1;
      }

      // Poetry text
      const lines = poetryText.split('\n').filter((l) => l.trim().length > 0);
      const isLatin = /[a-zA-Z]/.test(poetryText) && !/[\u0600-\u06FF]/.test(poetryText);
      ctx.direction = isLatin ? 'ltr' : 'rtl';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = textColor;
      ctx.font = isLatin
        ? `500 ${fontSize}px "Playfair Display", Georgia, serif`
        : `500 ${fontSize}px "Noto Nastaliq Urdu", "Noto Sans Arabic", serif`;

      const lineHeight = fontSize * (isLatin ? 1.55 : 2.15);
      const totalH = lines.length * lineHeight;
      const startY = (H * verticalPos) / 100 - totalH / 2 + lineHeight / 2;

      lines.forEach((line, idx) => {
        ctx.fillText(line.trim(), W / 2, startY + idx * lineHeight, W - 180);
      });

      // Poet name
      if (poetName.trim()) {
        ctx.fillStyle = template.accentColor;
        ctx.font = `600 30px "Noto Sans Arabic", sans-serif`;
        ctx.fillText(`— ${poetName.trim()}`, W / 2, Math.min(H - 165, startY + lines.length * lineHeight + 50));
      }

      // Watermark
      if (showBrand) {
        ctx.fillStyle = template.accentColor;
        ctx.globalAlpha = 0.85;
        ctx.font = `600 22px "Playfair Display", Georgia, serif`;
        ctx.fillText('HASSAN POETRY HUB  ·  حسن پوئٹری ہب', W / 2, H - 96);
        ctx.globalAlpha = 1;
      }
    };

    ctx.fillStyle = template.bgColor;
    ctx.fillRect(0, 0, W, H);

    const bgSrc = customBg || template.image;
    if (bgSrc) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const scale = Math.max(W / img.width, H / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
        drawOverlay();
      };
      img.onerror = drawOverlay;
      img.src = bgSrc;
    } else {
      drawOverlay();
    }
  }, [poetryText, poetName, template, customBg, fontSize, verticalPos, textColor, showBorder, showBrand]);

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onToast('براہِ کرم صرف تصویر کی فائل منتخب کریں۔');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setCustomBg(typeof reader.result === 'string' ? reader.result : null);
    reader.readAsDataURL(file);
  };

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `hassan-poetry-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    onToast('پوئٹری تصویر ڈاؤن لوڈ ہو گئی۔');
  };

  const handleShare = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], 'hassan-poetry.png', { type: 'image/png' });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: 'حسن پوئٹری ہب' });
          return;
        } catch {
          // cancelled
        }
      }
      handleDownload();
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="border-b border-[#E4DCCB] dark:border-[#29251D] pb-5">
        <h1 className="text-3xl font-bold">پوئٹری امیج اسٹوڈیو</h1>
        <p className="text-sm text-[#655E50] dark:text-[#A69F91] mt-1.5">
          سیاہ اور سنہری شاہی ٹیمپلیٹس کے ساتھ اپنی شاعری کو خوبصورت تصویر کی شکل دیں اور ڈاؤن لوڈ یا شیئر کریں۔
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Controls */}
        <div className="lg:col-span-5 surface-card rounded-2xl p-6 space-y-5">
          <div>
            <label className="block text-sm font-medium mb-1.5">شاعری کا متن</label>
            <textarea
              value={poetryText}
              onChange={(e) => setPoetryText(e.target.value)}
              rows={5}
              className="w-full surface-subtle rounded-xl p-3.5 text-sm font-poetry border border-[#E4DCCB] dark:border-[#29251D] focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5">شاعر کا نام</label>
            <input
              type="text"
              value={poetName}
              onChange={(e) => setPoetName(e.target.value)}
              className="w-full surface-subtle rounded-xl px-4 py-2.5 text-sm border border-[#E4DCCB] dark:border-[#29251D] focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">پریمیم ٹیمپلیٹس</label>
            <div className="grid grid-cols-2 gap-2">
              {TEMPLATES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setCustomBg(null);
                    setTemplateId(t.id);
                  }}
                  className={`px-3 py-2 rounded-lg text-xs text-right border transition-colors ${
                    templateId === t.id && !customBg
                      ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#9A7418] dark:text-[#D4AF37] font-semibold'
                      : 'border-[#E4DCCB] dark:border-[#29251D]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-dashed border-[#D4AF37]/60 text-xs cursor-pointer hover:bg-[#D4AF37]/10">
              <Upload className="w-4 h-4 text-[#D4AF37]" />
              اپنی پسِ منظر تصویر اپ لوڈ کریں
              <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#655E50] dark:text-[#A69F91] mb-1">
                فونٹ سائز: <span className="font-num">{fontSize}px</span>
              </label>
              <input
                type="range"
                min={26}
                max={68}
                value={fontSize}
                onChange={(e) => setFontSize(Number(e.target.value))}
                className="w-full accent-[#D4AF37]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#655E50] dark:text-[#A69F91] mb-1">
                عمودی جگہ: <span className="font-num">{verticalPos}%</span>
              </label>
              <input
                type="range"
                min={25}
                max={75}
                value={verticalPos}
                onChange={(e) => setVerticalPos(Number(e.target.value))}
                className="w-full accent-[#D4AF37]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="color"
                value={textColor}
                onChange={(e) => setTextColor(e.target.value)}
                className="w-7 h-7 rounded cursor-pointer border-0 bg-transparent"
              />
              رنگ
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showBorder}
                onChange={(e) => setShowBorder(e.target.checked)}
                className="accent-[#D4AF37]"
              />
              سنہری فریم
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showBrand}
                onChange={(e) => setShowBrand(e.target.checked)}
                className="accent-[#D4AF37]"
              />
              لوگو نام
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#D4AF37] text-[#0A0A0B] text-sm font-semibold hover:bg-[#E6C65B]"
            >
              <Download className="w-4 h-4" />
              ڈاؤن لوڈ PNG
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center justify-center gap-2 py-3 rounded-xl border border-[#D4AF37] text-[#9A7418] dark:text-[#D4AF37] text-sm font-semibold hover:bg-[#D4AF37]/10"
            >
              <Share2 className="w-4 h-4" />
              شیئر کریں
            </button>
          </div>
        </div>

        {/* Live Preview Canvas */}
        <div className="lg:col-span-7 flex flex-col items-center">
          <div className="surface-card rounded-2xl p-4 w-full max-w-[600px]">
            <canvas
              ref={canvasRef}
              className="w-full h-auto rounded-xl block"
              aria-label="پوئٹری تصویر کا پیش نظارہ"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
