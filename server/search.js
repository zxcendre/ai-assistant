// Поиск в интернете через Tavily. Чтобы сменить поисковик, достаточно этого файла.
const URL = 'https://api.tavily.com/search'
const PERIODS = ['day', 'week', 'month', 'year']
const SNIPPET = 700
const TIMEOUT_MS = 10_000

export const MAX_SEARCHES = 2 // на один вопрос посетителя

export const searchTool = {
  name: 'web_search',
  description:
    'Поиск сведений об автотоварах в интернете: характеристики, совместимость, допуски, отзывы. Для других тем не используй.',
  parameters: {
    type: 'object',
    properties: {
      query: { type: 'string', description: 'Короткий поисковый запрос' },
      news: { type: 'boolean', description: 'true — искать среди новостей СМИ' },
      period: { type: 'string', enum: PERIODS, description: 'Насколько свежие новости нужны; без новостей не указывай' },
    },
    required: ['query'],
  },
}

export function createSearch({ apiKey, fetch = globalThis.fetch, log = console.error }) {
  if (!apiKey) return null
  if (!apiKey.startsWith('tvly-')) {
    log('[chat] поиск выключен: TAVILY_API_KEY должен начинаться с tvly-, похоже, вписан ключ другого сервиса')
    return null
  }

  // Возвращает текст для модели. Сбой тоже описывается текстом, чтобы ассистент честно о нём сказал.
  return async ({ query, news, period } = {}) => {
    if (typeof query !== 'string' || !query.trim()) return 'Пустой запрос.'
    try {
      const response = await fetch(URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          query: query.slice(0, 300),
          topic: news ? 'news' : 'general',
          time_range: PERIODS.includes(period) ? period : undefined,
          search_depth: 'basic',
          max_results: 5,
          include_published_date: true,
        }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const { results } = await response.json()
      if (!results.length) return 'Ничего не найдено.'
      return results
        .map((r) => `${r.title}\nДата: ${r.published_date ?? 'неизвестна'}\nСсылка: ${r.url}\n${(r.content ?? '').slice(0, SNIPPET)}`)
        .join('\n\n')
    } catch (error) {
      log(`[chat] поиск: ${error.message}`)
      return 'Поиск сейчас недоступен. Скажи об этом и не выдумывай свежие сведения.'
    }
  }
}
