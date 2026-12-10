"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { battle, setBattle } from "@/components/store";
import { randomFace } from "@/components/faces";
import FaceHeader from "@/components/FaceHeader";

const COUNTDOWN = 5;
const MAX_SIDE = 512;

export default function ShootPage() {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "denied" | "done">("loading");
  const [count, setCount] = useState(COUNTDOWN);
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
      setCount(COUNTDOWN);
      setStatus("ready");
    } catch {
      setStatus("denied");
    }
  }, []);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("mode") === "solo") {
      setBattle({ mode: "solo", faceId: randomFace().id });
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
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
    setBattle({ myPhoto: c.toDataURL("image/jpeg", 0.85) });
    setFlash(true);
    setStatus("done");
    stop();
    setTimeout(() => router.push(battle.mode === "solo" ? "/judging" : "/reveal"), 700);
  }, [router]);

  useEffect(() => {
    if (status !== "ready") return;
    if (count <= 0) {
      capture();
      return;
    }
    const t = setTimeout(() => setCount((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [status, count, capture]);

  return (
    <div className="flex flex-col">
      {/* 기준 표정 상단 고정 */}
      <div className="sticky top-0 z-20 flex items-center gap-3 border-b border-white/10 bg-[#140a24]/95 px-4 py-2 backdrop-blur">
        <FaceHeader id={faceId} />
      </div>

      <div className="relative mx-4 mt-4 aspect-[3/4] overflow-hidden rounded-3xl bg-black">
        <video ref={videoRef} playsInline muted className="h-full w-full -scale-x-100 object-cover" />

        {(status === "ready" || status === "loading") && (
          <>
            <div className="pointer-events-none absolute left-1/2 top-1/2 h-[75%] w-[60%] -translate-x-1/2 -translate-y-1/2 rounded-[50%] border-4 border-dashed border-white/90 shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
            <p className="absolute inset-x-0 top-3 text-center text-sm font-bold drop-shadow">타원 안에 얼굴을 맞추세요</p>
          </>
        )}

        {status === "ready" && count > 0 && (
          <span key={count} className="animate-pop absolute inset-0 grid place-items-center text-8xl font-black text-white drop-shadow-[0_4px_20px_rgba(236,72,153,0.9)]">
            {count}
          </span>
        )}

        {status === "loading" && (
          <p className="absolute inset-0 grid place-items-center text-white/70">📷 카메라 준비 중…</p>
        )}

        {status === "denied" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
            <span className="text-5xl">🚫📷</span>
            <p className="font-bold">카메라를 사용할 수 없어요</p>
            <p className="text-sm text-white/60">
              브라우저 주소창의 카메라 권한을 허용한 뒤 다시 시도해 주세요.
            </p>
            <button onClick={start} className="mt-2 rounded-xl bg-pink-500 px-5 py-2 font-bold">
              다시 시도
            </button>
          </div>
        )}

        {flash && <div className="absolute inset-0 animate-flash bg-white" />}
      </div>

      <p className="mt-3 text-center text-sm text-white/50">셔터 없이 {COUNTDOWN}초 뒤 자동으로 찍혀요</p>
    </div>
  );
}
