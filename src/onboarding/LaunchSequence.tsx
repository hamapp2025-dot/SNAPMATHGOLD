import React, { useEffect, useMemo, useRef } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, LinearGradient as SvgLinearGradient, Path, RadialGradient, Stop, Text as SvgText } from 'react-native-svg';
import LaunchMark, { LAUNCH_BACKGROUND, LAUNCH_MARK_SIZE } from './LaunchMark';
import { markLaunchDone, whenFirstScreenReady } from './launchGate';

/**
 * Cinematic app-open sequence (~2.9s, cold start only — it lives in the root
 * layout, so it mounts once per process).
 *
 * Frame 0 is plain #070B17, identical to the native launch screen, so there is
 * no flash. Then: gold light rays and drifting particles fade in, faint math
 * strokes draw in behind, the gold coin turns in (3D-ish rotateY + scale) with a
 * soft glow, a shine sweeps across the metal, the wordmark is revealed with a
 * moving mask, and the whole composition eases up and dissolves into the
 * first screen. The launch is silent: the first sound is the teacher's voice.
 *
 * After the main timeline the coin keeps breathing and shimmering (nothing is
 * ever still) until the first screen is truly ready (route resolved and its
 * teacher video's first frame loaded), then it crossfades onto it. Tap to skip
 * after 1s; a skip still waits for the first screen so it never shows a stall.
 */

// Timeline (ms)
const T_COIN = 250;
const T_SHINE = 1150;
const T_WORD = 1350;
const T_EXIT = 2400;
const EXIT_MS = 520;
const SKIP_AFTER = 1000;
/** Ambient motion (particles, rays) keeps running for this long, well past any wait. */
const AMBIENT_MS = 12000;
const BREATH_MS = 1300;
const SHIMMER_EVERY_MS = 1500;

const GOLD = '#F4C542';
const GOLD_DEEP = '#E9A92B';
const EASE = Easing.bezier(0.22, 1, 0.36, 1);

type Props = { start: boolean; isAr: boolean; onDone: () => void };

export default function LaunchSequence({ start, isAr, onDone }: Props) {
  const { width, height } = useWindowDimensions();
  const clock = useSharedValue(0); // 0 → 1 over the whole sequence, drives ambient motion
  const ambient = useSharedValue(0); // rays + particles + math strokes
  const coin = useSharedValue(0);
  const shine = useSharedValue(0);
  const word = useSharedValue(0);
  const exit = useSharedValue(0);
  const breath = useSharedValue(0);
  const doneRef = useRef(false);
  const skippableRef = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    onDone();
  };

  const exitingRef = useRef(false);
  const cancelWaitRef = useRef<(() => void) | null>(null);
  const runExit = (duration: number) => {
    if (exitingRef.current) return;
    exitingRef.current = true;
    // The first screen starts (teacher video, timed copy) as the overlay dissolves.
    markLaunchDone();
    exit.value = withTiming(1, { duration, easing: Easing.inOut(Easing.cubic) }, finished => {
      if (finished) runOnJS(finish)();
    });
  };

  useEffect(() => {
    if (!start) return undefined;
    // clock runs 0 → 1 over the main timeline and keeps going while we wait.
    clock.value = withTiming(AMBIENT_MS / (T_EXIT + EXIT_MS), { duration: AMBIENT_MS, easing: Easing.linear });
    ambient.value = withTiming(1, { duration: 1400, easing: EASE });
    coin.value = withDelay(T_COIN, withTiming(1, { duration: 1100, easing: EASE }));
    // First sweep with the reveal, then a soft shimmer that repeats while we wait.
    shine.value = withDelay(T_SHINE, withRepeat(withSequence(
      withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad) }),
      withTiming(0, { duration: 0 }),
      withTiming(0, { duration: SHIMMER_EVERY_MS - 900 }),
    ), -1, false));
    // Gentle breathing once the coin has landed.
    breath.value = withDelay(T_COIN + 1100, withRepeat(withTiming(1, { duration: BREATH_MS, easing: Easing.inOut(Easing.sin) }), -1, true));
    word.value = withDelay(T_WORD, withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) }));
    timers.current.push(
      setTimeout(() => { skippableRef.current = true; }, SKIP_AFTER),
      setTimeout(() => exitWhenReady(EXIT_MS), T_EXIT),
    );
    const pending = timers.current;
    return () => {
      pending.forEach(clearTimeout);
      cancelWaitRef.current?.();
      [clock, ambient, coin, shine, word, breath].forEach(value => cancelAnimation(value));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start]);

  function exitWhenReady(duration: number) {
    cancelWaitRef.current?.();
    cancelWaitRef.current = whenFirstScreenReady(() => runExit(duration));
  }

  const skip = () => {
    if (!skippableRef.current || doneRef.current) return;
    skippableRef.current = false;
    timers.current.forEach(clearTimeout);
    exitWhenReady(300);
  };

  // Whole composition: eases up, grows a touch and dissolves.
  const rootStyle = useAnimatedStyle(() => ({ opacity: 1 - exit.value }));
  const stageStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -36 * exit.value }, { scale: 1 + 0.06 * exit.value }] as const,
  }));

  const coinStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, coin.value * 1.8),
    transform: [
      { perspective: 800 },
      { scale: (0.72 + 0.28 * coin.value) * (1 + 0.035 * breath.value) },
      { rotateY: `${(1 - coin.value) * -70}deg` },
    ] as const,
  }));
  const haloStyle = useAnimatedStyle(() => ({
    opacity: 0.75 * coin.value + 0.15 * breath.value * coin.value + 0.2 * Math.sin(Math.PI * shine.value),
    transform: [{ scale: 0.6 + 0.4 * coin.value + 0.05 * breath.value + 0.05 * Math.sin(Math.PI * shine.value) }] as const,
  }));
  const shineStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -LAUNCH_MARK_SIZE * 1.4 + LAUNCH_MARK_SIZE * 2.8 * shine.value }, { rotate: '20deg' }] as const,
    opacity: shine.value > 0 && shine.value < 1 ? 1 : 0,
  }));

  const wordBox = Math.min(width - 48, 340);
  const maskStyle = useAnimatedStyle(() => ({ width: wordBox * word.value }));
  const wordStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, word.value * 1.6),
    transform: [{ translateY: 8 * (1 - word.value) }] as const,
  }));
  const lineStyle = useAnimatedStyle(() => ({
    opacity: word.value * 0.7,
    transform: [{ scaleX: word.value }] as const,
  }));

  const particles = useMemo(() => makeParticles(18, width, height), [width, height]);

  return (
    <Animated.View testID="app-launch-overlay" style={[styles.root, rootStyle]}>
      <Pressable
        testID="app-launch-skip"
        accessibilityRole="button"
        accessibilityLabel={isAr ? 'تخطي' : 'Skip'}
        onPress={skip}
        style={StyleSheet.absoluteFill}
      >
        <Animated.View style={[StyleSheet.absoluteFill, stageStyle]}>
          <LightRays progress={ambient} clock={clock} width={width} height={height} />
          <MathStrokes progress={ambient} width={width} height={height} />
          {particles.map(p => <Particle key={p.id} p={p} clock={clock} ambient={ambient} />)}

          <View style={styles.center} pointerEvents="none">
            <View style={styles.column}>
            <View style={styles.coinSlot}>
            <Animated.View style={[styles.halo, haloStyle]}>
              <Svg width={HALO} height={HALO}>
                <Defs>
                  <RadialGradient id="launchHalo" cx="50%" cy="50%" r="50%">
                    <Stop offset="0" stopColor={GOLD} stopOpacity="0.5" />
                    <Stop offset="0.4" stopColor={GOLD_DEEP} stopOpacity="0.18" />
                    <Stop offset="1" stopColor={GOLD_DEEP} stopOpacity="0" />
                  </RadialGradient>
                </Defs>
                <Circle cx={HALO / 2} cy={HALO / 2} r={HALO / 2} fill="url(#launchHalo)" />
              </Svg>
            </Animated.View>

            <Animated.View style={[styles.coin, coinStyle]}>
              <LaunchMark />
              <View style={styles.coinClip}>
                <Animated.View style={[styles.shine, shineStyle]}>
                  <LinearGradient
                    start={{ x: 0, y: 0.5 }}
                    end={{ x: 1, y: 0.5 }}
                    colors={['rgba(255,255,255,0)', 'rgba(255,250,225,0.75)', 'rgba(255,255,255,0)']}
                    style={StyleSheet.absoluteFill}
                  />
                </Animated.View>
              </View>
            </Animated.View>
            </View>

            <View style={[styles.wordBox, { width: wordBox }]}>
              <Animated.View style={[styles.mask, maskStyle, isAr ? { right: 0 } : { left: 0 }]}>
                <Animated.View style={[{ width: wordBox, position: 'absolute', top: 0 }, isAr ? { right: 0 } : { left: 0 }, wordStyle]}>
                  <Text
                    style={[styles.word, isAr ? styles.wordAr : styles.wordEn]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {isAr ? 'سناب ماث أكاديمي' : 'SnapMath Academy'}
                  </Text>
                </Animated.View>
              </Animated.View>
            </View>
            <Animated.View style={[styles.rule, lineStyle]} />
            </View>
          </View>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

const HALO = 380;

/**
 * Soft gold light beams fanning down from a point above the top of the
 * screen. Each beam is a wide faint wedge with a narrower, brighter core, so
 * the edges read soft. The whole fan turns very slowly about its source.
 */
function LightRays({ progress, clock, width, height }: { progress: SharedValue<number>; clock: SharedValue<number>; width: number; height: number }) {
  const size = height * 1.25;
  const cx = size / 2;
  const top = -height * 0.18;
  const beams = [
    { angle: -26, spread: 7, alpha: 0.5 },
    { angle: -8, spread: 10, alpha: 0.75 },
    { angle: 12, spread: 6, alpha: 0.55 },
    { angle: 30, spread: 8, alpha: 0.4 },
  ];
  const wedge = (angle: number, spread: number) => {
    const rad = (deg: number) => ((deg + 90) * Math.PI) / 180;
    const l = size;
    const x1 = cx + Math.cos(rad(angle - spread)) * l;
    const y1 = Math.sin(rad(angle - spread)) * l;
    const x2 = cx + Math.cos(rad(angle + spread)) * l;
    const y2 = Math.sin(rad(angle + spread)) * l;
    return `M ${cx} 0 L ${x1} ${y1} L ${x2} ${y2} Z`;
  };
  const style = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [
      { translateY: -size / 2 },
      { rotate: `${-3 * Math.cos(clock.value * Math.PI)}deg` },
      { translateY: size / 2 },
    ] as const,
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: 'absolute', top, left: width / 2 - size / 2, width: size, height: size }, style]}
    >
      <Svg width={size} height={size}>
        <Defs>
          <SvgLinearGradient id="beam" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={GOLD} stopOpacity="0.2" />
            <Stop offset="0.45" stopColor={GOLD} stopOpacity="0.06" />
            <Stop offset="0.7" stopColor={GOLD} stopOpacity="0" />
          </SvgLinearGradient>
        </Defs>
        {beams.map(beam => (
          <React.Fragment key={beam.angle}>
            <Path d={wedge(beam.angle, beam.spread)} fill="url(#beam)" opacity={beam.alpha * 0.45} />
            <Path d={wedge(beam.angle, beam.spread * 0.45)} fill="url(#beam)" opacity={beam.alpha} />
          </React.Fragment>
        ))}
      </Svg>
    </Animated.View>
  );
}

type ParticleSpec = { id: number; x: number; y: number; size: number; rise: number; sway: number; phase: number; alpha: number };

function makeParticles(count: number, width: number, height: number): ParticleSpec[] {
  // Deterministic pseudo-random layout so every launch looks composed, not noisy.
  let seed = 7;
  const rand = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  return Array.from({ length: count }, (_, id) => ({
    id,
    x: rand() * width,
    y: height * (0.2 + rand() * 0.75),
    size: 2 + rand() * 3.5,
    rise: 40 + rand() * 90,
    sway: (rand() - 0.5) * 30,
    phase: rand() * Math.PI * 2,
    alpha: 0.35 + rand() * 0.5,
  }));
}

function Particle({ p, clock, ambient }: { p: ParticleSpec; clock: SharedValue<number>; ambient: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const t = clock.value;
    const twinkle = 0.55 + 0.45 * Math.sin(p.phase + t * 14);
    return {
      opacity: p.alpha * twinkle * ambient.value,
      transform: [
        { translateX: p.x + Math.sin(p.phase + t * 4) * p.sway * 0.5 },
        { translateY: p.y - p.rise * t },
      ] as const,
    };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.particle, { width: p.size, height: p.size, borderRadius: p.size / 2 }, style]}
    />
  );
}

/**
 * Faint integral / curve strokes behind the coin. They "draw in" through a
 * widening mask, which runs identically on iOS, Android and web.
 */
function MathStrokes({ progress, width, height }: { progress: SharedValue<number>; width: number; height: number }) {
  const maskStyle = useAnimatedStyle(() => ({ width: width * Math.min(1, progress.value * 1.1) }));
  const fadeStyle = useAnimatedStyle(() => ({ opacity: progress.value }));
  const h = height;
  const w = width;
  return (
    <Animated.View pointerEvents="none" style={[styles.strokeMask, maskStyle]}>
      <Animated.View style={[{ width: w, height: h }, fadeStyle]}>
        <Svg width={w} height={h}>
          {/* Sine-like curve across the lower third */}
          <Path
            d={`M -10 ${h * 0.72} C ${w * 0.2} ${h * 0.62}, ${w * 0.35} ${h * 0.82}, ${w * 0.55} ${h * 0.72} S ${w * 0.9} ${h * 0.62}, ${w + 10} ${h * 0.7}`}
            stroke={GOLD}
            strokeOpacity={0.12}
            strokeWidth={1.4}
            fill="none"
          />
          {/* Large integral sign, top-left */}
          <Path
            d={`M ${w * 0.2} ${h * 0.12} c -14 -10 -30 0 -30 22 l -4 120 c 0 22 -16 32 -30 22`}
            stroke={GOLD}
            strokeOpacity={0.14}
            strokeWidth={2}
            fill="none"
            strokeLinecap="round"
          />
          {/* Parabola, top-right */}
          <Path
            d={`M ${w * 0.66} ${h * 0.12} Q ${w * 0.8} ${h * 0.34} ${w * 0.94} ${h * 0.12}`}
            stroke={GOLD}
            strokeOpacity={0.1}
            strokeWidth={1.2}
            fill="none"
          />
          <SvgText x={w * 0.08} y={h * 0.88} fill={GOLD} fillOpacity={0.1} fontSize={18} fontStyle="italic">
            f(x) = x² + 2x
          </SvgText>
          <SvgText x={w * 0.62} y={h * 0.3} fill={GOLD} fillOpacity={0.09} fontSize={16} fontStyle="italic">
            ∑ n = ∞
          </SvgText>
          <SvgText x={w * 0.64} y={h * 0.93} fill={GOLD} fillOpacity={0.08} fontSize={15} fontStyle="italic">
            dy/dx
          </SvgText>
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { ...StyleSheet.absoluteFillObject, zIndex: 1000, backgroundColor: LAUNCH_BACKGROUND, overflow: 'hidden' },
  strokeMask: { position: 'absolute', top: 0, left: 0, bottom: 0, overflow: 'hidden' },
  particle: {
    position: 'absolute',
    top: 0,
    left: 0,
    backgroundColor: '#FFE7A3',
  },
  center: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  // The coin sits slightly above centre; the wordmark hangs below it.
  column: { alignItems: 'center', transform: [{ translateY: 10 }] },
  coinSlot: { width: LAUNCH_MARK_SIZE, height: LAUNCH_MARK_SIZE },
  halo: { position: 'absolute', width: HALO, height: HALO, top: (LAUNCH_MARK_SIZE - HALO) / 2, left: (LAUNCH_MARK_SIZE - HALO) / 2 },
  coin: { width: LAUNCH_MARK_SIZE, height: LAUNCH_MARK_SIZE },
  coinClip: { ...StyleSheet.absoluteFillObject, borderRadius: LAUNCH_MARK_SIZE / 2, overflow: 'hidden' },
  shine: { position: 'absolute', top: -LAUNCH_MARK_SIZE * 0.25, width: LAUNCH_MARK_SIZE * 0.42, height: LAUNCH_MARK_SIZE * 1.5 },
  wordBox: { height: 48, marginTop: 26, direction: 'ltr' },
  mask: { position: 'absolute', top: 0, bottom: 0, overflow: 'hidden' },
  word: {
    color: GOLD,
    textAlign: 'center',
    ...Platform.select({ web: { textShadow: '0 0 18px rgba(244,197,66,0.35)' } as object, default: { textShadowColor: 'rgba(244,197,66,0.35)', textShadowRadius: 14 } }),
  },
  wordAr: { fontFamily: 'Cairo_800ExtraBold', fontSize: 28, lineHeight: 46 },
  wordEn: { fontFamily: 'CormorantGaramond_700Bold', fontSize: 30, lineHeight: 44, letterSpacing: 1.5 },
  rule: { width: 120, height: 1, backgroundColor: GOLD, marginTop: 8 },
});
