import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://xoarpkbbbrrprmtplhhv.supabase.co';
const supabaseAnonKey = 'sb_publishable_5sY0EOio_WYKQjjTdJD0CA_8xCGEbcT';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export const SUPABASE_URL = supabaseUrl;
export const SUPABASE_ANON_KEY = supabaseAnonKey;
export const STORAGE_BUCKET = 'vault-files';
export const EXPORT_BUCKET = 'vault-exports';
