import { createClient } from '@supabase/supabase-js';
import { CONFIG } from './config';

export const supabase =
  CONFIG.SUPABASE_URL && CONFIG.SUPABASE_ANON_KEY
    ? createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY)
    : null;
