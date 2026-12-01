import React, { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useEventListener } from 'expo';
import { VideoView, useVideoPlayer } from 'expo-video';
import { TurnlyText } from '../components/TurnlyText';
import { useAppTheme } from '../theme/ThemeContext';
import { withAlpha } from '../theme/colorUtils';
import {
  TEACHER_CLIPS,
  type TeacherClipId,
} from './teacherMediaConfig';
import { useTeacherMuted } from './teacherSound';

export default function TeacherVideoPanel({
  clipId,
  isAr,
  compact = false,
  voice = false,
  onEnded,
}: {
  clipId: TeacherClipId;
  isAr: boolean;
  compact?: boolean;
  /** Onboarding mode: play once with the teacher's voice (subject to the session mute preference). */
  voice?: boolean;
  onEnded?: () => void;
}) {
  const { theme } = useAppTheme();
  const { height: screenHeight } = useWindowDimensions();
  const clip = TEACHER_CLIPS[clipId];
  const [sessionMuted, setSessionMuted] = useTeacherMuted();
  const [localMuted, setLocalMuted] = useState(true);
  const muted = voice ? sessionMuted : localMuted;
  const setMuted = (update: (value: boolean) => boolean) => {
    if (voice) setSessionMuted(update(sessionMuted));
    else setLocalMuted(update);
  };
  const [ended, setEnded] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [frameWidth, setFrameWidth] = useState(0);
  // Captions default to the app language; students can flip to the other language.
  const [captionArabic, setCaptionArabic] = useState(isAr);
  useEffect(() => { setCaptionArabic(isAr); }, [isAr]);
  const player = useVideoPlayer(clip.source, instance => {
    instance.loop = !voice;
    instance.muted = voice ? sessionMuted : true;
    instance.audioMixingMode = voice ? 'duckOthers' : 'mixWithOthers';
  });

  useEventListener(player, 'playToEnd', () => {
    if (!voice) return;
    setEnded(true);
    onEnded?.();
  });

  const replay = () => {
    setEnded(false);
    if (muted) setMuted(() => false);
    player.currentTime = 0;
    player.play();
  };

  useEventListener(player, 'statusChange', ({ status }) => {
    setVideoFailed(status === 'error');
  });

  useEffect(() => {
    player.muted = muted;
  }, [muted, player]);

  useEffect(() => {
    player.play();
    return () => player.pause();
  }, [player]);

  const panelHeight = compact
    ? Math.min(210, Math.max(145, screenHeight * 0.22))
    : Math.min(350, Math.max(235, screenHeight * 0.42));
  // Clips are vertical (9:16) talking heads. Anchor the frame near the top so the
  // teacher's face stays visible instead of a centre crop of the chest.
  const mediaHeight = frameWidth > 0 ? Math.max(panelHeight, frameWidth * (16 / 9)) : 0;
  const mediaStyle = mediaHeight > 0
    ? { position: 'absolute' as const, left: 0, right: 0, top: -Math.min(mediaHeight * 0.04, mediaHeight - panelHeight), height: mediaHeight }
    : StyleSheet.absoluteFillObject;
  return (
    <View
      testID={`teacher-video-${clipId}`}
      onLayout={event => setFrameWidth(event.nativeEvent.layout.width)}
      style={[
        styles.frame,
        {
          height: panelHeight,
          backgroundColor: theme.midnight[0],
          borderColor: withAlpha(theme.accent, 0.3),
        },
      ]}
    >
      <Image
        source={clip.poster}
        resizeMode="cover"
        style={mediaStyle}
      />
      {!videoFailed ? (
        <VideoView
          testID="teacher-video-player"
          player={player}
          contentFit="cover"
          nativeControls={false}
          style={mediaStyle}
        />
      ) : null}
      <View pointerEvents="none" style={styles.imageScrim} />

      <View style={[styles.topControls, isAr && styles.rowRtl]}>
        <View style={[styles.placeholderBadge, { backgroundColor: withAlpha(theme.bg, 0.76), borderColor: withAlpha(theme.accent, 0.42) }]}>
          <View style={[styles.liveDot, { backgroundColor: theme.success }]} />
          <TurnlyText style={[styles.badgeText, { color: theme.text }]}>
            {isAr ? clip.labelAr : clip.labelEn}
          </TurnlyText>
        </View>
        <View style={[styles.controlGroup, isAr && styles.rowRtl]}>
        <Pressable
          testID="teacher-video-captions"
          accessibilityRole="button"
          accessibilityLabel={captionArabic
            ? (isAr ? 'عرض الترجمة الإنجليزية' : 'Show English subtitles')
            : (isAr ? 'عرض الترجمة العربية' : 'Show Arabic captions')}
          onPress={() => setCaptionArabic(value => !value)}
          style={[styles.iconButton, { backgroundColor: withAlpha(theme.bg, 0.72), borderColor: withAlpha(theme.text, 0.2) }]}
        >
          <TurnlyText style={[styles.captionToggleText, { color: theme.text }]}>{captionArabic ? 'EN' : 'ع'}</TurnlyText>
        </Pressable>
        <Pressable
          testID="teacher-video-mute"
          accessibilityRole="button"
          accessibilityLabel={muted ? (isAr ? 'تشغيل الصوت' : 'Unmute coach video') : (isAr ? 'كتم الصوت' : 'Mute coach video')}
          onPress={() => setMuted(value => !value)}
          style={[styles.iconButton, { backgroundColor: withAlpha(theme.bg, 0.72), borderColor: withAlpha(theme.text, 0.2) }]}
        >
          <Ionicons name={muted ? 'volume-mute' : 'volume-high'} size={17} color={theme.text} />
        </Pressable>
        {voice && ended ? (
          <Pressable
            testID="teacher-video-replay"
            accessibilityRole="button"
            accessibilityLabel={isAr ? 'إعادة تشغيل رسالة المعلم' : 'Replay teacher message'}
            onPress={replay}
            style={[styles.iconButton, { backgroundColor: withAlpha(theme.bg, 0.72), borderColor: withAlpha(theme.text, 0.2) }]}
          >
            <Ionicons name="refresh" size={17} color={theme.text} />
          </Pressable>
        ) : null}
        </View>
      </View>

      <View style={[styles.captionBar, { backgroundColor: withAlpha(theme.bg, 0.86), borderColor: withAlpha(theme.accent, 0.25) }, isAr && styles.rowRtl]}>
        <Ionicons name="chatbubble-ellipses-outline" size={16} color={theme.goldLight} />
        <TurnlyText style={[styles.captionText, { color: theme.text }, captionArabic ? styles.textRtl : styles.textLtr]}>
          {captionArabic ? clip.captionAr : clip.captionEn}
        </TurnlyText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  controlGroup: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  captionToggleText: { fontSize: 13, fontWeight: '700' },
  textLtr: { textAlign: 'left', writingDirection: 'ltr' },
  frame: {
    position: 'relative',
    overflow: 'hidden',
    width: '100%',
    borderRadius: 24,
    borderWidth: 1,
    marginBottom: 12,
  },
  imageScrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(5,9,20,0.12)',
  },
  topControls: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowRtl: { flexDirection: 'row-reverse' },
  placeholderBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  liveDot: { width: 7, height: 7, borderRadius: 4 },
  badgeText: { fontSize: 12, fontWeight: '600' },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  captionBar: {
    position: 'absolute',
    left: 10,
    right: 10,
    bottom: 10,
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 15,
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  captionText: { flex: 1, fontSize: 14, lineHeight: 20, fontWeight: '500' },
  textRtl: { textAlign: 'right' },
});
