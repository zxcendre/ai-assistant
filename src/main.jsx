import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { DemoPage } from './demo/DemoPage.jsx'
import { ChatWidget } from './widget/ChatWidget.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <DemoPage />
    <ChatWidget />
  </StrictMode>,
)
