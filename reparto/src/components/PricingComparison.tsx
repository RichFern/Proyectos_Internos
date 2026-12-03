import {
  PLAN_COPY,
  PLAN_FEATURE_LIST,
  PLAN_LIMITS,
  PLAN_PRICING,
} from '../lib/plans'
import type { PlanTier } from '../types'
import { UiCheck } from './AppIcon'
import { UI_CHIP } from '../lib/uiChips'

interface Props {
  effectiveTier?: PlanTier
  householdTier?: PlanTier | null
  allowPreview?: boolean
  canAssignPlan?: boolean
  busy?: boolean
  onTryPlan?: (tier: PlanTier) => void
  onAssignPlan?: (tier: PlanTier) => void
  onContractHint?: (tier: PlanTier) => void
}

export function PricingComparison({
  effectiveTier,
  householdTier,
  allowPreview = false,
  canAssignPlan = false,
  busy = false,
  onTryPlan,
  onAssignPlan,
  onContractHint,
}: Props) {
  const tiers = Object.values(PLAN_LIMITS)

  return (
    <div className="grid grid-cols-1 gap-6 p-4 md:grid-cols-3">
      {tiers.map((item) => {
        const copy = PLAN_COPY[item.tier]
        const pricing = PLAN_PRICING[item.tier]
        const features = PLAN_FEATURE_LIST[item.tier]
        const active = item.tier === effectiveTier
        const householdActive = item.tier === householdTier
        const premium = item.tier === 'plus'

        return (
          <article
            key={item.tier}
            className={`flex flex-col rounded-3xl border bg-white p-6 shadow-sm ${
              premium
                ? 'border-2 border-teal-500 shadow-md'
                : 'border-gray-100'
            }`}
          >
            <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-teal">
              {premium ? 'Recomendado' : copy.intendedFor}
            </span>
            <h3 className="text-xl font-bold text-gray-900">{item.label}</h3>
            <p className="mt-1 text-3xl font-bold tabular-nums text-gray-900">
              {pricing.priceLabel}
            </p>
            <p className="text-sm text-gray-500">{pricing.priceNote}</p>
            <p className="mt-2 text-sm text-gray-600">{item.tagline}</p>

            <ul className="mt-4 flex flex-1 flex-col gap-2.5">
              {features.map((feature) => (
                <li key={feature} className="flex items-start gap-2 text-sm text-gray-700">
                  <UiCheck size={18} className="mt-0.5 shrink-0 text-teal" aria-hidden />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>

            <div className="mt-4 flex flex-wrap gap-2">
              {active ? (
                <span className={`${UI_CHIP} border-teal/30 bg-teal/5 text-teal`}>
                  En uso ahora
                </span>
              ) : null}
              {householdActive ? (
                <span className={`${UI_CHIP} text-gray-600`}>Plan del hogar</span>
              ) : null}
            </div>

            <div className="mt-4 flex flex-col gap-2">
              {!active && allowPreview && onTryPlan ? (
                <button
                  type="button"
                  className="w-full rounded-2xl bg-gray-900 py-3 text-sm font-semibold text-white hover:bg-black disabled:opacity-50"
                  disabled={busy}
                  onClick={() => onTryPlan(item.tier)}
                >
                  Probar plan
                </button>
              ) : null}
              {!active && !allowPreview && !canAssignPlan && onContractHint ? (
                <button
                  type="button"
                  className="w-full rounded-2xl bg-gray-900 py-3 text-sm font-semibold text-white hover:bg-black disabled:opacity-50"
                  disabled={busy || item.tier === 'personal'}
                  onClick={() => onContractHint(item.tier)}
                >
                  Contratar {item.label}
                </button>
              ) : null}
              {canAssignPlan && onAssignPlan && !householdActive ? (
                <button
                  type="button"
                  className="w-full rounded-2xl border border-gray-200 bg-white py-3 text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-50"
                  disabled={busy}
                  onClick={() => onAssignPlan(item.tier)}
                >
                  Aplicar al hogar
                </button>
              ) : null}
            </div>
          </article>
        )
      })}
    </div>
  )
}