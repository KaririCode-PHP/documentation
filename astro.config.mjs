import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import starlight from '@astrojs/starlight';
import { readFileSync } from 'node:fs';
import { safeMarkdown } from './safe-markdown.mjs';
import geoIntegration from './geo-integration.mjs';
import { THEME_COLOR } from './site-identity.mjs';

const contexts = JSON.parse(readFileSync(new URL('./generated-content-map.json',import.meta.url),'utf8'));

const sidebar = JSON.parse(readFileSync(new URL('./generated-navigation.json',import.meta.url),'utf8'));

export default defineConfig({
  site: 'https://kariricode.org',
  output: 'static',
  // smartypants off: it rewrote CLI flags in prose ("kcode init --config") as em dashes.
  markdown: { processor: unified({ smartypants: false, remarkPlugins: [[safeMarkdown, { contexts }]] }) },
  integrations: [
    starlight({
      title: 'KaririCode',
      logo: { light: './src/assets/kariricode-logo-light.avif', dark: './src/assets/kariricode-logo-dark.avif', replacesTitle: true },
      favicon: '/favicon.ico',
      description: 'Documentation of the KaririCode Framework PHP components: API reference, architecture maps, decision records and guides, built from each source.',
      customCss: ['@fontsource-variable/mulish', '@fontsource-variable/instrument-sans', '@fontsource-variable/spline-sans-mono', './src/styles/portal.css', './src/styles/stitch.css', './src/styles/product.css'],
      components: { ThemeProvider: './src/components/ThemeProvider.astro', Header: './src/components/PortalHeader.astro', Sidebar: './src/components/PortalSidebar.astro', Hero: './src/components/PortalHero.astro', PageTitle: './src/components/PortalPageTitle.astro', Footer: './src/components/PortalFooter.astro' },
      routeMiddleware: './src/route-seo.ts',
      head: [
        { tag: 'link', attrs: { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32x32.png' } },
        { tag: 'link', attrs: { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' } },
        { tag: 'script', attrs: { type: 'module', src: '/portal-scroll-accessibility.js' } },
        { tag: 'meta', attrs: { name: 'color-scheme', content: 'dark light' } },
        { tag: 'meta', attrs: { name: 'theme-color', content: THEME_COLOR.dark, media: '(prefers-color-scheme: dark)' } },
        { tag: 'meta', attrs: { name: 'theme-color', content: THEME_COLOR.light, media: '(prefers-color-scheme: light)' } },
        { tag: 'meta', attrs: { name: 'referrer', content: 'strict-origin-when-cross-origin' } },
      ],
      sidebar: [...sidebar, { label: 'Engineering centers', items: [{ label: 'Ecosystem', link: '/centers/ecosystem/' }, { label: 'Architecture', link: '/centers/architecture/' }, { label: 'Engineering', link: '/centers/engineering/' }, { label: 'Observatory', link: '/centers/observatory/' }] }],
    }),
    geoIntegration(),
  ],
});
