import { ChevronRight, CreditCard, Download, Users } from 'lucide-react'
import { InstallButton } from './InstallButton'
import { BRAND } from '../lib/brand'
import { BTN_DANGER_SOFT, SETTINGS_BLOCK } from './modalForm'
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

const rowBtn =
  'flex w-full items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 text-left transition-colors hover:bg-gray-50'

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
    <div className="flex flex-col gap-2 pb-6">
      <header className="mb-2">
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">Ajustes</h1>
        <p className="mt-1 text-sm text-gray-500">
          Perfil, familia y preferencias de {BRAND.name}
        </p>
      </header>

      <div className={SETTINGS_BLOCK}>
        <h2 className="mb-3 text-sm font-semibold text-gray-800">Tu cuenta</h2>
        <button type="button" onClick={onOpenSettings} className={rowBtn}>
          <Users size={20} className="text-teal" aria-hidden />
          <span className="flex-1 font-semibold text-gray-900">Perfil y privacidad</span>
          <ChevronRight size={18} className="text-gray-400" aria-hidden />
        </button>
      </div>

      {canOpenHousehold ? (
        <div className={SETTINGS_BLOCK}>
          <h2 className="mb-3 text-sm font-semibold text-gray-800">Hogar</h2>
          <button type="button" onClick={onOpenHousehold} className={rowBtn}>
            <Users size={20} className="text-teal" aria-hidden />
            <span className="flex-1">
              <span className="block font-semibold text-gray-900">Familia</span>
              <span className="text-xs text-gray-500">{householdName ?? 'Mi hogar'}</span>
            </span>
            <ChevronRight size={18} className="text-gray-400" aria-hidden />
          </button>
        </div>
      ) : null}

      <div className={SETTINGS_BLOCK}>
        <h2 className="mb-3 text-sm font-semibold text-gray-800">Suscripción</h2>
        <button type="button" onClick={onOpenPlans} className={rowBtn}>
          <CreditCard size={20} className="text-orange" aria-hidden />
          <span className="flex-1">
            <span className="block font-semibold text-gray-900">Plan</span>
            <span className="text-xs text-gray-500">{planLabel}</span>
          </span>
          <ChevronRight size={18} className="text-gray-400" aria-hidden />
        </button>
      </div>

      <div className={SETTINGS_BLOCK}>
        <h2 className="mb-3 text-sm font-semibold text-gray-800">Aplicación</h2>
        <div className="flex items-center gap-2 text-sm font-semibold text-gray-800">
          <Download size={18} className="text-gray-500" aria-hidden />
          Instalar app
        </div>
        <div className="mt-2">
          <InstallButton />
        </div>
      </div>

      {localDevelopment && onResetDemo ? (
        <button type="button" onClick={onResetDemo} className={BTN_DANGER_SOFT}>
          Eliminar datos de ejemplo (solo desarrollo)
        </button>
      ) : null}
    </div>
  )
}