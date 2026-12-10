// 제작자 셀카 업로드: creator/<표정id>.jpg|jpeg|png|webp → expressions 버킷 + expressions.creator_selfie_path
// 실행: node scripts/upload-creator.ts
// 서비스 키: SUPABASE_SERVICE_ROLE_KEY 환경변수, 없으면 supabase CLI(로그인 상태)에서 가져온다.
import { createClient } from "@supabase/supabase-js";
import { execSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { extname, basename, join } from "node:path";

const REF = "fuuzmqpptudnumwyqylc";
const IDS = ["smirk", "suspicious", "shocked", "dazed", "meh", "fakesmile", "pouty", "winktongue", "deadline", "dbdropped", "lgtm"];
const TYPES: Record<string, string> = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };

function serviceKey(): string {
  if (process.env.SUPABASE_SERVICE_ROLE_KEY) return process.env.SUPABASE_SERVICE_ROLE_KEY;
  const out = execSync(`supabase projects api-keys --remote=${REF} -o json`, { stdio: ["ignore", "pipe", "ignore"] });
  const keys: { name: string; api_key: string }[] = JSON.parse(out.toString());
  const k = keys.find((k) => k.name === "service_role") ?? keys.find((k) => k.api_key?.startsWith("sb_secret_"));
  if (!k) throw new Error("서비스 키를 찾지 못했다. SUPABASE_SERVICE_ROLE_KEY를 설정해라.");
  return k.api_key;
}

const db = createClient(`https://${REF}.supabase.co`, serviceKey());
const dir = "creator";
const files = readdirSync(dir).filter((f) => TYPES[extname(f).toLowerCase()]);
if (files.length === 0) console.log("creator/ 에 이미지가 없다. 예: creator/smirk.jpg");

for (const file of files) {
  const id = basename(file, extname(file));
  if (!IDS.includes(id)) {
    console.log(`건너뜀 ${file} — 표정 id가 아님 (${IDS.join(", ")})`);
    continue;
  }
  const path = `creator/${id}${extname(file).toLowerCase()}`;
  const { error: upErr } = await db.storage
    .from("expressions")
    .upload(path, readFileSync(join(dir, file)), { contentType: TYPES[extname(file).toLowerCase()], upsert: true });
  if (upErr) {
    console.log(`실패 ${file}: ${upErr.message}`);
    continue;
  }
  const { error } = await db.from("expressions").update({ creator_selfie_path: path }).eq("id", id);
  console.log(error ? `실패 ${file}: ${error.message}` : `완료 ${id} → ${path}`);
}

const { data } = await db.from("expressions").select("id, creator_selfie_path").order("id");
console.table(data);
