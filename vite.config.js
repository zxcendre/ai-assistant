import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { createAssistant } from './server/assistant.js'
import { createChatHandler } from './server/chatHandler.js'

// Подключает /api/chat к dev-серверу и к `vite preview`. Ключи остаются на сервере.
function chatApi(env) {
  const attach = (server) => {
    server.middlewares.use('/api/chat', createChatHandler({ reply: createAssistant(env) }))
  }
  return { name: 'chat-api', configureServer: attach, configurePreviewServer: attach }
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), chatApi(loadEnv(mode, process.cwd(), ['OPENROUTER_', 'TAVILY_', 'GEMINI_', 'ASSISTANT_']))],
  test: { environment: 'jsdom' },
}))
