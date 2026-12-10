// 테스트용 행위자 하네스: 행위자마다 worker thread 하나 = lib/api.ts 모듈·세션 하나. 메인이 메시지로 api 함수를 부른다.
// 이 파일 자체가 worker 스크립트다.
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { execSync } from "node:child_process";
import { deflateSync } from "node:zlib";
import { createClient } from "@supabase/supabase-js";

export const REF = "fuuzmqpptudnumwyqylc";

type Msg = { id: number; fn: string; args: unknown[] };
type Reply = { id: number; ok: boolean; value?: unknown; error?: string };
type EventMsg = { event: string; payload: unknown; at: number }; // at = 수신 시각(ms)

// ───────── worker: api 함수 대행 ─────────
export async function actorMain() {
  const api = (await import("../lib/api")) as unknown as Record<string, (...a: unknown[]) => unknown>;
  const port = parentPort!;
  port.on("message", async ({ id, fn, args }: Msg) => {
    try {
      let value: unknown;
      const emit = (event: string) => (payload: unknown) => port.postMessage({ event, payload, at: Date.now() });
      if (fn === "subscribeBattle") {
        api.subscribeBattle(args[0], {
          matched: emit("matched"),
          selfie: emit("selfie"),
          vote: emit("vote"),
          reaction: emit("reaction"),
          result: emit("result"),
        });
      } else if (fn === "subscribeBattleStarted") {
        api.subscribeBattleStarted(emit("battle_started"));
      } else if (fn === "subscribeLiveCount") {
        api.subscribeLiveCount(emit("live_count"));
      } else {
        value = await api[fn](...args);
      }
      port.postMessage({ id, ok: true, value } satisfies Reply);
    } catch (e) {
      port.postMessage({ id, ok: false, error: e instanceof Error ? e.message : JSON.stringify(e) } satisfies Reply);
    }
  });
  port.postMessage({ ready: workerData.name });
}


export type Battle = {
  id: string;
  startsAt: number;
  status: string;
  isSolo: boolean;
  vsCreator: boolean;
  mySide: string | null;
  expression: { id: string };
};
export type Player = { id: string; rating: number };

export class Actor {
  worker: Worker;
  events: EventMsg[] = [];
  private seq = 0;
  private pending = new Map<number, (r: Reply) => void>();
  ready: Promise<void>;
  constructor(public name: string) {
    this.worker = new Worker(new URL(import.meta.url), { workerData: { name, actor: true } });
    this.ready = new Promise((resolve) => {
      this.worker.on("message", (m: Reply & EventMsg & { ready?: string }) => {
        if (m.ready) return resolve();
        if (m.event) return void this.events.push({ event: m.event, payload: m.payload, at: m.at });
        this.pending.get(m.id)?.(m);
        this.pending.delete(m.id);
      });
    });
  }
  async call<T = unknown>(fn: string, ...args: unknown[]): Promise<T> {
    await this.ready;
    const id = ++this.seq;
    const r = await new Promise<Reply>((resolve) => {
      this.pending.set(id, resolve);
      this.worker.postMessage({ id, fn, args } satisfies Msg);
    });
    if (!r.ok) throw new Error(r.error);
    return r.value as T;
  }
  got(event: string) {
    return this.events.filter((e) => e.event === event);
  }
}

// 64x64 단색 PNG (얼굴 없음)
export function testPng(rgb: [number, number, number]): string {
  const w = 64;
  const raw = Buffer.alloc((w * 3 + 1) * w);
  for (let y = 0; y < w; y++)
    for (let x = 0; x < w; x++) raw.set(rgb, y * (w * 3 + 1) + 1 + x * 3);
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (b: Buffer) => {
    let c = 0xffffffff;
    for (const x of b) c = crcTable[(c ^ x) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const c = Buffer.alloc(4);
    c.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, c]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(w, 4);
  ihdr.set([8, 2, 0, 0, 0], 8);
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
  return "data:image/png;base64," + png.toString("base64");
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
export const results: { item: string; pass: boolean; detail: string }[] = [];
export function check(item: string, pass: boolean, detail: string) {
  results.push({ item, pass, detail });
  console.log(`${pass ? "PASS" : "FAIL"}  ${item} — ${detail}`);
}
export async function expectError(p: Promise<unknown>) {
  try {
    await p;
    return null;
  } catch (e) {
    return e instanceof Error ? e.message : String(e);
  }
}

export function serviceKey(): string {
  if (process.env.SUPABASE_SERVICE_ROLE_KEY) return process.env.SUPABASE_SERVICE_ROLE_KEY;
  const out = execSync(`supabase projects api-keys --remote=${REF} -o json`, { stdio: ["ignore", "pipe", "ignore"] });
  const keys: { name: string; api_key: string }[] = JSON.parse(out.toString());
  return (keys.find((k) => k.name === "service_role") ?? keys.find((k) => k.api_key?.startsWith("sb_secret_")))!.api_key;
}

// 테스트가 만든 것만 지운다: 이 플레이어들이 낀 대결 → 셀카 파일, 투표, 대결 → 플레이어 → auth 유저
export async function cleanup(playerIds: string[]) {
  if (playerIds.length === 0) return;
  const db = createClient(`https://${REF}.supabase.co`, serviceKey(), { auth: { persistSession: false } });
  const ids = playerIds.join(",");
  const { data: battles } = await db.from("battles").select("id").or(`player_a.in.(${ids}),player_b.in.(${ids})`);
  const battleIds = (battles ?? []).map((b) => b.id as string);
  for (const id of battleIds) {
    const { data: files } = await db.storage.from("selfies").list(id);
    if (files?.length) await db.storage.from("selfies").remove(files.map((f) => `${id}/${f.name}`));
  }
  if (battleIds.length) {
    await db.from("votes").delete().in("battle_id", battleIds);
    await db.from("battles").delete().in("id", battleIds);
  }
  await db.from("votes").delete().in("voter", playerIds);
  await db.from("players").delete().in("id", playerIds);
  for (const id of playerIds) await db.auth.admin.deleteUser(id);
  console.log(`\n정리: 플레이어 ${playerIds.length}명, 대결 ${battleIds.length}개와 투표·셀카 삭제`);
}

if (!isMainThread && workerData?.actor) void actorMain();
