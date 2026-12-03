import { Plus } from 'lucide-react'

interface Props {
  onClick: () => void
  /** dock = centro del bottom bar; sidebar = parte superior del rail web */
  variant: 'dock' | 'sidebar'
  label?: string
}

export function NavFab({ onClick, variant, label = 'Añadir gasto' }: Props) {
  if (variant === 'sidebar') {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={label}
        className="group mb-4 flex w-full items-center justify-center gap-2 rounded-brand bg-gradient-to-br from-coral via-orange to-coral px-4 py-3.5 text-sm font-bold text-white shadow-[0_12px_28px_rgba(255,127,80,0.45)] transition-transform duration-200 ease-brand hover:scale-[1.02] active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal"
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/25 ring-2 ring-white/40">
          <Plus size={22} strokeWidth={2.75} aria-hidden />
        </span>
        <span>{label}</span>
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="relative -mt-7 flex h-[3.65rem] w-[3.65rem] shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-coral via-orange to-coral text-white shadow-[0_14px_32px_rgba(255,127,80,0.55)] ring-4 ring-paper transition-transform duration-200 ease-brand active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal"
    >
      <Plus size={30} strokeWidth={2.75} aria-hidden />
    </button>
  )
}