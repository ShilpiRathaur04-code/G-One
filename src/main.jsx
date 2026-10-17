import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

try {
  window.localStorage.removeItem('g-one-demo-profiles')
} catch (error) {
  console.error('Could not remove legacy plaintext demo profiles from localStorage:', error)
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
