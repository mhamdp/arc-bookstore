import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { coverURL, fontsReady } from './cover.js'
import { egp } from './lib.js'
import { useApp } from './store.jsx'
import { BRAND } from './brand.js'


const P = {
  book: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19a2 2 0 0 1 2-2h13',
  compass: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15.500 8.500l-2 5-5 2 2-5z',
  warn: 'M12 3 2 20h20zM12 10v4M12 17.500v.5',
  box: 'M21 8 12 3 3 8v8l9 5 9-5zM3 8l9 5 9-5M12 13v8',
  star: 'M12 3l2.800 5.800 6.200.9-4.500 4.400 1.100 6.200L12 17.300 6.400 20.300l1.100-6.200L3 9.700l6.200-.9z',
  bell: 'M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.700 21a2 2 0 0 1-3.400 0',
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.300-4.300',
  chat: 'M21 12a8 8 0 0 1-11.500 7.200L3 21l1.800-5.500A8 8 0 1 1 21 12z',
  shield: 'M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z',
  pin: 'M12 21s7-6.200 7-11.500a7 7 0 1 0-14 0C5 14.800 12 21 12 21zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
  heart: 'M12 21s-8-4.900-9.800-10C1 7.500 3.200 4.500 6.400 4.500c2 0 3.700 1.100 5.600 3 1.900-1.900 3.600-3 5.600-3 3.200 0 5.400 3 4.200 6.500C20 16.100 12 21 12 21z',
  cart: 'M6 6h15l-1.500 9h-12zM6 6 5 2H2M9 20.500a.5.500 0 1 0 0 .01M18 20.500a.5.500 0 1 0 0 .01',
  receipt: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  tag: 'M3 12V3h9l9 9-9 9zM7.500 7.500v.01',
  users: 'M16 20v-1.500a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4V20M9.500 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM21 20v-1.500a4 4 0 0 0-3-3.800M16 4.200a3.500 3.500 0 0 1 0 6.600',
  lock: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4',
  check: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 12.500l3 3 5-6',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  party: 'M4 20l4-12 8 8zM14 4v2M19 7l-1.500 1.500M20 13h-2',
  home: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  share: 'M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v14',
  out: 'M10 17l5-5-5-5M15 12H3M21 3v18',
}
export function Icon({ name, size = 20 }) {
  return <svg className="ico" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={P[name] || P.book} /></svg>
}

export function Logo({ size = 36, word = true, light = false }) {
  const id = 'lg' + size
  return (
    <span className="logo" style={{ '--s': size + 'px' }}>
      <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden>
        <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2fae8b" /><stop offset="1" stopColor="#0b5c4a" /></linearGradient></defs>
        <rect width="64" height="64" rx="17" fill={`url(#${id})`} />
        <rect x="11" y="45" width="42" height="4" rx="2" fill="#fbf8f1" />
        <rect x="14" y="19" width="9" height="26" rx="2" fill="#fbf8f1" />
        <rect x="25" y="13" width="9" height="32" rx="2" fill="#e2a62a" />
        <rect x="36" y="22" width="8" height="23" rx="2" fill="#cfe6dc" />
        <rect x="46.500" y="18" width="8" height="26" rx="2" fill="#fbf8f1" transform="rotate(10 50 44)" />
        <rect x="16.500" y="25" width="4" height="2" rx="1" fill="#0b5c4a" /><rect x="27.500" y="20" width="4" height="2" rx="1" fill="#0b5c4a" />
      </svg>
      {word && <span className="logo-word"><b>{BRAND.name}</b><i>{BRAND.short}</i></span>}
    </span>
  )
}

export function Cover({ book, w = 300, className = '', style }) {
  const [src, setSrc] = useState(null); const [bad, setBad] = useState(false)
  const real = book.cover_image && /^https?:/.test(book.cover_image) && !bad
  useEffect(() => { setBad(false) }, [book.cover_image])
  useEffect(() => { if (real) return; let ok = true; fontsReady().then(() => { if (ok) setSrc(coverURL({ ...book, cover_image: /^https?:/.test(book.cover_image || '') ? 'gen:' + book.id : book.cover_image }, w)) }); return () => { ok = false } }, [book.id, book.cover_image, book.title, w, real])
  const url = real ? (w >= 500 ? book.cover_image.replace('-M.jpg', '-L.jpg') : book.cover_image) : src
  return <div className={'cover ' + className} style={style}>{url ? <img src={url} alt={`Cover of ${book.title}`} loading="lazy" onError={() => real && setBad(true)} /> : <div className="cover-ph" />}</div>
}

export function Stars({ value = 0, size = 14 }) {
  const v = Math.round(value * 2) / 2
  return <span className="stars" style={{ fontSize: size }} aria-label={`${value} out of 5`}>{[1, 2, 3, 4, 5].map((i) => <span key={i} className={i <= v ? 'on' : i - 0.5 === v ? 'half' : ''}>★</span>)}</span>
}
export function StarInput({ value, onChange }) {
  return <span className="stars input">{[1, 2, 3, 4, 5].map((i) => <button type="button" key={i} className={i <= value ? 'on' : ''} onClick={() => onChange(i)} aria-label={`${i} stars`}>★</button>)}</span>
}
export const StockTag = ({ in_stock }) => <span className={'tag ' + (in_stock ? 'ok' : 'out')}>{in_stock ? 'In stock' : 'Out of stock'}</span>

export function HeartBtn({ id }) {
  const { wish, toggleWish } = useApp(); const on = wish.includes(id)
  return <button className={'heart' + (on ? ' on' : '')} onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleWish(id) }} aria-label={on ? 'Remove from wishlist' : 'Add to wishlist'}>
    <svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 5 6.3 5c2 0 3.5 1.1 4.2 2.4h3C14.2 6.1 15.700 5 17.700 5 21 5 23.100 8.400 21.600 11.800 19.500 16.400 12 21 12 21z" fill={on ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg>
  </button>
}

export function BookCard({ book }) {
  const { addToCart, me } = useApp()
  return (
    <Link to={`/book/${book.id}`} className="bcard">
      <div className="bcard-img"><Cover book={book} w={320} /><HeartBtn id={book.id} />{!book.in_stock && <span className="soldout">Sold out</span>}</div>
      <div className="bcard-body">
        <span className="bcard-cat">{book.category_name}</span>
        <h3>{book.title}</h3><p>{book.author}</p>
        <div className="bcard-rate">{book.review_count > 0 ? <><Stars value={Number(book.avg_rating)} /><small>{Number(book.avg_rating).toFixed(1)} ({book.review_count})</small></> : <small className="muted">No reviews yet</small>}</div>
        <div className="bcard-foot"><b>{egp(book.price)}</b>
          <button className="btn sm" disabled={!book.in_stock || (me && me.kind === 'admin')} onClick={(e) => { e.preventDefault(); addToCart(book) }}>{book.in_stock ? 'Add' : 'Sold out'}</button></div>
      </div>
    </Link>
  )
}

export function Spinner({ label = 'Loading' }) { return <div className="center-note"><div className="spin" /><span>{label}</span></div> }
export function Empty({ icon = 'book', title, text, children }) { return <div className="center-note empty"><div className="big"><Icon name={icon} size={46} /></div><h3>{title}</h3>{text && <p>{text}</p>}{children}</div> }
export function ErrorBox({ error, retry }) { return <div className="center-note err"><div className="big"><Icon name="warn" size={46} /></div><h3>Something went wrong</h3><p>{String(error?.message || error)}</p>{retry && <button className="btn" onClick={retry}>Try again</button>}</div> }
export function Field({ label, error, hint, children }) { return <label className="field"><span>{label}</span>{children}{hint && !error && <small className="muted">{hint}</small>}{error && <small className="errtxt">{error}</small>}</label> }
export function Modal({ title, onClose, children, wide }) {
  useEffect(() => { const f = (e) => e.key === 'Escape' && onClose(); document.addEventListener('keydown', f); document.body.style.overflow = 'hidden'; return () => { document.removeEventListener('keydown', f); document.body.style.overflow = '' } }, [])
  return <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}><div className={'modal' + (wide ? ' wide' : '')} role="dialog" aria-modal><div className="modal-h"><h3>{title}</h3><button className="x" onClick={onClose} aria-label="Close">×</button></div><div className="modal-b">{children}</div></div></div>
}
export function Confirm({ title, text, onYes, onNo, yes = 'Confirm', danger }) {
  return <Modal title={title} onClose={onNo}><p>{text}</p><div className="row end gap"><button className="btn ghost" onClick={onNo}>Cancel</button><button className={'btn ' + (danger ? 'danger' : '')} onClick={onYes}>{yes}</button></div></Modal>
}
export const StatusPill = ({ s }) => <span className={'pill s-' + String(s).toLowerCase()}>{s}</span>
export function Pager({ page, pages, onPage }) {
  if (pages <= 1) return null
  const nums = []; for (let i = 1; i <= pages; i++) if (i === 1 || i === pages || Math.abs(i - page) <= 1) nums.push(i); else if (nums[nums.length - 1] !== '…') nums.push('…')
  return <nav className="pager" aria-label="Pages"><button disabled={page <= 1} onClick={() => onPage(page - 1)}>‹</button>{nums.map((n, i) => n === '…' ? <span key={i}>…</span> : <button key={i} className={n === page ? 'on' : ''} onClick={() => onPage(n)}>{n}</button>)}<button disabled={page >= pages} onClick={() => onPage(page + 1)}>›</button></nav>
}
export function useAsync(fn, deps = []) {
  const [s, set] = useState({ loading: true, data: null, error: null })
  const run = () => { set((x) => ({ ...x, loading: true, error: null })); return fn().then((data) => set({ loading: false, data, error: null }), (error) => set({ loading: false, data: null, error })) }
  useEffect(() => { run() }, deps)
  return { ...s, reload: run, setData: (d) => set((x) => ({ ...x, data: typeof d === 'function' ? d(x.data) : d })) }
}

export function Reveal({ children, className = '', as: T = 'div', ...rest }) {
  const ref = React.useRef(null); const [on, setOn] = useState(false)
  useEffect(() => {
    const el = ref.current; if (!el || !('IntersectionObserver' in window)) { setOn(true); return }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect() } }, { rootMargin: '0px 0px -8% 0px' }); io.observe(el)
    const t = setTimeout(() => setOn(true), 2500); return () => { io.disconnect(); clearTimeout(t) }
  }, [])
  return <T ref={ref} className={'rv ' + (on ? 'in ' : '') + className} {...rest}>{children}</T>
}
const RK = 'shelfy-recent'
export const getRecent = () => { try { return JSON.parse(localStorage.getItem(RK) || '[]') } catch { return [] } }
export const pushRecent = (id) => { try { const a = [id, ...getRecent().filter((x) => x !== id)].slice(0, 12); localStorage.setItem(RK, JSON.stringify(a)) } catch {} }
