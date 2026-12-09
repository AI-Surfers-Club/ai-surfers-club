'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  listFilterContent, setFilterContentAction,
  type ContentItem, type ContentResult, type FilterRow,
} from '@/lib/filters/actions';

type Props = { filter: FilterRow; onBack: () => void; onClose: () => void };

/** 필터 하나에 들어 있는 서비스를 넣고 빼는 창 (관리자 전용) */
export function FilterContent({ filter, onBack, onClose }: Props) {
  const router = useRouter();
  const [inside, setInside] = useState<ContentItem[] | null>(null);
  const [outside, setOutside] = useState<ContentItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [, start] = useTransition();

  function apply(r: ContentResult) {
    if (!r.ok) {
      setError(r.error);
      return;
    }
    setInside(r.inside);
    setOutside(r.outside);
    setError(null);
  }

  useEffect(() => {
    start(async () => apply(await listFilterContent(filter.id)));
  }, [filter.id]);

  const toggle = (item: ContentItem, included: boolean) => {
    setBusyId(item.id);
    start(async () => {
      apply(await setFilterContentAction(filter.id, item.id, included));
      setBusyId(null);
      router.refresh();
    });
  };

  const term = q.trim().toLowerCase();
  const candidates = useMemo(
    () => (term ? outside.filter((s) => `${s.name} ${s.tagline}`.toLowerCase().includes(term)) : outside),
    [outside, term],
  );

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal fc-modal" role="dialog" aria-modal="true" aria-labelledby="fc-title">
        <div className="modal-head">
          <div>
            <button type="button" className="lnk fc-back" onClick={onBack}>← 필터 목록</button>
            <h2 id="fc-title" className="serif serif-ko">&apos;{filter.name}&apos; 콘텐츠</h2>
            <p className="modal-note" style={{ marginBottom: 0 }}>홈에서 이 필터를 누르면 보이는 서비스예요.</p>
          </div>
          <button type="button" className="x" aria-label="닫기" onClick={onClose}>×</button>
        </div>
        {error && <p className="modal-err" role="alert">{error}</p>}
        {inside === null ? (
          <div aria-busy="true">{[0, 1, 2].map((i) => <div key={i} className="sk" style={{ height: 14, margin: '12px 0' }} />)}</div>
        ) : (
          <>
            <h3 className="fc-sub">이 필터의 서비스 <span className="cnt">{inside.length}개</span></h3>
            {inside.length === 0 ? (
              <p className="fm-empty">아직 이 필터에 들어 있는 서비스가 없어요. 아래에서 넣어보세요.</p>
            ) : (
              <ul className="fm-list fc-list" aria-label="이 필터의 서비스">
                {inside.map((s) => (
                  <li key={s.id} className="frow" data-testid="content-in">
                    <span className="nm">{s.name}<small>{s.tagline}</small></span>
                    <button type="button" className="lnk" aria-label={`${s.name} 빼기`} disabled={busyId !== null} onClick={() => toggle(s, false)}>
                      {busyId === s.id ? '빼는 중…' : '빼기'}
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <h3 className="fc-sub">서비스 넣기</h3>
            <input className="fc-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="서비스 이름으로 찾기" aria-label="넣을 서비스 찾기" />
            {candidates.length === 0 ? (
              <p className="fm-empty">{outside.length === 0 ? '모든 서비스가 이미 이 필터에 들어 있어요.' : '찾는 서비스가 없어요.'}</p>
            ) : (
              <ul className="fm-list fc-list" aria-label="넣을 수 있는 서비스">
                {candidates.map((s) => (
                  <li key={s.id} className="frow" data-testid="content-out">
                    <span className="nm">{s.name}<small>{s.tagline}</small></span>
                    <button type="button" className="lnk" aria-label={`${s.name} 넣기`} disabled={busyId !== null} onClick={() => toggle(s, true)}>
                      {busyId === s.id ? '넣는 중…' : '넣기'}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </div>
  );
}
