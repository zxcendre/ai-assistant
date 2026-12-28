import { products, workshop } from './shop.js'

// Тексты ассистента «Ника» и мок-ответы (ASSISTANT_MOCK=1).
export const greeting = 'Здравствуйте! Я Ника, консультант по автотоварам. Помогу выбрать масло, шины, аккумулятор и другое для вашей машины.'

export const quickReplies = ['Какое масло выбрать?', 'Есть зимние шины?', 'Нужен аккумулятор', 'Позвать оператора']

const offer = (word) =>
  products
    .filter((p) => p.name.toLowerCase().startsWith(word))
    .map((p) => `${p.name} — ${p.price}, ${p.stock}.`)
    .join('\n\n')

// Ключевые слова сравниваются с началом слов вопроса.
export const rules = {
  oil: { keywords: ['масл'], answer: offer('моторное масло') },
  tires: { keywords: ['шин', 'резин'], answer: offer('шина') },
  battery: { keywords: ['аккумулятор'], answer: offer('аккумулятор') },
  wipers: { keywords: ['щётк', 'щетк', 'дворник'], answer: offer('щётки') },
  price: {
    keywords: ['цен', 'стоит', 'стоимост'],
    answer: 'Напишите, какой товар вас интересует: масло, шины, аккумулятор или щётки, и я назову цену.',
  },
  file: {
    keywords: ['файл'],
    answer: 'Файл вижу. Это демо, поэтому он никуда не загружается.',
  },
  hello: {
    keywords: ['привет', 'здравств', 'добрый'],
    answer: 'Здравствуйте! Какой автотовар вам подобрать?',
  },
}

// Ответ на любой вопрос не об автотоварах. Его же использует настоящий ИИ.
export const redirectReply = `Я помогаю только с товарами для автомобилей. По этому вопросу позвоните в автомастерскую: ${workshop.phone}.`

export const defaultReply = redirectReply

export const errorReplies = {
  no_key: 'Ассистент ещё не настроен: на сервере нет ключа ИИ.',
  rate_limit: 'Слишком много вопросов подряд. Попробуйте через минуту.',
  rejected: 'Сервис ИИ отклонил запрос. Можно позвать оператора.',
  blocked: 'На этот вопрос я ответить не могу. Попробуйте спросить иначе.',
  unavailable: 'Не получилось получить ответ.',
}

export function findReply(text) {
  const words = text.toLowerCase().split(/[^\p{L}]+/u)
  const rule = Object.values(rules).find((r) => r.keywords.some((k) => words.some((w) => w.startsWith(k))))
  return rule ? rule.answer : defaultReply
}
