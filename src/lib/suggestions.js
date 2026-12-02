import { searchText, SEARCH_FAMILIES } from './searchFamilies.js'

// Suggestions de mots dans tous les champs de recherche du site.
// Dès 2 lettres, une petite liste propose des termes connus du Lab
// (thésaurus, familles de termes, éléments des publications, organismes, titres).
// Rien à brancher page par page : tout champ texte sans limite de longueur en profite.

let vocab = []
const MAX = 8

const words = t => searchText(t).split(/[^a-z0-9]+/).filter(Boolean)

export function setSuggestionVocabulary(data) {
  if (!data) return
  const seen = new Map()
  const add = (label, rank, hint = '') => {
    const l = String(label || '').replace(/\s+/g, ' ').trim()
    if (l.length < 3 || l.length > 90) return
    const k = searchText(l)
    const prev = seen.get(k)
    if (prev && prev.rank <= rank) return
    seen.set(k, { label: l, key: k, w: words(l), rank, hint })
  }
  for (const d of data.thesaurus?.descripteurs || []) {
    add(d.label, 0, 'thésaurus')
    for (const e of d.ep || []) add(e, 1, d.label)
  }
  for (const o of data.organismes?.organismes || []) { add(o.nom, 1, o.sigle || 'organisme'); if (o.sigle) add(o.sigle, 1, o.nom) }
  for (const f of SEARCH_FAMILIES) for (const form of f.forms) add(form, 2)
  for (const p of data.publications || []) {
    for (const dom of String(p.domaine || '').split(/[;,|/]/)) add(dom, 2, 'domaine')
    add(p.organisme_producteur, 3, 'organisme')
  }
  for (const n of data.nodes || []) if (n.libelle && n.libelle.split(' ').length <= 4) add(n.libelle, 4)
  for (const p of data.publications || []) add(p.titre, 5, 'publication')
  vocab = [...seen.values()]
}

function suggest(value) {
  const q = words(value)
  if (!q.length || searchText(value).trim().length < 2) return []
  const last = q[q.length - 1], before = q.slice(0, -1)
  const full = searchText(value).trim()
  const out = []
  for (const v of vocab) {
    if (v.key === full) continue
    // Chaque mot tapé doit commencer un mot du terme ; le dernier peut être inachevé.
    if (!before.every(b => v.w.includes(b) || v.w.some(w => w.startsWith(b)))) continue
    if (!v.w.some(w => w.startsWith(last))) continue
    const starts = v.key.startsWith(full) ? 0 : 1
    out.push({ ...v, score: starts * 10 + v.rank + v.label.length / 200 })
  }
  return out.sort((a, b) => a.score - b.score).slice(0, MAX)
}

const eligible = el => el instanceof HTMLInputElement && ['text', 'search', ''].includes(el.getAttribute('type') || '') &&
  !el.hasAttribute('maxlength') && !el.closest('[data-nosuggest]') && !el.disabled && !el.readOnly

let box, input, items = [], active = -1

function close() { if (box) box.hidden = true; items = []; active = -1 }

function place() {
  if (!box || box.hidden || !input) return
  const r = input.getBoundingClientRect()
  box.style.left = `${r.left}px`; box.style.top = `${r.bottom + 4}px`; box.style.minWidth = `${Math.max(r.width, 260)}px`
}

function choose(i) {
  const it = items[i]; if (!it || !input) return
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
  setter.call(input, it.label)
  input.dispatchEvent(new Event('input', { bubbles: true }))
  input.dispatchEvent(new Event('change', { bubbles: true }))
  close()
}

function render() {
  if (!items.length) return close()
  box.innerHTML = ''
  items.forEach((it, i) => {
    const li = document.createElement('li')
    li.setAttribute('role', 'option'); li.id = `qvl-sug-${i}`
    li.className = i === active ? 'on' : ''
    li.textContent = it.label
    if (it.hint) { const s = document.createElement('small'); s.textContent = it.hint; li.appendChild(s) }
    li.addEventListener('mousedown', e => { e.preventDefault(); choose(i) })
    box.appendChild(li)
  })
  box.hidden = false
  input?.setAttribute('aria-activedescendant', active >= 0 ? `qvl-sug-${active}` : '')
  place()
}

export function installSuggestions() {
  if (typeof document === 'undefined' || box) return
  box = document.createElement('ul')
  box.className = 'qvl-suggest'; box.id = 'qvl-suggest'; box.setAttribute('role', 'listbox'); box.hidden = true
  document.body.appendChild(box)
  document.addEventListener('input', e => {
    if (!eligible(e.target) || !e.isTrusted) return
    input = e.target
    input.setAttribute('autocomplete', 'off'); input.setAttribute('aria-controls', 'qvl-suggest')
    items = suggest(input.value); active = -1; render()
  }, true)
  document.addEventListener('keydown', e => {
    if (!box || box.hidden || e.target !== input) return
    if (e.key === 'ArrowDown') { e.preventDefault(); active = (active + 1) % items.length; render() }
    else if (e.key === 'ArrowUp') { e.preventDefault(); active = (active - 1 + items.length) % items.length; render() }
    else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); choose(active) }
    else if (e.key === 'Escape') close()
  }, true)
  document.addEventListener('focusout', e => { if (e.target === input) setTimeout(close, 120) }, true)
  window.addEventListener('scroll', place, true)
  window.addEventListener('resize', place)
}
