import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  FlaskConical,
  ShieldAlert,
} from "lucide-react";
import { PageContainer } from "@/components/layout/page-container";
import { Breadcrumb } from "@/components/breadcrumb";
import {
  CONCENTRATION_LIMITS,
  findByCas,
  normalizeCas,
  type NiteGhsClassifications,
} from "@/lib/mhlw-chemicals";
import { RegulationTagsSection } from "@/components/regulation-tags-section";
import { RegulationSummarySection } from "@/components/chemical/regulation-summary-section";
import { RegulationTagBadgeList } from "@/components/regulation-tag-badge";
import { CONSTRUCTION_PRIORITY_CAS_SET } from "@/lib/regulation-tag-labels";
import { OshaRegulationsSection } from "@/components/chemical/osha-regulations-section";
import { ReportPrintButton } from "@/components/accidents-reports/report-print-button";
import { isIndexableChemical } from "@/lib/seo/index-quality";
import { verifiedMhlwPublicDocumentUrl, verifiedNiteGhsDocumentUrl } from "@/lib/chemical/official-source-url";
import { GHS_PARTIAL_COVERAGE_NOTICE } from "@/lib/chemical/ghs-coverage";

type Params = Promise<{ cas: string }>;

// 厚生労働省 CREATE-SIMPLE マニュアル p.13–14（2026-12-12 確認）
// https://anzeninfo.mhlw.go.jp/user/anzen/kag/pdf/CREATE-SIMPLE_manual_v3.1.2.pdf#page=14
const assessmentNotice =
  "リスク評価は別画面で行います。物性データなどが不足すると、評価できない項目があります。";

function listedGhsItems(classifications?: NiteGhsClassifications) {
  return Object.entries(classifications ?? {}).filter(([, value]) => value);
}

export const revalidate = 2592000;
export const dynamicParams = true;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { cas: rawCas } = await params;
  const cas = normalizeCas(decodeURIComponent(rawCas));
  const entry = CONCENTRATION_LIMITS.substances[cas];
  if (!entry) {
    return { title: "化学物質が見つかりません" };
  }
  const identity = entry.name?.trim() ? `${entry.name}（CAS ${cas}）` : `CAS ${cas}`;
  const topics = listedGhsItems(entry.niteGhsClassifications).length
    ? "収録済みのGHS区分と法令の該当状況"
    : "法令の該当状況";
  return {
    // root layout の title template でサイト名を一度だけ付与する。
    title: `${identity}｜化学物質DB`,
    description: `${identity}の${topics}を、確認できた範囲で掲載しています。${assessmentNotice}`,
    alternates: { canonical: `/chemical-database/${cas}` },
    robots: isIndexableChemical(cas, entry)
      ? { index: true, follow: true }
      : { index: false, follow: true },
  };
}

export default async function ChemicalDetailPage({
  params,
}: {
  params: Params;
}) {
  const { cas: rawCas } = await params;
  const cas = normalizeCas(decodeURIComponent(rawCas));
  const entry = CONCENTRATION_LIMITS.substances[cas];
  if (!entry) notFound();

  const merged = findByCas(cas);
  const name = entry.name ?? merged?.primaryName ?? `CAS ${cas}`;
  const isPriority = CONSTRUCTION_PRIORITY_CAS_SET.has(cas);

  return (
    <PageContainer width="full">
      <Breadcrumb
        items={[
          { name: "化学物質データベース", href: "/chemical-database" },
          { name },
        ]}
      />
      <div className="mt-4 space-y-6 accident-report-print-root">
        <header className="space-y-2">
          <div className="flex items-baseline justify-between gap-3 flex-wrap">
            <div className="flex items-baseline gap-3 flex-wrap">
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <FlaskConical className="w-7 h-7 text-amber-600" aria-hidden="true" />
                {name}
              </h1>
              {isPriority && (
                <span className="inline-flex items-center rounded-full bg-amber-100 text-amber-900 border border-amber-300 px-2 py-0.5 text-xs font-medium">
                  建設業頻出
                </span>
              )}
            </div>
            <ReportPrintButton label="この物質の情報を印刷 / PDF保存" />
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            CAS 番号: <span className="font-mono">{cas}</span>
            {entry.nameEn ? ` / ${entry.nameEn}` : null}
          </p>
          {entry.regulationTags && entry.regulationTags.length > 0 && (
            <div className="pt-1">
              <RegulationTagBadgeList tags={entry.regulationTags} maxVisible={9} size="sm" />
            </div>
          )}
        </header>

        {entry.niteGhsClassifications && (
          <NiteGhsBlock classifications={entry.niteGhsClassifications} cas={cas} sourceUrl={entry.niteChripUrl} />
        )}

        <RegulationSummarySection cas={cas} regulationTags={entry.regulationTags} />

        <ConcentrationLimitsBlock entry={entry} />

        {/* P0-009 (usability-audit-day2): 安衛法 特別則 (特化則/有機則/酸欠則/
            粉じん則/石綿則) を CAS から自動引き当てて表示。製造業/建設業の
            最頻 22 物質に該当する場合のみセクション表示。 */}
        <OshaRegulationsSection cas={cas} />

        <RegulationTagsSection entry={entry} variant="page" />

        {/* P1-3: この物質に関連する過去の労働災害事例（事故DBクロス検索）。 */}

        <CrossLinksBlock cas={cas} name={name} />
      </div>
    </PageContainer>
  );
}

function ConcentrationLimitsBlock({
  entry,
}: {
  entry: NonNullable<(typeof CONCENTRATION_LIMITS.substances)[string]>;
}) {
  const mhlwLimitUrl = verifiedMhlwPublicDocumentUrl(entry.mhlwSdsUrl);
  const hasConcentrationValue = Boolean(entry.twa || entry.stel || entry.ceiling);
  const has =
    hasConcentrationValue || entry.carcinogenicity?.iarc;
  if (!has) return null;
  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 space-y-3">
      <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
        濃度基準値・発がん性分類
      </h2>
      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
        {mhlwLimitUrl && entry.twa && (
          <div>
            <dt className="text-xs text-slate-500 dark:text-slate-400">
              八時間時間加重平均 (TWA)
            </dt>
            <dd className="font-medium">
              {entry.twa.value} {entry.twa.unit}
              <span className="ml-2 text-xs text-slate-500">
                一次資料リンクあり
              </span>
            </dd>
          </div>
        )}
        {mhlwLimitUrl && entry.stel && (
          <div>
            <dt className="text-xs text-slate-500 dark:text-slate-400">
              短時間ばく露限界値 (STEL)
            </dt>
            <dd className="font-medium">
              {entry.stel.value} {entry.stel.unit}
              <span className="ml-2 text-xs text-slate-500">
                一次資料リンクあり
              </span>
            </dd>
          </div>
        )}
        {mhlwLimitUrl && entry.ceiling && (
          <div>
            <dt className="text-xs text-slate-500 dark:text-slate-400">
              天井値 (Ceiling)
            </dt>
            <dd className="font-medium">
              {entry.ceiling.value} {entry.ceiling.unit}
            </dd>
          </div>
        )}
        {entry.carcinogenicity?.iarc && (
          <div>
            <dt className="text-xs text-slate-500 dark:text-slate-400">
              IARC 発がん性分類
            </dt>
            <dd className="font-medium">
              Group {entry.carcinogenicity.iarc}
              {entry.carcinogenicity.monograph && (
                <span className="ml-2 text-xs text-slate-500">
                  ({entry.carcinogenicity.monograph})
                </span>
              )}
            </dd>
          </div>
        )}
        {entry.carcinogenicity?.ghsClass && (
          <div>
            <dt className="text-xs text-slate-500 dark:text-slate-400">
              GHS 発がん性区分 (NITE)
            </dt>
            <dd className="font-medium">{entry.carcinogenicity.ghsClass}</dd>
          </div>
        )}
      </dl>
      {hasConcentrationValue && !mhlwLimitUrl && (
        <p
          role="status"
          className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm font-semibold leading-6 text-amber-950 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100"
        >
          濃度数値に対応する個別の厚生労働省一次資料URLを確認できないため、数値は表示していません。
          製品固有の最新SDSと厚生労働省の公表資料で確認してください。
        </p>
      )}
      {mhlwLimitUrl && (
        <a
          href={mhlwLimitUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-sm text-amber-700 dark:text-amber-300 underline hover:no-underline"
        >
          厚生労働省 濃度基準値等の公表資料を開く（製品SDSではありません）
          <ExternalLink className="w-3 h-3" aria-hidden="true" />
        </a>
      )}
    </section>
  );
}

function NiteGhsBlock({
  classifications,
  cas,
  sourceUrl,
}: {
  classifications: NiteGhsClassifications;
  cas: string;
  sourceUrl?: string;
}) {
  const labels: Record<string, string> = {
    flammableLiquids: "引火性液体",
    carcinogen: "発がん性",
    mutagen: "生殖細胞変異原性",
    reproTox: "生殖毒性",
    skinSens: "皮膚感作性",
    respSens: "呼吸器感作性",
    skinCorrIrr: "皮膚腐食性/刺激性",
    eyeDamageIrr: "眼に対する重篤な損傷性/眼刺激性",
    stotSingle: "特定標的臓器毒性 (単回)",
    stotRepeat: "特定標的臓器毒性 (反復)",
    aspiration: "誤えん有害性",
  };
  const items = listedGhsItems(classifications);
  const niteUrl = verifiedNiteGhsDocumentUrl(sourceUrl, cas);
  if (items.length === 0) return null;
  return (
    <section className="rounded-2xl border border-sky-200 dark:border-sky-800 bg-sky-50/50 dark:bg-sky-950/40 p-6 space-y-3">
      <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
        <ShieldAlert className="w-5 h-5 text-sky-700" aria-hidden="true" />
        政府版 GHS 主要有害性区分 (NITE)
      </h2>
      <p className="text-xs leading-6 text-slate-700">{GHS_PARTIAL_COVERAGE_NOTICE}</p>
      <p className="text-xs leading-6 text-slate-700">収録データ版: {CONCENTRATION_LIMITS.version}。分類原典の取得日時は未収録です。メーカーの最新製品SDSの第2・3・8項で分類、成分濃度、ばく露防止措置を確認してください。</p>
      {niteUrl && <a href={niteUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-sm text-sky-800 underline">このCASのNITE政府版GHS原典を確認</a>}
      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
        {items.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-3 border-b border-sky-200/50 pb-1">
            <dt className="text-slate-600 dark:text-slate-400">{labels[k] ?? k}</dt>
            <dd className="font-medium text-right">{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function CrossLinksBlock({ cas, name }: { cas: string; name: string }) {
  return (
    <section className="rounded-2xl border border-amber-200 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800 p-5 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between print:hidden">
      <div>
        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          {name}のリスクアセスメント
        </p>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          {assessmentNotice}製品の最新SDSで成分と含有率を確認し、作業条件を入力してください。
        </p>
      </div>
      <div className="flex gap-2">
        <Link
          href={`/chemical-ra?cas=${encodeURIComponent(cas)}`}
          className="inline-flex min-h-[44px] items-center gap-1 rounded-md bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 text-sm font-medium"
        >
          評価画面へ
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
        <Link
          href="/chemical-database"
          className="inline-flex min-h-[44px] items-center gap-1 rounded-md border border-slate-300 dark:border-slate-600 px-4 py-2 text-sm"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          一覧に戻る
        </Link>
      </div>
    </section>
  );
}
