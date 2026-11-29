import { createClient } from '@supabase/supabase-js'
export const SUPABASE_URL = 'https://zhqzckpvdhrcqowvfgal.supabase.co'
export const ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpocXpja3B2ZGhyY3Fvd3ZmZ2FsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU5ODM1MzQsImV4cCI6MjExMTU1OTUzNH0.4zgh9sy_DY07oCDyAJiXTZo0Frq6b3r6f4JMCBoIroA'
export const sb = createClient(SUPABASE_URL, ANON, { auth: { persistSession: true, storageKey: 'arc-auth', autoRefreshToken: true } })

const MSG = {
  PW_RULE: 'Password must be at least 8 characters with at least one letter and one digit.',
  TOKEN_INVALID: 'This reset token is invalid, expired or already used.',
  CURRENT_PASSWORD_WRONG: 'Your current password is incorrect.',
  CART_EMPTY: 'Your cart is empty.',
  ADDRESS_REQUIRED: 'Please choose a delivery address.',
  OUT_OF_STOCK: 'This book is out of stock.',
  BOOK_UNAVAILABLE: 'This book is no longer available.',
  REVIEW_NOT_ELIGIBLE: 'You can review a book only after an order containing it is delivered.',
  CANCEL_NOT_ALLOWED: 'This order can no longer be cancelled by you.',
  INVALID_TRANSITION: 'This order is not in the right status for that action.',
  CASH_CONFIRMATION_REQUIRED: 'Please confirm the cash was collected.',
  LAST_SUPER_ADMIN: 'You cannot remove or deactivate the last active Super Admin.',
  EMAIL_TAKEN: 'This email is already registered.',
  ISBN_DUPLICATE: 'Another book already uses this ISBN.',
  CATEGORY_DUPLICATE: 'A category with this name already exists.',
  CATEGORY_IN_USE: 'This category still has books and cannot be deleted.',
  CATEGORY_REQUIRED: 'Please choose a category.',
  PRICE_INVALID: 'Price must be a number greater than zero.',
  STOCK_INVALID: 'Stock must be a whole number, zero or more.',
  DATE_INVALID: 'Publication date is not valid.',
  VALIDATION: 'Please fill in all required fields.',
  FORBIDDEN: 'Your role is not allowed to do this.',
  ACCOUNT_DEACTIVATED: 'Your account has been deactivated. Please contact support.',
  ADMIN_DEACTIVATED: 'This admin account has been deactivated.',
  NOT_FOUND: 'Not found.',
  STOCK_INSUFFICIENT: 'Not enough stock for one or more books.',
  PAYMENT_FAILED: 'The simulated payment failed. Nothing was charged.',
  'Invalid login credentials': 'Incorrect email or password.',
  'User already registered': 'This email is already registered.',
}
export function friendly(e) {
  const m = (e && (e.message || e.code)) || String(e)
  for (const k of Object.keys(MSG)) if (m.includes(k)) return MSG[k]
  if (/rate limit/i.test(m)) return 'Too many attempts. Please wait a minute and try again.'
  if (/fetch|network/i.test(m)) return 'Network problem. Check your connection and try again.'
  return m
}
export async function rpc(name, args = {}) {
  const { data, error } = await sb.rpc(name, args)
  if (error) throw error
  return data
}
export async function sel(q) {
  const { data, error } = await q
  if (error) throw error
  return data
}
export const egp = (n) => 'EGP ' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
export const fdate = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
export const fdt = (d) => new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
export const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now())
export const pwOk = (p) => p && p.length >= 8 && /[A-Za-z]/.test(p) && /\d/.test(p)
