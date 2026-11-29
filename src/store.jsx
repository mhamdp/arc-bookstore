import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react'
import { sb, rpc, sel, friendly } from './lib.js'
const Ctx = createContext(null)
export const useApp = () => useContext(Ctx)
const LS = 'arc-cart-v1'
const loadLocal = () => { try { return JSON.parse(localStorage.getItem(LS) || '[]') } catch { return [] } }

export function AppProvider({ children }) {
  const [me, setMe] = useState(undefined) // undefined loading, null signed out
  const [cart, setCart] = useState(loadLocal())
  const [wish, setWish] = useState([])
  const [notifs, setNotifs] = useState([])
  const [toasts, setToasts] = useState([])
  const meRef = useRef(null); meRef.current = me

  const toast = useCallback((msg, kind = 'ok') => {
    const id = Math.random(); setToasts((t) => [...t, { id, msg, kind }]); setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3600)
  }, [])

  const refreshCart = useCallback(async () => { const d = await rpc('get_cart'); setCart(d) }, [])
  const refreshWish = useCallback(async () => { setWish(await rpc('wishlist_ids')) }, [])
  const refreshNotifs = useCallback(async () => {
    const m = meRef.current; if (!m) return
    setNotifs(await sel(sb.from('notifications').select('*').order('created_at', { ascending: false }).limit(60)))
  }, [])

  const loadProfile = useCallback(async () => {
    const { data: s } = await sb.auth.getSession()
    if (!s.session) { setMe(null); return null }
    try {
      const w = await rpc('whoami')
      if (!w || !w.kind || w.status === 'Deactivated') { await sb.auth.signOut(); setMe(null); return null }
      setMe(w)
      if (w.kind === 'customer') { await refreshCart(); await refreshWish() }
      return w
    } catch { setMe(null); return null }
  }, [refreshCart, refreshWish])

  useEffect(() => { loadProfile() }, [])
  useEffect(() => { if (!me) { setNotifs([]); return } refreshNotifs(); const t = setInterval(async () => {
    try { await rpc('session_check'); refreshNotifs() } catch (e) { if (/DEACTIVATED/.test(e.message)) { toast(friendly(e), 'err'); await sb.auth.signOut(); setMe(null); setCart(loadLocal()); setWish([]) } }
  }, 20000); return () => clearInterval(t) }, [me?.id])
  useEffect(() => { if (!me || me.kind !== 'customer') localStorage.setItem(LS, JSON.stringify(cart)) }, [cart, me])

  const login = async (email, password, kind) => {
    const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password })
    if (error) throw error
    let w
    try { w = await rpc('whoami') } catch (e) { await sb.auth.signOut(); throw e }
    if (!w || !w.kind) { await sb.auth.signOut(); throw new Error('Incorrect email or password.') }
    if (w.kind !== kind) { await sb.auth.signOut(); throw new Error(kind === 'admin' ? 'This is not an admin account. Use the customer sign in.' : 'Admin accounts sign in from the admin login page.') }
    if (w.status === 'Deactivated') { await sb.auth.signOut(); throw new Error(kind === 'admin' ? 'ADMIN_DEACTIVATED' : 'ACCOUNT_DEACTIVATED') }
    setMe(w)
    if (kind === 'customer') {
      const local = loadLocal()
      if (local.length) { try { await rpc('merge_cart', { p_items: local.map((i) => ({ book_id: i.book_id, quantity: i.quantity })) }); localStorage.removeItem(LS) } catch {} }
      await refreshCart(); await refreshWish()
    }
    return w
  }
  const register = async ({ name, phone, email, password }) => {
    const { data, error } = await sb.auth.signUp({ email: email.trim(), password, options: { data: { kind: 'customer', name: name.trim(), phone: phone.trim() } } })
    if (error) throw error
    if (!data.session) { const r = await sb.auth.signInWithPassword({ email: email.trim(), password }); if (r.error) throw r.error }
    return login(email, password, 'customer')
  }
  const logout = async () => { await sb.auth.signOut(); setMe(null); setWish([]); setCart(loadLocal()); }
  const setProfile = (p) => setMe((m) => ({ ...m, ...p }))

  // cart ops: book = {id,title,author,cover_image,price,in_stock}
  const cartCount = cart.reduce((a, i) => a + i.quantity, 0)
  const cartTotal = cart.reduce((a, i) => a + i.quantity * Number(i.price), 0)
  const addToCart = async (book, qty = 1) => {
    if (me && me.kind === 'admin') { toast('Admin accounts cannot shop. Use a customer account.', 'err'); return }
    const cur = cart.find((i) => i.book_id === book.id); const nq = (cur ? cur.quantity : 0) + qty
    if (me) { try { await rpc('cart_set', { p_book: book.id, p_qty: nq }); await refreshCart(); toast('Added to your cart') } catch (e) { toast(friendly(e), 'err') } }
    else {
      setCart(cur ? cart.map((i) => (i.book_id === book.id ? { ...i, quantity: nq } : i)) : [...cart, { book_id: book.id, title: book.title, author: book.author, cover_image: book.cover_image, price: book.price, quantity: nq, in_stock: book.in_stock }])
      toast('Added to your cart')
    }
  }
  const setQty = async (book_id, qty) => {
    if (me) { try { await rpc('cart_set', { p_book: book_id, p_qty: qty }); await refreshCart() } catch (e) { toast(friendly(e), 'err'); refreshCart() } }
    else setCart(qty <= 0 ? cart.filter((i) => i.book_id !== book_id) : cart.map((i) => (i.book_id === book_id ? { ...i, quantity: qty } : i)))
  }
  const toggleWish = async (book_id) => {
    if (!me) { toast('Sign in to save books to your wishlist', 'err'); return false }
    if (me.kind !== 'customer') return false
    try { const on = await rpc('wishlist_toggle', { p_book: book_id }); await refreshWish(); toast(on ? 'Saved to wishlist' : 'Removed from wishlist'); return on } catch (e) { toast(friendly(e), 'err') }
  }
  const unread = notifs.filter((n) => !n.is_read).length
  const v = { me, login, register, logout, loadProfile, setProfile, cart, cartCount, cartTotal, addToCart, setQty, refreshCart, wish, toggleWish, refreshWish, notifs, unread, refreshNotifs, toast, toasts }
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>
}
