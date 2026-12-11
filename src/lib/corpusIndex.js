import { SEARCH_FAMILIES } from './searchFamilies.js'

// Index local de la base pour « Avancer avec le corpus ».
// Tout est calculé à partir des fichiers public/data/*.json chargés par l'application :
// quand la base s'enrichit, les thèmes, les types et tous les nombres suivent
// sans modifier le code.

// --- Thèmes ---------------------------------------------------------------
// Regroupement des domaines de la base (colonne « domaine » des publications)
// en grands thèmes. La première règle dont un mot-clé figure dans le domaine
// l'emporte. Un domaine qui ne correspond à aucune règle devient son propre
// thème, sous son libellé d'origine : rien n'est perdu quand un domaine nouveau
// apparaît. Pour ajuster un regroupement, il suffit de modifier cette liste.
export const THEME_RULES = [
  { label: 'Migrations, intégration, citoyenneté', keys: ['migration', 'integration', 'citoyennete', 'asile'] },
  { label: 'Démocratie et information', keys: ['democrati', 'informationnel', 'desinformation', 'veille strategique'] },
  { label: 'Administration territoriale', keys: ['administration territoriale', 'prefecture', 'territoires'] },
  { label: 'Menaces et sécurité nationale', keys: ['radicalit', 'terroris', 'renseignement', 'contre-espionnage', 'securite nationale', 'prospective', 'defense'] },
  { label: 'Crises et sécurité civile', keys: ['securite civile', 'crise', 'resilience', 'catastrophe'] },
  { label: 'Criminalités et trafics', keys: ['criminalit', 'criminel', 'narcotrafic', 'drogue', 'stupefiant', 'cyber', 'violences', 'homicide', 'trafic'] },
  { label: 'Travail, emploi, formation', keys: ['travail', 'emploi', 'formation', 'metier'] },
  { label: 'Sécurité publique et délinquance', keys: ['securite publique', 'securite routiere', 'maintien de l', 'securite interieure', 'justice', 'mineurs', 'criminologie', 'delinquance'] },
]

// --- Types d'éléments -----------------------------------------------------
// Types proposés à l'utilisateur, dans l'ordre d'affichage. « types » regroupe
// les valeurs de la colonne type_noeud qui relèvent de la même famille.
export const ELEMENT_TYPES = [
  { id: 'tendances', label: 'Tendances', one: 'Tendance', types: ['tendance', 'tendance_forte'] },
  { id: 'recommandations', label: 'Recommandations', one: 'Recommandation', types: ['recommandation'] },
  { id: 'signaux', label: 'Signaux faibles', one: 'Signal faible', types: ['signal_faible'] },
  { id: 'problemes', label: 'Problèmes', one: 'Problème', types: ['probleme', 'Problème'] },
  { id: 'actions', label: 'Actions', one: 'Action', types: ['action'] },
  { id: 'dispositifs', label: 'Dispositifs', one: 'Dispositif', types: ['instrument_dispositif'] },
  { id: 'methodes', label: 'Méthodes', one: 'Méthode', types: ['methode'] },
  { id: 'acteurs', label: 'Acteurs', one: 'Acteur', types: ['acteur'] },
  // Les notions sont le type le plus fréquent du graphe : elles sont cherchées
  // et s'affichent dans leur propre onglet, sans être mises en avant à l'accueil.
  { id: 'notions', label: 'Notions', one: 'Notion', types: ['notion_idee'] },
]
// Types mis en avant dans « Ou par type d’élément » (les autres restent
// accessibles par les onglets des résultats).
export const FEATURED_TYPES = ['tendances', 'recommandations', 'signaux', 'actions', 'dispositifs', 'acteurs']

const TYPE_OF_NODE = new Map(ELEMENT_TYPES.flatMap(group => group.types.map(type => [type, group.id])))
export const typeGroup = id => ELEMENT_TYPES.find(group => group.id === id)

// --- Normalisation et recherche ------------------------------------------
export function normalize(text) {
  return String(text || '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[’']/g, ' ')
}

const STOP = new Set(['les', 'des', 'une', 'aux', 'dans', 'sur', 'pour', 'par', 'avec', 'que', 'qui', 'quoi', 'est', 'sont', 'ces', 'cette', 'son', 'ses', 'leur', 'leurs', 'entre', 'plus', 'moins', 'comme', 'face', 'quel', 'quels', 'quelle', 'quelles', 'comment', 'pourquoi', 'and', 'the'])

// Mots de deux lettres qui ne sont pas des sigles : ils ne sont jamais cherchés.
const SHORT_WORDS = new Set(['de', 'la', 'le', 'du', 'en', 'et', 'un', 'au', 'ou', 'on', 'il', 'ce', 'se', 'ne', 'sa', 'ma', 'ta', 'si', 'ni', 'ca', 'je', 'tu', 'me', 'te', 'qu', 'lo', 'va', 'vu', 'eu', 'ai', 'as', 'es', 'nu', 'of', 'to', 'in', 'is', 'it', 'at', 'an', 'be', 'or', 'by', 'we', 'no', 'so', 'do', 'up', 'my', 'he', 'us', 'am', 'if'])

// Texte cherchable : sans accents, en minuscules, et toute ponctuation remplacée
// par une espace, caractère pour caractère. Ainsi « sapeurs-pompiers » contient
// le mot « pompiers », « (IA) » le mot « ia », et les positions restent celles
// du texte d'origine (utile pour centrer l'extrait sur le passage trouvé).
export function searchable(text) {
  let out = ''
  for (const ch of String(text || '')) {
    const base = ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    const c = base.charAt(0) || ' '
    out += /[a-z0-9]/.test(c) || base === 'œ' || base === 'æ' ? (base === 'œ' ? 'o' : base === 'æ' ? 'a' : c) : ' '
    // Un caractère d'origine sur deux unités UTF-16 (emoji…) garde la même longueur.
    if (ch.length === 2) out += ' '
  }
  return out
}

export function queryTerms(query) {
  // Pluriels simples : « drogues » cherche aussi « drogue », « élus » « élu », « feux » « feu ».
  const stem = term => term.length >= 4 && !/\d/.test(term) ? term.replace(/(?:s|x)$/, '') : term
  // Les sigles de deux lettres (IA, UE, JO…) sont gardés, en majuscules comme en
  // minuscules (« ia ») ; les petits mots courants de deux lettres sont ignorés.
  return [...new Set(searchable(query).split(/\s+/).filter(term => (term.length >= 3 || (term.length === 2 && !/\d/.test(term) && !SHORT_WORDS.has(term))) && !STOP.has(term)).map(stem))]
}

// Un terme d'au moins 5 lettres correspond s'il commence un mot (« incendi »
// trouve « incendies »). Un terme court doit correspondre à un mot entier, au
// pluriel ou au féminin près : « élu » trouve « élus », pas « élucidation » ;
// « IA » trouve « IA », pas « iatrogène ».
const termRegexCache = new Map()
function termRegex(term) {
  if (!termRegexCache.has(term)) {
    const body = term.length >= 5 ? `${term}[a-z0-9]*` : `${term}(?:s|x|e|es)?`
    termRegexCache.set(term, new RegExp(`(?<![a-z0-9])${body}(?![a-z0-9])`, 'g'))
  }
  const re = termRegexCache.get(term)
  re.lastIndex = 0
  return re
}

function countTerm(normText, term, cap = 6) {
  const re = termRegex(term)
  let n = 0
  while (n < cap && re.exec(normText)) n += 1
  return n
}

function firstMatch(normText, terms) {
  let best = -1
  for (const term of terms) {
    const re = termRegex(term)
    const m = re.exec(normText)
    if (m && (best < 0 || m.index < best)) best = m.index
  }
  return best
}

// Score : chaque terme trouvé compte, ses répétitions un peu, et l'expression
// exacte tapée par l'utilisateur beaucoup. Les éléments du graphe, courts et
// déjà synthétiques, passent devant les passages à score égal.
function scoreOf(normText, terms, phrase, need = terms.length) {
  let score = 0
  let found = 0
  for (const term of terms) {
    const n = countTerm(normText, term)
    if (!n) continue
    found += 1
    score += 10 + Math.min(n, 6)
  }
  if (found < need || !found) return 0
  if (found < terms.length) return score - 8 * (terms.length - found)
  if (terms.length > 1) {
    if (phrase && normText.includes(phrase)) score += 25
    else if (closeTogether(normText, terms)) score += 12
    else score -= 15 // mots présents mais éloignés : probablement un autre sujet
  }
  return score
}

// Vrai si tous les termes apparaissent dans une fenêtre de 12 mots.
function closeTogether(normText, terms, window = 12) {
  const words = normText.split(' ').filter(Boolean)
  const hits = terms.map(term => {
    const re = new RegExp(termRegex(term).source)
    return words.map((w, i) => (re.test(w) ? i : -1)).filter(i => i >= 0)
  })
  if (hits.some(list => !list.length)) return false
  return hits[0].some(i => hits.every(list => list.some(j => Math.abs(j - i) <= window)))
}

function pagesLabel(raw) {
  const value = String(raw || '').trim()
  if (!value) return ''
  if (/^\d+(?:;\d+)*$/.test(value)) {
    const pages = value.split(';')
    return `p. ${pages.slice(0, 4).join(', ')}${pages.length > 4 ? '…' : ''}`
  }
  if (/^\d{1,2}:\d{2}/.test(value)) return `timecode ${value.split(';')[0]}`
  return value
}

// --- Construction de l'index ----------------------------------------------
export function buildCorpusIndex(data) {
  const publications = Array.isArray(data?.publications) ? data.publications : []
  const nodes = Array.isArray(data?.nodes) ? data.nodes : []
  const contents = Array.isArray(data?.contents) ? data.contents : []

  const pubById = new Map(publications.map(pub => [pub.publication_id, pub]))
  const pubIdsWithContent = new Set([...nodes.map(n => n.publication_id), ...contents.map(c => c.publication_id)])

  const themeOfDomain = domain => {
    const norm = normalize(domain)
    if (!norm.trim()) return 'Autres publications'
    const rule = THEME_RULES.find(item => item.keys.some(key => norm.includes(key)))
    return rule ? rule.label : String(domain).trim()
  }

  const pubInfo = pub => ({
    publication_id: pub.publication_id,
    publication_title: pub.titre || pub.publication_id,
    organisme_producteur: pub.organisme_producteur || '',
    annee_publication: pub.année_publication || pub.annee_publication || '',
    url_contenu: pub.url_contenu || '',
    url_source: pub.url_source || '',
    domaine: pub.domaine || '',
  })

  // Publications retenues : celles qui ont au moins un élément ou un passage.
  const pubs = publications
    .filter(pub => pubIdsWithContent.has(pub.publication_id))
    .map(pub => ({ ...pubInfo(pub), theme: themeOfDomain(pub.domaine), title: displayTitle(pub.titre || pub.publication_id) }))
  const pubMap = new Map(pubs.map(pub => [pub.publication_id, pub]))

  const elements = []
  nodes.forEach(node => {
    const group = TYPE_OF_NODE.get(node.type_noeud)
    const pub = pubMap.get(node.publication_id)
    if (!group || !pub || !String(node.libelle || '').trim()) return
    elements.push({
      material_id: `node:${node.node_id}`,
      node_id: node.node_id,
      node_type: node.type_noeud,
      group,
      label: String(node.libelle).trim(),
      page_source: node.page_source || '',
      pages: pagesLabel(node.page_source),
      ...pubInfo(pubById.get(node.publication_id)),
      theme: pub.theme,
      _norm: searchable(`${node.libelle} ${node.libelle_normalise || ''}`),
    })
  })

  const passages = contents
    .filter(chunk => pubMap.has(chunk.publication_id) && String(chunk.texte || '').trim())
    .map(chunk => ({
      material_id: `chunk:${chunk.chunk_id}`,
      chunk_id: chunk.chunk_id,
      text: String(chunk.texte).trim(),
      page_debut: chunk.page_debut || '',
      page_fin: chunk.page_fin || '',
      pages: chunk.page_debut ? (chunk.page_fin && chunk.page_fin !== chunk.page_debut ? `p. ${chunk.page_debut}–${chunk.page_fin}` : `p. ${chunk.page_debut}`) : '',
      section: chunk.section || '',
      ...pubInfo(pubById.get(chunk.publication_id)),
      theme: pubMap.get(chunk.publication_id).theme,
      _norm: searchable(chunk.texte),
    }))

  // Thèmes : du plus fourni au moins fourni.
  const themeMap = new Map()
  pubs.forEach(pub => {
    if (!themeMap.has(pub.theme)) themeMap.set(pub.theme, [])
    themeMap.get(pub.theme).push(pub)
  })
  const themes = [...themeMap.entries()]
    .map(([label, list]) => ({ label, publications: list.sort((a, b) => a.title.localeCompare(b.title, 'fr')) }))
    .sort((a, b) => b.publications.length - a.publications.length || a.label.localeCompare(b.label, 'fr'))

  const typeStats = ELEMENT_TYPES.map(group => {
    const list = elements.filter(el => el.group === group.id)
    return { ...group, count: list.length, pubCount: new Set(list.map(el => el.publication_id)).size }
  })

  // Vocabulaire de la base (mots d'au moins 5 lettres), pour corriger une
  // faute de frappe dans la requête (« narcotrafoc » → « narcotrafic »).
  const vocabulary = new Map()
  ;[...elements, ...passages].forEach(item => {
    item._norm.split(/\s+/).forEach(word => {
      if (word.length >= 5 && !/\d/.test(word)) vocabulary.set(word, (vocabulary.get(word) || 0) + 1)
    })
  })

  return {
    pubs,
    pubMap,
    vocabulary,
    themes,
    elements,
    passages,
    typeStats,
    totals: {
      publications: pubs.length,
      passages: passages.length,
      acteurs: elements.filter(el => el.group === 'acteurs').length,
      actions: elements.filter(el => el.group === 'actions').length,
    },
  }
}

// Titres : la base contient souvent des titres en minuscules.
function displayTitle(title) {
  const value = String(title || '').trim()
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : value
}

// --- Sélections -------------------------------------------------------------
// Chaque sélection produit le même format de résultat :
// { title, subtitle, publications: [...], elements: [...], passages: [...] }
function pubsOf(index, items) {
  const ids = [...new Set(items.map(item => item.publication_id))]
  return ids.map(id => index.pubMap.get(id)).filter(Boolean)
}

export function selectTheme(index, themeLabel) {
  const theme = index.themes.find(item => item.label === themeLabel)
  const ids = new Set((theme?.publications || []).map(pub => pub.publication_id))
  return {
    kind: 'theme',
    title: themeLabel,
    publications: theme?.publications || [],
    elements: index.elements.filter(el => ids.has(el.publication_id)),
    passages: [],
  }
}

export function selectPublication(index, publicationId) {
  const pub = index.pubMap.get(publicationId)
  return {
    kind: 'publication',
    title: pub?.title || publicationId,
    subtitle: [pub?.organisme_producteur, pub?.annee_publication].filter(Boolean).join(' · '),
    publication: pub,
    publications: pub ? [pub] : [],
    elements: index.elements.filter(el => el.publication_id === publicationId),
    passages: [],
  }
}

export function selectType(index, groupId) {
  const group = typeGroup(groupId)
  const elements = index.elements.filter(el => el.group === groupId)
  return {
    kind: 'type',
    groupId,
    title: group?.label || groupId,
    publications: pubsOf(index, elements),
    elements,
    passages: [],
  }
}

// --- Familles de termes ----------------------------------------------------
// Mêmes familles que l'Atlas et l'Explorer (lib/searchFamilies.js) : quand la
// requête contient l'une de ces formes, la recherche est aussi faite avec les
// autres formes de la famille, et l'utilisateur en est informé
// (« Inclut aussi : … »). Une famille n'est pas une liste de synonymes stricts.
export const SYNONYM_GROUPS = SEARCH_FAMILIES.map(family => family.forms)

// Variantes d'écriture d'un même mot, ramenées à une seule forme.
function canonicalQuery(query) {
  // « narco trafic », « narco-trafic », « narco traffic » (orthographe anglaise) → « narcotrafic ».
  return String(query || '').replace(/\bnarco[\s-]*traf{1,2}(ics?|iquants?)\b/gi, 'narcotraf$1')
}

const squash = text => ` ${searchable(text).split(/\s+/).filter(Boolean).join(' ')} `
const sameTerms = (a, b) => queryTerms(a).join(' ') === queryTerms(b).join(' ')

// Variantes de la requête : chaque forme reconnue est remplacée par les autres
// formes de sa famille (une seule variante par forme distincte affichée).
export function synonymVariants(query) {
  const q = squash(query)
  const variants = []
  for (const group of SYNONYM_GROUPS) {
    // Forme reconnue : l'expression elle-même, ou son singulier/pluriel.
    const found = group
      .map(form => ({ form, key: squash(form) }))
      .find(({ form, key }) => q.includes(key) || ` ${queryTerms(query).join(' ')} `.includes(` ${queryTerms(form).join(' ')} `))
    if (!found) continue
    const seen = [found.form]
    for (const alt of group) {
      if (seen.some(form => sameTerms(form, alt))) continue
      seen.push(alt)
      const terms = queryTerms(query)
      const foundTerms = queryTerms(found.form)
      // La forme reconnue est remplacée par la forme alternative.
      const rest = terms.filter(term => !foundTerms.includes(term))
      const variant = [alt, ...rest].join(' ')
      variants.push({ query: variant, label: alt })
      // Texte écrit en deux mots (« narco-trafic ») : cherché sans être affiché.
      if (/^narco/i.test(alt)) variants.push({ query: [alt.replace(/^narco/i, 'narco '), ...rest].join(' '), label: null })
    }
    if (/^narco/i.test(found.form)) variants.push({ query: [found.form.replace(/^narco/i, 'narco '), ...queryTerms(query).filter(t => !queryTerms(found.form).includes(t))].join(' '), label: null })
  }
  return variants
}

// --- Types demandés dans la requête -----------------------------------------
// « tendances narcotrafic », « acteurs de la cybersécurité »… : le mot de type
// n'est pas cherché dans les textes, il oriente vers l'onglet correspondant.
const TYPE_WORDS = [
  { group: 'signaux', re: /\bsign(?:al|aux)(?:\s+faibles?)?\b/ },
  { group: 'tendances', re: /\btendances?(?:\s+fortes?)?\b/ },
  { group: 'recommandations', re: /\brecommandations?\b|\bpreconisations?\b/ },
  { group: 'problemes', re: /\bproblemes?\b|\benjeux\b/ },
  { group: 'actions', re: /\bactions?\b/ },
  { group: 'dispositifs', re: /\bdispositifs?\b/ },
  { group: 'methodes', re: /\bmethodes?\b/ },
  { group: 'acteurs', re: /\bacteurs?\b/ },
  { group: 'notions', re: /\bnotions?\b|\bconcepts?\b/ },
]

// Un mot de type n'oriente vers un onglet que s'il ouvre la recherche
// (« tendances du narcotrafic », « quelles sont les tendances… ») : au milieu
// d'une expression (« plan d'action »), il est cherché comme un mot ordinaire.
// Il reste aussi un mot ordinaire quand il forme avec le mot suivant une
// expression courante de la base (« action publique »).
const LEADING_WORDS = /^(?:(?:quels?|quelles?|sont|les|des|la|le|du|de|d|l|un|une|je|cherche|chercher|trouver|montre|montrer|moi|donne|donner|voir|liste|lister)\s+)*/
const CONNECTORS = new Set(['de', 'du', 'des', 'd', 'en', 'sur', 'dans', 'pour', 'contre', 'et', 'a', 'au', 'aux', 'la', 'le', 'les', 'l'])

function isExpression(index, typeWord, nextWord) {
  if (!index || !nextWord || CONNECTORS.has(nextWord) || nextWord.length < 3) return false
  const head = typeWord.replace(/(?:s|x)$/, '')
  const next = nextWord.replace(/(?:s|x)$/, '')
  const re = new RegExp(`(?<![a-z0-9])${head}(?:s|x)? ${next}(?:s|x|e|es)?(?![a-z0-9])`)
  let count = 0
  for (const item of [...index.elements, ...index.passages]) {
    if (re.test(item._norm) && (count += 1) >= 2) return true
  }
  return false
}

export function parseQuery(query, index = null) {
  let text = searchable(canonicalQuery(query)).replace(/\s+/g, ' ').trim()
  const groups = []
  const lead = text.match(LEADING_WORDS)[0]
  let body = text.slice(lead.length)
  for (const { group, re } of TYPE_WORDS) {
    const anchored = new RegExp(`^(?:${re.source.replace(/\\b/g, '')})(?![a-z0-9])`)
    const m = body.match(anchored)
    if (!m) continue
    const after = body.slice(m[0].length).trim()
    if (isExpression(index, m[0].split(' ')[0], after.split(' ')[0])) break
    groups.push(group)
    body = after
    break
  }
  if (!groups.length) return { groups, rest: text }
  return { groups, rest: body.replace(/\s+/g, ' ').trim() }
}

// --- Correction des fautes de frappe ----------------------------------------
function distance(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i += 1) {
    const cur = [i]
    let best = i
    for (let j = 1; j <= b.length; j += 1) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
      best = Math.min(best, cur[j])
    }
    if (best > max) return max + 1
    prev = cur
  }
  return prev[b.length]
}

// Un mot de la requête absent de toute la base est remplacé par le mot le plus
// proche et le plus fréquent de la base (une ou deux lettres d'écart, même
// première lettre).
function correctQuery(index, query) {
  const vocab = index.vocabulary
  if (!vocab) return { query, corrections: [] }
  const corrections = []
  const words = searchable(query).split(/\s+/).filter(Boolean)
  const fixed = words.map(word => {
    if (word.length < 5 || /\d/.test(word) || STOP.has(word)) return word
    const stem = word.replace(/(?:s|x)$/, '')
    for (const known of vocab.keys()) if (known.startsWith(stem)) return word
    // Deux lettres d'écart seulement pour les mots longs : « femicide » n'est pas « félicité ».
    const max = word.length >= 10 ? 2 : 1
    let best = null
    for (const [known, count] of vocab) {
      // Même première lettre : « narcotrafoc » → « narcotrafic », mais pas « wagner » → « gagner ».
      if (known[0] !== word[0]) continue
      const d = distance(word, known, max)
      if (d <= max && (!best || d < best.d || (d === best.d && count > best.count))) best = { known, d, count }
    }
    if (!best) return word
    corrections.push({ from: word, to: best.known })
    return best.known
  })
  return corrections.length ? { query: fixed.join(' '), corrections } : { query, corrections }
}

// Recherche : tous les mots doivent figurer dans l'élément ou le passage.
// Les résultats sont classés du plus pertinent au moins pertinent, et les
// publications selon ce qu'elles apportent sur le sujet (titre compris).
// Si aucun résultat ne contient tous les mots, les résultats qui en contiennent
// presque tous sont proposés, en le signalant.
export function searchIndex(index, rawQuery) {
  const typed = String(rawQuery || '').trim()
  const { groups, rest } = parseQuery(typed, index)
  // Seulement un type (« tendances ») : on parcourt ce type dans toute la base.
  if (groups.length && !queryTerms(rest).length) {
    return { ...selectType(index, groups[0]), subject: typed }
  }
  let query = groups.length ? rest : canonicalQuery(typed)
  const { query: corrected, corrections } = correctQuery(index, query)
  query = corrected
  let result = searchWithFamilies(index, query)
  result = withPublicationContext(index, result)
  // Aucun élément du type demandé sur ce sujet : on le dit, et on montre le reste.
  const focusMissing = groups.length > 0 && !result.elements.some(el => groups.includes(el.group))
  if (!result.elements.length && !result.passages.length && queryTerms(query).length > 1) {
    const loose = searchWithFamilies(index, query, true)
    if (loose.elements.length || loose.passages.length) result = { ...loose, partial: true }
  }
  return {
    ...result,
    title: typed,
    query: typed,
    focusGroups: groups,
    focusMissing,
    corrections,
  }
}

// Famille de mots : « terrorisme » cherche aussi « terroriste(s) »,
// « radicalisation » « radicalisé(s) », « criminalité » « criminel »… La racine
// garde au moins 7 lettres pour ne pas rapprocher des mots sans rapport.
const rootOf = term => term.replace(/i(?:sme|ste)s?$/, 'is').replace(/(?:ations?|ites?)$/, '')
export function rootQuery(query) {
  const terms = queryTerms(query)
  let changed = false
  const roots = terms.map(term => {
    const root = rootOf(term)
    if (root !== term && root.length >= 7) { changed = true; return root }
    return term
  })
  return changed ? roots.join(' ') : null
}

// Une publication peut traiter le sujet dans son texte sans qu'aucun de ses
// éléments du graphe n'en reprenne les mots (ex. « Empreintes » n° 274 sur le
// narcotrafic : ses éléments parlent de « criminalité organisée »). Si au moins
// deux de ses passages et un cinquième de son texte correspondent, ses éléments
// sont proposés après les autres, avec la mention « Même publication ».
function withPublicationContext(index, result) {
  if (!result.passages?.length) return result
  const total = index.passageCount || (index.passageCount = index.passages.reduce((m, p) => m.set(p.publication_id, (m.get(p.publication_id) || 0) + 1), new Map()))
  const hits = new Map()
  result.passages.forEach(p => hits.set(p.publication_id, (hits.get(p.publication_id) || 0) + 1))
  const direct = new Set(result.elements.map(el => el.publication_id))
  const extra = []
  // Au plus les trois publications où le sujet occupe la plus grande part du texte.
  ;[...hits.entries()]
    .filter(([id, n]) => !direct.has(id) && n >= 2 && n / (total.get(id) || 1) >= 0.2)
    .sort((a, b) => b[1] / (total.get(b[0]) || 1) - a[1] / (total.get(a[0]) || 1))
    .slice(0, 3)
    .forEach(([id]) => {
    index.elements
      .filter(el => el.publication_id === id)
      .forEach(el => extra.push({ ...el, _score: 1, viaPublication: true }))
    })
  return extra.length ? { ...result, elements: [...result.elements, ...extra] } : result
}

function searchWithFamilies(index, query, loose = false) {
  const base = searchCore(index, query, loose)
  if (base.tooShort) return base
  const variants = synonymVariants(query)
  const rooted = rootQuery(query)
  if (rooted) variants.push({ query: rooted, label: null })
  if (!variants.length) return base
  // Fusion : un élément trouvé par plusieurs variantes garde son meilleur score.
  const merge = lists => {
    const map = new Map()
    lists.flat().forEach(item => {
      const cur = map.get(item.material_id)
      if (!cur || item._score > cur._score) map.set(item.material_id, item)
    })
    return [...map.values()].sort((a, b) => b._score - a._score)
  }
  // À pertinence égale, le mot tapé lui-même passe devant les autres termes de sa famille.
  const lift = list => list.map(item => ({ ...item, _score: item._score + 6 }))
  const runs = [{ ...base, elements: lift(base.elements), passages: lift(base.passages) }, ...variants.map(v => searchCore(index, v.query, loose))]
  const pubScore = new Map()
  runs.forEach(run => (run.pubScores || []).forEach(([id, score]) => pubScore.set(id, Math.max(pubScore.get(id) || 0, score))))
  return {
    ...base,
    alsoSearched: [...new Set(variants.map(v => v.label).filter(Boolean))],
    elements: merge(runs.map(run => run.elements)),
    passages: merge(runs.map(run => run.passages)),
    publications: [...pubScore.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => index.pubMap.get(id)).filter(Boolean),
  }
}

function searchCore(index, query, loose = false) {
  const terms = queryTerms(query)
  if (!terms.length) return { kind: 'search', title: query, query, terms, publications: [], elements: [], passages: [], tooShort: true }
  const phrase = terms.length > 1 ? ` ${searchable(query).split(/\s+/).filter(Boolean).join(' ')} `.replace(/\s+/g, ' ') : ''
  // Recherche souple : un mot sur trois peut manquer (jamais le seul mot).
  const need = loose ? Math.max(1, Math.ceil(terms.length * 2 / 3)) : terms.length
  const rank = (list, bonus) => list
    .map(item => ({ item, score: scoreOf(` ${item._norm} `.replace(/\s+/g, ' '), terms, phrase, need) }))
    .filter(entry => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map(entry => ({ ...entry.item, _score: entry.score + bonus }))
  const elements = rank(index.elements, 5)
  const passages = rank(index.passages, 0).map(p => ({ ...p, excerpt: excerptAround(p.text, p._norm, terms) }))
  const pubScore = new Map()
  const add = (id, value) => pubScore.set(id, (pubScore.get(id) || 0) + value)
  index.pubs.forEach(pub => {
    const score = scoreOf(` ${searchable(pub.title)} `.replace(/\s+/g, ' '), terms, phrase)
    if (score) add(pub.publication_id, 100 + score)
  })
  // Une publication vaut par son meilleur élément ou passage, puis un peu par
  // leur nombre : beaucoup de mentions éparses ne passent pas devant un apport précis.
  const best = new Map(), count = new Map()
  ;[...elements, ...passages].forEach(item => {
    best.set(item.publication_id, Math.max(best.get(item.publication_id) || 0, item._score))
    count.set(item.publication_id, (count.get(item.publication_id) || 0) + 1)
  })
  best.forEach((value, id) => add(id, value + 2 * Math.min(count.get(id), 10)))
  const pubScores = [...pubScore.entries()].sort((a, b) => b[1] - a[1])
  const publications = pubScores.map(([id]) => index.pubMap.get(id)).filter(Boolean)
  return { kind: 'search', title: query, query, terms, publications, elements, passages, pubScores }
}

// Extrait d'environ 320 caractères centré sur le premier mot trouvé, pour que
// l'utilisateur voie d'emblée pourquoi le passage est proposé.
export function excerptAround(text, normText, terms, max = 320) {
  const value = String(text || '')
  if (value.length <= max) return value.replace(/\s+/g, ' ').trim()
  const at = firstMatch(normText, terms)
  if (at < 0) return `${value.slice(0, max).replace(/\s+/g, ' ').trim()}…`
  let start = Math.max(0, at - 90)
  if (start > 0) {
    const space = value.indexOf(' ', start)
    start = space > 0 && space < at ? space + 1 : start
  }
  const end = Math.min(value.length, start + max)
  return `${start > 0 ? '…' : ''}${value.slice(start, end).replace(/\s+/g, ' ').trim()}${end < value.length ? '…' : ''}`
}
