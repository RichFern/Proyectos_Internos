import type {
  BudgetType,
  ExpenseCategory,
  Space,
} from '../types'
import type { categoryBudgetStatus } from '../lib/budgets'
import { formatMoney, formatMonth } from '../lib/format'
import { Modal } from './Modal'
import { ModalFormActions } from './ModalFormActions'
import {
  MODAL_CHECKBOX_INPUT,
  MODAL_CHECKBOX_LABEL,
  MODAL_FIELD,
  MODAL_FORM,
  MODAL_HINT,
  MODAL_INPUT,
  MODAL_LABEL,
} from './modalForm'

type Status = ReturnType<typeof categoryBudgetStatus>

const tabChip = (active: boolean) =>
  `rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
    active
      ? 'border-teal bg-teal/10 text-teal'
      : 'border-gray-200 bg-gray-50 text-gray-700 hover:bg-gray-100'
  }`

interface Props {
  space: Space
  month: string
  status: Status
  spent: number
  onSetCategory: (
    month: string,
    category: ExpenseCategory,
    limit: number | null,
  ) => void
  onUpdateSettings: (settings: NonNullable<Space['budgetSettings']>) => void
  onClose: () => void
}

export function BudgetModal({
  space,
  month,
  status,
  spent,
  onSetCategory,
  onUpdateSettings,
  onClose,
}: Props) {
  const settings = space.budgetSettings ?? {
    type: 'category' as BudgetType,
    recurring: false,
    defaultByCategory: {},
  }

  const update = (patch: Partial<typeof settings>) => {
    onUpdateSettings({ ...settings, ...patch })
  }

  return (
    <Modal
      title="Presupuesto"
      subtitle={`${formatMonth(month)} · gastado ${formatMoney(spent)}`}
      onClose={onClose}
    >
      <form
        className={MODAL_FORM}
        onSubmit={(event) => {
          event.preventDefault()
          onClose()
        }}
      >
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['category', 'Por categoría'],
              ['total', 'Total mensual'],
              ['savings', 'Meta de ahorro'],
            ] as const
          ).map(([type, label]) => (
            <button
              type="button"
              className={tabChip(settings.type === type)}
              key={type}
              onClick={() => update({ type })}
            >
              {label}
            </button>
          ))}
        </div>

        <label className={MODAL_CHECKBOX_LABEL}>
          <input
            type="checkbox"
            className={MODAL_CHECKBOX_INPUT}
            checked={settings.recurring}
            onChange={(event) => update({ recurring: event.target.checked })}
          />
          <span className="flex flex-col gap-0.5 text-sm text-gray-800">
            <strong>Usar como presupuesto mensual</strong>
            <span className={MODAL_HINT}>
              Se aplicará por defecto a los próximos meses. Puedes cambiar un mes puntual cuando
              quieras.
            </span>
          </span>
        </label>

        {settings.type === 'category' ? (
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {status.map((item) => (
              <div
                key={item.category}
                className="flex flex-col gap-2 rounded-xl border border-gray-200 bg-gray-50 p-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <label
                    className="shrink-0 text-sm font-semibold text-gray-800"
                    htmlFor={`budget-${item.category}`}
                  >
                    {item.label}
                  </label>
                  <input
                    id={`budget-${item.category}`}
                    type="number"
                    min={0}
                    step={1000}
                    className={`${MODAL_INPUT} w-full max-w-[9rem] bg-white py-2 text-sm`}
                    placeholder="Sin tope"
                    value={item.limit ?? ''}
                    onChange={(event) => {
                      const value = event.target.value
                        ? Number(event.target.value)
                        : null
                      onSetCategory(month, item.category, value)
                      if (settings.recurring) {
                        const defaults = { ...(settings.defaultByCategory ?? {}) }
                        if (value == null || value <= 0) delete defaults[item.category]
                        else defaults[item.category] = value
                        update({ defaultByCategory: defaults })
                      }
                    }}
                  />
                </div>
                <span
                  className={`text-xs tabular-nums ${
                    item.over ? 'font-semibold text-rose' : 'text-gray-500'
                  }`}
                >
                  Gastado {formatMoney(item.spent)}
                  {item.limit ? ` · ${Math.round((item.percent ?? 0) * 100)}% del tope` : ''}
                </span>
              </div>
            ))}
          </div>
        ) : null}

        {settings.type === 'total' ? (
          <div className={MODAL_FIELD}>
            <label className={MODAL_LABEL} htmlFor="budget-total">
              Tope total mensual
            </label>
            <input
              id="budget-total"
              type="number"
              min={0}
              step={1000}
              className={MODAL_INPUT}
              value={settings.totalLimit ?? ''}
              onChange={(event) =>
                update({
                  totalLimit: event.target.value
                    ? Number(event.target.value)
                    : undefined,
                })
              }
              placeholder="Ej. 500000"
            />
            {settings.totalLimit ? (
              <span
                className={`text-sm tabular-nums ${
                  spent > settings.totalLimit ? 'font-semibold text-rose' : 'text-gray-500'
                }`}
              >
                Usado {Math.round((spent / settings.totalLimit) * 100)}%
              </span>
            ) : null}
          </div>
        ) : null}

        {settings.type === 'savings' ? (
          <div className={MODAL_FIELD}>
            <label className={MODAL_LABEL} htmlFor="budget-savings">
              Meta de ahorro mensual
            </label>
            <input
              id="budget-savings"
              type="number"
              min={0}
              step={1000}
              className={MODAL_INPUT}
              value={settings.savingsGoal ?? ''}
              onChange={(event) =>
                update({
                  savingsGoal: event.target.value
                    ? Number(event.target.value)
                    : undefined,
                })
              }
              placeholder="Ej. 100000"
            />
            <p className={MODAL_HINT}>
              La meta queda registrada junto al presupuesto del hogar.
            </p>
          </div>
        ) : null}

        <ModalFormActions submitLabel="Guardar" />
      </form>
    </Modal>
  )
}