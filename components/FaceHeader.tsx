import { FaceSvg, getFace } from "./faces";

export default function FaceHeader({ id, label = "COPY THIS FACE!", ko = "이 표정 따라 해!" }: { id: string; label?: string; ko?: string }) {
  const f = getFace(id);
  return (
    <div className="flex items-center gap-3">
      <div className="box shrink-0 bg-yolk p-1">
        <FaceSvg id={f.id} className="h-14 w-14" />
      </div>
      <div className="min-w-0 text-left">
        <p className="font-display text-sm leading-none text-hong">
          {label} <span className="ko !text-[10px]">{ko}</span>
        </p>
        <p className="font-display text-2xl leading-tight">
          {f.name} <span className="text-sm text-ink/60">{f.ko}</span>
        </p>
        <p className="truncate text-xs font-bold">{f.desc}</p>
      </div>
    </div>
  );
}
