import React, { useRef, useEffect, useState } from 'react';
import { View, StyleSheet, Text } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as FileSystem from 'expo-file-system';
import { processCapture } from '../services/CaptureService';
import { getCurrentLocation, getDeviceInfo, checkPendingCapture } from '../services/BackgroundService';

const CameraScreen = ({ route, navigation }) => {
  const { triggerReason = 'manual_test', autoCapture = false } = route?.params || {};
  const cameraRef = useRef(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [isCapturing, setIsCapturing] = useState(false);
  const [status, setStatus] = useState('Initializing...');
  const hasCaputred = useRef(false);

  useEffect(() => {
    if (!permission?.granted) {
      requestPermission();
    }
  }, [permission]);

  useEffect(() => {
    if (autoCapture && permission?.granted && !hasCaputred.current) {
      // Wait for camera to initialize then capture
      const timer = setTimeout(() => {
        capturePhoto();
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [autoCapture, permission]);

  const capturePhoto = async () => {
    if (isCapturing || !cameraRef.current || hasCaputred.current) return;

    hasCaputred.current = true;
    setIsCapturing(true);
    setStatus('Capturing photo...');

    try {
      // Take photo with front camera
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.7,
        base64: true,
        skipProcessing: true,
      });

      setStatus('Getting location...');

      // Get location
      const location = await getCurrentLocation();
      
      // Get device info
      const deviceInfo = await getDeviceInfo();

      setStatus('Uploading...');

      // Process and upload
      const captureData = {
        photo: photo.base64,
        triggerReason,
        latitude: location?.latitude || 0,
        longitude: location?.longitude || 0,
        batteryLevel: 0, // Battery level requires expo-battery
        networkInfo: deviceInfo?.networkType || 'Unknown',
        deviceIp: deviceInfo?.ipAddress || '',
      };

      const record = await processCapture(captureData);

      setStatus('Complete!');

      // Clean up temp file
      if (photo.uri) {
        await FileSystem.deleteAsync(photo.uri, { idempotent: true });
      }

      // Navigate back after capture
      if (navigation.canGoBack()) {
        setTimeout(() => navigation.goBack(), 1000);
      }

    } catch (error) {
      console.error('Capture error:', error);
      setStatus('Error: ' + error.message);
      hasCaputred.current = false;
    } finally {
      setIsCapturing(false);
    }
  };

  if (!permission?.granted) {
    return (
      <View style={styles.container}>
        <Text style={styles.statusText}>Camera permission required</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        ref={cameraRef}
        style={styles.camera}
        facing="front"
        flash="off"
      />
      {autoCapture && (
        <View style={styles.overlay}>
          <Text style={styles.statusText}>{status}</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  camera: {
    flex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusText: {
    color: '#10B981',
    fontSize: 18,
    fontWeight: '600',
  },
});

export default CameraScreen;
