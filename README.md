# Qianyue Wu · Personal Homepage

The personal homepage of **Qianyue Wu (wuqianyue)**, sharing my research interests, research experience, education, and publications in statistics and machine learning.

**Visit the website: [wuqianyue09.github.io](https://wuqianyue09.github.io/)**

## About

I am a master’s student in Applied Statistics at Beijing Normal University at Zhuhai. My research interests center on the theoretical foundations of machine learning, particularly Transformer architectures, attention mechanisms, and kernel methods and approximation.

## Local development

Built with [Astro](https://astro.build/) and deployed on GitHub Pages. Requires Node.js 22 or newer.

```sh
npm ci
npm run dev
```

Run `npm run build` to check and build the site, or `npm run preview` to preview the production build.

- Introduction: `src/pages/index.astro`
- Research and education: `src/data/profile.ts`
- Typography and layout: `src/styles/global.css`

## Reading Log

Open `/reading/` in development to preview the fictional records in `src/fixtures/reading/`.
Only the development server exposes the sample endpoints. A production build with no data URL shows an empty state.

Set `PUBLIC_READING_DATA_URL` at build time to the public v1 directory containing `summary.json`, `papers.json`, `index.json` and `daily/YYYY-MM.json`. This value is public. Never include credentials. For a separate origin, allow anonymous GET requests from the homepage.

The page loads Summary first and fetches Papers and Daily on demand. All published records are accessible even when collapsed. Filter private items before publishing.

## Design inspiration

The minimal layout and typography are inspired by [Benji Taylor](https://benji.org/) and [Ben Sage](https://sage.me/).
