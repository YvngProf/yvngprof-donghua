export const CONFIG = {
  SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL || '',
  SUPABASE_ANON_KEY: import.meta.env.VITE_SUPABASE_ANON_KEY || '',
  ANILIST_API_URL: import.meta.env.VITE_ANILIST_API_URL || 'https://graphql.anilist.co',
  TELEGRAM: '#',
  WHATSAPP: '#',
};

export const GENRES = [
  'Action',
  'Adventure',
  'Comedy',
  'Drama',
  'Fantasy',
  'Horror',
  'Mystery',
  'Psychological',
  'Romance',
  'Sci-Fi',
  'Slice of Life',
  'Sports',
  'Supernatural',
  'Thriller',
];

export const TAGS = [
  'Cultivation',
  'Xianxia',
  'Xuanhuan',
  'Wuxia',
  'Martial Arts',
  'genre:Fantasy',
];

export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
