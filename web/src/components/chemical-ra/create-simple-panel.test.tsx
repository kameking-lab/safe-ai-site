import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import substancesJson from "@/data/create-simple/substances.json";
import { CreateSimplePanel } from "./create-simple-panel";
import { substanceFromOfficial, type OfficialSubstanceRecord } from "@/lib/create-simple/official";
import { saveRecord } from "@/lib/create-simple/records";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), prefetch: vi.fn() }), usePathname: () => "/chemical-ra" }));

const all = substancesJson as unknown as { source: unknown; substances: Array<[string, ...unknown[]]> };
const subset = { source: all.source, substances: all.substances.filter((r) => ["108-88-3", "67-64-1"].includes(r[0])) };

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn().mockImplementation(async () => Response.json(subset)));
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  document.querySelector(".ui-toaster")?.remove();
  vi.unstubAllGlobals();
});

function choose(group: string, option: string) {
  fireEvent.click(within(screen.getByRole("radiogroup", { name: group })).getByRole("radio", { name: new RegExp(option) }));
}

describe("化学物質リスクアセスメント画面", () => {
  it.each(["両手と手首", "両腕の肘から先"])("トルエン・%s・手袋なし・室温で判定と対応を画面・印刷に表示する", async (area) => {
    render(<CreateSimplePanel initialQuery="108-88-3" />);
    await screen.findByRole("button", {name:"トルエンを外す"});
    choose("1回（1日）に扱う量", "中量");choose("換気", "窓・換気扇");
    fireEvent.change(screen.getByLabelText(/1日の作業時間/), {target:{value:"8"}});
    fireEvent.change(screen.getByLabelText("日数"), {target:{value:"5"}});
    choose("皮膚に付く範囲", area);
    expect(screen.getByRole("radio", {name:"粉体"}).hasAttribute("disabled")).toBe(true);
    const routes=screen.getByRole("list", {name:"経路別のリスクレベル"});
    expect(routes.textContent).not.toContain("—");expect(routes.textContent).toContain("レベル4（大きい）");expect(routes.textContent).toContain("★★★★");
    expect(screen.getByText(/推定 .*ppm／ばく露限界値/)).toBeDefined();
    expect(screen.getByText(/吸収量 .*mg\/日／経皮ばく露限界値/)).toBeDefined();
    const report = document.querySelector<HTMLElement>("[data-cs-print-report]")!;
    expect(report.textContent).toContain("レベル4（大きい）");
    expect(screen.getAllByText(/対策を実施しましょう。/).some((node) => !report.contains(node))).toBe(true);
    expect(within(report).getAllByText(/対策を実施しましょう。/).length).toBeGreaterThan(0);
    expect(document.body.textContent).not.toContain("対策を実施を実施しましょう。");
    expect(document.body.textContent).not.toContain('「」');
  });
  it("保存済みの液体のみを粉体とする条件には、製品の状態を直す案内を出す", async()=>{
    const toluene=all.substances.find(r=>r[0]==="108-88-3")! as unknown as OfficialSubstanceRecord;
    saveRecord({title:"不整合な保存条件",components:[{substance:substanceFromOfficial(toluene,1),contentPercent:100}],conditions:{productType:2,amountLevel:2,spray:false,largeArea:false,ventilation:"B",controlVelocityConfirmed:false,workingHours:8,frequencyType:"weekly",frequencyDays:5,exposureVariation:"small",contactArea:1500,glove:"none",gloveTraining:"none",processTemperature:null,ignitionSourceRemoved:false,explosiveAtmospherePrevented:false,organicOrMetalNearby:true,airOrWaterContact:true}});
    render(<CreateSimplePanel/>);
    fireEvent.click(await screen.findByRole("button",{name:/^不整合な保存条件/}));
    expect(screen.getByRole("button", { name: "あと1つ" })).toBeDefined();
    expect(document.body.textContent).not.toContain('「」');
    choose("製品の状態","液体");
    expect(screen.getByText("いちばん高いリスクレベル")).toBeDefined();
  });
  it("物質→条件を選ぶとその場でリスクレベルと下げる対策が出て、対策を当てると再判定される", async () => {
    render(<CreateSimplePanel />);
    fireEvent.change(screen.getByLabelText("物質名またはCAS番号"), { target: { value: "トルエン" } });
    fireEvent.click(await screen.findByRole("button", { name: /トルエン.*CAS 108-88-3/ }));
    expect(screen.getByRole("list", { name: "判定する物質" }).textContent).toContain("トルエン");
    expect(screen.getByRole("button", { name: "あと4つ" })).toBeDefined();
    const progress = screen.getByRole("progressbar", { name: "入力" });
    expect(progress.getAttribute("aria-valuenow")).toBe("2");
    expect(progress.getAttribute("aria-valuemax")).toBe("6");
    expect(screen.queryByRole("button", { name: "結果の要約を共有" })).toBeNull();

    choose("1回（1日）に扱う量", "中量");
    choose("換気", "窓・換気扇");
    expect(screen.getByRole("button", { name: "あと2つ" })).toBeDefined();
    expect(progress.getAttribute("aria-valuenow")).toBe("4");
    fireEvent.change(screen.getByLabelText(/1日の作業時間/), { target: { value: "8" } });
    fireEvent.change(screen.getByLabelText("日数"), { target: { value: "5" } });

    expect(await screen.findByText("いちばん高いリスクレベル")).toBeDefined();
    expect(progress.getAttribute("aria-valuenow")).toBe("6");
    const routeBadges = () => Array.from(screen.getByRole("list", { name: "経路別のリスクレベル" }).querySelectorAll("[data-risk-level]"));
    const before = routeBadges().map((badge) => badge.getAttribute("data-risk-level"));
    fireEvent.change(screen.getByLabelText("記録の名前（作業名）"), { target: { value: "東京工場・山田さん" } });
    fireEvent.click(screen.getByRole("button", { name: "結果の要約を共有" }));
    const line = screen.getByRole<HTMLAnchorElement>("link", { name: "LINEで送る" });
    expect(new URL(line.href).searchParams.get("text")).toMatch(
      /^https:\/\/www\.anzen-ai-portal\.jp\/chemical-ra\?utm_source=share\n\n化学物質リスクアセスメントの結果\n物質：トルエン\n最も高い判定：レベル[^\n]+$/,
    );
    expect(screen.getByRole("heading", { name: "レベルを下げるには" })).toBeDefined();
    const applyButtons = screen.getAllByRole("button", { name: "この条件で再判定" });
    expect(applyButtons.length).toBeGreaterThan(0);
    fireEvent.click(applyButtons[0]);
    expect(routeBadges().map((badge) => badge.classList.contains("ui-pop"))).toEqual(
      routeBadges().map((badge, index) => badge.getAttribute("data-risk-level") !== before[index]),
    );
    expect(await screen.findByText(/対策後の条件にしました/)).toBeDefined();
    expect(screen.getByText("厚生労働省 CREATE-SIMPLE の手法に基づく計算")).toBeDefined();
    expect(document.body.textContent).not.toContain("CREATE-SIMPLEを開く");
  });

  it("保存すると記録一覧に出て、CSVで書き出せる", async () => {
    const createObjectURL = vi.fn(() => "blob:x");
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() }));
    render(<CreateSimplePanel initialQuery="67-64-1" />);
    await waitFor(() => expect(screen.getByRole("list", { name: "判定する物質" }).textContent).toContain("アセトン"));
    choose("1回（1日）に扱う量", "少量");
    choose("換気", "局所排気（ドラフト");
    choose("局所排気装置の制御風速", "測って確認している");
    fireEvent.change(screen.getByLabelText(/1日の作業時間/), { target: { value: "2" } });
    fireEvent.change(screen.getByLabelText("日数"), { target: { value: "3" } });
    fireEvent.change(await screen.findByLabelText("記録の名前（作業名）"), { target: { value: "器具の洗浄" } });
    fireEvent.click(screen.getByRole("button", { name: "保存" }));
    expect(await screen.findByRole("heading", { name: "保存した記録（1）" })).toBeDefined();
    expect(document.querySelector('.ui-toast[data-tone="done"]')?.textContent).toBe("端末に保存しました");
    fireEvent.click(screen.getByRole("button", { name: "全件CSV" }));
    expect(createObjectURL).toHaveBeenCalled();
    expect(document.querySelector('.ui-toast[data-tone="done"]')?.textContent).toBe("CSVをダウンロードしました");

    createObjectURL.mockImplementationOnce(() => { throw new Error("unavailable"); });
    fireEvent.click(screen.getByRole("button", { name: "CSV" }));
    expect(document.querySelector('.ui-toast[data-tone="error"]')?.textContent).toBe("ダウンロードに失敗しました。");

    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementationOnce(() => { throw new Error("quota"); });
    try {
      fireEvent.click(screen.getByRole("button", { name: "保存" }));
      expect(document.querySelector('.ui-toast[data-tone="error"]')?.textContent).toBe("保存に失敗しました。");
      expect(screen.getByRole("heading", { name: "保存した記録（1）" })).toBeDefined();
    } finally {
      setItem.mockRestore();
    }
  });

  it("保存済み結果の手入力名を公開物質名として送らない", async () => {
    const official = all.substances.find((record) => record[0] === "108-88-3") as unknown as OfficialSubstanceRecord;
    saveRecord({
      title: "事業所Aの記録",
      components: [{ substance: { ...substanceFromOfficial(official, 1), name: "東京工場・山田さん" }, contentPercent: 100 }],
      conditions: {
        productType: 1, amountLevel: 2, spray: false, largeArea: false, ventilation: "B", controlVelocityConfirmed: false,
        workingHours: 8, frequencyType: "weekly", frequencyDays: 5, exposureVariation: "small", contactArea: 1500,
        glove: "none", gloveTraining: "none", processTemperature: null, ignitionSourceRemoved: false,
        explosiveAtmospherePrevented: false, organicOrMetalNearby: true, airOrWaterContact: true,
      },
    });
    render(<CreateSimplePanel />);
    fireEvent.click(await screen.findByRole("button", { name: /^事業所Aの記録/ }));
    fireEvent.click(screen.getByRole("button", { name: "結果の要約を共有" }));
    const line = screen.getByRole<HTMLAnchorElement>("link", { name: "LINEで送る" });
    const message = new URL(line.href).searchParams.get("text");
    expect(message).toContain("物質：手入力の物質");
    expect(message).not.toMatch(/事業所A|東京工場|山田さん|108-88-3/);
  });
});

it("URLの公開CAS番号を物質詳細から引き継ぐ", async () => {
  window.history.replaceState({},"","/chemical-ra?cas=67-64-1");
  try {
    render(<CreateSimplePanel />);
    await waitFor(() => expect(screen.getByRole("list", {name:"判定する物質"}).textContent).toContain("アセトン"));
  } finally {window.history.replaceState({},"","/");}
});
it("URLから任意の自由入力を引き継がない", () => {
  window.history.replaceState({},"","/chemical-ra?cas=arbitrary-text");
  try {render(<CreateSimplePanel />);expect((screen.getByLabelText("物質名またはCAS番号") as HTMLInputElement).value).toBe("");}
  finally {window.history.replaceState({},"","/");}
});
