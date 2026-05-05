import { getSupabase, uploadPhoto } from '../lib/supabase';

// Queue for offline uploads
let uploadQueue = [];
let isProcessingQueue = false;

// Add to upload queue
export const queueUpload = (captureData) => {
  uploadQueue.push({
    ...captureData,
    queuedAt: new Date().toISOString(),
    retryCount: 0,
  });
  
  processQueue();
};

// Process upload queue
const processQueue = async () => {
  if (isProcessingQueue || uploadQueue.length === 0) {
    return;
  }

  isProcessingQueue = true;

  while (uploadQueue.length > 0) {
    const item = uploadQueue[0];
    
    try {
      const supabase = getSupabase();
      if (!supabase) {
        // Supabase not initialized, wait and retry
        await delay(5000);
        continue;
      }

      // Try to upload
      const fileName = `queued_${item.triggerReason}_${item.queuedAt.replace(/[:.]/g, '-')}.jpg`;
      const photoUrl = await uploadPhoto(item.photo, fileName);

      // Insert record
      const { error } = await supabase.from('captures').insert([{
        trigger_reason: item.triggerReason,
        photo_url: photoUrl,
        latitude: item.latitude || 0,
        longitude: item.longitude || 0,
        battery_level: item.batteryLevel || 0,
        network_info: item.networkInfo || 'Unknown',
        device_ip: item.deviceIp || '',
      }]);

      if (error) throw error;

      // Remove from queue on success
      uploadQueue.shift();
      console.log('Queued upload completed');
      
    } catch (error) {
      console.error('Queue upload failed:', error);
      
      // Increment retry count
      item.retryCount++;
      
      if (item.retryCount >= 5) {
        // Max retries reached, remove from queue
        uploadQueue.shift();
        console.warn('Max retries reached, discarding upload');
      } else {
        // Wait before retrying
        await delay(10000 * item.retryCount);
      }
    }
  }

  isProcessingQueue = false;
};

// Helper delay function
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Get queue size
export const getQueueSize = () => uploadQueue.length;

// Clear queue
export const clearQueue = () => {
  uploadQueue = [];
};

// Upload with retry
export const uploadWithRetry = async (photo, fileName, maxRetries = 3) => {
  let lastError;
  
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const url = await uploadPhoto(photo, fileName);
      return url;
    } catch (error) {
      lastError = error;
      console.warn(`Upload attempt ${attempt + 1} failed:`, error.message);
      await delay(2000 * (attempt + 1));
    }
  }
  
  throw lastError;
};

// Batch upload multiple photos
export const batchUpload = async (photos, prefix = 'batch') => {
  const results = [];
  
  for (let i = 0; i < photos.length; i++) {
    try {
      const fileName = `${prefix}_${i + 1}_${Date.now()}.jpg`;
      const url = await uploadWithRetry(photos[i], fileName);
      results.push({ success: true, url, index: i });
    } catch (error) {
      results.push({ success: false, error: error.message, index: i });
    }
  }
  
  return results;
};

export default {
  queueUpload,
  getQueueSize,
  clearQueue,
  uploadWithRetry,
  batchUpload,
};
