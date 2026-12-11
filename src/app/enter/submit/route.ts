import { GATE_COOKIE, GATE_MAX_AGE, gateNext, gateToken, passwordMatches, siteGate } from '@/lib/gate/rules';

const go = (to: string, cookie?: string) =>
  new Response(null, { status: 303, headers: { location: to, 'cache-control': 'no-store', ...(cookie ? { 'set-cookie': cookie } : {}) } });

/** 입장 비밀번호 확인: 맞으면 통과 쿠키를 심고 원래 열려던 주소로 보낸다 */
export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  const typed = String(form?.get('password') ?? '');
  const next = gateNext(String(form?.get('next') ?? '/'));
  const gate = siteGate();
  if (gate.mode === 'locked' && passwordMatches(typed, gate)) {
    const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
    return go(next, `${GATE_COOKIE}=${gateToken(gate.password)}; Path=/; Max-Age=${GATE_MAX_AGE}; HttpOnly; SameSite=Lax${secure}`);
  }
  const q = new URLSearchParams({ error: typed.trim() ? 'wrong' : 'empty' });
  if (next !== '/') q.set('next', next);
  return go(`/enter?${q}`);
}
