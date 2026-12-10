import { QRCodeSVG } from "qrcode.react";

export const SITE_URL = "https://face.lukelab.app";

export default function SiteQR({ size = 120, className = "" }: { size?: number; className?: string }) {
  return (
    <div className={`flex flex-col items-center gap-2 ${className}`}>
      <div className="rounded-2xl bg-white p-3">
        <QRCodeSVG value={SITE_URL} size={size} />
      </div>
      <p className="text-sm font-bold">📱 폰으로 찍고 같이 대결!</p>
      <p className="font-mono text-xs text-white/60">face.lukelab.app</p>
    </div>
  );
}
