import { sb, sel } from './lib.js'
let cat = null, cats = null
export async function getCatalog(force) { if (!cat || force) cat = await sel(sb.from('catalog_books').select('*').limit(1000)); return cat }
export async function getCats() { if (!cats) cats = await sel(sb.from('categories').select('*').order('name')); return cats }
export const resetCatalog = () => { cat = null }
