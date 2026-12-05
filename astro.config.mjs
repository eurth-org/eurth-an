// @ts-check
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';

// https://astro.build/config
export default defineConfig({
  site: 'https://an.eurth.org',
  output: 'server',
  // Clean URLs without a trailing slash: /organs is served from organs.html.
  trailingSlash: 'never',
  build: { format: 'file' },
  adapter: cloudflare({
    // Optimise images at build time; no Cloudflare Images binding needed.
    imageService: 'compile',
  }),
  // Login (phase 4) uses its own signed cookie, so Astro sessions and their KV binding stay off.
  session: false,
});
