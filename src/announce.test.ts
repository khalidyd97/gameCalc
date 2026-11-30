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

async function load() {
  vi.resetModules();
  return import('./announce');
}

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
