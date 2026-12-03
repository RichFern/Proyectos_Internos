import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import type { Member, PlanTier, SavingsGoal, SavingsMovement, Space } from '../types'
import {
  diffMonthsInclusive,
  monthlySavingsNeeded,
  savingsDepositsByMonth,
  savingsProgress,
} from '../lib/savings'
import { formatDate, formatMoney, formatMonth, parseAmount, todayISO } from '../lib/format'
import { spaceCurrency } from '../lib/currency'
import { MEMBER_COLORS } from '../types'
import { PremiumUpsell } from './PremiumUpsell'
import { ProgressRing } from './ProgressRing'
import { Modal } from './Modal'
import { SavingsBarChart } from './SavingsBarChart'
import { SavingsDepositModal } from './SavingsDepositModal'
import { ModalFormActions } from './ModalFormActions'
import {
  MODAL_BTN_CANCEL,
  MODAL_FIELD,
  MODAL_FOOTER,
  MODAL_FORM,
  MODAL_INPUT,
  MODAL_LABEL,
} from './modalForm'
import { limitsFor } from '../lib/plans'
import { AppIcon } from './AppIcon'

interface Props {
  hubSpace: Space | null
  members: Member[]
  planTier: PlanTier
  defaultMemberId?: string | null
  onOpenUpgrade?: () => void
  onAddGoal: (
    spaceId: string,
    input: Pick<
      SavingsGoal,
      'name' | 'targetAmount' | 'color' | 'deadline' | 'note' | 'visibility' | 'ownerMemberId'
    >,
  ) => void
  onRemoveGoal: (spaceId: string, goalId: string) => void
  onAddMovement: (
    spaceId: string,
    input: Pick<
      SavingsMovement,
      'goalId' | 'amount' | 'date' | 'accountingMonth' | 'note' | 'memberId'
    >,
  ) => void
  onRemoveMovement: (spaceId: string, movementId: string) => void
}

type SavingsTab = 'shared' | 'personal'

export function SavingsSection({
  hubSpace,
  members,
  planTier,
  defaultMemberId,
  onOpenUpgrade,
  onAddGoal,
  onRemoveGoal,
  onAddMovement,
  onRemoveMovement,
}: Props) {
  const plan = limitsFor(planTier)

  return (
    <section className="module-page savings-module">
      <header className="module-header">
        <div>
          <h1 className="module-title">Metas de Ahorro</h1>
          <p className="module-subtitle">
            Metas y proyectos del hogar — independientes de tus espacios de gastos.
          </p>
        </div>
      </header>

      <PremiumUpsell feature="savings" planTier={planTier} onOpenUpgrade={onOpenUpgrade} />

      {plan.features.savings && hubSpace ? (
        <SavingsContent
          space={hubSpace}
          members={members}
          defaultMemberId={defaultMemberId}
          onAddGoal={(input) => onAddGoal(hubSpace.id, input)}
          onRemoveGoal={(goalId) => onRemoveGoal(hubSpace.id, goalId)}
          onAddMovement={(input) => onAddMovement(hubSpace.id, input)}
          onRemoveMovement={(movementId) => onRemoveMovement(hubSpace.id, movementId)}
        />
      ) : null}
    </section>
  )
}

function SavingsContent({
  space,
  members,
  defaultMemberId,
  onAddGoal,
  onRemoveGoal,
  onAddMovement,
  onRemoveMovement,
}: {
  space: Space
  members: Member[]
  defaultMemberId?: string | null
  onAddGoal: (
    input: Pick<
      SavingsGoal,
      'name' | 'targetAmount' | 'color' | 'deadline' | 'note' | 'visibility' | 'ownerMemberId'
    >,
  ) => void
  onRemoveGoal: (goalId: string) => void
  onAddMovement: (
    input: Pick<
      SavingsMovement,
      'goalId' | 'amount' | 'date' | 'accountingMonth' | 'note' | 'memberId'
    >,
  ) => void
  onRemoveMovement: (movementId: string) => void
}) {
  const currency = spaceCurrency(space)
  const money = (amount: number) => formatMoney(amount, false, currency)
  const goals = space.savingsGoals ?? []
  const movements = space.savingsMovements ?? []
  const today = todayISO()
  const myMemberId =
    members.find((member) => member.userUid === defaultMemberId)?.id ??
    members[0]?.id ??
    null

  const [tab, setTab] = useState<SavingsTab>('shared')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [detailGoalId, setDetailGoalId] = useState<string | null>(null)
  const [depositGoalId, setDepositGoalId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [target, setTarget] = useState('')
  const [deadline, setDeadline] = useState('')
  const [goalVisibility, setGoalVisibility] = useState<'shared' | 'personal'>('shared')

  const visibleGoals = useMemo(
    () =>
      goals.filter((goal) =>
        tab === 'shared'
          ? goal.visibility !== 'personal'
          : goal.visibility === 'personal' && goal.ownerMemberId === myMemberId,
      ),
    [goals, tab, myMemberId],
  )

  const detailGoal = goals.find((goal) => goal.id === detailGoalId) ?? null
  const depositGoal = goals.find((goal) => goal.id === depositGoalId) ?? null

  const resetCreateForm = () => {
    setName('')
    setTarget('')
    setDeadline('')
    setGoalVisibility('shared')
  }

  const submitGoal = (event: FormEvent) => {
    event.preventDefault()
    const targetAmount = parseAmount(target)
    if (!name.trim() || targetAmount <= 0) return
    onAddGoal({
      name: name.trim(),
      targetAmount,
      color: MEMBER_COLORS[goals.length % MEMBER_COLORS.length],
      deadline: deadline || undefined,
      visibility: goalVisibility,
      ownerMemberId: goalVisibility === 'personal' ? myMemberId ?? undefined : undefined,
    })
    resetCreateForm()
    setShowCreateModal(false)
  }

  return (
    <>
      <div className="module-toolbar">
        <div className="savings-tabs module-segmented">
          <button
            type="button"
            className={`module-segment${tab === 'shared' ? ' active' : ''}`}
            onClick={() => setTab('shared')}
          >
            Ahorros familiares
          </button>
          <button
            type="button"
            className={`module-segment${tab === 'personal' ? ' active' : ''}`}
            onClick={() => setTab('personal')}
          >
            Mis ahorros personales
          </button>
        </div>
        <button
          type="button"
          className="btn btn-accent"
          onClick={() => setShowCreateModal(true)}
        >
          <AppIcon name="plus" size={18} className="ui-icon ui-icon-inline" />
          Nueva Meta
        </button>
      </div>

      {visibleGoals.length === 0 ? (
        <div className="module-empty-state">
          <div className="module-empty-icon" aria-hidden>
            <AppIcon name="target" size={32} className="ui-icon ui-icon-muted" />
          </div>
          <h3>Sin metas todavía</h3>
          <p>Crea una meta {tab === 'shared' ? 'compartida' : 'personal'} para empezar a ahorrar.</p>
          <button type="button" className="btn btn-accent btn-sm" onClick={() => setShowCreateModal(true)}>
            <AppIcon name="plus" size={16} className="ui-icon ui-icon-inline" />
            Crear primera meta
          </button>
        </div>
      ) : (
        <div className="savings-card-grid">
          {visibleGoals.map((goal) => {
            const { saved, percent } = savingsProgress(goal, movements)
            const monthly = monthlySavingsNeeded(goal, movements, today)
            const monthsLeft = goal.deadline
              ? diffMonthsInclusive(today.slice(0, 10), goal.deadline)
              : null

            return (
              <SavingsGoalCard
                key={goal.id}
                goal={goal}
                saved={saved}
                percent={percent}
                monthly={monthly}
                monthsLeft={monthsLeft}
                money={money}
                onOpen={() => setDetailGoalId(goal.id)}
                onDeposit={() => setDepositGoalId(goal.id)}
                onRemove={() => {
                  if (confirm(`¿Eliminar la meta “${goal.name}”?`)) {
                    onRemoveGoal(goal.id)
                  }
                }}
              />
            )
          })}
        </div>
      )}

      {showCreateModal ? (
        <Modal
          title="Nueva meta"
          subtitle="Define tu objetivo de ahorro"
          onClose={() => {
            resetCreateForm()
            setShowCreateModal(false)
          }}
        >
          <form
            className={MODAL_FORM}
            onSubmit={submitGoal}
          >
            <div className={MODAL_FIELD}>
              <label className={MODAL_LABEL} htmlFor="savings-goal-name">
                Nombre
              </label>
              <input
                id="savings-goal-name"
                className={MODAL_INPUT}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Casamiento, viaje, auto…"
                required
                autoFocus
              />
            </div>
            <div className={MODAL_FIELD}>
              <label className={MODAL_LABEL} htmlFor="savings-goal-target">
                Monto objetivo
              </label>
              <input
                id="savings-goal-target"
                className={MODAL_INPUT}
                inputMode="decimal"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                placeholder="500000"
                required
              />
            </div>
            <div className={MODAL_FIELD}>
              <label className={MODAL_LABEL} htmlFor="savings-goal-deadline">
                Fecha límite (opcional)
              </label>
              <input
                id="savings-goal-deadline"
                type="date"
                className={MODAL_INPUT}
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
              />
            </div>
            <div className={MODAL_FIELD}>
              <label className={MODAL_LABEL} htmlFor="savings-goal-visibility">
                Tipo
              </label>
              <select
                id="savings-goal-visibility"
                className={MODAL_INPUT}
                value={goalVisibility}
                onChange={(e) => setGoalVisibility(e.target.value as 'shared' | 'personal')}
              >
                <option value="shared">Compartido</option>
                <option value="personal">Personal</option>
              </select>
            </div>
            <ModalFormActions
              onCancel={() => {
                resetCreateForm()
                setShowCreateModal(false)
              }}
              submitLabel="Crear meta"
            />
          </form>
        </Modal>
      ) : null}

      {depositGoal ? (
        <SavingsDepositModal
          goal={depositGoal}
          members={members}
          defaultMemberId={defaultMemberId}
          onClose={() => setDepositGoalId(null)}
          onSubmit={(input) => {
            onAddMovement({
              goalId: depositGoal.id,
              amount: input.amount,
              date: input.date,
              accountingMonth: input.accountingMonth,
              memberId: input.memberId,
            })
          }}
        />
      ) : null}

      {detailGoal ? (
        <GoalDetailModal
          goal={detailGoal}
          movements={movements.filter((movement) => movement.goalId === detailGoal.id)}
          members={members}
          money={money}
          currency={currency}
          onClose={() => setDetailGoalId(null)}
          onDeposit={() => setDepositGoalId(detailGoal.id)}
          onRemove={() => {
            if (confirm(`¿Eliminar la meta “${detailGoal.name}”?`)) {
              onRemoveGoal(detailGoal.id)
              setDetailGoalId(null)
            }
          }}
          onRemoveMovement={onRemoveMovement}
        />
      ) : null}
    </>
  )
}

function SavingsGoalCard({
  goal,
  saved,
  percent,
  monthly,
  monthsLeft,
  money,
  onOpen,
  onDeposit,
  onRemove,
}: {
  goal: SavingsGoal
  saved: number
  percent: number
  monthly: number | null
  monthsLeft: number | null
  money: (amount: number) => string
  onOpen: () => void
  onDeposit: () => void
  onRemove: () => void
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menuOpen) return
    const close = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [menuOpen])

  return (
    <article className="saas-card savings-goal-card">
      <div className="savings-goal-card-top">
        <button type="button" className="savings-goal-title" onClick={onOpen}>
          {goal.name}
        </button>
        <div className="savings-goal-menu" ref={menuRef}>
          <button
            type="button"
            className="icon-btn-ghost"
            aria-label={`Opciones de ${goal.name}`}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <AppIcon name="more-vertical" size={18} className="ui-icon" />
          </button>
          {menuOpen ? (
            <div className="dropdown-menu">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false)
                  onOpen()
                }}
              >
                Ver detalle
              </button>
              <button
                type="button"
                className="dropdown-danger"
                onClick={() => {
                  setMenuOpen(false)
                  onRemove()
                }}
              >
                Eliminar meta
              </button>
            </div>
          ) : null}
        </div>
      </div>

      <button type="button" className="savings-goal-body" onClick={onOpen}>
        <ProgressRing percent={percent} size={120} stroke={10} variant="brand" />
        <div className="savings-goal-stats">
          <p className="savings-goal-amounts">
            <strong>{money(saved)}</strong>
            <span className="savings-goal-sep">/</span>
            {money(goal.targetAmount)}
          </p>
          {monthsLeft != null && monthsLeft > 0 ? (
            <p className="savings-goal-deadline">
              Faltan {monthsLeft} {monthsLeft === 1 ? 'mes' : 'meses'}
              {goal.deadline ? ` · meta ${formatDate(goal.deadline)}` : ''}
            </p>
          ) : goal.deadline ? (
            <p className="savings-goal-deadline">Meta: {formatDate(goal.deadline)}</p>
          ) : null}
          {monthly ? (
            <p className="savings-goal-projection">~{money(monthly)}/mes para llegar</p>
          ) : null}
        </div>
      </button>

      <button type="button" className="savings-deposit-btn" onClick={onDeposit}>
        <AppIcon name="plus" size={16} className="ui-icon ui-icon-inline" />
        Abonar
      </button>
    </article>
  )
}

function GoalDetailModal({
  goal,
  movements,
  members,
  money,
  currency,
  onClose,
  onDeposit,
  onRemove,
  onRemoveMovement,
}: {
  goal: SavingsGoal
  movements: SavingsMovement[]
  members: Member[]
  money: (amount: number) => string
  currency: string
  onClose: () => void
  onDeposit: () => void
  onRemove: () => void
  onRemoveMovement: (movementId: string) => void
}) {
  const { saved, percent } = savingsProgress(goal, movements)
  const chartData = useMemo(
    () => savingsDepositsByMonth(movements, goal.id),
    [movements, goal.id],
  )
  const monthly = monthlySavingsNeeded(goal, movements, todayISO())
  const memberById = (id?: string) => members.find((member) => member.id === id)

  const sortedMovements = useMemo(
    () => [...movements].sort((a, b) => b.date.localeCompare(a.date)),
    [movements],
  )

  return (
    <Modal title={goal.name} subtitle={`${Math.round(percent * 100)}% completado`} onClose={onClose} wide>
      <div className="savings-detail-head">
        <ProgressRing percent={percent} size={120} variant="brand" />
        <div>
          <p className="savings-goal-amounts">
            <strong>{money(saved)}</strong> de {money(goal.targetAmount)}
          </p>
          {goal.deadline ? <p className="savings-goal-deadline">Meta: {formatDate(goal.deadline)}</p> : null}
          {monthly ? (
            <p className="savings-goal-projection">Necesitan ahorrar {money(monthly)} mensuales para llegar a tiempo.</p>
          ) : null}
          <button type="button" className="btn btn-accent btn-sm savings-detail-deposit" onClick={onDeposit}>
            <AppIcon name="plus" size={16} className="ui-icon ui-icon-inline" />
            Abonar
          </button>
        </div>
      </div>

      <h3 className="module-section-label">Abonos por mes</h3>
      <SavingsBarChart data={chartData} currency={currency} />

      <h3 className="module-section-label">Historial de abonos</h3>
      {sortedMovements.length === 0 ? (
        <p className="module-muted">Aún no hay abonos registrados.</p>
      ) : (
        <div className="savings-movement-list">
          {sortedMovements.map((movement) => {
            const member = memberById(movement.memberId)
            const effortMonth = movement.accountingMonth ?? movement.date.slice(0, 7)
            const initials = member?.name
              ? member.name
                  .split(' ')
                  .map((part) => part[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()
              : '?'
            return (
              <div className="savings-movement-row" key={movement.id}>
                <div
                  className="avatar savings-movement-avatar"
                  style={{ background: member?.color ?? '#94a3b8' }}
                  aria-hidden
                >
                  {initials}
                </div>
                <div className="savings-movement-copy">
                  <div className="row-title">{money(movement.amount)}</div>
                  <div className="row-meta">
                    Depósito {formatDate(movement.date)} · Abono de {formatMonth(effortMonth)}
                    {member ? ` · ${member.name}` : ''}
                    {movement.note ? ` · ${movement.note}` : ''}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  aria-label="Quitar abono"
                  onClick={() => onRemoveMovement(movement.id)}
                >
                  <AppIcon name="x" size={16} className="ui-icon" />
                </button>
              </div>
            )
          })}
        </div>
      )}
      <div className={`${MODAL_FOOTER} justify-between`}>
        <button
          type="button"
          className="rounded-xl px-4 py-2.5 text-sm font-medium text-rose hover:bg-rose/10"
          onClick={onRemove}
        >
          Eliminar meta
        </button>
        <button type="button" className={MODAL_BTN_CANCEL} onClick={onClose}>
          Cerrar
        </button>
      </div>
    </Modal>
  )
}
