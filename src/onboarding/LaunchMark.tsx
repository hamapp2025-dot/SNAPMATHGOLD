import React from 'react';
import { Image, StyleSheet, type ImageStyle, type StyleProp } from 'react-native';

/**
 * The exact image and size used by the native iOS launch screen
 * (expo-splash-screen: assets/splash-logo.png at 132pt, centred on #070B17).
 * Rendering it at the same size and position in JS makes the handoff from the
 * native splash to the app invisible: no jump, no white frame.
 */
export const LAUNCH_MARK_SIZE = 132;
export const LAUNCH_BACKGROUND = '#070B17';
export const LAUNCH_MARK_SOURCE = require('../../assets/splash-logo.png');

export default function LaunchMark({ style }: { style?: StyleProp<ImageStyle> }) {
  return (
    <Image
      source={LAUNCH_MARK_SOURCE}
      style={[styles.mark, style]}
      resizeMode="contain"
      accessibilityIgnoresInvertColors
    />
  );
}

const styles = StyleSheet.create({
  mark: { width: LAUNCH_MARK_SIZE, height: LAUNCH_MARK_SIZE },
});
