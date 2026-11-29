import React, { lazy, Suspense, useEffect, useState } from 'react'
import { Routes, Route, Link, NavLink, useNavigate, useLocation, Navigate } from 'react-router-dom'
import { useApp } from './store.jsx'
import { Logo, Spinner, Empty } from './components.jsx'
import { Home, Catalog, BookPage } from './pages/Shop.jsx'
import { Login, Register, Forgot, Reset, AccountPage, Wishlist, RequireCustomer } from './pages/Account.jsx'
import { Cart, Checkout, Orders, OrderDetail, NotificationsPage, NotifList } from './pages/Buy.jsx'
import { rpc } from './lib.js'
const Admin = lazy(() => import('./admin/Admin.jsx'))

function Header() {
  const { me, cartCount, unread, notifs, refreshNotifs, logout } = useApp(); const nav = useNavigate(); const loc = useLocation()
  const [open, setOpen] = useState(false); const [bell, setBell] = useState(false); const [q, setQ] = useState('')
  useEffect(() => { setOpen(false); setBell(false) }, [loc.pathname])
  const search = (e) => { e.preventDefault(); nav(`/books?q=${encodeURIComponent(q)}`); setOpen(false) }
  const customer = me?.kind === 'customer'
  return <header className="hdr"><div className="wrap">
    <Link to="/" aria-label="ARC home"><Logo size={36} /></Link>
    <nav className="nav"><NavLink to="/" end>Home</NavLink><NavLink to="/books">Books</NavLink>{customer && <NavLink to="/wishlist">Wishlist</NavLink>}{customer && <NavLink to="/orders">Orders</NavLink>}</nav>
    <div className="hsp" />
    <div className="hsearch"><form onSubmit={search}><input placeholder="Search books or authors" value={q} onChange={(e) => setQ(e.target.value)} /></form></div>
    {me && <div style={{ position: 'relative' }}><button className="ibtn" aria-label="Notifications" onClick={() => { setBell(!bell); if (!bell) refreshNotifs() }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.700 21a2 2 0 0 1-3.400 0" /></svg>{unread > 0 && <span className="badge">{unread > 9 ? '9+' : unread}</span>}</button>
      {bell && <div className="dd"><div className="dd-h"><span>Notifications</span><Link to="/notifications" style={{ color: 'var(--amber)', fontSize: 13 }}>View all</Link></div><div className="dd-list"><NotifList onGo={() => setBell(false)} /></div></div>}</div>}
    {me?.kind !== 'admin' && <Link to="/cart" className="ibtn" aria-label="Cart"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 6h15l-1.500 9h-12zM6 6 5 2H2M9 20a1 1 0 1 0 0 .01M18 20a1 1 0 1 0 0 .01" /></svg>{cartCount > 0 && <span className="badge">{cartCount}</span>}</Link>}
    <div className="nav" style={{ margin: 0 }}>{me ? <NavLink to={me.kind === 'admin' ? '/admin' : '/account'}>{me.name.split(' ')[0]}</NavLink> : <NavLink to="/login">Sign in</NavLink>}{!me && <Link className="btn sm" to="/register">Join</Link>}</div>
    <button className="ibtn menu-btn" aria-label="Menu" onClick={() => setOpen(!open)}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">{open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}</svg></button>
  </div>
    {open && <div className="drawer"><form onSubmit={search}><input placeholder="Search books or authors" value={q} onChange={(e) => setQ(e.target.value)} /><button className="btn">Go</button></form>
      <Link to="/">Home</Link><Link to="/books">Books</Link>{customer && <><Link to="/wishlist">Wishlist</Link><Link to="/orders">My orders</Link><Link to="/account">My account</Link></>}{me?.kind === 'admin' && <Link to="/admin">Admin panel</Link>}
      {me ? <button className="lk" onClick={async () => { await logout(); nav('/') }}>Sign out</button> : <><Link to="/login">Sign in</Link><Link to="/register">Create account</Link></>}</div>}
  </header>
}
function Footer() {
  const { me } = useApp()
  return <footer className="foot"><div className="wrap"><div><Logo size={34} /><p style={{ marginTop: 12, maxWidth: 360 }}>A modern online bookstore. Browse, order and pay on delivery. Payments in this demo are simulated.</p></div><div><h4>Shop</h4><Link to="/books">All books</Link><Link to="/wishlist">Wishlist</Link><Link to="/orders">My orders</Link></div><div><h4>Account</h4>{me ? <Link to={me.kind === 'admin' ? '/admin' : '/account'}>My account</Link> : <><Link to="/login">Sign in</Link><Link to="/register">Create account</Link></>}<Link to="/admin/login">Staff login</Link></div></div></footer>
}
function Toasts() { const { toasts } = useApp(); return <div className="toasts">{toasts.map((t) => <div key={t.id} className={'toast ' + t.kind}>{t.msg}</div>)}</div> }
function Shell({ children }) { return <><Header />{children}<Footer /></> }

export default function App() {
  const { me } = useApp(); const loc = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [loc.pathname])
  if (me === undefined) return <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#0d1b2e' }}><Logo size={56} /></div>
  const isAdmin = loc.pathname.startsWith('/admin')
  return <>
    {isAdmin ? <Suspense fallback={<Spinner />}><Routes><Route path="/admin/*" element={<Admin />} /></Routes></Suspense> :
      <Shell><div style={{ minHeight: '60vh' }}><Routes>
        <Route path="/" element={<Home />} /><Route path="/books" element={<Catalog />} /><Route path="/book/:id" element={<BookPage />} />
        <Route path="/cart" element={<Cart />} /><Route path="/login" element={<Login />} /><Route path="/register" element={<Register />} /><Route path="/forgot" element={<Forgot />} /><Route path="/reset" element={<Reset />} />
        <Route path="/account" element={<RequireCustomer><AccountPage /></RequireCustomer>} /><Route path="/wishlist" element={<RequireCustomer><Wishlist /></RequireCustomer>} />
        <Route path="/checkout" element={<RequireCustomer><Checkout /></RequireCustomer>} /><Route path="/orders" element={<RequireCustomer><Orders /></RequireCustomer>} /><Route path="/orders/:id" element={<RequireCustomer><OrderDetail /></RequireCustomer>} />
        <Route path="/notifications" element={<RequireCustomer><NotificationsPage /></RequireCustomer>} />
        <Route path="*" element={<div className="wrap"><Empty icon="compass" title="Page not found"><Link className="btn" to="/">Go home</Link></Empty></div>} />
      </Routes></div></Shell>}
    <Toasts />
  </>
}
