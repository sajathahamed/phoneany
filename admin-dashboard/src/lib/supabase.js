import { createClient } from '@supabase/supabase-js';

// Get from localStorage or environment
const getSupabaseCredentials = () => {
  const url = localStorage.getItem('supabase_url') || import.meta.env.VITE_SUPABASE_URL || '';
  const key = localStorage.getItem('supabase_key') || import.meta.env.VITE_SUPABASE_ANON_KEY || '';
  return { url, key };
};

let supabase = null;

export const initSupabase = () => {
  const { url, key } = getSupabaseCredentials();
  
  if (url && key) {
    supabase = createClient(url, key);
    return true;
  }
  return false;
};

export const updateCredentials = (url, key) => {
  localStorage.setItem('supabase_url', url);
  localStorage.setItem('supabase_key', key);
  supabase = createClient(url, key);
};

export const getSupabase = () => supabase;

export const isConfigured = () => {
  const { url, key } = getSupabaseCredentials();
  return !!(url && key);
};

// Initialize on load
initSupabase();

export default supabase;
