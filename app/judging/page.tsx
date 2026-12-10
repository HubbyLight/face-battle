"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Photo from "@/components/Photo";
import { me } from "@/components/mock";
import { battle } from "@/components/store";

const JUDGE_MS = 3500;
const STEPS = ["눈썹 각도 측정", "눈 모양 비교", "입꼬리 분석", "고개 기울기 확인", "분위기 판독"];

export default function JudgingPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);

  useEffect(() => {
    const iv = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), JUDGE_MS / STEPS.length);
    const t = setTimeout(() => router.push("/result"), JUDGE_MS);
    return () => {
      clearInterval(iv);
      clearTimeout(t);
    };
  }, [router]);

  return (
    <div className="flex min-h-[85dvh] flex-col items-center justify-center gap-6 px-6 text-center">
      <div className="relative h-56 w-44 overflow-hidden rounded-2xl ring-4 ring-green-400/70">
        <Photo src={battle.myPhoto} fallback={me.emoji} className="grayscale" />
        <div className="absolute inset-0 bg-[linear-gradient(rgba(74,222,128,0.12)_1px,transparent_1px),linear-gradient(90deg,rgba(74,222,128,0.12)_1px,transparent_1px)] bg-[size:16px_16px]" />
        <div className="animate-scan absolute inset-x-0 h-1 bg-green-400 shadow-[0_0_20px_6px_rgba(74,222,128,0.7)]" />
      </div>

      <div>
        <p className="flex items-center justify-center gap-2 text-2xl font-black">
          <span className="animate-pulse">📺</span> VAR 판독 중<span className="animate-pulse">…</span>
        </p>
        <p key={step} className="animate-pop mt-2 font-mono text-sm text-green-300">
          ▶ {STEPS[step]}
        </p>
      </div>

      <div className="flex gap-1.5">
        {STEPS.map((_, i) => (
          <span key={i} className={`h-2 w-8 rounded-full transition ${i <= step ? "bg-green-400" : "bg-white/15"}`} />
        ))}
      </div>
    </div>
  );
}
