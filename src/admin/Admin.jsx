import React, { useEffect, useMemo, useState } from 'react'
import { Routes, Route, NavLink, Link, useNavigate, useParams, Navigate, useLocation } from 'react-router-dom'
import { useApp } from '../store.jsx'
import { Icon, Logo, Field, Spinner, Empty, ErrorBox, useAsync, StatusPill, Modal, Confirm, Cover, Pager } from '../components.jsx'
import { NotifList } from '../pages/Buy.jsx'
import { rpc, egp, fdt, fdate, friendly } from '../lib.js'

const DEMO = [['super@shelfy.demo', 'Is0stC3TMfCo', 'Super Admin'], ['inventory@shelfy.demo', 'ImdAoD3pmwS2', 'Inventory Admin'], ['orders@shelfy.demo', 'WbTe8A75tnzM', 'Order Admin']]
const ROLE_LABEL = { SuperAdmin: 'Super Admin', InventoryAdmin: 'Inventory Admin', OrderAdmin: 'Order Admin' }
const can = (me, ...roles) => me.role === 'SuperAdmin' || roles.includes(me.role)

function AdminLogin() {
  const { login, me } = useApp(); const nav = useNavigate()
  const [email, setEmail] = useState(''); const [pw, setPw] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false)
  useEffect(() => { if (me?.kind === 'admin') nav('/admin', { replace: true }) }, [me])
  const go = async (e) => { e.preventDefault(); setErr(''); setBusy(true); try { await login(email, pw, 'admin'); nav('/admin', { replace: true }) } catch (x) { setErr(friendly(x)); setBusy(false) } }
  return <div className="auth" style={{ background: 'radial-gradient(800px 500px at 20% 0,#1d4a3e 0,transparent 60%),#0e1417' }}><div className="auth-card"><Logo size={40} /><h1>Staff sign in</h1><p className="sub">Admin access for store staff. Customers sign in from the main site.</p>
    <form onSubmit={go}>{err && <div className="alert err">{err}</div>}<Field label="Admin email"><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field><Field label="Password"><input type="password" required value={pw} onChange={(e) => setPw(e.target.value)} /></Field><button className="btn block lg" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button></form>
    <div className="creds">Demo staff accounts (tap to fill):{DEMO.map(([e, p, l]) => <div key={e}><button onClick={() => { setEmail(e); setPw(p) }}>{l}: {e}</button></div>)}</div>
    <p style={{ marginTop: 12, fontSize: 14 }}><Link to="/" style={{ color: 'var(--amber)', fontWeight: 700 }}>← Back to the store</Link></p></div></div>
}

const NAV = [
  ['/admin', 'Dashboard', 'grid', () => true, true], ['/admin/orders', 'Orders', 'receipt', (m) => can(m, 'OrderAdmin')], ['/admin/books', 'Books', 'book', (m) => can(m, 'InventoryAdmin')],
  ['/admin/categories', 'Categories', 'tag', (m) => can(m, 'InventoryAdmin')], ['/admin/inventory', 'Inventory', 'box', (m) => can(m, 'InventoryAdmin')], ['/admin/customers', 'Customers', 'users', () => true],
  ['/admin/admins', 'Admins', 'shield', (m) => m.role === 'SuperAdmin'], ['/admin/reviews', 'Reviews', 'chat', (m) => m.role === 'SuperAdmin'], ['/admin/notifications', 'Notifications', 'bell', () => true],
]
export default function Admin() {
  const { me, logout, unread } = useApp(); const nav = useNavigate(); const loc = useLocation(); const [open, setOpen] = useState(false)
  useEffect(() => setOpen(false), [loc.pathname])
  if (me === undefined) return <Spinner />
  if (loc.pathname === '/admin/login') return <AdminLogin />
  if (!me) return <Navigate to="/admin/login" replace />
  if (me.kind !== 'admin') return <div className="wrap"><Empty icon="shield" title="Staff only" text="This area is for admin accounts."><Link className="btn" to="/">Back to the store</Link></Empty></div>
  return <div className="adm">
    <div className="adm-top"><button className="ibtn adm-menu" onClick={() => setOpen(!open)} aria-label="Menu"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">{open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}</svg></button><Logo size={32} /><div className="hsp" /><span className="whoami" style={{ fontSize: 13, textAlign: 'right', lineHeight: 1.2 }}><b>{me.name}</b><br /><span style={{ color: '#5fd3ad' }}>{ROLE_LABEL[me.role]}</span></span><button className="btn sm light" onClick={async () => { await logout(); nav('/admin/login') }}>Sign out</button></div>
    <aside className={'adm-side' + (open ? ' open' : '')}>{NAV.filter((n) => n[3](me)).map(([to, l, ic, , end]) => <NavLink key={to} to={to} end={!!end}><Icon name={ic} size={18} /> {l}{l === 'Notifications' && unread > 0 && <span className="badge" style={{ position: 'static', marginLeft: 'auto' }}>{unread}</span>}</NavLink>)}<hr style={{ border: 0, borderTop: '1px solid #26374f', margin: '12px 0' }} /><Link to="/" style={{ display: 'flex', padding: '10px 14px', color: '#8fa0c0', fontSize: 14 }}>View storefront →</Link></aside>
    <main className="adm-main"><div className="in"><Routes>
      <Route index element={<Dashboard />} /><Route path="orders" element={<AdminOrders />} /><Route path="orders/:id" element={<AdminOrder />} />
      <Route path="books" element={<Books />} /><Route path="categories" element={<Categories />} /><Route path="inventory" element={<Inventory />} />
      <Route path="customers" element={<Customers />} /><Route path="admins" element={<Admins />} /><Route path="reviews" element={<Reviews />} /><Route path="notifications" element={<Notifs />} />
      <Route path="*" element={<Empty icon="compass" title="Not found" />} />
    </Routes></div></main></div>
}
const Head = ({ title, sub, children }) => <div className="row between wrapx gap" style={{ marginBottom: 6 }}><div><h1>{title}</h1>{sub && <p className="muted">{sub}</p>}</div>{children}</div>
const Forbid = () => <Empty icon="lock" title="Not allowed" text="Your role cannot open this page." />
function Guard({ ok, children }) { const { me } = useApp(); return ok(me) ? children : <Forbid /> }

function Dashboard() {
  const { me } = useApp(); const { data, loading, error, reload } = useAsync(() => rpc('admin_stats'), [])
  if (loading) return <Spinner />; if (error) return <ErrorBox error={error} retry={reload} />
  const s = data; const max = Math.max(1, ...s.daily.map((d) => d.orders)); const stMax = Math.max(1, ...Object.values(s.orders_by_status)); const tmax = Math.max(1, ...s.top_books.map((t) => t.qty))
  const order = ['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled']
  return <><Head title="Dashboard" sub={`Welcome back, ${me.name.split(' ')[0]}.`} />
    <div className="stats"><div className="stat"><small>Revenue (confirmed+)</small><b>{egp(s.revenue)}</b></div><div className="stat"><small>Pending orders</small><b>{s.orders_by_status.Pending || 0}</b></div><div className="stat"><small>Books</small><b>{s.books}</b></div><div className="stat"><small>Customers</small><b>{s.customers}</b></div><div className={'stat ' + (s.low_stock ? 'warn' : '')}><small>Low stock (≤5)</small><b>{s.low_stock}</b></div><div className={'stat ' + (s.out_of_stock ? 'bad' : '')}><small>Out of stock</small><b>{s.out_of_stock}</b></div><div className="stat"><small>Archived books</small><b>{s.archived_books}</b></div></div>
    <div className="two-col"><div className="panel"><h3>Orders, last 14 days</h3><div className="bars" style={{ marginBottom: 22 }}>{s.daily.map((d) => <div key={d.day} title={`${d.day}: ${d.orders} orders`} style={{ height: Math.max(3, (d.orders / max) * 100) + '%' }}><small>{new Date(d.day).getDate()}</small></div>)}</div></div>
      <div className="panel"><h3>Orders by status</h3>{order.map((k) => <div className="hbar" key={k}><span>{k}</span><i style={{ width: ((s.orders_by_status[k] || 0) / stMax) * 55 + '%', minWidth: 4 }} /><b>{s.orders_by_status[k] || 0}</b></div>)}</div></div>
    <div className="panel"><h3>Best sellers</h3>{s.top_books.length === 0 ? <p className="muted">No sales yet.</p> : s.top_books.map((t) => <div className="hbar" key={t.title}><span style={{ width: 'min(220px,40%)' }}>{t.title}</span><i style={{ width: (t.qty / tmax) * 40 + '%', minWidth: 4 }} /><b>{t.qty}</b></div>)}</div></>
}

function AdminOrders() {
  return <Guard ok={(m) => can(m, 'OrderAdmin')}><AdminOrdersInner /></Guard>
}
function AdminOrdersInner() {
  const { data, loading, error, reload } = useAsync(() => rpc('admin_orders'), []); const [st, setSt] = useState('All'); const [q, setQ] = useState(''); const nav = useNavigate(); const [pg, setPg] = useState(1)
  const list = useMemo(() => (data || []).filter((o) => (st === 'All' || o.status === st) && (!q || String(o.id) === q.replace('#', '') || o.customer_name.toLowerCase().includes(q.toLowerCase()) || o.customer_email.toLowerCase().includes(q.toLowerCase()))), [data, st, q])
  useEffect(() => setPg(1), [st, q])
  return <><Head title="Orders" sub="Confirm, ship and deliver customer orders." />
    <div className="tabs">{['All', 'Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'].map((s) => <button key={s} className={st === s ? 'on' : ''} onClick={() => setSt(s)}>{s}</button>)}</div>
    <div className="toolbar"><input className="inp" placeholder="Search by order #, name or email" value={q} onChange={(e) => setQ(e.target.value)} /></div>
    {loading ? <Spinner /> : error ? <ErrorBox error={error} retry={reload} /> : list.length === 0 ? <Empty icon="receipt" title="No orders found" /> : <><div className="panel"><div className="tscroll"><table className="tbl"><thead><tr><th>#</th><th>Customer</th><th>Date</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th></tr></thead><tbody>
      {list.slice((pg - 1) * 15, pg * 15).map((o) => <tr key={o.id} style={{ cursor: 'pointer' }} onClick={() => nav(`/admin/orders/${o.id}`)}><td><b>{o.id}</b></td><td>{o.customer_name}<div className="muted" style={{ fontSize: 12 }}>{o.customer_email}</div></td><td>{fdate(o.created_at)}</td><td>{o.items_count}</td><td>{egp(o.subtotal)}</td><td>{o.payment_method === 'COD' ? 'COD' : 'Online (demo)'}<div><StatusPill s={o.payment_status || ''} /></div></td><td><StatusPill s={o.status} />{o.blocked && <div className="errtxt">Blocked</div>}</td></tr>)}</tbody></table></div></div><Pager page={pg} pages={Math.ceil(list.length / 15)} onPage={setPg} /></>}</>
}
function AdminOrder() {
  const { id } = useParams(); const { toast } = useApp(); const { data, loading, error, reload } = useAsync(() => rpc('admin_order', { p_order: Number(id) }), [id]); const [dlg, setDlg] = useState(null); const [cash, setCash] = useState(false); const [busy, setBusy] = useState(false); const [warn, setWarn] = useState('')
  const { me } = useApp()
  if (!can(me, 'OrderAdmin')) return <Forbid />
  if (loading) return <Spinner />; if (error) return <ErrorBox error={error} retry={reload} />
  const { order: o, customer: c, items, payment: p, history, blocked, can_cancel } = data
  const run = async () => { setBusy(true); setWarn('')
    try {
      if (dlg === 'confirm') { const r = await rpc('admin_confirm_order', { p_order: o.id }); if (!r.ok) { setWarn('Not enough stock for: ' + (r.items || []).join(', ') + '. Restock the books or cancel the order.'); setDlg(null); setBusy(false); reload(); return } toast('Order confirmed. Stock deducted.') }
      if (dlg === 'ship') { await rpc('admin_ship_order', { p_order: o.id }); toast('Order marked as shipped') }
      if (dlg === 'deliver') { await rpc('admin_deliver_order', { p_order: o.id, p_cash: cash }); toast('Order marked as delivered') }
      if (dlg === 'cancel') { await rpc('admin_cancel_order', { p_order: o.id }); toast('Order cancelled') }
      setDlg(null); reload()
    } catch (e) { toast(friendly(e), 'err'); setDlg(null); reload() } setBusy(false) }
  const cod = p?.method === 'COD'
  return <><p className="muted"><Link to="/admin/orders">← Orders</Link></p><Head title={`Order #${o.id}`}><StatusPill s={o.status} /></Head>
    {(blocked || warn) && <div className="alert err">{warn || 'Cannot be confirmed right now: the customer account is deactivated or stock is insufficient.'}</div>}
    <div className="panel"><div className="row gap wrapx">{o.status === 'Pending' && <button className="btn" onClick={() => setDlg('confirm')}>Confirm order</button>}{o.status === 'Confirmed' && <button className="btn" onClick={() => setDlg('ship')}>Mark as shipped</button>}{o.status === 'Shipped' && <button className="btn" onClick={() => { setCash(false); setDlg('deliver') }}>Mark as delivered</button>}{can_cancel && <button className="btn ghost" onClick={() => setDlg('cancel')}>Cancel order</button>}{['Delivered', 'Cancelled'].includes(o.status) && <span className="muted">No further actions.</span>}</div></div>
    <div className="two-col"><div className="panel"><h3>Items</h3>{items.map((i) => <div key={i.id} className="row between gap" style={{ padding: '7px 0', borderBottom: '1px solid #f0e8d6' }}><span>{i.quantity} × {i.book_title_snapshot}</span><b>{egp(i.quantity * i.unit_price_snapshot)}</b></div>)}<div className="row between" style={{ paddingTop: 10, fontSize: 18 }}><b>Total</b><b>{egp(o.subtotal)}</b></div></div>
      <div><div className="panel"><h3>Customer</h3><dl className="kv"><dt>Name</dt><dd>{c.name}</dd><dt>Email</dt><dd style={{ wordBreak: 'break-all' }}>{c.email}</dd><dt>Phone</dt><dd>{c.phone}</dd><dt>Account</dt><dd><StatusPill s={c.status} /></dd></dl></div>
        <div className="panel"><h3>Shipping</h3><p><b>{o.ship_recipient_name}</b> · {o.ship_phone}<br />{o.ship_address_line}, {o.ship_city}</p></div>
        <div className="panel"><h3>Payment</h3><dl className="kv"><dt>Method</dt><dd>{cod ? 'Cash on delivery' : 'Online (demo)'}</dd><dt>Status</dt><dd><StatusPill s={p?.status || ''} /></dd>{p?.transaction_reference && <><dt>Reference</dt><dd>{p.transaction_reference}</dd></>}</dl></div></div></div>
    <div className="panel"><h3>History</h3>{history.map((h, i) => <div key={i} className="row between" style={{ padding: '5px 0', fontSize: 14 }}><span>{h.from_status ? h.from_status + ' → ' : ''}<b>{h.to_status}</b></span><span className="muted">{fdt(h.changed_at)}</span></div>)}</div>
    {dlg && dlg !== 'deliver' && <Confirm danger={dlg === 'cancel'} title={{ confirm: 'Confirm this order?', ship: 'Mark as shipped?', cancel: 'Cancel this order?' }[dlg]} text={{ confirm: 'Stock for every book is deducted now. If any book lacks stock, nothing changes.', ship: 'The customer will be notified.', cancel: 'Confirmed or pending orders are cancelled and stock is restored where it was deducted. Online (demo) payments are refunded.' }[dlg]} yes={busy ? '…' : 'Yes'} onNo={() => setDlg(null)} onYes={run} />}
    {dlg === 'deliver' && <Modal title="Mark as delivered" onClose={() => setDlg(null)}>{cod ? <label className="chk"><input type="checkbox" checked={cash} onChange={(e) => setCash(e.target.checked)} /><span>I confirm the cash payment of <b>{egp(o.subtotal)}</b> was collected.</span></label> : <p>The customer will be notified and can then review the books.</p>}<div className="row end gap"><button className="btn ghost" onClick={() => setDlg(null)}>Cancel</button><button className="btn" disabled={busy || (cod && !cash)} onClick={run}>Deliver</button></div></Modal>}</>
}

function Books() { return <Guard ok={(m) => can(m, 'InventoryAdmin')}><BooksInner /></Guard> }
function BooksInner() {
  const { toast } = useApp(); const [q, setQ] = useState(''); const [dq, setDq] = useState(''); const [f, setF] = useState('active'); const [edit, setEdit] = useState(null); const [arch, setArch] = useState(null); const [pg, setPg] = useState(1)
  useEffect(() => { const t = setTimeout(() => { setDq(q); setPg(1) }, 350); return () => clearTimeout(t) }, [q])
  const { data, loading, error, reload } = useAsync(async () => ({ page: await rpc('admin_books_page', { p_q: dq, p_filter: f, p_offset: (pg - 1) * 12, p_limit: 12 }), cats: await rpc('admin_categories') }), [dq, f, pg])
  const list = data?.page?.rows || [], total = data?.page?.total || 0
  return <><Head title="Books" sub="Add, edit, archive and restore books. Books are never deleted."><button className="btn" onClick={() => setEdit({})}>+ Add book</button></Head>
    <div className="toolbar"><input className="inp" placeholder="Search title, author or ISBN" value={q} onChange={(e) => setQ(e.target.value)} /><select className="inp" style={{ maxWidth: 200 }} value={f} onChange={(e) => { setF(e.target.value); setPg(1) }}><option value="active">Active</option><option value="archived">Archived</option><option value="low">Low stock</option><option value="out">Out of stock</option><option value="all">All</option></select></div>
    {loading && !data ? <Spinner /> : error ? <ErrorBox error={error} retry={reload} /> : list.length === 0 ? <Empty title="No books found" /> : <><div className="panel"><div className="tscroll"><table className="tbl"><thead><tr><th></th><th>Title</th><th className="hm">Category</th><th className="hm">Price</th><th>Stock</th><th></th></tr></thead><tbody>
      {list.map((b) => <tr key={b.id}><td><div className="mini"><Cover book={b} w={80} /></div></td><td><b>{b.title}</b><div className="muted" style={{ fontSize: 12 }}>{b.author}</div>{b.is_archived && <span className="pill s-cancelled">Archived</span>}</td><td className="hm">{b.category_name}</td><td className="hm">{egp(b.price)}</td><td><b style={{ color: b.stock_quantity === 0 ? 'var(--err)' : b.stock_quantity <= 5 ? '#b36200' : 'inherit' }}>{b.stock_quantity}</b></td><td className="acts2"><button className="btn sm ghost" onClick={() => setEdit(b)}>Edit</button> <button className="btn sm ghost" onClick={() => setArch(b)}>{b.is_archived ? 'Restore' : 'Archive'}</button></td></tr>)}</tbody></table></div></div><div className="muted" style={{ margin: '8px 2px', fontSize: 13 }}>{total.toLocaleString('en-US')} books</div><Pager page={pg} pages={Math.max(1, Math.ceil(total / 12))} onPage={setPg} /></>}
    {edit && <BookForm book={edit} cats={data.cats} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); reload() }} />}
    {arch && <Confirm title={arch.is_archived ? 'Restore this book?' : 'Archive this book?'} text={arch.is_archived ? 'It will appear in the storefront again.' : 'It will disappear from the storefront and from carts. Order history is kept. You can restore it any time.'} onNo={() => setArch(null)} onYes={async () => { try { await rpc('admin_set_archived', { p_id: arch.id, p_archived: !arch.is_archived }); toast(arch.is_archived ? 'Book restored' : 'Book archived'); setArch(null); reload() } catch (e) { toast(friendly(e), 'err'); setArch(null) } }} />}</>
}
function BookForm({ book, cats, onClose, onSaved }) {
  const { toast } = useApp(); const isNew = !book.id
  const [f, setF] = useState({ title: book.title || '', author: book.author || '', description: book.description || '', cover_image: book.cover_image || '', category_id: book.category_id || '', price: book.price ?? '', stock_quantity: isNew ? '' : book.stock_quantity, isbn: book.isbn || '', publication_date: book.publication_date || '' })
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const go = async (e) => { e.preventDefault(); setErr(''); setBusy(true); try { const p = { ...f, id: book.id || null }; if (!isNew) delete p.stock_quantity; await rpc('admin_save_book', { p }); toast(isNew ? 'Book added' : 'Book updated'); onSaved() } catch (x) { setErr(friendly(x)); setBusy(false) } }
  return <Modal wide title={isNew ? 'Add a book' : 'Edit book'} onClose={onClose}><form onSubmit={go}>{err && <div className="alert err">{err}</div>}
    <Field label="Title *"><input value={f.title} onChange={set('title')} /></Field><Field label="Author *"><input value={f.author} onChange={set('author')} /></Field>
    <Field label="Category *"><select value={f.category_id} onChange={set('category_id')}><option value="">Choose…</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
    <div className="row gap wrapx"><div style={{ flex: 1, minWidth: 130 }}><Field label="Price (EGP) *"><input inputMode="decimal" value={f.price} onChange={set('price')} /></Field></div>{isNew ? <div style={{ flex: 1, minWidth: 130 }}><Field label="Initial stock *"><input inputMode="numeric" value={f.stock_quantity} onChange={set('stock_quantity')} /></Field></div> : <div style={{ flex: 1, minWidth: 130 }}><Field label="Stock" hint="Change stock on the Inventory page"><input value={book.stock_quantity} disabled /></Field></div>}</div>
    <div className="row gap wrapx"><div style={{ flex: 1, minWidth: 130 }}><Field label="ISBN"><input value={f.isbn} onChange={set('isbn')} /></Field></div><div style={{ flex: 1, minWidth: 130 }}><Field label="Publication date"><input type="date" value={f.publication_date} onChange={set('publication_date')} /></Field></div></div>
    <Field label="Cover image URL" hint="Paste an image link, or leave empty for an automatic generated cover"><input value={f.cover_image} onChange={set('cover_image')} placeholder="https://…" /></Field>
    <Field label="Description"><textarea rows="4" value={f.description} onChange={set('description')} /></Field>
    <div className="row gap end"><button type="button" className="btn ghost" onClick={onClose}>Cancel</button><button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button></div></form></Modal>
}

function Categories() { return <Guard ok={(m) => can(m, 'InventoryAdmin')}><CategoriesInner /></Guard> }
function CategoriesInner() {
  const { toast } = useApp(); const { data, loading, error, reload } = useAsync(() => rpc('admin_categories'), []); const [edit, setEdit] = useState(null); const [name, setName] = useState(''); const [del, setDel] = useState(null)
  const save = async (e) => { e.preventDefault(); try { await rpc('admin_category_save', { p_id: edit.id || null, p_name: name }); toast('Category saved'); setEdit(null); reload() } catch (x) { toast(friendly(x), 'err') } }
  return <><Head title="Categories" sub="Every book belongs to one category."><button className="btn" onClick={() => { setName(''); setEdit({}) }}>+ Add category</button></Head>
    {loading ? <Spinner /> : error ? <ErrorBox error={error} retry={reload} /> : <div className="panel"><table className="tbl"><thead><tr><th>Name</th><th>Books</th><th></th></tr></thead><tbody>{data.map((c) => <tr key={c.id}><td><b>{c.name}</b></td><td>{c.book_count}</td><td style={{ whiteSpace: 'nowrap' }}><button className="btn sm ghost" onClick={() => { setName(c.name); setEdit(c) }}>Rename</button> <button className="btn sm ghost" onClick={() => setDel(c)}>Delete</button></td></tr>)}</tbody></table></div>}
    {edit && <Modal title={edit.id ? 'Rename category' : 'New category'} onClose={() => setEdit(null)}><form onSubmit={save}><Field label="Name"><input autoFocus value={name} onChange={(e) => setName(e.target.value)} /></Field><div className="row gap end"><button type="button" className="btn ghost" onClick={() => setEdit(null)}>Cancel</button><button className="btn">Save</button></div></form></Modal>}
    {del && <Confirm danger title="Delete category?" text={del.book_count > 0 ? `“${del.name}” still has ${del.book_count} book(s) and cannot be deleted.` : `Delete “${del.name}”?`} onNo={() => setDel(null)} onYes={async () => { try { await rpc('admin_category_delete', { p_id: del.id }); toast('Category deleted'); setDel(null); reload() } catch (x) { toast(friendly(x), 'err'); setDel(null) } }} />}</>
}

function Inventory() { return <Guard ok={(m) => can(m, 'InventoryAdmin')}><InventoryInner /></Guard> }
function InventoryInner() {
  const { toast } = useApp(); const [f, setF] = useState('low'); const [q, setQ] = useState(''); const [dq, setDq] = useState(''); const [pg, setPg] = useState(1); const [edit, setEdit] = useState(null); const [val, setVal] = useState('')
  useEffect(() => { const t = setTimeout(() => { setDq(q); setPg(1) }, 350); return () => clearTimeout(t) }, [q])
  const { data, loading, error, reload } = useAsync(() => rpc('admin_books_page', { p_q: dq, p_filter: f === 'low' ? 'low' : f, p_offset: (pg - 1) * 20, p_limit: 20 }), [dq, f, pg])
  const list = data?.rows || [], total = data?.total || 0
  const save = async (e) => { e.preventDefault(); if (!/^\d+$/.test(val)) return toast('Stock must be a whole number, zero or more', 'err'); try { await rpc('admin_adjust_stock', { p_id: edit.id, p_new: Number(val) }); toast('Stock updated'); setEdit(null); reload() } catch (x) { toast(friendly(x), 'err') } }
  return <><Head title="Inventory" sub="Exact stock levels. Shoppers only see In stock or Out of stock." />
    <div className="tabs">{[['low', 'Low (≤5)'], ['out', 'Out of stock'], ['all', 'All']].map(([k, l]) => <button key={k} className={f === k ? 'on' : ''} onClick={() => { setF(k); setPg(1) }}>{l}</button>)}</div>
    <div className="toolbar"><input className="inp" placeholder="Search title or author" value={q} onChange={(e) => setQ(e.target.value)} /></div>
    {loading && !data ? <Spinner /> : error ? <ErrorBox error={error} retry={reload} /> : list.length === 0 ? <Empty icon="check" title="Nothing here" text="No books match this filter." /> : <div className="panel"><div className="tscroll"><table className="tbl"><thead><tr><th>Book</th><th>Stock</th><th></th></tr></thead><tbody>{list.map((b) => <tr key={b.id}><td><b>{b.title}</b><div className="muted" style={{ fontSize: 12 }}>{b.author}</div></td><td><span className={'pill ' + (b.stock_quantity === 0 ? 's-cancelled' : b.stock_quantity <= 5 ? 's-pending' : 's-delivered')}>{b.stock_quantity}</span></td><td><button className="btn sm" onClick={() => { setVal(String(b.stock_quantity)); setEdit(b) }}>Adjust</button></td></tr>)}</tbody></table></div></div>}
    {total > 20 && <Pager page={pg} pages={Math.ceil(total / 20)} onPage={setPg} />}
    {edit && <Modal title="Adjust stock" onClose={() => setEdit(null)}><form onSubmit={save}><p style={{ marginBottom: 10 }}><b>{edit.title}</b><br /><span className="muted">Current stock: {edit.stock_quantity}</span></p><Field label="New stock quantity"><input autoFocus inputMode="numeric" value={val} onChange={(e) => setVal(e.target.value)} /></Field><div className="row gap end"><button type="button" className="btn ghost" onClick={() => setEdit(null)}>Cancel</button><button className="btn">Save</button></div></form></Modal>}</>
}

function Customers() {
  const { me, toast } = useApp(); const { data, loading, error, reload } = useAsync(() => rpc('admin_customers'), []); const [q, setQ] = useState(''); const [t, setT] = useState(null)
  const list = (data || []).filter((c) => !q || (c.name + c.email + c.phone).toLowerCase().includes(q.toLowerCase())); const sa = me.role === 'SuperAdmin'
  return <><Head title="Customers" sub={sa ? 'You can activate or deactivate accounts.' : 'Read only. Only a Super Admin can change account status.'} />
    <div className="toolbar"><input className="inp" placeholder="Search name, email or phone" value={q} onChange={(e) => setQ(e.target.value)} /></div>
    {loading ? <Spinner /> : error ? <ErrorBox error={error} retry={reload} /> : <div className="panel"><div className="tscroll"><table className="tbl"><thead><tr><th>Customer</th><th>Phone</th><th>Joined</th><th>Orders</th><th>Status</th>{sa && <th></th>}</tr></thead><tbody>{list.map((c) => <tr key={c.id}><td><b>{c.name}</b><div className="muted" style={{ fontSize: 12 }}>{c.email}</div></td><td>{c.phone}</td><td>{fdate(c.registration_date)}</td><td>{c.order_count}</td><td><StatusPill s={c.account_status} /></td>{sa && <td><button className="btn sm ghost" onClick={() => setT(c)}>{c.account_status === 'Active' ? 'Deactivate' : 'Activate'}</button></td>}</tr>)}</tbody></table></div></div>}
    {t && <Confirm danger={t.account_status === 'Active'} title={`${t.account_status === 'Active' ? 'Deactivate' : 'Activate'} ${t.name}?`} text={t.account_status === 'Active' ? 'They will be signed out and blocked from using the store. Existing orders stay.' : 'They can use the store again.'} onNo={() => setT(null)} onYes={async () => { try { await rpc('admin_set_customer_status', { p_id: t.id, p_status: t.account_status === 'Active' ? 'Deactivated' : 'Active' }); toast('Customer updated'); setT(null); reload() } catch (x) { toast(friendly(x), 'err'); setT(null) } }} />}</>
}

function Admins() { return <Guard ok={(m) => m.role === 'SuperAdmin'}><AdminsInner /></Guard> }
function AdminsInner() {
  const { me, toast } = useApp(); const { data, loading, error, reload } = useAsync(() => rpc('admin_list'), []); const [edit, setEdit] = useState(null); const [t, setT] = useState(null)
  return <><Head title="Admins" sub="Staff accounts and roles."><button className="btn" onClick={() => setEdit({})}>+ Add admin</button></Head>
    {loading ? <Spinner /> : error ? <ErrorBox error={error} retry={reload} /> : <div className="panel"><div className="tscroll"><table className="tbl"><thead><tr><th>Admin</th><th>Role</th><th>Status</th><th></th></tr></thead><tbody>{data.map((a) => <tr key={a.id}><td><b>{a.name}</b><div className="muted" style={{ fontSize: 12 }}>{a.email}</div></td><td>{ROLE_LABEL[a.role]}</td><td><StatusPill s={a.status} /></td><td style={{ whiteSpace: 'nowrap' }}><button className="btn sm ghost" onClick={() => setEdit(a)}>Edit</button> {a.id !== me.id && <button className="btn sm ghost" onClick={() => setT(a)}>{a.status === 'Active' ? 'Deactivate' : 'Activate'}</button>}</td></tr>)}</tbody></table></div></div>}
    {edit && <AdminForm a={edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); reload() }} />}
    {t && <Confirm danger={t.status === 'Active'} title={`${t.status === 'Active' ? 'Deactivate' : 'Activate'} ${t.name}?`} text="This changes whether they can sign in to the admin panel." onNo={() => setT(null)} onYes={async () => { try { await rpc('admin_set_status', { p_id: t.id, p_status: t.status === 'Active' ? 'Deactivated' : 'Active' }); toast('Admin updated'); setT(null); reload() } catch (x) { toast(friendly(x), 'err'); setT(null) } }} />}</>
}
function AdminForm({ a, onClose, onSaved }) {
  const { toast } = useApp(); const isNew = !a.id; const [f, setF] = useState({ name: a.name || '', email: a.email || '', role: a.role || 'OrderAdmin', password: '' }); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const go = async (e) => { e.preventDefault(); setErr(''); setBusy(true); try { if (isNew) await rpc('admin_create', { p_name: f.name, p_email: f.email, p_password: f.password, p_role: f.role }); else await rpc('admin_update', { p_id: a.id, p_name: f.name, p_email: f.email, p_role: f.role }); toast('Admin saved'); onSaved() } catch (x) { setErr(friendly(x)); setBusy(false) } }
  return <Modal title={isNew ? 'Add admin' : 'Edit admin'} onClose={onClose}><form onSubmit={go}>{err && <div className="alert err">{err}</div>}<Field label="Name"><input value={f.name} onChange={set('name')} /></Field><Field label="Email"><input type="email" value={f.email} onChange={set('email')} /></Field><Field label="Role"><select value={f.role} onChange={set('role')}><option value="SuperAdmin">Super Admin</option><option value="InventoryAdmin">Inventory Admin</option><option value="OrderAdmin">Order Admin</option></select></Field>{isNew && <Field label="Initial password" hint="At least 8 characters, one letter and one digit"><input type="text" value={f.password} onChange={set('password')} /></Field>}<div className="row gap end"><button type="button" className="btn ghost" onClick={onClose}>Cancel</button><button className="btn" disabled={busy}>Save</button></div></form></Modal>
}

function Reviews() { return <Guard ok={(m) => m.role === 'SuperAdmin'}><ReviewsInner /></Guard> }
function ReviewsInner() {
  const { toast } = useApp(); const { data, loading, error, reload } = useAsync(() => rpc('admin_reviews'), []); const [f, setF] = useState('all')
  const list = (data || []).filter((r) => f === 'all' || (f === 'hidden') === r.is_hidden)
  const flip = async (r) => { try { await rpc('admin_hide_review', { p_id: r.id, p_hide: !r.is_hidden }); toast(r.is_hidden ? 'Review is visible again' : 'Review hidden'); reload() } catch (x) { toast(friendly(x), 'err') } }
  return <><Head title="Review moderation" sub="Hide inappropriate reviews. Hidden reviews disappear from the storefront and ratings." />
    <div className="tabs">{[['all', 'All'], ['visible', 'Visible'], ['hidden', 'Hidden']].map(([k, l]) => <button key={k} className={f === k ? 'on' : ''} onClick={() => { setF(k); setPg(1) }}>{l}</button>)}</div>
    {loading ? <Spinner /> : error ? <ErrorBox error={error} retry={reload} /> : list.length === 0 ? <Empty icon="chat" title="No reviews" /> : list.map((r) => <div className="panel" key={r.id}><div className="row between wrapx gap"><div><b>{r.book_title}</b><div className="muted" style={{ fontSize: 13 }}>by {r.customer_name} · {fdate(r.created_at)}</div></div><div className="row gap"><span className="stars"><span className="on">{'★'.repeat(r.rating)}</span>{'★'.repeat(5 - r.rating)}</span>{r.is_hidden && <span className="pill s-cancelled">Hidden</span>}</div></div>{r.comment && <p style={{ margin: '8px 0' }}>{r.comment}</p>}<button className="btn sm ghost" onClick={() => flip(r)}>{r.is_hidden ? 'Unhide' : 'Hide review'}</button></div>)}</>
}
function Notifs() {
  const { unread, refreshNotifs } = useApp()
  return <><Head title="Notifications" sub="Orders, stock alerts and system events.">{unread > 0 && <button className="btn ghost sm" onClick={async () => { await rpc('notif_mark_all'); refreshNotifs() }}>Mark all as read</button>}</Head><div className="panel" style={{ padding: 0 }}><NotifList /></div></>
}
