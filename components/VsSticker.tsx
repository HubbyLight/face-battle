export default function VsSticker({ className = "" }: { className?: string }) {
  return (
    <span className={`box inline-grid h-16 w-16 rotate-[-10deg] place-items-center rounded-full bg-yolk font-display text-3xl ${className}`}>
      VS
    </span>
  );
}
