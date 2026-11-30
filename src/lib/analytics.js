// Mesure d'audience Umami : événements anonymes (jamais le texte d'une question posée à l'IA).
// Sans effet si Umami n'est pas chargé (adresse locale, bloqueur) ou désactivé (umami.disabled).
export function track(name, data) {
  try {
    if (typeof window !== 'undefined' && window.umami && typeof window.umami.track === 'function') {
      window.umami.track(name, data)
    }
  } catch { /* la mesure ne doit jamais gêner la navigation */ }
}

const page = () => (window.location.hash || '#/').replace(/^#/, '') || '/'

// Liens qui quittent le Lab (sources, PDF, vidéos) et recherches saisies dans le site.
export function installGlobalTracking() {
  document.addEventListener('click', e => {
    const a = e.target && e.target.closest ? e.target.closest('a[href]') : null
    if (!a) return
    const href = a.href || ''
    if (!/^https?:/i.test(href)) return
    const base = window.location.origin + window.location.pathname
    if (href.startsWith(base)) return
    const url = href.slice(0, 300)
    const name = /\.pdf(\?|#|$)/i.test(href) ? 'PDF ouvert' : /videolancement/i.test(href) ? 'Vidéo ouverte' : 'Lien sortant'
    track(name, { url, page: page() })
  }, true)
  document.addEventListener('change', e => {
    const el = e.target
    if (!el || el.tagName !== 'INPUT') return
    const hint = `${el.type} ${el.placeholder || ''} ${el.getAttribute('aria-label') || ''}`
    if (!/search|recherch|cherch/i.test(hint)) return
    const terme = (el.value || '').trim().slice(0, 80)
    if (terme.length >= 2) track('Recherche', { terme, page: page() })
  }, true)
}
