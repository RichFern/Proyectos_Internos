import { useMemo, useState, type FormEvent } from 'react'
import type { Member, SavingsGoal } from '../types'
import { monthKey, parseAmount, todayISO } from '../lib/format'
import { MonthPickerField } from './MonthPickerField'
import { Modal } from './Modal'
import { ModalFormActions } from './ModalFormActions'
import { MODAL_FIELD, MODAL_FORM, MODAL_INPUT, MODAL_LABEL } from './modalForm'

interface Props {
  goal: SavingsGoal
  members: Member[]
  defaultMemberId?: string | null
  onClose: () => void
  onSubmit: (input: {
    amount: number
    date: string
    accountingMonth: string
    memberId?: string
  }) => void
}

export function SavingsDepositModal({
  goal,
  members,
  defaultMemberId,
  onClose,
  onSubmit,
}: Props) {
  const today = todayISO()
  const isShared = goal.visibility !== 'personal'
  const defaultMember =
    members.find((member) => member.id === defaultMemberId)?.id ??
    members.find((member) => member.userUid === defaultMemberId)?.id ??
    members[0]?.id ??
    ''

  const [amount, setAmount] = useState('')
  const [depositDate, setDepositDate] = useState(today)
  const [accountingMonth, setAccountingMonth] = useState(monthKey(today))
  const [memberId, setMemberId] = useState(defaultMember)

  const canSubmit = useMemo(() => parseAmount(amount) > 0, [amount])

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const parsed = parseAmount(amount)
    if (parsed <= 0) return
    onSubmit({
      amount: parsed,
      date: depositDate,
      accountingMonth,
      memberId: isShared ? memberId || undefined : defaultMember || undefined,
    })
    onClose()
  }

  return (
    <Modal title="Abonar a la meta" subtitle={goal.name} onClose={onClose}>
      <form className={MODAL_FORM} onSubmit={handleSubmit}>
        <div className={MODAL_FIELD}>
          <label className={MODAL_LABEL} htmlFor="savings-amount">
            Monto
          </label>
          <input
            id="savings-amount"
            className={MODAL_INPUT}
            inputMode="decimal"
            autoFocus
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Ej. 50000"
            required
          />
        </div>

        <MonthPickerField
          label="Mes correspondiente"
          value={accountingMonth}
          onChange={setAccountingMonth}
        />

        <div className={MODAL_FIELD}>
          <label className={MODAL_LABEL} htmlFor="savings-date">
            Fecha del depósito
          </label>
          <input
            id="savings-date"
            type="date"
            className={MODAL_INPUT}
            value={depositDate}
            onChange={(e) => setDepositDate(e.target.value)}
            required
          />
        </div>

        {isShared && members.length > 0 ? (
          <div className={MODAL_FIELD}>
            <label className={MODAL_LABEL} htmlFor="savings-member">
              Quién abona
            </label>
            <select
              id="savings-member"
              className={MODAL_INPUT}
              value={memberId}
              onChange={(e) => setMemberId(e.target.value)}
              required
            >
              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
          </div>
        ) : null}

        <ModalFormActions
          onCancel={onClose}
          submitLabel="Registrar abono"
          submitDisabled={!canSubmit}
        />
      </form>
    </Modal>
  )
}