import { createClient } from "@supabase/supabase-js";

// 공개 키(publishable)라 코드에 둬도 된다. env가 있으면 그걸 쓴다.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://fuuzmqpptudnumwyqylc.supabase.co";
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_jk9ZGEyTyGxDOaN-X_r26Q_ixWHI_o4";

export const supabase = createClient(url, key);
