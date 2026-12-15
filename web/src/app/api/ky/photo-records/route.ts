import { PUBLIC_COMMERCE_PAUSED } from "@/config/commerce-visibility";
import { officialAreaCandidateById } from "@/lib/area/official-area-resolver";
import {
  expiresAt,
  parseHazard,
  parseSkipped,
  shortText,
  type PhotoParticipant,
} from "@/lib/ky/photo-ky";
import { billingDb, getEntitlement } from "@/lib/mobile/billing-service";
import { member, failure, json } from "@/lib/mobile/http";
import { getCloudOwnerId } from "@/lib/server/cloud-owner";
import { getServiceSupabase } from "@/lib/supabase/server";
import { cleanJpeg, photoJson } from "@/lib/server/photo-ky-input";
import { buildPdfFromJpegPages } from "@/lib/ky/pdf-export";
import { bucket, table, erasePhotoRecord } from "@/lib/server/photo-ky-records";

const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const invalid = () => json({ error: { code: "INVALID_REQUEST" } }, 400);
const failed = () => json({ error: { code: "STORAGE_UNAVAILABLE" } }, 502);
async function access(request: Request) {
  const userId = await member(request);
  const owner = await getCloudOwnerId();
  if (!owner) throw new Error("UNAUTHORIZED");
  const rights = PUBLIC_COMMERCE_PAUSED ? null : await getEntitlement(userId, { snapshot: true });
  const pro = PUBLIC_COMMERCE_PAUSED || (rights?.plan === "pro" && rights.syncState === "verified");
  // 消すのは、料金プランに関係なく本人ならいつでもできる（解約した人・写っている人の求めに応える）。
  if (!pro && request.method !== "DELETE") {
    if (request.method !== "GET") throw new Error("FORBIDDEN");
    const ended = await billingDb().mobileGrant.findFirst({
      where: {
        userId,
        environment: "PRODUCTION",
        // Reconciliation marks ended subscriptions revoked. Their paid period end
        // still establishes the owner's 90-day, PDF-only export window.
        expiresAt: {
          lte: new Date(),
          gt: new Date(Date.now() - 90 * 86400000),
        },
      },
    });
    if (!ended) throw new Error("FORBIDDEN");
  }
  const db = getServiceSupabase();
  return { db, owner, pro };
}
const unconfigured = () => json({ reason: "cloud_not_configured" }, 503);

export async function GET(request: Request) {
  try {
    const { db, owner, pro } = await access(request);
    if (!db) return unconfigured();
    const params = new URL(request.url).searchParams;
    if (params.get("areas") === "1") {
      if (!pro) return json({ areas: [] });
      const { data, error } = await db
        .from("ky_photo_areas")
        .select("area_id")
        .eq("owner", owner);
      return error ? failed() : json({ areas: data.map((r) => r.area_id) });
    }
    const id = params.get("id");
    const now = new Date().toISOString();
    const from = params.get("from"),
      to = params.get("to");
    // 期間でまとめて持ち出す（Pro）。作業日の古い順に最大200件のIDだけ。
    if (from !== null || to !== null) {
      const day = /^\d{4}-\d\d-\d\d$/;
      if (!pro) return json({ reason: "pro_required" }, 403);
      if (!from || !to || !day.test(from) || !day.test(to) || from > to)
        return invalid();
      const { data, error } = await db
        .from(table)
        .select("id,work_date,created_at")
        .eq("owner", owner)
        .eq("state", "ready")
        .gt("expires_at", now)
        .gte("work_date", from)
        .lte("work_date", to)
        .order("work_date", { ascending: true })
        .order("created_at", { ascending: true })
        .limit(200);
      return error ? failed() : json({ ids: data.map((r) => r.id) });
    }
    if (!id) {
      const offset = Number(params.get("offset") ?? 0);
      if (!Number.isSafeInteger(offset) || offset < 0 || offset > 1000000)
        return invalid();
      const pageSize = 60;
      const { data, error } = await db
        .from(table)
        .select("id,area_label,work_date,created_at")
        .eq("owner", owner)
        .eq("state", "ready")
        .gt("expires_at", now)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(offset, offset + pageSize);
      return error
        ? failed()
        : json({
            records: data.slice(0, pageSize),
            pdfOnly: !pro,
            nextOffset: data.length > pageSize ? offset + pageSize : null,
          });
    }
    if (!uuid.test(id)) return invalid();
    const { data: r, error } = await db
      .from(table)
      .select("*")
      .eq("owner", owner)
      .eq("state", "ready")
      .gt("expires_at", now)
      .eq("id", id)
      .maybeSingle();
    if (error) return failed();
    if (!r) return json({ reason: "not_found" }, 404);
    if (!pro) {
      const pages = [];
      for (const path of r.pdf_pages as string[]) {
        if (!path.startsWith(owner + "/" + id + "/")) return failed();
        const image = await db.storage.from(bucket).download(path);
        if (image.error) return failed();
        pages.push({
          width: 1240,
          height: 1754,
          bytes: new Uint8Array(await image.data.arrayBuffer()),
        });
      }
      const bytes = buildPdfFromJpegPages(pages);
      return new Response(Uint8Array.from(bytes).buffer, {
        headers: {
          "Content-Type": "application/pdf",
          "Cache-Control": "private, no-store",
          "Content-Disposition":
            "attachment; filename=ky-" + r.work_date + ".pdf",
        },
      });
    }
    const people = r.participants as {
      name: string;
      kind: string;
      path: string;
    }[];
    const paths = [
      ...(r.photo_path ? [r.photo_path] : []),
      ...people.flatMap((p) => p.kind === "check" && !p.path ? [] : [p.path]),
    ];
    if (!paths.every((path) => path.startsWith(owner + "/" + id + "/")))
      return failed();
    const urls = new Map<string, string>();
    if (paths.length) {
      const links = await db.storage.from(bucket).createSignedUrls(paths, 300);
      if (links.error || links.data.length !== paths.length) return failed();
      for (const [index, path] of paths.entries()) {
        const item = links.data[index];
        if (item.error || !item.signedUrl) return failed();
        urls.set(path, item.signedUrl);
      }
    }
    return json({
      pdfOnly: !pro,
      record: {
        id,
        areaId: r.area_id,
        areaLabel: r.area_label,
        work: r.work,
        workDate: r.work_date,
        weather: r.weather,
        items: r.items,
        ...(r.leader ? { leader: r.leader } : {}),
        ...(r.goal ? { goal: r.goal } : {}),
        ...(Array.isArray(r.skipped) && r.skipped.length
          ? { skipped: r.skipped }
          : {}),
        createdAt: r.created_at,
        photo: r.photo_path ? urls.get(r.photo_path) ?? "" : "",
        participants: people.map((p) => ({
          name: p.name,
          kind: p.kind,
          image: urls.get(p.path) ?? "",
        })),
      },
    });
  } catch (e) {
    return failure(e);
  }
}

export async function POST(request: Request) {
  try {
    const { db, owner } = await access(request);
    if (!db) return unconfigured();
    if (request.headers.get("x-cloud-consent") !== "ky-photo-v1")
      return json({ reason: "consent_required" }, 428);
    const raw = await photoJson(request, 4_400_000);
    if (!raw || typeof raw !== "object") return invalid();
    const r = raw as Record<string, unknown>;
    const area =
      typeof r.areaId === "string" && officialAreaCandidateById(r.areaId);
    if (!area) return invalid();
    if (r.action === "area") {
      const { error } = await db
        .from("ky_photo_areas")
        .upsert({ owner, area_id: area.id }, { onConflict: "owner,area_id" });
      return error ? failed() : json({ ok: true });
    }
    const { id, workDate, weather, work, items, participants } = r;
    // 職長と行動目標は空でもよい。あれば短い文字だけ。
    const optional = (v: unknown, limit: number) =>
      v === undefined || v === "" || shortText(v, limit);
    if (!optional(r.leader, 40) || !optional(r.goal, 60)) return invalid();
    // 今回の組に選ばなかった重大な候補（AIの案）。無くてもよい。
    const skipped = parseSkipped(r.skipped);
    if (!skipped) return invalid();
    if (
      typeof id !== "string" ||
      !uuid.test(id) ||
      typeof workDate !== "string" ||
      !/^\d{4}-\d\d-\d\d$/.test(workDate) ||
      !shortText(weather, 100) ||
      !shortText(work) ||
      !Array.isArray(items) ||
      items.length < 1 ||
      items.length > 3 ||
      !items.every(parseHazard) ||
      !Array.isArray(participants) ||
      !participants.length ||
      participants.length > 50 ||
      !Array.isArray(r.pages) ||
      r.pages.length !== 1
    )
      return invalid();
    const now = Date.now(),
      timestamp =
        r.createdAt === undefined ? now : Date.parse(String(r.createdAt));
    if (!Number.isFinite(timestamp) || timestamp > now + 300000)
      return invalid();
    const createdAt = new Date(Math.min(timestamp, now)).toISOString();
    const expiry = expiresAt(createdAt);
    if (Date.parse(expiry) <= now) return invalid();
    const prefix = owner + "/" + id + "/";
    const images: { path: string; bytes: Buffer }[] = [];
    const people: { name: string; path: string; kind: string }[] = [];
    const pdfPages: string[] = [];
    async function add(asset: unknown, path: string, limit?: number) {
      if (
        typeof asset !== "string" ||
        !asset.startsWith("data:image/jpeg;base64,")
      )
        throw new TypeError();
      images.push({
        path: prefix + path,
        bytes: await cleanJpeg(asset.slice(23), limit),
      });
    }
    try {
      if (r.photo !== "" && r.photo !== undefined)
        await add(r.photo, "site.jpg");
      for (const [i, page] of r.pages.entries()) {
        const path = prefix + "sheet-" + i + ".jpg";
        const bytes = await cleanJpeg(page, 1_500_000, 1754);
        images.push({ path, bytes });
        pdfPages.push(path);
      }
      for (const [index, p] of participants.entries()) {
        const person = p as Partial<PhotoParticipant>;
        if (
          !person ||
          !shortText(person.name, 40) ||
          !["face", "sign", "check"].includes(person.kind ?? "")
        )
          return invalid();
        if (person.kind === "check") {
          if (person.image !== "") return invalid();
          people.push({ name: person.name.trim(), kind: "check", path: "" });
          continue;
        }
        const path = "participant-" + index + ".jpg";
        await add(person.image, path, 150000);
        people.push({
          name: person.name.trim(),
          kind: person.kind!,
          path: prefix + path,
        });
      }
    } catch {
      return invalid();
    }
    const row = {
      id,
      owner,
      area_id: area.id,
      area_label: area.label,
      work_date: workDate,
      work,
      weather,
      items: items.map(parseHazard),
      participants: people,
      leader: typeof r.leader === "string" ? r.leader.trim() : "",
      goal: typeof r.goal === "string" ? r.goal.trim() : "",
      skipped,
      pdf_pages: pdfPages,
      photo_path: r.photo ? prefix + "site.jpg" : "",
      created_at: createdAt,
      expires_at: expiry,
      state: "pending",
    };
    const inserted = await db.from(table).insert(row);
    if (inserted.error) {
      if (inserted.error.code === "23505") {
        const previous = await db
          .from(table)
          .select("id")
          .eq("owner", owner)
          .eq("id", id)
          .eq("state", "ready")
          .maybeSingle();
        if (previous.data) return json({ ok: true, id });
      }
      return failed();
    }
    try {
      for (const image of images) {
        const upload = await db.storage
          .from(bucket)
          .upload(image.path, image.bytes, {
            contentType: "image/jpeg",
            cacheControl: "0",
          });
        if (upload.error) throw new Error();
      }
      const ready = await db
        .from(table)
        .update({ state: "ready" })
        .eq("id", id)
        .eq("owner", owner)
        .eq("state", "pending")
        .select("id")
        .single();
      if (ready.error) throw new Error();
      return json({ ok: true, id }, 201);
    } catch {
      await erasePhotoRecord(db, row);
      return failed();
    }
  } catch (e) {
    if (e instanceof RangeError)
      return json({ reason: "payload_too_large" }, 413);
    if (e instanceof SyntaxError) return invalid();
    return failure(e);
  }
}
export async function DELETE(request: Request) {
  try {
    const { db, owner } = await access(request);
    if (!db) return unconfigured();
    const id = new URL(request.url).searchParams.get("id");
    if (!id || !uuid.test(id)) return invalid();
    const { data, error } = await db
      .from(table)
      .select("id,owner,photo_path,pdf_pages,participants")
      .eq("owner", owner)
      .eq("id", id)
      .neq("state", "pending")
      .maybeSingle();
    if (error) return failed();
    if (data) await erasePhotoRecord(db, data);
    return json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
