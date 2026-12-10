"use client";
import { useEffect, useState } from "react";
import { FACES, FaceSvg } from "./faces";

export default function FacePreview() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % FACES.length), 2200);
    return () => clearInterval(t);
  }, []);
  const f = FACES[i];
  return (
    <div className="flex flex-col items-center">
      <div key={f.id} className="animate-pop">
        <FaceSvg id={f.id} className="animate-wiggle h-36 w-36 drop-shadow-[0_8px_30px_rgba(236,72,153,0.6)]" />
      </div>
      <p key={f.id + "n"} className="animate-pop mt-2 text-lg font-black">{f.name}</p>
      <p className="h-5 text-sm text-white/70">{f.desc}</p>
      <div className="mt-2 flex gap-1">
        {FACES.map((x, j) => (
          <span key={x.id} className={`h-1.5 rounded-full transition-all ${j === i ? "w-4 bg-pink-400" : "w-1.5 bg-white/25"}`} />
        ))}
      </div>
    </div>
  );
}
