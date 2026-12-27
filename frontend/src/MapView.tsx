import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { AppBar, Icon } from './ui';

const MAX = 6;
interface View { scale: number; x: number; y: number }

/** 약도만 보는 화면. 처음에는 전체가 보이고, 두 손가락·버튼·휠로 확대한 뒤 끌어서 움직인다 */
export function MapView({ src, title }: { src: string; title: string }) {
  const box = useRef<HTMLDivElement>(null), fingers = useRef(new Map<number, { x: number; y: number }>());
  const [ratio, setRatio] = useState(1.35), [size, setSize] = useState({ w: 0, h: 0 }), [view, setView] = useState<View>({ scale: 1, x: 0, y: 0 });
  useLayoutEffect(() => {
    const el = box.current!, measure = () => setSize({ w: el.clientWidth, h: el.clientHeight }), ro = new ResizeObserver(measure);
    measure(); ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const w = Math.min(size.w - 16, (size.h - 16) * ratio), h = w / ratio;   // 배율 1 일 때 그림 크기

  /** 그림이 화면 밖으로 사라지지 않게 */
  const clamp = (v: View): View => {
    const scale = Math.min(MAX, Math.max(1, v.scale)), mx = Math.max(0, (w * scale - size.w) / 2 + 8), my = Math.max(0, (h * scale - size.h) / 2 + 8);
    return { scale, x: Math.min(mx, Math.max(-mx, v.x)), y: Math.min(my, Math.max(-my, v.y)) };
  };
  /** (px, py) 아래의 지점이 그대로 있게 확대한다. 기준은 화면 가운데 */
  const zoom = (by: number, px = 0, py = 0) => setView(v => { const s = Math.min(MAX, Math.max(1, v.scale * by)), k = s / v.scale; return clamp({ scale: s, x: px - (px - v.x) * k, y: py - (py - v.y) * k }); });
  const fromCenter = (x: number, y: number) => { const r = box.current!.getBoundingClientRect(); return [x - r.left - r.width / 2, y - r.top - r.height / 2] as const; };

  const move = (e: PointerEvent) => {
    const f = fingers.current, before = f.get(e.pointerId);
    if (!before) return;
    const other = [...f].find(([id]) => id !== e.pointerId)?.[1], now = { x: e.clientX, y: e.clientY };
    f.set(e.pointerId, now);
    if (!other) { setView(v => clamp({ ...v, x: v.x + now.x - before.x, y: v.y + now.y - before.y })); return; }
    const dist = (p: typeof now) => Math.hypot(p.x - other.x, p.y - other.y);
    zoom(dist(now) / Math.max(1, dist(before)), ...fromCenter((now.x + other.x) / 2, (now.y + other.y) / 2));
  };
  const lift = (e: PointerEvent) => fingers.current.delete(e.pointerId);

  return (
    <div className="map-page">
      <AppBar title="약도" meta={title} />
      <div className="map-box" ref={box} onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); }}
        onPointerMove={move} onPointerUp={lift} onPointerCancel={lift} onWheel={e => zoom(e.deltaY < 0 ? 1.2 : 1 / 1.2, ...fromCenter(e.clientX, e.clientY))}>
        <img src={src} alt="행사장 약도" draggable={false} onLoad={e => setRatio(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight || 1.35)}
          style={{ width: w * view.scale, height: h * view.scale, transform: `translate(calc(-50% + ${view.x}px), calc(-50% + ${view.y}px))` }} />
      </div>
      <p className="map-note">위치 관계만 옮긴 약도입니다. 현장에서는 공식 지도를 우선하세요.</p>
      {view.scale > 1 && <button type="button" className="btn map-all" onClick={() => setView({ scale: 1, x: 0, y: 0 })}>전체 보기</button>}
      <div className="map-zoom"><button type="button" aria-label="확대" disabled={view.scale >= MAX} onClick={() => zoom(1.6)}><Icon name="plus" /></button><button type="button" aria-label="축소" disabled={view.scale <= 1} onClick={() => zoom(1 / 1.6)}><Icon name="minus" /></button></div>
    </div>
  );
}
