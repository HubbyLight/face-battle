const items = ["😜", "😆", "🤪", "😝", "😛", "🔥", "⚔️", "😂"];

export default function FloatingEmojis() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-0 overflow-hidden opacity-50">
      {items.map((e, i) => (
        <span
          key={i}
          className="animate-float-up absolute bottom-[-40px] text-2xl"
          style={{
            left: `${(i * 13 + 5) % 95}%`,
            animationDuration: `${7 + (i % 4) * 2}s`,
            animationDelay: `${i * 0.9}s`,
          }}
        >
          {e}
        </span>
      ))}
    </div>
  );
}
