import React from 'react';
import { Image, type ImageSourcePropType, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Full-screen coach stage, BoldVoice style: the teacher's portrait video sits in
 * a framed 9:16 card over a blurred, darkened copy of the same shot, so the
 * face is not cropped to fill a tall phone screen.
 */
export function useCoachFrame() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const frameWidth = Math.min(width * 0.78, (height * 0.62) * 9 / 16, 380);
  return {
    left: (width - frameWidth) / 2,
    top: insets.top + 64,
    width: frameWidth,
    height: frameWidth * 16 / 9,
  };
}

export default function CoachStage({ poster, children }: { poster?: ImageSourcePropType | null; children?: React.ReactNode }) {
  const frame = useCoachFrame();
  return (
    // Media never mirrors: keep LTR so web <video> stays centred in Arabic.
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { direction: 'ltr' }]}>
      {poster ? <Image source={poster} style={StyleSheet.absoluteFill} resizeMode="cover" blurRadius={28} /> : null}
      <View style={[StyleSheet.absoluteFill, styles.dim]} />
      <View style={[styles.frame, frame]}>
        {poster ? <Image source={poster} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dim: { backgroundColor: 'rgba(7,11,23,0.55)' },
  frame: {
    position: 'absolute',
    borderRadius: 28,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(244,197,66,0.35)',
    backgroundColor: '#000',
  },
});
