import { COMMON_CURRENCIES, currencyLabel } from '../lib/currency'

export const ONBOARDING_FIELD_CLASS =
  'w-full rounded-xl border border-gray-200 bg-gray-50 p-3.5 text-lg outline-none focus:ring-2 focus:ring-teal focus:ring-teal/40'

export const ONBOARDING_SAVE_CLASS =
  'mt-2 w-full rounded-xl bg-coral py-4 text-lg font-bold text-white shadow-md'

interface Props {
  value: string
  onChange: (code: string) => void
  label?: string
  hint?: string
}

export function CurrencyField({
  value,
  onChange,
  label = 'Moneda',
  hint,
}: Props) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-semibold text-gray-800" htmlFor="onboarding-currency">
        {label}
      </label>
      <select
        id="onboarding-currency"
        className={ONBOARDING_FIELD_CLASS}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {COMMON_CURRENCIES.map((item) => (
          <option key={item.code} value={item.code}>
            {item.label} ({item.code})
          </option>
        ))}
      </select>
      {hint ? <p className="text-sm text-gray-500">{hint}</p> : null}
      <p className="text-sm text-gray-500">Seleccionada: {currencyLabel(value)}</p>
    </div>
  )
}