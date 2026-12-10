import Link from "next/link";
import ProfileBar from "@/components/ProfileBar";
import LiveCount from "@/components/LiveCount";
import FloatingEmojis from "@/components/FloatingEmojis";
import RecentBattles from "@/components/RecentBattles";
import { todayFace } from "@/components/mock";
import SiteQR from "@/components/SiteQR";

export default function Home() {
  return (
    <div className="relative">
      <FloatingEmojis />
      <div className="relative z-10">
      <ProfileBar />

      <div className="relative mt-2">
        <LiveCount />
      </div>

      <section className="relative mx-4 mt-5 rounded-3xl border border-white/10 bg-gradient-to-br from-purple-600/30 to-pink-600/20 p-5 text-center">
        <p className="text-xs font-bold tracking-widest text-pink-300">TODAY&apos;S FACE · 오늘의 표정</p>
        <div className="my-3 flex justify-center">
          {todayFace.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={todayFace.imageUrl} alt={todayFace.name} className="animate-wiggle h-36 w-36 rounded-3xl object-cover" />
          ) : (
            <span className="animate-wiggle inline-block text-[120px] leading-none drop-shadow-[0_8px_30px_rgba(236,72,153,0.6)]">
              {todayFace.emoji}
            </span>
          )}
        </div>
        <p className="text-lg font-bold">{todayFace.name}</p>
        <h1 className="mt-1 text-2xl font-black">누가 더 똑같이 따라 할까?</h1>
      </section>

      <div className="relative mx-4 mt-5 flex flex-col gap-3">
        <Link
          href="/match"
          className="animate-glow relative overflow-hidden rounded-2xl bg-gradient-to-r from-pink-500 to-purple-600 py-5 text-center text-2xl font-black active:scale-95"
        >
          <span className="animate-shine absolute inset-y-0 left-0 w-1/3 bg-white/30" />
          <span className="relative">⚔️ 대결하기</span>
        </Link>
        <div className="flex gap-3">
          <Link
            href="/shoot?mode=solo"
            className="flex-1 rounded-xl border border-white/15 bg-white/5 py-3 text-center text-sm font-semibold active:scale-95"
          >
            🙋 혼자하기
          </Link>
          <Link
            href="/live"
            className="flex-1 rounded-xl border border-red-400/30 bg-red-500/10 py-3 text-center text-sm font-semibold active:scale-95"
          >
            📺 지금 생중계
          </Link>
        </div>
      </div>

      <RecentBattles />
        <SiteQR size={110} className="mt-8 xl:hidden" />
      </div>
    </div>
  );
}
