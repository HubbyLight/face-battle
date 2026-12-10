// 실제 Supabase에 대고 lib/api.ts 전체 흐름을 끝까지 테스트한다.
// 실행: npx tsx scripts/e2e-test.ts
// 행위자(A, B, 관중...)마다 worker thread 하나 = lib/api.ts 모듈·세션 하나. 메인이 메시지로 api 함수를 부른다.
// 끝나면 테스트가 만든 플레이어·대결·투표·셀카를 서비스 키로 지운다(키: SUPABASE_SERVICE_ROLE_KEY 또는 supabase CLI).
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { execSync } from "node:child_process";
import { deflateSync } from "node:zlib";
import { createClient } from "@supabase/supabase-js";
import { rate } from "../supabase/functions/_shared/rating";

const REF = "fuuzmqpptudnumwyqylc";
const FACE = "winktongue";

type Msg = { id: number; fn: string; args: unknown[] };
type Reply = { id: number; ok: boolean; value?: unknown; error?: string };
type EventMsg = { event: string; payload: unknown };

// ───────── worker: api 함수 대행 ─────────
async function actorMain() {
  const api = (await import("../lib/api")) as unknown as Record<string, (...a: unknown[]) => unknown>;
  const port = parentPort!;
  port.on("message", async ({ id, fn, args }: Msg) => {
    try {
      let value: unknown;
      if (fn === "subscribeBattle") {
        api.subscribeBattle(args[0], {
          matched: (p: unknown) => port.postMessage({ event: "matched", payload: p }),
          selfie: (p: unknown) => port.postMessage({ event: "selfie", payload: p }),
          vote: (p: unknown) => port.postMessage({ event: "vote", payload: p }),
          reaction: (p: unknown) => port.postMessage({ event: "reaction", payload: p }),
          result: (p: unknown) => port.postMessage({ event: "result", payload: p }),
        });
      } else if (fn === "subscribeBattleStarted") {
        api.subscribeBattleStarted((p: unknown) => port.postMessage({ event: "battle_started", payload: p }));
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


// ───────── 메인 ─────────

type Battle = {
  id: string;
  startsAt: number;
  status: string;
  isSolo: boolean;
  vsCreator: boolean;
  mySide: string | null;
  expression: { id: string };
};
type Player = { id: string; rating: number };

class Actor {
  worker: Worker;
  events: EventMsg[] = [];
  private seq = 0;
  private pending = new Map<number, (r: Reply) => void>();
  ready: Promise<void>;
  constructor(public name: string) {
    this.worker = new Worker(new URL(import.meta.url), { workerData: { name } });
    this.ready = new Promise((resolve) => {
      this.worker.on("message", (m: Reply & EventMsg & { ready?: string }) => {
        if (m.ready) return resolve();
        if (m.event) return void this.events.push({ event: m.event, payload: m.payload });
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
function testPng(rgb: [number, number, number]): string {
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

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const results: { item: string; pass: boolean; detail: string }[] = [];
function check(item: string, pass: boolean, detail: string) {
  results.push({ item, pass, detail });
  console.log(`${pass ? "PASS" : "FAIL"}  ${item} — ${detail}`);
}
async function expectError(p: Promise<unknown>) {
  try {
    await p;
    return null;
  } catch (e) {
    return e instanceof Error ? e.message : String(e);
  }
}

function serviceKey(): string {
  if (process.env.SUPABASE_SERVICE_ROLE_KEY) return process.env.SUPABASE_SERVICE_ROLE_KEY;
  const out = execSync(`supabase projects api-keys --remote=${REF} -o json`, { stdio: ["ignore", "pipe", "ignore"] });
  const keys: { name: string; api_key: string }[] = JSON.parse(out.toString());
  return (keys.find((k) => k.name === "service_role") ?? keys.find((k) => k.api_key?.startsWith("sb_secret_")))!.api_key;
}

async function main() {
  const actors: Actor[] = [];
  const actor = (name: string) => {
    const a = new Actor(name);
    actors.push(a);
    return a;
  };
  const players: string[] = [];
  const join = async (a: Actor) => {
    const p = await a.call<Player>("ensurePlayer", `e2e-${a.name}`);
    players.push(p.id);
    return p;
  };
  const grey = testPng([128, 128, 128]);
  const ref = testPng([255, 212, 0]);

  try {
    // 8) 관중 W는 처음부터 lobby를 듣는다
    const W = actor("W");
    await W.call("subscribeBattleStarted");

    // 1) 1:1 매칭
    const A = actor("A");
    const B = actor("B");
    await Promise.all([join(A), join(B)]);
    const pa = A.call<Battle>("findMatch", FACE);
    await sleep(2000);
    const pb = B.call<Battle>("findMatch", FACE);
    const bB = await pb;
    const joinedAt = Date.now();
    const bA = await pa;
    const startDiff = bB.startsAt - (joinedAt + 3000);
    check(
      "1) 1:1 매칭",
      bA.id === bB.id && bA.mySide === "a" && bB.mySide === "b" && Math.abs(startDiff) < 1500 && bB.expression.id === FACE,
      `같은 대결=${bA.id === bB.id}, side A=${bA.mySide} B=${bB.mySide}, startsAt-(합류+3s)=${startDiff}ms, 표정=${bB.expression.id}`,
    );
    const battleId = bA.id;

    // 8) 관중: getLiveBattle
    const live = await W.call<Battle | null>("getLiveBattle");
    check("8a) getLiveBattle", live?.id === battleId, `반환=${live?.id ?? "null"}`);

    // 2) 셀카 업로드 → 상대 구독에 selfie 이벤트
    await Promise.all([A.call("subscribeBattle", battleId), B.call("subscribeBattle", battleId)]);
    await sleep(1000);
    await Promise.all([A.call("uploadSelfie", battleId, grey), B.call("uploadSelfie", battleId, grey)]);
    await sleep(1500);
    const aSaw = A.got("selfie").map((e) => (e.payload as { side: string }).side);
    const bSaw = B.got("selfie").map((e) => (e.payload as { side: string }).side);
    check("2) 셀카 업로드 + selfie 이벤트", aSaw.includes("b") && bSaw.includes("a"), `A 수신=${aSaw}, B 수신=${bSaw}`);

    // 3) 투표
    const [C, D, E] = [actor("C"), actor("D"), actor("E")];
    await Promise.all([join(C), join(D), join(E)]);
    const before = A.got("vote").length;
    await C.call("castVote", battleId, "a");
    await D.call("castVote", battleId, "a");
    const v = await E.call<{ a: number; b: number }>("castVote", battleId, "b");
    const dup = await expectError(C.call("castVote", battleId, "b"));
    const self = await expectError(A.call("castVote", battleId, "a"));
    await sleep(1500);
    const votes = await W.call<{ a: number; b: number }>("getVotes", battleId);
    const voteEvents = A.got("vote").slice(before);
    const last = voteEvents.at(-1)?.payload as { a: number; b: number } | undefined;
    check(
      "3) 투표",
      v.a === 2 && v.b === 1 && votes.a === 2 && votes.b === 1 && !!dup && !!self && voteEvents.length === 3 && last?.a === 2 && last?.b === 1,
      `집계=${JSON.stringify(votes)}, 중복=${dup ?? "허용됨"}, 자기투표=${self ?? "허용됨"}, vote 이벤트 ${voteEvents.length}개, 마지막=${JSON.stringify(last)}`,
    );

    // 4) 판정: 얼굴 없음 → retake, 두 번 불러도 한 번만 저장
    const [j1, j2] = await Promise.all([
      A.call<{ status: string; result: { comment: string } }>("judgeBattle", battleId, ref),
      B.call<{ status: string; result: { comment: string } }>("judgeBattle", battleId, ref),
    ]);
    const j3 = await A.call<{ status: string; result: { comment: string } }>("judgeBattle", battleId, ref);
    const after = await W.call<Battle>("getBattle", battleId);
    const [ra, rb] = await Promise.all([A.call<Player>("getMe"), B.call<Player>("getMe")]);
    check(
      "4) 판정 retake + 1회 저장",
      j1.status === "retake" && after.status === "retake" && j1.result.comment === j2.result.comment && j2.result.comment === j3.result.comment && ra.rating === 1000 && rb.rating === 1000,
      `status=${j1.status}/${j2.status}/${j3.status}, DB=${after.status}, 한 줄 평 동일=${j1.result.comment === j2.result.comment && j2.result.comment === j3.result.comment} ("${j1.result.comment}"), 점수 A=${ra.rating} B=${rb.rating}`,
    );

    // 5) 점수 규칙 (judge 함수가 쓰는 rate 그대로)
    const cases = [
      { name: "80% 이상 압승", r: rate("a", { a: 4, b: 1 }), want: 30 },
      { name: "50~60% 접전", r: rate("a", { a: 3, b: 2 }), want: 15 },
      { name: "AI·관중 반대", r: rate("a", { a: 1, b: 3 }), want: 10 },
      { name: "관중 0명", r: rate("b", { a: 0, b: 0 }), want: 20 },
    ];
    const bad = cases.filter((c) => c.r.delta !== c.want);
    check(
      "5) 점수 규칙",
      bad.length === 0,
      cases.map((c) => `${c.name} ±${c.r.delta}(${c.r.verdict})`).join(", "),
    );

    // 6) 제작자 대결: 상대 없이 10초 → vsCreator
    const F = actor("F");
    await join(F);
    const t0 = Date.now();
    const bF = await F.call<Battle>("findMatch", FACE);
    const waited = Date.now() - t0;
    check(
      "6) 제작자 대결 전환",
      bF.vsCreator && !bF.isSolo && bF.status === "live" && waited >= 9500,
      `vsCreator=${bF.vsCreator}, isSolo=${bF.isSolo}(false면 점수 변동 대상), 대기 ${waited}ms`,
    );

    // 7) 혼자하기: 점수 변동 없음
    const G = actor("G");
    const g0 = await join(G);
    const bG = await G.call<Battle>("startSolo", FACE);
    await G.call("uploadSelfie", bG.id, grey);
    const jG = await G.call<{ status: string; outcome: { delta: number } | null }>("judgeBattle", bG.id, ref);
    const g1 = await G.call<Player>("getMe");
    check(
      "7) 혼자하기",
      bG.isSolo && !bG.vsCreator && g1.rating === g0.rating,
      `isSolo=${bG.isSolo}, 판정=${jG.status}, 점수 ${g0.rating}→${g1.rating}`,
    );

    // 8) lobby battle_started
    await sleep(1000);
    const started = W.got("battle_started").map((e) => (e.payload as { battleId: string }).battleId);
    check(
      "8b) lobby battle_started",
      started.includes(battleId) && started.includes(bF.id) && !started.includes(bG.id),
      `1:1=${started.includes(battleId)}, 제작자=${started.includes(bF.id)}, 혼자하기 제외=${!started.includes(bG.id)}`,
    );
  } catch (e) {
    check("실행", false, e instanceof Error ? e.stack ?? e.message : String(e));
  } finally {
    await Promise.all(actors.map((a) => a.worker.terminate()));
    await cleanup(players);
  }

  console.log("\n| 항목 | 결과 | 내용 |\n| --- | --- | --- |");
  for (const r of results) console.log(`| ${r.item} | ${r.pass ? "PASS" : "FAIL"} | ${r.detail.replace(/\n/g, " ")} |`);
  process.exit(results.every((r) => r.pass) ? 0 : 1);
}

// 테스트가 만든 것만 지운다: 이 플레이어들이 낀 대결 → 셀카 파일, 투표, 대결 → 플레이어 → auth 유저
async function cleanup(playerIds: string[]) {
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

void (isMainThread ? main() : actorMain());
