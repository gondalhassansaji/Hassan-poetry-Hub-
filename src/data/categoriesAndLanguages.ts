import type { PoetryCategory, PoetryLanguage } from '../types';

export const POETRY_LANGUAGES: PoetryLanguage[] = [
  { code: 'Urdu', nameUr: 'اردو', nameNative: 'اردو', direction: 'rtl' },
  { code: 'Punjabi Shahmukhi', nameUr: 'پنجابی (شاہ مکھی)', nameNative: 'پنجابی', direction: 'rtl' },
  { code: 'Punjabi Gurmukhi', nameUr: 'پنجابی (گورمکھی)', nameNative: 'ਪੰਜਾਬੀ', direction: 'ltr' },
  { code: 'English', nameUr: 'انگریزی', nameNative: 'English', direction: 'ltr' },
  { code: 'Hindi', nameUr: 'ہندی', nameNative: 'हिन्दी', direction: 'ltr' },
  { code: 'Arabic', nameUr: 'عربی', nameNative: 'العربية', direction: 'rtl' },
  { code: 'Roman Urdu', nameUr: 'رومن اردو', nameNative: 'Roman Urdu', direction: 'ltr' },
  { code: 'Roman Punjabi', nameUr: 'رومن پنجابی', nameNative: 'Roman Punjabi', direction: 'ltr' },
];

export const POETRY_CATEGORIES: PoetryCategory[] = [
  { id: 'cat-love', slug: 'love', nameUr: 'محبت کی شاعری', nameEn: 'Love Poetry', descriptionUr: 'دل کے نازک جذبوں، الفت اور پیار کی نرم کہانیاں۔', sortOrder: 1, initialCount: 50 },
  { id: 'cat-sad', slug: 'sad', nameUr: 'اداس شاعری', nameEn: 'Sad Poetry', descriptionUr: 'خاموش شاموں، ملال اور دل کی گہری اداسی کا بیان۔', sortOrder: 2, initialCount: 50 },
  { id: 'cat-ishq', slug: 'ishq', nameUr: 'عشق کی شاعری', nameEn: 'Ishq Poetry', descriptionUr: 'جنون، دیوانگی اور روحانی محبت کے پر تاثیر اشعار۔', sortOrder: 3, initialCount: 50 },
  { id: 'cat-separation', slug: 'separation', nameUr: 'جدائی کی شاعری', nameEn: 'Separation Poetry', descriptionUr: 'ہجر، دوری اور بچھڑے لمحوں کی سوز بھری شاعری۔', sortOrder: 4, initialCount: 50 },
  { id: 'cat-waiting', slug: 'waiting', nameUr: 'انتظار کی شاعری', nameEn: 'Waiting Poetry', descriptionUr: 'راہ تکنے، آس اور بے قرار گھڑیوں کی عکاسی۔', sortOrder: 5, initialCount: 50 },
  { id: 'cat-betrayal', slug: 'betrayal', nameUr: 'بے وفائی کی شاعری', nameEn: 'Betrayal Poetry', descriptionUr: 'ٹوٹے وعدوں اور بدلتے رویوں پر مبنی گہرے اشعار۔', sortOrder: 6, initialCount: 50 },
  { id: 'cat-loyalty', slug: 'loyalty', nameUr: 'وفا کی شاعری', nameEn: 'Loyalty Poetry', descriptionUr: 'سچائی، عہد نبھانے اور پائیدار رشتوں کے نغمے۔', sortOrder: 7, initialCount: 50 },
  { id: 'cat-friendship', slug: 'friendship', nameUr: 'دوستی کی شاعری', nameEn: 'Friendship Poetry', descriptionUr: 'مخلص یاروں اور سچے ساتھ کی خوبصورت تحریریں۔', sortOrder: 8, initialCount: 50 },
  { id: 'cat-loneliness', slug: 'loneliness', nameUr: 'تنہائی کی شاعری', nameEn: 'Loneliness Poetry', descriptionUr: 'اکے پن، سناٹوں اور خود کلامی کی سنجیدہ شاعری۔', sortOrder: 9, initialCount: 50 },
  { id: 'cat-pain', slug: 'pain', nameUr: 'درد کی شاعری', nameEn: 'Pain Poetry', descriptionUr: 'زخموں، کرب اور اندرونی احساسات کی سچی آواز۔', sortOrder: 10, initialCount: 50 },
  { id: 'cat-tears', slug: 'tears', nameUr: 'آنسوؤں کی شاعری', nameEn: 'Tears Poetry', descriptionUr: 'نم آنکھوں اور پلکوں پر ٹھہرے موتیوں کا ذکر۔', sortOrder: 11, initialCount: 50 },
  { id: 'cat-life', slug: 'life', nameUr: 'زندگی کی شاعری', nameEn: 'Life Poetry', descriptionUr: 'حیات کے تجربات، سبق اور فلسفیانہ خیالات۔', sortOrder: 12, initialCount: 50 },
  { id: 'cat-heart', slug: 'heart', nameUr: 'دل کی شاعری', nameEn: 'Heart Poetry', descriptionUr: 'دھڑکنوں، جذبات اور دل کے بھید کھولتے اشعار۔', sortOrder: 13, initialCount: 50 },
  { id: 'cat-memories', slug: 'memories', nameUr: 'یادوں کی شاعری', nameEn: 'Memories Poetry', descriptionUr: 'گزرے وقت، خوشبوؤں اور ماضی کی جھلکیاں۔', sortOrder: 14, initialCount: 50 },
  { id: 'cat-islamic', slug: 'islamic', nameUr: 'اسلامی شاعری', nameEn: 'Islamic Poetry', descriptionUr: 'ایمان، حکمت، صبر اور توکل سے مزین کلام۔', sortOrder: 15, initialCount: 50 },
  { id: 'cat-hamd-naat', slug: 'hamd-naat', nameUr: 'حمد و نعت', nameEn: 'Hamd & Naat', descriptionUr: 'ربِ کریم کی ثنا اور حضور ﷺ کی محبت بھرے اشعار۔', sortOrder: 16, initialCount: 50 },
  { id: 'cat-punjabi', slug: 'punjabi', nameUr: 'پنجابی شاعری', nameEn: 'Punjabi Poetry', descriptionUr: 'مٹھی پنجابی بولی دے دل نو چھون والے شعر۔', sortOrder: 17, initialCount: 50 },
  { id: 'cat-urdu-ghazal', slug: 'urdu-ghazal', nameUr: 'اردو غزل', nameEn: 'Urdu Ghazal', descriptionUr: 'کلاسیکی اور جدید ردیف و قافیہ سے سجی اردو غزلیں۔', sortOrder: 18, initialCount: 50 },
  { id: 'cat-funny', slug: 'funny', nameUr: 'مزاحیہ شاعری', nameEn: 'Funny Poetry', descriptionUr: 'مسکراہٹیں بکھیرنے والے شگفتہ اور ہلکے پھلکے اشعار۔', sortOrder: 19, initialCount: 50 },
  { id: 'cat-attitude', slug: 'attitude', nameUr: 'اٹیٹیوڈ شاعری', nameEn: 'Attitude Poetry', descriptionUr: 'خودداری، وقار اور مضبوط شخصیت کی آئینہ دار شاعری۔', sortOrder: 20, initialCount: 50 },
  { id: 'cat-motivation', slug: 'motivation', nameUr: 'حوصلہ افزائی', nameEn: 'Motivational Poetry', descriptionUr: 'امید، ہمت اور آگے بڑھنے کا نیا جذبہ دینے والا کلام۔', sortOrder: 21, initialCount: 50 },
  { id: 'cat-romantic', slug: 'romantic', nameUr: 'رومانوی شاعری', nameEn: 'Romantic Poetry', descriptionUr: 'چاندنی راتوں، پھولوں اور حسین ملاقاتوں کی شاعری۔', sortOrder: 22, initialCount: 50 },
  { id: 'cat-forgiveness', slug: 'forgiveness', nameUr: 'معافی کی شاعری', nameEn: 'Forgiveness Poetry', descriptionUr: 'درگزر، ندامت اور رشتے بچانے کے نرم الفاظ۔', sortOrder: 23, initialCount: 50 },
  { id: 'cat-silence', slug: 'silence', nameUr: 'خاموشی کی شاعری', nameEn: 'Silence Poetry', descriptionUr: 'ان کہے الفاظ اور چپ کی گہری زبان۔', sortOrder: 24, initialCount: 50 },
  { id: 'cat-dua', slug: 'dua', nameUr: 'دعا کی شاعری', nameEn: 'Dua Poetry', descriptionUr: 'رحمت، سلامتی اور دل کی مرادوں کے لیے مناجات۔', sortOrder: 25, initialCount: 50 },
];

export const CATEGORY_MAP: Record<string, PoetryCategory> = Object.fromEntries(
  POETRY_CATEGORIES.map((c) => [c.id, c]),
);

export function getCategoryNameUr(categoryId: string): string {
  return CATEGORY_MAP[categoryId]?.nameUr || 'متفرق شاعری';
}
