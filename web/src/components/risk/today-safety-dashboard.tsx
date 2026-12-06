"use client";

import Link from "next/link";
import { Cloud, CloudRain, LocateFixed, Shuffle, Snowflake, Sun } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import {
  officialAreaCandidateById, officialAreaCandidateByPrefectureIso,
  resolveOfficialAreaQuery, type OfficialAreaCandidate,
} from "@/lib/area/official-area-resolver";
import type { EnvironmentWbgtStatus } from "@/lib/heat-illness/environment-wbgt";
import { LAST_SAFETY_AREA_KEY } from "@/lib/ky/creator";
import {
  JMA_WARNING, JMA_PROBABILITY, JMA_EARTHQUAKE, TEMPERATURE_CHANGE, heatSeason, safetyLabels,
  type BriefingTopic, type TodaySafetyData, type SafetyLevel,
} from "@/lib/risk/today-safety-model";
import { todaySafetyClasses as styles } from "./today-safety-critical-css";

const shortDate = new Intl.DateTimeFormat("ja-JP", { month: "numeric", day: "numeric", timeZone: "Asia/Tokyo" });
const weekday = new Intl.DateTimeFormat("ja-JP", { weekday: "short", timeZone: "Asia/Tokyo" });
const dateValue = (date: string) => new Date(date + "T00:00:00+09:00");
const SCOPE_KEY = LAST_SAFETY_AREA_KEY + ":scope";
const LAST_TOPIC_KEY = "safe-ai:today-safety-first-topic";
const environment = "https://www.wbgt.env.go.jp/";
const timestamp = new Intl.DateTimeFormat("ja-JP", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Tokyo" });

function shuffleTopics(topics: BriefingTopic[], lastFirst: string | undefined): BriefingTopic[] {
  const items = [...topics];
  for (let index = items.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [items[index], items[other]] = [items[other], items[index]];
  }
  if (items.length > 1 && items[0].id === lastFirst) items.push(items.shift()!);
  return items;
}

function Unavailable({ href = JMA_WARNING, label = "気象庁で確認" }: { href?: string; label?: string }) {
  return <span>取得できませんでした　<a href={href}>{label}</a></span>;
}

function StatusCard({ title, level, detail, short }: {
  title: string; level?: SafetyLevel; detail: ReactNode; short?: boolean;
}) {
  return (
    <li className={styles.status} data-level={level} data-short={short}>
      <h3>{title}</h3>
      {level && <strong>{safetyLabels[level]}</strong>}
      <div>{detail}</div>
    </li>
  );
}

export function TodaySafetyDashboard({ initialAreaId, topics, today }: {
  initialAreaId: string | null; topics: BriefingTopic[]; today: string;
}) {
  const [area, setArea] = useState(() => initialAreaId ? officialAreaCandidateById(initialAreaId) : null);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(!initialAreaId);
  const [locationStatus, setLocationStatus] = useState("");
  const [locating, setLocating] = useState(false);
  const [order, setOrder] = useState(topics);
  const [result, setResult] = useState<{ areaId: string; data: TodaySafetyData | null } | null>(null);
  const [heat, setHeat] = useState<{ areaId: string; data: EnvironmentWbgtStatus | null } | null>(null);
  const [refresh, setRefresh] = useState(0);
  const locationRequest = useRef(0);
  const season = heatSeason(today);
  const areaId = area?.id;
  const scope = area?.resolutionLevel;
  const resultKey = areaId + ":" + scope;
  const currentResult = result && result.areaId === resultKey ? result : null;
  const latestHeat = heat && heat.areaId === areaId ? heat : null;

  const chooseArea = useCallback((next: OfficialAreaCandidate) => {
    locationRequest.current += 1;
    setArea(next);
    setEditing(false);
    setLocationStatus("");
    setLocating(false);
    setQuery("");
    try {
      localStorage.setItem(LAST_SAFETY_AREA_KEY, next.id);
      localStorage.setItem(SCOPE_KEY, next.resolutionLevel);
    } catch {}
    const url = new URL(window.location.href);
    url.searchParams.set("area", next.id);
    if (next.resolutionLevel === "prefecture") url.searchParams.set("scope", "prefecture");
    else url.searchParams.delete("scope");
    window.history.replaceState(window.history.state, "", url);
  }, []);

  const locate = useCallback(() => {
    const unavailable = "現在地を確認できません。地域を選んでください。";
    if (!navigator.geolocation) {
      setLocationStatus(unavailable);
      return;
    }
    const request = ++locationRequest.current;
    setLocating(true);
    setLocationStatus("現在地を確認しています…");
    const failed = () => {
      if (request !== locationRequest.current) return;
      setLocating(false);
      setLocationStatus(unavailable);
    };
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      void import("@/lib/area/browser-prefecture-resolver")
        .then(({ resolveBrowserPrefectureIso }) => resolveBrowserPrefectureIso(coords.longitude, coords.latitude))
        .then((iso) => {
          if (request !== locationRequest.current) return;
          const next = iso && officialAreaCandidateByPrefectureIso(iso);
          if (next) chooseArea(next);
          else failed();
        }).catch(failed);
    }, failed, { maximumAge: 300_000, timeout: 8_000, enableHighAccuracy: false });
  }, [chooseArea]);

  useEffect(() => {
    const request = locationRequest.current;
    const timer = setTimeout(() => {
      if (request !== locationRequest.current) return;
      let saved: string | null = initialAreaId;
      let scope = new URL(window.location.href).searchParams.get("scope");
      if (!saved) {
        try { saved = localStorage.getItem(LAST_SAFETY_AREA_KEY); scope = localStorage.getItem(SCOPE_KEY); } catch {}
      }
      const previous = saved && officialAreaCandidateById(saved, scope === "prefecture" ? "prefecture" : "municipality");
      if (previous) chooseArea(previous);
      else locate();
    }, 0);
    return () => { clearTimeout(timer); locationRequest.current += 1; };
  }, [initialAreaId, chooseArea, locate]);

  const remix = useCallback((previous?: string) => {
    const items = shuffleTopics(topics, previous);
    setOrder(items);
    if (items[0]) {
      try { sessionStorage.setItem(LAST_TOPIC_KEY, items[0].id); } catch {}
    }
  }, [topics]);

  useEffect(() => {
    const timer = setTimeout(() => {
      let previous: string | undefined;
      try { previous = sessionStorage.getItem(LAST_TOPIC_KEY) ?? undefined; } catch {}
      remix(previous);
    }, 0);
    return () => clearTimeout(timer);
  }, [remix]);

  useEffect(() => {
    if (!areaId || !scope) return;
    const abort = new AbortController();
    const signal = AbortSignal.any([abort.signal, AbortSignal.timeout(25_000)]);
    const query = new URLSearchParams({ area: areaId, scope });
    void fetch("/api/today-safety?" + query, { signal })
      .then(async (response) => response.ok ? await response.json() as TodaySafetyData : null)
      .then((data) => {
        if (!abort.signal.aborted) setResult({ areaId: resultKey, data: data?.areaId === areaId ? data : null });
      })
      .catch(() => { if (!abort.signal.aborted) setResult({ areaId: resultKey, data: null }); });
    if (season) {
      void fetch("/api/wbgt?" + query, { signal })
        .then(async (response) => response.ok ? await response.json() as EnvironmentWbgtStatus : null)
        .then((data) => {
          if (!abort.signal.aborted) setHeat({ areaId, data: data?.areaId === areaId ? data : null });
        })
        .catch(() => { if (!abort.signal.aborted) setHeat({ areaId, data: null }); });
    }
    const timer = setTimeout(() => setRefresh((value) => value + 1), 5 * 60_000);
    return () => { abort.abort(); clearTimeout(timer); };
  }, [areaId, resultKey, scope, season, refresh]);

  const data = currentResult?.data;
  const forecast = data?.days?.[0];
  const weatherIcon = forecast?.overview.includes("雨") ? CloudRain
    : forecast?.overview.includes("雪") ? Snowflake : forecast?.overview === "晴れ" ? Sun : Cloud;
  const WeatherIcon = weatherIcon;
  const warning = data?.warning;
  const windLevel = !forecast ? undefined : forecast.wind >= 15 || forecast.rain >= 20 ? "review"
    : forecast.wind >= 10 || forecast.rain >= 5 || forecast.overview.includes("雨") ? "caution" : "normal";
  const heatData = latestHeat?.data;
  const heatValue = heatData && !heatData.wbgt.stale ? heatData.wbgt.valueCelsius : null;
  const heatLevel = !season || !heatData ? undefined : heatData.alerts.specialHeatAlert === "active" || (heatValue !== null && heatValue >= 31)
    ? "review" : heatData.alerts.heatAlert === "active" || (heatValue !== null && heatValue >= 25)
      ? "caution" : heatValue !== null ? "normal" : undefined;
  const dailyChanges = data?.days?.flatMap((day, index, days) => {
    if (index === 0) return [];
    const difference = Math.round((day.high - days[index - 1].high) * 10) / 10;
    return Math.abs(difference) >= TEMPERATURE_CHANGE ? [{ date: day.date, difference }] : [];
  }) ?? [];
  const early = data?.early;
  const matches = resolveOfficialAreaQuery(query).candidates;
  const city = area?.scopeLabel || area?.label;
  const locationLabel = area?.resolutionLevel === "municipality" ? area.label.split(" ").at(-1) : area?.label;

  return (
    <div data-risk-client-controls className={styles.dashboard}>
      <div className={styles.locationGroup} data-primary-task>
        <section aria-label="今日の天気" data-primary-result={forecast ? "true" : undefined} className={styles.weather}>
          <div className={styles.line}>
            <strong>{locationLabel || "現場の地域"}</strong>
            <button type="button" className={styles.button} aria-expanded={editing} aria-controls="today-safety-place" data-primary-action="true"
              onClick={() => { setEditing(!editing); }}>{area ? "変える" : "地域を選ぶ"}</button>
          </div>
          <p data-page-description>{shortDate.format(dateValue(today))}（{weekday.format(dateValue(today))}） 今日の予報</p>
          {forecast ? (
            <>
              <div className={styles.current}>
                <WeatherIcon aria-hidden="true" />
                <div>
                  <h2>{forecast.overview} {Math.round(forecast.high)}℃</h2>
                  <p>風 {Math.round(forecast.wind * 10) / 10}m/s・雨量 {forecast.rain}mm・日の入り {forecast.sunset}</p>
                </div>
              </div>
            </>
          ) : <p role="status">{!area ? locationStatus : !currentResult ? "天気を読み込み中…" : "天気を取得できませんでした。"}</p>}
        </section>
        {editing && (
          <div id="today-safety-place" className={styles.place}>
            <button type="button" className={styles.button} onClick={locate} disabled={locating}>
              <LocateFixed size={17} aria-hidden="true" /> 現在地を使う
            </button>
            {area && locationStatus && <p role="status">{locationStatus}</p>}
            <label htmlFor="today-area">市区町村・都道府県名</label>
            <input id="today-area" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="例：横浜市" maxLength={80} />
            <ul>{matches.map((candidate) => (
              <li key={candidate.id}><button className={styles.button} type="button" onClick={() => chooseArea(candidate)}>{candidate.label}</button></li>
            ))}</ul>
            {query.length > 1 && !matches.length && <p>都道府県名でも検索できます。</p>}
          </div>
        )}
      </div>
      {area && (
        <>
          <ul className={styles.statusGrid} aria-label="今日の安全の目安">
            <StatusCard title="警報" level={warning?.level} detail={warning
              ? <>{warning.names.length ? warning.names.join("・") : "発表なし"}<small>{data?.warningScope ?? city}の区域</small></>
              : currentResult ? <Unavailable /> : "確認中…"} />
            <StatusCard title="風・雨" level={windLevel} detail={forecast
              ? windLevel === "review" ? "高所・屋外作業の条件を確認" : windLevel === "caution" ? "足元・飛ばされる物に注意" : "今日の予報"
              : currentResult ? "予報を取得できませんでした" : "確認中…"} />
            <StatusCard title="熱中症" level={heatLevel} short={!season} detail={!season ? "対象外"
              : heatValue !== null ? "暑さ指数 " + heatValue + "℃"
              : heatLevel ? "熱中症警戒情報を確認" : latestHeat ? <Unavailable href={environment} label="環境省で確認" /> : "確認中…"} />
          </ul>
          <ul className={styles.legend} aria-label="札の意味">
            {Object.entries(safetyLabels).map(([level, label]) => <li key={level} data-level={level}>{label}</li>)}
          </ul>
          <section className={styles.panel} aria-labelledby="today-week">
            <h2 id="today-week">この先1週間の変化</h2>
            {data?.days && (
              <ol className={styles.week}>
                {data.days.map((day) => (
                  <li key={day.date} data-alert={early?.risks.some((risk) => risk.date === day.date) || undefined}
                    data-change={dailyChanges.find((entry) => entry.date === day.date)?.difference}>
                    <time dateTime={day.date}>{weekday.format(dateValue(day.date))}</time>
                    <span>{day.overview}</span><strong>{Math.round(day.high)}°</strong>
                  </li>
                ))}
              </ol>
            )}
            <ul className={styles.changes}>
              {early?.risks.map((risk) => (
                <li key={risk.date + risk.type} data-kind="warning">
                  <time dateTime={risk.date}>{weekday.format(dateValue(risk.date))}</time> {risk.type}が<strong>警報級になる可能性</strong>（{risk.level}）。作業予定を確認
                </li>
              ))}
              {dailyChanges.map(({ date, difference }) => (
                <li key={date} data-kind={difference < 0 ? "cool" : "warm"}>
                  <time dateTime={date}>{weekday.format(dateValue(date))}</time> 最高気温が前日より<strong>{Math.abs(difference)}℃{difference < 0 ? "下がる" : "上がる"}</strong>
                </li>
              ))}
            </ul>
            {!early && warning && currentResult && <p className={styles.muted}><Unavailable href={JMA_PROBABILITY} /></p>}
          </section>
        </>
      )}
      <section className={styles.topics} aria-labelledby="today-topics">
        <div className={styles.line}>
          <div><h2 id="today-topics">いま知っておきたいこと</h2><p>開くたびに入れ替わります</p></div>
          <button type="button" className={styles.button} onClick={() => remix(order[0]?.id)}
            disabled={topics.length < 2}><Shuffle size={16} aria-hidden="true" />ネタをシャッフル</button>
        </div>
        <ul aria-live="polite">
          {warning?.dry && (
            <li data-priority="true"><strong>乾燥注意報</strong><a href={JMA_WARNING}>{data?.warningScope ?? locationLabel}で発表。火花・火の元を確認</a></li>
          )}
          {data?.quake?.event && (
            <li data-priority="true"><strong>地震のあと</strong><a href={JMA_EARTHQUAKE}>{data.warningScope ?? locationLabel}で震度{data.quake.event.intensity}。地盤・足場・のり面を点検</a></li>
          )}
          {warning?.rainEndedAt && (
            <li data-priority="true"><strong>大雨のあと</strong><a href={JMA_WARNING}>{data?.warningScope ?? locationLabel}の大雨警報が解除。地盤・足場・のり面を点検</a></li>
          )}
          {order.slice(0, 5).map((topic) => (
            <li key={topic.id}><strong>{topic.category}</strong>{topic.detail && <small>{topic.detail}</small>}
              {topic.href.startsWith("/") ? <Link href={topic.href}>{topic.title}</Link> : <a href={topic.href}>{topic.title}</a>}
            </li>
          ))}
        </ul>
      </section>
      <details className={styles.panel}>
        <summary>データのもとと取得時刻</summary>
        <dl className={styles.sources}>
          <dt>天気</dt><dd>Open-Meteoの日予報。気温・風は日最高値、雨量は1日合計。{data?.forecastAt && <> 取得 {timestamp.format(new Date(data.forecastAt))}</>}</dd>
          <dt>警報・早期注意情報</dt><dd><a href={JMA_WARNING}>気象庁の警報</a>{warning && <> 発表 {timestamp.format(new Date(warning.reportAt))}</>} ／ <a href={JMA_PROBABILITY}>早期注意情報</a>{early && <> 発表 {timestamp.format(new Date(early.reportAt))}</>}</dd>
          <dt>地震</dt><dd><a href={JMA_EARTHQUAKE}>気象庁の地震情報</a>{data?.quake ? <> 取得 {timestamp.format(new Date(data.quake.retrievedAt))}。過去24時間の震度5弱以上を表示。</> : <>　取得時刻なし</>}</dd>
          <dt>熱中症</dt><dd><a href={environment}>環境省 熱中症予防情報サイト</a>{heatData && <> 取得 {timestamp.format(new Date(heatData.retrievedAt))}</>}。作業前に現場で測定してください。</dd>
          {data?.retrievedAt && <><dt>最終取得</dt><dd>{timestamp.format(new Date(data.retrievedAt))}</dd></>}
          <dt>作業の目安</dt><dd>風速15m/s以上、日雨量20mm以上などは、この画面の目安で「中止を検討」。最高気温の前日差が{TEMPERATURE_CHANGE}℃以上の日を表示します。</dd>
        </dl>
      </details>
    </div>
  );
}
