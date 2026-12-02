import { searchText, searchMatcher } from './searchFamilies.js'

// Thésaurus : un terme tapé (descripteur ou terme équivalent) mène à un ou plusieurs
// descripteurs, élargis à leurs termes spécifiques. Les éléments rattachés à ces
// descripteurs (principal ou secondaire) désignent les publications concernées.
const sing = t => t.split(' ').map(w => (w.length >= 4 ? w.replace(/(?:s|x)$/, '') : w)).join(' ')

export function thesaurusLookup(thesaurus, query) {
  const descs = thesaurus?.descripteurs || []
  if (!descs.length || !String(query || '').trim()) return null
  const q = sing(searchText(query))
  const byLabel = new Map(descs.map(d => [d.label, d]))
  const forms = d => [d.label, ...(d.ep || [])]
  // 1. Correspondance exacte avec un descripteur ou un terme équivalent.
  let hit = descs.filter(d => forms(d).some(f => sing(searchText(f)) === q))
  const m = searchMatcher(query)
  // 2. On ajoute les descripteurs dont l'intitulé ou un terme équivalent contient tous les mots tapés
  //    (« corruption » → aussi « Corruption liée au narcotrafic » ; « deepfake » → aussi « deepfakes à caractère sexuel »).
  hit = [...hit, ...descs.filter(d => !hit.includes(d) && forms(d).some(f => m.testDirect(f)))]
  if (!hit.length) return null
  const codes = new Set()
  const add = d => { if (!d || codes.has(d.code)) return; codes.add(d.code); (d.ts || []).forEach(l => add(byLabel.get(l))) }
  hit.forEach(add)
  const related = [...new Set(hit.flatMap(d => d.ta || []))].filter(l => byLabel.has(l) && !hit.some(h => h.label === l))
  return { hit, codes, related }
}

export function publicationsForCodes(thesaurus, codes) {
  const m = new Map()
  for (const r of thesaurus?.rattachements || []) {
    if (!codes.has(r.d) && !codes.has(r.s)) continue
    if (!m.has(r.p)) m.set(r.p, [])
    m.get(r.p).push(r.n)
  }
  return m
}
