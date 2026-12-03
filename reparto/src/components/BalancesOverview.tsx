import { useMemo } from 'react'
import { CheckCircle2, ChevronRight, Wallet } from 'lucide-react'
import type { Space } from '../types'
import { computeBalances } from '../lib/balances'
import {
  applySettlementRecords,
  filterSettlementRecords,
} from '../lib/settlements'
import { currentMonth, formatMoney, formatMonth } from '../lib/format'
import { spaceForMonth } from '../lib/months'
import { isFolderSpace } from '../lib/spacePresets'
import { SpaceIcon } from './AppIcon'

interface Props {
  spaces: Space[]
  onOpenSpaceSaldos: (spaceId: string) => void
}

export function BalancesOverview({ spaces, onOpenSpaceSaldos }: Props) {
  const month = currentMonth()
  const monthLabel = formatMonth(month)

  const rows = useMemo(() => {
    return spaces
      .filter((space) => !isFolderSpace(space))
      .map((space) => {
        const scoped = spaceForMonth(space, month)
        const rawBalances = computeBalances(scoped)
        const records = filterSettlementRecords(
          space.settlementRecords ?? [],
          month,
        )
        const balances = applySettlementRecords(rawBalances, records)
        const hasActivity = balances.length > 0 && scoped.expenses.length > 0
        const highlight = balances.reduce(
          (max, b) => {
            const debt = b.net < 0 ? -b.net : 0
            return debt > max.amount ? { name: b.name, amount: debt } : max
          },
          { name: '', amount: 0 },
        )
        const allSquare =
          scoped.expenses.length > 0 && highlight.amount <= 0.5
        return {
          space,
          balances,
          hasActivity,
          highlight,
          expenseCount: scoped.expenses.length,
          allSquare,
        }
      })
      .filter((row) => row.hasActivity || row.space.expenses.length > 0)
  }, [spaces, month])

  const emptySpaces = spaces.filter(
    (s) => !isFolderSpace(s) && s.expenses.length === 0,
  )

  return (
    <div className="flex flex-col gap-4">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
          Saldos
        </h1>
        <p className="mt-1 text-sm text-muted">Resumen de {monthLabel}</p>
      </header>

      {rows.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-teal-100 bg-teal-50/50 p-10 text-center">
          <Wallet className="mb-4 h-14 w-14 text-teal-300" strokeWidth={1.25} aria-hidden />
          <h2 className="text-lg font-bold text-gray-900">Empieza el reparto</h2>
          <p className="mt-1 max-w-sm text-sm text-gray-500">
            Aún no hay gastos en {monthLabel}. Usa el botón{' '}
            <strong className="font-semibold text-gray-700">+</strong> y los saldos
            aparecerán aquí solos.
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {rows.map(({ space, balances, highlight, expenseCount, allSquare }) => (
            <li key={space.id}>
              <button
                type="button"
                onClick={() => onOpenSpaceSaldos(space.id)}
                className="flex w-full items-center gap-3 rounded-brand border border-line bg-surface-solid px-3 py-3 text-left shadow-sm transition-colors hover:border-teal/30 hover:bg-teal/5"
              >
                <SpaceIcon space={space} size={20} className="shrink-0 text-teal" />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold text-ink">{space.name}</div>
                  <div className="text-xs text-muted">
                    {expenseCount === 0 ? (
                      <>Sin movimientos en {monthLabel}</>
                    ) : allSquare ? (
                      <>
                        {expenseCount} {expenseCount === 1 ? 'gasto' : 'gastos'} ·{' '}
                        <span className="font-medium text-green">todo al día</span>
                      </>
                    ) : (
                      <>
                        {expenseCount} {expenseCount === 1 ? 'gasto' : 'gastos'}
                        {highlight.amount > 0
                          ? ` · mayor deuda: ${highlight.name} (${formatMoney(highlight.amount)})`
                          : ''}
                      </>
                    )}
                  </div>
                </div>
                <div className="hidden shrink-0 text-right text-xs text-muted sm:block">
                  {allSquare && expenseCount > 0 ? (
                    <span className="inline-flex items-center gap-1 font-medium text-green">
                      <CheckCircle2 size={14} aria-hidden />
                      A mano
                    </span>
                  ) : (
                    balances
                      .filter((b) => Math.abs(b.net) > 0.5)
                      .slice(0, 2)
                      .map((b) => (
                        <div key={b.memberId}>
                          {b.name}:{' '}
                          <span className={b.net >= 0 ? 'text-green' : 'text-coral-deep'}>
                            {b.net >= 0 ? '+' : '−'}
                            {formatMoney(Math.abs(b.net))}
                          </span>
                        </div>
                      ))
                  )}
                </div>
                <ChevronRight size={18} className="shrink-0 text-muted" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}

      {emptySpaces.length > 0 && rows.length > 0 ? (
        <p className="text-xs text-muted">
          {emptySpaces.length}{' '}
          {emptySpaces.length === 1 ? 'espacio aún sin' : 'espacios aún sin'} gastos
          registrados.
        </p>
      ) : null}
    </div>
  )
}