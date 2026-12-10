/* eslint-disable @next/next/no-img-element */
export default function Photo({ src, fallback, className = "" }: { src: string | null; fallback: string; className?: string }) {
  return src ? (
    <img src={src} alt="" className={`h-full w-full object-cover ${className}`} />
  ) : (
    <div className={`halftone grid h-full w-full place-items-center bg-yolk text-7xl ${className}`}>{fallback}</div>
  );
}
