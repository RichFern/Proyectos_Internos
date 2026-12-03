import type { ReactNode } from 'react'
import { FolderOpen, LayoutDashboard, Scale, Settings } from 'lucide-react'
import type { MainTab } from './types'
import { NavFab } from './NavFab'

const TABS: { id: MainTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Inicio', icon: LayoutDashboard },
  { id: 'espacios', label: 'Espacios', icon: FolderOpen },
  { id: 'saldos', label: 'Saldos', icon: Scale },
  { id: 'ajustes', label: 'Ajustes', icon: Settings },
]

interface Props {
  active: MainTab
  onSelect: (tab: MainTab) => void
  onAddExpense: () => void
  children?: ReactNode
  footer?: ReactNode
}

export function AppSidebar({
  active,
  onSelect,
  onAddExpense,
  children,
  footer,
}: Props) {
  return (
    <aside
      className="hidden min-h-0 w-[15.5rem] shrink-0 flex-col rounded-brand border border-line bg-surface-solid/90 p-3 shadow-brand min-[861px]:flex"
      aria-label="Navegación y espacios"
    >
      <NavFab variant="sidebar" onClick={onAddExpense} />

      <nav className="flex flex-col gap-0.5" aria-label="Secciones principales">
        {TABS.map(({ id, label, icon: Icon }) => {
          const isActive = active === id
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelect(id)}
              className={`flex items-center gap-2.5 rounded-brand-sm px-2.5 py-2 text-left text-sm font-semibold transition-colors ${
                isActive
                  ? 'bg-teal/10 text-teal'
                  : 'text-ink-soft hover:bg-paper-2 hover:text-ink'
              }`}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon size={18} strokeWidth={isActive ? 2.25 : 1.75} aria-hidden />
              {label}
            </button>
          )
        })}
      </nav>

      {children ? (
        <div className="mt-3 flex min-h-0 flex-1 flex-col gap-2 border-t border-line pt-3">
          {children}
        </div>
      ) : null}

      {footer ? <div className="mt-auto flex flex-col gap-2 border-t border-line pt-3">{footer}</div> : null}
    </aside>
  )
}