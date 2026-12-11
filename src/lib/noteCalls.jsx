import React from 'react'

// Appels de note collés aux mots lors de l'extraction des PDF : « Pyrénées-Atlantiques7 »,
// « l’Ain8 », « Paris15 ». Le texte de la base n'est pas modifié : seul l'affichage
// met ces chiffres en exposant, comme dans le document original.
// Règle : un mot d'au moins trois lettres, immédiatement suivi de 1 à 4 chiffres (pas une année),
// puis d'une espace, d'une ponctuation ou de la fin du texte.
// « G7 », « A320 », « H5N1 », « COVID-19 », « 2024 » ne sont pas concernés.
const NOTE_CALL = /(?<![\p{L}\p{N}])([\p{L}'’-]*\p{L}{3})(\d{1,4})(?=[\s,;:.)!?»\]…]|$)/gu
const KEEP = new Set(['covid', 'sars', 'gpt'])

export function splitNoteCalls(text) {
  const value = String(text ?? '')
  const parts = []
  let last = 0
  for (const match of value.matchAll(NOTE_CALL)) {
    const word = match[1]
    const bare = word.split(/['’-]/).pop().toLowerCase()
    if (KEEP.has(bare)) continue
    if (/^(19|20)\d\d$/.test(match[2])) continue
    const start = match.index + word.length
    parts.push(value.slice(last, start))
    parts.push({ note: match[2] })
    last = start + match[2].length
  }
  parts.push(value.slice(last))
  return parts
}

export function hasNoteCalls(text) {
  return splitNoteCalls(text).some(part => typeof part !== 'string')
}

// Texte brut sans appels de note (infobulles, copier-coller).
export function stripNoteCalls(text) {
  return splitNoteCalls(text).filter(part => typeof part === 'string').join('')
}

export default function NoteText({ text }) {
  const parts = splitNoteCalls(text)
  if (parts.length === 1) return <>{parts[0]}</>
  return <>{parts.map((part, index) => typeof part === 'string'
    ? part
    : <sup key={index} className="qvl-note-call" title="Appel de note du document original">{part.note}</sup>)}</>
}
