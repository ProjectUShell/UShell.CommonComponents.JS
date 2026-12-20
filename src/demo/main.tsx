import React from 'react'
import ReactDOM from 'react-dom/client'
import DocsApp from './docs/DocsApp'

// entry of the component documentation (npm run demo) - not part of the library build
ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(<DocsApp />)
