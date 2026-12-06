import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import AccessoriesPage from './components/AccessoriesPage'
import './accessories.css'

createRoot(document.getElementById('accessories-root')!).render(
  <StrictMode>
    <AccessoriesPage />
  </StrictMode>,
)
