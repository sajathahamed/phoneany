import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

// Get from environment or stored settings
const getCredentials = async () => {
  const storedUrl = await AsyncStorage.getItem('supabase_url');
  const storedKey = await AsyncStorage.getItem('supabase_key');
  
  // Use stored values or fall back to env
  const url = storedUrl || Constants.expoConfig?.extra?.supabaseUrl || process.env.EXPO_PUBLIC_SUPABASE_URL || '';
  const key = storedKey || Constants.expoConfig?.extra?.supabaseKey || process.env.EXPO_PUBLIC_SUPABASE_KEY || '';
  
  return { url, key };
};

let supabase = null;
let supabaseUrl = '';
let supabaseAnonKey = '';

// Initialize Supabase client
export const initSupabase = async () => {
  try {
    const { url, key } = await getCredentials();
    
    if (url && key) {
      supabaseUrl = url;
      supabaseAnonKey = key;
      
      supabase = createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
          storage: AsyncStorage,
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: false,
        },
      });
      
      return true;
    }
    return false;
  } catch (error) {
    console.error('Error initializing Supabase:', error);
    return false;
  }
};

// Update Supabase credentials
export const updateSupabaseCredentials = async (url, key) => {
  try {
    await AsyncStorage.setItem('supabase_url', url);
    await AsyncStorage.setItem('supabase_key', key);
    
    supabaseUrl = url;
    supabaseAnonKey = key;
    
    supabase = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    });
    
    return true;
  } catch (error) {
    console.error('Error updating Supabase credentials:', error);
    return false;
  }
};

// Get current Supabase client
export const getSupabase = () => supabase;

// Upload photo to storage
export const uploadPhoto = async (base64Data, fileName) => {
  if (!supabase) {
    throw new Error('Supabase not initialized');
  }

  // Convert base64 to blob
  const byteCharacters = atob(base64Data);
  const byteNumbers = new Array(byteCharacters.length);
  for (let i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.charCodeAt(i);
  }
  const byteArray = new Uint8Array(byteNumbers);

  const { data, error } = await supabase.storage
    .from('theft-captures')
    .upload(fileName, byteArray, {
      contentType: 'image/jpeg',
      upsert: true,
    });

  if (error) throw error;
  
  // Get signed URL
  const { data: urlData } = await supabase.storage
    .from('theft-captures')
    .createSignedUrl(fileName, 60 * 60 * 24 * 365); // 1 year expiry
  
  return urlData?.signedUrl || '';
};

// Insert capture record
export const insertCaptureRecord = async (captureData) => {
  if (!supabase) {
    throw new Error('Supabase not initialized');
  }

  const { data, error } = await supabase
    .from('captures')
    .insert([captureData])
    .select()
    .single();

  if (error) throw error;
  return data;
};

// Get all captures
export const getCaptures = async (limit = 50, offset = 0) => {
  if (!supabase) {
    throw new Error('Supabase not initialized');
  }

  const { data, error } = await supabase
    .from('captures')
    .select('*')
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) throw error;
  return data;
};

// Get latest capture
export const getLatestCapture = async () => {
  if (!supabase) {
    return null;
  }

  const { data, error } = await supabase
    .from('captures')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  if (error && error.code !== 'PGRST116') throw error;
  return data;
};

// Get capture count
export const getCaptureCount = async () => {
  if (!supabase) {
    return 0;
  }

  const { count, error } = await supabase
    .from('captures')
    .select('*', { count: 'exact', head: true });

  if (error) throw error;
  return count || 0;
};

export default {
  initSupabase,
  updateSupabaseCredentials,
  getSupabase,
  uploadPhoto,
  insertCaptureRecord,
  getCaptures,
  getLatestCapture,
  getCaptureCount,
};
