import { useEffect, useMemo, useRef, useState } from 'react'
import type {
  Expense,
  ExpenseCategory,
  ExpenseDraft,
  ExpenseTemplate,
  InstallmentPlan,
  Member,
  SettlementRecord,
  Space,
  PlanTier,
} from '../types'
import { KIND_LABELS } from '../types'
import { addCustomCategory, categoryLabel } from '../lib/categories'
import { ExpenseFilterBar } from './ExpenseFilterBar'
import { YearModal } from './YearModal'
import { CategoryHistoryModal } from './CategoryHistoryModal'
import { IconPicker } from './IconPicker'
import { Modal } from './Modal'
import { AppIcon, LockedLabel, SpaceIcon, UiCheck } from './AppIcon'
import type { UpgradeFeature } from './UpgradeModal'
import {
  categoryTotals,
  computeBalances,
  personCategoryTotals,
  personStats,
  totalSpent,
} from '../lib/balances'
import {
  applySettlementRecords,
  filterSettlementRecords,
  pendingSettlements,
  settlementRecordFromSuggestion,
} from '../lib/settlements'
import { categoryBudgetStatus } from '../lib/budgets'
import { addPaymentMethod } from '../lib/paymentMethods'
import { ShareMenu } from './ShareMenu'
import {
  exportCartolaCsv,
  openWhatsApp,
  personBalanceText,
  personDetailText,
  settlementNudgeText,
} from '../lib/export'
import { deleteReceipt, saveReceipt } from '../lib/receipts'
import {
  dueAlerts,
  planProgress,
} from '../lib/installments'
import { incomeForMonth } from '../lib/members'
import {
  currentMonth,
  formatDate,
  formatMoney,
  formatMonth,
  formatPercent,
  monthStartISO,
  parseAmount,
  todayISO,
} from '../lib/format'
import {
  availableMonths,
  defaultMonthFilter,
  filterExpenses,
  monthExpenseCounts,
  spaceForMonth,
  type ExpenseFilters,
  type ExpenseSort,
  type MonthFilter,
} from '../lib/months'
import { MemberFormModal } from './MemberFormModal'
import { ExpenseFormModal, type ExpenseSaveOptions } from './ExpenseFormModal'
import { MonthNav } from './MonthNav'
import { AlertsBell } from './AlertsBell'
import { BudgetModal } from './BudgetModal'
import { ExpenseCartola } from './ExpenseCartola'
import { canAccessExpense } from '../lib/identity'
import { COMMON_CURRENCIES, currencyLabel, spaceCurrency } from '../lib/currency'
import { limitsFor, canAccessHistoryMonth } from '../lib/plans'
import { presetForSpace, spaceIcon } from '../lib/spacePresets'
import { yearSpend } from '../lib/year'
import { TOOLBAR_ACTION } from '../lib/uiChips'
import type { LucideIcon } from 'lucide-react'
import {
  BarChart3,
  Calendar,
  CheckCircle2,
  Coins,
  PieChart,
  Scale,
  Search,
  SlidersHorizontal,
  User,
  Wallet,
} from 'lucide-react'
import type { ReactNode } from 'react'

const SPACE_ROOT = 'flex min-w-0 flex-col gap-4 pb-24 md:pb-6'
const SUMMARY_CARD =
  'relative flex flex-col gap-1 overflow-hidden rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition-shadow hover:shadow-md'
const SUMMARY_AMOUNT =
  'text-4xl font-extrabold tracking-tight text-gray-900 tabular-nums'
const SECTION = 'mt-6 flex flex-wrap items-center justify-between gap-2'
const H2 = 'text-lg font-bold text-gray-900'
const EMPTY =
  'flex flex-col items-center justify-center rounded-2xl border border-gray-100 bg-gray-50/60 p-10 text-center'
const AMANO_CHIP =
  'inline-block rounded-lg bg-emerald-100 px-3 py-1 text-xl font-bold text-emerald-700'
const CHIP =
  'inline-flex items-center rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-xs font-semibold text-gray-600'
const BTN_PRI_SM =
  'rounded-lg bg-gradient-to-r from-coral to-orange px-3 py-1.5 text-sm font-semibold text-white shadow-sm'
const TOOLBAR_CHIP = TOOLBAR_ACTION
const BTN_SEC_SM =
  'rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm font-semibold text-gray-700 hover:bg-gray-50'
const BTN_GHOST_SM =
  'rounded-lg px-3 py-1.5 text-sm font-semibold text-gray-600 hover:bg-gray-100'
const BTN_DANGER_SM =
  'rounded-lg border border-rose/30 bg-rose/5 px-3 py-1.5 text-sm font-semibold text-rose'
const MEMBER_BTN_EDIT =
  'rounded-full border border-gray-200 px-4 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-50'
const MEMBER_BTN_REMOVE =
  'rounded-full border border-red-100 bg-red-50 px-4 py-1.5 text-sm font-medium text-red-600 hover:bg-red-100'
const BTN_PRI =
  'rounded-lg bg-gradient-to-r from-coral to-orange px-4 py-3 text-sm font-bold text-white shadow-sm'
const INPUT_SEARCH =
  'w-full rounded-lg border border-gray-200 px-3 py-2.5 text-base outline-none focus:border-teal focus:ring-2 focus:ring-teal/20'

type Tab = 'resumen' | 'gastos' | 'personas' | 'saldos'

type ExpenseModalState =
  | null
  | { mode: 'create'; draft?: ExpenseDraft }
  | { mode: 'edit'; expense: Expense }
  | { mode: 'repeat'; expense: Expense }
  | { mode: 'template'; template: ExpenseTemplate }

interface Props {
  space: Space
  onDeleteSpace: () => void
  onAddMember: (
    input: Pick<Member, 'name' | 'income' | 'contributionPercent' | 'incomeVariable'>,
  ) => void
  onUpdateMember: (
    id: string,
    input: {
      name: string
      income: number
      contributionPercent?: number
      incomeVariable?: boolean
      monthIncome?: { month: string; amount: number } | null
    },
  ) => void
  onRemoveMember: (id: string) => void
  onAddExpense: (input: ExpenseDraft) => string
  onUpdateExpense: (id: string, input: ExpenseDraft) => void
  onRemoveExpense: (id: string) => void
  onAddTemplate: (
    input: Omit<ExpenseTemplate, 'id' | 'createdAt' | 'updatedAt'>,
  ) => string
  onRemoveTemplate: (id: string) => void
  onAddInstallmentPlan: (input: {
    description: string
    category: InstallmentPlan['category']
    totalAmount: number
    installmentCount: number
    paidById: string
    splitMode: InstallmentPlan['splitMode']
    participantIds: string[]
    customShares?: Record<string, number>
    visibility?: InstallmentPlan['visibility']
    ownerUid?: string | null
    startDate: string
    notes?: string
  }) => string
  onRecordSettlement: (
    input: Omit<SettlementRecord, 'id' | 'createdAt'>,
  ) => void
  onRemoveSettlement: (recordId: string) => void
  onSetCategoryBudget: (
    month: string,
    category: ExpenseCategory,
    limit: number | null,
  ) => void
  currentUserUid: string | null
  planTier: PlanTier
  onUpdateSpace: (patch: Partial<Space>) => void
  expenseNudge?: number
  peopleNudge?: number
  pendingExpenseDraft?: ExpenseDraft | null
  onConsumePendingExpenseDraft?: () => void
  viewerName?: string | null
  otherSpaces?: { id: string; name: string }[]
  onMoveExpense?: (expenseId: string, toSpaceId: string) => void
  onOpenUpgrade?: (feature: UpgradeFeature) => void
  onHistoryBlocked?: () => void
  /** Cambia la pestaña interna (p. ej. desde vista global de Saldos). */
  navigateTab?: Tab | null
  onNavigateTabConsumed?: () => void
}

export function SpaceView({
  space,
  onDeleteSpace,
  onAddMember,
  onUpdateMember,
  onRemoveMember,
  onAddExpense,
  onUpdateExpense,
  onRemoveExpense,
  onAddTemplate,
  onRemoveTemplate,
  onAddInstallmentPlan,
  onRecordSettlement,
  onRemoveSettlement,
  onSetCategoryBudget,
  currentUserUid,
  planTier,
  onUpdateSpace,
  expenseNudge = 0,
  peopleNudge = 0,
  pendingExpenseDraft = null,
  onConsumePendingExpenseDraft,
  viewerName = null,
  otherSpaces = [],
  onMoveExpense,
  onOpenUpgrade,
  onHistoryBlocked,
  navigateTab = null,
  onNavigateTabConsumed,
}: Props) {
  const preset = presetForSpace(space)
  const [tab, setTab] = useState<Tab>('resumen')
  const [memberModal, setMemberModal] = useState<Member | null | 'new'>(null)
  const [expenseModal, setExpenseModal] = useState<ExpenseModalState>(null)
  const [pendingExpenseAfterMember, setPendingExpenseAfterMember] =
    useState(false)
  const memberSavedRef = useRef(false)
  const [month, setMonth] = useState<MonthFilter>(() => defaultMonthFilter(space))
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState<ExpenseFilters>({})
  const [sort, setSort] = useState<ExpenseSort>('date-desc')
  const [showBudget, setShowBudget] = useState(false)
  const [showYear, setShowYear] = useState(false)
  const [showIconPicker, setShowIconPicker] = useState(false)
  const [showSearch, setShowSearch] = useState(false)
  const [showAbono, setShowAbono] = useState(false)
  const [showCurrency, setShowCurrency] = useState(false)
  const [toolbarExpanded, setToolbarExpanded] = useState(false)
  const [historyCategory, setHistoryCategory] = useState<string | null>(null)
  const [visibleExpenseCount, setVisibleExpenseCount] = useState(20)
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(
    () => space.members[0]?.id ?? null,
  )

  useEffect(() => {
    setMonth(defaultMonthFilter(space))
    setQuery('')
    setFilters({})
    setSort('date-desc')
    setSelectedPersonId(space.members[0]?.id ?? null)
  }, [space.id])

  useEffect(() => {
    if (
      selectedPersonId &&
      !space.members.some((m) => m.id === selectedPersonId)
    ) {
      setSelectedPersonId(space.members[0]?.id ?? null)
    } else if (!selectedPersonId && space.members[0]) {
      setSelectedPersonId(space.members[0].id)
    }
  }, [space.members, selectedPersonId])

  useEffect(() => {
    setVisibleExpenseCount(20)
  }, [space.id, month, query, filters, sort])

  useEffect(() => {
    if (!pendingExpenseAfterMember) return
    if (space.members.length === 0) return
    setPendingExpenseAfterMember(false)
    setExpenseModal({ mode: 'create' })
  }, [pendingExpenseAfterMember, space.members.length])

  const accessibleSpace = useMemo(
    () => ({
      ...space,
      expenses: space.expenses.filter((expense) =>
        canAccessExpense(expense, currentUserUid),
      ),
    }),
    [space, currentUserUid],
  )
  const months = useMemo(
    () => availableMonths(accessibleSpace.expenses, month),
    [accessibleSpace.expenses, month],
  )
  const monthCounts = useMemo(
    () => monthExpenseCounts(accessibleSpace.expenses),
    [accessibleSpace.expenses],
  )
  const memberName = (id: string) =>
    space.members.find((m) => m.id === id)?.name ?? '—'
  const balanceMonth = month !== 'all' ? month : null

  const filteredExpenses = useMemo(
    () =>
      filterExpenses(
        accessibleSpace.expenses,
        month,
        query,
        memberName,
        filters,
        sort,
      ),
    [accessibleSpace.expenses, month, query, filters, sort, space.members],
  )

  const monthExpenses = useMemo(
    () =>
      filterExpenses(accessibleSpace.expenses, month, '', memberName),
    [accessibleSpace.expenses, month, space.members],
  )

  const scopedSpace = useMemo(
    () => spaceForMonth(accessibleSpace, month),
    [accessibleSpace, month],
  )

  const yearRows = useMemo(
    () => yearSpend(accessibleSpace.expenses, (month === 'all' ? currentMonth() : month).slice(0, 4)),
    [accessibleSpace.expenses, month],
  )
  const yearHasSpend = useMemo(
    () => yearRows.some((row) => row.amount > 0),
    [yearRows],
  )

  const settlementRecords = useMemo(
    () => filterSettlementRecords(space.settlementRecords ?? [], balanceMonth),
    [space.settlementRecords, balanceMonth],
  )

  const balances = useMemo(() => {
    const base = computeBalances(scopedSpace, balanceMonth)
    return applySettlementRecords(base, settlementRecords)
  }, [scopedSpace, balanceMonth, settlementRecords])

  const settlements = useMemo(() => pendingSettlements(balances), [balances])
  const cats = useMemo(() => categoryTotals(scopedSpace), [scopedSpace])
  const budgetStatus = useMemo(
    () => categoryBudgetStatus(scopedSpace, balanceMonth),
    [scopedSpace, balanceMonth],
  )
  const spent = totalSpent(scopedSpace)
  const categoryBudgetAlerts = budgetStatus
    .filter((item) => item.over && item.limit)
    .map((item) => ({
      label: item.label,
      spent: item.spent,
      limit: item.limit!,
    }))
  const totalLimit = space.budgetSettings?.totalLimit
  const alertSettings = space.alertSettings ?? {
    dueEnabled: true,
    dueDays: 1,
    budgetEnabled: true,
  }
  const computedBudgetAlerts =
    space.budgetSettings?.type === 'total' &&
    totalLimit &&
    spent > totalLimit
      ? [
          ...categoryBudgetAlerts,
          { label: 'Total mensual', spent, limit: totalLimit },
        ]
      : categoryBudgetAlerts
  const overBudget = alertSettings.budgetEnabled ? computedBudgetAlerts : []
  const plan = limitsFor(planTier)
  const currency = spaceCurrency(space)
  const money = (amount: number, exact = false) => formatMoney(amount, exact, currency)
  const maxCat = cats[0]?.amount || 1
  const monthLabel = month === 'all' ? 'todos los meses' : formatMonth(month)
  const defaultDate = month === 'all' ? todayISO() : monthStartISO(month)

  const alerts = useMemo(() => {
    if (!alertSettings.dueEnabled) return []
    return dueAlerts(
      accessibleSpace.expenses,
      todayISO(),
      alertSettings.dueDays,
    ).filter(
      (a) => a.status === 'overdue' || a.status === 'due_soon',
    )
  }, [
    accessibleSpace.expenses,
    alertSettings.dueEnabled,
    alertSettings.dueDays,
  ])

  const person = useMemo(() => {
    if (!selectedPersonId) return null
    return personStats(scopedSpace, selectedPersonId, balanceMonth)
  }, [scopedSpace, selectedPersonId, balanceMonth])

  const myMember = useMemo(() => {
    if (currentUserUid) {
      const byUid = space.members.find((member) => member.userUid === currentUserUid)
      if (byUid) return byUid
    }
    const hint = viewerName?.trim().toLowerCase()
    if (!hint) return null
    return (
      space.members.find((member) => member.name.trim().toLowerCase() === hint) ??
      space.members.find((member) => hint.includes(member.name.trim().toLowerCase()))
    )
  }, [space.members, currentUserUid, viewerName])

  const myStats = useMemo(() => {
    if (!myMember) return null
    return personStats(scopedSpace, myMember.id, balanceMonth)
  }, [myMember, scopedSpace, balanceMonth])

  const personCats = useMemo(() => {
    if (!selectedPersonId) return []
    return personCategoryTotals(scopedSpace, selectedPersonId, balanceMonth)
  }, [scopedSpace, selectedPersonId, balanceMonth])

  const pendingVariableIncomes = useMemo(() => {
    if (!balanceMonth) return []
    return space.members.filter(
      (member) =>
        member.incomeVariable && member.incomeByMonth?.[balanceMonth] == null,
    )
  }, [space.members, balanceMonth])

  const plans = space.installmentPlans ?? []
  const contributionTotal = space.members.reduce(
    (sum, member) => sum + (member.contributionPercent ?? 0),
    0,
  )
  const usesManualContributions =
    Math.abs(contributionTotal - 100) < 0.01

  const openCreate = (draft?: ExpenseDraft) => {
    if (space.members.length === 0) {
      setPendingExpenseAfterMember(true)
      setMemberModal('new')
      return
    }
    if (accessibleSpace.expenses.length >= plan.maxExpensesPerSpace) {
      alert(
        `Llegaste al límite de ${plan.maxExpensesPerSpace} gastos del plan ${plan.label}.`,
      )
      return
    }
    setExpenseModal({ mode: 'create', draft })
  }

  const lastExpenseNudge = useRef(expenseNudge)
  const lastPeopleNudge = useRef(peopleNudge)
  const lastPendingDraft = useRef<ExpenseDraft | null>(null)

  useEffect(() => {
    if (!pendingExpenseDraft) return
    if (pendingExpenseDraft === lastPendingDraft.current) return
    lastPendingDraft.current = pendingExpenseDraft
    setTab('gastos')
    openCreate(pendingExpenseDraft)
    onConsumePendingExpenseDraft?.()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingExpenseDraft, onConsumePendingExpenseDraft])

  useEffect(() => {
    if (expenseNudge === lastExpenseNudge.current) return
    lastExpenseNudge.current = expenseNudge
    if (!expenseNudge) return
    openCreate()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expenseNudge])

  useEffect(() => {
    if (!navigateTab) return
    setTab(navigateTab)
    onNavigateTabConsumed?.()
  }, [navigateTab, onNavigateTabConsumed])

  useEffect(() => {
    if (peopleNudge === lastPeopleNudge.current) return
    lastPeopleNudge.current = peopleNudge
    if (!peopleNudge) return
    setTab('personas')
    setMemberModal('new')
  }, [peopleNudge])

  const markSettled = (s: (typeof settlements)[0]) => {
    onRecordSettlement(
      settlementRecordFromSuggestion(s, balanceMonth, todayISO()),
    )
  }

  const handleSaveExpense = (input: ExpenseDraft, options: ExpenseSaveOptions) => {
    if (options.installment) {
      onAddInstallmentPlan({
        description: input.description,
        category: input.category,
        totalAmount: options.installment.totalAmount,
        installmentCount: options.installment.installmentCount,
        paidById: input.paidById,
        splitMode: input.splitMode,
        participantIds: input.participantIds,
        customShares: input.customShares,
        visibility: input.visibility,
        ownerUid: input.ownerUid,
        startDate: options.installment.startDate,
        notes: input.notes,
      })
      return
    }

    let templateId = input.templateId
    if (options.saveAsTemplate) {
      templateId = onAddTemplate({
        description: input.description,
        amount: input.amount,
        category: input.category,
        paidById: input.paidById,
        splitMode: input.splitMode,
        participantIds: input.participantIds,
        customShares: input.customShares,
        visibility: input.visibility,
        ownerUid: input.ownerUid,
        notes: input.notes,
      })
    }
    const payload = { ...input, templateId }
    let expenseId =
      expenseModal?.mode === 'edit' ? expenseModal.expense.id : ''
    if (expenseModal?.mode === 'edit') {
      onUpdateExpense(expenseModal.expense.id, payload)
      if (options.moveToSpaceId && onMoveExpense) {
        onMoveExpense(expenseModal.expense.id, options.moveToSpaceId)
      }
    } else {
      expenseId = onAddExpense(payload)
    }
    if (expenseId && options.receipt instanceof Blob) {
      void saveReceipt(expenseId, options.receipt)
    } else if (expenseId && options.receipt === 'remove') {
      void deleteReceipt(expenseId)
    }
  }

  return (
    <div className={SPACE_ROOT}>
      <header className="space-y-3 border-b border-gray-100 pb-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="flex items-center gap-2 text-xl font-bold text-gray-900">
              <button
                type="button"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal/10 text-teal"
                aria-label="Cambiar icono del espacio"
                onClick={() => setShowIconPicker(true)}
              >
                <SpaceIcon space={space} size={20} />
              </button>
              <span className="truncate">{space.name}</span>
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              {space.description || 'Cuenta compartida'}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <AlertsBell
              dueAlerts={alerts}
              budgetAlerts={overBudget}
              settings={alertSettings}
              onUpdateSettings={(settings) =>
                onUpdateSpace({ alertSettings: settings })
              }
              onOpenExpense={(expenseId) => {
                const expense = accessibleSpace.expenses.find(
                  (item) => item.id === expenseId,
                )
                if (expense) setExpenseModal({ mode: 'edit', expense })
              }}
            />
            <button
              type="button"
              className={`${BTN_DANGER_SM} hidden md:inline-flex`}
              onClick={() => {
                if (confirm(`¿Eliminar el espacio “${space.name}”?`)) onDeleteSpace()
              }}
            >
              Eliminar
            </button>
          </div>
        </div>
        <div className="hidden flex-wrap gap-2 md:flex">
          <span className={CHIP}>{KIND_LABELS[space.kind]}</span>
          {space.visibility === 'personal' ? (
            <span className={`${CHIP} border-teal/30 bg-teal/5 text-teal`}>
              <LockedLabel>Personal</LockedLabel>
            </span>
          ) : null}
          <span className={CHIP}>{space.members.length} personas</span>
          <span className={CHIP}>{scopedSpace.expenses.length} gastos</span>
          <span className={CHIP}>
            {money(spent)} · {monthLabel}
          </span>
        </div>
      </header>

      <div
        className={`flex flex-col${toolbarExpanded ? ' rounded-xl ring-1 ring-teal/20' : ''}`}
      >
        <MonthNav
          month={month}
          months={months}
          counts={monthCounts}
          onChange={setMonth}
          canAccessMonth={(key) => canAccessHistoryMonth(planTier, key)}
          onHistoryBlocked={onHistoryBlocked}
        />
        <div className="mt-4 flex flex-wrap gap-2">
          {month !== 'all' && preset.showBudgets ? (
            <button
              type="button"
              className={`${TOOLBAR_CHIP}${!plan.features.budgets ? ' opacity-60' : ''}`}
              onClick={() => {
                if (!plan.features.budgets) {
                  onOpenUpgrade?.('budgets')
                  return
                }
                setShowBudget(true)
              }}
            >
              <PieChart size={16} className="text-gray-500" aria-hidden />
              {!plan.features.budgets ? (
                <LockedLabel>Presupuesto</LockedLabel>
              ) : (
                'Presupuesto'
              )}
            </button>
          ) : null}
          <button type="button" className={TOOLBAR_CHIP} onClick={() => setShowYear(true)}>
            <Calendar size={16} className="text-gray-500" aria-hidden />
            El año
          </button>
          <ShareMenu
            space={accessibleSpace}
            month={month}
            members={space.members}
            memberName={memberName}
            disabled={scopedSpace.expenses.length === 0}
            allowExport={plan.features.advancedExport}
            triggerClassName={TOOLBAR_CHIP}
          />
          <button
            type="button"
            className={`${TOOLBAR_CHIP}${!plan.features.multipleCurrencies ? ' opacity-60' : ''}`}
            onClick={() => {
              if (!plan.features.multipleCurrencies) {
                onOpenUpgrade?.('multipleCurrencies')
                return
              }
              setShowCurrency(true)
            }}
            title={
              plan.features.multipleCurrencies
                ? 'Moneda del espacio'
                : 'Multimoneda — disponible en Premium'
            }
          >
            <Coins size={16} className="text-gray-500" aria-hidden />
            {!plan.features.multipleCurrencies ? (
              <LockedLabel>{currency}</LockedLabel>
            ) : (
              currency
            )}
          </button>
          <button
            type="button"
            className={`${TOOLBAR_CHIP}${
              showSearch || query ? ' border-gray-300 bg-gray-50 text-gray-900' : ''
            }`}
            onClick={() => setShowSearch((open) => !open)}
            aria-label="Buscar"
          >
            <Search size={16} className="text-gray-500" aria-hidden />
            Buscar
          </button>
        </div>
        <button
          type="button"
          className={`${TOOLBAR_CHIP} mt-2 md:hidden`}
          aria-expanded={toolbarExpanded}
          onClick={() => setToolbarExpanded((open) => !open)}
        >
          <SlidersHorizontal size={16} className="text-gray-500" aria-hidden />
          {toolbarExpanded ? 'Menos' : 'Más'}
        </button>
        {showSearch || query ? (
          <label className="block w-full">
            <span className="sr-only">Buscar gasto</span>
            <input
              type="search"
              className={INPUT_SEARCH}
              placeholder="Buscar gasto, nota o quién pagó…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
        ) : null}
      </div>

      <nav
        className="mb-8 flex w-full overflow-x-auto rounded-xl bg-gray-100/80 p-1.5 backdrop-blur-sm [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        aria-label="Secciones"
      >
        {(
          [
            ['resumen', 'Resumen'],
            ['gastos', 'Gastos'],
            ['personas', preset.peopleLabel],
            ['saldos', 'Saldos'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={
              tab === id
                ? 'flex-1 whitespace-nowrap rounded-lg bg-white px-6 py-2 text-sm font-bold text-gray-900 shadow-sm transition-all sm:flex-none'
                : 'flex-1 whitespace-nowrap rounded-lg px-6 py-2 text-sm font-medium text-gray-600 transition-all hover:text-gray-800 sm:flex-none'
            }
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </nav>

      <div className="flex min-w-0 flex-col gap-4">
        {tab === 'resumen' ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <FintechSummaryCard
                label="Gasto total del mes"
                icon={Wallet}
                amount={money(spent)}
                meta={monthLabel}
              />
              <FintechSummaryCard
                label="Tu gasto acumulado"
                icon={User}
                amount={myStats ? money(myStats.share) : '—'}
                meta={
                  myMember
                    ? `${myMember.name} · te corresponde este mes`
                    : 'Vincula tu usuario a una persona del espacio'
                }
              />
              <div className={`${SUMMARY_CARD} sm:col-span-2 lg:col-span-1`}>
                <Scale
                  className="pointer-events-none absolute right-3 top-3 h-10 w-10 text-gray-200"
                  strokeWidth={1.25}
                  aria-hidden
                />
                <p className="text-sm font-medium text-gray-500">Saldo final</p>
                {settlements.length === 0 ? (
                  <>
                    <span className={AMANO_CHIP}>A mano</span>
                    <p className="mt-2 text-sm text-gray-500">
                      Nadie debe dinero este período
                    </p>
                  </>
                ) : (
                  <>
                    <span className="text-2xl font-extrabold tracking-tight text-gray-900">
                      {settlements[0].fromName} → {settlements[0].toName}
                    </span>
                    <span className={SUMMARY_AMOUNT}>
                      {money(settlements[0].amount, true)}
                    </span>
                    <p className="text-sm text-gray-500">
                      {settlements.length > 1 ? `+${settlements.length - 1} transferencia(s) más` : ''}
                    </p>
                  </>
                )}
              </div>
            </div>

            <button
              type="button"
              className="flex w-full items-center justify-between gap-4 rounded-xl border border-gray-100 bg-white p-4 text-left shadow-sm transition hover:border-teal/30"
              onClick={() => setShowYear(true)}
            >
              <span className="flex flex-col gap-0.5">
                <strong className="text-gray-900">Así va el año</strong>
                <span className="text-sm text-gray-500">Compara meses y mira el gráfico</span>
              </span>
              {yearHasSpend ? (
                <span className="flex h-12 items-end gap-1" aria-hidden>
                  {yearRows.map((row) => {
                    const max = Math.max(1, ...yearRows.map((item) => item.amount))
                    const active =
                      row.month === (month === 'all' ? currentMonth() : month)
                    return (
                      <span
                        key={row.month}
                        className={`w-2 rounded-t-sm ${active ? 'bg-teal' : 'bg-gray-200'}`}
                        style={{ height: `${Math.max(12, (row.amount / max) * 100)}%` }}
                      />
                    )
                  })}
                </span>
              ) : (
                <span className="flex max-w-[11rem] flex-col items-center gap-2 text-center sm:items-end sm:text-right">
                  <BarChart3
                    className="h-12 w-12 shrink-0 text-gray-200"
                    strokeWidth={1.25}
                    aria-hidden
                  />
                  <span className="text-xs leading-snug text-gray-500 sm:text-sm">
                    Registra tu primer gasto para ver las tendencias del año
                  </span>
                </span>
              )}
            </button>

            <div className={`${SECTION} mt-5`}>
              <h2 className={H2}>Cómo saldar este mes</h2>
            </div>
            {space.members.length === 0 || scopedSpace.expenses.length === 0 ? (
              <SettleNoExpensesEmpty monthLabel={monthLabel} />
            ) : settlements.length === 0 ? (
              <SettleAllClearEmpty />
            ) : (
              <div className="flex flex-col gap-2">
                {settlements.map((s) => (
                  <div className="flex flex-col gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between" key={`${s.fromId}-${s.toId}`}>
                    <div>
                      <strong>{s.fromName}</strong> le transfiere a{' '}
                      <strong>{s.toName}</strong>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="text-base font-bold tabular-nums text-gray-900">{money(s.amount, true)}</div>
                      <button
                        type="button"
                        className={BTN_PRI_SM}
                        onClick={() => markSettled(s)}
                      >
                        Marcar saldado
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {settlementRecords.length > 0 ? (
              <>
                <div className={`${SECTION} mt-5`}>
                  <h2 className={H2}>Ya saldado</h2>
                </div>
                <div className="flex flex-col gap-2">
                  {settlementRecords.map((r) => (
                    <div className="flex items-center gap-3 rounded-xl border border-teal/20 bg-teal/5 p-4 shadow-sm" key={r.id}>
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal text-white">
                        <UiCheck size={16} />
                      </div>
                      <div>
                        <div className="font-semibold text-gray-900">
                          {memberName(r.fromId)} → {memberName(r.toId)}
                        </div>
                        <div className="text-sm text-gray-500">
                          {money(r.amount, true)} · {formatDate(r.date)}
                          {r.periodMonth ? ` · ${formatMonth(r.periodMonth)}` : null}
                        </div>
                      </div>
                      <button
                        type="button"
                        className={BTN_GHOST_SM}
                        onClick={() => {
                          if (confirm('¿Quitar este registro de saldo?')) {
                            onRemoveSettlement(r.id)
                          }
                        }}
                      >
                        Deshacer
                      </button>
                    </div>
                  ))}
                </div>
              </>
            ) : null}

            <div className={SECTION}>
              <h2 className={H2}>Gasto por categoría</h2>
            </div>
            {cats.length === 0 ? (
              <div className={EMPTY}>
                <h3 className="text-lg font-bold text-gray-900">
                  Nada registrado en {monthLabel}
                </h3>
                <p className="mt-1 max-w-sm text-sm text-gray-500">
                  Anota tu primer gasto con el botón <strong>+</strong> y aquí verás
                  cómo se reparte por categoría.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {cats.map((c) => {
                  const budget = budgetStatus.find((b) => b.category === c.category)
                  const width = Math.min(
                    100,
                    budget?.limit
                      ? (c.amount / budget.limit) * 100
                      : (c.amount / maxCat) * 100,
                  )
                  return (
                    <div
                      className={`flex cursor-pointer flex-col gap-2 rounded-xl border border-gray-100 bg-white p-3 shadow-sm sm:flex-row sm:items-center ${
                        budget?.over ? 'border-rose/40 bg-rose/5' : ''
                      }`}
                      key={c.category}
                      role="button"
                      tabIndex={0}
                      onClick={() => setHistoryCategory(c.category)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') setHistoryCategory(c.category)
                      }}
                    >
                      <span className="min-w-0 shrink-0 text-sm font-semibold text-gray-800 sm:w-32">
                        {categoryLabel(c.category, space.customCategories)}
                        {budget?.limit ? (
                          <span className="font-normal text-gray-500">
                            {' '}
                            / {money(budget.limit)}
                          </span>
                        ) : null}
                      </span>
                      <div className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-gray-100">
                        <span
                          className={`block h-full rounded-full ${
                            budget?.over ? 'bg-rose' : 'bg-teal'
                          }`}
                          style={{ width: `${width}%` }}
                        />
                      </div>
                      <strong className="shrink-0 text-sm tabular-nums text-gray-900">
                        {money(c.amount)}
                      </strong>
                    </div>
                  )
                })}
              </div>
            )}

            <div className={`${SECTION} mt-6`}>
              <h2 className={H2}>Cartola del período</h2>
              <button
                type="button"
                className={BTN_SEC_SM}
                onClick={() => setTab('gastos')}
              >
                Ver cartola completa
              </button>
            </div>
            <ExpenseCartola
              expenses={monthExpenses.slice(0, 8)}
              members={space.members}
              customCategories={space.customCategories}
              space={space}
              memberName={memberName}
              onEdit={(e) => setExpenseModal({ mode: 'edit', expense: e })}
              onRepeat={(e) => setExpenseModal({ mode: 'repeat', expense: e })}
              onRemove={onRemoveExpense}
              emptyTitle={`Sin movimientos en ${monthLabel}`}
            />
          </>
        ) : null}

        {tab === 'gastos' ? (
          <>
            <div className={SECTION}>
              <h2 className={H2}>Gastos · {monthLabel}</h2>
              <button
                type="button"
                className={`${BTN_PRI_SM} hidden md:inline-flex`}
                onClick={() => openCreate()}
              >
                + {preset.expenseButton}
              </button>
            </div>

            {space.templates.length > 0 ? (
              <div className="flex flex-col gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Repetir
                </span>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {space.templates.map((t) => (
                    <div
                      className="flex shrink-0 items-stretch overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
                      key={t.id}
                    >
                      <button
                        type="button"
                        className="flex flex-col px-3 py-2 text-left disabled:opacity-50"
                        disabled={space.members.length === 0}
                        onClick={() => setExpenseModal({ mode: 'template', template: t })}
                      >
                        <span className="text-sm font-medium text-gray-900">{t.description}</span>
                        <strong className="text-sm text-teal">{money(t.amount)}</strong>
                      </button>
                      <button
                        type="button"
                        className="border-l border-gray-100 px-2 text-gray-500 hover:bg-gray-50"
                        aria-label={`Quitar ${t.description}`}
                        onClick={() => {
                          if (confirm(`¿Quitar la plantilla “${t.description}”?`)) {
                            onRemoveTemplate(t.id)
                          }
                        }}
                      >
                        <AppIcon name="x" size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {space.members.length === 0 ? (
              <div className={EMPTY}>
                <h3>Primero agrega personas</h3>
                <p>Sin integrantes no se puede registrar quién pagó.</p>
                <button
                  type="button"
                  className={BTN_PRI}
                  onClick={() => openCreate()}
                >
                  Agregar persona y cargar gasto
                </button>
              </div>
            ) : (
              <>
                <div className={SECTION}>
                  <h2 className={H2}>Cartola · {monthLabel}</h2>
                  {plan.features.advancedExport ? (
                    <button
                      type="button"
                      className={BTN_SEC_SM}
                      disabled={filteredExpenses.length === 0}
                      onClick={() =>
                        exportCartolaCsv(accessibleSpace, month, memberName)
                      }
                    >
                      Exportar CSV
                    </button>
                  ) : null}
                </div>
                <ExpenseFilterBar
                  categories={[...new Set(monthExpenses.map((expense) => expense.category))]}
                  members={space.members.filter((member) =>
                    monthExpenses.some((expense) => expense.paidById === member.id),
                  )}
                  customCategories={space.customCategories}
                  filters={filters}
                  sort={sort}
                  onFilters={setFilters}
                  onSort={setSort}
                />
                {filteredExpenses.length !== monthExpenses.length ? (
                  <p className="text-sm text-gray-500" style={{ marginBottom: '0.75rem' }}>
                    {filteredExpenses.length} de {monthExpenses.length} gastos
                  </p>
                ) : null}
                <ExpenseCartola
                  expenses={filteredExpenses.slice(0, visibleExpenseCount)}
                  members={space.members}
                  customCategories={space.customCategories}
                  space={space}
                  memberName={memberName}
                  onEdit={(e) => setExpenseModal({ mode: 'edit', expense: e })}
                  onRepeat={(e) => setExpenseModal({ mode: 'repeat', expense: e })}
                  onRemove={onRemoveExpense}
                  emptyTitle={
                    query || filters.category || filters.paidById || filters.tag
                      ? 'Nada con esos filtros'
                      : `Sin gastos en ${monthLabel}`
                  }
                />
                {filteredExpenses.length > visibleExpenseCount ? (
                  <div className="flex flex-col items-center gap-2 py-2">
                    <span className="text-sm text-gray-500">
                      Mostrando {visibleExpenseCount} de {filteredExpenses.length}
                    </span>
                    <button
                      type="button"
                      className={BTN_SEC_SM}
                      onClick={() =>
                        setVisibleExpenseCount((count) => count + 20)
                      }
                    >
                      Mostrar 20 más
                    </button>
                  </div>
                ) : null}
              </>
            )}

            {plans.length > 0 ? (
              <>
                <div className={`${SECTION} mt-6`}>
                  <h2 className={H2}>Compras en cuotas</h2>
                </div>
                <div className="flex flex-col gap-2">
                  {plans.map((plan) => {
                    const progress = planProgress(plan, space.expenses)
                    return (
                      <div className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-sm" key={plan.id}>
                        <div
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
                          style={{ background: '#3d5a80' }}
                        >
                          #
                        </div>
                        <div>
                          <div className="font-semibold text-gray-900">{plan.description}</div>
                          <div className="text-sm text-gray-500">
                            {categoryLabel(plan.category, space.customCategories)} · total{' '}
                            {money(plan.totalAmount)} ·{' '}
                            {plan.installmentCount} cuotas · pagó{' '}
                            {memberName(plan.paidById)}
                          </div>
                          <div className="text-sm text-gray-500">
                            Avance {progress.paidCount}/{plan.installmentCount} ·
                            pagado {money(progress.paidAmount)}
                            {progress.nextDue
                              ? ` · próxima ${formatDate(progress.nextDue)}`
                              : ' · completado'}
                          </div>
                        </div>
                        <div className="text-base font-bold tabular-nums text-gray-900">
                          {money(
                            plan.totalAmount / Math.max(1, plan.installmentCount),
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </>
            ) : null}
          </>
        ) : null}

        {tab === 'personas' ? (
          <>
            <div className={SECTION}>
              <h2 className={H2}>{preset.peopleLabel}</h2>
              <button
                type="button"
                className={BTN_PRI_SM}
                onClick={() => setMemberModal('new')}
              >
                + {preset.peopleLabel.replace(/s$/, '')}
              </button>
            </div>
            {preset.requiresIncome &&
            space.members.some(
              (member) => member.contributionPercent != null,
            ) ? (
              <div
                className={`rounded-xl border p-4 text-sm ${
                  usesManualContributions
                    ? 'border-teal/30 bg-teal/5 text-teal'
                    : 'border-amber/30 bg-amber-50 text-amber-900'
                }`}
              >
                <strong>
                  Porcentajes acordados: {contributionTotal.toFixed(1)}%
                </strong>
                <span>
                  {usesManualContributions
                    ? 'Se usarán como reparto habitual en lugar del sueldo.'
                    : 'Deben sumar 100%. Mientras tanto se seguirá usando el ingreso.'}
                </span>
              </div>
            ) : null}
            {preset.requiresIncome && pendingVariableIncomes.length > 0 && balanceMonth ? (
              <div className="space-y-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                <strong>Confirmar sueldos variables de {formatMonth(balanceMonth)}</strong>
                {pendingVariableIncomes.map((member) => (
                  <VariableIncomeRow
                    key={member.id}
                    member={member}
                    month={balanceMonth}
                    onConfirm={(amount) =>
                      onUpdateMember(member.id, {
                        name: member.name,
                        income: member.income,
                        contributionPercent: member.contributionPercent,
                        incomeVariable: true,
                        monthIncome: { month: balanceMonth, amount },
                      })
                    }
                  />
                ))}
              </div>
            ) : null}
            {preset.requiresIncome && month === 'all' ? (
              <p className="text-sm text-gray-500" style={{ marginBottom: '1rem' }}>
                Elige un mes concreto para ver o cargar un ingreso distinto solo
                ese mes.
              </p>
            ) : preset.requiresIncome ? (
              <p className="text-sm text-gray-500" style={{ marginBottom: '1rem' }}>
                Ingresos mostrados para {formatMonth(month)}.
              </p>
            ) : (
              <p className="text-sm text-gray-500" style={{ marginBottom: '1rem' }}>
                Solo nombres: el reparto es en partes iguales (50/50) por defecto.
              </p>
            )}
            {space.members.length === 0 ? (
              <div className={EMPTY}>
                <h3>Sin personas todavía</h3>
                <p>
                  {preset.requiresIncome
                    ? 'Agrega a cada integrante con su ingreso para repartir en proporción.'
                    : `Agrega quién participa. No hace falta cargar sueldos — reparto 50/50.`}
                </p>
                <button
                  type="button"
                  className={BTN_PRI}
                  onClick={() => setMemberModal('new')}
                >
                  Agregar persona
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {space.members.map((m) => {
                  const monthIncome = incomeForMonth(m, balanceMonth)
                  const hasOverride = Boolean(
                    balanceMonth && m.incomeByMonth?.[balanceMonth] != null,
                  )
                  const shareMember = balances.find((b) => b.memberId === m.id)
                  return (
                    <div
                      className="flex flex-wrap items-start gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-sm sm:flex-nowrap"
                      key={m.id}
                    >
                      <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
                        style={{ background: m.color }}
                      >
                        {m.name.slice(0, 1).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-gray-900">{m.name}</div>
                        <div className="text-sm text-gray-500">
                          {preset.requiresIncome ? (
                            <>
                              {hasOverride
                                ? `Ingreso de este mes ${money(monthIncome)} (ajuste)`
                                : `Ingreso ${money(monthIncome)}`}
                              {shareMember
                                ? ` · aporta ${formatPercent(shareMember.incomeShare)}`
                                : null}
                              {m.contributionPercent != null
                                ? ` · acordado ${m.contributionPercent}%`
                                : null}
                            </>
                          ) : (
                            <>Reparto en partes iguales</>
                          )}
                        </div>
                        {preset.requiresIncome && hasOverride ? (
                          <div className="text-sm text-gray-500">
                            Base {money(m.income)} · override en{' '}
                            {formatMonth(balanceMonth!)}
                          </div>
                        ) : null}
                        {preset.requiresIncome && shareMember ? (
                          <div className="mt-2 h-1.5 max-w-xs overflow-hidden rounded-full bg-gray-100">
                            <span
                              className="block h-full rounded-full bg-teal"
                              style={{
                                width: `${shareMember.incomeShare * 100}%`,
                              }}
                            />
                          </div>
                        ) : null}
                      </div>
                      {preset.requiresIncome ? (
                        <div className="w-full text-base font-bold tabular-nums text-gray-900 sm:w-auto sm:text-right">
                          {money(monthIncome)}
                        </div>
                      ) : null}
                      <div className="flex w-full shrink-0 gap-2 sm:ml-auto sm:w-auto">
                        <button
                          type="button"
                          className={MEMBER_BTN_EDIT}
                          onClick={() => setMemberModal(m)}
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          className={MEMBER_BTN_REMOVE}
                          onClick={() => {
                            if (
                              confirm(
                                `¿Quitar a ${m.name}? También se borran sus pagos.`,
                              )
                            ) {
                              onRemoveMember(m.id)
                            }
                          }}
                        >
                          Quitar
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            <div className={SECTION}>
              <h2 className={H2}>Detalle del mes · {monthLabel}</h2>
            </div>
            {space.members.length === 0 ? (
              <div className={EMPTY}>
                <h3>Sin personas</h3>
                <p>Agrega integrantes para ver el detalle de cada uno.</p>
              </div>
            ) : (
              <>
                <div className="mb-4 flex flex-wrap gap-2">
                  {space.members.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      className={`rounded-full border px-3 py-1.5 text-sm font-semibold transition ${
                        selectedPersonId === m.id
                          ? 'border-transparent text-white shadow-sm'
                          : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
                      }`}
                      style={
                        selectedPersonId === m.id
                          ? {
                              background: m.color,
                              color: '#fff',
                              borderColor: m.color,
                            }
                          : undefined
                      }
                      onClick={() => setSelectedPersonId(m.id)}
                    >
                      {m.name}
                    </button>
                  ))}
                </div>

                {!person ? (
                  <div className={EMPTY}>
                    <h3>Elige una persona</h3>
                  </div>
                ) : (
                  <>
                    <div className="grid gap-4 sm:grid-cols-3">
                      <div className={SUMMARY_CARD}>
                        <p className="text-sm text-gray-500">Pagó</p>
                        <span className={SUMMARY_AMOUNT}>{money(person.paid)}</span>
                      </div>
                      <div className={SUMMARY_CARD}>
                        <p className="text-sm text-gray-500">Le corresponde</p>
                        <span className={SUMMARY_AMOUNT}>{money(person.share)}</span>
                      </div>
                      <div className={SUMMARY_CARD}>
                        <p className="text-sm text-gray-500">Neto</p>
                        <span
                          className={`${SUMMARY_AMOUNT} ${
                            person.net >= 0 ? 'text-teal' : 'text-rose'
                          }`}
                        >
                          {person.net >= 0
                            ? `+${money(person.net)}`
                            : money(person.net)}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 grid gap-4 sm:grid-cols-3">
                      <div className={SUMMARY_CARD}>
                        <p className="text-sm text-gray-500">Personales pagados</p>
                        <p className="text-2xl font-bold tabular-nums text-gray-900">
                          {money(person.personalPaid)}
                        </p>
                      </div>
                      <div className={SUMMARY_CARD}>
                        <p className="text-sm text-gray-500">Personales (cuota)</p>
                        <p className="text-2xl font-bold tabular-nums text-gray-900">
                          {money(person.personalShare)}
                        </p>
                      </div>
                      <div className={SUMMARY_CARD}>
                        <p className="text-sm text-gray-500">Ingreso · aporte</p>
                        <p className="text-xl font-bold text-gray-900">
                          {money(person.income)} · {formatPercent(person.incomeShare)}
                        </p>
                      </div>
                    </div>

                    {personCats.length > 0 ? (
                      <>
                        <div className={`${SECTION} mt-5`}>
                          <h2 className={H2}>Gasto por categoría</h2>
                        </div>
                        <div className="space-y-2">
                          {personCats.map((row) => {
                            const maxPerson = Math.max(
                              1,
                              ...personCats.map((item) => item.amount),
                            )
                            return (
                              <div
                                className="flex cursor-pointer flex-col gap-2 rounded-xl border border-gray-100 bg-white p-3 shadow-sm sm:flex-row sm:items-center"
                                key={row.category}
                                role="button"
                                tabIndex={0}
                                onClick={() => setHistoryCategory(row.category)}
                                onKeyDown={(event) => {
                                  if (event.key === 'Enter') setHistoryCategory(row.category)
                                }}
                              >
                                <span className="min-w-0 shrink-0 text-sm font-semibold text-gray-800 sm:w-32">
                                  {categoryLabel(row.category, space.customCategories)}
                                </span>
                                <div className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-gray-100">
                                  <span
                                    className="block h-full rounded-full bg-teal"
                                    style={{
                                      width: `${Math.min(100, (row.amount / maxPerson) * 100)}%`,
                                    }}
                                  />
                                </div>
                                <strong className="shrink-0 text-sm tabular-nums text-gray-900">
                                  {money(row.amount)}
                                </strong>
                              </div>
                            )
                          })}
                        </div>
                      </>
                    ) : null}

                    <div className={`${SECTION} mt-5`}>
                      <h2 className={H2}>Lo que pagó</h2>
                      <div className="ml-auto flex shrink-0 gap-2">
                        <button
                          type="button"
                          className={BTN_SEC_SM}
                          onClick={() => {
                            const text = personBalanceText(
                              accessibleSpace,
                              month,
                              person.memberId,
                            )
                            if (text) openWhatsApp(text)
                          }}
                        >
                          Enviar saldo
                        </button>
                        <button
                          type="button"
                          className={BTN_SEC_SM}
                          onClick={() => {
                            const text = personDetailText(
                              accessibleSpace,
                              month,
                              person.memberId,
                            )
                            if (text) openWhatsApp(text)
                          }}
                        >
                          Enviar detalle
                        </button>
                      </div>
                    </div>
                    <ExpenseList
                      expenses={person.paidExpenses}
                      members={space.members}
                      customCategories={space.customCategories}
                      space={space}
                      memberName={memberName}
                      onEdit={(e) =>
                        setExpenseModal({ mode: 'edit', expense: e })
                      }
                      onRepeat={(e) =>
                        setExpenseModal({ mode: 'repeat', expense: e })
                      }
                      onRemove={onRemoveExpense}
                      emptyTitle={`${person.name} no pagó gastos en ${monthLabel}`}
                    />

                    <div className={`${SECTION} mt-5`}>
                      <h2 className={H2}>En los que participa</h2>
                    </div>
                    <ExpenseList
                      expenses={person.participatedExpenses}
                      members={space.members}
                      customCategories={space.customCategories}
                      space={space}
                      memberName={memberName}
                      onEdit={(e) =>
                        setExpenseModal({ mode: 'edit', expense: e })
                      }
                      onRepeat={(e) =>
                        setExpenseModal({ mode: 'repeat', expense: e })
                      }
                      onRemove={onRemoveExpense}
                      emptyTitle={`Sin participación en ${monthLabel}`}
                    />
                  </>
                )}
              </>
            )}
          </>
        ) : null}

        {tab === 'saldos' ? (
          <>
            <div className={SECTION}>
              <h2 className={H2}>Saldos · {monthLabel}</h2>
            </div>
            {space.members.length === 0 || scopedSpace.expenses.length === 0 ? (
              <div className={EMPTY}>
                <h3>Aún no hay saldos</h3>
                <p>
                  Cuando haya gastos en este período, aquí verás quién debe a
                  quién.
                </p>
              </div>
            ) : (
              <>
                <div className="balance-grid">
                  {balances.map((b) => (
                    <div className="balance-card" key={b.memberId}>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.65rem',
                        }}
                      >
                        <div
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
                          style={{ background: b.color }}
                        >
                          {b.name.slice(0, 1).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-semibold text-gray-900">{b.name}</div>
                          <div className="text-sm text-gray-500">
                            Cuota {formatPercent(b.incomeShare)}
                          </div>
                        </div>
                      </div>
                      <div className="my-2 h-2 overflow-hidden rounded-full bg-gray-100">
                        <span
                          className="block h-full rounded-full bg-teal"
                          style={{
                            width: `${Math.min(100, b.incomeShare * 100)}%`,
                          }}
                        />
                      </div>
                      <div className="text-sm text-gray-500">
                        Pagó {money(b.paid, true)}
                      </div>
                      <div className="text-sm text-gray-500">
                        Le corresponde {money(b.owes, true)}
                      </div>
                      <div
                        className={`mt-2 text-base font-bold tabular-nums ${
                          b.net >= 0 ? 'text-teal' : 'text-rose'
                        }`}
                      >
                        {b.net >= 0
                          ? `Le deben ${money(b.net, true)}`
                          : `Debe ${money(-b.net, true)}`}
                      </div>
                      <button
                        type="button"
                        className={BTN_GHOST_SM}
                        onClick={() => {
                          const text = personBalanceText(
                            accessibleSpace,
                            month,
                            b.memberId,
                          )
                          if (text) openWhatsApp(text)
                        }}
                      >
                        WhatsApp
                      </button>
                    </div>
                  ))}
                </div>

                <div className={SECTION}>
                  <h2 className={H2}>Cómo saldar</h2>
                  <button
                    type="button"
                    className={BTN_SEC_SM}
                    onClick={() => setShowAbono(true)}
                  >
                    Registrar abono
                  </button>
                </div>
                {settlements.length === 0 ? (
                  <SettleAllClearEmpty />
                ) : (
                  <div className="flex flex-col gap-2">
                    {settlements.map((s) => (
                      <div className="flex flex-col gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between" key={`${s.fromId}-${s.toId}`}>
                        <div>
                          <strong>{s.fromName}</strong> le transfiere a{' '}
                          <strong>{s.toName}</strong>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <div className="text-base font-bold tabular-nums text-gray-900">
                            {money(s.amount, true)}
                          </div>
                          <button
                            type="button"
                            className={BTN_SEC_SM}
                            onClick={() =>
                              openWhatsApp(
                                settlementNudgeText(accessibleSpace, month, s),
                              )
                            }
                          >
                            Avisar
                          </button>
                          <button
                            type="button"
                            className={BTN_PRI_SM}
                            onClick={() => markSettled(s)}
                          >
                            Marcar saldado
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {settlementRecords.length > 0 ? (
                  <>
                    <div className={SECTION}>
                      <h2 className={H2}>Transferencias registradas</h2>
                    </div>
                    <div className="flex flex-col gap-2">
                      {settlementRecords.map((r) => (
                        <div className="flex items-center gap-3 rounded-xl border border-teal/20 bg-teal/5 p-4 shadow-sm" key={r.id}>
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal text-white">
                            <UiCheck size={16} />
                          </div>
                          <div>
                            <div className="font-semibold text-gray-900">
                              {memberName(r.fromId)} → {memberName(r.toId)}
                            </div>
                            <div className="text-sm text-gray-500">
                              {money(r.amount, true)} · {formatDate(r.date)}
                            </div>
                          </div>
                          <button
                            type="button"
                            className={BTN_GHOST_SM}
                            onClick={() => onRemoveSettlement(r.id)}
                          >
                            Deshacer
                          </button>
                        </div>
                      ))}
                    </div>
                  </>
                ) : null}
              </>
            )}
          </>
        ) : null}
      </div>

      {memberModal !== null ? (
        <MemberFormModal
          initial={memberModal === 'new' ? null : memberModal}
          month={balanceMonth}
          requiresIncome={preset.requiresIncome}
          peopleLabel={preset.peopleLabel.toLowerCase()}
          intentHint={
            pendingExpenseAfterMember
              ? 'Primero indica quién comparte. Después se abre el gasto.'
              : undefined
          }
          onClose={() => {
            setMemberModal(null)
            if (!memberSavedRef.current) setPendingExpenseAfterMember(false)
            memberSavedRef.current = false
          }}
          onSave={(input) => {
            memberSavedRef.current = true
            if (memberModal === 'new') onAddMember(input)
            else onUpdateMember(memberModal.id, input)
          }}
        />
      ) : null}

      {expenseModal !== null && space.members.length > 0 ? (
        <ExpenseFormModal
          members={space.members}
          customCategories={space.customCategories}
          paymentMethods={space.paymentMethods}
          previousExpenses={accessibleSpace.expenses}
          spaces={[{ id: space.id, name: space.name }, ...otherSpaces]}
          currentSpaceId={space.id}
          onAddCategory={(label) => {
            if (!plan.features.customCategories) {
              onOpenUpgrade?.('customCategories')
              return 'otros'
            }
            const added = addCustomCategory(space.customCategories, label)
            if (!added) return 'otros'
            onUpdateSpace({ customCategories: added.next })
            return added.id
          }}
          onAddPaymentMethod={(label) => {
            const added = addPaymentMethod(space.paymentMethods, label)
            if (!added) return label
            onUpdateSpace({ paymentMethods: added.next })
            return added.label
          }}
          currentUserUid={currentUserUid}
          allowInstallments={plan.features.installments}
          allowMulticurrency={plan.features.multipleCurrencies}
          allowReceiptScan={plan.features.receiptScan}
          allowExpenseSplit={plan.features.expenseSplit}
          spaceCurrency={currency}
          defaultSplitMode={preset.defaultSplitMode}
          defaultCategory={preset.defaultCategory}
          requiresIncome={preset.requiresIncome}
          emphasizeEqualSplit={!preset.requiresIncome}
          spaceKind={space.kind}
          mode={expenseModal.mode}
          defaultDate={defaultDate}
          initial={
            expenseModal.mode === 'create'
              ? expenseModal.draft ?? {
                  description: '',
                  amount: 0,
                  category: preset.defaultCategory,
                  paidById: space.members[0].id,
                  date: defaultDate,
                  splitMode: preset.defaultSplitMode,
                  participantIds: [],
                }
              : expenseModal.mode === 'edit' || expenseModal.mode === 'repeat'
                ? expenseModal.expense
                : {
                    description: expenseModal.template.description,
                    amount: expenseModal.template.amount,
                    category: expenseModal.template.category,
                    paidById: expenseModal.template.paidById,
                    date: defaultDate,
                    splitMode: expenseModal.template.splitMode,
                    participantIds: expenseModal.template.participantIds,
                    customShares: expenseModal.template.customShares,
                    visibility: expenseModal.template.visibility,
                    ownerUid: expenseModal.template.ownerUid,
                    notes: expenseModal.template.notes,
                    templateId: expenseModal.template.id,
                  }
          }
          onClose={() => setExpenseModal(null)}
          onSave={handleSaveExpense}
        />
      ) : null}

      {showBudget && month !== 'all' ? (
        <BudgetModal
          space={space}
          month={month}
          status={budgetStatus}
          spent={spent}
          onSetCategory={onSetCategoryBudget}
          onUpdateSettings={(budgetSettings) =>
            onUpdateSpace({ budgetSettings })
          }
          onClose={() => setShowBudget(false)}
        />
      ) : null}

      {showYear ? (
        <YearModal
          space={accessibleSpace}
          month={month}
          onPickMonth={(value) => {
            setMonth(value)
            setShowYear(false)
            setTab('gastos')
          }}
          onClose={() => setShowYear(false)}
        />
      ) : null}

      {showIconPicker ? (
        <Modal
          title="Icono del espacio"
          subtitle="Así se va a ver en la lista"
          onClose={() => setShowIconPicker(false)}
        >
          <IconPicker
            value={spaceIcon(space)}
            onChange={(icon) => {
              onUpdateSpace({ icon })
              setShowIconPicker(false)
            }}
          />
        </Modal>
      ) : null}

      {historyCategory ? (
        <CategoryHistoryModal
          space={accessibleSpace}
          category={historyCategory}
          onClose={() => setHistoryCategory(null)}
        />
      ) : null}

      {showAbono ? (
        <AbonoModal
          members={space.members}
          suggested={settlements[0] ?? null}
          onClose={() => setShowAbono(false)}
          onSave={(input) => {
            onRecordSettlement({
              ...input,
              date: todayISO(),
              periodMonth: balanceMonth ?? undefined,
              note: 'Abono de pago',
            })
            setShowAbono(false)
          }}
        />
      ) : null}

      {showCurrency ? (
        <Modal
          title="Moneda del espacio"
          subtitle={currencyLabel(currency)}
          onClose={() => setShowCurrency(false)}
        >
          <label className="field">
            Moneda principal
            <select
              value={currency}
              onChange={(event) => {
                onUpdateSpace({ currency: event.target.value })
                setShowCurrency(false)
              }}
            >
              {COMMON_CURRENCIES.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          <p className="text-sm text-gray-500">
            Esta es la moneda principal del espacio. Tu moneda habitual se configura
            en Ajustes. En plan Plus puedes registrar gastos puntuales en otra moneda.
          </p>
          <div className="modal-actions">
            <button type="button" className={BTN_PRI} onClick={() => setShowCurrency(false)}>
              Listo
            </button>
          </div>
        </Modal>
      ) : null}
    </div>
  )
}

function SettleAllClearEmpty() {
  return (
    <div className="mt-4 flex flex-col items-center justify-center rounded-3xl border border-teal-100 bg-teal-50/50 p-10 text-center">
      <CheckCircle2 className="mb-4 h-16 w-16 text-teal-400" aria-hidden />
      <h3 className="text-lg font-bold text-gray-900">¡Todo al día!</h3>
      <p className="mt-1 text-gray-500">
        No hay deudas pendientes en este período. Disfruta tu tranquilidad.
      </p>
    </div>
  )
}

function SettleNoExpensesEmpty({ monthLabel }: { monthLabel: string }) {
  return (
    <div className="mt-4 flex flex-col items-center justify-center rounded-3xl border border-gray-100 bg-white p-10 text-center shadow-sm">
      <Wallet className="mb-4 h-14 w-14 text-gray-200" strokeWidth={1.25} aria-hidden />
      <h3 className="text-lg font-bold text-gray-900">Aún no hay gastos</h3>
      <p className="mt-1 max-w-sm text-gray-500">
        Cuando registres algo en {monthLabel}, aquí veremos juntos cómo saldar entre
        todos.
      </p>
    </div>
  )
}

function FintechSummaryCard({
  label,
  icon: Icon,
  amount,
  meta,
  amountClassName,
}: {
  label: string
  icon: LucideIcon
  amount: ReactNode
  meta?: ReactNode
  amountClassName?: string
}) {
  return (
    <div className={SUMMARY_CARD}>
      <Icon
        className="pointer-events-none absolute right-3 top-3 h-10 w-10 text-gray-200"
        strokeWidth={1.25}
        aria-hidden
      />
      <p className="text-sm font-medium text-gray-500">{label}</p>
      <span className={amountClassName ?? SUMMARY_AMOUNT}>{amount}</span>
      {meta ? <p className="text-sm text-gray-500">{meta}</p> : null}
    </div>
  )
}

function ExpenseList(
  props: Parameters<typeof ExpenseCartola>[0],
) {
  return <ExpenseCartola {...props} />
}

function VariableIncomeRow({
  member,
  month,
  onConfirm,
}: {
  member: Member
  month: string
  onConfirm: (amount: number) => void
}) {
  const [value, setValue] = useState(String(member.income || ''))
  return (
    <form
      className="flex flex-wrap items-center gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        const amount = parseAmount(value)
        if (Number.isNaN(amount) || amount < 0) return
        onConfirm(amount)
      }}
    >
      <span>{member.name}</span>
      <input
        type="text"
        inputMode="numeric"
        className={INPUT_SEARCH}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        aria-label={`Sueldo de ${member.name} en ${formatMonth(month)}`}
      />
      <button type="submit" className={BTN_PRI_SM}>
        Confirmar
      </button>
    </form>
  )
}

function AbonoModal({
  members,
  suggested,
  onClose,
  onSave,
}: {
  members: Member[]
  suggested: { fromId: string; toId: string; amount: number } | null
  onClose: () => void
  onSave: (input: { fromId: string; toId: string; amount: number }) => void
}) {
  const [fromId, setFromId] = useState(suggested?.fromId ?? members[0]?.id ?? '')
  const [toId, setToId] = useState(suggested?.toId ?? members[1]?.id ?? members[0]?.id ?? '')
  const [amount, setAmount] = useState(
    suggested?.amount ? String(Math.round(suggested.amount)) : '',
  )
  return (
    <Modal
      title="Abono de pago"
      subtitle="Cuando alguien transfiere su parte, el saldo del mes se descuenta"
      onClose={onClose}
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault()
          const value = parseAmount(amount)
          if (!fromId || !toId || fromId === toId || Number.isNaN(value) || value <= 0) return
          onSave({ fromId, toId, amount: value })
        }}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-sm font-semibold text-gray-800">Quién transfiere</span>
            <select
              className={`${INPUT_SEARCH} mt-1.5`}
              value={fromId}
              onChange={(event) => setFromId(event.target.value)}
            >
              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-sm font-semibold text-gray-800">A quién</span>
            <select
              className={`${INPUT_SEARCH} mt-1.5`}
              value={toId}
              onChange={(event) => setToId(event.target.value)}
            >
              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="block">
          <span className="text-sm font-semibold text-gray-800">Monto</span>
          <input
            type="text"
            inputMode="decimal"
            className={`${INPUT_SEARCH} mt-1.5`}
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            required
          />
        </label>
        <div className="modal-actions">
          <button type="button" className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className={BTN_PRI}>
            Registrar abono
          </button>
        </div>
      </form>
    </Modal>
  )
}
