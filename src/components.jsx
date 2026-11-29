import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { coverURL, fontsReady } from './cover.js'
import { egp } from './lib.js'
import { useApp } from './store.jsx'

export function Logo({ size = 36, word = true, light = false }) {
  const id = 'lg' + size
  return (
    <span className="logo" style={{ '--s': size + 'px' }}>
      <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden>
        <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffc766" /><stop offset="1" stopColor="#e58a1f" /></linearGradient></defs>
        <rect width="64" height="64" rx="16" fill={light ? '#0d1b2e' : '#0d1b2e'} />
        <path d="M13 47V32a19 19 0 0 1 38 0v15" fill="none" stroke={`url(#${id})`} strokeWidth="5" strokeLinecap="round" />
        <path d="M32 49c-5-4-12-4-16-2V33c4-2 11-2 16 2z" fill="#f6efe2" /><path d="M32 49c5-4 12-4 16-2V33c-4-2-11-2-16 2z" fill="#e7dcc7" />
      </svg>
      {word && <span className="logo-word"><b>ARC</b><i>Online Bookstore</i></span>}
    </span>
  )
}

export function Cover({ book, w = 300, className = '', style }) {
  const [src, setSrc] = useState(null)
  useEffect(() => { let ok = true; fontsReady().then(() => { if (ok) setSrc(coverURL(book, w)) }); return () => { ok = false } }, [book.id, book.cover_image, book.title, w])
  return <div className={'cover ' + className} style={style}>{src ? <img src={src} alt={`Cover of ${book.title}`} loading="lazy" /> : <div className="cover-ph" />}</div>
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
      <div className="bcard-img"><Cover book={book} w={320} /><HeartBtn id={book.id} /></div>
      <div className="bcard-body">
        <div className="row between gap"><span className="bcard-cat">{book.category_name}</span><StockTag in_stock={book.in_stock} /></div>
        <h3>{book.title}</h3><p>{book.author}</p>
        <div className="bcard-rate">{book.review_count > 0 ? <><Stars value={Number(book.avg_rating)} /><small>{Number(book.avg_rating).toFixed(1)} ({book.review_count})</small></> : <small className="muted">No reviews yet</small>}</div>
        <div className="bcard-foot"><b>{egp(book.price)}</b>
          <button className="btn sm" disabled={!book.in_stock || (me && me.kind === 'admin')} onClick={(e) => { e.preventDefault(); addToCart(book) }}>{book.in_stock ? 'Add' : 'Sold out'}</button></div>
      </div>
    </Link>
  )
}

export function Spinner({ label = 'Loading' }) { return <div className="center-note"><div className="spin" /><span>{label}</span></div> }
export function Empty({ icon = '📚', title, text, children }) { return <div className="center-note empty"><div className="big">{icon}</div><h3>{title}</h3>{text && <p>{text}</p>}{children}</div> }
export function ErrorBox({ error, retry }) { return <div className="center-note err"><div className="big">⚠️</div><h3>Something went wrong</h3><p>{String(error?.message || error)}</p>{retry && <button className="btn" onClick={retry}>Try again</button>}</div> }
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
