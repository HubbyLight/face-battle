// API 호출이 실패(TODO/네트워크/타임아웃)하면 fallback으로 자동 대체
export async function safe<T>(fn: () => Promise<T>, fallback: T, ms = 8000): Promise<{ ok: boolean; v: T }> {
  try {
    const v = await Promise.race([
      fn(),
      new Promise<never>((_, rej) => setTimeout(() => rej(new Error("timeout")), ms)),
    ]);
    return { ok: true, v };
  } catch (e) {
    console.warn("[api fallback]", e);
    return { ok: false, v: fallback };
  }
}

export function safeSub(fn: () => () => void): (() => void) | null {
  try {
    return fn();
  } catch (e) {
    console.warn("[api fallback]", e);
    return null;
  }
}
