import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import starlight from '@astrojs/starlight';
import { readFileSync } from 'node:fs';
import { safeMarkdown } from './safe-markdown.mjs';

const contexts = JSON.parse(readFileSync(new URL('./generated-content-map.json',import.meta.url),'utf8'));

const sidebar = JSON.parse(readFileSync(new URL('./generated-navigation.json',import.meta.url),'utf8'));

export default defineConfig({
  site: 'https://kariricode.org',
  output: 'static',
  markdown: { processor: unified({ remarkPlugins: [[safeMarkdown, { contexts }]] }) },
  integrations: [
    starlight({
      title: 'KaririCode Engineering Portal',
      logo: { light: './src/assets/kariricode-logo-light.avif', dark: './src/assets/kariricode-logo-dark.avif', replacesTitle: true },
      favicon: '/favicon.ico',
      description: 'Trust, where skill meets purpose. Source-driven engineering documentation.',
      customCss: ['@fontsource-variable/mulish', '@fontsource-variable/instrument-sans', '@fontsource-variable/spline-sans-mono', './src/styles/portal.css', './src/styles/stitch.css'],
      components: { Header: './src/components/PortalHeader.astro', Hero: './src/components/PortalHero.astro' },
      head: [
        { tag: 'link', attrs: { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32x32.png' } },
        { tag: 'link', attrs: { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' } },
        { tag: 'script', attrs: { type: 'module', src: '/portal-scroll-accessibility.js' } },
      ],
      sidebar: [...sidebar, { label: 'Engineering centers', items: [{ label: 'Ecosystem', link: '/centers/ecosystem/' }, { label: 'Architecture', link: '/centers/architecture/' }, { label: 'Engineering', link: '/centers/engineering/' }, { label: 'Observatory', link: '/centers/observatory/' }] }],
    }),
  ],
});
