// 화면 ↔ Supabase 계약. 화면은 이 파일의 함수와 타입만 쓴다.
// 본문은 TODO — 시그니처, 타입, 채널·이벤트 이름이 먼저 고정된다.

// ───────── 타입 ─────────

export type Player = {
  id: string; // auth.users.id (익명)
  nickname: string;
  emoji: string;
  rating: number; // 1000 시작
  wins: number;
  losses: number;
};

export type Expression = {
  id: string;
  name: string; // "윙크하며 메롱"
  emoji: string; // "😜"
  imageUrl: string | null; // 기준 표정 이미지 (공개 URL)
  creatorSelfieUrl: string | null; // 상대가 없을 때 대신 싸우는 제작자 셀카
};

export type Side = "a" | "b";

export type BattleStatus =
  | "waiting" // 상대 찾는 중 (player_b 없음)
  | "live" // starts_at 확정, 타임라인 진행 중
  | "judged" // 판정 완료
  | "retake"; // 얼굴 인식 실패 → 재촬영

export type BattlePlayer = {
  id: string | null; // 제작자(혼자하기)면 null
  nickname: string; // 혼자하기 상대는 "제작자"
  emoji: string;
  selfieUrl: string | null; // 8초 공개 전에는 null일 수 있음
};

export type PartScores = {
  brows: number; // 눈썹 0~100
  eyes: number; // 눈
  mouth: number; // 입꼬리
  head: number; // 고개
  vibe: number; // 분위기
  total: number; // 총점 0~100
};

export type JudgeResult = {
  scores: Record<Side, PartScores | null>; // null = 셀카 없음(자동 패배)
  aiWinner: Side;
  comment: string; // 스포츠 해설 한 줄 평
  retake: Side[]; // 얼굴이 안 보인 쪽
};

export type VoteCount = Record<Side, number>;

export type RatingVerdict = "압승" | "접전" | "논란의 판정" | "관중 없음" | "일반";

export type BattleOutcome = {
  winner: Side;
  votes: VoteCount;
  verdict: RatingVerdict;
  delta: number; // 승자 +delta, 패자 -delta
};

export type Battle = {
  id: string;
  startsAt: number; // epoch ms. 생성 시각 + 3초. 모든 타이밍의 기준
  status: BattleStatus;
  isSolo: boolean;
  expression: Expression;
  a: BattlePlayer;
  b: BattlePlayer;
  mySide: Side | null; // 관전자면 null
  result: JudgeResult | null;
  outcome: BattleOutcome | null;
};

// 홈 "최근 대결" 카드 — components/mock.ts recentBattles와 같은 형태
export type RecentBattle = {
  id: string;
  a: { name: string; emoji: string; score: number };
  b: { name: string; emoji: string; score: number };
};

// ───────── 타임라인 (초, startsAt 기준) ─────────

export const TIMELINE = {
  countdownEnd: 5, // 0~5초 카운트다운
  captureAt: 5, // 5초 촬영 + 업로드
  revealAt: 8, // 8초 셀카 공개 (없으면 자동 패배)
  voteEnd: 13, // 8~13초 관중 투표
  judgeAt: 13, // 13초 판정
} as const;

export type Phase = "before" | "countdown" | "capture" | "vote" | "judge";

export function phaseAt(startsAt: number, now = Date.now()): Phase {
  const t = (now - startsAt) / 1000;
  if (t < 0) return "before";
  if (t < TIMELINE.countdownEnd) return "countdown";
  if (t < TIMELINE.revealAt) return "capture";
  if (t < TIMELINE.voteEnd) return "vote";
  return "judge";
}

// ───────── Realtime 채널 · 이벤트 ─────────

export const CHANNELS = {
  lobby: "lobby", // presence(접속자 수) + 매칭
  battle: (battleId: string) => `battle:${battleId}`,
} as const;

export const EVENTS = {
  // lobby (broadcast)
  matched: "matched", // { battleId, startsAt } — 대기 중인 생성자에게 상대 도착 알림
  // battle:{id} (broadcast)
  selfie: "selfie", // { side, url } — 업로드 완료 즉시
  reveal: "reveal", // { a: url|null, b: url|null } — 8초 공개
  vote: "vote", // VoteCount — 투표할 때마다 최신 집계
  reaction: "reaction", // { emoji } — 이모지 반응
  result: "result", // { result: JudgeResult, outcome: BattleOutcome }
} as const;

export type BattleEvents = {
  selfie: { side: Side; url: string };
  reveal: Record<Side, string | null>;
  vote: VoteCount;
  reaction: { emoji: string };
  result: { result: JudgeResult; outcome: BattleOutcome };
};

export type Unsubscribe = () => void;

// ───────── Auth / 플레이어 ─────────

/** 현재 세션의 플레이어. 로그인 호출 안 함. 세션 없으면 null. (페이지 로드 때 사용) */
export async function getMe(): Promise<Player | null> {
  throw new Error("TODO");
}

/** 첫 행동(대결하기·혼자하기·투표) 때 호출. 세션 없으면 익명 로그인 + players 생성. 있으면 그대로 반환. */
export async function ensurePlayer(nickname: string): Promise<Player> {
  void nickname;
  throw new Error("TODO");
}

/** 점수 순위 */
export async function getLeaderboard(limit = 20): Promise<Player[]> {
  void limit;
  throw new Error("TODO");
}

// ───────── 표정 ─────────

/** 오늘의 표정 (홈 화면) */
export async function getTodayExpression(): Promise<Expression> {
  throw new Error("TODO");
}

/** 새 기준 표정 등록 — 이미지와 제작자 셀카를 expressions 버킷에 올림 */
export async function createExpression(input: {
  name: string;
  emoji: string;
  image: Blob;
  creatorSelfie: Blob;
}): Promise<Expression> {
  void input;
  throw new Error("TODO");
}

// ───────── 대결 ─────────

/**
 * 대결하기. 대기 중인 대결이 있으면 합류(startsAt = 지금+3초, matched 브로드캐스트),
 * 없으면 waiting 대결을 만들고 상대를 기다린다.
 * timeoutMs 안에 상대가 없으면 제작자 셀카 상대로 혼자하기로 전환.
 */
export async function findMatch(opts?: { timeoutMs?: number; signal?: AbortSignal }): Promise<Battle> {
  void opts;
  throw new Error("TODO");
}

/** 혼자하기 — 바로 제작자 셀카 상대로 대결 생성 */
export async function startSolo(): Promise<Battle> {
  throw new Error("TODO");
}

/** 대결 한 건 (관전 진입, 새로고침 복구) */
export async function getBattle(battleId: string): Promise<Battle> {
  void battleId;
  throw new Error("TODO");
}

/** 지금 진행 중인 대결 (관전·투표용) */
export async function listLiveBattles(): Promise<Battle[]> {
  throw new Error("TODO");
}

/** 홈 "최근 대결" */
export async function listRecentBattles(limit = 10): Promise<RecentBattle[]> {
  void limit;
  throw new Error("TODO");
}

/** 5초에 촬영한 셀카 업로드 → selfies 버킷, battles에 경로 저장, selfie 브로드캐스트. 공개 URL 반환 */
export async function uploadSelfie(battleId: string, image: Blob): Promise<string> {
  void battleId;
  void image;
  throw new Error("TODO");
}

/** 관중 투표 (8~13초). 대결당 1인 1표. 최신 집계 반환 + vote 브로드캐스트 */
export async function castVote(battleId: string, choice: Side): Promise<VoteCount> {
  void battleId;
  void choice;
  throw new Error("TODO");
}

/** 13초에 호출. judge Edge Function 실행(이미 판정됐으면 저장된 결과 반환) + result 브로드캐스트 */
export async function judgeBattle(battleId: string): Promise<{ result: JudgeResult; outcome: BattleOutcome }> {
  void battleId;
  throw new Error("TODO");
}

// ───────── Realtime ─────────

/** 대결 채널 구독. 핸들러는 필요한 것만 넘기면 된다. */
export function subscribeBattle(
  battleId: string,
  handlers: { [K in keyof BattleEvents]?: (payload: BattleEvents[K]) => void },
): Unsubscribe {
  void battleId;
  void handlers;
  throw new Error("TODO");
}

/** 이모지 반응 보내기 */
export async function sendReaction(battleId: string, emoji: string): Promise<void> {
  void battleId;
  void emoji;
  throw new Error("TODO");
}

/** 로비 presence 참가 + 접속자 수 구독 (홈 LiveCount) */
export function subscribeLiveCount(onCount: (n: number) => void): Unsubscribe {
  void onCount;
  throw new Error("TODO");
}
