// 사이트 입장 비밀번호. 서버 전용 — 클라이언트 컴포넌트에서 import하지 않는다.
import { createHmac, timingSafeEqual } from 'node:crypto';

export const GATE_COOKIE = 'site_gate';
/** 한 번 입력하면 이 기기에서 다시 묻지 않는 기간(초): 30일 */
export const GATE_MAX_AGE = 60 * 60 * 24 * 30;

/**
 * - open: 잠그지 않음 (mock 모드에서 비밀번호를 안 정했을 때만)
 * - unset: 배포인데 비밀번호가 없음 → 실수로 공개되지 않게 아무도 들이지 않는다
 * - locked: 비밀번호를 맞혀야 들어온다
 */
export type Gate = { mode: 'open' } | { mode: 'unset' } | { mode: 'locked'; password: string };

export function siteGate(): Gate {
  const password = process.env.SITE_PASSWORD?.trim();
  if (password) return { mode: 'locked', password };
  return process.env.APP_MODE === 'mock' ? { mode: 'open' } : { mode: 'unset' };
}

const sign = (password: string) => createHmac('sha256', password).update('site-gate-v1').digest();

/** 통과 쿠키 값. 비밀번호에서 만들기 때문에 비밀번호를 바꾸면 예전 쿠키는 모두 무효가 된다 */
export function gateToken(password: string): string {
  return sign(password).toString('hex');
}

/** 입력한 비밀번호 확인. 붙여넣을 때 딸려오는 앞뒤 공백은 무시한다 */
export function passwordMatches(typed: string, gate: Gate = siteGate()): boolean {
  return gate.mode === 'locked' && timingSafeEqual(sign(typed.trim()), sign(gate.password));
}

/** 쿠키가 지금 비밀번호로 만든 것인지 */
export function isUnlocked(cookie: string | undefined, gate: Gate = siteGate()): boolean {
  if (gate.mode === 'open') return true;
  if (gate.mode === 'unset' || !cookie) return false;
  const given = Buffer.from(cookie);
  const want = Buffer.from(gateToken(gate.password));
  return given.length === want.length && timingSafeEqual(given, want);
}

/** 입장 후 갈 주소: 같은 사이트 안의 경로만 허용하고, 입장 화면으로는 되돌리지 않는다 */
export function gateNext(next: string | null | undefined): string {
  if (!next?.startsWith('/')) return '/';
  const base = 'http://site.invalid';
  let url: URL;
  try {
    url = new URL(next, base);
  } catch {
    return '/';
  }
  // 주소 해석기를 거친 뒤에도 '//다른사이트' 꼴이 남으면 막는다
  if (url.origin !== base || url.pathname.startsWith('//') || /^\/enter(\/|$)/.test(url.pathname)) return '/';
  return url.pathname + url.search;
}
