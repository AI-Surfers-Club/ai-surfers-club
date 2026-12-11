import { NextResponse, type NextRequest } from 'next/server';
import { GATE_COOKIE, isUnlocked } from '@/lib/gate/rules';

/** 모든 주소의 문지기: 입장 비밀번호를 아직 맞히지 않았으면 입장 화면으로 보낸다 */
export function middleware(req: NextRequest) {
  if (isUnlocked(req.cookies.get(GATE_COOKIE)?.value)) return NextResponse.next();
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return new NextResponse('입장 비밀번호가 필요합니다', { status: 401, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  }
  const { pathname, search } = req.nextUrl;
  const to = req.nextUrl.clone();
  to.pathname = '/enter';
  to.search = '';
  if (pathname + search !== '/') to.searchParams.set('next', pathname + search);
  return NextResponse.redirect(to);
}

export const config = {
  runtime: 'nodejs',
  // 입장 화면 자신과, 그 화면·링크 미리보기에 필요한 정적 파일만 예외
  matcher: ['/((?!enter$|enter/submit$|_next/static/|favicon\\.svg$|og\\.png$).*)'],
};
