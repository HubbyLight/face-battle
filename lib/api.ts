// 화면 ↔ Supabase 계약. 화면은 이 파일의 함수와 타입만 쓴다.
import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabase } from "./supabase";

// ───────── 타입 ─────────

export type Player = {
  id: string; // auth.users.id (익명)
  nickname: string;
  emoji: string;
  rating: number; // 1000 시작
  wins: number;
  losses: number;
};

export type ExpressionId =
  | "smirk"
  | "suspicious"
  | "shocked"
  | "dazed"
  | "meh"
  | "fakesmile"
  | "pouty"
  | "winktongue"
  | "deadline"
  | "dbdropped"
  | "lgtm";

export type Expression = {
  id: ExpressionId;
  name: string; // "윙크하며 메롱"
  description: string;
  emoji: string; // "😜"
  imageUrl: string | null; // 없으면 프론트 SVG 사용
  creatorSelfieUrl: string | null; // 제작자 대결 상대 셀카
};

export type Side = "a" | "b";

export type BattleStatus =
  | "waiting" // 상대 찾는 중 (player_b 없음)
  | "live" // starts_at 확정, 타임라인 진행 중
  | "judging" // 판정 중
  | "judged" // 판정 완료
  | "retake" // 얼굴 인식 실패 → 재촬영
  | "abandoned"; // 40초 지나도 판정 못 함(셀카 없음) — 점수 변동 없음

export type BattlePlayer = {
  id: string | null; // 제작자면 null
  nickname: string; // 제작자 대결 상대는 "제작자"
  emoji: string;
  selfieUrl: string | null; // 업로드 전이면 null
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
  scores: Record<Side, PartScores | null>; // null = 셀카 없음(자동 패배) 또는 얼굴 없음
  aiWinner: Side;
  comment: string; // 스포츠 해설 한 줄 평
  retake: Side[]; // 얼굴이 안 보인 쪽
};

export type VoteCount = Record<Side, number>;

export type RatingVerdict = "압승" | "접전" | "논란의 판정" | "관중 없음" | "일반" | "혼자하기";

export type BattleOutcome = {
  winner: Side;
  votes: VoteCount;
  verdict: RatingVerdict;
  delta: number; // 승자 +delta, 패자 -delta. 혼자하기는 0
};

export type JudgeResponse = {
  status: "judged" | "retake";
  result: JudgeResult;
  outcome: BattleOutcome | null; // retake면 null
};

export type Battle = {
  id: string;
  startsAt: number; // epoch ms. 생성 시각 + 3초. 모든 타이밍의 기준
  status: BattleStatus;
  isSolo: boolean; // 혼자하기 — 점수 변동 없음
  vsCreator: boolean; // 제작자 대결 — 일반 대결처럼 점수 변동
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

export type CreatorRecord = { wins: number; losses: number };

export type CreatorSlayer = {
  battleId: string;
  nickname: string;
  emoji: string;
  score: number; // 이긴 판의 총점
  at: number; // epoch ms
};

// ───────── 타임라인 (초, startsAt 기준) ─────────

export const TIMELINE = {
  countdownEnd: 5, // 0~5초 카운트다운
  captureAt: 5, // 5초 촬영 + 업로드
  revealAt: 8, // 8초 셀카 공개 (없으면 자동 패배)
  voteEnd: 13, // 8~13초 관중 투표
  judgeAt: 13, // 13초 판정
} as const;

export const MATCH_TIMEOUT_MS = 10_000;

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
  lobby: "lobby", // presence(접속자 수) + 새 대결 시작 알림
  battle: (battleId: string) => `battle:${battleId}`,
} as const;

export const EVENTS = {
  // lobby (broadcast)
  battleStarted: "battle_started", // { battleId, startsAt } — 사람 vs 사람, 제작자 대결 시작 (혼자하기 제외)
  // battle:{id} (broadcast)
  matched: "matched", // { startsAt } — 대기 중인 생성자에게 상대 도착 알림 (findMatch 내부용)
  selfie: "selfie", // { side, url } — 업로드 완료 즉시. 8초 공개 때 이 URL을 보여주면 된다
  vote: "vote", // VoteCount — 투표할 때마다 최신 집계
  reaction: "reaction", // { emoji } — 이모지 반응
  result: "result", // JudgeResponse
} as const;

export type BattleEvents = {
  matched: { startsAt: number };
  selfie: { side: Side; url: string };
  vote: VoteCount;
  reaction: { emoji: string };
  result: JudgeResponse;
};

export type LobbyEvents = {
  battle_started: { battleId: string; startsAt: number };
};

export type Unsubscribe = () => void;

// ───────── 내부 헬퍼 ─────────

const CREATOR = { nickname: "제작자", emoji: "😎" };
const PLAYER_EMOJIS = ["😀", "😎", "🤠", "🥸", "😺", "🐶", "🦊", "🐼", "🐸", "🐯"];

const publicUrl = (bucket: string, path: string | null) =>
  path ? supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl : null;

/* eslint-disable @typescript-eslint/no-explicit-any */
const toPlayer = (r: any): Player => ({
  id: r.id,
  nickname: r.nickname,
  emoji: r.emoji,
  rating: r.rating,
  wins: r.wins,
  losses: r.losses,
});

const toExpression = (r: any): Expression => ({
  id: r.id,
  name: r.name,
  description: r.description,
  emoji: r.emoji,
  imageUrl: publicUrl("expressions", r.image_path),
  creatorSelfieUrl: publicUrl("expressions", r.creator_selfie_path),
});

const BATTLE_SELECT =
  "*, expression:expressions(*), pa:players!battles_player_a_fkey(*), pb:players!battles_player_b_fkey(*)";

function toBattle(r: any, myId: string | null): Battle {
  const expression = toExpression(r.expression);
  const b: BattlePlayer = r.vs_creator
    ? { id: null, ...CREATOR, selfieUrl: expression.creatorSelfieUrl }
    : r.pb
      ? { id: r.pb.id, nickname: r.pb.nickname, emoji: r.pb.emoji, selfieUrl: publicUrl("selfies", r.selfie_b) }
      : { id: null, nickname: "", emoji: "", selfieUrl: null };
  return {
    id: r.id,
    startsAt: new Date(r.starts_at).getTime(),
    status: r.status,
    isSolo: r.is_solo,
    vsCreator: r.vs_creator,
    expression,
    a: { id: r.pa.id, nickname: r.pa.nickname, emoji: r.pa.emoji, selfieUrl: publicUrl("selfies", r.selfie_a) },
    b,
    mySide: myId === r.player_a ? "a" : myId && myId === r.player_b ? "b" : null,
    result: r.result,
    outcome: r.outcome,
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

async function myId(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}

async function requireMe(): Promise<string> {
  const id = await myId();
  if (!id) throw new Error("ensurePlayer(nickname)를 먼저 호출하세요");
  return id;
}

async function createBattle(opts: { isSolo: boolean; vsCreator: boolean; expressionId?: ExpressionId }) {
  const me = await requireMe();
  const expressionId = opts.expressionId ?? (await getTodayExpression()).id;
  const { data, error } = await supabase
    .from("battles")
    .insert({
      player_a: me,
      expression_id: expressionId,
      is_solo: opts.isSolo,
      vs_creator: opts.vsCreator,
      starts_at: new Date(Date.now() + 3000).toISOString(),
      status: "live",
    })
    .select(BATTLE_SELECT)
    .single();
  if (error) throw error;
  return toBattle(data, me);
}

// ───────── Auth / 플레이어 ─────────

/** 현재 세션의 플레이어. 로그인 호출 안 함. 세션 없으면 null. (페이지 로드 때 사용) */
export async function getMe(): Promise<Player | null> {
  const id = await myId();
  if (!id) return null;
  const { data } = await supabase.from("players").select("*").eq("id", id).maybeSingle();
  return data ? toPlayer(data) : null;
}

/** 첫 행동(대결하기·혼자하기·투표) 때 호출. 세션 없으면 익명 로그인 + players 생성. 있으면 그대로 반환. */
export async function ensurePlayer(nickname: string): Promise<Player> {
  let id = await myId();
  if (!id) {
    const { data, error } = await supabase.auth.signInAnonymously();
    if (error) throw error;
    id = data.user!.id;
  }
  const { data: existing } = await supabase.from("players").select("*").eq("id", id).maybeSingle();
  if (existing) {
    if (nickname && existing.nickname !== nickname) {
      const { data } = await supabase.from("players").update({ nickname }).eq("id", id).select("*").single();
      return toPlayer(data ?? existing);
    }
    return toPlayer(existing);
  }
  const emoji = PLAYER_EMOJIS[Math.floor(Math.random() * PLAYER_EMOJIS.length)];
  const { data, error } = await supabase
    .from("players")
    .insert({ id, nickname: nickname || "게스트", emoji })
    .select("*")
    .single();
  if (error) throw error;
  return toPlayer(data);
}

/** 점수 순위 */
export async function getLeaderboard(limit = 20): Promise<Player[]> {
  const { data, error } = await supabase.from("players").select("*").order("rating", { ascending: false }).limit(limit);
  if (error) throw error;
  return data.map(toPlayer);
}

// ───────── 표정 ─────────

export async function listExpressions(): Promise<Expression[]> {
  const { data, error } = await supabase.from("expressions").select("*").order("id");
  if (error) throw error;
  return data.map(toExpression);
}

/** 오늘의 표정 (홈 화면). 한국 날짜 기준으로 하루 하나씩 돌아간다. */
export async function getTodayExpression(): Promise<Expression> {
  const list = await listExpressions();
  const day = Math.floor((Date.now() + 9 * 3600_000) / 86400_000);
  return list[day % list.length];
}

// ───────── 대결 ─────────

/**
 * 대결하기. 대기 중인 대결이 있으면 합류(startsAt = 지금+3초, matched 브로드캐스트) — 표정은 그 대결의 표정을 따른다.
 * 없으면 expressionId(없으면 오늘의 표정)로 waiting 대결을 만들고 상대를 기다린다.
 * timeoutMs(기본 10초) 안에 상대가 없으면 제작자 대결로 전환(점수 변동 있음).
 * 결과 battle.expression이 실제로 쓸 표정이다.
 */
export type MatchOptions = { timeoutMs?: number; signal?: AbortSignal };
export async function findMatch(expressionId?: ExpressionId | MatchOptions, options?: MatchOptions): Promise<Battle> {
  // 예전 호출 findMatch({ timeoutMs, signal })도 받는다
  const opts = typeof expressionId === "object" ? expressionId : options;
  const myExpression = typeof expressionId === "string" ? expressionId : undefined;
  const me = await requireMe();
  const timeoutMs = opts?.timeoutMs ?? MATCH_TIMEOUT_MS;

  // 1) 최근 10초 안에 만들어진 대기 대결에 합류
  const { data: open } = await supabase
    .from("battles")
    .select("id")
    .eq("status", "waiting")
    .is("player_b", null)
    .neq("player_a", me)
    .gt("created_at", new Date(Date.now() - MATCH_TIMEOUT_MS).toISOString())
    .order("created_at")
    .limit(3);
  for (const { id } of open ?? []) {
    const startsAt = Date.now() + 3000;
    const { data } = await supabase
      .from("battles")
      .update({ player_b: me, status: "live", starts_at: new Date(startsAt).toISOString() })
      .eq("id", id)
      .eq("status", "waiting")
      .is("player_b", null)
      .select(BATTLE_SELECT)
      .maybeSingle();
    if (data) {
      await broadcast(id, "matched", { startsAt });
      await announce(id, startsAt);
      return toBattle(data, me);
    }
  }

  // 2) 없으면 대기 대결을 만들고 기다린다 (broadcast + 1초 폴링)
  const { data: mine, error } = await supabase
    .from("battles")
    .insert({ player_a: me, expression_id: myExpression ?? (await getTodayExpression()).id, status: "waiting" })
    .select("id")
    .single();
  if (error) throw error;
  const battleId = mine.id as string;

  const matched = await new Promise<boolean>((resolve) => {
    let done = false;
    const finish = (v: boolean) => {
      if (done) return;
      done = true;
      clearInterval(poll);
      clearTimeout(timer);
      unsub();
      resolve(v);
    };
    const unsub = subscribeBattle(battleId, { matched: () => finish(true) });
    const poll = setInterval(async () => {
      const { data } = await supabase.from("battles").select("status").eq("id", battleId).single();
      if (data?.status !== "waiting") finish(true);
    }, 1000);
    const timer = setTimeout(() => finish(false), timeoutMs);
    opts?.signal?.addEventListener("abort", () => finish(false));
  });
  if (matched) return getBattle(battleId);

  // 3) 시간 초과 → 제작자 대결로 전환 (그 사이 누가 합류했으면 그 대결 그대로)
  const { data: solo } = await supabase
    .from("battles")
    .update({ vs_creator: true, status: "live", starts_at: new Date(Date.now() + 3000).toISOString() })
    .eq("id", battleId)
    .eq("status", "waiting")
    .is("player_b", null)
    .select(BATTLE_SELECT)
    .maybeSingle();
  if (opts?.signal?.aborted) throw new DOMException("aborted", "AbortError");
  if (!solo) return getBattle(battleId);
  const battle = toBattle(solo, me);
  await announce(battle.id, battle.startsAt);
  return battle;
}

/** 제작자 셀카 상대로 대결 생성. 일반 대결처럼 점수 변동 + 제작자 전적 집계 */
export async function startVsCreator(expressionId?: ExpressionId): Promise<Battle> {
  const battle = await createBattle({ isSolo: false, vsCreator: true, expressionId });
  await announce(battle.id, battle.startsAt);
  return battle;
}

/** 혼자하기 — 상대 없이 기준 표정과 비교만. 점수 변동 없음 */
export async function startSolo(expressionId?: ExpressionId): Promise<Battle> {
  return createBattle({ isSolo: true, vsCreator: false, expressionId });
}

/** 대결 한 건 (관전 진입, 새로고침 복구) */
export async function getBattle(battleId: string): Promise<Battle> {
  const { data, error } = await supabase.from("battles").select(BATTLE_SELECT).eq("id", battleId).single();
  if (error) throw error;
  return toBattle(data, await myId());
}

/** 지금 진행 중인 대결 (관전·투표용): 시작 후 40초 이내, 판정 전 */
export const LIVE_WINDOW_MS = 40_000;
export async function listLiveBattles(): Promise<Battle[]> {
  const { data, error } = await supabase
    .from("battles")
    .select(BATTLE_SELECT)
    .in("status", ["live", "judging"])
    .eq("is_solo", false)
    .gt("starts_at", new Date(Date.now() - LIVE_WINDOW_MS).toISOString())
    .order("starts_at", { ascending: false });
  if (error) throw error;
  const me = await myId();
  return data.map((r) => toBattle(r, me));
}

/** 관중용: 진행 중인(시작 후 40초 이내) 가장 최근 대결. 없으면 null */
export async function getLiveBattle(): Promise<Battle | null> {
  return (await listLiveBattles())[0] ?? null;
}

/** 홈 "최근 대결" */
export async function listRecentBattles(limit = 10): Promise<RecentBattle[]> {
  const { data, error } = await supabase
    .from("battles")
    .select(BATTLE_SELECT)
    .eq("status", "judged")
    .eq("is_solo", false)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data.map((r) => {
    const b = toBattle(r, null);
    const score = (s: Side) => b.result?.scores[s]?.total ?? 0;
    return {
      id: b.id,
      a: { name: b.a.nickname, emoji: b.a.emoji, score: score("a") },
      b: { name: b.b.nickname, emoji: b.b.emoji, score: score("b") },
    };
  });
}

/** 제작자 전적 (제작자 기준 승/패) — 홈 "제작자 전적 N승 N패" */
export async function getCreatorRecord(): Promise<CreatorRecord> {
  const { data, error } = await supabase.from("battles").select("winner").eq("vs_creator", true).eq("status", "judged");
  if (error) throw error;
  return {
    wins: data.filter((r) => r.winner === "b").length,
    losses: data.filter((r) => r.winner === "a").length,
  };
}

/** 제작자를 이긴 사람들 (최근 순) */
export async function listCreatorSlayers(limit = 10): Promise<CreatorSlayer[]> {
  const { data, error } = await supabase
    .from("battles")
    .select("id, created_at, result, pa:players!battles_player_a_fkey(nickname, emoji)")
    .eq("vs_creator", true)
    .eq("status", "judged")
    .eq("winner", "a")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
  return data.map((r: any) => ({
    battleId: r.id,
    nickname: r.pa.nickname,
    emoji: r.pa.emoji,
    score: r.result?.scores?.a?.total ?? 0,
    at: new Date(r.created_at).getTime(),
  }));
}

/** 5초에 촬영한 셀카 업로드 → selfies 버킷, battles에 경로 저장. 공개 URL 반환. Blob 또는 dataURL */
export async function uploadSelfie(battleId: string, image: Blob | string): Promise<string> {
  const me = await requireMe();
  const blob = typeof image === "string" ? await (await fetch(image)).blob() : image;
  const { data: row, error: e1 } = await supabase
    .from("battles")
    .select("player_a, player_b")
    .eq("id", battleId)
    .single();
  if (e1) throw e1;
  const side: Side = row.player_a === me ? "a" : "b";
  const path = `${battleId}/${side}-${Date.now()}.jpg`;
  const { error: e2 } = await supabase.storage
    .from("selfies")
    .upload(path, blob, { contentType: blob.type || "image/jpeg" });
  if (e2) throw e2;
  const { error: e3 } = await supabase
    .from("battles")
    .update(side === "a" ? { selfie_a: path } : { selfie_b: path })
    .eq("id", battleId);
  if (e3) throw e3;
  const url = publicUrl("selfies", path)!;
  await broadcast(battleId, "selfie", { side, url });
  return url;
}

/** 관중 투표 (8~13초). 대결당 1인 1표, 선수 본인은 불가(에러). 최신 집계 반환 + vote 브로드캐스트 */
export async function castVote(battleId: string, choice: Side): Promise<VoteCount> {
  const me = await requireMe();
  const { data: battle, error: e1 } = await supabase
    .from("battles")
    .select("player_a, player_b")
    .eq("id", battleId)
    .single();
  if (e1) throw e1;
  if (me === battle.player_a || me === battle.player_b) throw new Error("자기 대결에는 투표할 수 없다");
  const { data: inserted, error } = await supabase
    .from("votes")
    .upsert({ battle_id: battleId, choice }, { onConflict: "battle_id,voter", ignoreDuplicates: true })
    .select("choice");
  if (error) throw error;
  if (!inserted.length) throw new Error("이미 투표했다");
  const votes = await getVotes(battleId);
  await broadcast(battleId, "vote", votes);
  return votes;
}

/** 현재 투표 집계 (늦게 들어온 관전자용) */
export async function getVotes(battleId: string): Promise<VoteCount> {
  const { data, error } = await supabase.from("votes").select("choice").eq("battle_id", battleId);
  if (error) throw error;
  return {
    a: data.filter((v) => v.choice === "a").length,
    b: data.filter((v) => v.choice === "b").length,
  };
}

/**
 * 13초에 호출. 기준 표정 PNG(512px) base64(dataURL 가능)를 같이 넘긴다.
 * 판정은 대결당 한 번만 — 두 선수가 동시에 불러도 같은 결과를 받는다.
 */
export async function judgeBattle(battleId: string, expressionImage: string): Promise<JudgeResponse> {
  const { data, error } = await supabase.functions.invoke("judge", { body: { battleId, expressionImage } });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  await broadcast(battleId, "result", data);
  return data as JudgeResponse;
}

// ───────── Realtime ─────────

// 토픽당 채널 하나를 여러 구독자가 공유한다 (refcount)
type Listener = (event: string, payload: unknown) => void;
type Room = { channel: RealtimeChannel; ready: Promise<void>; listeners: Set<Listener> };
const rooms = new Map<string, Room>();
const PRESENCE = "__presence"; // 로비 접속자 수 변화 (내부 이벤트)
const presenceKey = Math.random().toString(36).slice(2); // 탭 하나 = 1명

function room(topic: string): Room {
  let r = rooms.get(topic);
  if (!r) {
    const listeners = new Set<Listener>();
    const isLobby = topic === CHANNELS.lobby;
    const channel = supabase.channel(topic, {
      config: { broadcast: { self: true }, ...(isLobby ? { presence: { key: presenceKey } } : {}) },
    });
    channel.on("broadcast", { event: "*" }, (msg) => listeners.forEach((l) => l(msg.event, msg.payload)));
    if (isLobby)
      channel.on("presence", { event: "sync" }, () =>
        listeners.forEach((l) => l(PRESENCE, Object.keys(channel.presenceState()).length)),
      );
    const ready = new Promise<void>((resolve) =>
      channel.subscribe((status) => {
        if (status === "SUBSCRIBED" || status === "CHANNEL_ERROR" || status === "TIMED_OUT") resolve();
      }),
    );
    r = { channel, ready, listeners };
    rooms.set(topic, r);
  }
  return r;
}

function listen(topic: string, listener: Listener): Unsubscribe {
  const r = room(topic);
  r.listeners.add(listener);
  return () => {
    r.listeners.delete(listener);
    if (r.listeners.size === 0) {
      rooms.delete(topic);
      supabase.removeChannel(r.channel);
    }
  };
}

async function send(topic: string, event: string, payload: unknown) {
  const r = room(topic);
  await r.ready;
  await r.channel.send({ type: "broadcast", event, payload });
}

async function broadcast<K extends keyof BattleEvents>(battleId: string, event: K, payload: BattleEvents[K]) {
  await send(CHANNELS.battle(battleId), event, payload);
}

async function announce(battleId: string, startsAt: number) {
  const payload: LobbyEvents["battle_started"] = { battleId, startsAt };
  await send(CHANNELS.lobby, EVENTS.battleStarted, payload);
}

/** 대결 채널 구독. 핸들러는 필요한 것만 넘기면 된다. 내가 보낸 이벤트도 받는다. */
export function subscribeBattle(
  battleId: string,
  handlers: { [K in keyof BattleEvents]?: (payload: BattleEvents[K]) => void },
): Unsubscribe {
  return listen(CHANNELS.battle(battleId), (event, payload) =>
    (handlers as Record<string, ((p: unknown) => void) | undefined>)[event]?.(payload),
  );
}

/** 이모지 반응 보내기 */
export async function sendReaction(battleId: string, emoji: string): Promise<void> {
  await broadcast(battleId, "reaction", { emoji });
}

/** 관중용: 새 대결 시작 알림 구독 (lobby). 받으면 getBattle(battleId)로 진입 */
export function subscribeBattleStarted(onStart: (p: LobbyEvents["battle_started"]) => void): Unsubscribe {
  return listen(CHANNELS.lobby, (event, payload) => {
    if (event === EVENTS.battleStarted) onStart(payload as LobbyEvents["battle_started"]);
  });
}

/** 로비 presence 참가 + 접속자 수 구독 (홈 LiveCount). 로그인 없이도 된다. */
export function subscribeLiveCount(onCount: (n: number) => void): Unsubscribe {
  const r = room(CHANNELS.lobby);
  const un = listen(CHANNELS.lobby, (event, payload) => {
    if (event === PRESENCE) onCount(payload as number);
  });
  r.ready.then(() => r.channel.track({ at: Date.now() }));
  return () => {
    if (rooms.get(CHANNELS.lobby) === r) r.channel.untrack();
    un();
  };
}
