import { useMemo, type ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import type { Space } from '../types'
import { totalSpent } from '../lib/balances'
import { formatMonth, formatMoney } from '../lib/format'
import { aggregateViewerMonthTotals } from '../lib/viewerBalance'
import {
  formatRecentLabel,
  recentSpaces,
  spaceActivityAt,
} from '../lib/spaceActivity'
import { KIND_LABELS } from '../types'
import { isFolderSpace } from '../lib/spacePresets'
import { SpaceIcon } from './AppIcon'

interface Props {
  spaces: Space[]
  currentUserUid: string | null
  viewerName: string | null
  householdLabel?: string | null
  onOpenSpace: (spaceId: string) => void
  onOpenSaldos: () => void
  onCreateSpace?: () => void
}

export function HomeDashboard({
  spaces,
  currentUserUid,
  viewerName,
  householdLabel,
  onOpenSpace,
  onOpenSaldos,
  onCreateSpace,
}: Props) {
  const totals = useMemo(
    () => aggregateViewerMonthTotals(spaces, currentUserUid, viewerName),
    [spaces, currentUserUid, viewerName],
  )

  const recent = useMemo(() => recentSpaces(spaces, 3), [spaces])

  const monthLabel = formatMonth(totals.month)
  const greeting =
    viewerName?.split(/\s+/)[0] ??
    householdLabel ??
    'Hola'

  if (spaces.filter((space) => !isFolderSpace(space)).length === 0) {
    return (
      <section className="flex flex-col gap-8 py-2">
        <header className="space-y-1">
          <p className="text-sm font-medium text-muted">{monthLabel}</p>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
            {greeting}
          </h1>
        </header>
        <CardShell className="border-dashed bg-paper/80 p-10 text-center">
          <p className="text-base text-ink-soft">
            Crea un espacio para el hogar, un viaje o una salida. Tu resumen de
            deudas y la actividad reciente aparecerán aquí.
          </p>
          {onCreateSpace ? (
            <button
              type="button"
              onClick={onCreateSpace}
              className="mt-6 rounded-brand bg-teal px-5 py-2.5 text-sm font-semibold text-white shadow-sm"
            >
              Crear primer espacio
            </button>
          ) : null}
        </CardShell>
      </section>
    )
  }

  return (
    <section className="flex flex-col gap-10 py-2 pb-6">
      <header className="space-y-1">
        <p className="text-sm font-medium text-muted">{monthLabel}</p>
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          {greeting}
        </h1>
        {householdLabel ? (
          <p className="text-sm text-muted">{householdLabel}</p>
        ) : null}
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        <CardShell className="border-coral/25 bg-gradient-to-br from-coral/[0.08] to-orange/[0.06] p-6 sm:p-7">
          <p className="text-xs font-bold uppercase tracking-widest text-coral-deep/90">
            Total que debes
          </p>
          <p className="mt-3 font-display text-4xl font-bold tabular-nums tracking-tight text-coral-deep sm:text-[2.65rem]">
            {formatMoney(totals.youOwe)}
          </p>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">
            {totals.youOwe > 0
              ? `En ${totals.spacesWithBalance} espacio${totals.spacesWithBalance === 1 ? '' : 's'} este mes, después de lo que ya pagaste.`
              : 'No tienes deudas pendientes en tus espacios este mes.'}
          </p>
        </CardShell>

        <CardShell className="border-teal/25 bg-gradient-to-br from-teal/[0.1] to-green/[0.06] p-6 sm:p-7">
          <p className="text-xs font-bold uppercase tracking-widest text-teal">
            Total que te deben
          </p>
          <p className="mt-3 font-display text-4xl font-bold tabular-nums tracking-tight text-teal sm:text-[2.65rem]">
            {formatMoney(totals.owedToYou)}
          </p>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">
            {totals.owedToYou > 0
              ? 'Te corresponde recuperar este monto según los gastos compartidos del mes.'
              : 'Nadie te debe en el mes actual, o aún no hay gastos repartidos.'}
          </p>
        </CardShell>
      </div>

      <section className="space-y-5">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-ink">
              Actividad reciente
            </h2>
            <p className="mt-1 text-sm text-muted">
              Los últimos espacios en los que moviste algo
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenSaldos}
            className="shrink-0 text-sm font-semibold text-teal hover:underline"
          >
            Ver saldos
          </button>
        </div>

        <ul className="flex flex-col gap-4">
          {recent.map((space) => {
            const activityAt = spaceActivityAt(space)
            const spent = totalSpent(space)
            return (
              <li key={space.id}>
                <button
                  type="button"
                  onClick={() => onOpenSpace(space.id)}
                  className="flex w-full items-center gap-4 rounded-brand border border-line bg-surface-solid px-5 py-5 text-left shadow-sm transition-[border-color,box-shadow] hover:border-teal/35 hover:shadow-md active:scale-[0.99]"
                >
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-brand-sm bg-teal/10 text-teal">
                    <SpaceIcon space={space} size={24} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-base font-semibold text-ink">
                      {space.name}
                    </span>
                    <span className="mt-1 block text-sm text-muted">
                      {KIND_LABELS[space.kind]}
                      {activityAt
                        ? ` · ${formatRecentLabel(activityAt)}`
                        : ''}
                    </span>
                  </span>
                  <span className="hidden shrink-0 text-right sm:block">
                    <span className="block text-xs font-medium uppercase tracking-wide text-muted">
                      Total
                    </span>
                    <span className="block text-sm font-semibold tabular-nums text-ink">
                      {formatMoney(spent)}
                    </span>
                  </span>
                  <ChevronRight
                    size={22}
                    className="shrink-0 text-muted"
                    aria-hidden
                  />
                </button>
              </li>
            )
          })}
        </ul>
      </section>
    </section>
  )
}

function CardShell({
  className = '',
  children,
}: {
  className?: string
  children: ReactNode
}) {
  return (
    <div
      className={`rounded-brand border bg-surface-solid shadow-sm ${className}`}
    >
      {children}
    </div>
  )
}