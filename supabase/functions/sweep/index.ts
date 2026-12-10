// sweep: 시작 후 40초가 지났는데 판정이 없는 대결 정리 (pg_cron이 20초마다 호출)
// - 셀카가 다 있으면(1:1은 둘 다, 제작자 대결은 내 셀카 + 제작자 셀카, 혼자하기는 내 셀카) judge를 대신 돌린다
// - 없으면 abandoned (점수 변동 없음)
// - judging에서 2분 넘게 멈춘 대결은 live로 되돌려 다음 차례에 다시 판정
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const STALE_MS = 40_000;

Deno.serve(async () => {
  const cutoff = new Date(Date.now() - STALE_MS).toISOString();
  await db
    .from("battles")
    .update({ status: "live" })
    .eq("status", "judging")
    .lt("starts_at", new Date(Date.now() - 120_000).toISOString());

  const { data: stale, error } = await db
    .from("battles")
    .select("id, status, is_solo, vs_creator, selfie_a, selfie_b, player_b, expression:expressions(creator_selfie_path)")
    .in("status", ["live", "waiting"])
    .lt("starts_at", cutoff)
    .limit(20);
  if (error) return Response.json({ error: error.message }, { status: 500 });

  const judged: string[] = [];
  const abandoned: string[] = [];
  await Promise.all(
    (stale ?? []).map(async (b) => {
      const exp = b.expression as unknown as { creator_selfie_path: string | null } | null;
      const ready =
        b.status === "live" &&
        !!b.selfie_a &&
        (b.is_solo || (b.vs_creator ? !!exp?.creator_selfie_path : !!b.player_b && !!b.selfie_b));
      if (ready) {
        const { error } = await db.functions.invoke("judge", { body: { battleId: b.id } });
        if (!error) judged.push(b.id);
      } else {
        const { data } = await db
          .from("battles")
          .update({ status: "abandoned" })
          .eq("id", b.id)
          .in("status", ["live", "waiting"])
          .select("id");
        if (data?.length) abandoned.push(b.id);
      }
    }),
  );
  return Response.json({ judged, abandoned });
});
