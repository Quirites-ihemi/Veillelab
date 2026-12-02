import { searchText } from './searchFamilies.js'

// Organismes : un nom, un sigle ou une autre forme connue mène aux publications
// que l'organisme a produites ou qui le citent.
export function organismeLookup(organismes, query) {
  const list = organismes?.organismes || []
  const q = searchText(query).trim()
  if (!list.length || q.length < 2) return []
  const words = q.split(/\s+/)
  return list.filter(o => {
    const sig = searchText(o.sigle || '').trim()
    if (sig && sig === q) return true
    return [o.nom, ...(o.formes || [])].some(f => {
      const t = searchText(f)
      if (t === q) return true
      // Plusieurs mots tapés, tous présents dans le nom : « office anti-stupéfiants », « cour des comptes ».
      // Un mot seul ne suffit pas (« drogues » ne doit pas ramener l'OFDT en tête).
      return words.filter(w => w.length >= 3).length >= 2 && words.every(w => w.length < 3 || new RegExp(`(^|[^a-z0-9])${w}`).test(t))
    })
  })
}

export function publicationsForOrganismes(organismes, codes) {
  const m = new Map()
  for (const l of organismes?.liens || []) {
    if (!codes.has(l.o)) continue
    if (!m.has(l.p)) m.set(l.p, { produit: false, cite: false })
    const v = m.get(l.p)
    if (l.r === 'producteur') v.produit = true; else v.cite = true
  }
  return m
}
