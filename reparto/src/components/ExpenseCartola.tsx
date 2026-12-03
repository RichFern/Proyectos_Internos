import type { Expense, Member, Space } from '../types'
import { expenseCurrency } from '../lib/currency'
import { formatDate, formatMoney } from '../lib/format'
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

const ROW_CLASS =
  'mb-2 flex flex-row items-center justify-between rounded-xl border border-gray-100 bg-white p-4 shadow-sm'

export function ExpenseCartola({
  expenses,
  members,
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
          La cartola muestra concepto, fecha y quién pagó.
        </p>
      </div>
    )
  }

  const total = expenses.reduce((sum, expense) => sum + expense.amount, 0)
  const currency = expenseCurrency(expenses[0], space)

  return (
    <div className="flex flex-col">
      {expenses.map((expense) => {
        const rowCurrency = expenseCurrency(expense, space)
        const hasBreakdown = Boolean(splitBreakdownEntries(expense, members))

        return (
          <div key={expense.id} className={ROW_CLASS}>
            <div className="min-w-0 flex flex-col pr-3">
              <span className="truncate text-base font-semibold text-gray-800">
                {expense.description}
              </span>
              <span className="mt-0.5 text-xs text-gray-500">
                {formatDate(expense.date)} · pagó {memberName(expense.paidById)}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <span className="text-xl font-bold tabular-nums text-gray-900">
                {formatMoney(expense.amount, false, rowCurrency)}
              </span>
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
          </div>
        )
      })}

      <div
        className={`${ROW_CLASS} mb-0 border-gray-200 bg-gray-50/90`}
      >
        <div className="flex flex-col">
          <span className="text-sm font-semibold text-gray-900">Total del período</span>
          <span className="text-xs text-gray-500">{expenses.length} movimientos</span>
        </div>
        <span className="text-xl font-bold tabular-nums text-gray-900">
          {formatMoney(total, false, currency)}
        </span>
      </div>
    </div>
  )
}