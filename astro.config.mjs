import { defineConfig } from 'astro/config';

export default defineConfig({
  trailingSlash: 'always',
  // The security policy in nginx.conf blocks inline code, so scripts and styles must be files.
  build: { inlineStylesheets: 'never' },
  vite: { build: { assetsInlineLimit: 0 } },
});
