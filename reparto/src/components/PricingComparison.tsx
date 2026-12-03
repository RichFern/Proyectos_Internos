import { PLAN_LIMITS, PRICING_TABLE_ROWS, type PricingCellValue } from '../lib/plans'
import type { PlanTier } from '../types'
import { UiCheck, UiExcluded } from './AppIcon'

interface Props {
  effectiveTier?: PlanTier
}

const thHead =
  'bg-gray-50 p-4 text-left text-sm font-semibold text-gray-800 first:rounded-tl-xl last:rounded-tr-xl'

const thRow = 'border-b border-gray-100 p-4 text-left text-sm font-medium text-gray-700'

const tdCell = 'border-b border-gray-100 p-4 text-sm text-gray-800'

const activeCol = 'bg-teal/5'

function PricingCell({ value }: { value: PricingCellValue }) {
  if (value.kind === 'text') {
    return <span className="text-gray-800">{value.value}</span>
  }
  if (value.kind === 'included') {
    return <UiCheck size={20} className="text-teal" aria-label="Incluido" />
  }
  return <UiExcluded className="text-gray-300" aria-label="No incluido" />
}

export function PricingComparison({ effectiveTier }: Props) {
  const tiers = Object.values(PLAN_LIMITS)

  return (
    <div className="mt-4">
      <h3 className="mb-3 text-base font-bold text-gray-900">Comparativa de planes</h3>
      <div className="overflow-x-auto rounded-xl border border-gray-200">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr>
              <th scope="col" className={thHead}>
                Función
              </th>
              {tiers.map((plan) => (
                <th
                  scope="col"
                  key={plan.tier}
                  className={`${thHead} ${plan.tier === effectiveTier ? activeCol : ''}`}
                >
                  <span className="block">{plan.label}</span>
                  <span className="mt-0.5 block text-xs font-normal text-gray-500">
                    {plan.tagline}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PRICING_TABLE_ROWS.map((row) => (
              <tr key={row.id}>
                <th scope="row" className={thRow}>
                  {row.label}
                </th>
                <td
                  className={`${tdCell} ${effectiveTier === 'personal' ? activeCol : ''}`}
                >
                  <PricingCell value={row.personal} />
                </td>
                <td className={`${tdCell} ${effectiveTier === 'family' ? activeCol : ''}`}>
                  <PricingCell value={row.family} />
                </td>
                <td className={`${tdCell} ${effectiveTier === 'plus' ? activeCol : ''}`}>
                  <PricingCell value={row.plus} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}