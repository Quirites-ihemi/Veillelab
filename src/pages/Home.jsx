import React, { useMemo, useState } from 'react'
import { navigate } from '../lib/router.js'
import { VIDEOS } from '../lib/videos.js'
import '../video-hint.css'
import '../home.css'
import '../publications.css'

// Libellés d'affichage des domaines de la base (colonne « domaine »).
// Un domaine absent de cette table s'affiche tel quel.
export const DOMAIN_LABELS = {
  'Migrations/intégration': 'Migrations, intégration, citoyenneté',
  'Démocraties et sujets informationnels': 'Démocratie et information',
  "Administration territoriale de l'Etat": 'Administration territoriale',
  "Administration territoriale de l'État": 'Administration territoriale',
  'Radicalités / Terrorisme': 'Radicalités et terrorisme',
}
export const domainLabel = d => DOMAIN_LABELS[d] || d



function Arrow() { return <span aria-hidden="true"> →</span> }

const fmt = n => Number(n || 0).toLocaleString('fr-FR')
const coverOf = p => (p?.has_image !== false && p?.image_path ? `.${p.image_path}` : '')

function VideoPill({ id }) {
  const v = VIDEOS[id]
  if (!v) return null
  return <a className="qvl-video-pill" href={v.href} target="_blank" rel="noopener noreferrer" title={v.lead}>
    <span aria-hidden="true"><svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.2-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg></span>Vidéo · {v.duration}
  </a>
}

export default function Home({ data }) {
  const pubs = data.publications || []
  const go = parts => e => { e.preventDefault(); navigate(parts) }
  const [find, setFind] = useState('')

  // Chiffres du contenu : ce que le Lab a analysé, pas seulement le nombre de publications.
  const stats = useMemo(() => {
    const t = data.thesaurus || {}
    return {
      ideas: (data.nodes || []).length,
      passages: (data.contents || []).length,
      subjects: (t.descripteurs || []).length,
      domains: new Set((t.descripteurs || []).map(d => d.domaine)).size,
      orgs: (data.organismes?.organismes || []).length,
    }
  }, [data])

  // Domaines du thésaurus, avec le nombre de publications concernées.
  const domains = useMemo(() => {
    const t = data.thesaurus || {}
    const dom = new Map((t.descripteurs || []).map(d => [d.code, d.domaine]))
    const m = new Map()
    for (const r of t.rattachements || []) {
      const d = dom.get(r.d); if (!d) continue
      if (!m.has(d)) m.set(d, new Set())
      m.get(d).add(r.p)
    }
    return [...m].map(([name, set]) => ({ name, n: set.size })).sort((a, b) => b.n - a.n || a.name.localeCompare(b.name, 'fr'))
  }, [data.thesaurus])

  const latest = useMemo(() => [...pubs].sort((a, b) => String(b.publication_id).localeCompare(String(a.publication_id))).slice(0, 5), [pubs])

  return (
    <main className="home home-v2">
      <section className="home-hero" aria-labelledby="home-title">
        <p className="home-kicker">L’application compagne du bulletin de veille de l’IHEMI</p>
        <h1 id="home-title">Repérer l’essentiel des publications et le réutiliser dans vos travaux.</h1>
        <p className="home-lead">Une sélection de veille de l’IHEMI, analysée publication par publication. Chaque information renvoie à sa publication, à sa page et au passage source.</p>
        <ul className="home-stats" aria-label="Le contenu du Lab">
          <li><strong>{fmt(pubs.length)}</strong><span>publications sélectionnées, une dizaine de plus chaque mois</span></li>
          <li><strong>{fmt(stats.ideas)}</strong><span>idées clés reliées entre elles</span></li>
          <li><strong>{fmt(stats.passages)}</strong><span>passages sources consultables</span></li>
          {stats.subjects > 0 && <li><strong>{fmt(stats.subjects)}</strong><span>sujets indexés, en {stats.domains} domaines</span></li>}
          {stats.orgs > 0 && <li><strong>{fmt(stats.orgs)}</strong><span>organismes producteurs ou cités</span></li>}
        </ul>
        <div className="home-find">
          <form role="search" onSubmit={e => { e.preventDefault(); navigate(find.trim() ? ['publications', 'recherche', find.trim()] : ['publications']) }}>
            <input value={find} onChange={e => setFind(e.target.value)} placeholder="Chercher dans toutes les publications : un sujet, un organisme, un sigle…" aria-label="Chercher dans toutes les publications" />
            <button type="submit">Chercher</button>
          </form>
          <p>La recherche porte sur <strong>tout le corpus</strong> : titres, idées clés, passages, thésaurus et organismes. <a href="#/publications" onClick={go(['publications'])}>Parcourir le catalogue</a></p>
        </div>
      </section>

      {domains.length > 0 && <section className="home-block" aria-labelledby="home-domains">
        <div className="home-block-head"><h2 id="home-domains">Explorer par domaine</h2><span>nombre de publications par domaine</span></div>
        <div className="home-domains">
          {domains.map(d => <a key={d.name} href={`#/publications/domaine/${encodeURIComponent(d.name)}`} onClick={go(['publications', 'domaine', d.name])}>{d.name}<b>{d.n}</b></a>)}
        </div>
      </section>}

      <section className="home-block" aria-labelledby="home-tools">
        <div className="home-block-head"><h2 id="home-tools">Les outils du Lab</h2></div>
        <div className="home-tools">
          <article className="home-tool t-atlas">
            <a href="#/atlas" onClick={go(['atlas'])}><strong>Atlas des expertises</strong><span>Les savoir-faire du ministère que révèlent les publications.</span></a>
            <em>Ne permet pas d’interroger tout le corpus</em>
            <VideoPill id="atlas" />
          </article>
          <article className="home-tool t-explorer">
            <a href="#/explorer" onClick={go(['explorer'])}><strong>Explorer une publication</strong><span>Qui agit, face à quel problème, avec quelles réponses.</span></a>
            <em>Une publication à la fois</em>
            <VideoPill id="explorer" />
          </article>
          <article className="home-tool t-atelier">
            <a href="#/atelier" onClick={go(['atelier'])}><strong>Atelier de veille</strong><span>Construire vos travaux avec une IA qui s’appuie sur les publications. Textes à relire avant usage.</span></a>
            <em>Sur les publications que vous choisissez</em>
            <VideoPill id="atelier" />
          </article>
          <article className="home-tool t-documents">
            <a href="#/documents" onClick={go(['documents'])}><strong>D’un document à l’autre</strong><span>Frise, notions suivies, arbre des recommandations.</span></a>
            <em>Liens entre publications</em>
            <VideoPill id="documents" />
          </article>
        </div>
      </section>

      <section className="home-block" aria-labelledby="home-latest">
        <div className="home-block-head"><h2 id="home-latest">Derniers ajouts</h2><a href="#/publications" onClick={go(['publications'])}>Voir les {pubs.length} publications</a></div>
        <div className="home-latest">
          {latest.map(p => <a key={p.publication_id} href={`#/explorer/${p.publication_id}`} onClick={go(['explorer', p.publication_id])}>
            {coverOf(p) ? <img src={coverOf(p)} alt="" loading="lazy" /> : <span className="home-latest-ph" aria-hidden="true">{p.publication_id}</span>}
            <span className="home-latest-body"><small>{p.type_document} · {String(p.organisme_producteur || '').split(/[;(]/)[0].trim()}</small><strong>{p.titre}</strong></span>
          </a>)}
        </div>
      </section>

      <section className="home-about" aria-label="La démarche">
        <div>
          <h2>D’où viennent ces contenus ?</h2>
          <p>Les publications du bulletin sont la référence : l’application aide à les lire, pas à les remplacer.</p>
        </div>
        <a className="home-cta light" href="#/a-propos" onClick={go(['a-propos'])}>À propos<Arrow /></a>
      </section>
    </main>
  )
}
