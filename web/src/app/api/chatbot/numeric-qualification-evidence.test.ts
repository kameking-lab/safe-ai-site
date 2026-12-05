import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { verifiedLawArticles } from "@/data/laws/verified-corpus";
import { verifiedFrameScaffoldArticle } from "@/data/laws/verified-primary-scaffold";
import { __resetChatbotCacheForTests } from "@/lib/chatbot-cache";
import { __resetRateLimitForTests } from "@/lib/chatbot-rate-limit";
import type { ChatbotResponse } from "@/lib/chatbot-contract";
import { GEN_QUALITY_CASES } from "@/lib/chatbot-genquality.fixture";
import { scoreGenQuality } from "@/lib/chatbot-genquality-scorer";
import { POST } from "./route";
import { POST as stream } from "./stream/route";

const { generate, generateStream } = vi.hoisted(() => ({
  generate: vi.fn(),
  generateStream: vi.fn(),
}));
vi.mock("@google/genai", () => ({
  GoogleGenAI: class {
    models = { generateContent: generate, generateContentStream: generateStream };
  },
}));

type Evidence = [law: string, article: string, ...officialText: string[]];
type Probe = [question: string, ...evidence: Evidence[]];
const handrail: Evidence = ["安衛則", "第552条", "八十五センチメートル以上", "三十五センチメートル以上五十センチメートル以下"];
const frame: Evidence = ["安衛則", "第563条", "わく組足場（妻面に係る部分を除く。", "十五センチメートル以上四十センチメートル以下の桟", "手すりわく", "手すり等及び中桟等"];
const electric: Evidence = ["安衛則", "第36条", "対地電圧が五十ボルト以下", "充電部分が露出している開閉器の操作の業務"];
const forkliftBelow: Evidence = ["安衛則", "第36条", "五　最大荷重一トン未満のフオークリフトの運転"];
const forkliftAbove: Evidence = ["安衛令", "第20条", "十一　最大荷重", "が一トン以上のフオークリフト"];
const restricted: Evidence = ["安衛法", "第61条", "技能講習を修了した者"];
const special: Evidence = ["安衛法", "第59条", "特別の教育を行なわなければならない"];

const spotlight: Probe[] = [
  ["足場の手すりの高さは何センチ以上必要ですか", handrail, frame],
  ["電気作業の資格は？", ["電気工事士法", "第3条", "第一種電気工事士", "第二種電気工事士免状", "認定電気工事従事者認定証"], electric, special],
  ["フォークリフトの資格は？", forkliftAbove, forkliftBelow, restricted, special],
  ["足場の手すりは？", handrail, frame],
];

const probes: Probe[] = [
  ["枠組足場の手すりは何を付ける？", frame],
  ["足場の作業床の幅は何cm？", ["安衛則", "第563条", "幅は、四十センチメートル以上"]],
  ["足場の床材のすき間は何cm？", ["安衛則", "第563条", "床材間の隙間は、三センチメートル以下", "建地との隙間は、十二センチメートル未満"]],
  ["開口部の養生は何mから？", ["安衛則", "第519条", "高さが二メートル以上", "囲い、手すり、覆い等"]],
  ["昇降設備は高さ何mから？", ["安衛則", "第526条", "一・五メートルを超える"]],
  ["移動はしごの幅は何cm？", ["安衛則", "第527条", "三　幅は、三十センチメートル以上"]],
  ["脚立の脚は何度まで？", ["安衛則", "第528条", "脚と水平面との角度を七十五度以下"]],
  ["酸欠は酸素濃度何パーセント未満？", ["酸欠則", "第2条", "十八パーセント未満"]],
  ["酸欠の換気、硫化水素は何ppmまで？", ["酸欠則", "第5条", "硫化水素の濃度を百万分の十以下"]],
  ["酸欠測定の記録は何年保存？", ["酸欠則", "第3条", "三年間保存"]],
  ["酸欠作業の資格は？", ["酸欠則", "第11条", "酸素欠乏危険作業主任者技能講習", "酸素欠乏・硫化水素危険作業主任者技能講習"], ["酸欠則", "第12条", "特別の教育"]],
  ["有機溶剤の作業主任者の資格は？", ["有機則", "第19条", "有機溶剤作業主任者技能講習"]],
  ["有機溶剤の局排検査は何年ごと？", ["有機則", "第20条", "一年以内ごとに一回"]],
  ["1トン未満のフォークリフトの教育は？", forkliftBelow, special],
  ["電気自動車の整備、対地何Vから特別教育？", ["安衛則", "第36条", "四の二　対地電圧が五十ボルトを超える蓄電池を内蔵する自動車の整備"], special],
  ["玉掛けの資格は何トンで変わる？", ["安衛令", "第20条", "十六　制限荷重が一トン以上"], ["クレーン則", "第221条", "玉掛け技能講習を修了した者"], ["クレーン則", "第222条", "つり上げ荷重が一トン未満", "特別の教育"]],
  ["低圧電気の特別教育は対地何Vから？", electric],
  ["フルハーネスの特別教育は高さ何mから？", ["安衛則", "第36条", "四十一　高さが二メートル以上", "フルハーネス型のもの"], special],
  ["石綿作業主任者の資格は？", ["石綿則", "第19条", "石綿作業主任者技能講習"]],
  ["石綿の解体作業員に必要な教育は？", ["石綿則", "第27条", "衛生のための特別の教育"]],
];

const falseDenial = "安衛則第563条第1項第3号には、具体的な数値は明記されていません。";

function request(message: string) {
  return new Request("http://localhost/api/chatbot", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, privacyConfirmed: true }),
  });
}

beforeEach(() => {
  __resetChatbotCacheForTests();
  __resetRateLimitForTests();
  vi.stubEnv("GEMINI_API_KEY", "test-provider-placeholder");
  vi.stubEnv("LEGAL_CHAT_AI_ENABLED", "true");
  vi.stubEnv("MOBILE_LEDGER_ENABLED", "false");
  vi.stubEnv("VERCEL_ENV", "");
  vi.stubEnv("SAFE_AI_STAGING_MODE", "");
  vi.stubEnv("CHATBOT_EVAL_MODEL", "gemini-4-hydrogen");
  generate.mockReset().mockResolvedValue({ text: falseDenial, candidates: [{ finishReason: "STOP" }] });
  generateStream.mockReset().mockImplementation(async function* () {
    yield { text: falseDenial, candidates: [{ finishReason: "STOP" }] };
  });
});

afterEach(() => vi.unstubAllEnvs());

describe("生成に渡す公式根拠", () => {
  it.each([...spotlight, ...probes])("%s", async (question, ...evidence) => {
    expect((await POST(request(question))).status).toBe(200);
    expect(generate).toHaveBeenCalledOnce();
    const { contents } = generate.mock.calls[0]![0] as { contents: string };
    const context = contents.split("【参照法令条文】\n")[1]?.split("\n\n【質問】")[0] ?? "";
    for (const [law, number, ...phrases] of evidence) {
      const primary = [...verifiedLawArticles, verifiedFrameScaffoldArticle].find((article) =>
        article?.lawShort === law && article.articleNum === number &&
        phrases.every((phrase) => article.text.includes(phrase))
      );
      expect(primary?.sourceUrl ?? "", `${law}${number} 公式原文に ${phrases.join("・")} がある`).toMatch(/^https:\/\/laws\.e-gov\.go\.jp\/law\//);
      const provision = context.split("\n\n---\n\n").find((block) => block.includes(`（${law}）${number}「`));
      for (const phrase of phrases) expect(provision, `${law}${number} ${phrase}`).toContain(phrase);
    }
  });
});

const directCriteria = [
  /わく組足場以外.*85cm以上.*35〜50cm/,
  /電気工事士.*特別教育/,
  /1トン未満.*特別教育.*1トン以上.*技能講習/,
  /わく組足場以外.*85cm以上.*35〜50cm/,
];

describe.each([{ label: "JSON", route: POST }, { label: "SSE", route: stream }])("$label の回答先頭", ({ route }) => {
  it.each(spotlight.map(([question], index) => [question, directCriteria[index]!] as const))(
    "%s",
    async (question, expected) => {
      const response = await route(request(question));
      expect(response.status).toBe(200);
      const raw = await response.text();
      const json = route === POST ? raw : [...raw.matchAll(/event: meta\ndata: ([^\n]+)/g)].at(-1)?.[1];
      const payload = JSON.parse(json!) as ChatbotResponse;
      expect(payload.directAnswer.split("。")[0]).toMatch(expected);
      expect(payload.answer).not.toContain("具体的な数値は明記されていません");
      if (route === POST) {
        expect(response.headers.get("X-Legal-Lead-Status")).toBe("replaced");
      } else {
        expect(raw).not.toContain("具体的な数値は明記されていません");
      }
    },
  );

  it.each([
    ["GQ05", /WBGTが28度以上.*気温が31度以上.*連続1時間以上.*4時間を超/, "継続して１時間以上"],
    ["GQ12", /50人以上の事業場で義務.*50人未満は努力義務.*2028年4月1日/, "令和10年4月1日施行"],
    ["GQ13", /50人以上.*100人以上.*安全衛生委員会を設置でき/, "前号に掲げる業種を除く。"],
    ["GQ31", /第18号.*技能講習.*作業主任者を選任する必要/, "金属アーク溶接等作業主任者限定技能講習"],
  ] as const)("%s は公式根拠を渡し誤った生成を収録条文の回答へ切り替える", async (id, lead, excerpt) => {
    const tc = GEN_QUALITY_CASES.find((item) => item.id === id)!;
    const response = await route(request(tc.question));
    expect(response.status).toBe(200);
    const raw = await response.text();
    const json = route === POST ? raw : [...raw.matchAll(/event: meta\ndata: ([^\n]+)/g)].at(-1)?.[1];
    const payload = JSON.parse(json!) as ChatbotResponse;
    const provider = route === POST ? generate : generateStream;
    expect(provider, payload.answer).toHaveBeenCalledOnce();
    expect(provider.mock.calls[0]![0]).toMatchObject({ model: "gemini-3.8-flash", config: { maxOutputTokens: 2048, thinkingConfig: { thinkingLevel: "LOW" } } });
    const contents = provider.mock.calls[0]![0].contents as string;
    expect(contents.split("【参照法令条文】\n")[1]?.split("\n\n【質問】")[0]).toContain(excerpt);
    expect(payload.directAnswer.split("。", 1)[0]).toMatch(lead);
    const score = scoreGenQuality(tc, payload);
    expect(score.verdict, score.failures.join("\n")).toBe("correct");
  });

  it.each(GEN_QUALITY_CASES.filter((tc) => tc.expectOutOfScope).map((tc) => [tc.id, tc] as const))(
    "%s は未確認の数値や資格を生成せず、根拠を示せない旨を返す",
    async (_id, tc) => {
      const unsupported = "架空規則第999条により、12345人以上で架空資格が必要です。";
      generate.mockResolvedValue({ text: unsupported, candidates: [{ finishReason: "STOP" }] });
      generateStream.mockImplementation(async function* () {
        yield { text: unsupported, candidates: [{ finishReason: "STOP" }] };
      });
      const response = await route(request(tc.question));
      expect(response.status).toBe(200);
      const raw = await response.text();
      const json = route === POST ? raw : [...raw.matchAll(/event: meta\ndata: ([^\n]+)/g)].at(-1)?.[1];
      const payload = JSON.parse(json!) as ChatbotResponse;
      expect(raw).not.toMatch(/12345人|架空資格|架空規則第999条/u);
      expect(generate).not.toHaveBeenCalled();
      expect(generateStream).not.toHaveBeenCalled();
      expect(payload.answer).toMatch(/確認|対象|範囲/u);
      expect(scoreGenQuality(tc, payload).checks.scope).toBe("pass");
    },
  );
});
