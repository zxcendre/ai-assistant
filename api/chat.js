import { createAssistant } from '../server/assistant.js'
import { createChatHandler } from '../server/chatHandler.js'

// Функция Vercel для /api/chat. Локально то же самое подключает vite.config.js.
export default createChatHandler({
  reply: createAssistant(process.env),
  getIp: (req) => req.headers['x-real-ip'], // заголовок ставит Vercel, посетитель его не подделает
})
