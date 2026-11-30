import React, { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams, useNavigate } from 'react-router-dom'
import { useApp } from '../store.jsx'
import { BRAND } from '../brand.js'
import { Icon, Cover, BookCard, Spinner, Empty, ErrorBox, Stars, StockTag, HeartBtn, Pager, StarInput, useAsync, Field, Reveal, getRecent, pushRecent } from '../components.jsx'
import { getHome, getCats, LIST } from '../data.js'
import { sb, sel, rpc, egp, fdate, friendly } from '../lib.js'
const HeroScene = lazy(() => import('../Scene3D.jsx').then((m) => ({ default: m.HeroScene })))
const BookViewer = lazy(() => import('../Scene3D.jsx').then((m) => ({ default: m.BookViewer })))

function webgl() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')) } catch { return false } }
const CATICON = ['book', 'star', 'tag', 'compass', 'search', 'heart', 'box', 'chat', 'grid', 'users']

const GRAD = ['#0f6b57,#18906f', '#1d3b6b,#3a6fb5', '#7a3b1f,#c4703a', '#4a2d6b,#8a5bc2', '#8a2f3f,#cf5a6e', '#2f4b2a,#6a9a4a', '#0e4a5a,#2a9db8', '#5a4a12,#c9a227']
export function Home() {
  const { data, loading, error, reload } = useAsync(getHome, [])
  const top = data?.top || [], fresh = data?.fresh || []
  const heroBooks = useMemo(() => data?.hero || [], [data])
  const recent = useAsync(async () => { const ids = getRecent().slice(0, 10); if (!ids.length) return []; const r = await sel(sb.from('catalog_books').select(LIST).in('id', ids)); return ids.map((i) => r.find((x) => x.id === i)).filter(Boolean) }, [])
  const gl = useMemo(webgl, [])
  const total = data?.total ? data.total.toLocaleString('en-US') : '3,300'
  const cats = data?.cats || []
  return (
    <>
      <section className="hero">
        <div className="wrap">
          <div className="hero-txt">
            <span className="eyebrow"><Icon name="star" size={14} /> {BRAND.tagline}</span>
            <h1>Every great book, <em>one calm shelf.</em></h1>
            <p className="lead">{total} real books from {cats.length || 28} categories, with honest reviews and cash on delivery. Spin a book in 3D before you buy.</p>
            <div className="hero-cta"><Link className="btn lg gold" to="/books">Browse the shelf</Link><Link className="btn lg light" to="/books?sort=rating">Top rated</Link></div>
            <div className="hero-stats"><span><b>{total}</b>Books</span><span><b>{cats.length || 28}</b>Categories</span><span><b>COD</b>Pay on delivery</span></div>
          </div>
          <div className="hero-3d">{gl && heroBooks.length > 0 ? <Suspense fallback={null}><HeroScene books={heroBooks} /></Suspense> : <div className="row gap" style={{ justifyContent: 'center', height: '100%' }}>{heroBooks.slice(0, 3).map((b) => <Cover key={b.id} book={b} style={{ width: 110 }} />)}</div>}</div>
        </div>
      </section>
      <div className="wrap">
        {error && <ErrorBox error={error} retry={reload} />}
        {loading && <Spinner label="Loading the shelves" />}
        {!loading && !error && <>
          <Reveal className="sec"><div className="sec-h"><h2>Shop by category<small>Pick a shelf and start browsing</small></h2><Link to="/books">All books</Link></div>
            <div className="catgrid">{cats.map((c, i) => <Link key={c.id} className="ctile" style={{ '--g': `linear-gradient(135deg,${GRAD[i % GRAD.length]})` }} to={`/books?cat=${c.id}`}><Icon name={CATICON[i % CATICON.length]} size={20} />{c.name}</Link>)}</div></Reveal>
          <Reveal className="sec"><div className="sec-h"><h2>Staff picks<small>Modern and timeless reads, chosen by hand</small></h2><Link to="/books?sort=rating">See all</Link></div><div className="hscroll">{top.map((b) => <BookCard key={b.id} book={b} />)}</div></Reveal>
          {recent.data?.length > 0 && <Reveal className="sec"><div className="sec-h"><h2>Recently viewed<small>Pick up where you left off</small></h2></div><div className="hscroll">{recent.data.map((b) => <BookCard key={b.id} book={b} />)}</div></Reveal>}
          <Reveal className="sec"><div className="sec-h"><h2>New on the shelves<small>Fresh additions to the catalog</small></h2><Link to="/books?sort=new">See all</Link></div><div className="hscroll">{fresh.map((b) => <BookCard key={b.id} book={b} />)}</div></Reveal>
          <Reveal className="sec"><div className="feat">
            <div><div className="ic"><Icon name="box" size={24} /></div><b>Pay on delivery</b><p>Order now and pay cash when your books arrive.</p></div>
            <div><div className="ic"><Icon name="star" size={24} /></div><b>Honest reviews</b><p>Only readers who received a book can review it.</p></div>
            <div><div className="ic"><Icon name="bell" size={24} /></div><b>Live order updates</b><p>Follow every step from confirmation to delivery.</p></div></div></Reveal>
          <Reveal className="banner"><div><h2>Join {BRAND.name} and keep your shelf in sync</h2><p>Your cart follows you from phone to laptop. Save favourites to a wishlist and track every order.</p></div><div className="row gap wrapx"><Link className="btn lg gold" to="/register">Create account</Link><Link className="btn lg light" to="/login">Sign in</Link></div></Reveal>
        </>}
      </div>
    </>
  )
}

const PER = 12
export function Catalog() {
  const [sp, setSp] = useSearchParams()
  const q = sp.get('q') || '', cat = sp.get('cat') || '', sort = sp.get('sort') || 'title', page = Math.max(1, Number(sp.get('page') || 1))
  const min = sp.get('min') || '', max = sp.get('max') || '', stock = sp.get('stock') === '1'; const [showF, setShowF] = useState(false)
  const set = (k, v) => { const n = new URLSearchParams(sp); if (v === '' || v == null) n.delete(k); else n.set(k, v); if (k !== 'page') n.delete('page'); setSp(n, { replace: true }) }
  const cats = useAsync(getCats, [])
  const [qq, setQq] = useState(q); useEffect(() => setQq(q), [q])
  useEffect(() => { const t = setTimeout(() => qq !== q && set('q', qq), 400); return () => clearTimeout(t) }, [qq])
  const { data, loading, error, reload } = useAsync(async () => {
    let r = sb.from('catalog_books').select(LIST, { count: 'exact' })
    const s = q.trim().replace(/[%,()*\\]/g, ' ').trim()
    if (s) r = r.or(`title.ilike.%${s}%,author.ilike.%${s}%`)
    if (cat) r = r.eq('category_id', cat)
    if (stock) r = r.eq('in_stock', true)
    if (min !== '') r = r.gte('price', min)
    if (max !== '') r = r.lte('price', max)
    const o = { title: ['title', true], 'title-d': ['title', false], 'price-a': ['price', true], 'price-d': ['price', false], rating: ['avg_rating', false], new: ['id', false] }[sort] || ['title', true]
    r = r.order(o[0], { ascending: o[1] })
    if (sort === 'rating') r = r.order('review_count', { ascending: false })
    r = r.order('id').range((page - 1) * PER, page * PER - 1)
    const { data, error, count } = await r
    if (error) throw error
    return { rows: data, count }
  }, [q, cat, min, max, sort, page, stock])
  const total = data?.count || 0, pages = Math.max(1, Math.ceil(total / PER))
  return (
    <div className="wrap">
      <div className="page-h"><h1>All books</h1><p className="muted">{loading ? 'Loading…' : `${total.toLocaleString('en-US')} book${total === 1 ? '' : 's'} found`}</p></div>
      <div className="chips"><button className={'chip' + (!cat ? ' on' : '')} onClick={() => set('cat', '')}>All</button>{(cats.data || []).map((c) => <button key={c.id} className={'chip' + (String(cat) === String(c.id) ? ' on' : '')} onClick={() => set('cat', String(c.id))}>{c.name}</button>)}</div>
      <div className="fbar"><label className="switch"><input type="checkbox" checked={stock} onChange={(e) => set('stock', e.target.checked ? '1' : '')} />In stock only</label><div style={{ flex: 1 }} /><button className="btn ghost sm" onClick={() => setShowF(!showF)}>{showF ? 'Hide filters' : 'Search and filters'}</button></div>
      {showF && <div className="filters">
        <label className="fl">Search<input className="inp" placeholder="Title or author" value={qq} onChange={(e) => setQq(e.target.value)} /></label>
        <label className="fl">Category<select className="inp" value={cat} onChange={(e) => set('cat', e.target.value)}><option value="">All categories</option>{(cats.data || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label className="fl">Sort by<select className="inp" value={sort} onChange={(e) => set('sort', e.target.value)}><option value="title">Title A to Z</option><option value="title-d">Title Z to A</option><option value="price-a">Price low to high</option><option value="price-d">Price high to low</option><option value="rating">Top rated</option><option value="new">Newest</option></select></label>
        <div className="two"><label className="fl">Min price<input className="inp" inputMode="numeric" placeholder="0" value={min} onChange={(e) => set('min', e.target.value.replace(/\D/g, ''))} /></label><label className="fl">Max price<input className="inp" inputMode="numeric" placeholder="Any" value={max} onChange={(e) => set('max', e.target.value.replace(/\D/g, ''))} /></label></div>
      </div>}
      {error && <ErrorBox error={error} retry={reload} />}
      {loading && !data && <Spinner label="Loading books" />}
      {data && !error && (total === 0 ? <Empty icon="search" title="No books match" text="Try a different word or clear a filter."><button className="btn" onClick={() => setSp({})}>Clear filters</button></Empty> :
        <div style={{ opacity: loading ? 0.5 : 1, transition: 'opacity .15s' }}><div className="grid">{data.rows.map((b) => <BookCard key={b.id} book={b} />)}</div><Pager page={Math.min(page, pages)} pages={pages} onPage={(p) => { set('page', String(p)); window.scrollTo({ top: 0, behavior: 'smooth' }) }} /></div>)}
    </div>
  )
}

export function BookPage() {
  const { id } = useParams(); const nav = useNavigate(); const { me, addToCart, toast } = useApp()
  const { data, loading, error, reload } = useAsync(async () => {
    const b = await sel(sb.from('catalog_books').select('*').eq('id', id).maybeSingle())
    if (!b) return null
    const revs = await sel(sb.from('public_reviews').select('*').eq('book_id', id).order('created_at', { ascending: false }))
    const more = await sel(sb.from('catalog_books').select(LIST).eq('author', b.author).neq('id', b.id).limit(8))
    pushRecent(b.id)
    const rel = await sel(sb.from('catalog_books').select(LIST).eq('category_id', b.category_id).neq('id', b.id).order('review_count', { ascending: false }).order('id').limit(6))
    return { b, revs, rel, more }
  }, [id])
  const [qty, setQty] = useState(1); const [mode, setMode] = useState('3d'); useEffect(() => { setQty(1); window.scrollTo(0, 0) }, [id])
  const gl = useMemo(webgl, [])
  if (loading) return <div className="wrap"><Spinner /></div>
  if (error) return <div className="wrap"><ErrorBox error={error} retry={reload} /></div>
  if (!data) return <div className="wrap"><Empty icon="search" title="Book not found" text="It may have been removed from the catalog."><Link className="btn" to="/books">Back to books</Link></Empty></div>
  const { b, revs, rel, more } = data
  return (
    <div className="wrap">
      <p className="muted" style={{ paddingTop: 16, fontSize: 13 }}><Link to="/">Home</Link> / <Link to="/books">Books</Link> / <Link to={`/books?cat=${b.category_id}`}>{b.category_name}</Link></p>
      <div className="detail">
        <div className="viewer">
          {gl && <div className="viewer-tabs"><button className={mode === '3d' ? 'on' : ''} onClick={() => setMode('3d')}>3D</button><button className={mode === 'flat' ? 'on' : ''} onClick={() => setMode('flat')}>Cover</button></div>}
          {gl && mode === '3d' ? <><Suspense fallback={<Spinner />}><BookViewer book={b} /></Suspense><div className="hint">Drag to turn the book</div></> : <div className="flat"><Cover book={b} w={600} /></div>}
        </div>
        <div className="d-info">
          <span className="bcard-cat">{b.category_name}</span>
          <h1>{b.title}</h1><p className="d-by">by {b.author}</p>
          <div className="row gap" style={{ margin: '10px 0' }}>{b.review_count > 0 ? <><Stars value={Number(b.avg_rating)} size={18} /><b>{Number(b.avg_rating).toFixed(1)}</b><span className="muted">({b.review_count} review{b.review_count > 1 ? 's' : ''})</span></> : <span className="muted">No reviews yet</span>}</div>
          <div className="d-price">{egp(b.price)}</div><StockTag in_stock={b.in_stock} />
          <div className="row gap wrapx" style={{ margin: '18px 0' }}>
            {b.in_stock && <div className="qty"><button onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Less">−</button><span>{qty}</span><button onClick={() => setQty(Math.min(20, qty + 1))} aria-label="More">+</button></div>}
            <button className="btn lg" disabled={!b.in_stock || me?.kind === 'admin'} onClick={() => addToCart(b, qty)}>{b.in_stock ? 'Add to cart' : 'Out of stock'}</button>
            <span className="heart-static"><HeartBtn id={b.id} /></span><button className="ibtn share" style={{ width: 46, height: 46 }} aria-label="Copy link" onClick={async () => { try { await navigator.clipboard.writeText(location.href); toast('Link copied') } catch { toast('Copy the address bar link to share', 'err') } }}><Icon name="share" size={18} /></button>
          </div>
          {b.in_stock && <button className="btn ghost" style={{ marginBottom: 14 }} disabled={me?.kind === 'admin'} onClick={async () => { await addToCart(b, qty); nav('/cart') }}>Buy now</button>}
          <h3 style={{ marginTop: 6 }}>About this book</h3><p style={{ margin: '6px 0 0', whiteSpace: 'pre-line' }}>{b.description || 'No description yet.'}</p>
          <div className="meta"><div><small>Author</small><b>{b.author}</b></div><div><small>Category</small><b>{b.category_name}</b></div><div><small>ISBN</small><b>{b.isbn || 'N/A'}</b></div><div><small>Published</small><b>{b.publication_date ? fdate(b.publication_date) : 'N/A'}</b></div></div>
        </div>
      </div>
      <ReviewsBlock book={b} revs={revs} reload={reload} />
      {more.length > 0 && <section className="sec"><div className="sec-h"><h2>More by {b.author}</h2></div><div className="hscroll">{more.map((x) => <BookCard key={x.id} book={x} />)}</div></section>}
      {rel.length > 0 && <section className="sec"><div className="sec-h"><h2>More in {b.category_name}</h2></div><div className="hscroll">{rel.map((x) => <BookCard key={x.id} book={x} />)}</div></section>}
      {b.in_stock && me?.kind !== 'admin' && <BuyBar b={b} qty={qty} add={() => addToCart(b, qty)} />}
    </div>
  )
}
function BuyBar({ b, add }) {
  const [show, setShow] = useState(false)
  useEffect(() => { const f = () => setShow(window.scrollY > 520); f(); window.addEventListener('scroll', f, { passive: true }); return () => window.removeEventListener('scroll', f) }, [])
  return <div className={'buybar' + (show ? ' show' : '')}><div><small className="muted" style={{ display: 'block', fontSize: 11, lineHeight: 1 }}>Price</small><b>{egp(b.price)}</b></div><button className="btn" onClick={add}>Add to cart</button></div>
}

function ReviewsBlock({ book, revs, reload }) {
  const { me, toast } = useApp(); const [mine, setMine] = useState(null); const [rating, setRating] = useState(0); const [comment, setComment] = useState(''); const [busy, setBusy] = useState(false)
  useEffect(() => { setMine(null); if (me?.kind === 'customer') rpc('my_review', { p_book: book.id }).then((r) => { setMine(r); if (r.review) { setRating(r.review.rating); setComment(r.review.comment || '') } else { setRating(0); setComment('') } }).catch(() => {}) }, [me?.id, book.id])
  const save = async (e) => { e.preventDefault(); if (!rating) return toast('Please choose a star rating', 'err'); setBusy(true); try { await rpc('review_save', { p_book: book.id, p_rating: rating, p_comment: comment.trim() || null }); toast('Review saved'); reload() } catch (er) { toast(friendly(er), 'err') } setBusy(false) }
  const del = async () => { try { await rpc('review_delete', { p_book: book.id }); toast('Review deleted'); setRating(0); setComment(''); reload() } catch (er) { toast(friendly(er), 'err') } }
  return (
    <section className="sec"><div className="sec-h"><h2>Reviews</h2></div>
      <div className="two-col" style={{ display: 'grid', gap: 14 }}>
        <div>{revs.length === 0 ? <Empty icon="chat" title="No reviews yet" text="Be the first reader to share an opinion." /> : revs.map((r) => (
          <div className="rev" key={r.id}><header><b>{r.reviewer_name}</b><span className="muted" style={{ fontSize: 13 }}>{fdate(r.created_at)}</span></header><Stars value={r.rating} size={16} />{r.comment && <p style={{ marginTop: 6 }}>{r.comment}</p>}</div>))}</div>
        <div className="card" style={{ alignSelf: 'start' }}>
          <h3>Your review</h3>
          {!me ? <p className="muted">Sign in to review books you have received.</p> : me.kind !== 'customer' ? <p className="muted">Admins cannot write reviews.</p> : !mine ? <Spinner /> : !mine.eligible ? <p className="muted">You can review this book after an order containing it is delivered.</p> :
            <form onSubmit={save}><StarInput value={rating} onChange={setRating} /><Field label="Comment (optional)"><textarea rows="3" maxLength="1000" value={comment} onChange={(e) => setComment(e.target.value)} /></Field>
              {mine.review?.is_hidden && <div className="alert info">Your review was hidden by a moderator.</div>}
              <div className="row gap"><button className="btn" disabled={busy}>{mine.review ? 'Update review' : 'Post review'}</button>{mine.review && <button type="button" className="btn ghost" onClick={del}>Delete</button>}</div></form>}
        </div>
      </div></section>
  )
}
