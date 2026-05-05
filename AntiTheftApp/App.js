import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import * as Camera from 'expo-camera';
import * as Location from 'expo-location';
import * as MediaLibrary from 'expo-media-library';
import * as Notifications from 'expo-notifications';
import { HomeScreen, SettingsScreen, PreviewScreen, CameraScreen } from './src/screens';
import { initSupabase } from './src/lib/supabase';

const Stack = createNativeStackNavigator();

// Configure notifications
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

const App = () => {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    initApp();
  }, []);

  const initApp = async () => {
    try {
      // Request permissions
      await requestPermissions();
      
      // Initialize Supabase
      await initSupabase();
      
      setIsReady(true);
    } catch (error) {
      console.error('App init error:', error);
      setIsReady(true); // Continue anyway
    }
  };

  const requestPermissions = async () => {
    try {
      // Camera permission
      const { status: cameraStatus } = await Camera.requestCameraPermissionsAsync();
      console.log('Camera permission:', cameraStatus);

      // Location permissions
      const { status: foregroundStatus } = await Location.requestForegroundPermissionsAsync();
      console.log('Foreground location:', foregroundStatus);
      
      if (foregroundStatus === 'granted') {
        const { status: backgroundStatus } = await Location.requestBackgroundPermissionsAsync();
        console.log('Background location:', backgroundStatus);
      }

      // Media library permission
      const { status: mediaStatus } = await MediaLibrary.requestPermissionsAsync();
      console.log('Media library:', mediaStatus);

      // Notification permission
      const { status: notifStatus } = await Notifications.requestPermissionsAsync();
      console.log('Notifications:', notifStatus);

    } catch (error) {
      console.warn('Permission request error:', error);
    }
  };

  if (!isReady) {
    return null; // Or a loading screen
  }

  return (
    <>
      <StatusBar style="light" backgroundColor="#0D1117" />
      <NavigationContainer>
        <Stack.Navigator
          screenOptions={{
            headerShown: false,
            animation: 'slide_from_right',
            contentStyle: { backgroundColor: '#0D1117' },
          }}
        >
          <Stack.Screen name="Home" component={HomeScreen} />
          <Stack.Screen name="Settings" component={SettingsScreen} />
          <Stack.Screen 
            name="Preview" 
            component={PreviewScreen}
            options={{
              animation: 'slide_from_bottom',
            }}
          />
          <Stack.Screen 
            name="Camera" 
            component={CameraScreen}
            options={{
              animation: 'fade',
              presentation: 'fullScreenModal',
            }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </>
  );
};

export default App;
