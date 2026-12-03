import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TurnlyText as Text } from '../../src/components/TurnlyText';
import { TurnlyTouchableOpacity as TouchableOpacity } from '../../src/components/TurnlyTouchable';
import { useT } from '../../src/config/LanguageContext';
import { useAppTheme } from '../../src/theme/ThemeContext';
import { AVATARS, BADGES, TIERS, type BadgeTier } from '../../src/learning/khan/mastery';
import { useKhan } from '../../src/learning/khan/useKhan';
import { ScreenHeader, styles as ui } from '../../src/learning/khan/KhanUI';
import LevelBanner from '../../src/learning/khan/LevelBanner';

/** Level, energy points, weekly streak, the 5-tier badge collection and avatars. */
export default function AchievementsScreen() {
  const { theme } = useAppTheme();
  const { isAr } = useT();
  const khan = useKhan();
  const earned = new Set(khan.earnedBadges);
  const avatar = AVATARS.find(candidate => candidate.id === khan.state.avatarId) ?? AVATARS[0];

  return (
    <View style={[s.root, { backgroundColor: theme.bg }]}>
      <ScreenHeader isAr={isAr} title={isAr ? 'الإنجازات' : 'Achievements'} />
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <LevelBanner />

        <View style={s.statsRow}>
          <View style={[s.stat, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Ionicons name="flash" size={20} color={theme.gold} />
            <Text style={[s.statValue, { color: theme.text }]}>{khan.energy}</Text>
            <Text style={[s.statLabel, { color: theme.muted }]}>{isAr ? 'نقاط طاقة' : 'Energy points'}</Text>
          </View>
          <View style={[s.stat, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Ionicons name="calendar" size={20} color={theme.coral} />
            <Text style={[s.statValue, { color: theme.text }]}>{khan.weekStreak}</Text>
            <Text style={[s.statLabel, { color: theme.muted }]}>{isAr ? 'أسابيع متتالية' : 'Week streak'}</Text>
          </View>
          <View style={[s.stat, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Ionicons name="ribbon" size={20} color={theme.accent} />
            <Text style={[s.statValue, { color: theme.text }]}>{earned.size}/{BADGES.length}</Text>
            <Text style={[s.statLabel, { color: theme.muted }]}>{isAr ? 'شارات' : 'Badges'}</Text>
          </View>
        </View>

        <Text style={[s.section, { color: theme.text }, isAr && ui.rtl]}>{isAr ? 'الشارات' : 'Badges'}</Text>
        {([1, 2, 3, 4, 5] as BadgeTier[]).map(tier => (
          <View key={tier} testID={`badges-tier-${tier}`} style={[s.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={s.tierHead}>
              <Ionicons name={TIERS[tier].icon as never} size={18} color={TIERS[tier].color} />
              <Text style={[s.tierTitle, { color: theme.text }]}>{isAr ? `شارات ${TIERS[tier].ar}` : `${TIERS[tier].en} badges`}</Text>
            </View>
            {BADGES.filter(badge => badge.tier === tier).map(badge => {
              const has = earned.has(badge.id);
              return (
                <View key={badge.id} style={s.badgeRow}>
                  <View style={[s.badgeIcon, { backgroundColor: has ? TIERS[tier].color : theme.surfaceSoft }]}>
                    <Ionicons name={(has ? TIERS[tier].icon : 'lock-closed') as never} size={18} color={has ? '#0B1020' : theme.muted} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[s.badgeTitle, { color: has ? theme.text : theme.muted }, isAr && ui.rtl]}>{isAr ? badge.ar : badge.en}</Text>
                    <Text style={[s.badgeDetail, { color: theme.muted }, isAr && ui.rtl]}>{isAr ? badge.detailAr : badge.detailEn}</Text>
                  </View>
                  {has ? <Ionicons name="checkmark-circle" size={20} color={theme.accent} /> : null}
                </View>
              );
            })}
          </View>
        ))}

        <Text style={[s.section, { color: theme.text }, isAr && ui.rtl]}>{isAr ? 'الأفاتار' : 'Avatars'}</Text>
        <Text style={[s.badgeDetail, { color: theme.muted }, isAr && ui.rtl]}>
          {isAr ? `أفاتارك الحالي: ${avatar.ar}. افتح أفاتارات جديدة بجمع نقاط الطاقة.` : `Current avatar: ${avatar.en}. Unlock more by earning energy points.`}
        </Text>
        <View style={s.avatars}>
          {AVATARS.map(candidate => {
            const unlocked = khan.energy >= candidate.unlockAt;
            const selected = candidate.id === avatar.id;
            return (
              <TouchableOpacity key={candidate.id} testID={`avatar-${candidate.id}`} disabled={!unlocked}
                onPress={() => void khan.setAvatar(candidate.id)}
                accessibilityLabel={isAr ? candidate.ar : candidate.en}
                style={[s.avatarCell, { backgroundColor: theme.surface, borderColor: selected ? theme.accent : theme.border }]}>
                <View style={[s.avatar, { backgroundColor: unlocked ? candidate.color : theme.surfaceSoft }]}>
                  <Ionicons name={(unlocked ? candidate.icon : 'lock-closed') as never} size={24} color={unlocked ? '#0B1020' : theme.muted} />
                </View>
                <Text style={[s.avatarLabel, { color: theme.text }]}>{isAr ? candidate.ar : candidate.en}</Text>
                {!unlocked ? <Text style={[s.avatarLock, { color: theme.muted }]}>{candidate.unlockAt} ⚡</Text> : null}
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 48, gap: 12 },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 14, borderWidth: 1, borderRadius: 20, padding: 16 },
  bannerTitle: { fontSize: 18, fontWeight: '800' },
  statsRow: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, borderWidth: 1, borderRadius: 18, padding: 12, alignItems: 'center', gap: 4 },
  statValue: { fontSize: 20, fontWeight: '800' },
  statLabel: { fontSize: 11, textAlign: 'center' },
  section: { fontSize: 19, fontWeight: '800', marginTop: 6 },
  card: { borderWidth: 1, borderRadius: 20, padding: 14, gap: 8 },
  tierHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tierTitle: { fontSize: 15, fontWeight: '800' },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 },
  badgeIcon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  badgeTitle: { fontSize: 14, fontWeight: '700' },
  badgeDetail: { fontSize: 12 },
  avatars: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  avatarCell: { width: '22%', flexGrow: 1, borderWidth: 2, borderRadius: 18, paddingVertical: 10, alignItems: 'center', gap: 4 },
  avatar: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  avatarLabel: { fontSize: 11, fontWeight: '700' },
  avatarLock: { fontSize: 10 },
});
