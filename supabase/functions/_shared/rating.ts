// 점수 변동 규칙 (judge 함수와 e2e 테스트가 같이 쓴다)
export type Side = "a" | "b";

// 관중 80% 이상 압승 ±30, 50~60% 접전 ±15, AI와 관중 반대 ±10, 관중 없음 ±20, 그 외 ±20
export function rate(winner: Side, votes: Record<Side, number>) {
  const total = votes.a + votes.b;
  if (total === 0) return { verdict: "관중 없음", delta: 20 };
  const pct = votes[winner] / total;
  if (pct < 0.5) return { verdict: "논란의 판정", delta: 10 };
  if (pct >= 0.8) return { verdict: "압승", delta: 30 };
  if (pct <= 0.6) return { verdict: "접전", delta: 15 };
  return { verdict: "일반", delta: 20 };
}
