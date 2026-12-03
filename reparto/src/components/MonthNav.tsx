import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { MonthFilter } from '../lib/months'
import { monthsByYear } from '../lib/months'
import { currentMonth, formatMonthName, formatMonthShort, shiftMonth } from '../lib/format'
import { UiLock } from './AppIcon'
import { UI_CHIP } from '../lib/uiChips'

interface Props {
  month: MonthFilter
  months: string[]
  counts?: Record<string, number>
  onChange: (month: MonthFilter) => void
  canAccessMonth?: (monthKey: string) => boolean
  onHistoryBlocked?: () => void
}

const MONTH_CONTROL =
  'relative flex w-fit items-center justify-between rounded-xl border border-gray-200 bg-white p-1 shadow-sm'

const arrowBtn =
  'rounded-lg p-2 text-gray-600 transition-colors hover:bg-gray-100'

export function MonthNav({
  month,
  months,
  counts = {},
  onChange,
  canAccessMonth,
  onHistoryBlocked,
}: Props) {
  const now = currentMonth()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  const tryChange = (value: MonthFilter) => {
    const key = value === 'all' ? 'all' : value
    if (canAccessMonth && !canAccessMonth(key)) {
      onHistoryBlocked?.()
      return
    }
    onChange(value)
    setOpen(false)
  }

  const go = (delta: number) => {
    setOpen(false)
    let next: MonthFilter
    if (month === 'all') {
      next = delta < 0 ? shiftMonth(now, -1) : now
    } else {
      next = shiftMonth(month, delta)
    }
    tryChange(next)
  }

  const options = uniqueMonths(
    month === 'all' || months.includes(month) ? months : [month, ...months],
  )
  const grouped = monthsByYear(options.filter((key) => key !== now))
  const label =
    month === 'all'
      ? 'Todos'
      : month === now
        ? 'Este mes'
        : formatMonthShort(month)

  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', onKey)
    }
  }, [])

  const pick = (value: MonthFilter) => {
    tryChange(value)
  }

  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Elegir mes">
      <div className={MONTH_CONTROL} ref={ref}>
        <button
          type="button"
          className={arrowBtn}
          aria-label="Mes anterior"
          onClick={() => go(-1)}
        >
          <ChevronLeft size={20} strokeWidth={2.25} aria-hidden />
        </button>

        <button
          type="button"
          className="px-4 text-sm font-bold text-gray-800 transition-colors hover:text-teal"
          aria-expanded={open}
          aria-haspopup="listbox"
          onClick={() => setOpen((value) => !value)}
        >
          <span>{label}</span>
          <span className="ml-1 text-gray-400" aria-hidden>
            {open ? '▴' : '▾'}
          </span>
        </button>

        <button
          type="button"
          className={arrowBtn}
          aria-label="Mes siguiente"
          onClick={() => go(1)}
        >
          <ChevronRight size={20} strokeWidth={2.25} aria-hidden />
        </button>

        {open ? (
          <div
            className="absolute left-0 top-full z-30 mt-2 max-h-72 w-64 overflow-y-auto rounded-xl border border-gray-200 bg-white p-2 shadow-lg"
            role="listbox"
            aria-label="Meses"
          >
            {options.includes(now) ? (
              <button
                type="button"
                role="option"
                aria-selected={month === now}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm ${
                  month === now ? 'bg-teal/10 font-semibold text-teal' : 'hover:bg-gray-50'
                }`}
                onClick={() => pick(now)}
              >
                <span>
                  <strong>Este mes</strong>
                  <em className="ml-1 not-italic text-gray-500">{formatMonthShort(now)}</em>
                </span>
                <CountBadge count={counts[now] ?? 0} />
              </button>
            ) : null}

            {grouped.map((group) => (
              <div key={group.year} className="mt-2">
                <p className="px-2 pb-1 text-xs font-bold uppercase tracking-wide text-gray-400">
                  {group.year}
                </p>
                {group.months.map((key) => {
                  const locked = canAccessMonth ? !canAccessMonth(key) : false
                  return (
                    <button
                      key={key}
                      type="button"
                      role="option"
                      aria-selected={month === key}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm ${
                        month === key ? 'bg-teal/10 font-semibold text-teal' : 'hover:bg-gray-50'
                      }${locked ? ' opacity-60' : ''}`}
                      onClick={() => pick(key)}
                    >
                      <span className="flex items-center gap-1">
                        {formatMonthName(key)}
                        {locked ? (
                          <UiLock size={13} className="text-gray-400" />
                        ) : null}
                      </span>
                      <CountBadge count={counts[key] ?? 0} />
                    </button>
                  )
                })}
              </div>
            ))}

            {canAccessMonth?.('all') !== false ? (
              <button
                type="button"
                role="option"
                aria-selected={month === 'all'}
                className={`mt-2 flex w-full rounded-lg px-3 py-2 text-left text-sm font-medium ${
                  month === 'all' ? 'bg-teal/10 text-teal' : 'hover:bg-gray-50'
                }`}
                onClick={() => pick('all')}
              >
                Todos los meses
              </button>
            ) : (
              <button
                type="button"
                className="mt-2 flex w-full items-center gap-1 rounded-lg px-3 py-2 text-left text-sm opacity-60"
                onClick={() => onHistoryBlocked?.()}
              >
                Todos los meses
                <UiLock size={13} className="text-gray-400" />
              </button>
            )}
          </div>
        ) : null}
      </div>

      {month !== now ? (
        <button type="button" className={UI_CHIP} onClick={() => pick(now)}>
          Hoy
        </button>
      ) : null}
    </div>
  )
}

function CountBadge({ count }: { count: number }) {
  if (!count) {
    return <span className="text-xs text-gray-400">Sin gastos</span>
  }
  return (
    <span className="text-xs text-gray-500">
      {count} {count === 1 ? 'gasto' : 'gastos'}
    </span>
  )
}

function uniqueMonths(keys: string[]): string[] {
  return [...new Set(keys)].sort((a, b) => b.localeCompare(a))
}