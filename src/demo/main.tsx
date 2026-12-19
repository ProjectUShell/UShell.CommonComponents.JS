import React from 'react'
import ReactDOM from 'react-dom/client'
import Demo from './DemoOverview'

// entry of the component playground (npm run demo) - not part of the library build
ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(<Demo />)
