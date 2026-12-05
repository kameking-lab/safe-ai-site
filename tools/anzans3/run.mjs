import { spawn, spawnSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { once } from "node:events";
import {
  copyFileSync, createReadStream, existsSync, mkdirSync, mkdtempSync, readFileSync,
  readdirSync, realpathSync, rmSync, symlinkSync, unlinkSync,
} from "node:fs";
import { createServer } from "node:net";
import { dirname, join, resolve, sep } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

const tools = dirname(fileURLToPath(import.meta.url));
const root = resolve(tools, "../..");
const web = join(root, "web");
const traceHook = join(root, ".github", "scripts", "chatbot-eval-trace.mjs");
const baseline = "e6f358f91ee8f82f62a98703e19a7c68efb2c1db";
const runRoot = "C:/Users/kanet/20260522/codex-run-20261110";
const phases = ["before", "after", "hydrogen"];
const host = "127.0.0.1";
const osEnv = process.platform === "win32" ? { SystemRoot: process.env.SystemRoot } : {};
const cliEnv = { ...osEnv, PATH: process.env.PATH };
const abort = new AbortController();
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => abort.abort(new Error("計測を中断しました。次回は保存済みの次の設問から再開します。")));
}

function checkedTar(args, cwd) {
  const tar = process.platform === "win32" ? join(osEnv.SystemRoot, "System32", "tar.exe") : "tar";
  const result = spawnSync(tar, args, {
    cwd, env: cliEnv, encoding: "utf8", maxBuffer: 32 * 1024 * 1024, windowsHide: true,
  });
  if (result.status !== 0) throw new Error("ビルド成果物の tar を処理できません。");
  return result.stdout;
}

function unpack(archive, app) {
  const entries = checkedTar(["-tzf", archive], app).split(/\r?\n/u).filter(Boolean);
  const roots = new Set([".next", "public", "src", "package.json", "package-lock.json", "next.config.ts", "schema.sql", "build.json"]);
  if (entries.some((entry) => {
    const parts = entry.replace(/\/$/u, "").split("/");
    return !roots.has(parts[0]) || parts.some((part) =>
      part === ".." || part === "." || !part || /[:\\]/u.test(part) ||
      /^\.env/iu.test(part) || /^node_modules$/iu.test(part));
  })) throw new Error("ビルド成果物のファイル構成が不正です。");
  checkedTar(["-xzf", archive], app);
}

function hashFiles(files) {
  const hash = createHash("sha256");
  for (const file of files) hash.update(readFileSync(file, "utf8").replaceAll("\r\n", "\n")).update("\0");
  return hash.digest("hex");
}

async function containsKey(file, key) {
  if (!existsSync(file)) return false;
  const needle = Buffer.from(key);
  let tail = Buffer.alloc(0);
  for await (const chunk of createReadStream(file)) {
    const bytes = Buffer.concat([tail, chunk]);
    if (bytes.includes(needle)) return true;
    tail = bytes.subarray(Math.max(0, bytes.length - needle.length + 1));
  }
  return false;
}

async function scanBuild(directory, key) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const child = join(directory, entry.name);
    if (entry.isDirectory()) await scanBuild(child, key);
    else if (!entry.isFile() || await containsKey(child, key)) {
      throw new Error("ビルド成果物の検査に失敗しました。");
    }
  }
}

async function scanReportFiles(files, key) {
  let contaminated = false;
  for (const file of files) {
    if (await containsKey(file, key)) {
      unlinkSync(file);
      contaminated = true;
    }
  }
  if (contaminated) throw new Error("出力に認証文字列を検出したため該当ファイルを取り除きました。");
}

function nodeChild(args, cwd, env, stdio) {
  abort.signal.throwIfAborted();
  const child = spawn(process.execPath, args, { cwd, env, stdio, windowsHide: true });
  const done = new Promise((done) => {
    child.once("error", () => done(1));
    child.once("close", (code) => done(code ?? 1));
  });
  const stop = () => child.kill();
  abort.signal.addEventListener("abort", stop, { once: true });
  void done.then(() => abort.signal.removeEventListener("abort", stop));
  return { child, done, stop };
}

async function waitForNext(server) {
  let base;
  let output = "";
  server.child.stdout.setEncoding("utf8").on("data", (chunk) => {
    // Use the assigned loopback port. Never print the server's stdout.
    output = (output + chunk).slice(-2048);
    base ??= output.match(/Local:\s+(http:\/\/127\.0\.0\.1:\d+)\s/u)?.[1];
  });
  const deadline = Date.now() + 90_000;
  while (Date.now() < deadline) {
    abort.signal.throwIfAborted();
    if (base) {
      const response = await fetch(`${base}/api/chatbot`, {
        signal: AbortSignal.timeout(2000), redirect: "error",
      }).catch(() => null);
      // The JSON endpoint only exposes POST.
      if (response) {
        await response.body?.cancel();
        if (response.status === 405) return base;
      }
    }
    if (await Promise.race([server.done.then(() => true), delay(500, false)])) break;
  }
  throw new Error("next start でループバックの /api/chatbot を起動できませんでした。");
}

async function measure(phase, mock, artifactDir, key) {
  const variant = phase === "before" ? "before" : "after";
  const archive = join(artifactDir, `chatbot-build-${variant}`, "chatbot-app.tar.gz");
  if (!existsSync(archive)) throw new Error(`ビルド成果物を配置してください。 ${archive}`);
  const lock = createServer((socket) => socket.destroy());
  lock.listen(33103, host);
  await once(lock, "listening").catch(() => { throw new Error("別の anzans3 計測を終了してから実行してください。"); });

  const cache = join(root, ".cache");
  let scratch;
  let app;
  let archiveReady = false;
  let db;
  let database;
  let server;
  let reportFiles = [];
  try {
    mkdirSync(cache, { recursive: true });
    if (realpathSync(cache) !== join(realpathSync(root), ".cache")) throw new Error("作業用 .cache の位置が不正です。");
    scratch = mkdtempSync(join(cache, "anzans3-"));
    app = join(scratch, "app");
    mkdirSync(app);
    unpack(archive, app);
    await scanBuild(app, key);
    archiveReady = true;
    const { revision, variant: packedVariant, nodeVersion } = JSON.parse(readFileSync(join(app, "build.json"), "utf8"));
    if (!/^[a-f0-9]{40}$/u.test(revision) || packedVariant !== variant ||
      (variant === "before" && revision !== baseline) || process.version !== nodeVersion) {
      throw new Error("成果物の対象コミット、ビルド種別、Node.js バージョンを確認してください。");
    }
    const artifactLock = join(app, "package-lock.json");
    if (hashFiles([artifactLock]) !== hashFiles([join(web, "package-lock.json")])) {
      throw new Error("成果物と手元の web/package-lock.json が一致しません。");
    }
    const modules = join(web, "node_modules");
    const next = join(modules, "next", "dist", "bin", "next");
    const vitest = join(modules, "vitest", "vitest.mjs");
    if (![next, vitest].every(existsSync)) throw new Error("web の依存パッケージを npm ci で用意してください。");
    symlinkSync(realpathSync(modules), join(app, "node_modules"), process.platform === "win32" ? "junction" : "dir");

    const out = join(mock ? join(artifactDir, "mock-reports") : join(runRoot, "research", "anzeval"), `${phase}.json`);
    const trace = join(scratch, "trace.jsonl");
    reportFiles = [out, `${out}.tmp`, trace];
    await scanReportFiles(reportFiles, key);
    const hydrogen = phase === "hydrogen";
    const flash = "gemini-3.8-flash";
    const common = {
      ...osEnv,
      NEXT_TELEMETRY_DISABLED: "1",
      CHATBOT_EVAL_TRACE: trace,
      CHATBOT_EVAL_MODEL: hydrogen ? "gemini-4-hydrogen" : flash,
      CHATBOT_EVAL_MOCK: mock ? "1" : "0",
    };
    const originals = join(root, "docs", "chatbot-genquality-recheck-2026-07-03-night.json");
    const harness = join(web, "src", "lib", "chatbot-genquality-live.test.ts");
    const vitestConfig = join(tools, "vitest.config.mjs");
    const fingerprint = hashFiles([
      join(app, "build.json"), join(app, ".next", "BUILD_ID"), artifactLock,
      traceHook, originals, harness, vitestConfig, fileURLToPath(import.meta.url),
    ]);
    // Match chatbot-eval.yml: the runner is shared, its imports come from the evaluated revision.
    copyFileSync(harness, join(app, "src", "lib", "chatbot-genquality-live.test.ts"));

    db = await PGlite.create();
    await db.exec(readFileSync(join(app, "schema.sql"), "utf8"));
    database = new PGLiteSocketServer({ db, host, port: 0 });
    await database.start();
    const dbAddress = database.getServerConn();
    if (!/^127\.0\.0\.1:\d+$/u.test(dbAddress)) throw new Error("使い捨て DB がループバックで起動しませんでした。");
    server = nodeChild([
      "--import", pathToFileURL(traceHook).href, next, "start", "--hostname", host, "--port", "0",
    ], app, {
      ...common,
      DATABASE_URL: `postgresql://postgres@${dbAddress}/postgres?schema=chatbot_eval&sslmode=disable&connection_limit=1`,
      GEMINI_API_KEY: key,
      LEGAL_CHAT_AI_ENABLED: "true",
      MOBILE_LEDGER_ENABLED: "true",
      MOBILE_AI_PRICED_MODEL: flash,
      MOBILE_AI_INPUT_JPY_PER_MILLION: hydrogen ? "300" : "160",
      MOBILE_AI_OUTPUT_JPY_PER_MILLION: hydrogen ? "3000" : "960",
      MOBILE_AI_COST_MARGIN: "1.5",
      SHARED_STATE_HMAC_SECRET: randomBytes(32).toString("hex"),
    }, ["ignore", "pipe", "ignore"]);
    const base = await waitForNext(server);
    console.log(`[anzans3] ${phase} ${revision} (${mock ? "模擬" : "端末内計測"})`);
    const test = nodeChild([vitest, "run", "--config", vitestConfig], app, {
      ...common,
      CHATBOT_GENQUALITY_LIVE: "1",
      CHATBOT_EVAL_BASE_URL: base,
      CHATBOT_EVAL_ORIGINAL: originals,
      CHATBOT_EVAL_INTERVAL_MS: mock ? "0" : "16000",
      CHATBOT_EVAL_WORKDIR: scratch,
      CHATBOT_EVAL_LOCAL_RUN: `${phase}:${mock ? "mock" : "live"}:${fingerprint}`,
      CHATBOT_GENQUALITY_OUT: out,
      EVAL_PHASE: hydrogen ? "compare" : phase,
      EVAL_TARGET: revision,
    }, ["ignore", "inherit", "inherit"]);
    const status = await test.done;
    abort.signal.throwIfAborted();
    if (status !== 0) throw new Error("計測は途中で停止しました。出力を確認し、同じコマンドで再開できます。");
  } finally {
    try {
      if (server) {
        server.stop();
        await server.done;
      }
      await database?.stop();
      await db?.close();
      await scanReportFiles(reportFiles, key);
      if (archiveReady) {
        rmSync(join(app, "node_modules"), { force: true });
        await scanBuild(app, key);
        console.log("[anzans3] ビルド成果物と出力の認証文字列検査を通過");
      }
    } finally {
      lock.close();
      // scratch is an exclusive mkdtemp child of the verified workspace cache.
      if (scratch?.startsWith(cache + sep)) rmSync(scratch, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
    }
  }
}

let key;
try {
  const [phase, flag, dir, ...extra] = process.argv.slice(2);
  const mock = flag === "--mock";
  if (!phases.includes(phase) || (flag && !mock) || extra.length) {
    throw new Error("使い方: bash tools/anzans3/run.sh <before|after|hydrogen> [--mock [artifact-dir]]");
  }
  key = mock ? `anzans3-mock-${randomBytes(24).toString("hex")}` : readFileSync(0, "utf8");
  if (key.length < 16 || key !== key.trim() || /[\r\n\0]/u.test(key)) {
    throw new Error("実行環境に有効な形式の GEMINI_API_KEY を設定してください。");
  }
  await measure(phase, mock, resolve(dir ?? join(runRoot, "tools", "anzans3", "artifacts")), key);
} catch (error) {
  const message = error?.constructor === Error ? error.message : "準備または後片付けに失敗しました。";
  console.error("[anzans3] " + (key ? message.replaceAll(key, "[redacted]") : message));
  process.exitCode = 1;
}
