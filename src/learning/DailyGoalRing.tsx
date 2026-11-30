import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, StyleSheet, View } from 'react-native';
import { TurnlyText } from '../components/TurnlyText';
import type { AppTheme } from '../theme/themes';

export type DailyGoalRingProps = {
  value: number;
  goalLabel: string;
  progressLabel: string;
  theme: AppTheme;
  isAr: boolean;
};

const DOT_COUNT = 40;
const RING_SIZE = 104;
const DOT_SIZE = 5.5;
const DOT_RADIUS = 45;

export function DailyGoalRing({
  value,
  goalLabel,
  progressLabel,
  theme,
  isAr,
}: DailyGoalRingProps) {
  const progress = Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 0;
  const animatedProgress = useRef(new Animated.Value(0)).current;
  const [reduceMotion, setReduceMotion] = useState<boolean | null>(null);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted) setReduceMotion(enabled);
      })
      .catch(() => {
        if (mounted) setReduceMotion(false);
      });

    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    if (reduceMotion === null) return;
    animatedProgress.stopAnimation();
    if (reduceMotion) {
      animatedProgress.setValue(progress);
      return;
    }
    const animation = Animated.timing(animatedProgress, {
      toValue: progress,
      duration: 720,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [animatedProgress, progress, reduceMotion]);

  const dots = useMemo(
    () =>
      Array.from({ length: DOT_COUNT }, (_, index) => {
        const angle = -Math.PI / 2 + (isAr ? -1 : 1) * (index / DOT_COUNT) * Math.PI * 2;
        const center = RING_SIZE / 2;
        const threshold = ((index + 1) / DOT_COUNT) * 100;
        const opacity = animatedProgress.interpolate({
          inputRange: [Math.max(0, threshold - 2.5), threshold],
          outputRange: [0.2, 1],
          extrapolate: 'clamp',
        });
        return (
          <Animated.View
            key={index}
            style={[
              styles.dot,
              {
                left: center + Math.cos(angle) * DOT_RADIUS - DOT_SIZE / 2,
                top: center + Math.sin(angle) * DOT_RADIUS - DOT_SIZE / 2,
                backgroundColor: theme.gold,
                opacity,
              },
            ]}
          />
        );
      }),
    [animatedProgress, isAr, theme.gold],
  );

  const accessibleLabel = isAr
    ? `${goalLabel}، ${progressLabel}، ${Math.round(progress)}٪`
    : `${goalLabel}, ${progressLabel}, ${Math.round(progress)}%`;

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibleLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(progress) }}
      style={[styles.container, isAr && styles.rowRtl]}
    >
      <View style={styles.ring}>
        <View
          pointerEvents="none"
          style={[
            styles.track,
            { borderColor: theme.border, backgroundColor: theme.surface },
          ]}
        />
        {dots}
        <View style={[styles.center, { backgroundColor: theme.surface }]}>
          <TurnlyText
            style={[styles.value, { color: theme.text }]}
            accessibilityElementsHidden
            importantForAccessibility="no"
          >
            {`${Math.round(progress)}%`}
          </TurnlyText>
        </View>
      </View>

      <View style={[styles.labels, isAr && styles.labelsRtl]}>
        <TurnlyText
          variant="heading"
          style={[styles.goal, { color: theme.text }, isAr && styles.textRtl]}
          numberOfLines={2}
        >
          {goalLabel}
        </TurnlyText>
        <TurnlyText
          style={[styles.progressLabel, { color: theme.muted }, isAr && styles.textRtl]}
          numberOfLines={2}
        >
          {progressLabel}
        </TurnlyText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignSelf: 'stretch',
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 4,
  },
  rowRtl: {
    flexDirection: 'row-reverse',
  },
  ring: {
    width: RING_SIZE,
    height: RING_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  track: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 1,
    borderRadius: RING_SIZE / 2,
  },
  dot: {
    position: 'absolute',
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
  },
  center: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: {
    fontSize: 23,
    lineHeight: 29,
    fontVariant: ['lining-nums', 'tabular-nums'],
  },
  labels: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  labelsRtl: {
    alignItems: 'flex-end',
  },
  goal: {
    fontSize: 20,
    lineHeight: 25,
  },
  progressLabel: {
    fontSize: 14,
    lineHeight: 20,
  },
  textRtl: {
    textAlign: 'right',
  },
});
