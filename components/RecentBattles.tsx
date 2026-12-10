import { recentBattles } from "./mock";

function Card({ b }: { b: (typeof recentBattles)[number] }) {
  const aWin = b.a.score >= b.b.score;
  const side = (p: typeof b.a, win: boolean) => (
    <div className="flex flex-col items-center gap-0.5">
      <span className={`grid h-12 w-12 place-items-center rounded-xl text-3xl ${win ? "bg-yellow-400/20 ring-2 ring-yellow-400" : "bg-white/5"}`}>
        {p.emoji}
      </span>
      <span className="text-[11px] text-white/70">{p.name}</span>
      <span className={`text-sm font-bold ${win ? "text-yellow-300" : "text-white/50"}`}>{p.score}</span>
    </div>
  );
  return (
    <div className="flex w-44 shrink-0 items-center justify-around rounded-2xl border border-white/10 bg-white/5 p-3">
      {side(b.a, aWin)}
      <span className="text-xs font-black text-pink-400">VS</span>
      {side(b.b, !aWin)}
    </div>
  );
}

export default function RecentBattles() {
  const list = [...recentBattles, ...recentBattles];
  return (
    <section className="mt-6">
      <h2 className="mb-2 px-4 text-sm font-bold text-white/80">⚡ 최근 대결</h2>
      <div className="overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)]">
        <div className="animate-marquee flex w-max gap-3 px-2">
          {list.map((b, i) => (
            <Card key={i} b={b} />
          ))}
        </div>
      </div>
    </section>
  );
}
