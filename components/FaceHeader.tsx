import { FaceSvg, getFace } from "./faces";

export default function FaceHeader({ id, label = "이 표정을 따라 하세요" }: { id: string; label?: string }) {
  const f = getFace(id);
  return (
    <div className="flex items-center gap-3">
      <FaceSvg id={f.id} className="h-14 w-14 shrink-0" />
      <div className="text-left">
        <p className="text-[11px] font-bold text-pink-300">{label}</p>
        <p className="text-lg font-black leading-tight">{f.name}</p>
        <p className="text-xs text-white/60">{f.desc}</p>
      </div>
    </div>
  );
}
