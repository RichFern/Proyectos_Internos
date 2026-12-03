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
}

export function BottomDock({ active, onSelect, onAddExpense }: Props) {
  const left = TABS.slice(0, 2)
  const right = TABS.slice(2)

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-50 border-t border-gray-200 bg-white shadow-[0_-6px_20px_rgba(15,23,42,0.08)] md:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      aria-label="Navegación principal"
    >
      <div className="mx-auto flex max-w-lg items-end justify-between px-2 pb-1 pt-2">
        <DockTabGroup tabs={left} active={active} onSelect={onSelect} />
        <NavFab variant="dock" onClick={onAddExpense} />
        <DockTabGroup tabs={right} active={active} onSelect={onSelect} />
      </div>
    </nav>
  )
}

function DockTabGroup({
  tabs,
  active,
  onSelect,
}: {
  tabs: typeof TABS
  active: MainTab
  onSelect: (tab: MainTab) => void
}) {
  return (
    <div className="flex flex-1 justify-around gap-0.5">
      {tabs.map(({ id, label, icon: Icon }) => {
        const isActive = active === id
        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelect(id)}
            className={`flex min-w-[4.25rem] flex-col items-center gap-0.5 rounded-brand-sm px-2 py-1.5 text-[0.68rem] font-semibold transition-colors ${
              isActive ? 'text-teal' : 'text-muted hover:text-ink-soft'
            }`}
            aria-current={isActive ? 'page' : undefined}
          >
            <Icon
              size={22}
              strokeWidth={isActive ? 2.25 : 1.75}
              className={isActive ? 'text-teal' : 'text-muted'}
              aria-hidden
            />
            <span>{label}</span>
          </button>
        )
      })}
    </div>
  )
}