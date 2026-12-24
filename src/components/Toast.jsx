import { useEffect } from 'react'
import { FiX } from 'react-icons/fi'

const styles = {
  success: 'border-green-800 text-green-800',
  error: 'border-red-700 text-red-700',
  info: 'border-stone-400 text-stone-800',
}

export default function Toast({ toast, onDismiss }) {
  useEffect(() => {
    if (!toast || toast.type === 'error') return undefined
    const timer = window.setTimeout(() => onDismiss(toast.id), 4500)
    return () => window.clearTimeout(timer)
  }, [toast, onDismiss])

  if (!toast) return null

  return (
    <div
      role={toast.type === 'error' ? 'alert' : 'status'}
      aria-live={toast.type === 'error' ? 'assertive' : 'polite'}
      className={`fixed top-4 right-4 left-4 z-[70] flex items-start justify-between gap-5 border bg-white p-4 shadow-[0_12px_30px_rgba(28,25,23,0.14)] sm:left-auto sm:w-96 ${styles[toast.type] ?? styles.info}`}
    >
      <p className="text-sm font-medium leading-6">{toast.message}</p>
      <button
        type="button"
        aria-label="Dismiss notification"
        onClick={() => onDismiss(toast.id)}
        className="shrink-0 border border-current px-2 py-1 text-sm font-semibold text-black active:translate-y-px"
      >
        <FiX aria-hidden="true" />
      </button>
    </div>
  )
}
