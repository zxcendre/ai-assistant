import { useState } from 'react'

export function OperatorForm({ onSubmit, onCancel }) {
  const [name, setName] = useState('')
  const [contact, setContact] = useState('')

  const submit = (event) => {
    event.preventDefault()
    if (name.trim() && contact.trim()) onSubmit({ name: name.trim(), contact: contact.trim() })
  }

  return (
    <form className="chat-form" onSubmit={submit}>
      <label>
        Имя
        <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} autoFocus />
      </label>
      <label>
        Телефон или e-mail
        <input value={contact} onChange={(e) => setContact(e.target.value)} required maxLength={80} />
      </label>
      <div className="chat-form-actions">
        <button type="submit">Отправить заявку</button>
        <button type="button" className="chat-ghost" onClick={onCancel}>
          Отмена
        </button>
      </div>
    </form>
  )
}
