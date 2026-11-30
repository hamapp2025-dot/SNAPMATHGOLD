import React, { useEffect, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../theme/ThemeContext';
import { useT } from '../config/LanguageContext';
import { TurnlyText } from '../components/TurnlyText';
import { TurnlyButton } from '../components/TurnlyUI';
import LessonVideoPlayer from '../media/LessonVideoPlayer';
import type { ConceptClip } from './types';

const clock = (value: number) => `${Math.floor(Math.max(0, value) / 60)}:${String(Math.floor(Math.max(0, value)) % 60).padStart(2, '0')}`;
export function ConceptVideoCard({ clip, day, savedPosition, onComplete, onPosition }: {
  clip: ConceptClip; day: string; savedPosition?: number;
  onComplete: () => Promise<boolean>;
  onPosition: (position: number) => Promise<boolean>;
}) {
  const { theme } = useAppTheme();
  const { isAr } = useT();
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [position, setPosition] = useState(savedPosition ?? clip.startSec);
  const [initialPosition, setInitialPosition] = useState(clip.startSec);
  const [error, setError] = useState(false);
  const [ended, setEnded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const lastSaved = useRef(savedPosition ?? clip.startSec);
  const time = useRef(clip.startSec);
  const save = useRef(onPosition);
  save.current = onPosition;
  useEffect(() => () => { void save.current(time.current); }, [clip.id, day]);
  const length = clip.endSec - clip.startSec;
  const updateTime = (current: number) => {
    time.current = current;
    setPosition(current);
    if (Math.abs(current - lastSaved.current) >= 5) {
      lastSaved.current = current;
      void save.current(current);
    }
  };
  const play = () => {
    const resume = Number.isFinite(savedPosition) ? Math.max(clip.startSec, Math.min(savedPosition!, clip.endSec - 1)) : clip.startSec;
    setInitialPosition(resume);
    setPosition(resume);
    time.current = resume;
    setError(false);
    setStarted(true);
    setPlaying(true);
  };
  const title = isAr ? clip.titleAr : clip.titleEn;
  const finish = async () => {
    setPlaying(false);
    setEnded(true);
    setSaving(true);
    const saved = await onComplete();
    setSaving(false);
    setSaveFailed(!saved);
  };
  return (
    <View style={styles.wrap}>
      <View testID="daily-concept-frame" style={[styles.frame, expanded && styles.expanded]}>
        <Image source={clip.posterSource} resizeMode="contain" style={StyleSheet.absoluteFillObject} />
        {started ? (
          <LessonVideoPlayer key={`${clip.id}:${day}`} testID="daily-plan-clip-video" source={clip.videoSource}
            style={[StyleSheet.absoluteFillObject, styles.video]} shouldPlay={playing} initialPositionSec={initialPosition}
            endPositionSec={clip.endSec} nativeControls={false} onProgress={updateTime} onPlayingChange={setPlaying}
            onPlaybackEnd={() => { void finish(); }}
            onPlaybackError={() => { setPlaying(false); setStarted(false); setError(true); }} />
        ) : null}
        {started && position <= initialPosition + 0.05 ? <Image source={clip.posterSource} resizeMode="contain" style={StyleSheet.absoluteFillObject} /> : null}
        {!started ? <View pointerEvents="none" style={styles.scrim} /> : null}
        <View pointerEvents="none" style={styles.top}>
          <View style={styles.pill}><Ionicons name="time-outline" size={14} color="#F3EEE2" /><TurnlyText style={styles.pillText}>{clock(Math.ceil(length))}</TurnlyText></View>
          <View style={styles.pill}><Ionicons name="volume-mute-outline" size={14} color="#F3EEE2" /><TurnlyText style={styles.pillText}>{isAr ? 'بدون تعليق صوتي' : 'No narration'}</TurnlyText></View>
        </View>
        {playing ? (
          <Pressable testID="daily-plan-pause" accessibilityRole="button" accessibilityLabel={isAr ? 'إيقاف المقطع مؤقتاً' : 'Pause clip'}
            style={StyleSheet.absoluteFillObject} onPress={() => { setPlaying(false); void save.current(time.current); }} />
        ) : !ended ? (
          <Pressable testID="daily-plan-play" accessibilityRole="button" accessibilityLabel={isAr ? 'تشغيل مقطع الدرس' : 'Play lesson clip'}
            style={[styles.play, { backgroundColor: theme.gold }]} onPress={started ? () => setPlaying(true) : play}>
            <Ionicons name="play" size={26} color="#0B1530" />
          </Pressable>
        ) : null}
        {!started ? <View pointerEvents="none" style={styles.caption}><TurnlyText variant="heading" style={styles.title}>{title}</TurnlyText></View> : null}
        <View pointerEvents="none" style={styles.track}><View style={[styles.fill, { backgroundColor: theme.gold, width: `${Math.max(0, Math.min(100, (position - clip.startSec) / length * 100))}%` }]} /></View>
      </View>
      <View style={[styles.controls, isAr && { flexDirection: 'row-reverse' }]}>
        <TurnlyText style={{ color: theme.muted, fontSize: 13 }}>{clock(clip.startSec)} — {clock(clip.endSec)}</TurnlyText>
        <TurnlyButton testID="daily-plan-expand" variant="ghost" small label={isAr ? 'تكبير المعادلات' : 'Expand formulas'} onPress={() => setExpanded(value => !value)}>
          <Ionicons name={expanded ? 'contract-outline' : 'expand-outline'} size={18} color={theme.accent} />
          <TurnlyText style={{ color: theme.accent }}>{expanded ? (isAr ? 'تصغير' : 'Collapse') : (isAr ? 'تكبير المعادلات' : 'Expand formulas')}</TurnlyText>
        </TurnlyButton>
      </View>
      {playing ? <TurnlyText style={{ color: theme.muted, fontSize: 13 }}>{isAr ? 'المس الفيديو للإيقاف المؤقت.' : 'Tap the video to pause.'}</TurnlyText> : null}
      {error ? <TurnlyText style={{ color: theme.danger }}>{isAr ? 'تعذر تشغيل المقطع. حاول مجدداً.' : 'The clip could not play. Please try again.'}</TurnlyText> : null}
      {saving ? <TurnlyText style={{ color: theme.muted }}>{isAr ? 'جارٍ حفظ تقدمك…' : 'Saving your progress…'}</TurnlyText> : null}
      {saveFailed ? <TurnlyButton label={isAr ? 'إعادة حفظ التقدم' : 'Retry saving progress'} onPress={() => { void finish(); }}>{isAr ? 'إعادة حفظ التقدم' : 'Retry saving progress'}</TurnlyButton> : null}
    </View>
  );
}
const styles = StyleSheet.create({
  wrap: { gap: 8 }, frame: { aspectRatio: 16 / 9, borderRadius: 22, overflow: 'hidden', backgroundColor: '#0D1424', position: 'relative' },
  expanded: { aspectRatio: 9 / 16 }, scrim: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(7,11,23,0.28)' },
  // A web <video> is a replaced element: absolute insets alone retain its
  // intrinsic pixel size and crop the artwork. Native and web must fill frame.
  video: { width: '100%', height: '100%' },
  top: { position: 'absolute', top: 10, left: 10, right: 10, flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 999, backgroundColor: 'rgba(7,11,23,0.78)', paddingHorizontal: 9, paddingVertical: 5 },
  pillText: { color: '#F3EEE2', fontSize: 13 }, play: { position: 'absolute', width: 58, height: 58, borderRadius: 29, top: '50%', left: '50%', marginTop: -29, marginLeft: -29, alignItems: 'center', justifyContent: 'center' },
  caption: { position: 'absolute', left: 14, right: 14, bottom: 14 }, title: { color: '#F3EEE2', fontSize: 22 },
  track: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 4, backgroundColor: 'rgba(243,238,226,0.2)' }, fill: { height: 4 },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 },
});
