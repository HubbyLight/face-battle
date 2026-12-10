import { QRCodeSVG } from "qrcode.react";

export const SITE_URL = "https://face.lukelab.app";

export default function SiteQR({ size = 120, className = "", dark = false }: { size?: number; className?: string; dark?: boolean }) {
  return (
    <div className={`flex flex-col items-center gap-2 ${className}`}>
      <div className="box bg-cream p-3">
        <QRCodeSVG value={SITE_URL} size={size} bgColor="#FFF6E5" fgColor="#111111" />
      </div>
      <p className={`font-display text-xl ${dark ? "text-yolk" : ""}`}>SCAN & FIGHT!</p>
      <span className="ko">폰으로 찍고 같이 대결!</span>
      <p className={`font-mono text-xs ${dark ? "text-cream" : ""}`}>face.lukelab.app</p>
    </div>
  );
}
