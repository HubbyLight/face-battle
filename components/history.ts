// 내 최근 대결 (브라우저 로컬 기록)
export type HistoryItem = {
  id: string;
  at: number;
  faceId: string;
  solo: boolean;
  my: number;
  oppName: string;
  opp: number;
  win: boolean;
};

const KEY = "fb_history";

export function loadHistory(): HistoryItem[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
}

export function saveHistory(item: HistoryItem) {
  const list = loadHistory().filter((h) => h.id !== item.id);
  localStorage.setItem(KEY, JSON.stringify([item, ...list].slice(0, 20)));
}
