import { sb, sel } from './lib.js'
let cat = null, cats = null
export async function getCatalog(force) { if (!cat || force) cat = await sel(sb.from('catalog_books').select('*').limit(1000)); return cat }
export async function getCats() { if (!cats) cats = await sel(sb.from('categories').select('*').order('name')); return cats }
export const resetCatalog = () => { cat = null }

export const LIST = 'id,title,author,cover_image,category_id,category_name,price,in_stock,avg_rating,review_count,created_at'
export async function getHome() {
  const [top, fresh, cats, cnt] = await Promise.all([
    sel(sb.from('catalog_books').select(LIST).in('id', [3088, 2100, 3299, 861, 2631, 1096, 213, 125, 26, 9])),
    sel(sb.from('catalog_books').select(LIST).in('id', [125, 213, 1096, 73, 177, 48, 32, 70, 52, 84])),
    getCats(),
    sb.from('catalog_books').select('id', { count: 'exact', head: true }),
  ])
  const hero = await sel(sb.from('catalog_books').select(LIST).in('id', [2100, 3088, 3299, 861, 2631]))
  return { top, fresh, hero, cats, total: cnt.count }
}
