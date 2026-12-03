import { useMemo } from 'react'
import type { Household, PlanTier, Space } from '../types'
import { totalSpent } from '../lib/balances'
import { currentMonth, formatMoney, formatMonth } from '../lib/format'
import { limitsFor } from '../lib/plans'
import { overallSavingsProgress } from '../lib/savings'
import { wishlistSummary } from '../lib/wishlist'
import { buildSpaceSections } from '../lib/spaceGroups'
import { presetForSpace } from '../lib/spacePresets'
import { UI_CHIP } from '../lib/uiChips'
import { AppIcon, SpaceIcon } from './AppIcon'

interface Props {
  household: Household
  spaces: Space[]
  hubSpace?: Space | null
  memberCount: number
  planTier: PlanTier
  onOpenHousehold: () => void
  onOpenPlans: () => void
  onOpenSpace?: (spaceId: string) => void
  onOpenSavings?: () => void
  onOpenWishlist?: () => void
}

const STAT_CARD =
  'flex items-start gap-3 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm'

const SPACE_ROW =
  'mb-3 flex w-full items-center justify-between gap-3 rounded-2xl border border-gray-100 bg-white p-4 text-left shadow-sm transition-colors hover:bg-gray-50'

function scopedMonthExpenses(space: Space, month: string) {
  return space.expenses.filter(
    (expense) => (expense.accountingMonth ?? expense.date.slice(0, 7)) === month,
  )
}

export function HouseholdDashboard({
  household,
  spaces,
  hubSpace,
  memberCount,
  planTier,
  onOpenHousehold,
  onOpenPlans,
  onOpenSpace,
  onOpenSavings,
  onOpenWishlist,
}: Props) {
  const month = currentMonth()
  const monthLabel = formatMonth(month)
  const plan = limitsFor(planTier)

  const stats = useMemo(() => {
    let monthSpent = 0

    for (const space of spaces) {
      const scoped = {
        ...space,
        expenses: scopedMonthExpenses(space, month),
      }
      monthSpent += totalSpent(scoped)
    }

    const savings = overallSavingsProgress(
      hubSpace?.savingsGoals ?? [],
      hubSpace?.savingsMovements ?? [],
    )
    const wishlist = wishlistSummary(hubSpace?.wishlistItems ?? [])

    return {
      monthSpent,
      savingsGoals: hubSpace?.savingsGoals?.length ?? 0,
      savingsBalance: savings.saved,
      wishlistTotal: wishlist.total,
    }
  }, [spaces, hubSpace, month])

  const spaceSections = useMemo(() => {
    return buildSpaceSections(spaces).map((section) => ({
      ...section,
      rows: section.items.map((space) => {
        const scoped = {
          ...space,
          expenses: scopedMonthExpenses(space, month),
        }
        return {
          id: space.id,
          name: space.name,
          space,
          spent: totalSpent(scoped),
          expenses: scoped.expenses.length,
          members: space.members.length,
        }
      }),
      folderRows: section.folders.map(({ folder, children }) => ({
        folder,
        children: children.map((space) => {
          const scoped = {
            ...space,
            expenses: scopedMonthExpenses(space, month),
          }
          return {
            id: space.id,
            name: space.name,
            space,
            spent: totalSpent(scoped),
            expenses: scoped.expenses.length,
            members: space.members.length,
          }
        }),
      })),
    }))
  }, [spaces, month])

  const totalSpaces = spaces.length

  const statCards = [
    {
      id: 'spent',
      label: 'Gastos este mes',
      value: formatMoney(stats.monthSpent),
      meta: monthLabel,
      icon: 'wallet' as const,
      onClick: undefined as (() => void) | undefined,
    },
    {
      id: 'members',
      label: 'Integrantes',
      value: String(memberCount),
      meta: memberCount === 1 ? 'persona en el hogar' : 'personas en el hogar',
      icon: 'users' as const,
      onClick: undefined,
    },
    ...(plan.features.savings
      ? [
          {
            id: 'savings',
            label: 'Ahorros',
            value: formatMoney(stats.savingsBalance),
            meta: `${stats.savingsGoals} meta(s) activa(s)`,
            icon: 'target' as const,
            onClick: onOpenSavings,
          },
        ]
      : []),
    ...(plan.features.wishlist
      ? [
          {
            id: 'wishlist',
            label: 'Cotizaciones',
            value: String(stats.wishlistTotal),
            meta:
              stats.wishlistTotal === 1
                ? 'producto planificado'
                : 'productos planificados',
            icon: 'layout-grid' as const,
            onClick: onOpenWishlist,
          },
        ]
      : []),
  ]

  const renderSpaceCard = (row: {
    id: string
    name: string
    space: Space
    spent: number
    expenses: number
    members: number
  }) => (
    <button type="button" key={row.id} className={SPACE_ROW} onClick={() => onOpenSpace?.(row.id)}>
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gray-50">
          <SpaceIcon space={row.space} size={22} className="text-teal" />
        </span>
        <div className="min-w-0 flex flex-col text-left">
          <span className="truncate font-bold text-gray-900">{row.name}</span>
          <span className="text-sm text-gray-500">
            {row.expenses} {row.expenses === 1 ? 'gasto' : 'gastos'} · {row.members}{' '}
            {row.members === 1 ? 'persona' : 'personas'}
          </span>
        </div>
      </div>
      <span className="shrink-0 text-xl font-bold tabular-nums text-gray-900">
        {formatMoney(row.spent)}
      </span>
    </button>
  )

  return (
    <section className="flex flex-col gap-6 pb-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">{household.name}</h1>
          <p className="mt-1 text-sm text-gray-500">
            Resumen de {monthLabel} · Plan {plan.label} · {totalSpaces}{' '}
            {totalSpaces === 1 ? 'espacio' : 'espacios'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={UI_CHIP} onClick={onOpenPlans}>
            Tu plan
          </button>
          <button
            type="button"
            className={`${UI_CHIP} border-teal/30 bg-teal/5 text-teal`}
            onClick={onOpenHousehold}
          >
            Gestionar familia
          </button>
        </div>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card) => {
          const Tag = card.onClick ? 'button' : 'article'
          return (
            <Tag
              key={card.id}
              type={card.onClick ? 'button' : undefined}
              className={`${STAT_CARD}${card.onClick ? ' text-left hover:bg-gray-50' : ''}`}
              onClick={card.onClick}
            >
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-teal"
                aria-hidden
              >
                <AppIcon name={card.icon} size={20} />
              </span>
              <div className="min-w-0 flex flex-col gap-0.5">
                <span className="text-sm font-medium text-gray-500">{card.label}</span>
                <strong className="text-xl font-bold tabular-nums text-gray-900">
                  {card.value}
                </strong>
                <span className="text-xs text-gray-500">{card.meta}</span>
              </div>
            </Tag>
          )
        })}
      </div>

      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-gray-900">Espacios de gastos</h2>
        <span className={UI_CHIP}>{totalSpaces}</span>
      </div>

      {totalSpaces === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-10 text-center shadow-sm">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-50">
            <AppIcon name="home" size={28} className="text-gray-400" />
          </div>
          <h3 className="font-semibold text-gray-900">Sin espacios todavía</h3>
          <p className="mt-2 text-sm text-gray-500">
            Crea un espacio para empezar a registrar gastos compartidos.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {spaceSections.map((section) => (
            <section key={section.id}>
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">
                {section.label}
              </h3>
              {section.folderRows.map(({ folder, children }) => {
                const childLabel = presetForSpace(folder).childLabel ?? 'espacio'
                return (
                  <div key={folder.id} className="mb-4">
                    <div className="mb-2 flex flex-wrap items-center gap-2 text-sm text-gray-600">
                      <SpaceIcon space={folder} size={18} className="text-teal" />
                      <strong className="text-gray-900">{folder.name}</strong>
                      <span>
                        {children.length} {childLabel}(s)
                      </span>
                    </div>
                    <div>{children.map((row) => renderSpaceCard(row))}</div>
                  </div>
                )
              })}
              {section.rows.length > 0 ? section.rows.map((row) => renderSpaceCard(row)) : null}
            </section>
          ))}
        </div>
      )}
    </section>
  )
}