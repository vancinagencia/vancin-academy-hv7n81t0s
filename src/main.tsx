/* Main entry point for the application - renders the root React component */
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './main.css'

// Render the root React component
createRoot(document.getElementById('root')!).render(<App />)
