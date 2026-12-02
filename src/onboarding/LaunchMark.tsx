import React from 'react';
import { Image, StyleSheet, type ImageStyle, type StyleProp } from 'react-native';

/**
 * The gold SnapMath mark used by the animated launch. The native launch
 * screen is plain #070B17 (no logo) so the mark can animate in from nothing
 * without a jump or a white frame.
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
