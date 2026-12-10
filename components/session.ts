import { ensurePlayer, getMe, type Player } from "@/lib/api";

/** 첫 행동 때 익명 플레이어 확보 */
export async function ensureMe(): Promise<Player> {
  const cur = await getMe().catch(() => null);
  return ensurePlayer(cur?.nickname ?? `Guest${Math.floor(1000 + Math.random() * 9000)}`);
}
