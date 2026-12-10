// 오리지널 만화풍 표정 SVG (외부 이미지 없음). viewBox 0 0 200 200
const K = "#111111"; // 선 색
const S = `stroke="${K}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"`;
const face = (extra = "") =>
  `<circle cx="100" cy="104" r="84" fill="#FFD400" ${S}/>${extra}`;
const dot = (x: number, y: number, r = 8) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${K}"/>`;
const eyeW = (x: number, y: number, r = 15, px = 0, py = 0, pr = 6) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" ${S}/>${dot(x + px, y + py, pr)}`;
const line = (d: string) => `<path d="${d}" fill="none" ${S}/>`;
const fill = (d: string, c: string) => `<path d="${d}" fill="${c}" ${S}/>`;
const blush = `<ellipse cx="48" cy="128" rx="13" ry="8" fill="#FF3B30" opacity=".55"/><ellipse cx="152" cy="128" rx="13" ry="8" fill="#FF3B30" opacity=".55"/>`;

export type FaceId =
  | "smirk"
  | "suspicious"
  | "shocked"
  | "dazed"
  | "meh"
  | "fakesmile"
  | "pouty"
  | "winktongue"
  | "deadline"
  | "dbdropped"
  | "lgtm";

export type Face = { id: FaceId; name: string; ko: string; desc: string; svg: string };

export const FACES: Face[] = [
  {
    id: "smirk",
    name: "SMIRK",
    ko: "썩소",
    desc: "Oh, you actually believed that? Cute.",
    svg: face(
      line("M50 70 L86 70") +
        line("M114 62 Q134 40 154 54") +
        dot(68, 92) +
        dot(132, 90) +
        line("M72 146 Q104 150 136 124"),
    ),
  },
  {
    id: "suspicious",
    name: "SUS",
    ko: "의심",
    desc: "I know who ate my pudding. I KNOW.",
    svg: face(
      line("M50 80 L88 86") +
        line("M112 62 Q132 30 156 50") +
        line("M52 96 L86 96") +
        line("M114 94 L148 94") +
        dot(70, 99, 5) +
        dot(131, 97, 5) +
        line("M76 146 L124 146"),
    ),
  },
  {
    id: "shocked",
    name: "SHOCKED",
    ko: "경악",
    desc: "Just checked my bank account after the weekend.",
    svg: face(
      line("M48 52 Q68 36 88 50") +
        line("M112 50 Q132 36 152 52") +
        eyeW(68, 82, 17, 0, 0, 6) +
        eyeW(132, 82, 17, 0, 0, 6) +
        `<ellipse cx="100" cy="146" rx="20" ry="26" fill="#111111" ${S}/>`,
    ),
  },
  {
    id: "dazed",
    name: "DAZED",
    ko: "멍",
    desc: "Monday 9 AM. Body here, soul still in bed.",
    svg: face(
      line("M52 62 Q68 58 84 64") +
        line("M116 64 Q132 58 148 62") +
        eyeW(68, 88, 15, 0, -8, 6) +
        eyeW(132, 88, 15, 0, -8, 6) +
        fill("M68 132 Q100 178 132 132 Q100 144 68 132 Z", "#111111") +
        fill("M88 154 Q100 166 112 154 Q100 148 88 154 Z", "#FF3B30"),
    ),
  },
  {
    id: "meh",
    name: "MEH",
    ko: "시큰둥",
    desc: "Wow. Fascinating. (Not fascinated.)",
    svg: face(
      line("M50 68 L86 68") +
        line("M114 68 L150 68") +
        fill("M52 90 A16 16 0 0 0 84 90 Z", "#fff") +
        dot(68, 97, 5) +
        fill("M116 90 A16 16 0 0 0 148 90 Z", "#fff") +
        dot(132, 97, 5) +
        line("M76 146 L124 144"),
    ),
  },
  {
    id: "fakesmile",
    name: "FAKE SMILE",
    ko: "억지웃음",
    desc: "Laughing at the boss's joke. Third time today.",
    svg: face(
      line("M50 68 L86 68") +
        line("M114 68 L150 68") +
        dot(68, 90) +
        dot(132, 90) +
        fill("M52 120 Q100 186 148 120 Z", "#fff") +
        line("M64 132 Q100 140 136 132") +
        line("M84 124 L84 150") +
        line("M100 124 L100 154") +
        line("M116 124 L116 150") +
        `<path d="M162 52 Q170 66 162 74 Q154 66 162 52 Z" fill="#2F6BFF" stroke="${K}" stroke-width="4"/>`,
    ),
  },
  {
    id: "pouty",
    name: "POUTY",
    ko: "삐짐",
    desc: "I'm fine. (Not fine. Never fine.)",
    svg:
      `<ellipse cx="100" cy="108" rx="90" ry="80" fill="#FFD400" ${S}/>` +
      blush +
      line("M50 64 L84 76") +
      line("M150 64 L116 76") +
      dot(70, 92) +
      dot(130, 92) +
      fill("M86 140 Q100 124 114 140 Q100 156 86 140 Z", "#FF3B30"),
  },
  {
    id: "winktongue",
    name: "WINK",
    ko: "메롱",
    desc: "Catch me if you can. Nyeh~",
    svg: face(
      line("M50 62 Q68 52 86 60") +
        line("M114 60 Q132 52 150 62") +
        line("M56 84 L82 92 L56 100") +
        eyeW(132, 90, 15, 2, 0, 6) +
        fill("M86 144 Q86 182 100 182 Q114 182 114 144 Z", "#FF3B30") +
        line("M100 152 L100 170") +
        line("M66 136 Q100 160 134 136"),
    ),
  },
  {
    id: "deadline",
    name: "DEADLINE",
    ko: "마감 5분 전",
    desc: "Deploy in 5 minutes. Tests? What tests?",
    svg:
      line("M6 80 Q0 100 6 120") +
      line("M194 80 Q200 100 194 120") +
      face(
        line("M48 60 L84 50") +
          line("M152 60 L116 50") +
          eyeW(68, 84, 18, 0, 0, 4) +
          eyeW(132, 84, 18, 0, 0, 4) +
          fill("M60 130 L140 130 L140 158 L60 158 Z", "#fff") +
          line("M60 144 L140 144") +
          line("M80 130 L80 158") +
          line("M100 130 L100 158") +
          line("M120 130 L120 158") +
          `<path d="M34 58 Q41 71 34 77 Q27 71 34 58 Z" fill="#2F6BFF" stroke="${K}" stroke-width="4"/>` +
          `<path d="M160 44 Q168.4 59.6 160 66.8 Q151.6 59.6 160 44 Z" fill="#2F6BFF" stroke="${K}" stroke-width="4"/>` +
          `<path d="M166 104 Q173 117 166 123 Q159 117 166 104 Z" fill="#2F6BFF" stroke="${K}" stroke-width="4"/>` +
          `<path d="M24 116 Q30.3 127.7 24 133.1 Q17.7 127.7 24 116 Z" fill="#2F6BFF" stroke="${K}" stroke-width="4"/>`
      ),
  },
  {
    id: "dbdropped",
    name: "DB DROPPED",
    ko: "DB 날림",
    desc: "I ran it on prod.",
    svg:
      line("M100 6 L100 22") +
      line("M62 14 L70 28") +
      line("M138 14 L130 28") +
      line("M32 34 L44 44") +
      line("M168 34 L156 44") +
      `<ellipse cx="100" cy="116" rx="66" ry="80" fill="#FFD400" ${S}/>` +
      line("M60 66 L84 70") +
      line("M140 66 L116 70") +
      eyeW(74, 92, 14, 0, 0, 3) +
      eyeW(126, 92, 14, 0, 0, 3) +
      `<ellipse cx="100" cy="154" rx="14" ry="30" fill="#111111" ${S}/>`,
  },
  {
    id: "lgtm",
    name: "LGTM",
    ko: "리뷰 통과",
    desc: "Approved without reading.",
    svg:
      face(
        blush +
          line("M50 64 Q68 54 86 62") +
          line("M114 62 Q132 54 150 64") +
          line("M54 98 Q68 78 82 98") +
          line("M118 98 Q132 78 146 98") +
          fill("M56 118 Q100 186 144 118 Z", "#fff") +
          fill("M80 150 Q100 140 120 150 Q100 168 80 150 Z", "#FF3B30"),
      ) +
      `<circle cx="170" cy="34" r="24" fill="#2F6BFF" ${S}/>` +
      `<path d="M158 34 L167 44 L183 24" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
];

export const FACE_MAP = Object.fromEntries(FACES.map((f) => [f.id, f])) as Record<FaceId, Face>;

export const getFace = (id: string | null | undefined): Face =>
  FACE_MAP[id as FaceId] ?? FACE_MAP.winktongue;

export const randomFace = (except?: string): Face => {
  const pool = FACES.filter((f) => f.id !== except);
  return pool[Math.floor(Math.random() * pool.length)];
};

export const faceSvgString = (id: string, size = 512) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="${size}" height="${size}">${getFace(id).svg}</svg>`;

export function FaceSvg({ id, className = "" }: { id: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 200 200"
      className={className}
      role="img"
      aria-label={getFace(id).name}
      dangerouslySetInnerHTML={{ __html: getFace(id).svg }}
    />
  );
}

/** 표정 SVG → 512px PNG base64 data URL (판정 요청용, 흰 배경) */
export function faceToPngBase64(id: string, size = 512): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = size;
      c.height = size;
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, size, size);
      ctx.drawImage(img, 0, 0, size, size);
      resolve(c.toDataURL("image/png"));
    };
    img.onerror = reject;
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(faceSvgString(id, size));
  });
}
