import * as TaskManager from 'expo-task-manager';
import * as BackgroundFetch from 'expo-background-fetch';
import * as Location from 'expo-location';
import * as Device from 'expo-device';
import * as Network from 'expo-network';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BACKGROUND_FETCH_TASK = 'background-security-task';
const LOCATION_TASK = 'background-location-task';

// Store for capture callbacks
let captureCallback = null;

// Define the background fetch task
TaskManager.defineTask(BACKGROUND_FETCH_TASK, async () => {
  try {
    console.log('[BackgroundFetch] Task running');
    
    // Check if any triggers should fire
    const triggers = await checkTriggers();
    
    if (triggers.shouldCapture) {
      console.log('[BackgroundFetch] Trigger detected:', triggers.reason);
      // Trigger will be handled by the app when it wakes
      await AsyncStorage.setItem('pending_capture', JSON.stringify({
        reason: triggers.reason,
        timestamp: new Date().toISOString(),
      }));
    }
    
    return BackgroundFetch.BackgroundFetchResult.NewData;
  } catch (error) {
    console.error('[BackgroundFetch] Error:', error);
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }
});

// Define background location task
TaskManager.defineTask(LOCATION_TASK, async ({ data, error }) => {
  if (error) {
    console.error('[Location] Error:', error);
    return;
  }
  if (data) {
    const { locations } = data;
    if (locations && locations.length > 0) {
      await AsyncStorage.setItem('last_location', JSON.stringify(locations[0].coords));
    }
  }
});

// Check trigger conditions
const checkTriggers = async () => {
  // This is a simplified check - full implementation needs native modules
  // for SIM change and wrong PIN detection
  return { shouldCapture: false, reason: null };
};

// Start background services
export const startSecurityService = async () => {
  try {
    // Register background fetch
    const status = await BackgroundFetch.getStatusAsync();
    
    if (status === BackgroundFetch.BackgroundFetchStatus.Available) {
      await BackgroundFetch.registerTaskAsync(BACKGROUND_FETCH_TASK, {
        minimumInterval: 15 * 60, // 15 minutes
        stopOnTerminate: false,
        startOnBoot: true,
      });
      console.log('[BackgroundFetch] Task registered');
    }

    // Start background location tracking
    const { status: locationStatus } = await Location.requestBackgroundPermissionsAsync();
    
    if (locationStatus === 'granted') {
      await Location.startLocationUpdatesAsync(LOCATION_TASK, {
        accuracy: Location.Accuracy.Balanced,
        timeInterval: 60000, // 1 minute
        distanceInterval: 100, // 100 meters
        foregroundService: {
          notificationTitle: 'Battery Optimization',
          notificationBody: 'Monitoring power usage',
          notificationColor: '#10B981',
        },
      });
      console.log('[Location] Background tracking started');
    }

    await AsyncStorage.setItem('service_running', 'true');
    return true;
  } catch (error) {
    console.error('[Service] Start error:', error);
    throw error;
  }
};

// Stop background services
export const stopSecurityService = async () => {
  try {
    await BackgroundFetch.unregisterTaskAsync(BACKGROUND_FETCH_TASK);
    
    const isTracking = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK);
    if (isTracking) {
      await Location.stopLocationUpdatesAsync(LOCATION_TASK);
    }
    
    await AsyncStorage.setItem('service_running', 'false');
    return true;
  } catch (error) {
    console.error('[Service] Stop error:', error);
    throw error;
  }
};

// Check if service is running
export const isSecurityServiceRunning = async () => {
  try {
    const running = await AsyncStorage.getItem('service_running');
    return running === 'true';
  } catch (error) {
    return false;
  }
};

// Manually trigger a capture
export const triggerCapture = async (reason = 'manual_test') => {
  try {
    await AsyncStorage.setItem('pending_capture', JSON.stringify({
      reason,
      timestamp: new Date().toISOString(),
    }));
    return true;
  } catch (error) {
    console.error('[Capture] Trigger error:', error);
    throw error;
  }
};

// Set trigger enabled/disabled
export const setTriggerEnabled = async (triggerType, enabled) => {
  try {
    const key = `trigger_${triggerType}_enabled`;
    await AsyncStorage.setItem(key, enabled ? 'true' : 'false');
    return true;
  } catch (error) {
    console.error('[Trigger] Set error:', error);
    throw error;
  }
};

// Get trigger enabled state
export const getTriggerEnabled = async (triggerType) => {
  try {
    const key = `trigger_${triggerType}_enabled`;
    const value = await AsyncStorage.getItem(key);
    // Default wrongPin to true, others to false
    if (value === null) {
      return triggerType === 'wrongPin';
    }
    return value === 'true';
  } catch (error) {
    return false;
  }
};

// Set charger monitoring hours
export const setChargerHours = async (startHour, endHour) => {
  try {
    await AsyncStorage.setItem('charger_start_hour', startHour.toString());
    await AsyncStorage.setItem('charger_end_hour', endHour.toString());
    return true;
  } catch (error) {
    console.error('[Hours] Set error:', error);
    throw error;
  }
};

// Device admin (placeholder - not available in Expo)
export const requestDeviceAdmin = async () => {
  console.warn('Device admin not available in Expo managed workflow');
  return false;
};

export const isDeviceAdminActive = async () => {
  return false;
};

// Get current location
export const getCurrentLocation = async () => {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      return null;
    }

    const location = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High,
    });
    
    return location.coords;
  } catch (error) {
    console.error('[Location] Error:', error);
    return null;
  }
};

// Get device info
export const getDeviceInfo = async () => {
  try {
    const networkState = await Network.getNetworkStateAsync();
    const ipAddress = await Network.getIpAddressAsync();
    
    return {
      deviceName: Device.deviceName,
      brand: Device.brand,
      modelName: Device.modelName,
      osName: Device.osName,
      osVersion: Device.osVersion,
      networkType: networkState.type,
      isConnected: networkState.isConnected,
      ipAddress,
    };
  } catch (error) {
    console.error('[Device] Info error:', error);
    return {};
  }
};

// Subscribe to capture events (for manual triggers)
export const subscribeToCaptureEvents = (callback) => {
  captureCallback = callback;
  return { remove: () => { captureCallback = null; } };
};

export const unsubscribeFromCaptureEvents = (subscription) => {
  if (subscription) {
    subscription.remove();
  }
};

// Check for pending captures
export const checkPendingCapture = async () => {
  try {
    const pending = await AsyncStorage.getItem('pending_capture');
    if (pending) {
      await AsyncStorage.removeItem('pending_capture');
      return JSON.parse(pending);
    }
    return null;
  } catch (error) {
    return null;
  }
};

export default {
  startSecurityService,
  stopSecurityService,
  isSecurityServiceRunning,
  triggerCapture,
  setTriggerEnabled,
  getTriggerEnabled,
  setChargerHours,
  requestDeviceAdmin,
  isDeviceAdminActive,
  getCurrentLocation,
  getDeviceInfo,
  subscribeToCaptureEvents,
  unsubscribeFromCaptureEvents,
  checkPendingCapture,
};
