import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import starlight from '@astrojs/starlight';
import { readFileSync } from 'node:fs';
import { safeMarkdown } from './safe-markdown.mjs';

const contexts = JSON.parse(readFileSync(new URL('./generated-content-map.json',import.meta.url),'utf8'));

const sidebar = JSON.parse(readFileSync(new URL('./generated-navigation.json',import.meta.url),'utf8'));

export default defineConfig({
  output: 'static',
  markdown: { processor: unified({ remarkPlugins: [[safeMarkdown, { contexts }]] }) },
  integrations: [
    starlight({
      title: 'KaririCode Engineering Portal',
      logo: { src: './src/assets/kariri-mark.svg', alt: 'KaririCode' },
      description: 'Trust, where skill meets purpose. Source-driven engineering documentation.',
      customCss: ['./src/styles/portal.css', './src/styles/sertao.css'],
      head: [{ tag: 'script', attrs: { type: 'module', src: '/portal-scroll-accessibility.js' } }],
      sidebar: [...sidebar, { label: 'Engineering centers', items: [{ label: 'Ecosystem', link: '/centers/ecosystem/' }, { label: 'Architecture', link: '/centers/architecture/' }, { label: 'Engineering', link: '/centers/engineering/' }, { label: 'Observatory', link: '/centers/observatory/' }] }],
    }),
  ],
});
