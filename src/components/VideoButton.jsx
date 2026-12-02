import React from 'react'
import { VIDEOS, TAB_VIDEO } from '../lib/videos.js'
import { parseHash, VIEW_TO_TAB } from '../lib/router.js'
import '../video-hint.css'

// Gros bouton jaune « Voir la vidéo » de l'onglet en cours (plus d'ouverture automatique).
export function videoForTab(tab) { return VIDEOS[TAB_VIDEO[tab]] || null }
export function currentTab() { return VIEW_TO_TAB[parseHash().view] || 'home' }

export default function VideoButton({ tab, compact = false }) {
  const video = videoForTab(tab ?? currentTab())
  if (!video) return null
  return <a className={`qvl-video-btn${compact ? ' is-compact' : ''}`} href={video.href} target="_blank" rel="noopener noreferrer" title={video.lead}>
    <span className="qvl-video-btn-play" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.2-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg></span>
    <span className="qvl-video-btn-text"><strong>Voir la vidéo</strong><small>{compact ? video.duration : `Prise en main · ${video.duration}`}</small></span>
  </a>
}
