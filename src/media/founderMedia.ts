import type { ImageSourcePropType } from 'react-native';

import { runtimeConfig } from '../config/runtimeConfig';
import { TEACHER_AVATAR, TEACHER_CLIPS } from './teacherMediaConfig';

export type AppVideoSource = number | { uri: string };

type FounderMediaSource = {
  founderImage: ImageSourcePropType | null;
  introVideo: AppVideoSource | null;
  welcomeVideo: AppVideoSource | null;
  welcomePoster: ImageSourcePropType | null;
};

const LOCAL_FOUNDER_MEDIA: FounderMediaSource = {
  founderImage: TEACHER_AVATAR,
  introVideo: TEACHER_CLIPS.welcome.source,
  welcomeVideo: TEACHER_CLIPS.welcome.source,
  welcomePoster: TEACHER_CLIPS.welcome.poster,
};

function toRemoteVideoSource(url: string | null): AppVideoSource | null {
  return url ? { uri: url } : null;
}

function toRemoteImageSource(url: string | null): ImageSourcePropType | null {
  return url ? { uri: url } : null;
}

const introVideoSource = LOCAL_FOUNDER_MEDIA.introVideo ?? toRemoteVideoSource(runtimeConfig.introVideoUrl);
const founderImageSource = LOCAL_FOUNDER_MEDIA.founderImage ?? toRemoteImageSource(runtimeConfig.founderImageUrl);
const welcomePosterSource = LOCAL_FOUNDER_MEDIA.welcomePoster;
const welcomeVideoSource =
  LOCAL_FOUNDER_MEDIA.welcomeVideo ??
  toRemoteVideoSource(runtimeConfig.welcomeVideoUrl) ??
  introVideoSource;

export const founderMedia = {
  founderImageSource,
  introVideoSource,
  welcomeVideoSource,
  welcomePosterSource,
  usingSampleFounderImage: !founderImageSource,
  usingSampleIntroVideo: !introVideoSource,
  usingSampleWelcomeVideo: !welcomeVideoSource,
};
