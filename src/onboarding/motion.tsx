/**
 * Onboarding motion kit. Every animation here runs on the UI thread through
 * Reanimated shared values, so the JS thread only sets targets.
 */
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  runOnJS,
  useAnimatedProps,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../theme/ThemeContext';
import { withAlpha } from '../theme/colorUtils';
import { TurnlyText } from '../components/TurnlyText';
import { haptic } from '../utils/haptics';

export const EASE_OUT = Easing.bezier(0.22, 1, 0.36, 1);
const SPRING = { damping: 18, stiffness: 190, mass: 0.9 };

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedPath = Animated.createAnimatedComponent(Path);

/** Fades and rises its children into place after `delay` ms. */
export function RiseIn({
  children,
  delay = 0,
  distance = 18,
  fromX = 0,
  duration = 520,
  style,
  onShown,
}: {
  children: React.ReactNode;
  delay?: number;
  distance?: number;
  fromX?: number;
  duration?: number;
  style?: StyleProp<ViewStyle>;
  onShown?: () => void;
}) {
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = withDelay(delay, withTiming(1, { duration, easing: EASE_OUT }, finished => {
      if (finished && onShown) runOnJS(onShown)();
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const animated = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [
      { translateY: interpolate(progress.value, [0, 1], [distance, 0]) },
      { translateX: interpolate(progress.value, [0, 1], [fromX, 0]) },
    ] as const,
  }));
  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}

/** Progress bar whose fill glides to each new value. */
export function SmoothProgressBar({
  value,
  height = 7,
  color,
  trackColor,
  testID,
  fromZero = false,
  delay = 0,
  rtl = false,
}: {
  value: number;
  height?: number;
  color?: string;
  trackColor?: string;
  testID?: string;
  /** Grow from empty on mount (results screens) instead of starting at the value. */
  fromZero?: boolean;
  delay?: number;
  rtl?: boolean;
}) {
  const { theme } = useAppTheme();
  const [width, setWidth] = useState(0);
  const target = Math.max(0, Math.min(100, value));
  const progress = useSharedValue(fromZero ? 0 : target);
  useEffect(() => {
    progress.value = withDelay(delay, withSpring(target, { damping: 22, stiffness: 140 }));
  }, [delay, progress, target]);
  const fill = useAnimatedStyle(() => ({ width: (width * Math.max(0, progress.value)) / 100 }));
  return (
    <View
      testID={testID}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(target) }}
      onLayout={event => setWidth(event.nativeEvent.layout.width)}
      style={[styles.track, { height, borderRadius: height, backgroundColor: trackColor ?? theme.surfaceSoft }]}
    >
      <Animated.View style={[styles.fill, rtl ? { right: 0 } : { left: 0 }, { borderRadius: height, backgroundColor: color ?? theme.accent }, fill]} />
    </View>
  );
}

/**
 * Single-choice answer card: pops, shows a tick and fires a selection haptic.
 * The parent decides whether to auto-advance.
 */
export function ChoiceCard({
  label,
  icon,
  badge,
  selected,
  onPress,
  isAr,
  disabled,
  testID,
  children,
  pill = false,
}: {
  /** BoldVoice-style fully rounded row (onboarding answer lists). */
  pill?: boolean;
  label?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  badge?: string;
  selected: boolean;
  onPress: () => void;
  isAr: boolean;
  disabled?: boolean;
  testID?: string;
  children?: React.ReactNode;
}) {
  const { theme } = useAppTheme();
  const scale = useSharedValue(1);
  const tick = useSharedValue(selected ? 1 : 0);
  const glow = useSharedValue(selected ? 1 : 0);

  useEffect(() => {
    tick.value = selected ? withSpring(1, { damping: 11, stiffness: 260 }) : withTiming(0, { duration: 140 });
    glow.value = withTiming(selected ? 1 : 0, { duration: 220 });
  }, [glow, selected, tick]);

  const cardStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const tickStyle = useAnimatedStyle(() => ({
    opacity: tick.value,
    transform: [{ scale: interpolate(tick.value, [0, 1], [0.3, 1]) }],
  }));
  const glowStyle = useAnimatedStyle(() => ({ opacity: glow.value }));

  const press = () => {
    if (disabled) return;
    haptic.select();
    scale.value = withSequence(
      withTiming(0.965, { duration: 90 }),
      withSpring(1.025, { damping: 9, stiffness: 320 }),
      withSpring(1, SPRING),
    );
    onPress();
  };

  return (
    <Animated.View style={cardStyle}>
      <Pressable
        testID={testID}
        accessibilityRole="radio"
        accessibilityState={{ checked: selected, disabled }}
        aria-checked={selected}
        accessibilityLabel={label}
        onPress={press}
        disabled={disabled}
        style={[
          styles.choice,
          pill && styles.choicePill,
          isAr && styles.rowRtl,
          { backgroundColor: theme.surface, borderColor: selected ? theme.accent : theme.border },
        ]}
      >
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, styles.choiceGlow, pill && styles.choicePill, { backgroundColor: withAlpha(theme.accent, 0.16) }, glowStyle]}
        />
        {icon || badge ? (
          <View style={[styles.choiceIcon, { backgroundColor: selected ? theme.accent : theme.surfaceSoft, borderColor: selected ? theme.accent : theme.border }]}>
            {icon ? <Ionicons name={icon} size={19} color={selected ? theme.primaryInk : theme.muted} /> : null}
            {badge ? <TurnlyText style={{ color: selected ? theme.primaryInk : theme.muted, fontWeight: '700' }}>{badge}</TurnlyText> : null}
          </View>
        ) : null}
        <View style={styles.choiceBody}>
          {children ?? (
            <TurnlyText style={[styles.choiceLabel, { color: selected ? theme.accent : theme.text }, isAr && styles.textRtl]}>
              {label}
            </TurnlyText>
          )}
        </View>
        <Animated.View style={[styles.tick, { backgroundColor: theme.accent }, tickStyle]}>
          <Ionicons name="checkmark" size={15} color={theme.primaryInk} />
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

/** Circular progress ring that fills from 0 to 100 over `duration` ms and reports the live percentage. */
export function ProgressRing({
  size = 168,
  stroke = 12,
  duration = 6400,
  onPercent,
  onDone,
  children,
}: {
  size?: number;
  stroke?: number;
  duration?: number;
  onPercent?: (value: number) => void;
  onDone?: () => void;
  children?: React.ReactNode;
}) {
  const { theme } = useAppTheme();
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = useSharedValue(0);

  useEffect(() => {
    // Eased but not linear: quick start, a thoughtful middle, then a confident finish.
    progress.value = withTiming(1, { duration, easing: Easing.bezier(0.33, 0.06, 0.2, 1) }, finished => {
      if (finished && onDone) runOnJS(onDone)();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useAnimatedReaction(
    () => Math.round(progress.value * 100),
    (value, previous) => {
      if (value !== previous && onPercent) runOnJS(onPercent)(value);
    },
  );

  const ringProps = useAnimatedProps(() => ({ strokeDashoffset: circumference * (1 - progress.value) }));

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Defs>
          <SvgGradient id="ringGradient" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={theme.goldLight} />
            <Stop offset="1" stopColor={theme.accent} />
          </SvgGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={radius} stroke={theme.surfaceSoft} strokeWidth={stroke} fill="none" />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="url(#ringGradient)"
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          animatedProps={ringProps}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      {children}
    </View>
  );
}

/** Checklist row that turns from pending to done with a spring tick. */
export function ChecklistRow({ label, done, active, isAr }: { label: string; done: boolean; active: boolean; isAr: boolean }) {
  const { theme } = useAppTheme();
  const value = useSharedValue(done ? 1 : 0);
  const pulse = useSharedValue(0);
  useEffect(() => {
    value.value = done ? withSpring(1, { damping: 12, stiffness: 240 }) : withTiming(0, { duration: 120 });
  }, [done, value]);
  useEffect(() => {
    pulse.value = active && !done ? withSequence(withTiming(1, { duration: 500 }), withTiming(0.35, { duration: 500 }), withTiming(1, { duration: 500 }), withTiming(0.35, { duration: 500 })) : withTiming(0, { duration: 160 });
  }, [active, done, pulse]);
  const tickStyle = useAnimatedStyle(() => ({ opacity: value.value, transform: [{ scale: interpolate(value.value, [0, 1], [0.2, 1]) }] }));
  const dotStyle = useAnimatedStyle(() => ({ opacity: 1 - value.value, transform: [{ scale: interpolate(pulse.value, [0, 1], [0.85, 1.15]) }] }));
  const textStyle = useAnimatedStyle(() => ({ opacity: interpolate(value.value, [0, 1], [active ? 0.92 : 0.5, 1]) }));
  return (
    <View style={[styles.checkRow, isAr && styles.rowRtl]}>
      <View style={[styles.checkBox, { borderColor: done ? theme.accent : theme.border }]}>
        <Animated.View style={[styles.checkDot, { backgroundColor: withAlpha(theme.accent, 0.5) }, dotStyle]} />
        <Animated.View style={[StyleSheet.absoluteFill, styles.checkFill, { backgroundColor: theme.accent }, tickStyle]}>
          <Ionicons name="checkmark" size={14} color={theme.primaryInk} />
        </Animated.View>
      </View>
      <Animated.View style={[{ flex: 1 }, textStyle]}>
        <TurnlyText style={[styles.checkLabel, { color: theme.text }, isAr && styles.textRtl]}>{label}</TurnlyText>
      </Animated.View>
    </View>
  );
}

/**
 * Four-week projection chart. The line draws itself, the area fades in and the
 * end marker pops once the line arrives.
 */
export function ProjectionChart({
  points,
  labels,
  width,
  height = 150,
  delay = 300,
  startLabel,
  endLabel,
  isAr,
}: {
  points: number[];
  labels: string[];
  width: number;
  height?: number;
  delay?: number;
  startLabel: string;
  endLabel: string;
  isAr: boolean;
}) {
  const { theme } = useAppTheme();
  const padX = 14;
  const padTop = 30;
  const padBottom = 8;
  const innerW = Math.max(1, width - padX * 2);
  const innerH = height - padTop - padBottom;
  const ordered = isAr ? [...points].reverse() : points;
  const coords = ordered.map((point, index) => ({
    x: padX + (innerW * index) / Math.max(1, ordered.length - 1),
    y: padTop + innerH * (1 - Math.max(0, Math.min(1, point))),
  }));
  let line = `M ${coords[0].x} ${coords[0].y}`;
  for (let index = 1; index < coords.length; index += 1) {
    const prev = coords[index - 1];
    const next = coords[index];
    const mid = (next.x - prev.x) / 2;
    line += ` C ${prev.x + mid} ${prev.y} ${next.x - mid} ${next.y} ${next.x} ${next.y}`;
  }
  const area = `${line} L ${coords[coords.length - 1].x} ${height} L ${coords[0].x} ${height} Z`;
  const length = innerW * 1.6 + innerH;
  const draw = useSharedValue(0);
  const marker = useSharedValue(0);

  useEffect(() => {
    draw.value = withDelay(delay, withTiming(1, { duration: 1500, easing: EASE_OUT }));
    marker.value = withDelay(delay + 1300, withSpring(1, { damping: 10, stiffness: 220 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const lineProps = useAnimatedProps(() => ({ strokeDashoffset: length * (1 - draw.value) }));
  const areaProps = useAnimatedProps(() => ({ opacity: draw.value * 0.9 }));
  const end = isAr ? coords[0] : coords[coords.length - 1];
  const start = isAr ? coords[coords.length - 1] : coords[0];
  const markerStyle = useAnimatedStyle(() => ({ opacity: marker.value, transform: [{ scale: marker.value }] }));
  const tagStyle = useAnimatedStyle(() => ({ opacity: marker.value, transform: [{ translateY: interpolate(marker.value, [0, 1], [6, 0]) }] }));

  return (
    <View>
      <View style={{ width, height }}>
        <Svg width={width} height={height}>
          <Defs>
            <SvgGradient id="chartArea" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={theme.accent} stopOpacity={0.34} />
              <Stop offset="1" stopColor={theme.accent} stopOpacity={0} />
            </SvgGradient>
            <SvgGradient id="chartLine" x1={isAr ? '1' : '0'} y1="0" x2={isAr ? '0' : '1'} y2="0">
              <Stop offset="0" stopColor={theme.muted} />
              <Stop offset="1" stopColor={theme.accent} />
            </SvgGradient>
          </Defs>
          {[0.25, 0.5, 0.75].map(fraction => (
            <Path key={fraction} d={`M ${padX} ${padTop + innerH * fraction} H ${width - padX}`} stroke={withAlpha(theme.text, 0.07)} strokeWidth={1} />
          ))}
          <AnimatedPath d={area} fill="url(#chartArea)" animatedProps={areaProps} />
          <AnimatedPath
            d={line}
            stroke="url(#chartLine)"
            strokeWidth={4}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={`${length} ${length}`}
            animatedProps={lineProps}
          />
          <Circle cx={start.x} cy={start.y} r={5} fill={theme.surface} stroke={theme.muted} strokeWidth={2} />
        </Svg>
        <TurnlyText style={[styles.chartTag, { left: Math.max(0, Math.min(width - 96, start.x - 48)), top: Math.min(height - 18, start.y + 10), color: theme.muted }]}>
          {startLabel}
        </TurnlyText>
        <Animated.View style={[styles.chartMarker, { left: end.x - 11, top: end.y - 11, backgroundColor: theme.accent, borderColor: theme.bg }, markerStyle]} />
        <Animated.View style={[styles.chartEndTag, { left: Math.max(0, Math.min(width - 120, end.x - 60)), top: Math.max(0, end.y - 40), backgroundColor: theme.accent }, tagStyle]}>
          <TurnlyText style={[styles.chartEndText, { color: theme.primaryInk }]}>{endLabel}</TurnlyText>
        </Animated.View>
      </View>
      {/* Each label sits under its own point, so the axis can never drift from the line in either direction. */}
      <View style={styles.chartLabels}>
        {(isAr ? [...labels].reverse() : labels).map((label, index) => (
          <TurnlyText
            key={label}
            style={[styles.chartLabel, { color: theme.muted, left: Math.max(0, Math.min(width - 48, (coords[index]?.x ?? 0) - 24)) }]}
          >
            {label}
          </TurnlyText>
        ))}
      </View>
    </View>
  );
}

/** A soft scale-in pop used for celebration badges and big numbers. */
export function PopIn({ children, delay = 0, style }: { children: React.ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) {
  const value = useSharedValue(0);
  useEffect(() => {
    value.value = withDelay(delay, withSpring(1, { damping: 9, stiffness: 180 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const animated = useAnimatedStyle(() => ({ opacity: Math.min(1, value.value * 1.4), transform: [{ scale: interpolate(value.value, [0, 1], [0.4, 1]) }] }));
  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}

/** Gentle repeating halo behind celebration icons. */
export function Halo({ size, color, delay = 0 }: { size: number; color: string; delay?: number }) {
  const value = useSharedValue(0);
  useEffect(() => {
    value.value = withDelay(delay, withSequence(
      withTiming(1, { duration: 1100, easing: EASE_OUT }),
      withTiming(0, { duration: 0 }),
      withTiming(1, { duration: 1100, easing: EASE_OUT }),
    ));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const animated = useAnimatedStyle(() => ({
    opacity: interpolate(value.value, [0, 0.2, 1], [0, 0.55, 0]),
    transform: [{ scale: interpolate(value.value, [0, 1], [0.6, 1.6]) }],
  }));
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size, borderRadius: size / 2, borderWidth: 2, borderColor: color }, animated]} />;
}

const styles = StyleSheet.create({
  track: { width: '100%', overflow: 'hidden' },
  fill: { position: 'absolute', top: 0, bottom: 0 },
  rowRtl: {},
  textRtl: { textAlign: 'right', writingDirection: 'rtl' },
  choice: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    borderRadius: 18,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    paddingVertical: 12,
    overflow: 'hidden',
  },
  choiceGlow: { borderRadius: 18 },
  choicePill: { borderRadius: 999, minHeight: 58, paddingHorizontal: 18 },
  choiceIcon: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  choiceBody: { flex: 1 },
  choiceLabel: { fontSize: 16, lineHeight: 23, fontWeight: '600' },
  tick: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 30 },
  checkBox: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  checkDot: { width: 8, height: 8, borderRadius: 4 },
  checkFill: { alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  checkLabel: { fontSize: 15, lineHeight: 22 },
  chartTag: { position: 'absolute', width: 96, fontSize: 11, textAlign: 'center' },
  chartMarker: { position: 'absolute', width: 22, height: 22, borderRadius: 11, borderWidth: 4 },
  chartEndTag: { position: 'absolute', width: 120, borderRadius: 999, paddingVertical: 5, alignItems: 'center' },
  chartEndText: { fontSize: 12, fontWeight: '700' },
  chartLabels: { height: 18, marginTop: 6 },
  chartLabel: { position: 'absolute', width: 48, fontSize: 11, textAlign: 'center' },
});
