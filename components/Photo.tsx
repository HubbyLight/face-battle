/* eslint-disable @next/next/no-img-element */
export default function Photo({ src, fallback, className = "" }: { src: string | null; fallback: string; className?: string }) {
  return src ? (
    <img src={src} alt="" className={`h-full w-full object-cover ${className}`} />
  ) : (
    <div className={`grid h-full w-full place-items-center bg-gradient-to-br from-purple-700/60 to-pink-600/40 text-7xl ${className}`}>
      {fallback}
    </div>
  );
}
