import React from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import '@fontsource-variable/fraunces'
import '@fontsource-variable/plus-jakarta-sans'
import './styles.css'
import './v2.css'
import App from './App.jsx'
import { AppProvider } from './store.jsx'
try { const t = localStorage.getItem('shelfy-theme'); if (t) document.documentElement.dataset.theme = t } catch {}
createRoot(document.getElementById('root')).render(<HashRouter><AppProvider><App /></AppProvider></HashRouter>)
