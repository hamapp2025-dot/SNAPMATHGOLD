import React, { useEffect } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../theme/ThemeContext';
import { TurnlyText } from '../components/TurnlyText';
import { withAlpha } from '../theme/colorUtils';
import { EASE_OUT, RiseIn } from './motion';
import type { PaywallReview } from '../config/paywallReviews';

type Step = { icon: keyof typeof Ionicons.glyphMap; title: string; detail: string };

/** Vertical trial timeline (Today → reminder → first charge). The connecting line grows step by step. */
export function TrialTimeline({ steps, isAr, delay = 0 }: { steps: Step[]; isAr: boolean; delay?: number }) {
  const { theme } = useAppTheme();
  const grow = useSharedValue(0);
  useEffect(() => {
    grow.value = withDelay(delay + 200, withTiming(1, { duration: 260 * steps.length + 300, easing: EASE_OUT }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const lineStyle = useAnimatedStyle(() => ({ transform: [{ scaleY: grow.value }] }));
  return (
    <View style={styles.timeline}>
      <View style={[styles.lineTrack, isAr ? { right: 17 } : { left: 17 }, { backgroundColor: theme.surfaceSoft }]}>
        <Animated.View style={[styles.lineFill, { backgroundColor: theme.accent }, lineStyle]} />
      </View>
      {steps.map((step, index) => (
        <RiseIn key={step.title} delay={delay + index * 260} distance={10} fromX={isAr ? 12 : -12}>
          <View style={[styles.stepRow, isAr && styles.rowRtl]}>
            <View style={[styles.stepIcon, { backgroundColor: index === 0 ? theme.accent : theme.surface, borderColor: theme.accent }]}>
              <Ionicons name={step.icon} size={17} color={index === 0 ? theme.primaryInk : theme.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <TurnlyText style={[styles.stepTitle, { color: theme.text }, isAr && styles.rtl]}>{step.title}</TurnlyText>
              <TurnlyText style={[styles.stepDetail, { color: theme.muted }, isAr && styles.rtl]}>{step.detail}</TurnlyText>
            </View>
          </View>
        </RiseIn>
      ))}
    </View>
  );
}

/** Feature rows that rise in one after another with a check. */
export function FeatureList({ items, isAr, delay = 0 }: { items: Array<{ icon: keyof typeof Ionicons.glyphMap; text: string }>; isAr: boolean; delay?: number }) {
  const { theme } = useAppTheme();
  return (
    <View style={styles.features}>
      {items.map((item, index) => (
        <RiseIn key={item.text} delay={delay + index * 110} distance={10}>
          <View style={[styles.featureRow, isAr && styles.rowRtl]}>
            <View style={[styles.featureIcon, { backgroundColor: withAlpha(theme.accent, 0.14) }]}>
              <Ionicons name={item.icon} size={16} color={theme.accent} />
            </View>
            <TurnlyText style={[styles.featureText, { color: theme.text }, isAr && styles.rtl]}>{item.text}</TurnlyText>
            <Ionicons name="checkmark" size={16} color={theme.success} />
          </View>
        </RiseIn>
      ))}
    </View>
  );
}

/** Wraps a plan card so it springs when picked. */
export function PlanPop({ selected, children }: { selected: boolean; children: React.ReactNode }) {
  const scale = useSharedValue(1);
  const lift = useSharedValue(selected ? 1 : 0);
  useEffect(() => {
    if (selected) scale.value = withSequence(withTiming(0.97, { duration: 80 }), withSpring(1.02, { damping: 9, stiffness: 300 }), withSpring(1, { damping: 16 }));
    lift.value = withTiming(selected ? 1 : 0, { duration: 220 });
  }, [lift, scale, selected]);
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { translateY: interpolate(lift.value, [0, 1], [0, -2]) }] as const,
  }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

/** Horizontal row of real student reviews. Renders nothing until reviews are supplied. */
export function ReviewsRow({ reviews, isAr }: { reviews: PaywallReview[]; isAr: boolean }) {
  const { theme } = useAppTheme();
  if (reviews.length === 0) return null;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.reviews}>
      {reviews.map((review, index) => (
        <RiseIn key={`${review.name}-${index}`} delay={index * 120} fromX={isAr ? -20 : 20} distance={0}>
          <View style={[styles.review, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={[styles.stars, isAr && styles.rowRtl]}>
              {[1, 2, 3, 4, 5].map(star => (
                <Ionicons key={star} name={star <= review.rating ? 'star' : 'star-outline'} size={13} color={theme.gold} />
              ))}
            </View>
            <TurnlyText style={[styles.reviewText, { color: theme.text }, isAr && styles.rtl]}>{isAr ? review.textAr : review.textEn}</TurnlyText>
            <TurnlyText style={[styles.reviewName, { color: theme.muted }, isAr && styles.rtl]}>{review.name}</TurnlyText>
          </View>
        </RiseIn>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  rowRtl: { flexDirection: 'row-reverse' },
  rtl: { textAlign: 'right', writingDirection: 'rtl' },
  timeline: { gap: 16, paddingVertical: 4 },
  lineTrack: { position: 'absolute', top: 20, bottom: 20, width: 2, borderRadius: 1, overflow: 'hidden' },
  lineFill: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, transformOrigin: 'top' },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepIcon: { width: 36, height: 36, borderRadius: 18, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  stepTitle: { fontSize: 14, fontWeight: '700' },
  stepDetail: { fontSize: 12, lineHeight: 17, marginTop: 1 },
  features: { gap: 9 },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  featureIcon: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  featureText: { flex: 1, fontSize: 14, lineHeight: 20 },
  reviews: { gap: 10, paddingVertical: 2 },
  review: { width: 236, borderWidth: 1, borderRadius: 16, padding: 12, gap: 6 },
  stars: { flexDirection: 'row', gap: 2 },
  reviewText: { fontSize: 13, lineHeight: 19 },
  reviewName: { fontSize: 11, fontWeight: '600' },
});
