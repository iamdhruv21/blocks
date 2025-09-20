import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import ScannerGrid from './ScannerGrid.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ScannerGrid />
  </StrictMode>,
)
