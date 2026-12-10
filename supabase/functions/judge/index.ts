// judge: 기준 표정 + 셀카 2장 → Claude 판정 → 투표 집계 → 점수 반영. 같은 대결에 여러 번 불러도 한 번만 판정.
import Anthropic from "npm:@anthropic-ai/sdk";
import { createClient } from "npm:@supabase/supabase-js@2";
import { encodeBase64 } from "jsr:@std/encoding@1/base64";
import { rate, type Side } from "../_shared/rating.ts";

type PartScores = { brows: number; eyes: number; mouth: number; head: number; vibe: number; total: number };

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const claude = new Anthropic({ apiKey: Deno.env.get("ANTHROPIC_API_KEY") });

const sideSchema = {
  type: "object",
  additionalProperties: false,
  required: ["face_found", "brows", "eyes", "mouth", "head", "vibe", "total"],
  properties: {
    face_found: { type: "boolean" },
    brows: { type: "integer" },
    eyes: { type: "integer" },
    mouth: { type: "integer" },
    head: { type: "integer" },
    vibe: { type: "integer" },
    total: { type: "integer" },
  },
};
const verdictSchema = {
  type: "object",
  additionalProperties: false,
  required: ["a", "b", "winner", "comment"],
  properties: { a: sideSchema, b: sideSchema, winner: { type: "string", enum: ["a", "b"] }, comment: { type: "string" } },
};

async function download(bucket: string, path: string | null): Promise<{ data: string; type: string } | null> {
  if (!path) return null;
  const { data } = await db.storage.from(bucket).download(path);
  if (!data) return null;
  return { data: encodeBase64(new Uint8Array(await data.arrayBuffer())), type: data.type || "image/jpeg" };
}

async function askClaude(
  expression: { name: string; description: string },
  reference: string | null, // 없으면(서버 대신 판정) 표정 설명만으로 채점
  selfies: Record<Side, { data: string; type: string } | null>,
  names: Record<Side, string>,
) {
  const img = (data: string, media_type: string) =>
    ({ type: "image" as const, source: { type: "base64" as const, media_type: media_type as "image/png", data } });
  const content: Anthropic.ContentBlockParam[] = [
    { type: "text", text: `기준 표정: "${expression.name}" — ${expression.description}` },
  ];
  if (reference) content.push(img(reference, "image/png"));
  for (const side of ["a", "b"] as Side[]) {
    const s = selfies[side];
    const who = `선수 ${side.toUpperCase()} (${names[side]})`;
    content.push({ type: "text", text: s ? `${who} 셀카:` : `${who}: 사진 없음` });
    if (s) content.push(img(s.data, s.type));
  }
  content.push({
    type: "text",
    text:
      "표정 따라 하기 대결 심판이다. 각 선수가 기준 표정을 얼마나 똑같이 따라 했는지 부위별로 0~100점 채점해라: " +
      "brows(눈썹), eyes(눈), mouth(입꼬리), head(고개 각도), vibe(전체 분위기), total(종합). " +
      "사진에 사람 얼굴이 안 보이면 face_found=false, 점수는 0. 사진 없는 선수도 face_found=false, 0점. " +
      "winner는 더 잘 따라 한 쪽. comment is ONE line in English, like an excited live sports commentator calling the decisive moment (max 90 characters). " +
      `Call the players by their names (A = ${names.a}, B = ${names.b}), never "Player A/B". Example: "${names.a} nails it!"`,
  });

  const res = await claude.messages.create({
    model: "claude-haiku-5-5",
    max_tokens: 2000,
    output_config: { effort: "low", format: { type: "json_schema", schema: verdictSchema } },
    messages: [{ role: "user", content }],
  });
  const text = res.content.find((b) => b.type === "text");
  if (!text || text.type !== "text") throw new Error(`no verdict (stop_reason=${res.stop_reason})`);
  return JSON.parse(text.text) as {
    a: PartScores & { face_found: boolean };
    b: PartScores & { face_found: boolean };
    winner: Side;
    comment: string;
  };
}

async function addRecord(playerId: string | null, won: boolean, delta: number) {
  if (!playerId) return;
  const { data: p } = await db.from("players").select("rating, wins, losses").eq("id", playerId).single();
  if (!p) return;
  await db
    .from("players")
    .update({
      rating: p.rating + (won ? delta : -delta),
      wins: p.wins + (won ? 1 : 0),
      losses: p.losses + (won ? 0 : 1),
    })
    .eq("id", playerId);
}

async function waitForJudged(battleId: string) {
  for (let i = 0; i < 40; i++) {
    const { data } = await db.from("battles").select("status, result, outcome").eq("id", battleId).single();
    if (data && (data.status === "judged" || data.status === "retake")) return data;
    await new Promise((r) => setTimeout(r, 500));
  }
  return null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const { battleId, expressionImage } = await req.json();
    if (!battleId) return json({ error: "battleId 필요" }, 400);
    const reference = expressionImage ? String(expressionImage).replace(/^data:[^,]+,/, "") : null;

    // 판정 권한 선점. 이미 누가 판정 중이거나 끝났으면 결과를 기다렸다 반환
    const { data: battle } = await db
      .from("battles")
      .update({ status: "judging" })
      .eq("id", battleId)
      .in("status", ["live", "waiting"])
      .select("*, expression:expressions(*), pa:players!battles_player_a_fkey(nickname), pb:players!battles_player_b_fkey(nickname)")
      .maybeSingle();
    if (!battle) {
      const done = await waitForJudged(battleId);
      return done ? json({ status: done.status, result: done.result, outcome: done.outcome }) : json({ error: "판정 대기 시간 초과" }, 504);
    }

    const exp = battle.expression;
    const selfies: Record<Side, { data: string; type: string } | null> = {
      a: await download("selfies", battle.selfie_a),
      b: battle.is_solo
        ? null
        : battle.vs_creator
          ? await download("expressions", exp.creator_selfie_path)
          : await download("selfies", battle.selfie_b),
    };

    const names = { a: battle.pa?.nickname ?? "Player A", b: battle.vs_creator ? "the Creator" : (battle.pb?.nickname ?? "Player B") };
    const v = await askClaude(exp, reference, selfies, names);
    const scores: Record<Side, PartScores | null> = { a: null, b: null };
    const retake: Side[] = [];
    for (const side of ["a", "b"] as Side[]) {
      if (!selfies[side]) continue; // 사진 없음 = 자동 패배
      const { face_found, ...s } = v[side];
      if (face_found) scores[side] = s;
      else retake.push(side);
    }

    // 승자: 사진 있는 쪽 > 총점 > AI 판단
    let aiWinner: Side = v.winner;
    if (scores.a && !scores.b) aiWinner = "a";
    else if (!scores.a && scores.b) aiWinner = "b";
    else if (scores.a && scores.b && scores.a.total !== scores.b.total) aiWinner = scores.a.total > scores.b.total ? "a" : "b";

    const result = { scores, aiWinner, comment: v.comment, retake };

    // 내가 찍은 사진에서 얼굴을 못 찾았거나 양쪽 다 점수가 없으면 재촬영
    if (retake.includes("a") || (!scores.a && !scores.b)) {
      await db.from("battles").update({ status: "retake", result }).eq("id", battleId);
      return json({ status: "retake", result, outcome: null });
    }

    const { data: voteRows } = await db.from("votes").select("choice").eq("battle_id", battleId);
    const votes = { a: 0, b: 0 };
    for (const r of voteRows ?? []) votes[r.choice as Side]++;

    let outcome = { winner: aiWinner, votes, verdict: "혼자하기", delta: 0 };
    if (!battle.is_solo) {
      outcome = { winner: aiWinner, votes, ...rate(aiWinner, votes) };
      await addRecord(battle.player_a, aiWinner === "a", outcome.delta);
      await addRecord(battle.player_b, aiWinner === "b", outcome.delta); // 제작자 대결이면 player_b 없음
    }

    await db.from("battles").update({ status: "judged", result, outcome, winner: aiWinner }).eq("id", battleId);
    return json({ status: "judged", result, outcome });
  } catch (e) {
    console.error(e);
    return json({ error: String(e) }, 500);
  }
});
