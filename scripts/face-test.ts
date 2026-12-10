// 진짜 얼굴 판정 테스트: creator/ 셀카를 선수 사진으로 써서 judgeBattle을 실제로 돌린다.
// 실행: npx tsx scripts/face-test.ts  (macOS: 기준 표정 SVG → PNG 변환에 qlmanage 사용)
// B1) 1:1 대결(A=정답 표정 셀카, B=다른 표정 셀카) + 관중 3표 → 점수·부위별 점수·승자·영어 한 줄 평·점수 변동 저장
// B2) 제작자 대결 → 판정 + 점수 변동 + 제작자 전적 반영
// 끝나면 테스트 데이터 삭제.
import { execSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { faceSvgString } from "../components/faces";
import { rate } from "../supabase/functions/_shared/rating";
import { Actor, type Battle, type Player, check, cleanup, results, sleep } from "./actors";

type Scores = { brows: number; eyes: number; mouth: number; head: number; vibe: number; total: number };
type Judge = {
  status: string;
  result: { scores: Record<"a" | "b", Scores | null>; aiWinner: "a" | "b"; comment: string };
  outcome: { winner: "a" | "b"; votes: { a: number; b: number }; verdict: string; delta: number } | null;
};
type FullBattle = Battle & { result: Judge["result"] | null; outcome: Judge["outcome"]; a: { nickname: string }; b: { nickname: string } };
type FullPlayer = Player & { wins: number; losses: number };

function referencePng(id: string): string {
  const dir = mkdtempSync(join(tmpdir(), "face-"));
  const svg = faceSvgString(id, 512).replace(/(<svg[^>]*>)/, `$1<rect width="100%" height="100%" fill="#fff"/>`);
  writeFileSync(join(dir, `${id}.svg`), svg);
  execSync(`qlmanage -t -s 512 -o "${dir}" "${join(dir, `${id}.svg`)}"`, { stdio: "ignore" });
  const png = readFileSync(join(dir, `${id}.svg.png`));
  rmSync(dir, { recursive: true });
  return "data:image/png;base64," + png.toString("base64");
}
const selfie = (id: string) => "data:image/jpeg;base64," + readFileSync(`creator/${id}.jpg`).toString("base64");
const PARTS = ["brows", "eyes", "mouth", "head", "vibe", "total"] as const;
const validScores = (s: Scores | null) => !!s && PARTS.every((k) => Number.isInteger(s[k]) && s[k] >= 0 && s[k] <= 100);
const fmt = (s: Scores | null) => (s ? PARTS.map((k) => `${k} ${s[k]}`).join("/") : "null");
const isEnglish = (t: string) => t.length > 0 && !/[ㄱ-힝]/.test(t);

async function main() {
  const actors: Actor[] = [];
  const players: string[] = [];
  const actor = (name: string) => {
    const a = new Actor(name);
    actors.push(a);
    return a;
  };
  const join2 = async (a: Actor, nickname: string) => {
    const p = await a.call<FullPlayer>("ensurePlayer", nickname);
    players.push(p.id);
    return p;
  };

  try {
    // B1) 1:1 대결: smirk 기준, A는 smirk 셀카(정답), B는 suspicious 셀카
    const FACE = "smirk";
    const ref = referencePng(FACE);
    const A = actor("A");
    const B = actor("B");
    await Promise.all([join2(A, "face-A"), join2(B, "face-B")]);
    const pa = A.call<Battle>("findMatch", FACE);
    await sleep(1500);
    const bB = await B.call<Battle>("findMatch", FACE);
    const bA = await pa;
    if (bA.id !== bB.id) throw new Error("A와 B가 같은 대결로 매칭되지 않음");
    const battleId = bA.id;
    await Promise.all([A.call("uploadSelfie", battleId, selfie("smirk")), B.call("uploadSelfie", battleId, selfie("suspicious"))]);

    const voters = [actor("C"), actor("D"), actor("E")];
    await Promise.all(voters.map((v, i) => join2(v, `face-${"CDE"[i]}`)));
    await voters[0].call("castVote", battleId, "a");
    await voters[1].call("castVote", battleId, "a");
    await voters[2].call("castVote", battleId, "b");

    const t = Date.now();
    const j = await A.call<Judge>("judgeBattle", battleId, ref);
    const judgeMs = Date.now() - t;
    const saved = await voters[0].call<FullBattle>("getBattle", battleId);
    const [pA, pB] = await Promise.all([A.call<FullPlayer>("getMe"), B.call<FullPlayer>("getMe")]);
    const o = saved.outcome;
    const expected = o ? rate(o.winner, o.votes) : null;
    const winnerP = o?.winner === "a" ? pA : pB;
    const loserP = o?.winner === "a" ? pB : pA;
    check(
      "B1a) 1:1 판정 저장",
      j.status === "judged" && saved.status === "judged" && validScores(saved.result!.scores.a) && validScores(saved.result!.scores.b) && !!saved.result!.aiWinner,
      `${judgeMs}ms, DB status=${saved.status}, A(smirk 셀카) ${fmt(saved.result?.scores.a ?? null)}, B(suspicious 셀카) ${fmt(saved.result?.scores.b ?? null)}, AI 승자=${saved.result?.aiWinner}`,
    );
    check("B1b) 영어 한 줄 평", isEnglish(saved.result?.comment ?? ""), `"${saved.result?.comment}"`);
    check(
      "B1c) 점수 변동",
      !!o && !!expected && o.delta === expected.delta && o.votes.a === 2 && o.votes.b === 1 &&
        winnerP.rating === 1000 + o.delta && loserP.rating === 1000 - o.delta && winnerP.wins === 1 && loserP.losses === 1,
      `투표 ${JSON.stringify(o?.votes)}, 판정 ${o?.verdict} ±${o?.delta} (규칙상 ±${expected?.delta}), 승자 ${winnerP.rating}점 ${winnerP.wins}승 / 패자 ${loserP.rating}점 ${loserP.losses}패`,
    );
    check("B1d) 정답 셀카가 이김(상식 확인)", o?.winner === "a", `승자=${o?.winner === "a" ? "A(smirk 셀카)" : "B(suspicious 셀카)"}`);

    // B2) 제작자 대결: winktongue 기준, F는 meh 셀카 → 제작자(winktongue 셀카)가 이겨야 정상
    const FACE2 = "winktongue";
    const ref2 = referencePng(FACE2);
    const F = actor("F");
    await join2(F, "face-F");
    const recBefore = await F.call<{ wins: number; losses: number }>("getCreatorRecord");
    const bF = await F.call<Battle>("startVsCreator", FACE2);
    await F.call("uploadSelfie", bF.id, selfie("meh"));
    const jF = await F.call<Judge>("judgeBattle", bF.id, ref2);
    const savedF = await F.call<FullBattle>("getBattle", bF.id);
    const pF = await F.call<FullPlayer>("getMe");
    const recAfter = await F.call<{ wins: number; losses: number }>("getCreatorRecord");
    const fWon = savedF.outcome?.winner === "a";
    const dF = savedF.outcome?.delta ?? NaN;
    check(
      "B2a) 제작자 대결 판정",
      jF.status === "judged" && validScores(savedF.result!.scores.a) && validScores(savedF.result!.scores.b) && isEnglish(savedF.result!.comment),
      `F(meh 셀카) ${fmt(savedF.result?.scores.a ?? null)}, 제작자(winktongue 셀카) ${fmt(savedF.result?.scores.b ?? null)}, "${savedF.result?.comment}"`,
    );
    check(
      "B2b) 제작자 대결 점수 변동 + 전적",
      savedF.outcome?.verdict === "관중 없음" && dF === 20 && pF.rating === 1000 + (fWon ? dF : -dF) &&
        // 실제 사용자 대결이 동시에 판정될 수 있어 "내 결과 쪽이 1 이상 늘었는지"로 본다
        (fWon ? recAfter.losses - recBefore.losses >= 1 : recAfter.wins - recBefore.wins >= 1),
      `${savedF.outcome?.verdict} ±${dF}, F ${pF.rating}점(${pF.wins}승 ${pF.losses}패), 제작자 전적 ${recBefore.wins}승${recBefore.losses}패 → ${recAfter.wins}승${recAfter.losses}패, 승자=${fWon ? "F" : "제작자"}`,
    );

    const recent = await F.call<{ id: string }[]>("listRecentBattles", 20);
    check(
      "B3) 최근 대결 목록 반영",
      recent.some((r) => r.id === battleId) && recent.some((r) => r.id === bF.id),
      `1:1=${recent.some((r) => r.id === battleId)}, 제작자=${recent.some((r) => r.id === bF.id)}`,
    );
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
