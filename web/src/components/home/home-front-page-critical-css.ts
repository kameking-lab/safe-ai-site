export const homeFrontPageClasses = {
  paths: "home-front-paths",
  example: "home-front-example",
  scope: "home-front-scope",
  root: "home-front-root",
  wrap: "home-front-wrap",
  hero: "home-front-hero",
  heroHeading: "home-front-hero-heading",
  shiftTools: "home-front-shift-tools",
  ky: "home-front-ky",
  free: "home-front-free",
  modes: "home-front-modes",
  risk: "home-front-risk",
  research: "home-front-research",
  search: "home-front-search",
  strengths: "home-front-strengths",
  news: "home-front-news",
  newsHeading: "home-front-news-heading",
  newsGrid: "home-front-news-grid",
  source: "home-front-source",
  chips: "home-front-chips",
  accidentTag: "home-front-accident-tag",
  lawTag: "home-front-law-tag",
  unverified: "home-front-unverified",
  guides: "home-front-guides",
  features: "home-front-features",
} as const;

export const homeFrontPageCss = String.raw`
.home-front-root {
  --home-bg: #f3f0e6;
  --home-surface: #fffdf6;
  --home-line: #dcd5bf;
  --home-text: #1d261f;
  --home-sub: #4f5a4c;
  --home-band: #14402f;
  --home-band-sub: #cfe3c4;
  --home-ky: #1f5a42;
  --home-ky-line: #3d7a5f;
  --home-paper: #fff8df;
  --home-paper-text: #1d261f;
  --home-today: #0e3123;
  --home-card: #fffaea;
  --home-card-line: #e2d8b5;
  --home-chip: #eef0e4;
  --home-accent: #2f6b3a;
  --home-on-accent: #fff;
  --home-accident: #b42318;
  --home-on-accident: #fff;
  --home-law: #1f4e8c;
  --home-on-law: #fff;
  background: var(--home-bg);
  color: var(--home-text);
}
.dark .home-front-root {
  --home-bg: #121814;
  --home-surface: #1b231d;
  --home-line: #34413a;
  --home-text: #eef2ea;
  --home-sub: #b9c4b3;
  --home-band: #0d2a1f;
  --home-band-sub: #b9d8aa;
  --home-ky: #1a4a36;
  --home-ky-line: #2f6a51;
  --home-paper: #2a2a1e;
  --home-paper-text: #fbf5dc;
  --home-today: #08201a;
  --home-card: #1f281f;
  --home-card-line: #3a4a3a;
  --home-chip: #27322a;
  --home-accent: #9fd28a;
  --home-on-accent: #10200f;
  --home-accident: #f28b82;
  --home-on-accident: #2a0e0b;
  --home-law: #8db8f0;
  --home-on-law: #0d1d33;
}
.home-front-wrap { width: 100%; max-width: 1200px; margin-inline: auto; padding-inline: 16px; }
.home-front-hero { background: var(--home-band); color: white; padding-block: 18px 20px; }
.home-front-hero-heading { display: flex; align-items: center; gap: 8px; justify-content: space-between; margin-bottom: 12px; }
.home-front-hero-heading p { text-wrap: balance; color: var(--home-band-sub); font-size: .75rem; font-weight: 700; }
.home-front-hero-heading h1 { font-size: 1.5rem; font-weight: 900; }
.home-front-hero-heading img { flex: none; width: 68px; height: 68px; object-fit: contain; margin-bottom: -8px; }
.home-front-shift-tools { display: grid; gap: 12px; }
.home-front-ky {
  display: grid; gap: 4px 20px; padding: 14px;
  border: 1px solid var(--home-ky-line); border-radius: 16px; background: var(--home-ky);
}
.home-front-ky h2 { font-size: 1.375rem; font-weight: 900; }
.home-front-ky p { font-size: .8125rem; line-height: 1.6; color: var(--home-band-sub); }
.home-front-ky .home-front-free { margin-top: 6px; font-size: .75rem; }
.home-front-modes { display: grid; grid-template-columns: repeat(3, minmax(0,1fr)); gap: 8px; margin-top: 8px; }
.home-front-modes a {
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px;
  min-height: 72px; border-radius: 12px; background: var(--home-paper);
  color: var(--home-paper-text); font-size: .8125rem; font-weight: 700; text-align: center;
}
.home-front-modes svg { width: 26px; height: 26px; }
.home-front-risk {
  display: flex; align-items: center; gap: 12px; min-height: 60px; padding: 12px 14px;
  border-radius: 14px; background: var(--home-today); color: white;
}
.home-front-risk svg { flex: none; width: 26px; height: 26px; }
.home-front-risk strong { display: block; }
.home-front-risk small { color: var(--home-band-sub); font-size: .75rem; }
.home-front-research { padding-block: 20px; scroll-margin-top: 5rem; }
.home-front-research h2, .home-front-paths h2 { font-size: 1.125rem; font-weight: 900; }
.home-front-scope { display: block; font-size: .875rem; color: var(--home-sub); margin-bottom: 8px; }
.home-front-hero-heading h1 + p { color: white; font-size: .9375rem; font-weight: 500; }
.home-front-paths { padding-block: 22px 8px; }
.home-front-example { padding: 18px; border-inline-start: 4px solid var(--home-accent); background: var(--home-surface); margin-bottom: 24px; }
.home-front-example p { margin-top: 6px; line-height: 1.75; }
.home-front-example p + p, .home-front-paths small { display: block; color: var(--home-sub); font-size: .875rem; font-weight: 500; }
.home-front-paths nav { display: grid; gap: 10px; margin-top: 12px; }
.home-front-paths a { display: flex; align-items: center; justify-content: space-between; min-height: 44px; color: var(--home-accent); font-weight: 800; }
.home-front-paths svg { width: 18px; flex: none; }
.home-front-paths nav a { padding: 14px; background: var(--home-surface); border: 1px solid var(--home-line); border-radius: 12px; }
@media (min-width: 540px) {
  .home-front-paths nav { grid-template-columns: repeat(2,minmax(0,1fr)); }
}
@media (min-width: 960px) {
  .home-front-paths nav { grid-template-columns: repeat(4,minmax(0,1fr)); }
  .home-front-example { display: flex; align-items: center; justify-content: space-between; gap: 24px; }
  .home-front-example a { flex: none; }
}
.home-front-search {
  display: flex; align-items: center; gap: 8px; padding: 4px 5px 4px 12px;
  background: var(--home-surface); border: 2px solid var(--home-accent); border-radius: 999px;
  color: var(--home-sub); min-height: 54px;
}
.home-front-search input { flex: 1; min-width: 0; color: var(--home-text); font-size: 1rem; }
.home-front-search input::placeholder { color: var(--home-sub); opacity: 1; font-size: .8125rem; }
.home-front-search button {
  min-height: 44px; padding-inline: 14px; border-radius: 999px; background: var(--home-accent);
  color: var(--home-on-accent); font-size: .875rem; font-weight: 700; cursor: pointer;
}
.home-front-strengths { display: grid; grid-template-columns: repeat(3, minmax(0,1fr)); gap: 8px; margin-top: 14px; }
.home-front-strengths a {
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px;
  min-width: 0; min-height: 115px; padding: 8px 5px; text-align: center; font-size: .8125rem;
  border: 1px solid var(--home-card-line); border-radius: 14px; background: var(--home-card);
}
.home-front-strengths img { width: 56px; height: 56px; object-fit: contain; }
.home-front-strengths strong span { display: block; }
.home-front-strengths small { display: none; color: var(--home-sub); }
.home-front-news { padding-block: 18px 20px; background: var(--home-surface); border-block: 1px solid var(--home-line); }
.home-front-news-heading { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; }
.home-front-news-heading h2 { font-size: 1.125rem; font-weight: 900; }
.home-front-news-heading img { width: 38px; height: 38px; object-fit: contain; }
.home-front-news-grid { display: grid; gap: 10px; }
.home-front-news-grid article { min-width: 0; padding: 12px; border: 1px solid var(--home-line); border-radius: 14px; }
.home-front-news-grid [data-lp-news="accident"] { min-height: 9rem; overflow-wrap: anywhere; }
.home-front-news-grid h3 { font-size: 1rem; font-weight: 700; line-height: 1.5; }
.home-front-news-grid h3 a, .home-front-source { text-underline-offset: 3px; }
.home-front-news-grid h3 a:hover, .home-front-source { text-decoration: underline; }
.home-front-chips { display: flex; flex-wrap: wrap; gap: 5px; margin-bottom: 8px; font-size: .75rem; font-weight: 700; }
.home-front-chips > * { max-width: 100%; padding: 2px 8px; border-radius: 999px; background: var(--home-chip); color: var(--home-sub); }
.home-front-chips a { display: inline-flex; align-items: center; min-height: 28px; }
.home-front-chips .home-front-accident-tag { background: var(--home-accident); color: var(--home-on-accident); }
.home-front-chips .home-front-law-tag { background: var(--home-law); color: var(--home-on-law); }
.home-front-chips .home-front-unverified { background: transparent; box-shadow: inset 0 0 0 1px var(--home-line); }
.home-front-guides { padding-block: 12px 20px; }
.home-front-features {
  display: flex; align-items: center; justify-content: center; gap: 6px;
  min-height: 48px; padding-inline: 14px; border: 1px solid var(--home-line);
  border-radius: 14px; background: var(--home-surface); color: var(--home-accent); font-weight: 700;
}
.home-front-root :is(a, input, button):focus-visible { outline: 2px solid currentColor; outline-offset: 3px; }
.home-front-root :is(a, button):hover { text-decoration: underline; }
@media (min-width: 768px) {
  .home-front-wrap { padding-inline: 24px; }
  .home-front-hero { padding-block: 28px 36px; }
  .home-front-hero-heading { margin-bottom: 18px; }
  .home-front-hero-heading p { font-size: .875rem; }
  .home-front-hero-heading h1 { font-size: 2.125rem; }
  .home-front-hero-heading img { width: 110px; height: 110px; margin-bottom: -14px; }
  .home-front-shift-tools { grid-template-columns: 2fr 1fr; gap: 16px; }
  .home-front-ky { padding: 20px; }
  .home-front-ky h2 { font-size: 1.5rem; }
  .home-front-risk { padding: 20px; gap: 16px; }
  .home-front-risk svg { width: 40px; height: 40px; }
  .home-front-risk strong { font-size: 1.1875rem; }
  .home-front-research { padding-block: 30px; }
  .home-front-search { min-height: 60px; padding-inline: 20px 8px; }
  .home-front-search button { padding-inline: 26px; }
  .home-front-search input::placeholder { font-size: 1rem; }
  .home-front-strengths { gap: 16px; margin-top: 24px; }
  .home-front-strengths a { flex-direction: row; justify-content: start; gap: 16px; text-align: left; padding: 16px; font-size: 1rem; }
  .home-front-strengths strong span { display: inline; }
  .home-front-strengths small { display: block; margin-top: 4px; }
  .home-front-news { padding-block: 26px 32px; }
  .home-front-news-heading h2 { font-size: 1.375rem; }
  .home-front-news-heading img { width: 52px; height: 52px; }
  .home-front-news-grid { grid-template-columns: repeat(2,minmax(0,1fr)); gap: 16px; }
  .home-front-news-grid article { padding: 18px; }
  .home-front-guides { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .home-front-features { white-space: nowrap; }
}
@media (min-width: 1100px) {
  .home-front-ky { grid-template-columns: minmax(0,1fr) minmax(265px, 1.15fr); align-content: center; }
  .home-front-ky p { font-size: .875rem; }
  .home-front-ky .home-front-free { grid-column: 1; margin-top: 0; }
  .home-front-modes { grid-column: 2; grid-row: 1 / span 3; margin-top: 0; gap: 10px; }
  .home-front-modes a { min-height: 92px; font-size: .9375rem; }
  .home-front-strengths img { width: 92px; height: 92px; }
}

[data-app-shell]:has(.home-front-root) [data-home-search-shortcut] { display: none; }
[data-app-shell]:has(.home-front-root) [data-home-brand] [data-compact-text] { font-size: .875rem; color: inherit; }
[data-app-shell]:has(.home-front-root) [data-home-compact-footer] { display: block; max-width: 1200px; margin-inline: auto; padding: 10px 16px; }
[data-app-shell]:has(.home-front-root) .footer-inner { display: none; }
[data-app-shell]:has(.home-front-root) .footer-shell { background: #182820; }
.dark [data-app-shell]:has(.home-front-root) .footer-shell { background: #0b100d; }
@media (max-width: 1023px) {
  [data-app-shell]:has(.home-front-root) #main-content { padding-bottom: 0; }
  [data-app-shell]:has(.home-front-root) .footer-shell { padding-bottom: calc(4rem + env(safe-area-inset-bottom)); }
}
@media (min-width: 1024px) {
  [data-app-shell]:has(.home-front-root) { grid-template-columns: minmax(0,1fr); }
  [data-app-shell]:has(.home-front-root) [data-site-sidebar] { display: none; }
  [data-app-shell]:has(.home-front-root) [data-home-desktop-header] { display: flex; }
  [data-app-shell]:has(.home-front-root) [data-site-header-slot],
  [data-app-shell]:has(.home-front-root) #main-content,
  [data-app-shell]:has(.home-front-root) [data-site-footer-slot] { grid-column: 1; }
  [data-app-shell]:has(.home-front-root) #main-content > div { max-width: none; }
  [data-app-shell]:has(.home-front-root) [data-home-compact-footer] { padding-inline: 24px; }
}
`;
