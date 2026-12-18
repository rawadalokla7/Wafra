import { blank, sample, recurring, valid, type Book } from './book'
export type Mode = 'demo' | 'local' | 'cloud'
export type Snapshot = { book: Book; revision: number }
const key = (mode: Mode) => 'wafra:book:v1:' + mode
export function pref(k: string, fallback = '') {
  try {
    return localStorage.getItem('wafra:' + k) ?? fallback
  } catch {
    return fallback
  }
}
export function remember(k: string, value: string) {
  try {
    localStorage.setItem('wafra:' + k, value)
  } catch {
    /* optional preferences */
  }
}
function storage(mode: Mode) {
  return mode === 'local' ? localStorage : sessionStorage
}
export function localRead(mode: Mode): Snapshot {
  const raw = storage(mode).getItem(key(mode))
  if (!raw) return { book: mode === 'demo' ? sample() : blank(), revision: 0 }
  const row = JSON.parse(raw)
  if (!valid(row.book) || !Number.isSafeInteger(row.revision)) throw Error('invalid')
  return row
}
export async function read(mode: Mode, id: string) {
  if (mode !== 'cloud') return localRead(mode)
  const { supabase } = await import('./supabase')
  const { data, error } = await supabase
    .from('finance_books')
    .select('book,revision')
    .eq('user_id', id)
    .maybeSingle()
  if (error || (data && !valid(data.book))) throw Error('read')
  return (data ?? { book: blank(), revision: 0 }) as Snapshot
}
export async function save(mode: Mode, id: string, original: Snapshot, book: Book) {
  const next = { book, revision: original.revision + 1 }
  if (!valid(book)) throw Error('invalid')
  if (mode !== 'cloud') {
    const write = () => {
      const current = localRead(mode)
      if (
        current.revision !== original.revision ||
        (current.revision && JSON.stringify(current.book) !== JSON.stringify(original.book))
      )
        throw Error('conflict')
      storage(mode).setItem(key(mode), JSON.stringify(next))
      return next
    }
    return navigator.locks ? navigator.locks.request(key(mode), write) : write()
  }
  const { supabase } = await import('./supabase')
  const table = supabase.from('finance_books')
  const query = original.revision
    ? table.update(next).eq('user_id', id).eq('revision', original.revision)
    : table.insert({ ...next, user_id: id })
  const { error, data } = await query.select('revision').maybeSingle()
  if (error || !data) throw Error('conflict')
  return next
}
async function initialise(mode: Mode, id: string) {
  const snap = await read(mode, id)
  const book = recurring(snap.book)
  if (book === snap.book && (snap.revision || mode !== 'demo')) return snap
  return save(mode, id, snap, book)
}

const opening = new Map<string, Promise<Snapshot>>()
export function openBook(mode: Mode, id: string) {
  const k = mode + id
  const pending = opening.get(k)
  if (pending) return pending
  const request = initialise(mode, id).finally(() => opening.delete(k))
  opening.set(k, request)
  return request
}
export async function eraseLocal(expected: Snapshot) {
  const erase = () => {
    const now = localRead('local')
    if (now.revision !== expected.revision || JSON.stringify(now.book) !== JSON.stringify(expected.book))
      throw Error('conflict')
    localStorage.removeItem(key('local'))
  }
  if (navigator.locks) await navigator.locks.request(key('local'), erase)
  else erase()
}
