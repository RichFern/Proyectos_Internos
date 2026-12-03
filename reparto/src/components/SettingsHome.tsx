import { ChevronRight, CreditCard, Download, Users } from 'lucide-react'
import { InstallButton } from './InstallButton'
import { BRAND } from '../lib/brand'

interface Props {
  planLabel: string
  householdName?: string | null
  canOpenHousehold: boolean
  onOpenSettings: () => void
  onOpenHousehold: () => void
  onOpenPlans: () => void
  localDevelopment?: boolean
  onResetDemo?: () => void
}

export function SettingsHome({
  planLabel,
  householdName,
  canOpenHousehold,
  onOpenSettings,
  onOpenHousehold,
  onOpenPlans,
  localDevelopment,
  onResetDemo,
}: Props) {
  return (
    <div className="flex flex-col gap-4">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
          Ajustes
        </h1>
        <p className="mt-1 text-sm text-muted">
          Perfil, familia y preferencias de {BRAND.name}
        </p>
      </header>

      <ul className="flex flex-col gap-2">
        <li>
          <button
            type="button"
            onClick={onOpenSettings}
            className="flex w-full items-center gap-3 rounded-brand border border-line bg-surface-solid px-4 py-3 text-left hover:border-teal/25"
          >
            <Users size={20} className="text-teal" aria-hidden />
            <span className="flex-1 font-semibold">Perfil y privacidad</span>
            <ChevronRight size={18} className="text-muted" aria-hidden />
          </button>
        </li>
        {canOpenHousehold ? (
          <li>
            <button
              type="button"
              onClick={onOpenHousehold}
              className="flex w-full items-center gap-3 rounded-brand border border-line bg-surface-solid px-4 py-3 text-left hover:border-teal/25"
            >
              <Users size={20} className="text-forest" aria-hidden />
              <span className="flex-1">
                <span className="block font-semibold">Familia</span>
                <span className="text-xs text-muted">
                  {householdName ?? 'Mi hogar'}
                </span>
              </span>
              <ChevronRight size={18} className="text-muted" aria-hidden />
            </button>
          </li>
        ) : null}
        <li>
          <button
            type="button"
            onClick={onOpenPlans}
            className="flex w-full items-center gap-3 rounded-brand border border-line bg-surface-solid px-4 py-3 text-left hover:border-teal/25"
          >
            <CreditCard size={20} className="text-orange" aria-hidden />
            <span className="flex-1">
              <span className="block font-semibold">Plan</span>
              <span className="text-xs text-muted">{planLabel}</span>
            </span>
            <ChevronRight size={18} className="text-muted" aria-hidden />
          </button>
        </li>
      </ul>

      <div className="rounded-brand border border-line bg-paper px-4 py-3">
        <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink">
          <Download size={18} className="text-muted" aria-hidden />
          Instalar app
        </div>
        <InstallButton />
      </div>

      {localDevelopment && onResetDemo ? (
        <button
          type="button"
          onClick={onResetDemo}
          className="text-left text-xs text-muted underline-offset-2 hover:text-coral-deep hover:underline"
        >
          Restablecer datos de ejemplo (solo desarrollo)
        </button>
      ) : null}
    </div>
  )
}