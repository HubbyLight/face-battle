"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { battle, applyBattle, resetBattle, setBattle } from "@/components/store";
import { startSolo, uploadSelfie, TIMELINE, type ExpressionId } from "@/lib/api";
import { safe } from "@/components/safe";
import { ensureMe } from "@/components/session";
import { randomFace } from "@/components/faces";
import FaceHeader from "@/components/FaceHeader";

const COUNTDOWN: number = TIMELINE.captureAt;
const MAX_SIDE = 512;

export default function ShootPage() {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "denied" | "done">("loading");
  const [startAt, setStartAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [soloReady, setSoloReady] = useState(true);
  const shotRef = useRef(false);
  const [flash, setFlash] = useState(false);
  const [faceId, setFaceId] = useState(battle.faceId);

  const stop = () => streamRef.current?.getTracks().forEach((t) => t.stop());

  const start = useCallback(async () => {
    setStatus("loading");
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 720 }, height: { ideal: 960 } },
        audio: false,
      });
      streamRef.current = s;
      if (videoRef.current) {
        videoRef.current.srcObject = s;
        await videoRef.current.play();
      }
      setStatus("ready");
    } catch {
      setStatus("denied");
    }
  }, []);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("mode") === "solo") {
      resetBattle("solo", randomFace().id);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSoloReady(false);
      safe(async () => {
        await ensureMe();
        return startSolo(battle.faceId as ExpressionId);
      }, null).then(({ v }) => {
        if (v) applyBattle(v);
        setSoloReady(true);
      });
    }
    setFaceId(battle.faceId);
    start();
    return stop;
  }, [start]);

  const capture = useCallback(() => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const scale = Math.min(1, MAX_SIDE / Math.max(v.videoWidth, v.videoHeight));
    const w = Math.round(v.videoWidth * scale);
    const h = Math.round(v.videoHeight * scale);
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d")!;
    ctx.translate(w, 0);
    ctx.scale(-1, 1); // 셀카 거울 모드 그대로 저장
    ctx.drawImage(v, 0, 0, w, h);
    const dataUrl = c.toDataURL("image/jpeg", 0.85);
    setBattle({
      myPhoto: dataUrl,
      upload: battle.real
        ? uploadSelfie(battle.real.id, dataUrl).catch((e) => {
            console.warn("[api fallback] upload", e);
            return null;
          })
        : null,
    });
    setFlash(true);
    setStatus("done");
    stop();
    setTimeout(() => router.push(battle.mode === "solo" ? "/judging" : "/reveal"), 700);
  }, [router]);

  // 카메라와 대결 준비가 끝나면 카운트다운 기준 시각 확정 (대결은 서버 startsAt으로 두 사람 동기화)
  useEffect(() => {
    if (status !== "ready" || !soloReady || startAt) return;
    const synced = battle.real && battle.mode === "battle" ? battle.real.startsAt : 0;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStartAt(synced && synced + COUNTDOWN * 1000 > Date.now() + 1500 ? synced : Date.now());
  }, [status, soloReady, startAt]);

  useEffect(() => {
    if (!startAt) return;
    const t = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(t);
  }, [startAt]);

  const remaining = startAt && now ? startAt + COUNTDOWN * 1000 - now : COUNTDOWN * 1000;
  const count = Math.min(COUNTDOWN, Math.ceil(remaining / 1000));
  const waiting = !startAt || now === 0 || now < startAt;

  useEffect(() => {
    if (status === "ready" && startAt && now && remaining <= 0 && !shotRef.current) {
      shotRef.current = true;
      capture();
    }
  }, [status, startAt, now, remaining, capture]);

  return (
    <div className="flex flex-col">
      {/* 기준 표정 상단 고정 */}
      <div className="sticky top-0 z-20 border-b-[3px] border-ink bg-cream px-4 py-2">
        <FaceHeader id={faceId} />
      </div>

      <div className="box relative mx-4 mt-4 aspect-[3/4] overflow-hidden bg-ink">
        <video ref={videoRef} playsInline muted className="h-full w-full -scale-x-100 object-cover" />

        {(status === "ready" || status === "loading") && (
          <>
            <div className="pointer-events-none absolute left-1/2 top-1/2 h-[75%] w-[60%] -translate-x-1/2 -translate-y-1/2 rounded-[50%] border-4 border-dashed border-white shadow-[0_0_0_9999px_rgba(17,17,17,0.4)]" />
            <div className="absolute inset-x-0 top-3 flex flex-col items-center">
              <span className="caption-sm text-xl text-ink">FIT YOUR FACE IN THE OVAL</span>
              <span className="ko mt-1 !text-[10px]">타원 안에 얼굴을 맞추세요</span>
            </div>
          </>
        )}

        {status === "ready" && waiting && (
          <span className="absolute inset-0 grid place-items-center">
            <span className="caption animate-pop-in text-5xl text-yolk">GET READY</span>
          </span>
        )}
        {status === "ready" && !waiting && count > 0 && (
          <span key={count} className="absolute inset-0 grid place-items-center">
            <span className="caption animate-pop-in text-[140px] text-yolk">{count}</span>
          </span>
        )}

        {status === "loading" && (
          <p className="absolute inset-0 grid place-items-center font-display text-2xl text-cream">CAMERA LOADING…</p>
        )}

        {status === "denied" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-cream p-6 text-center">
            <span className="caption text-4xl text-hong">NO CAMERA!</span>
            <span className="ko">카메라를 사용할 수 없어요</span>
            <p className="text-sm font-bold">Allow camera access in your browser&apos;s address bar, then try again.</p>
            <p className="text-xs">주소창의 카메라 권한을 허용한 뒤 다시 시도해 주세요.</p>
            <button onClick={start} className="btn mt-2 bg-yolk px-6 py-2 text-2xl">
              TRY AGAIN
            </button>
          </div>
        )}

        {flash && <div className="absolute inset-0 animate-flash bg-white" />}
      </div>

      <div className="mt-3 flex flex-col items-center">
        <p className="font-display text-lg">AUTO SNAP IN {COUNTDOWN} SECONDS — NO SHUTTER</p>
        <span className="ko !text-[10px]">셔터 없이 {COUNTDOWN}초 뒤 자동 촬영</span>
      </div>
    </div>
  );
}
