// 부하 테스트: 익명 관중 N명(기본 30)이 한 대결의 battle 채널 + lobby presence를 구독하고 동시에 투표·반응을 보낸다.
// 실행: npx tsx scripts/load-test.ts [N] [연타 횟수/초]
// 측정: 익명 로그인 에러/레이트리밋, presence 수, 반응·투표 유실, 반응 지연(평균/최대). 끝나면 테스트 데이터 삭제.
import { Actor, type Battle, type Player, check, cleanup, results, sleep } from "./actors";

const N = Number(process.argv[2] ?? 30);

const stats = (xs: number[]) =>
  xs.length
    ? { avg: Math.round(xs.reduce((a, b) => a + b, 0) / xs.length), max: Math.max(...xs), p95: xs.sort((a, b) => a - b)[Math.floor(xs.length * 0.95)] }
    : { avg: NaN, max: NaN, p95: NaN };

async function settle<T>(ps: Promise<T>[]) {
  const r = await Promise.allSettled(ps);
  return {
    ok: r.filter((x): x is PromiseFulfilledResult<Awaited<T>> => x.status === "fulfilled").map((x) => x.value),
    errors: r.filter((x): x is PromiseRejectedResult => x.status === "rejected").map((x) => String(x.reason?.message ?? x.reason)),
  };
}
const summarize = (errors: string[]) =>
  errors.length ? Object.entries(errors.reduce<Record<string, number>>((m, e) => ((m[e] = (m[e] ?? 0) + 1), m), {})).map(([e, n]) => `${n}×"${e}"`).join(", ") : "없음";

async function main() {
  const actors: Actor[] = [];
  const players: string[] = [];
  try {
    // 대결 하나 (선수 1명 vs 제작자)
    const host = new Actor("host");
    actors.push(host);
    players.push((await host.call<Player>("ensurePlayer", "load-host")).id);
    const battle = await host.call<Battle>("startVsCreator", "winktongue");

    // 1) 익명 로그인 N명 동시
    const crowd = Array.from({ length: N }, (_, i) => new Actor(`S${i + 1}`));
    actors.push(...crowd);
    await Promise.all(crowd.map((a) => a.ready));
    let t = Date.now();
    const signIn = await settle(crowd.map((a, i) => a.call<Player>("ensurePlayer", `load-${i + 1}`)));
    const signInMs = Date.now() - t;
    players.push(...signIn.ok.map((p) => p.id));
    const rateLimited = signIn.errors.filter((e) => /rate|429|too many/i.test(e)).length;
    check(
      "A1) 익명 로그인 동시 " + N,
      signIn.ok.length === N,
      `성공 ${signIn.ok.length}/${N}, 레이트리밋 ${rateLimited}, 에러 ${summarize(signIn.errors)}, 전체 ${signInMs}ms`,
    );
    const active = crowd.filter((_, i) => signIn.ok[i] !== undefined).slice(0, signIn.ok.length);

    // 2) battle 채널 + lobby presence 동시 구독
    t = Date.now();
    const subs = await settle(
      active.flatMap((a) => [a.call("subscribeBattle", battle.id), a.call("subscribeLiveCount")]),
    );
    await sleep(6000);
    const lastCount = active.map((a) => (a.got("live_count").at(-1)?.payload as number | undefined) ?? 0);
    const sawAll = lastCount.filter((n) => n >= active.length).length;
    check(
      "A2) 구독 + presence",
      subs.errors.length === 0 && sawAll === active.length,
      `구독 에러 ${summarize(subs.errors)}, 6초 뒤 접속자 수 ${active.length}명 이상 본 관중 ${sawAll}/${active.length} (최소 ${Math.min(...lastCount)}, 최대 ${Math.max(...lastCount)})`,
    );

    // 3) 동시 투표 + 반응 (반응 payload에 보낸 시각을 실어 지연 측정)
    const reactionsBefore = active.map((a) => a.got("reaction").length);
    const votesBefore = active.map((a) => a.got("vote").length);
    t = Date.now();
    const [votes, reacts] = await Promise.all([
      settle(active.map((a, i) => a.call("castVote", battle.id, i % 3 === 2 ? "b" : "a"))),
      settle(active.map((a) => a.call("sendReaction", battle.id, `🔥|${a.name}|${Date.now()}`))),
    ]);
    const sendMs = Date.now() - t;
    await sleep(8000);

    const latencies: number[] = [];
    let reactionsGot = 0;
    let votesGot = 0;
    let finalSeen = 0;
    active.forEach((a, i) => {
      const rs = a.got("reaction").slice(reactionsBefore[i]);
      reactionsGot += rs.length;
      for (const r of rs) latencies.push(r.at - Number(String((r.payload as { emoji: string }).emoji).split("|")[2]));
      const vs = a.got("vote").slice(votesBefore[i]);
      votesGot += vs.length;
      const last = vs.at(-1)?.payload as { a: number; b: number } | undefined;
      if (last && last.a + last.b === votes.ok.length) finalSeen++;
    });
    const expectedR = reacts.ok.length * active.length;
    const expectedV = votes.ok.length * active.length;
    const lat = stats(latencies);
    check(
      "A3) 동시 투표 " + active.length,
      votes.errors.length === 0,
      `성공 ${votes.ok.length}/${active.length}, 에러 ${summarize(votes.errors)}, 호출 전체 ${sendMs}ms`,
    );
    check(
      "A4) 반응 전달",
      reacts.errors.length === 0 && reactionsGot === expectedR,
      `전달 ${reactionsGot}/${expectedR} (유실 ${expectedR - reactionsGot}, ${((1 - reactionsGot / expectedR) * 100).toFixed(1)}%), 지연 평균 ${lat.avg}ms / p95 ${lat.p95}ms / 최대 ${lat.max}ms, 송신 에러 ${summarize(reacts.errors)}`,
    );
    check(
      "A5) 투표 이벤트 전달",
      votesGot === expectedV && finalSeen === active.length,
      `전달 ${votesGot}/${expectedV} (유실 ${expectedV - votesGot}), 최종 집계(${votes.ok.length}표)를 본 관중 ${finalSeen}/${active.length}`,
    );
    // 4) 연타: 관중 전원이 초당 TAPS번씩 5초 동안 반응 (화면은 누를 때마다 sendReaction 1회)
    const TAPS = Number(process.argv[3] ?? 4);
    const before2 = active.map((a) => a.got("reaction").length);
    const sends: Promise<unknown>[] = [];
    for (let tick = 0; tick < TAPS * 5; tick++) {
      for (const a of active) sends.push(a.call("sendReaction", battle.id, `👏|${a.name}|${Date.now()}`));
      await sleep(1000 / TAPS);
    }
    const tap = await settle(sends);
    await sleep(8000);
    const lat2: number[] = [];
    let got2 = 0;
    active.forEach((a, i) => {
      const rs = a.got("reaction").slice(before2[i]);
      got2 += rs.length;
      for (const r of rs) lat2.push(r.at - Number(String((r.payload as { emoji: string }).emoji).split("|")[2]));
    });
    const exp2 = tap.ok.length * active.length;
    const l2 = stats(lat2);
    check(
      `A6) 연타 ${active.length}명×${TAPS}회/초×5초`,
      tap.errors.length === 0 && got2 === exp2,
      `송신 ${tap.ok.length}/${sends.length}, 전달 ${got2}/${exp2} (유실 ${exp2 - got2}, ${((1 - got2 / exp2) * 100).toFixed(1)}%), 지연 평균 ${l2.avg}ms / p95 ${l2.p95}ms / 최대 ${l2.max}ms, 에러 ${summarize(tap.errors)}, 초당 전달 요구 ≈ ${active.length * TAPS * active.length}건`,
    );

    console.log(`\n참고: 이번 폭주에서 Realtime이 전달해야 했던 메시지 ≈ ${expectedR + expectedV}건 (반응 ${expectedR} + 투표 ${expectedV}), 무료 플랜 한도 100건/초`);
  } catch (e) {
    check("실행", false, e instanceof Error ? (e.stack ?? e.message) : String(e));
  } finally {
    await Promise.all(actors.map((a) => a.worker.terminate()));
    await cleanup(players);
  }

  console.log("\n| 항목 | 결과 | 내용 |\n| --- | --- | --- |");
  for (const r of results) console.log(`| ${r.item} | ${r.pass ? "PASS" : "FAIL"} | ${r.detail.replace(/\n/g, " ")} |`);
  process.exit(results.every((r) => r.pass) ? 0 : 1);
}

void main();
