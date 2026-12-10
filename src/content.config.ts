import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { docsLoader, i18nLoader } from '@astrojs/starlight/loaders';
import { docsSchema, i18nSchema } from '@astrojs/starlight/schema';

// Search metadata written by prepare.mjs (seo-pages.mjs) for every generated
// component page and read by the route middleware (src/route-seo.ts).
const crumb = z.object({ name: z.string(), path: z.string() });
const searchMetadata = z.object({
  title: z.string(),
  kind: z.string(),
  format: z.string(),
  package: z.string(),
  version: z.string(),
  lang: z.enum(['en', 'pt-BR']),
  crumbs: z.array(crumb),
});

export const collections = {
  docs: defineCollection({
    loader: docsLoader({ generateId: ({ entry }) => entry.replace(/\.md$/, '') }),
    schema: docsSchema({ extend: z.object({ kc: searchMetadata.optional() }) }),
  }),
  i18n: defineCollection({ loader: i18nLoader(), schema: i18nSchema() }),
};
