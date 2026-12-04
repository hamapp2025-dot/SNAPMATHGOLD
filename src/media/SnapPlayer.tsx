import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Image, Modal, PanResponder, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TurnlyText as Text } from '../components/TurnlyText';
import type { Grade12PracticeQuestion } from '../data/grade12';
import { stabilizeMixedMathText } from '../utils/bidi';
import { getLocalizedQuestionOption } from '../utils/questionOptions';
import LessonVideoPlayer, { type LessonVideoControls } from './LessonVideoPlayer';
import LessonVideoStage, { SilentLessonNote } from './LessonVideoStage';
import type { LessonSnap, LessonVideoSource } from './lessonMedia';

const GOLD = '#F4C542';
const INK = '#0B1020';
const WHITE = '#F7F4EC';

type Props = {
  visible: boolean;
  isAr: boolean;
  title: string;
  subtitle?: string;
  source: LessonVideoSource;
  posterSource?: LessonVideoSource;
  snaps: LessonSnap[];
  /** Questions shown as a quick check between snaps. */
  questions: Grade12PracticeQuestion[];
  initialSnap?: number;
  /** Source video id, used for framing and the app-drawn captions. */
  mediaId?: string;
  /** True until owner-recorded narration exists. */
  silent?: boolean;
  onClose: () => void;
  onFinish: () => void;
};

/**
 * Full-screen 9:16 coach player. The lesson plays as ~1-minute snaps with a
 * Stories-style progress bar; a quick check question sits between snaps.
 * Layout follows the app's writing direction, so in Arabic "next" is on the left.
 */
export default function SnapPlayer({
  visible, isAr, title, subtitle, source, posterSource, snaps, questions, initialSnap = 0, mediaId, silent = false, onClose, onFinish,
}: Props) {
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(initialSnap);
  const [phase, setPhase] = useState<'video' | 'check'>('video');
  const [playing, setPlaying] = useState(true);
  const [started, setStarted] = useState(false);
  const [position, setPosition] = useState(snaps[initialSnap]?.startSec ?? 0);
  const [rate, setRate] = useState(1);
  const [failed, setFailed] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  // The video stays covered after every snap change until playback has really
  // moved forward from the new start, so the previous snap's last frame (or the
  // lesson poster, which shows time 0) never sits frozen on screen.
  const [frameReady, setFrameReady] = useState(false);
  const firstInRange = useRef<number | null>(null);
  const controlsRef = useRef<LessonVideoControls | null>(null);
  const checkAnim = useRef(new Animated.Value(0)).current;
  const snap = snaps[index];
  const question = questions.length ? questions[index % questions.length] : null;
  const isLast = index >= snaps.length - 1;

  useEffect(() => {
    if (!visible) return;
    setIndex(initialSnap); setPhase('video'); setPlaying(true); setStarted(false); setFailed(false);
    setPosition(snaps[initialSnap]?.startSec ?? 0);
    setFrameReady(false); firstInRange.current = null;
  }, [visible, initialSnap, snaps]);

  useEffect(() => {
    Animated.spring(checkAnim, { toValue: phase === 'check' ? 1 : 0, useNativeDriver: true, damping: 18, stiffness: 180 }).start();
  }, [checkAnim, phase]);

  const goTo = useCallback((next: number) => {
    if (next < 0) { controlsRef.current?.seekBySeconds(-1e6); return; }
    if (next >= snaps.length) { onFinish(); return; }
    setPhase('video'); setPicked(null); setIndex(next);
    setPosition(snaps[next].startSec); setPlaying(true);
    setFrameReady(false); firstInRange.current = null;
  }, [onFinish, snaps]);

  const handleSnapEnd = useCallback(() => {
    setPlaying(false);
    if (isLast) { onFinish(); return; }
    if (question) { setPicked(null); setPhase('check'); } else goTo(index + 1);
  }, [goTo, index, isLast, onFinish, question]);

  const next = () => (phase === 'check' ? goTo(index + 1) : handleSnapEnd());
  const prev = () => (phase === 'check' ? goTo(index) : (position - snap.startSec > 3 ? goTo(index) : goTo(index - 1)));

  // Horizontal swipe toward the reading direction advances; swipe down closes.
  const pan = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 14 || g.dy > 18,
    onPanResponderRelease: (_, g) => {
      if (g.dy > 110 && Math.abs(g.dy) > Math.abs(g.dx)) { onClose(); return; }
      if (Math.abs(g.dx) < 50) return;
      const forward = isAr ? g.dx > 0 : g.dx < 0;
      forward ? next() : prev();
    },
  }), [isAr, onClose, index, phase, position, snap]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!snap) return null;
  const snapLength = Math.max(0.1, snap.endSec - snap.startSec);
  const fraction = Math.max(0, Math.min(1, (position - snap.startSec) / snapLength));
  const remaining = Math.max(0, Math.round(snap.endSec - position));
  const answered = picked !== null && question;
  const correct = answered && picked === question.correct;
  const ta = { textAlign: (isAr ? 'right' : 'left') as 'right' | 'left' };

  return (
    <Modal visible={visible} animationType="fade" presentationStyle="fullScreen" onRequestClose={onClose} statusBarTranslucent>
      {/* Modals render outside the app root, so the writing direction is set here. */}
      <View testID="snap-player" style={[st.root, { direction: isAr ? 'rtl' : 'ltr' }]} {...pan.panHandlers}>
        {!failed ? (
          <LessonVideoStage
            mediaId={mediaId}
            positionSec={position}
            isAr={isAr}
            covered={!frameReady}
            captionBottom={insets.bottom + 118}
            reservedTop={insets.top + 110}>
            <LessonVideoPlayer
              testID="lesson-video"
              source={source as any}
              style={st.video}
              shouldPlay={visible && playing && phase === 'video'}
              initialPositionSec={snap.startSec}
              endPositionSec={snap.endSec}
              onProgress={(time) => {
                setPosition(time);
                if (!started && time > snap.startSec + 0.05) setStarted(true);
                if (!frameReady && time >= snap.startSec - 0.3 && time < snap.endSec) {
                  if (firstInRange.current === null) firstInRange.current = time;
                  else if (time > firstInRange.current + 0.1) setFrameReady(true);
                }
              }}
              onPlayingChange={(value) => { if (value) setStarted(true); }}
              onPlaybackEnd={handleSnapEnd}
              onPlaybackError={() => setFailed(true)}
              nativeControls={false}
              onControlsReady={(c) => { controlsRef.current = c; }}
            />
          </LessonVideoStage>
        ) : null}
        {!failed && !frameReady ? (
          posterSource && snap.startSec < 1 && !started ? (
            <Image source={posterSource as any} resizeMode="contain" style={[StyleSheet.absoluteFillObject, { direction: 'ltr' }]} />
          ) : (
            <ActivityIndicator testID="snap-loading" color={GOLD} style={st.loading} />
          )
        ) : null}
        {failed ? (
          <View style={st.center}>
            <Ionicons name="alert-circle-outline" size={34} color={WHITE} />
            <Text style={st.failText}>{isAr ? 'تعذّر تشغيل هذا المقطع.' : 'This snap could not play.'}</Text>
            <Pressable onPress={() => setFailed(false)} style={st.retry}><Text style={st.retryText}>{isAr ? 'إعادة المحاولة' : 'Try again'}</Text></Pressable>
          </View>
        ) : null}

        {/* Tap zones: trailing side goes back, leading side goes forward; long press pauses. */}
        {phase === 'video' && !failed ? (
          <View style={st.zones}>
            <Pressable testID="snap-prev" accessibilityLabel={isAr ? 'المقطع السابق' : 'Previous snap'} style={st.zonePrev}
              onPress={prev} onLongPress={() => setPlaying(false)} onPressOut={() => !playing && phase === 'video' && setPlaying(true)} />
            <Pressable testID="snap-next" accessibilityLabel={isAr ? 'المقطع التالي' : 'Next snap'} style={st.zoneNext}
              onPress={next} onLongPress={() => setPlaying(false)} onPressOut={() => !playing && phase === 'video' && setPlaying(true)} />
          </View>
        ) : null}

        <LinearGradient pointerEvents="none" colors={['rgba(0,0,0,0.72)', 'transparent']} style={[st.topShade, { height: insets.top + 110 }]} />
        <View style={[st.top, { paddingTop: insets.top + 8 }]} pointerEvents="box-none">
          <View testID="snap-progress" style={st.segments}>
            {snaps.map((item, i) => (
              <View key={item.index} style={st.segment}>
                <View style={[st.segmentFill, { width: `${(i < index ? 1 : i === index ? (phase === 'check' ? 1 : fraction) : 0) * 100}%` }]} />
              </View>
            ))}
          </View>
          <View style={st.topRow}>
            <Pressable testID="snap-close" accessibilityRole="button" accessibilityLabel={isAr ? 'إغلاق' : 'Close'} onPress={onClose} hitSlop={12} style={st.roundBtn}>
              <Ionicons name="close" size={22} color={WHITE} />
            </Pressable>
            <View style={st.titleWrap}>
              <Text style={st.title} numberOfLines={1}>{title}</Text>
              <Text style={st.sub} numberOfLines={1}>
                {isAr ? `المقطع ${index + 1} من ${snaps.length}` : `Snap ${index + 1} of ${snaps.length}`}{subtitle ? ` · ${subtitle}` : ''}
              </Text>
              {silent ? <View style={st.silentNote}><SilentLessonNote /></View> : null}
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel={isAr ? 'سرعة التشغيل' : 'Playback speed'} style={st.roundBtn}
              onPress={() => { const r = [1, 1.25, 1.5, 0.75][([1, 1.25, 1.5, 0.75].indexOf(rate) + 1) % 4]; setRate(r); controlsRef.current?.setPlaybackRate(r); }}>
              <Text style={st.rate}>{rate}×</Text>
            </Pressable>
          </View>
        </View>

        {phase === 'video' && !failed ? (
          <>
            <LinearGradient pointerEvents="none" colors={['transparent', 'rgba(0,0,0,0.78)']} style={[st.bottomShade, { height: insets.bottom + 130 }]} />
            <View style={[st.bottom, { paddingBottom: insets.bottom + 18 }]} pointerEvents="box-none">
              <Pressable accessibilityRole="button" accessibilityLabel={isAr ? 'ارجع 10 ثوانٍ' : 'Back 10 seconds'} onPress={() => controlsRef.current?.seekBySeconds(-10)} style={st.seek}>
                <Ionicons name={isAr ? 'play-forward' : 'play-back'} size={18} color={WHITE} /><Text style={st.seekText}>10</Text>
              </Pressable>
              <Pressable testID="snap-play" accessibilityRole="button" accessibilityLabel={playing ? (isAr ? 'إيقاف مؤقت' : 'Pause') : (isAr ? 'تشغيل' : 'Play')}
                onPress={() => setPlaying(p => !p)} style={st.play}>
                <Ionicons name={playing ? 'pause' : 'play'} size={26} color={INK} />
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel={isAr ? 'تقدم 10 ثوانٍ' : 'Forward 10 seconds'} onPress={() => controlsRef.current?.seekBySeconds(10)} style={st.seek}>
                <Text style={st.seekText}>10</Text><Ionicons name={isAr ? 'play-back' : 'play-forward'} size={18} color={WHITE} />
              </Pressable>
            </View>
            <Text style={[st.remaining, { bottom: insets.bottom + 92 }]}>{`${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`}</Text>
          </>
        ) : null}

        {phase === 'check' && question ? (
          <Animated.View testID="snap-check" style={[st.check, { paddingBottom: insets.bottom + 20, opacity: checkAnim, transform: [{ translateY: checkAnim.interpolate({ inputRange: [0, 1], outputRange: [60, 0] }) }] }]}>
            <Text style={[st.checkKicker, ta]}>{isAr ? 'تحقق سريع' : 'Quick check'}</Text>
            <Text style={[st.checkQ, ta]}>{stabilizeMixedMathText(isAr ? question.qAr : question.qEn, isAr)}</Text>
            {question.options.map((option, i) => {
              const isPicked = picked === i;
              const isRight = answered && i === question.correct;
              return (
                <Pressable key={i} testID={`snap-option-${i}`} disabled={picked !== null} onPress={() => setPicked(i)}
                  style={[st.option, isRight && st.optionRight, isPicked && !isRight && st.optionWrong]}>
                  <Text style={[st.optionText, ta]}>{stabilizeMixedMathText(getLocalizedQuestionOption(option, isAr), isAr)}</Text>
                  {isRight ? <Ionicons name="checkmark-circle" size={20} color="#3DDC97" /> : isPicked ? <Ionicons name="close-circle" size={20} color="#FF6B6B" /> : null}
                </Pressable>
              );
            })}
            {answered ? (
              <Text style={[st.explain, ta]}>
                {correct ? (isAr ? 'أحسنت!' : 'Nice!') : (isAr ? 'قريب، انتبه للحل:' : 'Close — here is why:')}
                {' '}{stabilizeMixedMathText((isAr ? question.explanationAr : question.explanationEn) ?? '', isAr)}
              </Text>
            ) : null}
            <Pressable testID="snap-continue" accessibilityRole="button" onPress={() => goTo(index + 1)} style={[st.continue, !answered && st.continueGhost]}>
              <Text style={[st.continueText, !answered && { color: WHITE }]}>
                {answered ? (isAr ? 'المقطع التالي' : 'Next snap') : (isAr ? 'تخطَّ' : 'Skip')}
              </Text>
            </Pressable>
          </Animated.View>
        ) : null}
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  loading: { position: 'absolute', top: '46%', alignSelf: 'center' },
  center: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 32 },
  failText: { color: WHITE, fontSize: 15, textAlign: 'center' },
  retry: { backgroundColor: GOLD, borderRadius: 99, paddingHorizontal: 20, paddingVertical: 10 },
  retryText: { color: INK, fontWeight: '700' },
  // Web <video> ignores left/right stretching, so size it explicitly.
  video: { ...StyleSheet.absoluteFillObject, width: '100%', height: '100%' },
  zones: { ...StyleSheet.absoluteFillObject, flexDirection: 'row' },
  // Invisible tap zones: no web focus ring over the video.
  zonePrev: { flex: 1, outlineStyle: 'none' } as any,
  zoneNext: { flex: 2, outlineStyle: 'none' } as any,
  topShade: { position: 'absolute', top: 0, left: 0, right: 0 },
  bottomShade: { position: 'absolute', bottom: 0, left: 0, right: 0 },
  top: { position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: 12, gap: 12 },
  segments: { flexDirection: 'row', gap: 4 },
  segment: { flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.28)', overflow: 'hidden' },
  segmentFill: { height: '100%', backgroundColor: WHITE, borderRadius: 2 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  roundBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.14)' },
  titleWrap: { flex: 1, alignItems: 'center' },
  silentNote: { marginTop: 6 },
  title: { color: WHITE, fontSize: 15, fontWeight: '700' },
  sub: { color: 'rgba(247,244,236,0.72)', fontSize: 12, marginTop: 2 },
  rate: { color: WHITE, fontSize: 13, fontWeight: '700' },
  bottom: { position: 'absolute', bottom: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 26 },
  seek: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 14, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.14)' },
  seekText: { color: WHITE, fontSize: 13, fontWeight: '700' },
  play: { width: 62, height: 62, borderRadius: 31, backgroundColor: GOLD, alignItems: 'center', justifyContent: 'center' },
  remaining: { position: 'absolute', alignSelf: 'center', color: 'rgba(247,244,236,0.7)', fontSize: 12 },
  check: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#10162B', borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 20, gap: 10, borderTopWidth: 1, borderColor: 'rgba(244,197,66,0.35)' },
  checkKicker: { color: GOLD, fontSize: 13, fontWeight: '700' },
  checkQ: { color: WHITE, fontSize: 18, fontWeight: '700', lineHeight: 28 },
  option: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)', paddingHorizontal: 16, paddingVertical: 13, backgroundColor: 'rgba(255,255,255,0.05)' },
  optionRight: { borderColor: '#3DDC97', backgroundColor: 'rgba(61,220,151,0.12)' },
  optionWrong: { borderColor: '#FF6B6B', backgroundColor: 'rgba(255,107,107,0.12)' },
  optionText: { color: WHITE, fontSize: 15, flexShrink: 1 },
  explain: { color: 'rgba(247,244,236,0.82)', fontSize: 14, lineHeight: 22 },
  continue: { marginTop: 4, height: 52, borderRadius: 26, backgroundColor: GOLD, alignItems: 'center', justifyContent: 'center' },
  continueGhost: { backgroundColor: 'rgba(255,255,255,0.1)' },
  continueText: { color: INK, fontSize: 16, fontWeight: '700' },
});
