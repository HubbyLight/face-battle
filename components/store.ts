// 화면 간 메모리 상태 (새로고침하면 사라짐)
export type Mode = "battle" | "solo";

export const battle: {
  mode: Mode;
  myPhoto: string | null;
  oppName: string;
  oppPhoto: string | null;
  vote: "me" | "opp" | null;
} = {
  mode: "battle",
  myPhoto: null,
  oppName: "제작자",
  oppPhoto: null,
  vote: null,
};

export function setBattle(p: Partial<typeof battle>) {
  Object.assign(battle, p);
}
