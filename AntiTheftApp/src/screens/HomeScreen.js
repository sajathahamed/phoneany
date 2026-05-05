import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Image,
} from 'react-native';
import { ShieldAnimation, StatCard, TriggerToggle } from '../components';
import {
  startSecurityService,
  stopSecurityService,
  isSecurityServiceRunning,
  setTriggerEnabled,
  getTriggerEnabled,
} from '../services/BackgroundService';
import { getLatestCapture, getCaptureCount, initSupabase } from '../lib/supabase';

const HomeScreen = ({ navigation }) => {
  const [isProtectionActive, setIsProtectionActive] = useState(false);
  const [triggers, setTriggers] = useState({
    wrongPin: true,
    simChange: false,
    chargerUnplugged: false,
  });
  const [stats, setStats] = useState({
    totalCaptures: 0,
    lastAlertTime: null,
  });
  const [lastCapture, setLastCapture] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [isSupabaseReady, setIsSupabaseReady] = useState(false);

  // Initialize app
  useEffect(() => {
    const init = async () => {
      // Initialize Supabase
      const ready = await initSupabase();
      setIsSupabaseReady(ready);

      // Load service status
      const running = await isSecurityServiceRunning();
      setIsProtectionActive(running);

      // Load trigger states
      const [wrongPin, simChange, chargerUnplugged] = await Promise.all([
        getTriggerEnabled('wrongPin'),
        getTriggerEnabled('simChange'),
        getTriggerEnabled('chargerUnplugged'),
      ]);
      setTriggers({ wrongPin, simChange, chargerUnplugged });

      // Load stats
      await loadStats();
    };

    init();
  }, []);

  // Poll for pending captures (check every 30 seconds)
  useEffect(() => {
    const interval = setInterval(async () => {
      await loadStats();
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  const loadStats = async () => {
    try {
      const [count, latest] = await Promise.all([
        getCaptureCount(),
        getLatestCapture(),
      ]);

      setStats({
        totalCaptures: count || 0,
        lastAlertTime: latest?.created_at || null,
      });

      setLastCapture(latest);
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadStats();
    setRefreshing(false);
  }, []);

  const toggleProtection = async () => {
    try {
      if (isProtectionActive) {
        await stopSecurityService();
        setIsProtectionActive(false);
      } else {
        await startSecurityService();
        setIsProtectionActive(true);
      }
    } catch (error) {
      console.error('Error toggling protection:', error);
    }
  };

  const handleTriggerToggle = async (triggerType, value) => {
    try {
      await setTriggerEnabled(triggerType, value);
      setTriggers(prev => ({ ...prev, [triggerType]: value }));
    } catch (error) {
      console.error('Error toggling trigger:', error);
    }
  };

  const formatTime = (timestamp) => {
    if (!timestamp) return 'Never';
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;
    
    if (diff < 60000) return 'Just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return date.toLocaleDateString();
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#10B981"
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.appName}>Battery Manager</Text>
          <TouchableOpacity
            style={styles.settingsButton}
            onPress={() => navigation.navigate('Settings')}
          >
            <Text style={styles.settingsIcon}>⚙️</Text>
          </TouchableOpacity>
        </View>

        {/* Shield Section */}
        <View style={styles.shieldSection}>
          <ShieldAnimation isActive={isProtectionActive} size={140} />
          <Text style={styles.protectionStatus}>
            {isProtectionActive ? 'Protection Active' : 'Protection Disabled'}
          </Text>
          <Text style={styles.protectionSubtext}>
            {isProtectionActive
              ? 'Your device is being monitored'
              : 'Tap below to enable protection'}
          </Text>
          
          <TouchableOpacity
            style={[
              styles.protectionButton,
              isProtectionActive ? styles.buttonActive : styles.buttonInactive,
            ]}
            onPress={toggleProtection}
          >
            <Text style={styles.buttonText}>
              {isProtectionActive ? '🛡️ Protected' : '▶️ Enable Protection'}
            </Text>
          </TouchableOpacity>

          {!isSupabaseReady && (
            <TouchableOpacity
              style={styles.setupBanner}
              onPress={() => navigation.navigate('Settings')}
            >
              <Text style={styles.setupBannerText}>
                ⚠️ Configure Supabase to save captures
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Stats Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Statistics</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <StatCard
              title="Captures"
              value={stats.totalCaptures}
              icon="📸"
              color="#10B981"
            />
            <StatCard
              title="Last Alert"
              value={formatTime(stats.lastAlertTime)}
              icon="⏰"
              color="#3B82F6"
              subtitle={stats.lastAlertTime ? 'Tap to view' : ''}
            />
          </ScrollView>
        </View>

        {/* Last Capture Preview */}
        {lastCapture && (
          <TouchableOpacity
            style={styles.section}
            onPress={() => navigation.navigate('Preview', { capture: lastCapture })}
          >
            <Text style={styles.sectionTitle}>Last Capture</Text>
            <View style={styles.capturePreview}>
              <View style={styles.captureImageContainer}>
                <Image
                  source={{ uri: lastCapture.photo_url }}
                  style={styles.captureImage}
                  blurRadius={15}
                />
                <View style={styles.captureOverlay}>
                  <Text style={styles.captureOverlayText}>👁️ Tap to view</Text>
                </View>
              </View>
              <View style={styles.captureInfo}>
                <Text style={styles.captureTrigger}>
                  {lastCapture.trigger_reason?.replace('_', ' ').toUpperCase()}
                </Text>
                <Text style={styles.captureTime}>
                  {formatTime(lastCapture.created_at)}
                </Text>
              </View>
            </View>
          </TouchableOpacity>
        )}

        {/* Triggers Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Security Triggers</Text>
          
          <TriggerToggle
            title="Wrong PIN Detection"
            description="Capture after 3+ failed unlock attempts"
            icon="🔐"
            enabled={triggers.wrongPin}
            onToggle={(value) => handleTriggerToggle('wrongPin', value)}
          />
          
          <TriggerToggle
            title="SIM Card Change"
            description="Capture when SIM is replaced"
            icon="📱"
            enabled={triggers.simChange}
            onToggle={(value) => handleTriggerToggle('simChange', value)}
            color="#F59E0B"
          />
          
          <TriggerToggle
            title="Charger Unplugged"
            description="Capture if unplugged overnight (11PM-6AM)"
            icon="🔌"
            enabled={triggers.chargerUnplugged}
            onToggle={(value) => handleTriggerToggle('chargerUnplugged', value)}
            color="#EF4444"
          />
          
          {/* Test Capture Button */}
          <TouchableOpacity
            style={styles.testButton}
            onPress={() => navigation.navigate('Camera', { 
              triggerReason: 'manual_test', 
              autoCapture: true 
            })}
          >
            <Text style={styles.testButtonText}>📸 Test Capture</Text>
          </TouchableOpacity>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            🔒 All data is encrypted and secure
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
    paddingBottom: 30,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 20,
  },
  appName: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '700',
  },
  settingsButton: {
    padding: 8,
  },
  settingsIcon: {
    fontSize: 24,
  },
  shieldSection: {
    alignItems: 'center',
    paddingVertical: 30,
  },
  protectionStatus: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '600',
    marginTop: 20,
  },
  protectionSubtext: {
    color: '#9CA3AF',
    fontSize: 14,
    marginTop: 8,
  },
  protectionButton: {
    marginTop: 24,
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 25,
  },
  buttonActive: {
    backgroundColor: '#10B981',
  },
  buttonInactive: {
    backgroundColor: '#374151',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  setupBanner: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
    borderRadius: 8,
  },
  setupBannerText: {
    color: '#F59E0B',
    fontSize: 13,
  },
  section: {
    paddingHorizontal: 20,
    marginTop: 24,
  },
  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  capturePreview: {
    backgroundColor: '#1F2937',
    borderRadius: 12,
    overflow: 'hidden',
  },
  captureImageContainer: {
    height: 150,
    position: 'relative',
  },
  captureImage: {
    width: '100%',
    height: '100%',
  },
  captureOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureOverlayText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  captureInfo: {
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  captureTrigger: {
    color: '#10B981',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  captureTime: {
    color: '#9CA3AF',
    fontSize: 12,
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 30,
  },
  footerText: {
    color: '#6B7280',
    fontSize: 12,
  },
  testButton: {
    marginTop: 16,
    backgroundColor: '#3B82F6',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  testButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
});

export default HomeScreen;
