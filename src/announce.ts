import { TextToSpeech } from '@capacitor-community/text-to-speech';
import { Capacitor } from '@capacitor/core';

/** What the device can do for Arabic speech. */
export type VoiceStatus = 'ok' | 'missing' | 'unsupported';

interface ArabicVoice {
  lang: string;
  /** Index into the plugin's voice list (web only). */
  voice?: number;
}

const norm = (l: string) => l.replace('_', '-').toLowerCase();
const isArabic = (l: string) => norm(l).startsWith('ar');
/** Prefer Saudi Arabic, then any other Arabic. */
const rank = (l: string) => (norm(l) === 'ar-sa' ? 0 : 1);

/** Browsers load their voice list in the background; wait for it briefly. */
function voicesReady(): Promise<void> {
  const s = window.speechSynthesis;
  if (!s || s.getVoices().length) return Promise.resolve();
  return new Promise((resolve) => {
    const t = window.setTimeout(resolve, 2000);
    s.addEventListener(
      'voiceschanged',
      () => {
        window.clearTimeout(t);
        resolve();
      },
      { once: true },
    );
  });
}

async function findArabic(): Promise<ArabicVoice | null | 'unsupported'> {
  try {
    if (Capacitor.isNativePlatform()) {
      const { languages } = await TextToSpeech.getSupportedLanguages();
      const ar = languages.filter(isArabic).sort((a, b) => rank(a) - rank(b));
      return ar.length ? { lang: ar[0] } : null;
    }
    if (!('speechSynthesis' in window)) return 'unsupported';
    await voicesReady();
    const { voices } = await TextToSpeech.getSupportedVoices();
    let best = -1;
    voices.forEach((v, i) => {
      if (isArabic(v.lang) && (best < 0 || rank(v.lang) < rank(voices[best].lang))) best = i;
    });
    return best >= 0 ? { lang: voices[best].lang, voice: best } : null;
  } catch {
    return 'unsupported';
  }
}

let cached: Promise<ArabicVoice | null | 'unsupported'> | null = null;
function arabic() {
  if (!cached) {
    cached = findArabic().then((r) => {
      // a missing voice may still be installed later, so look again next time
      if (r === null) cached = null;
      return r;
    });
  }
  return cached;
}

export async function arabicVoiceStatus(): Promise<VoiceStatus> {
  const r = await arabic();
  if (r === 'unsupported') return 'unsupported';
  return r ? 'ok' : 'missing';
}

/** Speak an announcement in Arabic. Stays silent when the device has no Arabic voice. */
export async function announce(text: string): Promise<void> {
  try {
    const ar = await arabic();
    if (!ar || ar === 'unsupported') return;
    await TextToSpeech.stop().catch(() => undefined);
    await TextToSpeech.speak({
      text,
      lang: ar.lang,
      voice: ar.voice,
      rate: 0.95,
      pitch: 1.0,
      volume: 1.0,
      category: 'playback',
    });
  } catch (e) {
    console.warn('Announcement failed', e);
  }
}

export function stopAnnouncements(): void {
  TextToSpeech.stop().catch(() => undefined);
}

/** Android only: opens the system screen for installing text-to-speech voices. */
export function openVoiceInstall(): void {
  TextToSpeech.openInstall().catch(() => undefined);
}

export const canOpenVoiceInstall = () => Capacitor.getPlatform() === 'android';
