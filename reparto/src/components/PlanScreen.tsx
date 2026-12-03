import { useState } from 'react'
import type { Household, PlanTier, UserProfile } from '../types'
import { PLAN_LIMITS, formatPlanCap, formatPlanUsage } from '../lib/plans'
import { PricingComparison } from './PricingComparison'
import { Modal } from './Modal'
import { UI_CHIP } from '../lib/uiChips'

interface Props {
  household: Household | null
  profile: UserProfile | null
  spaceCount: number
  effectiveTier: PlanTier
  householdTier: PlanTier | null
  previewTier: PlanTier | null
  allowPreview?: boolean
  canAssignPlan?: boolean
  onAssignPlan?: (tier: PlanTier) => Promise<void>
  onPreviewPlan: (tier: PlanTier | null) => void
  onClose: () => void
}

export function PlanScreen({
  household,
  profile,
  spaceCount,
  effectiveTier,
  householdTier,
  previewTier,
  allowPreview = false,
  canAssignPlan = false,
  onAssignPlan,
  onPreviewPlan,
  onClose,
}: Props) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  const assignPlan = async (tier: PlanTier) => {
    if (!onAssignPlan || !household) return
    if (tier === household.planTier) return
    const next = PLAN_LIMITS[tier]
    if (household.memberEmails.length > next.maxMembers) {
      setMessage(
        `No se puede pasar a ${next.label}: hay ${household.memberEmails.length} integrantes y ese plan admite ${formatPlanCap(next.maxMembers)}.`,
      )
      return
    }
    if (spaceCount > next.maxSpaces) {
      setMessage(
        `No se puede pasar a ${next.label}: hay ${spaceCount} espacios y ese plan admite ${formatPlanCap(next.maxSpaces)}.`,
      )
      return
    }
    setBusy(true)
    setMessage('')
    try {
      await onAssignPlan(tier)
      onPreviewPlan(null)
      setMessage(`Plan del hogar actualizado a ${next.label}.`)
    } catch (cause) {
      setMessage(
        cause instanceof Error ? cause.message : 'No se pudo cambiar el plan',
      )
    } finally {
      setBusy(false)
    }
  }

  const tryPlan = (tier: PlanTier) => {
    onPreviewPlan(tier)
    setMessage(
      `Vista previa activa: ${PLAN_LIMITS[tier].label}. Los módulos se muestran según este plan.`,
    )
  }

  const currentLimits = PLAN_LIMITS[effectiveTier]

  return (
    <Modal
      title="Tu plan"
      subtitle={
        household
          ? `${household.name} · Vista: ${currentLimits.label}${
              previewTier
                ? ` (prueba; hogar: ${PLAN_LIMITS[householdTier ?? 'family'].label})`
                : ''
            }`
          : `Vista previa: ${currentLimits.label}`
      }
      onClose={onClose}
      wide
    >
      {previewTier ? (
        <div className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          <strong>Modo prueba activo:</strong> estás viendo el plan{' '}
          {PLAN_LIMITS[previewTier].label}. No cambia el cobro ni el hogar en la nube hasta que
          haya pago o un admin lo aplique.
          <button
            type="button"
            className={`${UI_CHIP} mt-3`}
            onClick={() => {
              onPreviewPlan(null)
              setMessage('Vista previa desactivada. Volviste al plan del hogar.')
            }}
          >
            Quitar prueba
          </button>
        </div>
      ) : null}

      <p className="mb-4 text-sm text-gray-500">
        El plan se sincroniza en todos tus dispositivos desde el hogar en la nube.
        {allowPreview
          ? ' En local puedes probar planes sin pagar.'
          : ' El cobro con Mercado Pago y Stripe llegará pronto.'}
      </p>

      <div className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-gray-100 bg-gray-50 p-4 text-sm text-gray-700">
        <span>
          Plan en uso ahora: <strong className="text-gray-900">{currentLimits.label}</strong>
        </span>
        {householdTier && householdTier !== effectiveTier ? (
          <span className="text-gray-500">
            · Hogar en nube: {PLAN_LIMITS[householdTier].label}
          </span>
        ) : null}
      </div>

      <h3 className="px-4 text-base font-bold text-gray-900">Comparativa de planes</h3>
      <PricingComparison
        effectiveTier={effectiveTier}
        householdTier={householdTier}
        allowPreview={allowPreview}
        canAssignPlan={canAssignPlan}
        busy={busy}
        onTryPlan={tryPlan}
        onAssignPlan={(tier) => void assignPlan(tier)}
        onContractHint={() =>
          setMessage(
            'Pronto podrás pagar con Mercado Pago. Mientras tanto, un admin puede aplicar el plan al hogar.',
          )
        }
      />

      {profile ? (
        <p className="mt-4 px-4 text-sm text-gray-500">
          Cuenta: {profile.displayName || profile.email}
          {household
            ? ` · ${formatPlanUsage(household.memberEmails.length, currentLimits.maxMembers)} integrantes · ${formatPlanUsage(spaceCount, currentLimits.maxSpaces)} espacios`
            : ''}
        </p>
      ) : null}

      {message ? (
        <p className="mt-2 px-4 text-sm font-medium text-teal">{message}</p>
      ) : null}

      <button
        type="button"
        className="mx-4 mt-6 w-[calc(100%-2rem)] rounded-xl bg-gray-900 py-3 text-base font-semibold text-white hover:bg-gray-800"
        onClick={onClose}
      >
        Listo
      </button>
    </Modal>
  )
}