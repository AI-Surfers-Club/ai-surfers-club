import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { WaveIcon } from '@/components/layout/wave-logo';
import { GATE_COOKIE, gateNext, isUnlocked, siteGate } from '@/lib/gate/rules';
import '@/components/auth/auth.css';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { robots: { index: false, follow: false } };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** 입장 화면: 홈이든 상세든 공유 링크로 처음 들어오면 여기서 비밀번호를 묻는다 */
export default async function EnterPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const next = gateNext(typeof sp.next === 'string' ? sp.next : '/');
  const gate = siteGate();
  if (isUnlocked((await cookies()).get(GATE_COOKIE)?.value, gate)) redirect(next);

  const error = sp.error === 'wrong' ? '비밀번호가 올바르지 않습니다' : sp.error === 'empty' ? '비밀번호를 입력해주세요' : null;

  return (
    <main className="main">
      <div className="center-card">
        <WaveIcon size={44} />
        <h1 className="serif">AI Surfers Club</h1>
        {gate.mode === 'unset' ? (
          <p className="form-sub" role="alert">아직 입장 비밀번호가 설정되지 않아 들어갈 수 없어요. 운영자에게 알려주세요.</p>
        ) : (
          <>
            <p className="form-sub">임직원만 볼 수 있는 곳이에요. 안내받은 입장 비밀번호를 입력해주세요.</p>
            {/* 일반 폼 전송: 통과하면 화면 전체를 새로 받아 헤더까지 함께 그린다 */}
            <form action="/enter/submit" method="post">
              <input type="hidden" name="next" value={next} />
              <div className={`auth-field${error ? ' invalid' : ''}`}>
                <label htmlFor="password">입장 비밀번호</label>
                <input
                  id="password" name="password" type="password" placeholder="비밀번호" autoComplete="current-password" autoFocus
                  aria-invalid={!!error} aria-describedby={error ? 'password-err' : undefined}
                />
                {error && <p className="field-err" id="password-err" role="alert">{error}</p>}
              </div>
              <button type="submit" className="pill fill big auth-submit">들어가기</button>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
