import React, { useState, useEffect } from 'react'
import { Link, useNavigate, useLocation, Navigate } from 'react-router-dom'
import { useApp } from '../store.jsx'
import { Logo, Field, Spinner, Empty, ErrorBox, useAsync, BookCard, Cover, StockTag, Modal, Confirm } from '../components.jsx'
import { rpc, sel, sb, friendly, pwOk, egp } from '../lib.js'

const DEMO = [['customer@arcbooks.demo', 'uykIPD8PKrhSg']]
export function RequireCustomer({ children }) {
  const { me } = useApp(); const loc = useLocation()
  if (me === undefined) return <Spinner />
  if (!me) return <Navigate to="/login" state={{ from: loc.pathname }} replace />
  if (me.kind !== 'customer') return <div className="wrap"><Empty icon="shield" title="Customer area" text="You are signed in as an admin. Admin accounts cannot shop."><Link className="btn" to="/admin">Go to admin</Link></Empty></div>
  return children
}
function AuthShell({ title, sub, children }) { return <div className="auth"><div className="auth-card"><Logo size={40} /><h1>{title}</h1><p className="sub">{sub}</p>{children}</div></div> }

export function Login() {
  const { login, me } = useApp(); const nav = useNavigate(); const loc = useLocation()
  const [email, setEmail] = useState(''); const [pw, setPw] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false)
  useEffect(() => { if (me?.kind === 'customer') nav(loc.state?.from || '/', { replace: true }) }, [me])
  const go = async (e) => { e.preventDefault(); setErr(''); setBusy(true); try { await login(email, pw, 'customer'); nav(loc.state?.from || '/', { replace: true }) } catch (x) { setErr(friendly(x)); setBusy(false) } }
  return <AuthShell title="Welcome back" sub="Sign in to see your cart, orders and wishlist.">
    <form onSubmit={go}>{err && <div className="alert err">{err}</div>}
      <Field label="Email"><input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
      <Field label="Password"><input type="password" required autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
      <button className="btn block lg" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button></form>
    <p style={{ marginTop: 14, fontSize: 14 }}><Link to="/forgot" style={{ color: 'var(--amber)', fontWeight: 700 }}>Forgot password?</Link> · New here? <Link to="/register" style={{ color: 'var(--amber)', fontWeight: 700 }}>Create an account</Link></p>
    <div className="creds">Demo customer account:<br /><button onClick={() => { setEmail(DEMO[0][0]); setPw(DEMO[0][1]) }}>Fill demo login ({DEMO[0][0]})</button></div>
  </AuthShell>
}
export function Register() {
  const { register } = useApp(); const nav = useNavigate()
  const [f, setF] = useState({ name: '', phone: '', email: '', password: '', confirm: '' }); const [err, setErr] = useState({}); const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const go = async (e) => {
    e.preventDefault(); const er = {}
    if (!f.name.trim()) er.name = 'Name is required'; if (!f.phone.trim()) er.phone = 'Phone is required'
    if (!/^\S+@\S+\.\S+$/.test(f.email)) er.email = 'Enter a valid email'; if (!pwOk(f.password)) er.password = 'At least 8 characters, with a letter and a digit'
    if (f.password !== f.confirm) er.confirm = 'Passwords do not match'
    setErr(er); if (Object.keys(er).length) return
    setBusy(true); try { await register(f); nav('/', { replace: true }) } catch (x) { setErr({ form: friendly(x) }); setBusy(false) }
  }
  return <AuthShell title="Create your account" sub="It takes less than a minute.">
    <form onSubmit={go} noValidate>{err.form && <div className="alert err">{err.form}</div>}
      <Field label="Full name" error={err.name}><input autoComplete="name" value={f.name} onChange={set('name')} /></Field>
      <Field label="Phone" error={err.phone}><input type="tel" autoComplete="tel" value={f.phone} onChange={set('phone')} /></Field>
      <Field label="Email" error={err.email}><input type="email" autoComplete="email" value={f.email} onChange={set('email')} /></Field>
      <Field label="Password" error={err.password} hint="At least 8 characters, one letter and one digit"><input type="password" autoComplete="new-password" value={f.password} onChange={set('password')} /></Field>
      <Field label="Confirm password" error={err.confirm}><input type="password" autoComplete="new-password" value={f.confirm} onChange={set('confirm')} /></Field>
      <button className="btn block lg" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button></form>
    <p style={{ marginTop: 14, fontSize: 14 }}>Already registered? <Link to="/login" style={{ color: 'var(--amber)', fontWeight: 700 }}>Sign in</Link></p>
  </AuthShell>
}
export function Forgot() {
  const [email, setEmail] = useState(''); const [res, setRes] = useState(null); const [busy, setBusy] = useState(false); const [err, setErr] = useState('')
  const go = async (e) => { e.preventDefault(); setErr(''); setBusy(true); try { setRes(await rpc('request_password_reset', { p_email: email })) } catch (x) { setErr(friendly(x)) } setBusy(false) }
  return <AuthShell title="Reset password" sub="Enter your account email. This demo shows the reset token on screen instead of sending an email.">
    <form onSubmit={go}>{err && <div className="alert err">{err}</div>}<Field label="Email"><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field><button className="btn block lg" disabled={busy}>Get reset token</button></form>
    {res && (res.token ? <div className="demo-panel"><span className="demo-tag">DEMO ONLY</span><p style={{ marginTop: 6 }}>No email is sent in this demo. Your one-time token (valid 15 minutes):</p><code>{res.token}</code><Link className="btn sm" to={`/reset?token=${res.token}`}>Use this token</Link></div> : <div className="alert info" style={{ marginTop: 14 }}>If that email is registered, a reset token would be issued.</div>)}
    <p style={{ marginTop: 14, fontSize: 14 }}><Link to="/login" style={{ color: 'var(--amber)', fontWeight: 700 }}>Back to sign in</Link></p>
  </AuthShell>
}
export function Reset() {
  const nav = useNavigate(); const { toast } = useApp()
  const [token, setToken] = useState(new URLSearchParams(window.location.hash.split('?')[1] || '').get('token') || ''); const [pw, setPw] = useState(''); const [pw2, setPw2] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false)
  const go = async (e) => { e.preventDefault(); setErr(''); if (!pwOk(pw)) return setErr('Password needs at least 8 characters, with a letter and a digit.'); if (pw !== pw2) return setErr('Passwords do not match.'); setBusy(true); try { await rpc('reset_password', { p_token: token.trim(), p_new: pw }); toast('Password changed. Please sign in.'); nav('/login') } catch (x) { setErr(friendly(x)); setBusy(false) } }
  return <AuthShell title="Choose a new password" sub="Paste your token and pick a new password.">
    <form onSubmit={go}>{err && <div className="alert err">{err}</div>}<Field label="Reset token"><input required value={token} onChange={(e) => setToken(e.target.value)} /></Field><Field label="New password" hint="At least 8 characters, one letter and one digit"><input type="password" required value={pw} onChange={(e) => setPw(e.target.value)} /></Field><Field label="Confirm new password"><input type="password" required value={pw2} onChange={(e) => setPw2(e.target.value)} /></Field><button className="btn block lg" disabled={busy}>Change password</button></form>
  </AuthShell>
}

export function AccountPage() {
  const { me, setProfile, toast, logout } = useApp(); const [tab, setTab] = useState('profile')
  const nav = useNavigate()
  return <div className="wrap"><div className="page-h"><h1>My account</h1><p className="muted">{me.email}</p></div>
    <div className="tabs">{[['profile', 'Profile'], ['password', 'Password'], ['addresses', 'Addresses']].map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>
    <div style={{ maxWidth: 640 }}>{tab === 'profile' && <Profile />}{tab === 'password' && <Password />}{tab === 'addresses' && <Addresses />}</div>
    <div style={{ marginTop: 24 }}><button className="btn ghost" onClick={async () => { await logout(); nav('/') }}>Sign out</button></div></div>
}
function Profile() {
  const { me, setProfile, toast } = useApp(); const [name, setName] = useState(me.name); const [phone, setPhone] = useState(me.phone); const [busy, setBusy] = useState(false); const [err, setErr] = useState('')
  const save = async (e) => { e.preventDefault(); setErr(''); if (!name.trim() || !phone.trim()) return setErr('Name and phone are required.'); setBusy(true); try { await rpc('update_profile', { p_name: name.trim(), p_phone: phone.trim() }); setProfile({ name: name.trim(), phone: phone.trim() }); toast('Profile updated') } catch (x) { setErr(friendly(x)) } setBusy(false) }
  return <form className="card" onSubmit={save}><h3>Profile</h3>{err && <div className="alert err">{err}</div>}<Field label="Email" hint="Email cannot be changed"><input value={me.email} disabled /></Field><Field label="Full name"><input value={name} onChange={(e) => setName(e.target.value)} /></Field><Field label="Phone"><input value={phone} onChange={(e) => setPhone(e.target.value)} /></Field><button className="btn" disabled={busy}>Save changes</button></form>
}
function Password() {
  const { toast } = useApp(); const [cur, setCur] = useState(''); const [pw, setPw] = useState(''); const [pw2, setPw2] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false)
  const go = async (e) => { e.preventDefault(); setErr(''); if (!pwOk(pw)) return setErr('New password needs at least 8 characters, with a letter and a digit.'); if (pw !== pw2) return setErr('Passwords do not match.'); setBusy(true); try { await rpc('change_password', { p_current: cur, p_new: pw }); toast('Password changed'); setCur(''); setPw(''); setPw2('') } catch (x) { setErr(friendly(x)) } setBusy(false) }
  return <form className="card" onSubmit={go}><h3>Change password</h3>{err && <div className="alert err">{err}</div>}<Field label="Current password"><input type="password" value={cur} onChange={(e) => setCur(e.target.value)} required /></Field><Field label="New password" hint="At least 8 characters, one letter and one digit"><input type="password" value={pw} onChange={(e) => setPw(e.target.value)} required /></Field><Field label="Confirm new password"><input type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} required /></Field><button className="btn" disabled={busy}>Update password</button></form>
}
export function AddressForm({ init, onDone, onCancel }) {
  const { toast } = useApp(); const [f, setF] = useState(init || { recipient_name: '', phone: '', address_line: '', city: '' }); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const go = async (e) => { e.preventDefault(); e.stopPropagation(); setErr(''); if (!f.recipient_name.trim() || !f.phone.trim() || !f.address_line.trim() || !f.city.trim()) return setErr('All fields are required.'); setBusy(true)
    try { const id = await rpc('address_save', { p_id: init?.id || null, p_name: f.recipient_name.trim(), p_phone: f.phone.trim(), p_line: f.address_line.trim(), p_city: f.city.trim() }); toast('Address saved'); onDone(id) } catch (x) { setErr(friendly(x)); setBusy(false) } }
  return <form onSubmit={go}>{err && <div className="alert err">{err}</div>}<Field label="Recipient name"><input value={f.recipient_name} onChange={set('recipient_name')} /></Field><Field label="Phone"><input type="tel" value={f.phone} onChange={set('phone')} /></Field><Field label="Address"><input value={f.address_line} onChange={set('address_line')} placeholder="Street, building, apartment" /></Field><Field label="City"><input value={f.city} onChange={set('city')} /></Field><div className="row gap end"><button type="button" className="btn ghost" onClick={onCancel}>Cancel</button><button className="btn" disabled={busy}>Save address</button></div></form>
}
function Addresses() {
  const { toast } = useApp(); const { data, loading, error, reload } = useAsync(() => sel(sb.from('addresses').select('*').order('id')), [])
  const [edit, setEdit] = useState(null); const [del, setDel] = useState(null)
  if (loading) return <Spinner />; if (error) return <ErrorBox error={error} retry={reload} />
  return <div className="card"><div className="row between"><h3 style={{ margin: 0 }}>Delivery addresses</h3><button className="btn sm" onClick={() => setEdit({})}>+ Add</button></div>
    {data.length === 0 ? <Empty icon="pin" title="No addresses yet" text="Add one to check out faster." /> : data.map((a) => <div key={a.id} className="otab" style={{ marginTop: 12 }}><b>{a.recipient_name}</b> · {a.phone}<div className="muted">{a.address_line}, {a.city}</div><div className="row gap" style={{ marginTop: 8 }}><button className="btn sm ghost" onClick={() => setEdit(a)}>Edit</button><button className="linkbtn" onClick={() => setDel(a)}>Delete</button></div></div>)}
    {edit && <Modal title={edit.id ? 'Edit address' : 'New address'} onClose={() => setEdit(null)}><AddressForm init={edit.id ? edit : null} onDone={() => { setEdit(null); reload() }} onCancel={() => setEdit(null)} /></Modal>}
    {del && <Confirm danger title="Delete address?" text={`${del.address_line}, ${del.city}`} yes="Delete" onNo={() => setDel(null)} onYes={async () => { try { await rpc('address_delete', { p_id: del.id }); toast('Address deleted'); setDel(null); reload() } catch (x) { toast(friendly(x), 'err') } }} />}
  </div>
}

export function Wishlist() {
  const { wish, refreshWish } = useApp(); const { data, loading, error, reload } = useAsync(() => rpc('get_wishlist'), [wish.length])
  return <div className="wrap"><div className="page-h"><h1>My wishlist</h1></div>
    {loading ? <Spinner /> : error ? <ErrorBox error={error} retry={reload} /> : data.length === 0 ? <Empty icon="heart" title="Your wishlist is empty" text="Tap the heart on any book to save it here."><Link className="btn" to="/books">Browse books</Link></Empty> :
      <WishGrid items={data} />}</div>
}
function WishGrid({ items }) {
  const { addToCart, toggleWish } = useApp()
  return <div className="grid">{items.map((b) => { const bk = { ...b, id: b.book_id }; return <div key={b.book_id} className="bcard"><Link to={`/book/${b.book_id}`} className="bcard-img"><Cover book={bk} w={320} /></Link><div className="bcard-body"><h3>{b.title}</h3><p>{b.author}</p><StockTag in_stock={b.in_stock} />{b.archived && <small className="muted">No longer available</small>}<div className="bcard-foot"><b>{egp(b.price)}</b><div className="row gap"><button className="btn sm" disabled={!b.in_stock || b.archived} onClick={() => addToCart(bk)}>Add</button><button className="btn sm ghost" onClick={() => toggleWish(b.book_id)}>Remove</button></div></div></div></div> })}</div>
}
