/** 영어 메인 자막 + 한국어 작은 예능 자막 */
export default function Caption({
  en,
  ko,
  size = "text-4xl",
  color = "text-ink",
  className = "",
  small = false,
}: {
  en: string;
  ko?: string;
  size?: string;
  color?: string;
  className?: string;
  small?: boolean;
}) {
  return (
    <div className={`flex flex-col items-center gap-1.5 text-center ${className}`}>
      <span key={en} className={`${small ? "caption-sm" : "caption"} animate-pop-in ${size} ${color}`}>
        {en}
      </span>
      {ko && <span className="ko">{ko}</span>}
    </div>
  );
}
