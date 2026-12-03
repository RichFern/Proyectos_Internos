import type { Expense, Member, Space } from '../types'
import { categoryLabel } from '../lib/categories'
import { expenseCurrency } from '../lib/currency'
import { formatDate, formatMoney, formatMonth } from '../lib/format'
import { isPersonalExpense } from '../lib/installments'
import { splitBadge } from '../lib/split'
import { RowActionsMenu } from './RowActionsMenu'
import { SplitBreakdown, splitBreakdownEntries } from './SplitBreakdown'

interface Props {
  expenses: Expense[]
  members: Member[]
  customCategories?: Space['customCategories']
  space: Space
  memberName: (id: string) => string
  onEdit: (expense: Expense) => void
  onRepeat: (expense: Expense) => void
  onRemove: (id: string) => void
  emptyTitle: string
}

const chipCls =
  'inline-flex rounded-full bg-gray-100 px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide text-gray-600'

export function ExpenseCartola({
  expenses,
  members,
  customCategories,
  space,
  memberName,
  onEdit,
  onRepeat,
  onRemove,
  emptyTitle,
}: Props) {
  if (!expenses.length) {
    return (
      <div className="rounded-xl border border-dashed border-gray-200 bg-white p-8 text-center shadow-sm">
        <h3 className="text-base font-semibold text-gray-900">{emptyTitle}</h3>
        <p className="mt-2 text-sm text-gray-500">
          La cartola muestra fecha, categoría, quién pagó y cómo se reparte.
        </p>
      </div>
    )
  }

  const total = expenses.reduce((sum, expense) => sum + expense.amount, 0)
  const currency = expenseCurrency(expenses[0], space)

  return (
    <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
      <ul className="divide-y divide-gray-50">
        {expenses.map((expense) => {
          const badge = splitBadge(expense)
          const payer = members.find((member) => member.id === expense.paidById)
          const rowCurrency = expenseCurrency(expense, space)
          const hasBreakdown = Boolean(splitBreakdownEntries(expense, members))

          return (
            <li
              key={expense.id}
              className={`flex items-center justify-between gap-3 p-4 ${
                expense.provisional ? 'bg-amber-50/40' : ''
              }`}
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-gray-900">{expense.description}</p>
                <p className="mt-0.5 text-xs text-gray-500">
                  {formatDate(expense.date)}
                  {expense.accountingMonth &&
                  expense.accountingMonth !== expense.date.slice(0, 7)
                    ? ` · mes ${formatMonth(expense.accountingMonth)}`
                    : null}
                  {' · '}
                  {categoryLabel(expense.category, customCategories)}
                  {' · '}
                  {memberName(expense.paidById)}
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  <span className={`${chipCls} text-teal`}>{badge.label}</span>
                  {expense.provisional ? <span className={chipCls}>Provisorio</span> : null}
                  {isPersonalExpense(expense) ? <span className={chipCls}>Personal</span> : null}
                  {expense.installmentNumber && expense.installmentTotal ? (
                    <span className={chipCls}>
                      Cuota {expense.installmentNumber}/{expense.installmentTotal}
                    </span>
                  ) : null}
                  {expense.hasReceipt ? <span className={chipCls}>Ticket</span> : null}
                </div>
                {expense.notes ? (
                  <p className="mt-1 line-clamp-2 text-xs text-gray-500">{expense.notes}</p>
                ) : null}
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <div className="text-right">
                  <p className="text-base font-bold tabular-nums text-gray-900">
                    {formatMoney(expense.amount, false, rowCurrency)}
                  </p>
                  {payer ? (
                    <span
                      className="mt-0.5 inline-block h-1 w-8 rounded-full"
                      style={{ backgroundColor: payer.color }}
                      aria-hidden
                    />
                  ) : null}
                </div>
                <RowActionsMenu
                  detail={
                    hasBreakdown ? (
                      <div className="space-y-2 p-1 text-sm">
                        <p className="font-semibold text-gray-800">Reparto</p>
                        <SplitBreakdown
                          expense={expense}
                          members={members}
                          space={space}
                          memberName={memberName}
                          variant="menu"
                        />
                      </div>
                    ) : undefined
                  }
                  actions={[
                    {
                      id: 'repeat',
                      label: 'Repetir',
                      onClick: () => onRepeat(expense),
                    },
                    {
                      id: 'edit',
                      label: 'Editar',
                      onClick: () => onEdit(expense),
                    },
                    {
                      id: 'delete',
                      label: 'Borrar',
                      danger: true,
                      onClick: () => {
                        if (confirm('¿Borrar este gasto?')) onRemove(expense.id)
                      },
                    },
                  ]}
                />
              </div>
            </li>
          )
        })}
      </ul>

      <div className="flex items-center justify-between border-t border-gray-100 bg-gray-50/80 px-4 py-3">
        <div>
          <p className="text-sm font-semibold text-gray-900">Total del período</p>
          <p className="text-xs text-gray-500">{expenses.length} movimientos</p>
        </div>
        <p className="text-lg font-bold tabular-nums text-gray-900">
          {formatMoney(total, false, currency)}
        </p>
      </div>
    </div>
  )
}