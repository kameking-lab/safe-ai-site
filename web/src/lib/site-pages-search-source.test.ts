import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import { describe, it, expect } from 'vitest';
import { readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  getSitePageSearchEntries,
  EXTRA_DESTINATION_PAGES,
} from './site-pages-search-source';
import { FLAGSHIP_FEATURES } from '@/config/flagship-nav';
import {
  isPublicRouteAvailable,
  isQuarantinedPublicPath,
} from '@/lib/public-content-policy';
import { FEATURE_SEARCH_GROUPS } from '@/config/feature-portfolio';
import sitemap from '../app/sitemap';

/**
 * 機能ページ横断検索の drift ガード（コンテンツと同じ「発見性の穴を CI で塞ぐ」方針）。
 *
 * FLAGSHIP_FEATURES（サイドバー/トップ機能ナビの正本）を射影して横断検索へ機能ページを収載する。
 * ここでは (1) 全 url が実在ルートへ解決＝幽霊URL 0、(2) 主要機能が漏れなく収載、(3) 重複除去、
 * (4) 非空 を機械固定する。機能追加時に検索へ結線し忘れる／削除でデッドURLが残る穴を検知する。
 */
describe('site-pages-search-source（機能ページ射影の drift ガード）', () => {
  const entries = getSitePageSearchEntries();

  // src/app 配下を走査し、page.* を持つルートのセグメント列（route group 除去・動的[x]保持）を集める。
  // 本テストは src/lib 配下にあるため app ディレクトリは相対解決する（sitemap ghost ガードと同方針）。
  const APP_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'app');

  function collectRoutePatterns(dir: string = APP_DIR, segs: string[] = []): string[][] {
    const dirEntries = readdirSync(dir, { withFileTypes: true });
    const patterns: string[][] = [];
    if (dirEntries.some((e) => e.isFile() && e.name.startsWith('page.'))) {
      patterns.push(segs);
    }
    for (const e of dirEntries) {
      if (!e.isDirectory()) continue;
      const name = e.name;
      if (name.startsWith('@') || name.startsWith('_')) continue;
      const isGroup = name.startsWith('(') && name.endsWith(')');
      patterns.push(...collectRoutePatterns(join(dir, name), isGroup ? segs : [...segs, name]));
    }
    return patterns;
  }

  function resolvesToRoute(pathname: string, patterns: string[][]): boolean {
    const segs = pathname.split('/').filter(Boolean);
    return patterns.some(
      (pat) =>
        pat.length === segs.length &&
        pat.every((p, i) => p === segs[i] || (p.startsWith('[') && p.endsWith(']'))),
    );
  }

  const patterns = collectRoutePatterns();

  it('主要機能ページを射影できている（非空・走査サニティ）', () => {
    // FLAGSHIP_FEATURES は 12 機能。subItems を含め目的地は 12 を優に超える。
    expect(entries.length).toBeGreaterThanOrEqual(FLAGSHIP_FEATURES.length);
    expect(patterns.length).toBeGreaterThan(150); // app 走査の失敗を早期検知
  });

  it('全 url が実在ルートへ解決する＝幽霊URL 0', () => {
    const unresolved = entries.map((e) => e.url).filter((url) => !resolvesToRoute(url.split(/[?#]/)[0], patterns));
    expect(unresolved, `実在ルートへ解決しない url: ${unresolved.join(', ')}`).toEqual([]);
  });

  it('quarantine中の業種ページを検索へ収載しない', () => {
    const industryUrls = entries
      .map((e) => e.url)
      .filter((url) => url.startsWith('/industries/'));
    expect(industryUrls).toEqual([]);
  });

  it('公開可能なFLAGSHIPだけを収載し、quarantine先を漏らさない', () => {
    const covered = new Set(entries.map((e) => e.url));
    const paths = FLAGSHIP_FEATURES.map((f) =>
      f.href.replace(/[#?].*$/, ''),
    );
    const missing = paths
      .filter(isPublicRouteAvailable)
      .filter((href) => !covered.has(href));
    const leaked = [...covered].filter(isQuarantinedPublicPath);
    expect(missing, `検索未収載の主要機能: ${missing.join(', ')}`).toEqual([]);
    expect(leaked, `quarantine URLが検索へ混入: ${leaked.join(', ')}`).toEqual([]);
  });

  it('url に重複が無い（同一ページの二重描画を防止）', () => {
    const urls = entries.map((e) => e.url);
    expect(new Set(urls).size).toBe(urls.length);
  });

  it('各エントリは title/subtitle/url を備え url は絶対パス', () => {
    for (const e of entries) {
      expect(e.title.trim().length, `title of ${e.id}`).toBeGreaterThan(0);
      expect(e.subtitle.trim().length, `subtitle of ${e.id}`).toBeGreaterThan(0);
      expect(e.url, `url of ${e.id}`).toMatch(/^\//);
    }
  });

  it('KY用紙intentは正規作成ツールを先頭候補にし、公開中のモデルケースも関連語で発見できる', () => {
    const paper = entries.find((entry) => entry.url === '/ky/paper');
    const examples = entries.find((entry) => entry.url === '/ky-examples');
    expect(paper?.keywords).toContain('KY用紙');
    expect(examples?.keywords).toContain('KY用紙');
    expect(examples?.subtitle).toContain('架空の学習例');
    expect(examples?.subtitle).not.toContain('synthetic');
  });

  it('全エントリがTier・role・status・8検索群の表示ラベルを保持する', () => {
    for (const e of entries) {
      expect([1, 2, 3], `tier of ${e.url}`).toContain(e.tier);
      expect(e.roleLabel.trim(), `roleLabel of ${e.url}`).not.toBe('');
      expect(e.statusLabel.trim(), `statusLabel of ${e.url}`).not.toBe('');
      expect(e.tierLabel, `tierLabel of ${e.url}`).toContain(`Tier ${e.tier}`);
      expect(FEATURE_SEARCH_GROUPS, `searchGroup of ${e.url}`).toContain(
        e.searchGroup,
      );
      expect(e.searchGroupLabel.trim(), `searchGroupLabel of ${e.url}`).not.toBe('');
      expect(e.keywords, `${e.url} にTierラベルがない`).toContain(e.tierLabel);
      expect(e.keywords, `${e.url} にroleラベルがない`).toContain(e.roleLabel);
      expect(e.keywords, `${e.url} にstatusラベルがない`).toContain(e.statusLabel);
    }
    expect(new Set(entries.map((e) => e.searchGroup))).toEqual(
      new Set(FEATURE_SEARCH_GROUPS),
    );
  });

  it('旧FLAGSHIP外の /risk・Visual KYT・自動化サンプル集約をportfolioから収載する', () => {
    const byUrl = new Map(entries.map((e) => [e.url, e]));
    expect(byUrl.get('/risk')).toMatchObject({
      tier: 1,
      role: 'flagship',
      searchGroup: 'tool',
    });
    expect(byUrl.get('/training/visual-ky')).toMatchObject({
      tier: 1,
      role: 'flagship',
      searchGroup: 'kyt',
    });
    if (PUBLIC_COMMERCE_PAUSED) {
      expect(byUrl.has('/automation-examples')).toBe(false);
      expect(byUrl.has('/services/automation')).toBe(false);
      return;
    }
    expect(byUrl.get('/automation-examples')).toMatchObject({
      tier: 3,
      role: 'automation-sample',
      searchGroup: 'automation-sample',
    });
  });

  it('Tier 4・quarantineを検索へ収載しない', () => {
    expect(entries.some((entry) => entry.tier === 4)).toBe(false);
    expect(entries.some((entry) => entry.url === '/e-learning')).toBe(false);
    expect(entries.some((entry) => entry.url === '/risk-prediction')).toBe(false);
    expect(entries.some((entry) => entry.url === '/work-environment-measurement')).toBe(
      false,
    );
  });

  /**
   * 補充分（EXTRA_DESTINATION_PAGES）の drift ガード。
   * FLAGSHIP ナビ外の目的地ページを手当てで載せるため、(1) 全 url が sitemap に実在＝indexable
   * ・薄い/noindex ページの混入 0（幽霊URL 0 より強い保証）、(2) ナビ正本と非重複（二重管理を防ぐ）、
   * (3) 期待の高検索意図ページ（助成金ハブ）が keyword 付きで結線されていることを固定する。
   */
  describe('補充: FLAGSHIP 外の indexable 目的地ページ', () => {
    const sitemapUrls = new Set(
      sitemap().map((e) => new URL(e.url).pathname.replace(/\/$/, '') || '/'),
    );

    it('全 url が sitemap に実在する＝indexable（薄い/noindex 混入 0）', () => {
      const notInSitemap = EXTRA_DESTINATION_PAGES.map((e) => e.url).filter(
        (url) => !sitemapUrls.has(url),
      );
      expect(notInSitemap, `sitemap 未収載の補充URL: ${notInSitemap.join(', ')}`).toEqual([]);
    });

    it('FLAGSHIP ナビのパスと重複しない（ナビ収載分の二重管理を回避）', () => {
      const navPaths = new Set<string>();
      for (const f of FLAGSHIP_FEATURES) {
        navPaths.add(f.href.replace(/[#?].*$/, ''));
        for (const sub of f.subItems) navPaths.add(sub.href.replace(/[#?].*$/, ''));
      }
      const overlap = EXTRA_DESTINATION_PAGES.map((e) => e.url).filter((url) =>
        navPaths.has(url),
      );
      expect(overlap, `ナビと重複する補充URL: ${overlap.join(', ')}`).toEqual([]);
    });

    it('助成金ハブ /subsidies が「助成金」「補助金」keyword 付きで結線されている', () => {
      const hub = entries.find((e) => e.url === '/subsidies');
      expect(hub, '/subsidies が射影されていない').toBeTruthy();
      expect(hub?.keywords).toContain('助成金');
      expect(hub?.keywords).toContain('補助金');
    });

    it('独立ハブ（新着情報 /whats-new・記録キット /site-records）がハブ概念語 keyword で結線されている', () => {
      // 機能名では引けてもハブ概念語（新着・記録キット）で 0 件だった独立ハブ。最新情報の入口／
      // 現場記録ツールの束を「その束を名指す語」で引けることを機械固定する（旧 0 件の是正証明）。
      const byUrl = new Map(entries.map((e) => [e.url, e]));
      const whatsNew = byUrl.get('/whats-new');
      expect(whatsNew, '/whats-new が射影されていない').toBeTruthy();
      expect(whatsNew?.keywords).toContain('新着情報');
      expect(whatsNew?.keywords).toContain('更新情報');
      const records = byUrl.get('/site-records');
      expect(records, '/site-records が射影されていない').toBeTruthy();
      expect(records?.keywords).toContain('記録キット');
      expect(records?.keywords).toContain('安全記録');
    });

    it('補充 url が最終射影（getSitePageSearchEntries）にすべて含まれる', () => {
      const covered = new Set(entries.map((e) => e.url));
      const missing = EXTRA_DESTINATION_PAGES.map((e) => e.url).filter(
        (url) => !covered.has(url),
      );
      expect(missing, `射影から漏れた補充URL: ${missing.join(', ')}`).toEqual([]);
    });

    it('対象ユーザー4類型のペルソナ別ポータル /for/<persona> が立場名 keyword で結線されている', () => {
      // 対象4類型の実務入口。立場名で 0 件
      // だった発見性の穴を塞ぐため、各ポータルが「その立場を名指す語」で引けることを機械固定する。
      const byUrl = new Map(entries.map((e) => [e.url, e]));
      const personaKeyword: Record<string, string> = {
        '/for/construction': '職長',
        '/for/solo': '一人親方',
        '/for/manager': '安全衛生担当',
        '/for/consultant': '社労士',
      };
      for (const [url, kw] of Object.entries(personaKeyword)) {
        const hub = byUrl.get(url);
        expect(hub, `${url} が射影されていない`).toBeTruthy();
        expect(hub?.keywords, `${url} に立場名 keyword「${kw}」が無い`).toContain(kw);
      }
    });
  });
});
