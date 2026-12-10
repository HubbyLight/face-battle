import Link from "next/link";
import ProfileBar from "@/components/ProfileBar";
import LiveCount from "@/components/LiveCount";
import RecentBattles from "@/components/RecentBattles";
import FacePreview from "@/components/FacePreview";
import SiteQR from "@/components/SiteQR";
import CreatorCard from "@/components/CreatorCard";

export default function Home() {
  return (
    <div>
      <ProfileBar />

      <div className="mt-3">
        <LiveCount />
      </div>

      {/* 로고 */}
      <div className="mt-4 flex flex-col items-center">
        <h1 className="caption animate-pop-in text-[64px] leading-[0.9] text-ink">
          FACE<br />
          <span className="text-hong">BATTLE</span>
        </h1>
        <span className="ko mt-2">표정 따라하기 1:1 대결</span>
      </div>

      {/* 표정 미리보기 */}
      <section className="box relative mx-4 mt-5 bg-chung px-4 pb-4 pt-3">
        <div className="mb-1 text-center">
          <span className="caption-light animate-pop-in text-[26px]">
            Can you copy this face?
          </span>
          <div>
            <span className="ko !bg-cream">이 표정 따라 할 수 있어?</span>
          </div>
        </div>
        <div className="box mt-2 bg-cream pb-2 pt-2">
          <FacePreview />
        </div>
      </section>

      <div className="mx-4 mt-5 flex flex-col gap-3">
        <Link href="/match" className="btn block bg-yolk py-4 text-center text-5xl leading-none">
          BATTLE
          <span className="mt-1 block font-sans text-xs font-black">1:1 대결하기</span>
        </Link>
        <div className="flex gap-3">
          <Link href="/shoot?mode=solo" className="btn flex-1 bg-cream py-2.5 text-center text-xl leading-none">
            SOLO
            <span className="block font-sans text-[10px] font-bold">혼자하기</span>
          </Link>
          <Link href="/live" className="btn flex flex-1 items-center justify-center gap-2 bg-hong py-2.5 text-center text-xl leading-none text-cream">
            <span className="animate-blink h-2.5 w-2.5 rounded-full bg-cream" />
            <span>
              WATCH LIVE
              <span className="block font-sans text-[10px] font-bold">지금 생중계</span>
            </span>
          </Link>
        </div>
      </div>

      <CreatorCard />
      <RecentBattles />
      <SiteQR size={110} className="mt-8 xl:hidden" />
    </div>
  );
}
