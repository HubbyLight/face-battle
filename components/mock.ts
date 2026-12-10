// 임시 가짜 데이터 — lib/api.ts 준비되면 교체
export const todayFace = {
  id: "today",
  emoji: "😜",
  name: "윙크하며 메롱",
  imageUrl: null as string | null,
};

export const recentBattles = [
  { id: "1", a: { name: "민지", emoji: "😜", score: 87 }, b: { name: "준호", emoji: "😝", score: 72 } },
  { id: "2", a: { name: "하늘", emoji: "😆", score: 64 }, b: { name: "제작자", emoji: "🤪", score: 91 } },
  { id: "3", a: { name: "도윤", emoji: "😛", score: 78 }, b: { name: "서연", emoji: "😜", score: 79 } },
  { id: "4", a: { name: "지우", emoji: "🤪", score: 95 }, b: { name: "유나", emoji: "😝", score: 58 } },
  { id: "5", a: { name: "시우", emoji: "😝", score: 70 }, b: { name: "제작자", emoji: "😜", score: 83 } },
];

export const me = { nickname: "게스트", emoji: "🙂", wins: 0, losses: 0 };
export const liveCountBase = 12;
