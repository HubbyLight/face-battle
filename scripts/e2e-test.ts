// 실제 Supabase에 대고 lib/api.ts 전체 흐름을 끝까지 테스트한다.
// 실행: npx tsx scripts/e2e-test.ts
// 행위자(A, B, 관중...)마다 worker 하나(scripts/actors.ts). 끝나면 테스트가 만든 플레이어·대결·투표·셀카를 지운다.
import { rate } from "../supabase/functions/_shared/rating";
import { Actor, type Battle, type Player, check, cleanup, expectError, results, sleep, testPng } from "./actors";

const FACE = "winktongue";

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

void main();
