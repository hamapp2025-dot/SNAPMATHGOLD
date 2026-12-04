import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, Share, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PremiumAccessScreen from '../../components/PremiumAccessScreen';
import { TurnlyText as Text } from '../../src/components/TurnlyText';
import { TurnlyTouchableOpacity as TouchableOpacity } from '../../src/components/TurnlyTouchable';
import { useT } from '../../src/config/LanguageContext';
import { useAppTheme } from '../../src/theme/ThemeContext';
import { withAlpha } from '../../src/theme/colorUtils';
import { useSubscription } from '../../src/subscriptions/SubscriptionContext';
import { canOpenUnit } from '../../src/subscriptions/subscriptionAccess';
import { ITEM_BY_ID, UNIT_BY_ID, lessonSource, unitSequence, type CourseItem } from '../../src/learning/khan/course';
import { isItemDone, itemHref } from '../../src/learning/khan/progress';
import { activeCueIndex, transcriptFor } from '../../src/learning/khan/transcripts';
import { LESSON_MEDIA_ASSET_OVERRIDES } from '../../src/media/lessonMediaOverrides.generated';
import { useKhan } from '../../src/learning/khan/useKhan';
import KhanVideoPlayer, { type KhanVideoHandle } from '../../src/learning/khan/KhanVideoPlayer';
import { KindBadge, MathText, SkillMeter, formatClock, styles as ui } from '../../src/learning/khan/KhanUI';
import { haptic } from '../../src/utils/haptics';

export default function VideoScreen() {
  const { itemId } = useLocalSearchParams<{ itemId?: string }>();
  const { currentTier } = useSubscription();
  const item = itemId ? ITEM_BY_ID.get(itemId) : undefined;
  if (item && !canOpenUnit(currentTier, item.unitId)) return <PremiumAccessScreen feature="grade12Path" />;
  return <VideoContent key={itemId} item={item} />;
}

function VideoContent({ item }: { item?: CourseItem }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme } = useAppTheme();
  const { isAr } = useT();
  const khan = useKhan();
  const playerRef = useRef<KhanVideoHandle>(null);
  const transcriptScroll = useRef<ScrollView>(null);
  const cueOffsets = useRef<Record<number, number>>({});
  const [more, setMore] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const [transcriptLang, setTranscriptLang] = useState<'ar' | 'en'>(isAr ? 'ar' : 'en');
  const [time, setTime] = useState(0);
  const [initial] = useState(() => {
    const saved = item ? khan.state.videos[item.id] : undefined;
    return saved && !saved.completed ? saved.positionSec : 0;
  });

  const cues = useMemo(() => (item?.video ? transcriptFor(item.video.mediaId, item.video.startSec, item.video.endSec) : []), [item]);
  const active = activeCueIndex(cues, time);
  useEffect(() => {
    if (!showTranscript || active < 0) return;
    const y = cueOffsets.current[active];
    if (y !== undefined) transcriptScroll.current?.scrollTo({ y: Math.max(0, y - 60), animated: true });
  }, [active, showTranscript]);

  if (!item?.video) {
    return (
      <View style={[s.root, { backgroundColor: theme.bg, paddingTop: insets.top + 60 }]}>
        <Text style={[s.title, { color: theme.text, textAlign: 'center' }]}>{isAr ? 'الفيديو غير متوفر' : 'Video not available'}</Text>
      </View>
    );
  }
  const unit = UNIT_BY_ID.get(item.unitId);
  const source = lessonSource(item.lessonId);
  const sequence = unitSequence(item.unitId);
  const bookmarked = khan.state.bookmarks.some(bookmark => bookmark.itemId === item.id);
  const downloaded = !!khan.state.downloads[item.id];
  const title = isAr ? item.titleAr : item.titleEn;
  const formulas = source?.lesson.keyFormulas ?? [];
  const description = isAr
    ? `الوحدة ${unit?.number ?? ''}: ${unit?.titleAr ?? ''}. شرح ${item.titleAr} خطوة بخطوة بالرسم، مع ترجمة عربية على الشاشة.`
    : `Unit ${unit?.number ?? ''}: ${unit?.titleEn ?? ''}. ${item.titleEn}, explained step by step with animated drawings and on-screen captions.`;

  const share = async () => {
    haptic.light();
    await Share.share({
      message: isAr
        ? `عم بتعلّم "${item.titleAr}" على SnapMath — رياضيات التوجيهي مع أستاذ بالفيديو.`
        : `I’m learning “${item.titleEn}” on SnapMath — Tawjihi math with a video teacher.`,
    }).catch(() => {});
  };

  return (
    <View style={[s.root, { backgroundColor: theme.bg }]}>
      <View style={{ paddingTop: insets.top, backgroundColor: '#000' }}>
        <KhanVideoPlayer
          ref={playerRef}
          source={item.video.source as never}
          startSec={item.video.startSec}
          endSec={item.video.endSec}
          initialSec={initial}
          isAr={isAr}
          mediaId={item.video.mediaId}
          silent={!(LESSON_MEDIA_ASSET_OVERRIDES as Record<string, { narrationAvailable?: boolean }>)[item.video.mediaId]?.narrationAvailable}
          onTime={setTime}
          onProgress={(position, delta) => { void khan.recordVideo(item.id, position, delta, item.durationSec ?? 0); }}
          onEnded={() => haptic.success()}
        />
        <TouchableOpacity testID="video-close" accessibilityRole="button" accessibilityLabel={isAr ? 'رجوع' : 'Back'}
          onPress={() => (router.canGoBack() ? router.back() : router.replace(`/learn/unit?unitId=${item.unitId}` as never))}
          style={[s.close, { top: insets.top + 8 }]}>
          <Ionicons name={isAr ? 'chevron-forward' : 'chevron-back'} size={22} color="#fff" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <MathText isAr={isAr} style={[s.title, { color: theme.text }]}>{title}</MathText>
        <Text numberOfLines={more ? undefined : 2} style={[s.desc, { color: theme.muted }, isAr && ui.rtl]}>{description}</Text>
        {more && formulas.length ? (
          <View style={s.formulas}>
            <Text style={[s.formulasTitle, { color: theme.text }, isAr && ui.rtl]}>{isAr ? 'بهالفيديو:' : 'In this video:'}</Text>
            {formulas.map(formula => (
              <MathText key={formula.label} isAr={isAr} style={[s.formula, { color: theme.text }]}>{`• ${isAr ? formula.formulaAr ?? formula.formula : `${formula.label}: ${formula.formula}`}`}</MathText>
            ))}
          </View>
        ) : null}
        <TouchableOpacity testID="video-more" onPress={() => setMore(value => !value)}>
          <Text style={[s.moreLink, { color: theme.accent }, isAr && ui.rtl]}>{more ? (isAr ? 'أقل' : 'less') : (isAr ? 'المزيد' : 'more')}</Text>
        </TouchableOpacity>

        <View style={s.actions}>
          <Action testID="video-bookmark" icon={bookmarked ? 'bookmark' : 'bookmark-outline'} label={isAr ? (bookmarked ? 'محفوظ' : 'حفظ') : (bookmarked ? 'Saved' : 'Bookmark')}
            active={bookmarked} onPress={() => { haptic.select(); void khan.toggleBookmark(item.id); }} />
          <Action testID="video-download" icon={downloaded ? 'checkmark-done-circle' : 'download-outline'} label={isAr ? (downloaded ? 'منزّل' : 'تنزيل') : (downloaded ? 'Downloaded' : 'Download')}
            active={downloaded} onPress={() => { haptic.select(); void khan.setDownloaded(item.id, item.video?.bytes ?? null, !downloaded); }} />
          <Action testID="video-share" icon="share-outline" label={isAr ? 'مشاركة' : 'Share'} onPress={() => { void share(); }} />
          <Action testID="video-transcript" icon="reader-outline" label={isAr ? 'النص' : 'Transcript'} active={showTranscript} onPress={() => setShowTranscript(value => !value)} />
        </View>

        {showTranscript ? (
          <View testID="transcript-panel" style={[s.transcript, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={s.transcriptHead}>
              <Text style={[s.sectionTitle, { color: theme.text }]}>{isAr ? 'نص الفيديو' : 'Transcript'}</Text>
              <View style={{ flex: 1 }} />
              {(['ar', 'en'] as const).map(code => (
                <TouchableOpacity key={code} testID={`transcript-${code}`} onPress={() => setTranscriptLang(code)}
                  style={[s.langChip, { backgroundColor: transcriptLang === code ? theme.accent : theme.surfaceSoft }]}>
                  <Text style={[s.langText, { color: transcriptLang === code ? theme.primaryInk : theme.text }]}>{code === 'ar' ? 'العربية' : 'English'}</Text>
                </TouchableOpacity>
              ))}
            </View>
            {cues.length ? (
              <ScrollView ref={transcriptScroll} style={{ maxHeight: 280 }} nestedScrollEnabled>
                {cues.map((cue, index) => (
                  <TouchableOpacity key={`${cue.start}-${index}`} onLayout={event => { cueOffsets.current[index] = event.nativeEvent.layout.y; }}
                    onPress={() => playerRef.current?.seekTo(cue.start)}
                    style={[s.cue, index === active && { backgroundColor: withAlpha(theme.accent, 0.14) }]}>
                    <Text style={[s.cueTime, { color: index === active ? theme.accent : theme.muted }]}>{formatClock(cue.start)}</Text>
                    <MathText isAr={transcriptLang === 'ar'} style={[s.cueText, { color: theme.text, fontWeight: index === active ? '700' : '400' }, transcriptLang === 'en' && { textAlign: 'left', writingDirection: 'ltr' }]}>
                      {transcriptLang === 'ar' ? cue.ar : cue.en}
                    </MathText>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            ) : (
              <Text style={[s.desc, { color: theme.muted }, isAr && ui.rtl]}>{isAr ? 'نص هذا الفيديو غير متوفر بعد.' : 'A transcript isn’t available for this video yet.'}</Text>
            )}
          </View>
        ) : null}

        <Text style={[s.sectionTitle, { color: theme.text, marginTop: 8 }, isAr && ui.rtl]}>{isAr ? 'التالي' : 'Up next'}</Text>
        <View style={[s.upNext, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          {sequence.map(entry => {
            const current = entry.id === item.id;
            return (
              <TouchableOpacity key={entry.id} testID={`upnext-${entry.id}`} disabled={current}
                onPress={() => router.replace(itemHref(entry) as never)}
                style={[s.upRow, current && { backgroundColor: withAlpha(theme.accent, 0.12) }]}>
                <KindBadge kind={entry.kind} size={30} done={entry.kind !== 'exercise' && isItemDone(khan.state, entry)} />
                <View style={{ flex: 1, gap: 3 }}>
                  <Text numberOfLines={2} style={[s.upTitle, { color: current ? theme.accent : theme.text }, isAr && ui.rtl]}>{isAr ? entry.titleAr : entry.titleEn}</Text>
                  {entry.kind === 'exercise'
                    ? <SkillMeter level={khan.state.levels[entry.skillId] ?? 0} isAr={isAr} />
                    : <Text style={[s.upMeta, { color: theme.muted }, isAr && ui.rtl]}>
                      {entry.kind === 'video' ? formatClock(entry.durationSec ?? 0) : (isAr ? 'مقالة' : 'Article')}
                      {current ? (isAr ? ' · قيد التشغيل' : ' · Now playing') : ''}
                    </Text>}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

function Action({ icon, label, onPress, active, testID }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void; active?: boolean; testID: string }) {
  const { theme } = useAppTheme();
  return (
    <TouchableOpacity testID={testID} onPress={onPress} accessibilityRole="button" accessibilityLabel={label}
      style={[s.action, { backgroundColor: active ? withAlpha(theme.accent, 0.16) : theme.surface, borderColor: active ? theme.accent : theme.border }]}>
      <Ionicons name={icon} size={20} color={active ? theme.accent : theme.text} />
      <Text style={[s.actionText, { color: active ? theme.accent : theme.text }]}>{label}</Text>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  close: { position: 'absolute', start: 12, width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' },
  content: { padding: 16, paddingBottom: 48, gap: 8 },
  title: { fontSize: 21, fontWeight: '800', lineHeight: 29 },
  desc: { fontSize: 14, lineHeight: 21 },
  moreLink: { fontSize: 14, fontWeight: '700' },
  formulas: { gap: 4, marginTop: 4 },
  formulasTitle: { fontSize: 14, fontWeight: '700' },
  formula: { fontSize: 14, lineHeight: 21 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 8 },
  action: { flex: 1, alignItems: 'center', gap: 4, borderWidth: 1, borderRadius: 16, paddingVertical: 10 },
  actionText: { fontSize: 12, fontWeight: '700' },
  transcript: { borderWidth: 1, borderRadius: 18, padding: 12, gap: 8, marginTop: 4 },
  transcriptHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  langChip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12 },
  langText: { fontSize: 12, fontWeight: '700' },
  cue: { flexDirection: 'row', gap: 10, paddingVertical: 7, paddingHorizontal: 8, borderRadius: 10 },
  cueTime: { fontSize: 12, fontWeight: '700', width: 40, fontVariant: ['tabular-nums'] },
  cueText: { flex: 1, fontSize: 15, lineHeight: 22 },
  sectionTitle: { fontSize: 17, fontWeight: '800' },
  upNext: { borderWidth: 1, borderRadius: 18, paddingVertical: 6 },
  upRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 9 },
  upTitle: { fontSize: 14, fontWeight: '600', lineHeight: 20 },
  upMeta: { fontSize: 12 },
});
