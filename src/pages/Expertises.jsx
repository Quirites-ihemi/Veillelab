import React, { useEffect, useMemo, useRef, useState } from 'react'
import Icon from '../components/Icon.jsx'
import ExportShare from '../components/ExportShare.jsx'
import { exportDocx, exportSvgPng, printSvgPdf, sourceLink, pubLabel } from '../utils/knowledgeExport.js'
import ExpertiseConstellation from '../components/ExpertiseConstellation.jsx'
import AtlasGuide from '../components/AtlasGuide.jsx'
import {
  expertiseGephiLayout,
  expertiseClusters,
} from '../components/expertiseGephiLayout.js'
import { atlasClusterColor } from '../components/atlasPalette.js'
import { normalize, sentenceCase } from '../lib/text.js'
import { navigate } from '../lib/router.js'
import { ATLAS_THEME_EXAMPLES, findDocumentedTopics, findThematicExpertises } from '../lib/atlasThematicSearch.js'
import { searchMatcher } from '../lib/searchFamilies.js'
// Feuilles historiques conservées : d'autres règles globales peuvent en
// dépendre. Le nouvel Atlas n'utilise que des classes « atlas-* ».
import '../expertises-fenetres-originales.css'
import '../eclaireur.css'
// Polices embarquées (latin uniquement) : Manrope pour l'interface,
// Source Serif 4 pour les titres. Aucun appel réseau externe.
import '@fontsource/manrope/latin-400.css'
import '@fontsource/manrope/latin-500.css'
import '@fontsource/manrope/latin-600.css'
import '@fontsource/manrope/latin-700.css'
import '@fontsource/source-serif-4/latin-500.css'
import '@fontsource/source-serif-4/latin-600.css'
import '@fontsource/source-serif-4/latin-400-italic.css'
import '../atlas-expertises.css'

const familyColor = {
  'Instrument / dispositif': '#9B7BFF',
  'Méthode / savoir-faire': '#FFC24A',
  'Problème public': '#2EF0C3',
}

const MINISTRY_ENTITIES = new Set([
  'Centre de recherche de la Gendarmerie nationale',
  'Service statistique ministériel de la sécurité intérieure',
  'Inspection générale de l’administration',
  'Commandement du ministère de l’Intérieur dans le cyberespace / Centre d’analyse des cybermenaces',
  'École nationale supérieure de la police',
  'Centre d’analyse et de lutte contre les atteintes aux élus',
  'Direction générale des étrangers en France',
  'Préfecture de la région Auvergne-Rhône-Alpes',
  'Direction générale de la sécurité intérieure',
])

function Accordion({ title, count, children, defaultOpen = false, className = '' }) {
  const [open, setOpen] = useState(defaultOpen)

  return (
    <div className={`atlas-accordion ${open ? 'open' : ''} ${className}`}>
      <button type="button" onClick={() => setOpen(v => !v)} aria-expanded={open}>
        <span>
          {title}
          {count !== undefined && <b className="atlas-accordion-count">{count}</b>}
        </span>
        <span aria-hidden="true" className="atlas-accordion-chevron">⌄</span>
      </button>

      {open && (
        <div className="atlas-accordion-body">
          {children}
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Panneau gauche — Communautés d'expertise (clusters réels du layout Gephi)
// ---------------------------------------------------------------------------
function CommunitiesPanel({
  open,
  onToggle,
  communities,
  totalInCommunities,
  isolatedCount,
  activeId,
  hoverId,
  onHover,
  onOpen,
  onOverview,
  guideTarget,
}) {
  const [query, setQuery] = useState('')

  const visible = useMemo(() => {
    const q = normalize(query)
    // Les familles sans expertise (avec les filtres en cours) ne sont pas listées.
    const withItems = communities.filter(c => c.count !== 0)
    return q
      ? withItems.filter(c => normalize(c.label).includes(q))
      : withItems
  }, [communities, query])

  if (!open) {
    return (
      <aside className="atlas-communities is-collapsed" aria-label="Familles d’expertises (panneau replié)">
        <button
          type="button"
          className="atlas-communities-expand"
          onClick={onToggle}
          aria-label="Déplier le panneau Familles d’expertises"
          title="Déplier le panneau Familles d’expertises"
        >
          <span aria-hidden="true">»</span>
          <span className="atlas-communities-vertical">Familles d’expertises</span>
        </button>
        <div className="atlas-communities-dots" aria-hidden="true">
          {communities.map(c => (
            <i key={c.id} style={{ background: c.color, boxShadow: `0 0 8px ${c.color}` }} />
          ))}
        </div>
      </aside>
    )
  }

  return (
    <aside className={`atlas-communities ${guideTarget ? 'atlas-guide-target' : ''}`} aria-label="Familles d’expertises">
      <header className="atlas-panel-head">
        <h2><i aria-hidden="true" />Familles d’expertises</h2>
        <button
          type="button"
          className="atlas-icon-button"
          onClick={onToggle}
          aria-label="Replier le panneau Familles d’expertises"
          title="Replier le panneau"
        >
          «
        </button>
      </header>

      <div className="atlas-input-wrap">
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Trouver une famille"
          aria-label="Rechercher une famille"
        />
        <Icon name="search" size={17} />
      </div>

      <ul className="atlas-community-list">
        {!query && (
          <li>
            <button
              type="button"
              className={`atlas-community ${activeId === null ? 'is-active' : ''}`}
              onClick={onOverview}
            >
              <i className="atlas-community-dot all" aria-hidden="true" />
              <span className="atlas-community-name">Toutes les familles</span>
              <b>{totalInCommunities}</b>
            </button>
          </li>
        )}

        {visible.map(c => (
          <li key={c.id}>
            <button
              type="button"
              className={`atlas-community ${activeId === c.id ? 'is-active' : ''} ${hoverId === c.id ? 'is-hover' : ''}`}
              disabled={c.count === 0}
              onMouseEnter={() => onHover(c.id)}
              onMouseLeave={() => onHover(null)}
              onFocus={() => onHover(c.id)}
              onBlur={() => onHover(null)}
              onClick={() => onOpen(c.id)}
              title={c.count === 0 ? 'Aucune expertise avec les filtres actuels' : `Explorer : ${c.label}`}
            >
              <i
                className="atlas-community-dot"
                style={{ background: c.color, boxShadow: `0 0 10px ${c.color}` }}
                aria-hidden="true"
              />
              <span className="atlas-community-name">
                {c.label}
                {c.transdirectional && <em>Partagée entre plusieurs directions</em>}
              </span>
              <b>{c.count}</b>
            </button>
          </li>
        ))}

        {visible.length === 0 && (
          <li className="atlas-community-empty">Aucune famille ne correspond à « {query} ».</li>
        )}
      </ul>

      {isolatedCount > 0 && (
        <p className="atlas-isolated-note">
          <i aria-hidden="true" />
          {isolatedCount} expertise{isolatedCount > 1 ? 's' : ''} isolée{isolatedCount > 1 ? 's' : ''}, rattachée{isolatedCount > 1 ? 's' : ''} à aucune famille, figure{isolatedCount > 1 ? 'nt' : ''} aussi sur le graphe.
        </p>
      )}
    </aside>
  )
}

// ---------------------------------------------------------------------------
// Fiche détaillée d'une expertise (contenu identique à l'ancien volet)
// ---------------------------------------------------------------------------
function ExpertiseCard({ selected, data, onClose, onOpen, guideTarget }) {
  const layout = expertiseGephiLayout[selected.id]
  const cluster = layout
    ? expertiseClusters.find(c => c.id === layout.cluster)
    : null

  return (
    <article className={`atlas-card ${guideTarget ? 'atlas-guide-target' : ''}`} aria-label={`Fiche : ${selected.label}`}>
      <button
        type="button"
        className="atlas-card-close"
        onClick={onClose}
        aria-label="Fermer la fiche"
      >
        <Icon name="close" size={18} />
      </button>

      <div className="atlas-card-type">
        <i style={{ background: familyColor[selected.family] || '#FFC24A' }} />
        {selected.family}
      </div>

      <h2>{selected.label}</h2>

      {selected.definition && (
        <p className="atlas-card-definition">
          {selected.definition}
        </p>
      )}

      {cluster && (
        <Accordion title="Cluster">
          <p className="atlas-card-cluster">
            <i style={{ background: atlasClusterColor(cluster.id), boxShadow: `0 0 8px ${atlasClusterColor(cluster.id)}` }} />
            <span>
              {cluster.label}
              {cluster.transdirectional && <em>Partagée entre plusieurs directions</em>}
            </span>
          </p>
        </Accordion>
      )}

      <Accordion title="Entité(s)" count={(selected.entities || []).length}>
        <div className="atlas-chips">
          {(selected.entities || []).length === 0 && <span className="atlas-muted">Non renseignée</span>}
          {(selected.entities || []).map(x => (
            <span className="atlas-chip" key={x}>
              {x}
            </span>
          ))}
        </div>
      </Accordion>

      <Accordion title="Expertises directement associées" count={(selected.associated || []).filter(a => data.expertise_nodes.some(x => x.id === a.id)).slice(0, 12).length}>
        <div className="atlas-chips">
          {(selected.associated || [])
            .slice(0, 12)
            .map(a => {
              const n = data.expertise_nodes.find(
                x => x.id === a.id
              )

              return n ? (
                <button
                  type="button"
                  className="atlas-chip clickable"
                  key={a.id}
                  onClick={() => onOpen(n)}
                >
                  {n.label}
                </button>
              ) : null
            })}
          {(selected.associated || []).length === 0 && <span className="atlas-muted">Aucune</span>}
        </div>
      </Accordion>

      <Accordion title="Domaines mobilisés" count={(selected.domains || []).length}>
        <div className="atlas-chips">
          {(selected.domains || []).map(x => (
            <span className="atlas-chip" key={x}>
              {x}
            </span>
          ))}
          {(selected.domains || []).length === 0 && <span className="atlas-muted">Non renseignés</span>}
        </div>
      </Accordion>

      <Accordion title="Publications associées" count={(selected.publications || []).length}>
      <div className="atlas-publications">
        {(selected.publications || []).length === 0 && <span className="atlas-muted">Aucune publication associée</span>}
        {(selected.publications || [])
          .map(p => {
            const href = p.url_contenu || p.url_source

            const content = (
              <>
                {p.image_path ? (
                  <img
                    src={`.${p.image_path}`}
                    alt=""
                  />
                ) : (
                  <div className="atlas-pub-placeholder">
                    {p.publication_id}
                  </div>
                )}

                <div>
                  <strong>
                    {sentenceCase(p.titre)}
                  </strong>

                  <small>
                    {p.organisme} · {p.annee}
                  </small>
                </div>
              </>
            )

            return href ? (
              <a
                className="atlas-publication"
                key={p.publication_id}
                href={href}
                target="_blank"
                rel="noreferrer"
                title="Ouvrir la publication dans un nouvel onglet"
              >
                {content}
              </a>
            ) : (
              <div className="atlas-publication" key={p.publication_id}>
                {content}
              </div>
            )
          })}
      </div>
      </Accordion>
    </article>
  )
}

export default function Expertises({ data, focusExpertiseId = null, focusToken = 0, onSelectExpertise, initialEntity = null, initialFamily = null }) {
  const [selected, setSelected] = useState(null)
  const [search, setSearch] = useState('')
  const [searchFocused, setSearchFocused] = useState(false)
  const [entity, setEntity] = useState(initialEntity || 'Toutes les entités')
  const [family, setFamily] = useState(initialFamily || 'Tous')
  // Le guide ne s'ouvre plus de lui-même : sa pastille « ? » permet de l'ouvrir.
  const [eclaireurCollapsed, setEclaireurCollapsed] = useState(true)
  const [eclaireurStep, setEclaireurStep] = useState(1)
  const [eclaireurCluster, setEclaireurCluster] = useState(null)
  const [understandOpen, setUnderstandOpen] = useState(false)
  const [communitiesOpen, setCommunitiesOpen] = useState(true)
  const [panelHoverCluster, setPanelHoverCluster] = useState(null)
  const [graphHoverCluster, setGraphHoverCluster] = useState(null)
  const [focusRequest, setFocusRequest] = useState(null)

  const [resetToken, setResetToken] = useState(0)
  const [fitToken, setFitToken] = useState(0)
  const sideRef = useRef(null)
  const screenRef = useRef(null)
  const stageRef = useRef(null)

  useEffect(() => { if (initialEntity !== null) setEntity(initialEntity); if (initialFamily !== null) setFamily(initialFamily) }, [initialEntity, initialFamily])

  // Arrivée depuis l’onglet 2 (« Voir dans l’Atlas ») : on ouvre la fiche.
  useEffect(() => {
    if (!focusExpertiseId) { if (onSelectExpertise) setSelected(null); return }
    const node = data.expertise_nodes.find(n => n.id === focusExpertiseId)
    if (node) setSelected(node)
  }, [focusExpertiseId, focusToken]) // eslint-disable-line react-hooks/exhaustive-deps

  // L'expertise ouverte est reportée dans l'adresse (#/atlas/ME…), pour la partager.
  const lastSelectedId = useRef(undefined)
  useEffect(() => {
    const id = selected?.id || ''
    const previous = lastSelectedId.current
    lastSelectedId.current = id
    if (!onSelectExpertise || previous === undefined || previous === id) return
    if (id !== (focusExpertiseId || '')) onSelectExpertise(id)
  }, [selected]) // eslint-disable-line react-hooks/exhaustive-deps

  const entities = useMemo(
    () => [
      'Toutes les entités',
      ...new Set(
        data.expertise_nodes
          .flatMap(n => n.entities || [])
          .filter(x => MINISTRY_ENTITIES.has(x))
      ),
    ].sort((a, b) => a.localeCompare(b, 'fr')),
    [data]
  )

  const filtered = useMemo(
    () =>
      data.expertise_nodes.filter(
        n =>
          (
            entity === 'Toutes les entités' ||
            (n.entities || []).includes(entity)
          ) &&
          (
            family === 'Tous' ||
            n.family === family
          )
      ),
    [data, entity, family]
  )

  const documented = useMemo(
    () => findDocumentedTopics(data, search),
    [data, search]
  )
  const found = useMemo(
    () => findThematicExpertises(filtered, documented, search),
    [filtered, documented, search]
  )

  const openDocument = match => {
    const pub = match.publication
    const node = match.nodes?.[0]
    if (pub.has_graph) {
      navigate(['explorer', pub.publication_id, node?.node_id])
    } else {
      const url = pub.url_contenu || pub.url_source
      if (url) window.open(url, '_blank', 'noopener,noreferrer')
    }
    setSearchFocused(false)
  }

  const visibleEdges = useMemo(() => {
    const ids = new Set(filtered.map(n => n.id))

    return data.expertise_edges.filter(
      e => ids.has(e.source) && ids.has(e.target)
    )
  }, [filtered, data])

  // Communautés réelles : les 15 clusters nommés du layout Gephi, avec leur
  // nombre de micro-expertises calculé sur les nœuds actuellement filtrés.
  const communities = useMemo(() => {
    const counts = new Map()
    filtered.forEach(n => {
      const c = expertiseGephiLayout[n.id]?.cluster
      if (c === undefined) return
      counts.set(c, (counts.get(c) || 0) + 1)
    })

    return expertiseClusters
      .map(c => ({
        id: c.id,
        label: c.label,
        transdirectional: Boolean(c.transdirectional),
        color: atlasClusterColor(c.id),
        count: counts.get(c.id) || 0,
      }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'fr'))
  }, [filtered])

  const namedIds = useMemo(() => new Set(expertiseClusters.map(c => c.id)), [])
  const totalInCommunities = communities.reduce((a, c) => a + c.count, 0)
  const isolatedCount = filtered.filter(n => {
    const c = expertiseGephiLayout[n.id]?.cluster
    return c !== undefined && !namedIds.has(c)
  }).length

  const openExpertise = node => {
    setSelected(node)
    // Pendant le parcours guidé, L'Éclaireur vient se placer près de la
    // fiche. S'il a été réduit, il reste discret.
    if (node && !eclaireurCollapsed) {
      setEclaireurStep(4)
    }
  }

  // La fiche s'ouvre sous L'Éclaireur : on la fait défiler en vue.
  useEffect(() => {
    if (!selected || !sideRef.current) return
    sideRef.current.scrollTo?.({ top: 0, behavior: 'smooth' })
  }, [selected])

  const handleClusterChange = cluster => {
    setEclaireurCluster(cluster)

    if (cluster && !eclaireurCollapsed && eclaireurStep === 3) {
      setEclaireurStep(4)
    }

    if (!cluster && !selected && eclaireurStep === 4) {
      setEclaireurStep(3)
    }
  }

  const nextEclaireur = () => {
    if (eclaireurStep < 4) {
      setEclaireurStep(step => step + 1)
    } else {
      setEclaireurCollapsed(true)
    }
  }

  const previousEclaireur = () => {
    setEclaireurStep(step => Math.max(1, step - 1))
    setEclaireurCollapsed(false)
  }

  const clear = () => {
    setSelected(null)
    setSearch('')
    setEntity('Toutes les entités')
    setFamily('Tous')
    setEclaireurCluster(null)
    setPanelHoverCluster(null)
    setResetToken(x => x + 1)
  }

  const requestCluster = id => {
    setFocusRequest(current => ({ id, token: (current?.token || 0) + 1 }))
  }

  const guideActive = !eclaireurCollapsed

  return (
    <main
      ref={screenRef}
      className={`expertise-screen atlas-screen ${communitiesOpen ? '' : 'communities-collapsed'} ${selected ? 'has-card' : ''}`}
    >
      <div className={`atlas-toolbar ${guideActive && eclaireurStep === 2 ? 'atlas-guide-target' : ''}`} role="search">
        <div className="atlas-search">
          <Icon name="search" size={18} />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setTimeout(() => setSearchFocused(false), 150)}
            onKeyDown={e => {
              if (e.key === 'Enter') {
                const direct = found.find(match => match.kind === 'direct')
                if (direct) {
                  openExpertise(direct.expertise)
                  setSearch('')
                } else if (documented[0]) {
                  openDocument(documented[0])
                } else if (found[0]) {
                  openExpertise(found[0].expertise)
                  setSearch('')
                }
              }
              if (e.key === 'Escape') setSearch('')
            }}
            placeholder="Rechercher une expertise ou un sujet documenté…"
            aria-label="Rechercher une expertise ou un sujet documenté"
          />

          {searchFocused && (
            <div className="atlas-search-results atlas-thematic-results" role="region" aria-label="Résultats de la recherche">
              {!search.trim() ? (
                <div className="atlas-thematic-examples">
                  <p className="atlas-thematic-title">Exemples de thèmes à explorer</p>
                  <div className="atlas-thematic-chips">
                    {ATLAS_THEME_EXAMPLES.map(example => (
                      <button
                        type="button"
                        key={example.label}
                        onMouseDown={e => e.preventDefault()}
                        onClick={() => setSearch(example.query)}
                      >{example.label}</button>
                    ))}
                  </div>
                  <p className="atlas-thematic-note">La recherche porte sur les intitulés des expertises et les publications et nœuds présents dans le corpus.</p>
                </div>
              ) : (
                <>
                  {searchMatcher(search).alsoSearched.length > 0 && (
                    <p className="atlas-thematic-note atlas-search-also">Inclut aussi : {searchMatcher(search).alsoSearched.join(', ')}</p>
                  )}
                  <section className="atlas-thematic-section" aria-label="Expertises correspondantes">
                    <h3>Expertises ministérielles</h3>
                    {found.length ? found.map(({ expertise, kind, viaPublication }) => {
                      const c = expertiseGephiLayout[expertise.id]?.cluster
                      return (
                        <button
                          type="button"
                          key={expertise.id}
                          onMouseDown={e => e.preventDefault()}
                          onClick={() => { openExpertise(expertise); setSearch(''); setSearchFocused(false) }}
                        >
                          <i style={{ background: atlasClusterColor(c) }} aria-hidden="true" />
                          <span>
                            {expertise.label}
                            <small>{kind === 'direct'
                              ? `Correspondance directe · ${expertise.family}`
                              : kind === 'theme'
                                ? `Élargissement thématique de recherche · ${expertise.family}`
                                : `Correspondance indirecte : publication associée « ${sentenceCase(viaPublication?.titre || '')} »`}</small>
                          </span>
                        </button>
                      )
                    }) : <p className="atlas-muted">Aucune expertise correspondante avec les filtres actuels.</p>}
                  </section>
                  <section className="atlas-thematic-section" aria-label="Publications et connaissances">
                    <h3>Publications et connaissances</h3>
                    {documented.length ? documented.map(match => {
                      const pub = match.publication
                      const node = match.nodes[0]
                      return (
                        <button
                          type="button"
                          key={pub.publication_id}
                          onMouseDown={e => e.preventDefault()}
                          onClick={() => openDocument(match)}
                          disabled={!pub.has_graph && !(pub.url_contenu || pub.url_source)}
                        >
                          <i className="atlas-thematic-document-dot" aria-hidden="true" />
                          <span>
                            {sentenceCase(pub.titre)}
                            <small>{node ? `Sujet documenté : ${node.libelle}` : 'Correspondance avec le titre de la publication'}</small>
                            {node?.page_source && <small>Preuve : {/^\d+:\d+/.test(node.page_source) ? 'timecode' : 'p.'} {node.page_source}</small>}
                            <small className="atlas-thematic-destination">{pub.has_graph ? 'Explorer le nœud et sa preuve dans l’onglet Publications' : 'Consulter la publication source'}</small>
                          </span>
                        </button>
                      )
                    }) : <p className="atlas-muted">Aucune publication ou connaissance ne correspond à ce terme ou à ses variantes de recherche.</p>}
                  </section>
                  <p className="atlas-thematic-note">La recherche peut être élargie à des termes associés (drogues, stupéfiants, narcotrafic). Cela ne crée aucune relation entre les nœuds du graphe.</p>
                </>
              )}
            </div>
          )}
        </div>

        <label className="atlas-select">
          <span>Entité</span>
          <select
            value={entity}
            onChange={e => {
              setEntity(e.target.value)
              setSelected(null)
            }}
          >
            {entities.map(x => (
              <option key={x}>
                {x}
              </option>
            ))}
          </select>
        </label>

        <label className="atlas-select atlas-select-type">
          <span>Type d’expertise</span>
          <select
            value={family}
            onChange={e => {
              setFamily(e.target.value)
              setSelected(null)
            }}
          >
            <option>Tous</option>
            <option>Instrument / dispositif</option>
            <option>Méthode / savoir-faire</option>
            <option>Problème public</option>
          </select>
        </label>

        <div className="atlas-counters" aria-label="Statistiques du graphe">
          <span><strong>{filtered.length}</strong> expertise{filtered.length > 1 ? 's' : ''}</span>
          <span aria-hidden="true">·</span>
          <span><strong>{visibleEdges.length}</strong> lien{visibleEdges.length > 1 ? 's' : ''}</span>
        </div>

        <p className="qvl-scope-note">L’Atlas présente les expertises repérées dans les publications ; il ne permet pas d’interroger l’ensemble du corpus. Pour chercher un sujet dans toutes les publications → <a href="#/publications">Catalogue</a></p>

        <ExportShare
          shareParts={['atlas', 'vue', entity, family, selected?.id || '']}
          label={selected?.label || 'Atlas des expertises ministérielles'}
          formats={[
            { label: 'Graphe · PNG', action: () => exportSvgPng(stageRef.current?.querySelector('svg.atlas-svg'), 'expertises_graphe') },
            { label: 'Graphe · PDF (impression)', action: () => printSvgPdf(stageRef.current?.querySelector('svg.atlas-svg'), 'Atlas des expertises ministérielles') },
            ...(selected ? [{ label: 'Fiche expertise · Word', action: () => exportDocx(`Expertise_${selected.id}`, selected.label, [
              { text: `${selected.family || ''} · ${selected.id}` },
              { text: selected.definition || 'Définition non renseignée.' },
              { heading: true, text: 'Expertises associées' },
              ...(selected.associated || []).map(a => ({ text: data.expertise_nodes.find(n => n.id === a.id)?.label || a.id })),
              { heading: true, text: 'Publications associées' },
              ...(selected.publications || []).flatMap(pub => [{ text: pubLabel(pub) }, ...(sourceLink(pub) ? [{ text: `Source : ${sourceLink(pub)}` }] : [])]),
            ]) }] : []),
          ]}
        />
        <div className="atlas-toolbar-actions">
          <button type="button" className="atlas-btn ghost" onClick={() => setFitToken(x => x + 1)} title="Ajuster à l’écran">
            <Icon name="target" size={16} />
            <span>Ajuster</span>
          </button>
          <button type="button" className="atlas-btn outline" onClick={clear}>
            <Icon name="reset" size={16} />
            <span>Réinitialiser</span>
          </button>
        </div>
      </div>

      <div className="atlas-body">
        <CommunitiesPanel
          open={communitiesOpen}
          onToggle={() => setCommunitiesOpen(v => !v)}
          communities={communities}
          totalInCommunities={totalInCommunities}
          isolatedCount={isolatedCount}
          activeId={eclaireurCluster?.id ?? null}
          hoverId={panelHoverCluster ?? graphHoverCluster}
          onHover={setPanelHoverCluster}
          onOpen={requestCluster}
          onOverview={() => requestCluster(null)}
          guideTarget={guideActive && (eclaireurStep === 2 || eclaireurStep === 3)}
        />

        <section className="atlas-stage" ref={stageRef} aria-label="Graphe des expertises">
          <ExpertiseConstellation
            nodes={filtered}
            edges={visibleEdges}
            selected={selected}
            onSelect={openExpertise}
            onClusterChange={handleClusterChange}
            onHoverCluster={setGraphHoverCluster}
            highlightClusterId={panelHoverCluster}
            focusClusterRequest={focusRequest}
            guideOverviewStep={
              guideActive && eclaireurStep === 3 && !selected
                ? 2
                : null
            }
            guidePulseNode={
              guideActive &&
              eclaireurStep === 4 &&
              !selected &&
              Boolean(eclaireurCluster)
            }
            resetToken={resetToken}
            fitToken={fitToken}
          />
        </section>

        {selected && (
          <aside className="atlas-side" ref={sideRef} aria-label="Fiche de l’expertise">
            <ExpertiseCard
              selected={selected}
              data={data}
              onClose={() => setSelected(null)}
              onOpen={openExpertise}
              guideTarget={false}
            />
          </aside>
        )}
      </div>

      <AtlasGuide
        step={eclaireurStep}
        collapsed={eclaireurCollapsed}
        selected={selected}
        activeCluster={eclaireurCluster?.id ?? null}
        onNext={nextEclaireur}
        onPrevious={previousEclaireur}
        onCollapse={() => setEclaireurCollapsed(true)}
        onExpand={() => setEclaireurCollapsed(false)}
        understandOpen={understandOpen}
        setUnderstandOpen={setUnderstandOpen}
        screenRef={screenRef}
        stageRef={stageRef}
        relayoutKey={`${entity}|${family}|${communitiesOpen}|${resetToken}|${fitToken}`}
      />
    </main>
  )
}
