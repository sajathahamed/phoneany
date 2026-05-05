import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  Switch,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { updateSupabaseCredentials, initSupabase, getSupabase } from '../lib/supabase';
import { setChargerHours } from '../services/BackgroundService';

const SettingsScreen = ({ navigation }) => {
  const [pin, setPin] = useState('');
  const [isPinRequired, setIsPinRequired] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  
  const [supabaseUrl, setSupabaseUrl] = useState('');
  const [supabaseKey, setSupabaseKey] = useState('');
  const [isSupabaseConnected, setIsSupabaseConnected] = useState(false);
  
  const [isDeviceAdmin, setIsDeviceAdmin] = useState(false);
  const [chargerStartHour, setChargerStartHour] = useState('23');
  const [chargerEndHour, setChargerEndHour] = useState('6');

  useEffect(() => {
    loadSettings();
    checkDeviceAdmin();
  }, []);

  const loadSettings = async () => {
    try {
      const storedPin = await AsyncStorage.getItem('app_pin');
      if (!storedPin) {
        setIsPinRequired(false);
        setIsAuthenticated(true);
      }

      const url = await AsyncStorage.getItem('supabase_url');
      const key = await AsyncStorage.getItem('supabase_key');
      
      if (url) setSupabaseUrl(url);
      if (key) setSupabaseKey(key);
      
      setIsSupabaseConnected(!!getSupabase());

      const startHour = await AsyncStorage.getItem('charger_start_hour');
      const endHour = await AsyncStorage.getItem('charger_end_hour');
      if (startHour) setChargerStartHour(startHour);
      if (endHour) setChargerEndHour(endHour);
    } catch (error) {
      console.error('Error loading settings:', error);
    }
  };

  const checkDeviceAdmin = async () => {
    // Device admin is not available in Expo managed workflow
    setIsDeviceAdmin(false);
  };

  const handlePinSubmit = async () => {
    try {
      const storedPin = await AsyncStorage.getItem('app_pin');
      if (pin === storedPin) {
        setIsAuthenticated(true);
        setPin('');
      } else {
        Alert.alert('Error', 'Incorrect PIN');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to verify PIN');
    }
  };

  const savePin = async (newPin) => {
    try {
      if (newPin.length < 4) {
        Alert.alert('Error', 'PIN must be at least 4 digits');
        return;
      }
      await AsyncStorage.setItem('app_pin', newPin);
      Alert.alert('Success', 'PIN saved successfully');
    } catch (error) {
      Alert.alert('Error', 'Failed to save PIN');
    }
  };

  const testSupabaseConnection = async () => {
    try {
      if (!supabaseUrl || !supabaseKey) {
        Alert.alert('Error', 'Please enter Supabase URL and Key');
        return;
      }

      await updateSupabaseCredentials(supabaseUrl, supabaseKey);
      const success = await initSupabase();
      
      if (success) {
        // Test connection by trying to query
        const supabase = getSupabase();
        const { error } = await supabase.from('captures').select('id').limit(1);
        
        if (error && !error.message.includes('no rows')) {
          throw error;
        }
        
        setIsSupabaseConnected(true);
        Alert.alert('Success', 'Connected to Supabase!');
      } else {
        throw new Error('Failed to initialize');
      }
    } catch (error) {
      setIsSupabaseConnected(false);
      Alert.alert('Connection Failed', error.message || 'Check your credentials');
    }
  };

  const handleRequestDeviceAdmin = async () => {
    // Device admin is not available in Expo managed workflow
    Alert.alert(
      'Not Available',
      'Device admin functionality requires the bare React Native workflow. Some features like wrong PIN detection are limited in Expo.'
    );
  };

  const saveChargerHours = async () => {
    try {
      const start = parseInt(chargerStartHour, 10);
      const end = parseInt(chargerEndHour, 10);
      
      if (isNaN(start) || isNaN(end) || start < 0 || start > 23 || end < 0 || end > 23) {
        Alert.alert('Error', 'Hours must be between 0-23');
        return;
      }

      await setChargerHours(start, end);
      await AsyncStorage.setItem('charger_start_hour', chargerStartHour);
      await AsyncStorage.setItem('charger_end_hour', chargerEndHour);
      
      Alert.alert('Success', 'Monitoring hours saved');
    } catch (error) {
      Alert.alert('Error', 'Failed to save hours');
    }
  };

  // PIN Entry Screen
  if (isPinRequired && !isAuthenticated) {
    return (
      <View style={styles.pinContainer}>
        <StatusBar barStyle="light-content" backgroundColor="#0D1117" />
        <Text style={styles.pinTitle}>🔒 Enter PIN</Text>
        <Text style={styles.pinSubtitle}>Enter your security PIN to access settings</Text>
        
        <TextInput
          style={styles.pinInput}
          value={pin}
          onChangeText={setPin}
          placeholder="••••"
          placeholderTextColor="#6B7280"
          keyboardType="numeric"
          secureTextEntry
          maxLength={6}
          autoFocus
        />
        
        <TouchableOpacity style={styles.pinButton} onPress={handlePinSubmit}>
          <Text style={styles.pinButtonText}>Unlock</Text>
        </TouchableOpacity>
        
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0D1117" />
      
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.backButton}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Settings</Text>
          <View style={{ width: 50 }} />
        </View>

        {/* Supabase Configuration */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>☁️ Cloud Storage</Text>
          <Text style={styles.sectionDescription}>
            Connect to Supabase to store captured photos
          </Text>
          
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Supabase URL</Text>
            <TextInput
              style={styles.input}
              value={supabaseUrl}
              onChangeText={setSupabaseUrl}
              placeholder="https://your-project.supabase.co"
              placeholderTextColor="#6B7280"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>
          
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Anon Key</Text>
            <TextInput
              style={styles.input}
              value={supabaseKey}
              onChangeText={setSupabaseKey}
              placeholder="your-anon-key"
              placeholderTextColor="#6B7280"
              autoCapitalize="none"
              autoCorrect={false}
              secureTextEntry
            />
          </View>
          
          <TouchableOpacity
            style={[styles.button, isSupabaseConnected && styles.buttonSuccess]}
            onPress={testSupabaseConnection}
          >
            <Text style={styles.buttonText}>
              {isSupabaseConnected ? '✓ Connected' : 'Test Connection'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Security PIN */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🔐 App Security</Text>
          <Text style={styles.sectionDescription}>
            Set a PIN to protect app settings
          </Text>
          
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>New PIN (4-6 digits)</Text>
            <View style={styles.pinRow}>
              <TextInput
                style={[styles.input, { flex: 1, marginRight: 12 }]}
                placeholder="Enter new PIN"
                placeholderTextColor="#6B7280"
                keyboardType="numeric"
                secureTextEntry
                maxLength={6}
                onChangeText={(text) => setPin(text)}
              />
              <TouchableOpacity
                style={styles.smallButton}
                onPress={() => savePin(pin)}
              >
                <Text style={styles.smallButtonText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Device Admin */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🛡️ Device Admin</Text>
          <Text style={styles.sectionDescription}>
            Required for wrong PIN detection feature
          </Text>
          
          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>Status:</Text>
            <Text style={[
              styles.statusValue,
              isDeviceAdmin ? styles.statusActive : styles.statusInactive
            ]}>
              {isDeviceAdmin ? '✓ Active' : '✗ Not Active'}
            </Text>
          </View>
          
          {!isDeviceAdmin && (
            <TouchableOpacity
              style={styles.button}
              onPress={handleRequestDeviceAdmin}
            >
              <Text style={styles.buttonText}>Enable Device Admin</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Charger Monitoring Hours */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>⏰ Monitoring Hours</Text>
          <Text style={styles.sectionDescription}>
            Time range for charger disconnect detection
          </Text>
          
          <View style={styles.hoursRow}>
            <View style={styles.hourInput}>
              <Text style={styles.inputLabel}>Start Hour</Text>
              <TextInput
                style={styles.input}
                value={chargerStartHour}
                onChangeText={setChargerStartHour}
                placeholder="23"
                placeholderTextColor="#6B7280"
                keyboardType="numeric"
                maxLength={2}
              />
            </View>
            
            <Text style={styles.hoursSeparator}>to</Text>
            
            <View style={styles.hourInput}>
              <Text style={styles.inputLabel}>End Hour</Text>
              <TextInput
                style={styles.input}
                value={chargerEndHour}
                onChangeText={setChargerEndHour}
                placeholder="6"
                placeholderTextColor="#6B7280"
                keyboardType="numeric"
                maxLength={2}
              />
            </View>
          </View>
          
          <TouchableOpacity style={styles.button} onPress={saveChargerHours}>
            <Text style={styles.buttonText}>Save Hours</Text>
          </TouchableOpacity>
        </View>

        {/* Info */}
        <View style={styles.infoSection}>
          <Text style={styles.infoText}>
            📋 Supabase Schema Required:
          </Text>
          <Text style={styles.codeBlock}>
            CREATE TABLE captures ({'\n'}
            {'  '}id UUID DEFAULT gen_random_uuid() PRIMARY KEY,{'\n'}
            {'  '}created_at TIMESTAMPTZ DEFAULT now(),{'\n'}
            {'  '}trigger_reason TEXT,{'\n'}
            {'  '}photo_url TEXT,{'\n'}
            {'  '}latitude FLOAT,{'\n'}
            {'  '}longitude FLOAT,{'\n'}
            {'  '}battery_level INT,{'\n'}
            {'  '}network_info TEXT,{'\n'}
            {'  '}device_ip TEXT{'\n'}
            );
          </Text>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0D1117',
  },
  scrollContent: {
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 20,
  },
  backButton: {
    color: '#10B981',
    fontSize: 16,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
  },
  section: {
    backgroundColor: '#1F2937',
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 12,
    padding: 20,
  },
  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  sectionDescription: {
    color: '#9CA3AF',
    fontSize: 13,
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    color: '#9CA3AF',
    fontSize: 12,
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  input: {
    backgroundColor: '#374151',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: '#FFFFFF',
    fontSize: 15,
  },
  button: {
    backgroundColor: '#10B981',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonSuccess: {
    backgroundColor: '#059669',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  smallButton: {
    backgroundColor: '#10B981',
    borderRadius: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  smallButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  pinRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  statusLabel: {
    color: '#9CA3AF',
    fontSize: 14,
    marginRight: 8,
  },
  statusValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  statusActive: {
    color: '#10B981',
  },
  statusInactive: {
    color: '#EF4444',
  },
  hoursRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: 16,
  },
  hourInput: {
    flex: 1,
  },
  hoursSeparator: {
    color: '#9CA3AF',
    fontSize: 14,
    marginHorizontal: 16,
    marginBottom: 14,
  },
  infoSection: {
    marginHorizontal: 20,
    marginTop: 20,
    padding: 16,
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    borderRadius: 12,
  },
  infoText: {
    color: '#3B82F6',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
  },
  codeBlock: {
    color: '#9CA3AF',
    fontSize: 11,
    fontFamily: 'monospace',
    lineHeight: 18,
  },
  // PIN Screen styles
  pinContainer: {
    flex: 1,
    backgroundColor: '#0D1117',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  pinTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 8,
  },
  pinSubtitle: {
    color: '#9CA3AF',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 32,
  },
  pinInput: {
    backgroundColor: '#1F2937',
    borderRadius: 12,
    paddingHorizontal: 32,
    paddingVertical: 16,
    color: '#FFFFFF',
    fontSize: 24,
    textAlign: 'center',
    width: 200,
    letterSpacing: 8,
    marginBottom: 24,
  },
  pinButton: {
    backgroundColor: '#10B981',
    borderRadius: 25,
    paddingHorizontal: 48,
    paddingVertical: 14,
    marginBottom: 16,
  },
  pinButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  cancelText: {
    color: '#9CA3AF',
    fontSize: 14,
  },
});

export default SettingsScreen;
