import { COMMON_CURRENCIES, currencyLabel } from '../lib/currency'
import {
  MODAL_BTN_PRIMARY,
  MODAL_FIELD,
  MODAL_HINT,
  MODAL_INPUT,
  MODAL_LABEL,
} from './modalForm'

export const ONBOARDING_FIELD_CLASS = `${MODAL_INPUT} text-base`

export const ONBOARDING_SAVE_CLASS = `${MODAL_BTN_PRIMARY} w-full py-3.5 text-base font-semibold`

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
    <div className={MODAL_FIELD}>
      <label className={MODAL_LABEL} htmlFor="onboarding-currency">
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
      {hint ? <p className={MODAL_HINT}>{hint}</p> : null}
      <p className={MODAL_HINT}>Seleccionada: {currencyLabel(value)}</p>
    </div>
  )
}