import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'
import 'react-photo-album/rows.css'

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
