import React from 'react';
import { View, Text, Switch, StyleSheet, TouchableOpacity } from 'react-native';

const TriggerToggle = ({
  title,
  description,
  icon,
  enabled,
  onToggle,
  color = '#10B981',
  onPress,
}) => {
  const handleToggle = (value) => {
    if (onToggle) {
      onToggle(value);
    }
  };

  const content = (
    <View style={[styles.container, enabled && styles.containerActive]}>
      <View style={styles.leftSection}>
        <View style={[styles.iconContainer, { backgroundColor: `${color}20` }]}>
          <Text style={[styles.icon, { color }]}>{icon}</Text>
        </View>
        <View style={styles.textContainer}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.description}>{description}</Text>
        </View>
      </View>
      <Switch
        value={enabled}
        onValueChange={handleToggle}
        trackColor={{ false: '#374151', true: `${color}40` }}
        thumbColor={enabled ? color : '#9CA3AF'}
        ios_backgroundColor="#374151"
      />
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
        {content}
      </TouchableOpacity>
    );
  }

  return content;
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#1F2937',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  containerActive: {
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  icon: {
    fontSize: 20,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 4,
  },
  description: {
    color: '#9CA3AF',
    fontSize: 12,
    lineHeight: 16,
  },
});

export default TriggerToggle;
