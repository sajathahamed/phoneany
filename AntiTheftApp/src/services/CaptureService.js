import { uploadPhoto, insertCaptureRecord, getSupabase } from '../lib/supabase';
import { getCurrentLocation, getDeviceInfo } from './BackgroundService';
import * as MediaLibrary from 'expo-media-library';
import * as FileSystem from 'expo-file-system';

// Generate unique filename for photo
const generateFileName = (triggerReason) => {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  return `capture_${triggerReason}_${timestamp}.jpg`;
};

// Process and upload a capture
export const processCapture = async (captureData) => {
  const {
    photo,
    triggerReason,
    latitude,
    longitude,
    batteryLevel,
    networkInfo,
    deviceIp,
  } = captureData;

  try {
    console.log('Processing capture:', triggerReason);

    // Check if Supabase is initialized
    const supabase = getSupabase();
    if (!supabase) {
      console.warn('Supabase not initialized, capture will be lost');
      return null;
    }

    // Upload main photo
    const fileName = generateFileName(triggerReason);
    const photoUrl = await uploadPhoto(photo, fileName);
    console.log('Photo uploaded:', photoUrl);

    // Create capture record
    const captureRecord = {
      trigger_reason: triggerReason,
      photo_url: photoUrl,
      latitude: latitude || 0,
      longitude: longitude || 0,
      battery_level: batteryLevel || 0,
      network_info: networkInfo || 'Unknown',
      device_ip: deviceIp || '',
    };

    const record = await insertCaptureRecord(captureRecord);
    console.log('Capture record created:', record.id);

    return record;
  } catch (error) {
    console.error('Error processing capture:', error);
    throw error;
  }
};

// Get recent photos from gallery (for evidence)
export const getRecentPhotos = async (count = 5) => {
  try {
    const { status } = await MediaLibrary.requestPermissionsAsync();
    if (status !== 'granted') {
      console.warn('Media library permission not granted');
      return [];
    }

    const { assets } = await MediaLibrary.getAssetsAsync({
      first: count,
      mediaType: MediaLibrary.MediaType.photo,
      sortBy: [MediaLibrary.SortBy.creationTime],
    });

    const photos = [];
    for (const asset of assets) {
      try {
        const assetInfo = await MediaLibrary.getAssetInfoAsync(asset);
        if (assetInfo.localUri) {
          const base64 = await FileSystem.readAsStringAsync(assetInfo.localUri, {
            encoding: FileSystem.EncodingType.Base64,
          });
          photos.push(base64);
        }
      } catch (error) {
        console.error('Error reading photo:', error);
      }
    }

    return photos;
  } catch (error) {
    console.error('Error getting recent photos:', error);
    return [];
  }
};

// Upload gallery evidence (last 5 photos)
export const uploadGalleryEvidence = async (captureId) => {
  try {
    const recentPhotos = await getRecentPhotos(5);
    const supabase = getSupabase();
    
    if (!supabase || recentPhotos.length === 0) {
      return [];
    }

    const uploadPromises = recentPhotos.map(async (base64Photo, index) => {
      const fileName = `evidence_${captureId}_${index + 1}.jpg`;
      try {
        return await uploadPhoto(base64Photo, `evidence/${fileName}`);
      } catch (error) {
        console.error(`Error uploading evidence ${index + 1}:`, error);
        return null;
      }
    });

    const results = await Promise.all(uploadPromises);
    return results.filter(url => url !== null);
  } catch (error) {
    console.error('Error uploading gallery evidence:', error);
    return [];
  }
};

// Capture photo and location, then upload
export const captureAndUpload = async (triggerReason) => {
  try {
    // Get location
    const location = await getCurrentLocation();
    
    // Get device info
    const deviceInfo = await getDeviceInfo();
    
    // Note: For actual photo capture, we need the CameraScreen to be active
    // This function prepares the capture data
    return {
      triggerReason,
      latitude: location?.latitude || 0,
      longitude: location?.longitude || 0,
      networkInfo: deviceInfo?.networkType || 'Unknown',
      deviceIp: deviceInfo?.ipAddress || '',
    };
  } catch (error) {
    console.error('Error preparing capture:', error);
    throw error;
  }
};

// Handle incoming capture event
export const handleCaptureEvent = async (captureData) => {
  try {
    // Process main capture
    const record = await processCapture(captureData);
    
    if (record) {
      // Upload gallery evidence in background
      uploadGalleryEvidence(record.id).catch(error => {
        console.error('Error uploading evidence:', error);
      });
    }

    return record;
  } catch (error) {
    console.error('Error handling capture event:', error);
    return null;
  }
};

export default {
  processCapture,
  getRecentPhotos,
  uploadGalleryEvidence,
  captureAndUpload,
  handleCaptureEvent,
};
