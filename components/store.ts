// 화면 간 메모리 상태 (새로고침하면 사라짐)
import type { Battle, JudgeResponse, Side } from "@/lib/api";

export type Mode = "battle" | "solo";

export const battle: {
  mode: Mode;
  faceId: string;
  myPhoto: string | null;
  oppName: string;
  oppEmoji: string;
  oppPhoto: string | null;
  vote: Side | "me" | "opp" | null;
  // 실제 API 연결 상태 (null이면 가짜 데이터 모드)
  real: Battle | null;
  mySide: Side;
  upload: Promise<string | null> | null;
  judge: JudgeResponse | null;
} = {
  mode: "battle",
  faceId: "winktongue",
  myPhoto: null,
  oppName: "Creator",
  oppEmoji: "😎",
  oppPhoto: null,
  vote: null,
  real: null,
  mySide: "a",
  upload: null,
  judge: null,
};

export function setBattle(p: Partial<typeof battle>) {
  Object.assign(battle, p);
}

export function resetBattle(mode: Mode, faceId: string) {
  setBattle({ mode, faceId, myPhoto: null, oppName: "Creator", oppEmoji: "😎", oppPhoto: null, vote: null, real: null, mySide: "a", upload: null, judge: null });
}

/** 실제 대결 정보를 store에 반영 */
export function applyBattle(b: Battle) {
  const mySide: Side = b.mySide ?? "a";
  const opp = mySide === "a" ? b.b : b.a;
  setBattle({
    real: b,
    mySide,
    faceId: b.expression.id,
    oppName: b.vsCreator && !opp.id ? "Creator" : opp.nickname || "Creator",
    oppEmoji: opp.emoji || "😎",
    oppPhoto: opp.selfieUrl,
  });
}
