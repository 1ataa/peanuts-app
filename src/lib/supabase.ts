import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://wvqdueookxtkposaeuuu.supabase.co';
export const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_pEF2JfLNNVNSqP2EkWfLQA_07HIg3xu';
export const ONESIGNAL_APP_ID =
  import.meta.env.VITE_ONESIGNAL_APP_ID || 'b0557601-dffe-4e26-8e78-b0695de8b150';

// Safe public columns — never expose ku_email or onesignal_id to other users
// (omit is_profile_completed here in case the column doesn't exist in older DB schemas)
export const PUBLIC_PROFILE_COLUMNS =
  'id, display_name, age, faculty, year, gender, interested_in, bio, photos, avatar_url, is_verified';
export const PUBLIC_PROFILE_COLUMNS_WITH_STATUS = `${PUBLIC_PROFILE_COLUMNS}, is_profile_completed`;

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Isolated client for verifying @ku.th OTP without replacing the current user session
export const verifyAuthClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
    storage: {
      getItem: () => null,
      setItem: () => {},
      removeItem: () => {}
    }
  }
});
