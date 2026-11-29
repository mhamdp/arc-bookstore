import React from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import '@fontsource-variable/fraunces'
import '@fontsource-variable/plus-jakarta-sans'
import './styles.css'
import App from './App.jsx'
import { AppProvider } from './store.jsx'
createRoot(document.getElementById('root')).render(<HashRouter><AppProvider><App /></AppProvider></HashRouter>)
