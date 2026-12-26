export type ThemeMode = 'dark' | 'light';

export type LanguageCode =
  | 'Urdu'
  | 'Punjabi Shahmukhi'
  | 'Punjabi Gurmukhi'
  | 'English'
  | 'Hindi'
  | 'Arabic'
  | 'Roman Urdu'
  | 'Roman Punjabi';

export interface PoetryCategory {
  id: string;
  slug: string;
  nameUr: string;
  nameEn: string;
  descriptionUr: string;
  sortOrder: number;
  initialCount: number;
}

export interface PoetryLanguage {
  code: LanguageCode;
  nameUr: string;
  nameNative: string;
  direction: 'rtl' | 'ltr';
}

export interface PoemRecord {
  id: string;
  title: string;
  poetName: string;
  text: string;
  language: LanguageCode | string;
  categoryId: string;
  authorId: string;
  authorUsername: string;
  status: 'approved' | 'hidden';
  isFeatured?: boolean;
  isDaily?: boolean;
  isTrending?: boolean;
  likesCount: number;
  commentsCount: number;
  imageUrl?: string;
  createdAtIso: string;
  source: 'anthology' | 'community';
}

export interface CustomerPoemRecord {
  id: string;
  title: string;
  poetName: string;
  text: string;
  language: string;
  categoryId: string;
  ownerId: string;
  ownerUsername: string;
  visibility: 'private' | 'public_request';
  status: 'draft' | 'private' | 'pending' | 'approved' | 'rejected';
  adminNote?: string;
  publicPoetryId?: string;
  imageUrl?: string;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface UserAccount {
  uid: string;
  fullName: string;
  username: string;
  email: string;
  bio: string;
  photoURL: string;
  status: 'active' | 'blocked';
  isAdmin: boolean;
  languagePref: string;
  themePref: ThemeMode;
  createdAtIso: string;
}

export interface CommentRecord {
  id: string;
  poetryId: string;
  authorId: string;
  authorUsername: string;
  text: string;
  createdAtIso: string;
}

export interface CollectionRecord {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface CollectionItemRecord {
  id: string;
  ownerId: string;
  collectionId: string;
  poetryId: string;
  title: string;
  poetName: string;
  text: string;
  categoryId: string;
  language: string;
  createdAtIso: string;
}

export interface NotificationRecord {
  id: string;
  userId: string;
  audience: 'user' | 'admin';
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAtIso: string;
}

export interface AiConversationRecord {
  id: string;
  ownerId: string;
  title: string;
  model: string;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface AiMessageRecord {
  id: string;
  ownerId: string;
  conversationId: string;
  role: 'user' | 'assistant';
  content: string;
  language: string;
  createdAtIso: string;
}

export interface ContentReportRecord {
  id: string;
  reporterId: string;
  poetryId: string;
  reason: string;
  details: string;
  status: 'open' | 'resolved' | 'dismissed';
  createdAtIso: string;
}

export interface AdminLogRecord {
  id: string;
  adminId: string;
  adminEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  createdAtIso: string;
}

export interface AiServerStatus {
  connected: boolean;
  apiKeyConfigured: boolean;
  tier: string;
  selectedModel: string;
  allowedModels: string[];
  quotaExhausted: boolean;
  quotaExhaustedAt: string | null;
  lastError: string | null;
  rateLimitPerMinute: number;
  usage: {
    totalRequests: number;
    successfulRequests: number;
    quotaErrors: number;
    otherErrors: number;
    history: {
      id: string;
      feature: string;
      model: string;
      language: string;
      status: 'success' | 'quota_exceeded' | 'error';
      timestamp: string;
    }[];
  };
}

export type AppPage =
  | 'home'
  | 'library'
  | 'categories'
  | 'trending'
  | 'daily'
  | 'ai'
  | 'studio'
  | 'about'
  | 'contact'
  | 'privacy'
  | 'terms'
  | 'login'
  | 'register'
  | 'dashboard'
  | 'admin';

export type DashboardTab =
  | 'overview'
  | 'library'
  | 'my-poetry'
  | 'add-poetry'
  | 'categories'
  | 'ai'
  | 'favourites'
  | 'collections'
  | 'offline'
  | 'online'
  | 'notifications'
  | 'profile'
  | 'settings';

export type AdminTab =
  | 'overview'
  | 'poetry'
  | 'add-poetry'
  | 'categories'
  | 'submissions'
  | 'users'
  | 'ai-settings'
  | 'ai-reports'
  | 'notifications'
  | 'reports'
  | 'logs'
  | 'settings'
  | 'database'
  | 'profile';
