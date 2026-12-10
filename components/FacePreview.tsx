"use client";
import { useEffect, useState } from "react";
import { FACES, FaceSvg } from "./faces";

export default function FacePreview() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % FACES.length), 2000);
    return () => clearInterval(t);
  }, []);
  const f = FACES[i];
  return (
    <div className="flex flex-col items-center">
      <div key={f.id} className="animate-pop">
        <FaceSvg id={f.id} className="animate-wiggle h-36 w-36" />
      </div>
      <span key={f.id + "n"} className="caption-sm animate-pop-in mt-1 text-3xl text-hong">{f.name}</span>
      <span className="ko mt-1">{f.ko}</span>
      <p className="mt-1.5 h-5 text-center text-sm font-bold">{f.desc}</p>
    </div>
  );
}
