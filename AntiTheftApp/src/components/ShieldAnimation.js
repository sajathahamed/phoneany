import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Easing } from 'react-native';

const ShieldAnimation = ({ isActive = true, size = 120 }) => {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const glowAnim = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    if (isActive) {
      // Pulse animation
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.1,
            duration: 1500,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1500,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      );

      // Glow animation
      const glow = Animated.loop(
        Animated.sequence([
          Animated.timing(glowAnim, {
            toValue: 0.8,
            duration: 2000,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(glowAnim, {
            toValue: 0.3,
            duration: 2000,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      );

      pulse.start();
      glow.start();

      return () => {
        pulse.stop();
        glow.stop();
      };
    }
  }, [isActive, pulseAnim, glowAnim]);

  const spin = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      {/* Outer glow ring */}
      <Animated.View
        style={[
          styles.glowRing,
          {
            width: size * 1.4,
            height: size * 1.4,
            borderRadius: size * 0.7,
            opacity: glowAnim,
            transform: [{ scale: pulseAnim }],
          },
        ]}
      />
      
      {/* Inner glow ring */}
      <Animated.View
        style={[
          styles.innerGlowRing,
          {
            width: size * 1.2,
            height: size * 1.2,
            borderRadius: size * 0.6,
            opacity: glowAnim,
            transform: [{ scale: pulseAnim }],
          },
        ]}
      />

      {/* Shield body */}
      <Animated.View
        style={[
          styles.shieldBody,
          {
            width: size,
            height: size,
            transform: [{ scale: pulseAnim }],
          },
        ]}
      >
        <View style={[styles.shieldTop, { width: size * 0.7, height: size * 0.4 }]} />
        <View style={[styles.shieldBottom, { width: size * 0.7, height: size * 0.4 }]} />
        
        {/* Checkmark */}
        {isActive && (
          <View style={styles.checkmarkContainer}>
            <View style={[styles.checkmarkShort, { width: size * 0.15 }]} />
            <View style={[styles.checkmarkLong, { width: size * 0.3 }]} />
          </View>
        )}
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  glowRing: {
    position: 'absolute',
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: '#10B981',
  },
  innerGlowRing: {
    position: 'absolute',
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
  },
  shieldBody: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  shieldTop: {
    backgroundColor: '#10B981',
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
  },
  shieldBottom: {
    backgroundColor: '#10B981',
    borderBottomLeftRadius: 50,
    borderBottomRightRadius: 50,
    marginTop: -2,
  },
  checkmarkContainer: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
    transform: [{ translateY: 5 }],
  },
  checkmarkShort: {
    position: 'absolute',
    height: 4,
    backgroundColor: '#FFFFFF',
    transform: [{ rotate: '45deg' }, { translateX: -8 }, { translateY: 6 }],
    borderRadius: 2,
  },
  checkmarkLong: {
    position: 'absolute',
    height: 4,
    backgroundColor: '#FFFFFF',
    transform: [{ rotate: '-45deg' }, { translateX: 5 }, { translateY: 0 }],
    borderRadius: 2,
  },
});

export default ShieldAnimation;
