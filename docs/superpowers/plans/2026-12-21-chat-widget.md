# Виджет чата ИИ-ассистента: план реализации

**Goal:** виджет чата на демо-странице с имитацией ответов ИИ.
**Spec:** `../specs/2026-12-21-chat-widget-design.md`
**Tech Stack:** React, Vite, Vitest, обычный CSS. JavaScript.
**Исполнение:** в этой сессии; репозитория git нет, коммитов нет.

## Global Constraints

- Только фронтенд, никаких сетевых запросов.
- Название и оформление Jivo не копируются.
- Интерфейс на русском.

## Review Focus

- Пустое сообщение или только пробелы: не отправляется.
- Повреждённые данные или недоступный localStorage: чат открывается с приветствием.
- Несколько сообщений подряд до ответа: на каждое приходит ответ, «печатает…» гаснет после последнего.
- Перезагрузка во время ожидания ответа: «печатает…» не зависает.
- Длинное слово или ссылка: переносится, окно не растягивается.

## Task 1: логика

**Files:** `src/mocks/replies.js`, `src/services/assistant.js`, `src/services/storage.js`, `src/widget/useChat.js`, тесты рядом (`*.test.js`).

**Interfaces:**
- `findReply(text: string): string`
- `getReply(text: string, {delay}?): Promise<string>`; текст `/ошибка` отклоняет промис (для проверки «Повторить»).
- `load(key, fallback)`, `save(key, value)`: не бросают исключений.
- `useChat(): {messages, isTyping, unread, send(text), sendFile(file), retry(id), requestOperator({name, contact}), markRead(), setOpen(bool)}`

Тесты: подбор по ключевому слову без учёта регистра; ответ по умолчанию; пустой ввод не добавляет сообщение; история восстанавливается; повреждённый JSON даёт fallback; ошибка даёт сообщение с повтором; два быстрых сообщения дают два ответа.

- [ ] тесты, убедиться что падают → реализация → `npm test` проходит

## Task 2: интерфейс

**Files:** `src/widget/{ChatWidget,Launcher,ChatWindow,MessageList,Composer,OperatorForm}.jsx`, `widget.css`, `useTheme.js` (+тест), `src/demo/DemoPage.jsx`, `demo.css`, `src/main.jsx`, `index.html`.

**Interfaces:** `useTheme(): {theme: 'light'|'dark', toggle()}`; без сохранённого выбора берётся `prefers-color-scheme`.

- [ ] тест темы → компоненты и демо → `npm test`, `npm run build`

## Task 3: проверка в браузере

- [ ] открыть, отправить сообщение, быстрый вопрос, форму оператора, обе темы, ширину телефона; консоль без ошибок
