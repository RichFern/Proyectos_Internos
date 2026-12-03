import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowLeft, X } from 'lucide-react'
import type { ExpenseDraft, PlanTier, Space } from '../types'
import { KIND_LABELS } from '../types'
import { recentSpaces } from '../lib/spaceActivity'
import { presetForSpace } from '../lib/spacePresets'
import { spaceCurrency, COMMON_CURRENCIES } from '../lib/currency'
import { monthKey, parseAmount, todayISO } from '../lib/format'
import { limitsFor, tierIncludesFeature } from '../lib/plans'
import { findViewerMember } from '../lib/viewerBalance'
import { SpaceIcon } from './AppIcon'

type Step = 'space' | 'form'

interface Props {
  spaces: Space[]
  preferredSpaceId: string | null
  planTier: PlanTier
  currentUserUid: string | null
  viewerName: string | null
  onClose: () => void
  onNeedSpace: () => void
  onSave: (spaceId: string, draft: ExpenseDraft) => void
}

export function QuickExpenseModal({
  spaces,
  preferredSpaceId,
  planTier,
  currentUserUid,
  viewerName,
  onClose,
  onNeedSpace,
  onSave,
}: Props) {
  const titleId = useId()
  const amountRef = useRef<HTMLInputElement>(null)

  const candidates = useMemo(() => recentSpaces(spaces, 6), [spaces])

  const initialSpaceId = useMemo(() => {
    if (candidates.length === 0) return null
    if (
      preferredSpaceId &&
      candidates.some((space) => space.id === preferredSpaceId)
    ) {
      return preferredSpaceId
    }
    return candidates[0]?.id ?? null
  }, [candidates, preferredSpaceId])

  const [step, setStep] = useState<Step>(() =>
    candidates.length === 1 ? 'form' : 'space',
  )
  const [spaceId, setSpaceId] = useState<string | null>(initialSpaceId)
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [paidById, setPaidById] = useState('')

  const space = spaces.find((item) => item.id === spaceId) ?? null
  const preset = space ? presetForSpace(space) : null
  const allowSplit = tierIncludesFeature(planTier, 'expenseSplit')
  const currency = spaceCurrency(space)

  useEffect(() => {
    if (candidates.length === 0) {
      onNeedSpace()
      onClose()
    }
  }, [candidates.length, onClose, onNeedSpace])

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [])

  useEffect(() => {
    if (!space) return
    const viewer = findViewerMember(space, currentUserUid, viewerName)
    const fallback = viewer?.id ?? space.members[0]?.id ?? ''
    setPaidById(fallback)
  }, [space, currentUserUid, viewerName])

  useEffect(() => {
    if (step !== 'form') return
    const timer = window.setTimeout(() => amountRef.current?.focus(), 60)
    return () => window.clearTimeout(timer)
  }, [step, spaceId])

  const currencySymbol =
    COMMON_CURRENCIES.find((item) => item.code === currency)?.symbol ?? '$'

  const pickSpace = (id: string) => {
    setSpaceId(id)
    setStep('form')
  }

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!space || !preset) return
    const parsed = parseAmount(amount)
    if (!parsed || parsed <= 0) {
      amountRef.current?.focus()
      return
    }
    const desc = description.trim() || 'Gasto'
    if (!paidById) return

    const splitAllowed = allowSplit && preset.defaultSplitMode !== undefined
    const personalOnly =
      !splitAllowed || limitsFor(planTier).maxMembers <= 1 || space.members.length <= 1

    const date = todayISO()
    const draft: ExpenseDraft = {
      description: desc,
      amount: parsed,
      category: preset.defaultCategory,
      paidById,
      date,
      accountingMonth: monthKey(date),
      splitMode: personalOnly ? 'equal' : preset.defaultSplitMode,
      participantIds: personalOnly ? [paidById] : [],
      currency,
    }

    onSave(space.id, draft)
  }

  if (candidates.length === 0) return null

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex flex-col bg-paper font-body text-ink"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <header className="flex items-center justify-between gap-3 border-b border-line px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <p id={titleId} className="text-sm font-bold uppercase tracking-widest text-muted">
          Nuevo gasto
        </p>
        <button
          type="button"
          onClick={onClose}
          className="flex h-10 w-10 items-center justify-center rounded-full text-muted hover:bg-paper-2"
          aria-label="Cerrar"
        >
          <X size={22} />
        </button>
      </header>

      {step === 'space' ? (
        <div className="flex flex-1 flex-col gap-6 overflow-y-auto px-5 py-8">
          <div className="space-y-2 text-center">
            <h2 className="font-display text-2xl font-bold tracking-tight text-ink">
              ¿En qué espacio fue este gasto?
            </h2>
            <p className="text-sm text-muted">Elige uno de tus espacios recientes</p>
          </div>
          <ul className="mx-auto flex w-full max-w-lg flex-col gap-4">
            {candidates.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => pickSpace(item.id)}
                  className="flex w-full items-center gap-4 rounded-brand border border-line bg-surface-solid px-5 py-5 text-left shadow-sm transition active:scale-[0.99] hover:border-teal/40"
                >
                  <span className="flex h-14 w-14 items-center justify-center rounded-brand-sm bg-teal/10 text-teal">
                    <SpaceIcon space={item} size={28} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-lg font-semibold text-ink">
                      {item.name}
                    </span>
                    <span className="text-sm text-muted">{KIND_LABELS[item.kind]}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col overflow-y-auto"
        >
          <div className="border-b border-line px-4 py-3">
            <button
              type="button"
              onClick={() => setStep('space')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal"
            >
              <ArrowLeft size={18} aria-hidden />
              Cambiar espacio
            </button>
            {space ? (
              <p className="mt-1 truncate text-base font-semibold text-ink">{space.name}</p>
            ) : null}
          </div>

          <div className="flex flex-1 flex-col items-center justify-center px-5 py-6">
            <label className="w-full max-w-md text-center">
              <span className="sr-only">Monto</span>
              <span className="mb-2 block text-sm font-medium text-muted">
                {currencySymbol} · {currency}
              </span>
              <input
                ref={amountRef}
                type="text"
                inputMode="decimal"
                enterKeyHint="done"
                autoComplete="off"
                placeholder="0"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                className="w-full border-0 bg-transparent text-center font-display text-[clamp(2.75rem,12vw,4.25rem)] font-bold leading-none tracking-tight text-ink caret-coral outline-none placeholder:text-ink/20"
              />
            </label>
          </div>

          <div className="space-y-5 border-t border-line bg-surface-solid px-5 py-6 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            <label className="block space-y-2">
              <span className="text-sm font-semibold text-ink">Concepto</span>
              <input
                type="text"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Ej. almuerzo, supermercado…"
                className="w-full rounded-brand-sm border border-line bg-paper px-4 py-3.5 text-base"
              />
            </label>

            {space && space.members.length > 0 ? (
              <fieldset className="space-y-2">
                <legend className="text-sm font-semibold text-ink">¿Quién lo pagó?</legend>
                <div className="flex flex-wrap gap-2">
                  {space.members.map((member) => {
                    const active = paidById === member.id
                    return (
                      <button
                        key={member.id}
                        type="button"
                        onClick={() => setPaidById(member.id)}
                        className={`rounded-full border px-4 py-2.5 text-sm font-semibold transition ${
                          active
                            ? 'border-teal bg-teal/15 text-teal'
                            : 'border-line bg-paper text-ink-soft'
                        }`}
                      >
                        <span
                          className="mr-2 inline-block h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: member.color }}
                          aria-hidden
                        />
                        {member.name}
                      </button>
                    )
                  })}
                </div>
              </fieldset>
            ) : (
              <p className="text-sm text-coral-deep">
                Este espacio no tiene integrantes. Agrégalos en Espacios → Personas.
              </p>
            )}

            <button
              type="submit"
              disabled={!space?.members.length}
              className="w-full rounded-brand bg-gradient-to-r from-coral to-orange py-4 text-base font-bold text-white shadow-[0_12px_24px_rgba(255,127,80,0.35)] disabled:opacity-40"
            >
              Guardar gasto
            </button>
          </div>
        </form>
      )}
    </div>,
    document.body,
  )
}