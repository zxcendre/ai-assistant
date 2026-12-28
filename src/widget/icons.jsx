const Icon = ({ d }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
)

// Человек в гарнитуре: голова, дуга с наушниками, микрофон и плечи.
export const OperatorIcon = () => (
  <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="9.5" r="4.5" />
    <path d="M5.5 10V9a6.5 6.5 0 0 1 13 0v1" />
    <rect x="4" y="8.5" width="3" height="4.5" rx="1.5" fill="currentColor" />
    <rect x="17" y="8.5" width="3" height="4.5" rx="1.5" fill="currentColor" />
    <path d="M18.5 13c0 2.2-2 3.2-4.5 3.2" />
    <circle cx="12.8" cy="16.2" r="1.1" fill="currentColor" />
    <path d="M4 22c.8-3 3.8-4.5 8-4.5s7.2 1.5 8 4.5" />
  </svg>
)
export const TrashIcon = () => <Icon d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
export const CloseIcon = () => <Icon d="M6 6l12 12M18 6 6 18" />
export const SendIcon = () => <Icon d="M4 12 20 4l-5 16-3.5-6.5L4 12Z" />
export const ClipIcon = () => <Icon d="m21 11-8.5 8.5a5 5 0 0 1-7-7L14 4a3.3 3.3 0 0 1 4.7 4.7l-8.6 8.6a1.7 1.7 0 0 1-2.4-2.4L15.5 7" />
export const MicIcon = () => <Icon d="M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM5 11a7 7 0 0 0 14 0M12 18v3" />
export const SunIcon = () => <Icon d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
export const MoonIcon = () => <Icon d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />
