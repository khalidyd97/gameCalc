import legacy from '@vitejs/plugin-legacy';
import react from '@vitejs/plugin-react';
import { existsSync, readFileSync } from 'node:fs';
import type { Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

/** Adds the iPhone/iPad launch screens made by scripts/make-icons.mjs to index.html. */
function iosLaunchScreens(): Plugin {
  return {
    name: 'ios-launch-screens',
    transformIndexHtml() {
      const file = 'public/splash/links.json';
      if (!existsSync(file)) return [];
      const links: { href: string; media: string }[] = JSON.parse(readFileSync(file, 'utf8'));
      return links.map((l) => ({
        tag: 'link',
        attrs: { rel: 'apple-touch-startup-image', href: l.href, media: l.media },
        injectTo: 'head' as const,
      }));
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    legacy(),
    iosLaunchScreens(),
    VitePWA({
      // registered from main.tsx, and only on the web (not inside the native apps)
      injectRegister: null,
      // ask before switching to a new version, so a reload never wipes a hand being typed
      registerType: 'prompt',
      includeAssets: ['favicon.png', 'icons/apple-touch-icon.png', 'icons/icon.svg'],
      manifest: {
        id: '/',
        name: 'حاسبة بلوت',
        short_name: 'حاسبة بلوت',
        description: 'حاسبة نقاط البلوت: لنا ولهم، مع السجل والإعلان الصوتي',
        lang: 'ar',
        dir: 'rtl',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        display_override: ['standalone', 'minimal-ui'],
        orientation: 'portrait',
        theme_color: '#2b1814',
        background_color: '#2b1814',
        categories: ['games', 'utilities'],
        prefer_related_applications: false,
        launch_handler: { client_mode: ['navigate-existing', 'auto'] },
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: '/icons/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
        ],
        shortcuts: [
          {
            name: 'السجل',
            short_name: 'السجل',
            description: 'الصكات السابقة ونتائجها',
            url: '/history',
            icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
          },
        ],
        screenshots: [
          {
            src: '/screenshots/home-narrow.png',
            sizes: '1170x2532',
            type: 'image/png',
            form_factor: 'narrow',
            label: 'ورقة الحساب: لنا ولهم',
          },
          {
            src: '/screenshots/advanced-narrow.png',
            sizes: '1170x2532',
            type: 'image/png',
            form_factor: 'narrow',
            label: 'الإدخال المتقدم: صن وحكم والمشاريع',
          },
          {
            src: '/screenshots/history-narrow.png',
            sizes: '1170x2532',
            type: 'image/png',
            form_factor: 'narrow',
            label: 'سجل الصكات',
          },
          {
            src: '/screenshots/home-wide.png',
            sizes: '1280x800',
            type: 'image/png',
            form_factor: 'wide',
            label: 'حاسبة بلوت على الشاشة الكبيرة',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,woff2}'],
        // old-browser bundles are never used by browsers that run service workers;
        // launch screens and store screenshots are fetched by the system, not the app
        globIgnores: ['**/*-legacy-*.js', '**/polyfills-legacy-*.js', 'splash/**', 'screenshots/**'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/splash\//, /^\/screenshots\//, /^\/icons\//],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: './src/setupTests.ts',
    // Playwright e2e specs live in e2e/.
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
