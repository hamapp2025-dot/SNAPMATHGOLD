import React from 'react';
import { Image, StyleSheet, View, type ImageStyle, type StyleProp } from 'react-native';
import { useAppTheme } from '../theme/ThemeContext';
import { TEACHER_AVATAR } from './teacherMediaConfig';

export default function TeacherAvatar({
  size = 48,
  style,
}: {
  size?: number;
  style?: StyleProp<ImageStyle>;
}) {
  const { theme } = useAppTheme();
  return (
    <View
      accessibilityLabel="SnapMath teacher"
      style={[
        styles.ring,
        {
          width: size + 4,
          height: size + 4,
          borderRadius: (size + 4) / 2,
          backgroundColor: theme.accent,
        },
      ]}
    >
      <Image
        source={TEACHER_AVATAR}
        resizeMode="cover"
        style={[
          styles.image,
          { width: size, height: size, borderRadius: size / 2 },
          style,
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  ring: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  image: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
});
