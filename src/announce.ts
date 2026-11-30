import { TextToSpeech } from '@capacitor-community/text-to-speech';
import { Capacitor } from '@capacitor/core';

/**
 * What the device can do for Arabic speech:
 * - ok: a good Arabic voice is in use
 * - basic: only Apple's basic (compact) Arabic voice is installed; a better one can be downloaded
 * - missing: no Arabic voice at all
 * - unsupported: no speech support
 */
export type VoiceStatus = 'ok' | 'basic' | 'missing' | 'unsupported';

interface ArabicVoice {
  lang: string;
  /** Index into the plugin's voice list (web and iOS). */
  voice?: number;
  quality: number;
  apple: boolean;
}

interface VoiceInfo {
  lang: string;
  name?: string;
  voiceURI?: string;
}

const norm = (l: string) => l.replace('_', '-').toLowerCase();
const isArabic = (l: string) => norm(l).startsWith('ar');

/** 3 premium, 2 enhanced, 1 basic or unknown. Apple puts the quality in the voice identifier. */
export function voiceQuality(v: VoiceInfo): number {
  const id = `${v.voiceURI ?? ''} ${v.name ?? ''}`.toLowerCase();
  if (id.includes('premium')) return 3;
  if (id.includes('enhanced')) return 2;
  return 1;
}
const isApple = (v: VoiceInfo) => (v.voiceURI ?? '').startsWith('com.apple.');

/** Best Arabic voice: highest quality first, then Saudi Arabic, then list order. */
export function pickArabic(voices: VoiceInfo[]): ArabicVoice | null {
  let best = -1;
  const score = (v: VoiceInfo) => voiceQuality(v) * 10 + (norm(v.lang) === 'ar-sa' ? 1 : 0);
  voices.forEach((v, i) => {
    if (isArabic(v.lang) && (best < 0 || score(v) > score(voices[best]))) best = i;
  });
  if (best < 0) return null;
  const v = voices[best];
  return { lang: v.lang, voice: best, quality: voiceQuality(v), apple: isApple(v) };
}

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
    const platform = Capacitor.getPlatform();
    if (platform === 'android') {
      // Android voice names don't carry a quality, so let the system pick its Arabic voice
      const { languages } = await TextToSpeech.getSupportedLanguages();
      const ar = languages.filter(isArabic).sort((a, b) => (norm(a) === 'ar-sa' ? -1 : norm(b) === 'ar-sa' ? 1 : 0));
      return ar.length ? { lang: ar[0], quality: 2, apple: false } : null;
    }
    if (platform === 'web') {
      if (!('speechSynthesis' in window)) return 'unsupported';
      await voicesReady();
    }
    const { voices } = await TextToSpeech.getSupportedVoices();
    return pickArabic(voices);
  } catch {
    return 'unsupported';
  }
}

let cached: Promise<ArabicVoice | null | 'unsupported'> | null = null;
function arabic() {
  if (!cached) {
    cached = findArabic().then((r) => {
      // look again next time when there's no voice or only a basic one: a better one may be downloaded meanwhile
      if (r === null || (r !== 'unsupported' && r.quality < 2)) cached = null;
      return r;
    });
  }
  return cached;
}

export async function arabicVoiceStatus(): Promise<VoiceStatus> {
  const r = await arabic();
  if (r === 'unsupported') return 'unsupported';
  if (!r) return 'missing';
  return r.apple && r.quality < 2 ? 'basic' : 'ok';
}

/** Speak an announcement in Arabic with the best voice available. Silent when there is no Arabic voice. */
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

const UNLOCK_EVENTS = ['touchend', 'pointerup', 'click', 'keydown'] as const;

/**
 * Web only. Safari (and the iPhone home-screen app) only lets a page speak if speech is first started
 * straight from a tap. Announcements look up the best voice before speaking, which can break that link,
 * so on the very first tap this plays a silent utterance right away; after that every announcement is allowed.
 */
export function unlockSpeechOnFirstTap(): void {
  if (Capacitor.isNativePlatform() || !('speechSynthesis' in window)) return;
  const unlock = () => {
    UNLOCK_EVENTS.forEach((e) => document.removeEventListener(e, unlock, true));
    try {
      const u = new SpeechSynthesisUtterance(' ');
      u.volume = 0;
      window.speechSynthesis.speak(u);
    } catch {
      /* speech not available */
    }
  };
  UNLOCK_EVENTS.forEach((e) => document.addEventListener(e, unlock, { capture: true, passive: true }));
}
