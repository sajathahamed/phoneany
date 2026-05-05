import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Linking,
  Share,
} from 'react-native';

const PreviewScreen = ({ route, navigation }) => {
  const { capture } = route.params;

  const formatDate = (timestamp) => {
    if (!timestamp) return 'Unknown';
    const date = new Date(timestamp);
    return date.toLocaleString();
  };

  const getTriggerLabel = (reason) => {
    const labels = {
      wrong_pin: '🔐 Wrong PIN Entered',
      sim_changed: '📱 SIM Card Changed',
      charger_unplugged: '🔌 Charger Unplugged',
      manual_test: '🧪 Manual Test',
    };
    return labels[reason] || reason;
  };

  const openInMaps = () => {
    if (capture.latitude && capture.longitude) {
      const url = `https://maps.google.com/?q=${capture.latitude},${capture.longitude}`;
      Linking.openURL(url);
    }
  };

  const shareCapture = async () => {
    try {
      await Share.share({
        message: `Security Alert!\n\nTime: ${formatDate(capture.created_at)}\nReason: ${capture.trigger_reason}\nLocation: ${capture.latitude}, ${capture.longitude}\nBattery: ${capture.battery_level}%\nNetwork: ${capture.network_info}`,
      });
    } catch (error) {
      console.error('Error sharing:', error);
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Capture Details</Text>
        <TouchableOpacity onPress={shareCapture}>
          <Text style={styles.shareButton}>Share</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Photo */}
        <View style={styles.imageContainer}>
          {capture.photo_url ? (
            <Image
              source={{ uri: capture.photo_url }}
              style={styles.image}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.noImage}>
              <Text style={styles.noImageText}>📷 No Image</Text>
            </View>
          )}
        </View>

        {/* Trigger Badge */}
        <View style={styles.triggerBadge}>
          <Text style={styles.triggerText}>
            {getTriggerLabel(capture.trigger_reason)}
          </Text>
        </View>

        {/* Timestamp */}
        <Text style={styles.timestamp}>
          {formatDate(capture.created_at)}
        </Text>

        {/* Details */}
        <View style={styles.detailsCard}>
          <Text style={styles.cardTitle}>📍 Location</Text>
          
          {capture.latitude && capture.longitude ? (
            <>
              <Text style={styles.coordinates}>
                {capture.latitude.toFixed(6)}, {capture.longitude.toFixed(6)}
              </Text>
              <TouchableOpacity style={styles.mapButton} onPress={openInMaps}>
                <Text style={styles.mapButtonText}>🗺️ Open in Maps</Text>
              </TouchableOpacity>
            </>
          ) : (
            <Text style={styles.noData}>Location not available</Text>
          )}
        </View>

        <View style={styles.detailsRow}>
          <View style={styles.detailCard}>
            <Text style={styles.detailIcon}>🔋</Text>
            <Text style={styles.detailLabel}>Battery</Text>
            <Text style={styles.detailValue}>{capture.battery_level || 0}%</Text>
          </View>
          
          <View style={styles.detailCard}>
            <Text style={styles.detailIcon}>📶</Text>
            <Text style={styles.detailLabel}>Network</Text>
            <Text style={styles.detailValue}>{capture.network_info || 'Unknown'}</Text>
          </View>
        </View>

        <View style={styles.detailsCard}>
          <Text style={styles.cardTitle}>🌐 IP Address</Text>
          <Text style={styles.ipAddress}>{capture.device_ip || 'Not available'}</Text>
        </View>

        {/* ID */}
        <View style={styles.idSection}>
          <Text style={styles.idLabel}>Capture ID</Text>
          <Text style={styles.idValue}>{capture.id}</Text>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 16,
  },
  backButton: {
    color: '#10B981',
    fontSize: 16,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  shareButton: {
    color: '#3B82F6',
    fontSize: 16,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  imageContainer: {
    marginHorizontal: 20,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#1F2937',
  },
  image: {
    width: '100%',
    height: 300,
  },
  noImage: {
    width: '100%',
    height: 200,
    justifyContent: 'center',
    alignItems: 'center',
  },
  noImageText: {
    color: '#6B7280',
    fontSize: 16,
  },
  triggerBadge: {
    alignSelf: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    marginTop: 20,
  },
  triggerText: {
    color: '#EF4444',
    fontSize: 14,
    fontWeight: '600',
  },
  timestamp: {
    color: '#9CA3AF',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 12,
  },
  detailsCard: {
    backgroundColor: '#1F2937',
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 12,
    padding: 20,
  },
  cardTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 12,
  },
  coordinates: {
    color: '#9CA3AF',
    fontSize: 14,
    fontFamily: 'monospace',
    marginBottom: 12,
  },
  noData: {
    color: '#6B7280',
    fontSize: 14,
    fontStyle: 'italic',
  },
  mapButton: {
    backgroundColor: '#374151',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  mapButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
  },
  detailsRow: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginTop: 16,
  },
  detailCard: {
    flex: 1,
    backgroundColor: '#1F2937',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginHorizontal: 4,
  },
  detailIcon: {
    fontSize: 24,
    marginBottom: 8,
  },
  detailLabel: {
    color: '#9CA3AF',
    fontSize: 12,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  detailValue: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  ipAddress: {
    color: '#9CA3AF',
    fontSize: 14,
    fontFamily: 'monospace',
  },
  idSection: {
    marginHorizontal: 20,
    marginTop: 24,
    alignItems: 'center',
  },
  idLabel: {
    color: '#6B7280',
    fontSize: 11,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  idValue: {
    color: '#4B5563',
    fontSize: 10,
    fontFamily: 'monospace',
  },
});

export default PreviewScreen;
