import { installGlobalTracking } from './lib/analytics'
import { installSuggestions } from './lib/suggestions'
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './styles.css'
import './responsive.css'

// Rien n'est conservé après la fermeture de l'onglet : on efface ce que
// les versions précédentes avaient laissé durablement dans le navigateur.
try {
  for (const key of Object.keys(localStorage)) {
    if (key.startsWith('qvl:') || key.startsWith('quirites:')) localStorage.removeItem(key)
  }
} catch { /* stockage indisponible */ }

// Liens sans « # » (bulletin Word, PDF, courriel) : …/Veillelab/?vue=documents/frise
// ouvre directement l'écran demandé. Word sépare ou encode le « # », ce qui
// ramenait le lecteur à la page de titre.
try {
  const vue = new URLSearchParams(window.location.search).get('vue')
  if (vue && !window.location.hash) {
    const cible = vue.replace(/^[#/]+|\/+$/g, '')
    window.history.replaceState(null, '', window.location.pathname + '#/' + cible)
  }
} catch { /* adresse inhabituelle : on garde l'accueil */ }

installGlobalTracking()
installSuggestions()

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
