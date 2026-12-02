import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import { invalidateSoundEffectAudioMode } from '../hooks/useSoundEffects';

const CHIME = require('../../assets/sounds/launch-chime.wav');

/**
 * Soft two-note chime synced to the coin's shine. It respects the iPhone
 * silent switch (playsInSilentMode: false) and mixes with other audio, so it
 * never interrupts the student's music. Any failure is silent: the launch
 * must never depend on audio.
 */
export async function playLaunchChime(): Promise<void> {
  try {
    if (Platform.OS !== 'web' && !requireOptionalNativeModule('ExpoAudio')) return;
    const audio = require('expo-audio') as typeof import('expo-audio');
    await audio.setAudioModeAsync({
      playsInSilentMode: false,
      interruptionMode: 'mixWithOthers',
      shouldPlayInBackground: false,
      allowsRecording: false,
    }).catch(() => {});
    // Practice sound effects re-apply their own audio session next time they play.
    invalidateSoundEffectAudioMode();
    const player = audio.createAudioPlayer(CHIME);
    player.volume = 0.55;
    player.play();
    setTimeout(() => {
      try { player.remove(); } catch { /* already released */ }
    }, 3000);
  } catch {
    // Audio is decoration only.
  }
}
