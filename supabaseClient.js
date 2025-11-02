// Supabase client setup. This module exports a function to create a
// Supabase client using provided URL and API key. The library
// '@supabase/supabase-js' must be installed in your project. By
// wrapping the import in a function we avoid loading the client
// when running in environments where it isn't needed or configured.

import { createClient } from '@supabase/supabase-js';

/**
 * Create a Supabase client. Pass in the project URL and the
 * anonymous key you obtain from the Supabase dashboard. If either
 * parameter is missing, this function returns null.
 *
 * @param {string} url Supabase project URL, e.g. https://xyzcompany.supabase.co
 * @param {string} key Supabase anon/public key
 */
export function getSupabaseClient(url, key) {
  if (!url || !key) return null;
  try {
    return createClient(url, key);
  } catch (err) {
    console.error('Failed to create Supabase client:', err);
    return null;
  }
}