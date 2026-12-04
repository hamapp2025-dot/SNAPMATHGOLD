import React, { useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { TurnlyText as Text } from '../components/TurnlyText';
import { hasLessonCaptions, lessonCaptionAt, lessonFraming, lessonStageGeometry } from './lessonFraming';

/** Shown on every lesson video until owner-recorded narration exists. */
export const SILENT_LESSON_LABEL = '🔇 الدرس بدون صوت – Silent lesson';

type Props = {
  mediaId?: string;
  /** Absolute position in the source video, in seconds. */
  positionSec: number;
  isAr: boolean;
  /** Space kept free at the bottom for controls; the caption sits just above it. */
  captionBottom: number;
  /** Space kept free at the top (status bar, title) for the silent-lesson note. */
  noteTop?: number;
  /** Draws the silent-lesson note over the video; players with their own top bar show it there instead. */
  silent?: boolean;
  /** Space at the top kept clear of a zoomed drawing (top bar, notes). */
  reservedTop?: number;
  /** Hide the video until the first frame of the requested position is decoded. */
  covered?: boolean;
  /** The VideoView, sized to fill this stage with contain-fit. */
  children: React.ReactNode;
};

/**
 * Fills its parent with a lesson video: zooms videos whose drawing sits in a
 * small box, hides the small burned-in caption and draws it large instead,
 * and shows the silent-lesson note.
 */
/** Small pill that says the lesson has no sound yet. */
export function SilentLessonNote() {
  return (
    <View testID="silent-lesson-note" style={st.note}>
      <Text style={st.noteText} numberOfLines={1}>{SILENT_LESSON_LABEL}</Text>
    </View>
  );
}

export default function LessonVideoStage({ reservedTop = 0, mediaId, positionSec, isAr, captionBottom, noteTop, silent, covered, children }: Props) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    if (width !== size.width || height !== size.height) setSize({ width, height });
  };
  const ownCaptions = hasLessonCaptions(mediaId);
  const geometry = size.width > 0 ? lessonStageGeometry(size, lessonFraming(mediaId), captionBottom + 40, reservedTop) : null;
  const caption = ownCaptions && !covered ? lessonCaptionAt(mediaId, positionSec, isAr) : null;

  return (
    <View style={StyleSheet.absoluteFill} onLayout={onLayout} pointerEvents="box-none">
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { direction: 'ltr' },
          geometry && geometry.scale > 1
            ? { transform: [{ translateX: geometry.translateX }, { translateY: geometry.translateY }, { scale: geometry.scale }] }
            : null,
        ]}>
        {children}
        {geometry && ownCaptions ? (
          <View testID="lesson-caption-mask" style={[st.mask, geometry.mask]} />
        ) : null}
      </View>
      {covered ? <View testID="lesson-video-cover" pointerEvents="none" style={[StyleSheet.absoluteFill, st.cover]} /> : null}
      {silent ? (
        <View pointerEvents="none" style={[st.noteWrap, { top: noteTop ?? 12 }]}>
          <SilentLessonNote />
        </View>
      ) : null}
      {caption ? (
        <View pointerEvents="none" style={[st.captionWrap, { bottom: captionBottom }]}>
          <Text testID="lesson-caption" style={[st.caption, { writingDirection: isAr ? 'rtl' : 'ltr' }]} numberOfLines={3}>
            {caption}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  mask: { position: 'absolute', backgroundColor: '#000' },
  cover: { backgroundColor: '#000' },
  noteWrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  note: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.14)' },
  noteText: { color: 'rgba(247,244,236,0.9)', fontSize: 12, fontWeight: '600', writingDirection: 'rtl' },
  captionWrap: { position: 'absolute', left: 16, right: 16, alignItems: 'center' },
  caption: {
    color: '#FFFFFF', fontSize: 21, lineHeight: 32, fontWeight: '700', textAlign: 'center',
    backgroundColor: 'rgba(0,0,0,0.62)', borderRadius: 14, overflow: 'hidden', paddingHorizontal: 14, paddingVertical: 8,
  },
});
