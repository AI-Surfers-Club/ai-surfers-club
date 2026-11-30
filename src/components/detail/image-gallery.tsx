'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

/** 상세 이미지: 원본 색. 2장 이상이면 좌우 넘김·'현재 / 전체'·작은 그림 줄. 큰 그림을 누르면 확대해서 본다 */
export function ImageGallery({ name, images }: { name: string; images: string[] }) {
  const [i, setI] = useState(0);
  const [zoom, setZoom] = useState(false);
  if (images.length === 0) {
    return (
      <div className="detail-img">
        <div className="default-img serif" aria-hidden="true">{name.trim()[0] ?? '?'}</div>
      </div>
    );
  }
  const n = images.length;
  const go = (k: number) => setI((k + n) % n);
  const main = (
    <button type="button" className="detail-img zoomable" aria-label="이미지 크게 보기" onClick={() => setZoom(true)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={images[i]} alt={n > 1 ? `${name} 이미지 ${i + 1}` : `${name} 이미지`} />
    </button>
  );
  const lightbox = zoom && <Lightbox name={name} images={images} index={i} onMove={go} onClose={() => setZoom(false)} />;

  if (n === 1) return <>{main}{lightbox}</>;
  return (
    <div className="gallery" data-testid="gallery">
      <div className="gallery-main">
        {main}
        <button type="button" className="g-nav prev" aria-label="이전 이미지" onClick={() => go(i - 1)}>‹</button>
        <button type="button" className="g-nav next" aria-label="다음 이미지" onClick={() => go(i + 1)}>›</button>
        <span className="g-count" data-testid="gallery-count">{i + 1} / {n}</span>
      </div>
      <div className="g-strip">
        {images.map((src, k) => (
          <button key={k} type="button" aria-label={`이미지 ${k + 1}`} aria-current={k === i} onClick={() => setI(k)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" />
          </button>
        ))}
      </div>
      {lightbox}
    </div>
  );
}

type LightboxProps = { name: string; images: string[]; index: number; onMove: (k: number) => void; onClose: () => void };

/** 확대 보기: 화면 가득 원본 비율로. Esc·바깥 클릭으로 닫고, 여러 장이면 ←/→로 넘긴다 */
function Lightbox({ name, images, index, onMove, onClose }: LightboxProps) {
  const n = images.length;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (n > 1 && e.key === 'ArrowLeft') onMove(index - 1);
      else if (n > 1 && e.key === 'ArrowRight') onMove(index + 1);
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [index, n, onMove, onClose]);

  return createPortal(
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={`${name} 이미지 확대 보기`} data-testid="lightbox" onClick={onClose}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={images[index]} alt={`${name} 이미지 ${index + 1}`} onClick={(e) => e.stopPropagation()} />
      <button type="button" className="lb-close" aria-label="닫기" autoFocus onClick={onClose}>✕</button>
      {n > 1 && (
        <>
          <button type="button" className="g-nav prev" aria-label="이전 이미지" onClick={(e) => { e.stopPropagation(); onMove(index - 1); }}>‹</button>
          <button type="button" className="g-nav next" aria-label="다음 이미지" onClick={(e) => { e.stopPropagation(); onMove(index + 1); }}>›</button>
          <span className="g-count">{index + 1} / {n}</span>
        </>
      )}
    </div>,
    document.body,
  );
}
