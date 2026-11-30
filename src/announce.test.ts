import { beforeEach, describe, expect, test, vi } from 'vitest';

const voices = vi.hoisted(() => ({ list: [] as { lang: string }[] }));
const speak = vi.hoisted(() => vi.fn(async () => undefined));

vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => false, getPlatform: () => 'web' },
}));
vi.mock('@capacitor-community/text-to-speech', () => ({
  TextToSpeech: {
    getSupportedVoices: async () => ({ voices: voices.list }),
    getSupportedLanguages: async () => ({ languages: voices.list.map((v) => v.lang) }),
    speak,
    stop: async () => undefined,
    openInstall: async () => undefined,
  },
}));

import { pickArabic, voiceQuality } from './announce';

async function load() {
  vi.resetModules();
  return import('./announce');
}

describe('Arabic voice quality', () => {
  const v = (lang: string, voiceURI: string, name = '') => ({ lang, voiceURI, name });

  test('premium beats enhanced beats basic, whatever the order', () => {
    const list = [
      v('ar-001', 'com.apple.voice.compact.ar-001.Maged'),
      v('ar-001', 'com.apple.voice.premium.ar-001.Majed'),
      v('ar-001', 'com.apple.voice.enhanced.ar-001.Majed'),
    ];
    expect(pickArabic(list)).toMatchObject({ voice: 1, quality: 3, apple: true });
  });
  test('an enhanced voice in another dialect beats a basic Saudi one', () => {
    const list = [
      v('ar-SA', 'com.apple.voice.compact.ar-SA.Maged'),
      v('ar-001', 'com.apple.voice.enhanced.ar-001.Majed'),
    ];
    expect(pickArabic(list)).toMatchObject({ voice: 1, quality: 2 });
  });
  test('reads quality from the name when the identifier has none', () => {
    expect(voiceQuality({ lang: 'ar', name: 'Majed (Enhanced)' })).toBe(2);
  });
  test('no Arabic voice gives null', () => {
    expect(pickArabic([v('en-US', 'com.apple.voice.premium.en-US.Zoe')])).toBeNull();
  });
});

describe('speech unlock on first tap', () => {
  test('plays one silent utterance on the first tap only', async () => {
    const spoken: { text: string; volume: number }[] = [];
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: { speak: (u: { text: string; volume: number }) => spoken.push(u), getVoices: () => [] },
    });
    class Utterance {
      text: string;
      volume = 1;
      constructor(t: string) {
        this.text = t;
      }
    }
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, value: Utterance });
    const m = await load();
    m.unlockSpeechOnFirstTap();
    expect(spoken).toHaveLength(0);
    document.dispatchEvent(new Event('touchend'));
    document.dispatchEvent(new Event('click'));
    document.dispatchEvent(new Event('touchend'));
    expect(spoken).toHaveLength(1);
    expect(spoken[0].volume).toBe(0);
  });
});

describe('voice status', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: { getVoices: () => voices.list, addEventListener: () => undefined },
    });
  });
  test('only a basic Apple Arabic voice reports basic', async () => {
    voices.list = [{ lang: 'ar-001', voiceURI: 'com.apple.voice.compact.ar-001.Maged' } as never];
    const m = await load();
    expect(await m.arabicVoiceStatus()).toBe('basic');
  });
  test('an enhanced Apple Arabic voice reports ok', async () => {
    voices.list = [{ lang: 'ar-001', voiceURI: 'com.apple.voice.enhanced.ar-001.Majed' } as never];
    const m = await load();
    expect(await m.arabicVoiceStatus()).toBe('ok');
  });
});

describe('Arabic voice selection on the web', () => {
  beforeEach(() => {
    speak.mockClear();
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: { getVoices: () => voices.list, addEventListener: () => undefined },
    });
  });

  test('prefers ar-SA over other Arabic voices', async () => {
    voices.list = [{ lang: 'en-US' }, { lang: 'ar-EG' }, { lang: 'ar-SA' }];
    const m = await load();
    expect(await m.arabicVoiceStatus()).toBe('ok');
    await m.announce('لنا 10');
    expect(speak).toHaveBeenCalledWith(expect.objectContaining({ lang: 'ar-SA', voice: 2 }));
  });

  test('falls back to any Arabic voice', async () => {
    voices.list = [{ lang: 'en-US' }, { lang: 'ar_AE' }];
    const m = await load();
    await m.announce('لنا 10');
    expect(speak).toHaveBeenCalledWith(expect.objectContaining({ lang: 'ar_AE', voice: 1 }));
  });

  test('stays silent and reports missing without an Arabic voice', async () => {
    voices.list = [{ lang: 'en-US' }];
    const m = await load();
    expect(await m.arabicVoiceStatus()).toBe('missing');
    await m.announce('لنا 10');
    expect(speak).not.toHaveBeenCalled();
  });
});
