import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TurnlyText as Text } from '../../components/TurnlyText';
import { TurnlyTouchableOpacity as TouchableOpacity } from '../../components/TurnlyTouchable';
import { useT } from '../../config/LanguageContext';
import { useAppTheme } from '../../theme/ThemeContext';
import { withAlpha } from '../../theme/colorUtils';
import { AVATARS } from './mastery';
import { useKhan } from './useKhan';
import { ProgressLine, styles as ui } from './KhanUI';

/** Level banner: current level, avatar and energy needed for the next level. */
export default function LevelBanner({ onPress }: { onPress?: () => void }) {
  const { theme } = useAppTheme();
  const { isAr } = useT();
  const khan = useKhan();
  const avatar = AVATARS.find(candidate => candidate.id === khan.state.avatarId) ?? AVATARS[0];
  const remaining = khan.level.next - khan.energy;
  const body = (
    <View testID="level-banner" style={[s.banner, { backgroundColor: withAlpha(theme.accent, 0.12), borderColor: withAlpha(theme.accent, 0.35) }]}>
      <View style={[s.avatar, { backgroundColor: avatar.color }]}>
        <Ionicons name={avatar.icon as never} size={24} color="#0B1020" />
      </View>
      <View style={{ flex: 1, gap: 6 }}>
        <Text style={[s.bannerTitle, { color: theme.text }, isAr && ui.rtl]}>{isAr ? `المستوى ${khan.level.level}` : `Level ${khan.level.level}`}</Text>
        <ProgressLine value={khan.level.progress} height={7} />
        <Text style={[s.badgeDetail, { color: theme.muted }, isAr && ui.rtl]}>
          {isAr ? `${remaining} نقطة طاقة للمستوى ${khan.level.level + 1}` : `${remaining} energy points to level ${khan.level.level + 1}`}
        </Text>
      </View>
    </View>
  );
  return onPress ? <TouchableOpacity activeOpacity={0.85} onPress={onPress}>{body}</TouchableOpacity> : body;
}

const s = StyleSheet.create({
  banner: { flexDirection: 'row', alignItems: 'center', gap: 14, borderWidth: 1, borderRadius: 20, padding: 16 },
  bannerTitle: { fontSize: 18, fontWeight: '800' },
  badgeDetail: { fontSize: 12 },
  avatar: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
});
