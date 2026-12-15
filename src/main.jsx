import React from 'react'
import ReactDOM from 'react-dom/client'
import App from '@/App.jsx'
import '@/index.css'
import { prototypeSite } from '@/lib/productPath'
import { preserveHomeReturnOnReload } from '@/components/storefront/homeReturn'
import { resetVisitOnReload } from '@/components/storefront/homeRotation'

if (prototypeSite) {
  preserveHomeReturnOnReload()
  resetVisitOnReload()
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <App />
)
