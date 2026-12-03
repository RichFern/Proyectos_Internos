import { useState } from 'react'
import type { FormEvent } from 'react'
import type { LocalIdentity } from '../lib/identity'
import { resolveDefaultCurrency } from '../lib/userPreferences'
import { Modal } from './Modal'
import { CurrencyField, ONBOARDING_FIELD_CLASS } from './CurrencyField'
import { ModalFormActions } from './ModalFormActions'
import {
  MODAL_FIELD,
  MODAL_FORM,
  MODAL_HINT,
  MODAL_LABEL,
  SETTINGS_BLOCK,
} from './modalForm'

interface Props {
  initial?: LocalIdentity | null
  required?: boolean
  onSave: (identity: LocalIdentity) => void
  onClose?: () => void
}

export function IdentitySetupModal({ initial, required, onSave, onClose }: Props) {
  const [name, setName] = useState(initial?.name ?? '')
  const [email, setEmail] = useState(initial?.email ?? '')
  const [currency, setCurrency] = useState(
    initial?.defaultCurrency ?? resolveDefaultCurrency(),
  )

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    onSave({
      name: name.trim(),
      email: email.trim() || undefined,
      defaultCurrency: currency,
    })
  }

  return (
    <Modal
      title="¿Cómo te llamas?"
      subtitle="Para espacios personales y elegir tu moneda habitual"
      onClose={required ? () => {} : onClose ?? (() => {})}
      banking
    >
      <form className={MODAL_FORM} onSubmit={submit} noValidate autoComplete="off">
        <div className={SETTINGS_BLOCK}>
          <h3 className="mb-4 text-sm font-semibold text-gray-800">Datos personales</h3>
          <div className="flex flex-col gap-4">
            <div className={MODAL_FIELD}>
              <label className={MODAL_LABEL} htmlFor="identity-name">
                Tu nombre
              </label>
              <input
                id="identity-name"
                className={ONBOARDING_FIELD_CLASS}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Patricia"
                required
                autoFocus
              />
            </div>

            <div className={MODAL_FIELD}>
              <label className={MODAL_LABEL} htmlFor="identity-email">
                Email (opcional)
              </label>
              <input
                id="identity-email"
                type="email"
                className={ONBOARDING_FIELD_CLASS}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Si lo cargas, identifica mejor tus espacios"
              />
            </div>
          </div>
        </div>

        <div className={SETTINGS_BLOCK}>
          <CurrencyField
            value={currency}
            onChange={setCurrency}
            label="Moneda habitual"
            hint="Se usará al crear espacios. Puedes cambiarla por espacio o por gasto."
          />
          <p className={`${MODAL_HINT} mt-3`}>
            Los espacios personales solo los ves tú en este dispositivo o cuenta.
          </p>
        </div>

        <ModalFormActions
          banking
          onCancel={!required && onClose ? onClose : undefined}
          submitLabel="Guardar"
        />
      </form>
    </Modal>
  )
}