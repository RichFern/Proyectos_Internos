import { useState } from 'react'
import type { FormEvent } from 'react'
import type { Member } from '../types'
import { Modal } from './Modal'
import { formatMonth, parseAmount } from '../lib/format'
import { incomeForMonth } from '../lib/members'
import { ModalFormActions } from './ModalFormActions'
import {
  MODAL_CHECKBOX_INPUT,
  MODAL_CHECKBOX_LABEL,
  BANK_FORM,
  MODAL_FIELD,
  MODAL_HINT,
  MODAL_INPUT,
  MODAL_LABEL,
} from './modalForm'

interface Props {
  initial?: Member | null
  month?: string | null
  intentHint?: string
  requiresIncome?: boolean
  peopleLabel?: string
  onClose: () => void
  onSave: (input: {
    name: string
    income: number
    contributionPercent?: number
    monthIncome?: { month: string; amount: number } | null
    incomeVariable?: boolean
  }) => void
}

export function MemberFormModal({
  initial,
  month,
  intentHint,
  requiresIncome = true,
  peopleLabel = 'persona',
  onClose,
  onSave,
}: Props) {
  const activeMonth = month && month !== 'all' ? month : null
  const baseIncome = initial?.income ?? 0
  const hasOverride = Boolean(
    activeMonth && initial?.incomeByMonth?.[activeMonth] != null,
  )
  const currentMonthIncome = initial
    ? incomeForMonth(initial, activeMonth)
    : baseIncome

  const [name, setName] = useState(initial?.name ?? '')
  const [income, setIncome] = useState(String(baseIncome || ''))
  const [contributionPercent, setContributionPercent] = useState(
    initial?.contributionPercent != null
      ? String(initial.contributionPercent)
      : '',
  )
  const [incomeVariable, setIncomeVariable] = useState(
    Boolean(initial?.incomeVariable),
  )
  const [useMonthOverride, setUseMonthOverride] = useState(hasOverride)
  const [monthAmount, setMonthAmount] = useState(
    String(hasOverride ? currentMonthIncome : baseIncome || ''),
  )

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return

    if (!requiresIncome) {
      onSave({
        name: name.trim(),
        income: 0,
      })
      onClose()
      return
    }

    const base = parseAmount(income)
    if (Number.isNaN(base) || base < 0) return
    const percent =
      contributionPercent === '' ? undefined : parseAmount(contributionPercent)
    if (
      percent != null &&
      (Number.isNaN(percent) || percent < 0 || percent > 100)
    ) {
      return
    }

    let monthIncomePayload: { month: string; amount: number } | null = null
    if (activeMonth) {
      if (useMonthOverride) {
        const mVal = parseAmount(monthAmount)
        if (Number.isNaN(mVal) || mVal < 0) return
        monthIncomePayload = { month: activeMonth, amount: mVal }
      } else {
        monthIncomePayload = { month: activeMonth, amount: -1 }
      }
    }

    onSave({
      name: name.trim(),
      income: base,
      contributionPercent: percent,
      monthIncome: monthIncomePayload,
      incomeVariable,
    })
    onClose()
  }

  return (
    <Modal
      title={initial ? `Editar ${peopleLabel}` : `Agregar ${peopleLabel}`}
      subtitle={
        intentHint ??
        (requiresIncome
          ? 'El ingreso se usa para repartir en proporción. Puedes cambiarlo solo para un mes.'
          : 'Solo el nombre. El reparto será en partes iguales (50/50).')
      }
      onClose={onClose}
      banking
    >
      <form className={BANK_FORM} onSubmit={submit}>
        <div className={MODAL_FIELD}>
          <label className={MODAL_LABEL} htmlFor="member-name">
            Nombre
          </label>
          <input
            id="member-name"
            className={MODAL_INPUT}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nombre"
            autoComplete="off"
            enterKeyHint="next"
            required
          />
        </div>

        {requiresIncome ? (
          <>
            <div className={MODAL_FIELD}>
              <label className={MODAL_LABEL} htmlFor="member-income">
                Ingreso base (meses sin cambio)
              </label>
              <input
                id="member-income"
                type="text"
                inputMode="numeric"
                className={MODAL_INPUT}
                value={income}
                onChange={(e) => setIncome(e.target.value)}
                placeholder="850000"
                autoComplete="off"
                enterKeyHint="next"
                required
              />
            </div>

            <div className={MODAL_FIELD}>
              <label className={MODAL_LABEL} htmlFor="member-percent">
                Porcentaje acordado (opcional)
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="member-percent"
                  type="text"
                  inputMode="decimal"
                  className={MODAL_INPUT}
                  value={contributionPercent}
                  onChange={(e) => setContributionPercent(e.target.value)}
                  placeholder="Ej. 60"
                  autoComplete="off"
                />
                <span className="text-sm font-medium text-gray-500">%</span>
              </div>
              <p className={MODAL_HINT}>
                Si los porcentajes de todas las personas suman 100%, reemplazan el reparto por
                sueldo como regla habitual del espacio.
              </p>
            </div>

            <label className={MODAL_CHECKBOX_LABEL}>
              <input
                type="checkbox"
                className={MODAL_CHECKBOX_INPUT}
                checked={incomeVariable}
                onChange={(e) => setIncomeVariable(e.target.checked)}
              />
              <span className="text-sm font-medium text-gray-800">
                Sueldo variable (confirmar el monto cada mes)
              </span>
            </label>

            {activeMonth ? (
              <div className="flex flex-col gap-4 rounded-xl border border-gray-100 bg-gray-50 p-4">
                <p className={MODAL_HINT}>
                  Mes seleccionado:{' '}
                  <strong className="text-gray-800">{formatMonth(activeMonth)}</strong>
                </p>
                <label className={MODAL_CHECKBOX_LABEL}>
                  <input
                    type="checkbox"
                    className={MODAL_CHECKBOX_INPUT}
                    checked={useMonthOverride}
                    onChange={(e) => setUseMonthOverride(e.target.checked)}
                  />
                  <span className="text-sm font-medium text-gray-800">
                    Usar otro ingreso solo en este mes
                  </span>
                </label>
                {useMonthOverride ? (
                  <div className={MODAL_FIELD}>
                    <label className={MODAL_LABEL} htmlFor="member-month-income">
                      Ingreso de este mes
                    </label>
                    <input
                      id="member-month-income"
                      type="text"
                      inputMode="numeric"
                      className={MODAL_INPUT}
                      value={monthAmount}
                      onChange={(e) => setMonthAmount(e.target.value)}
                      autoComplete="off"
                      required
                    />
                  </div>
                ) : (
                  <p className={MODAL_HINT}>Se usará el ingreso base para este mes.</p>
                )}
              </div>
            ) : (
              <p className={MODAL_HINT}>
                Elige un mes concreto arriba para cargar un sueldo distinto solo ese mes
                (aguinaldo, cambio de laburo, etc.).
              </p>
            )}
          </>
        ) : (
          <p className={MODAL_HINT}>
            No hace falta cargar sueldos. Cada gasto se reparte en partes iguales entre quienes
            participen.
          </p>
        )}

        <ModalFormActions banking onCancel={onClose} submitLabel="Guardar" />
      </form>
    </Modal>
  )
}