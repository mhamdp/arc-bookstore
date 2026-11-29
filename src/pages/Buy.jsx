import React, { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useLocation } from 'react-router-dom'
import { useApp } from '../store.jsx'
import { Cover, Spinner, Empty, ErrorBox, useAsync, StatusPill, Confirm, Modal, StockTag } from '../components.jsx'
import { AddressForm } from './Account.jsx'
import { rpc, sel, sb, egp, fdt, fdate, friendly, uuid } from '../lib.js'

export function Cart() {
  const { cart, setQty, cartTotal, me } = useApp(); const nav = useNavigate()
  const bad = cart.some((i) => me && (i.archived || !i.in_stock))
  if (!cart.length) return <div className="wrap"><div className="page-h"><h1>Your cart</h1></div><Empty icon="cart" title="Your cart is empty" text="Find something wonderful to read."><Link className="btn" to="/books">Browse books</Link></Empty></div>
  return <div className="wrap"><div className="page-h"><h1>Your cart</h1><p className="muted">{cart.length} item{cart.length > 1 ? 's' : ''}</p></div>
    <div className="cart-grid"><div className="card">
      {cart.map((i) => { const bk = { id: i.book_id, title: i.title, author: i.author, cover_image: i.cover_image }; const unavailable = me && (i.archived || !i.in_stock)
        return <div className="ci" key={i.book_id}><Link to={`/book/${i.book_id}`}><Cover book={bk} w={160} /></Link><div><Link to={`/book/${i.book_id}`}><h4>{i.title}</h4></Link><div className="muted" style={{ fontSize: 13 }}>{i.author}</div><b>{egp(i.price)}</b>
          {unavailable && <div className="errtxt" style={{ marginTop: 4 }}>{i.archived ? 'No longer available' : 'Out of stock'}. Remove it to continue.</div>}
          <div className="acts"><div className="qty"><button onClick={() => setQty(i.book_id, i.quantity - 1)} aria-label="Less">−</button><span>{i.quantity}</span><button disabled={me && i.max_qty != null && i.quantity >= i.max_qty} onClick={() => setQty(i.book_id, i.quantity + 1)} aria-label="More">+</button></div><button className="linkbtn" onClick={() => setQty(i.book_id, 0)}>Remove</button><span style={{ marginLeft: 'auto', fontWeight: 700 }}>{egp(i.quantity * i.price)}</span></div></div></div> })}
    </div>
      <div className="card sum"><h3>Order summary</h3><div className="line"><span>Subtotal</span><b>{egp(cartTotal)}</b></div><div className="line muted"><span>Delivery</span><span>Arranged by the store</span></div><div className="line tot"><span>Total</span><span>{egp(cartTotal)}</span></div>
        <button className="btn lg block" style={{ marginTop: 14 }} disabled={bad} onClick={() => nav(me ? '/checkout' : '/login', { state: { from: '/checkout' } })}>{me ? 'Checkout' : 'Sign in to checkout'}</button>
        {!me && <p className="muted" style={{ fontSize: 13, marginTop: 8 }}>Your cart is saved on this device and will follow you after you sign in.</p>}</div></div></div>
}

export function Checkout() {
  const { cart, cartTotal, refreshCart, toast } = useApp(); const nav = useNavigate()
  const { data: addrs, loading, error, reload } = useAsync(() => sel(sb.from('addresses').select('*').order('id')), [])
  const [addr, setAddr] = useState(null); const [method, setMethod] = useState('COD'); const [demo, setDemo] = useState('success'); const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [add, setAdd] = useState(false)
  const key = useRef(uuid())
  useEffect(() => { if (addrs && addrs.length && addr == null) setAddr(addrs[0].id) }, [addrs])
  useEffect(() => { refreshCart() }, [])
  if (!cart.length) return <div className="wrap"><Empty icon="cart" title="Your cart is empty"><Link className="btn" to="/books">Browse books</Link></Empty></div>
  const place = async () => {
    setErr(''); if (!addr) return setErr('Please choose a delivery address.'); setBusy(true)
    try {
      const r = method === 'COD' ? await rpc('checkout_cod', { p_addr: addr, p_key: key.current }) : await rpc('checkout_online', { p_addr: addr, p_key: key.current, p_demo: demo })
      if (r.ok) { await refreshCart(); nav(`/orders/${r.order_id}`, { state: { placed: true, method } }); return }
      key.current = uuid() // definitive failure: next try gets a new key
      await refreshCart()
      if (r.code === 'STOCK_INSUFFICIENT') setErr('Some books are no longer available in the quantity you chose. Please review your cart: ' + (r.items || []).map((x) => (typeof x === 'string' ? x : x.title || x.book_title)).filter(Boolean).join(', '))
      else if (r.code === 'STOCK_AFTER_PAYMENT') setErr('Stock changed while paying, so no order was created. A simulated refund was issued. Please review your cart.')
      else setErr(friendly({ message: r.code || 'Checkout failed' }) + ' You can try again.')
    } catch (e) { setErr(friendly(e)) }
    setBusy(false)
  }
  return <div className="wrap"><div className="page-h"><h1>Checkout</h1></div>
    <div className="cart-grid"><div>
      <div className="card"><h3>1. Delivery address</h3>
        {loading ? <Spinner /> : error ? <ErrorBox error={error} retry={reload} /> : <>
          {addrs.map((a) => <label key={a.id} className={'opt' + (addr === a.id ? ' on' : '')}><input type="radio" name="addr" checked={addr === a.id} onChange={() => setAddr(a.id)} /><div><b>{a.recipient_name}</b> · {a.phone}<div className="muted">{a.address_line}, {a.city}</div></div></label>)}
          <button className="btn ghost sm" onClick={() => setAdd(true)}>+ Add new address</button></>}</div>
      <div className="card"><h3>2. Payment</h3>
        <label className={'opt' + (method === 'COD' ? ' on' : '')}><input type="radio" name="pm" checked={method === 'COD'} onChange={() => setMethod('COD')} /><div><b>Cash on delivery</b><div className="muted">Pay cash when your order arrives.</div></div></label>
        <label className={'opt' + (method === 'ONLINE' ? ' on' : '')}><input type="radio" name="pm" checked={method === 'ONLINE'} onChange={() => setMethod('ONLINE')} /><div><b>Online payment <span className="demo-tag">DEMO</span></b><div className="muted">Simulated. No real card is used and no money moves.</div></div></label>
        {method === 'ONLINE' && <div className="demo-panel"><b>Demo payment result</b><p className="muted" style={{ fontSize: 13 }}>Pick what the simulated bank should answer.</p>
          <label className="chk"><input type="radio" name="dm" checked={demo === 'success'} onChange={() => setDemo('success')} /><span>Approve the payment <small className="muted">(test card 4242 4242 4242 4242)</small></span></label>
          <label className="chk"><input type="radio" name="dm" checked={demo === 'fail'} onChange={() => setDemo('fail')} /><span>Decline the payment <small className="muted">(test card 4000 0000 0000 0002)</small></span></label></div>}</div>
    </div>
      <div className="card sum"><h3>Your order</h3>
        {cart.map((i) => <div className="line" key={i.book_id} style={{ fontSize: 14 }}><span>{i.quantity} × {i.title}</span><b>{egp(i.quantity * i.price)}</b></div>)}
        <div className="line tot"><span>Total</span><span>{egp(cartTotal)}</span></div>
        {err && <div className="alert err" style={{ marginTop: 12 }}>{err}</div>}
        <button className="btn lg block" style={{ marginTop: 14 }} disabled={busy} onClick={place}>{busy ? 'Placing order…' : method === 'COD' ? 'Place order' : 'Pay (demo) and place order'}</button>
        <p className="muted" style={{ fontSize: 12, marginTop: 8 }}>Stock is checked again by the store when your order is confirmed.</p></div></div>
    {add && <Modal title="New address" onClose={() => setAdd(false)}><AddressForm onDone={async (id) => { setAdd(false); await reload(); setAddr(id) }} onCancel={() => setAdd(false)} /></Modal>}
  </div>
}

const FLOW = ['Pending', 'Confirmed', 'Shipped', 'Delivered']
export function Tracker({ status }) {
  if (status === 'Cancelled') return <div className="steps"><div className="step done">Placed</div><div className="step bad cur">Cancelled</div></div>
  const idx = FLOW.indexOf(status)
  return <div className="steps">{FLOW.map((s, i) => <div key={s} className={'step' + (i <= idx ? ' done' : '') + (i === idx ? ' cur' : '')}>{s === 'Pending' ? 'Placed' : s}</div>)}</div>
}
const PAYTXT = { COD: 'Cash on delivery', SimulatedOnline: 'Online (demo)' }
export function Orders() {
  const { data, loading, error, reload } = useAsync(() => sel(sb.from('orders').select('*,payments(method,status),order_items(quantity)').order('id', { ascending: false })), [])
  return <div className="wrap"><div className="page-h"><h1>My orders</h1></div>
    {loading ? <Spinner /> : error ? <ErrorBox error={error} retry={reload} /> : data.length === 0 ? <Empty icon="box" title="No orders yet" text="When you place an order it will show up here."><Link className="btn" to="/books">Start shopping</Link></Empty> :
      data.map((o) => <Link className="otab" key={o.id} to={`/orders/${o.id}`}><div className="row between wrapx gap"><b>Order #{o.id}</b><StatusPill s={o.status} /></div><div className="row between wrapx muted" style={{ fontSize: 13.5, marginTop: 4 }}><span>{fdate(o.created_at)} · {o.order_items.reduce((a, i) => a + i.quantity, 0)} item(s) · {PAYTXT[o.payments?.method] || ''}</span><b style={{ color: 'var(--ink)' }}>{egp(o.subtotal)}</b></div></Link>)}</div>
}
export function OrderDetail() {
  const { id } = useParams(); const loc = useLocation(); const { toast } = useApp()
  const { data, loading, error, reload } = useAsync(() => sel(sb.from('orders').select('*,payments(*),order_items(*),order_status_history(*)').eq('id', id).maybeSingle()), [id])
  const [cancel, setCancel] = useState(false); const [busy, setBusy] = useState(false)
  if (loading) return <div className="wrap"><Spinner /></div>; if (error) return <div className="wrap"><ErrorBox error={error} retry={reload} /></div>
  if (!data) return <div className="wrap"><Empty icon="search" title="Order not found"><Link className="btn" to="/orders">My orders</Link></Empty></div>
  const o = data; const p = o.payments
  const doCancel = async () => { setBusy(true); try { await rpc('cancel_order', { p_order: o.id }); toast('Order cancelled'); setCancel(false); reload() } catch (e) { toast(friendly(e), 'err'); setCancel(false); reload() } setBusy(false) }
  return <div className="wrap" style={{ paddingBottom: 30 }}><div className="page-h"><p className="muted"><Link to="/orders">← My orders</Link></p><h1>Order #{o.id}</h1></div>
    {loc.state?.placed && <div className="alert ok"><b>Thank you!</b> Your order was placed{loc.state.method === 'COD' ? '. Pay cash when it arrives.' : ' and the demo payment succeeded.'} We will confirm it shortly.</div>}
    <div className="card"><div className="row between wrapx gap"><StatusPill s={o.status} /><span className="muted">Placed {fdt(o.created_at)}</span></div><Tracker status={o.status} />
      {o.status === 'Pending' && <button className="btn ghost sm" onClick={() => setCancel(true)}>Cancel order</button>}
      {o.status === 'Confirmed' && <p className="muted" style={{ fontSize: 13 }}>Confirmed orders can no longer be cancelled by you. Contact the store if something is wrong.</p>}</div>
    <div className="card"><h3>Items</h3>{o.order_items.map((i) => <div className="row between gap" key={i.id} style={{ padding: '8px 0', borderBottom: '1px solid #f0e8d6' }}><div><Link to={`/book/${i.book_id}`}><b>{i.book_title_snapshot}</b></Link><div className="muted" style={{ fontSize: 13 }}>{i.quantity} × {egp(i.unit_price_snapshot)}{o.status === 'Delivered' && <> · <Link to={`/book/${i.book_id}`} style={{ color: 'var(--amber)', fontWeight: 700 }}>Write a review</Link></>}</div></div><b>{egp(i.quantity * i.unit_price_snapshot)}</b></div>)}<div className="row between" style={{ paddingTop: 12, fontSize: 18 }}><b>Total</b><b>{egp(o.subtotal)}</b></div></div>
    <div className="card"><h3>Delivery and payment</h3><dl className="kv"><dt>Recipient</dt><dd>{o.ship_recipient_name}</dd><dt>Phone</dt><dd>{o.ship_phone}</dd><dt>Address</dt><dd>{o.ship_address_line}, {o.ship_city}</dd><dt>Payment</dt><dd>{PAYTXT[p?.method]} {p?.is_simulated && <span className="demo-tag">DEMO</span>} <StatusPill s={p?.status || ''} /></dd>{p?.transaction_reference && <><dt>Reference</dt><dd>{p.transaction_reference}</dd></>}</dl></div>
    <div className="card"><h3>History</h3>{[...o.order_status_history].sort((a, b) => new Date(a.changed_at) - new Date(b.changed_at)).map((h, i) => <div key={i} className="row between" style={{ padding: '5px 0', fontSize: 14 }}><span>{h.from_status ? `${h.from_status} → ` : ''}<b>{h.to_status}</b></span><span className="muted">{fdt(h.changed_at)}</span></div>)}</div>
    {cancel && <Confirm danger title="Cancel this order?" text="This cannot be undone. If you paid online (demo), a simulated refund is issued." yes={busy ? '…' : 'Yes, cancel'} onNo={() => setCancel(false)} onYes={doCancel} />}
  </div>
}

export function NotifList({ onGo }) {
  const { notifs, refreshNotifs, toast, me } = useApp(); const nav = useNavigate()
  const open = async (n) => { if (!n.is_read) { try { await rpc('notif_mark_read', { p_id: n.id }); refreshNotifs() } catch {} } onGo && onGo(); if (n.related_order_id) nav(me.kind === 'admin' ? `/admin/orders/${n.related_order_id}` : `/orders/${n.related_order_id}`); else if (n.related_book_id && me.kind === 'admin') nav('/admin/inventory') }
  if (!notifs.length) return <Empty icon="bell" title="No notifications yet" />
  return notifs.map((n) => <button key={n.id} className={'nitem' + (n.is_read ? '' : ' unread')} onClick={() => open(n)}>{n.message}<small>{fdt(n.created_at)}</small></button>)
}
export function NotificationsPage() {
  const { notifs, unread, refreshNotifs } = useApp()
  return <div className="wrap" style={{ maxWidth: 720 }}><div className="page-h row between wrapx gap"><h1>Notifications</h1>{unread > 0 && <button className="btn ghost sm" onClick={async () => { await rpc('notif_mark_all'); refreshNotifs() }}>Mark all as read</button>}</div><div className="card" style={{ padding: 0, overflow: 'hidden' }}><NotifList /></div></div>
}
