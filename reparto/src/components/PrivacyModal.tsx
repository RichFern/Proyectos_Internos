import { useState, type FormEvent } from 'react'
import { Modal } from './Modal'
import { useAuth } from '../hooks/useAuth'
import type { UserProfile } from '../types'
import { COMMON_CURRENCIES } from '../lib/currency'
import {
  loadUserPreferences,
  resolveDefaultCurrency,
  setDefaultCurrency,
} from '../lib/userPreferences'
import { ModalFormActions } from './ModalFormActions'
import {
  BTN_DANGER_SOFT,
  MODAL_FIELD,
  MODAL_FORM,
  MODAL_INPUT,
  MODAL_LABEL,
  SETTINGS_BLOCK,
} from './modalForm'

const IDENTITY_BTN =
  'w-full rounded-xl border border-gray-200 bg-white py-2.5 font-medium text-gray-700 shadow-sm hover:bg-gray-50'

interface Props {
  onClose: () => void
  profile?: UserProfile | null
  onUpdateProfile?: (input: {
    firstName: string
    lastName: string
    phone: string
    defaultCurrency?: string
  }) => Promise<void>
  localDefaultCurrency?: string | null
  onUpdateLocalCurrency?: (currency: string) => void
  onEditLocalIdentity?: () => void
  onLocalSignOut?: () => void
  onOpenHousehold?: () => void
  onOpenPlans?: () => void
}

export function PrivacyModal({
  onClose,
  profile,
  onUpdateProfile,
  onEditLocalIdentity,
  onLocalSignOut,
  onOpenHousehold,
  onOpenPlans,
  localDefaultCurrency,
  onUpdateLocalCurrency,
}: Props) {
  const auth = useAuth()
  const [message, setMessage] = useState('')
  const [firstName, setFirstName] = useState(profile?.firstName ?? '')
  const [lastName, setLastName] = useState(profile?.lastName ?? '')
  const [phone, setPhone] = useState(profile?.phone ?? '')
  const [defaultCurrency, setDefaultCurrencyValue] = useState(
    profile?.defaultCurrency ??
      localDefaultCurrency ??
      resolveDefaultCurrency(),
  )

  const handleBottomSave = () => {
    if (auth.cloudEnabled && profile && onUpdateProfile) {
      void onUpdateProfile({
        firstName,
        lastName,
        phone,
        defaultCurrency,
      }).then(() => {
        setDefaultCurrency(defaultCurrency)
        setMessage('Perfil actualizado')
      })
      return
    }
    if (!auth.cloudEnabled && onUpdateLocalCurrency) {
      setDefaultCurrency(defaultCurrency)
      onUpdateLocalCurrency(defaultCurrency)
      setMessage('Moneda habitual actualizada')
    }
  }

  const onFormSubmit = (event: FormEvent) => {
    event.preventDefault()
    handleBottomSave()
  }

  return (
    <Modal title="Ajustes" subtitle="Cuenta y preferencias" onClose={onClose}>
      <form className={MODAL_FORM} onSubmit={onFormSubmit}>
      {auth.cloudEnabled ? (
        <>
          <div className={`${SETTINGS_BLOCK} flex flex-col gap-4`}>
            <h4 className="text-sm font-semibold text-gray-900">Perfil y cuenta Google</h4>
            <p className="text-sm text-gray-500">
              Sesión: <strong className="text-gray-800">{auth.user?.email ?? '—'}</strong>
            </p>
            {profile && onUpdateProfile ? (
              <div className="flex flex-col gap-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className={MODAL_FIELD}>
                    <label className={MODAL_LABEL} htmlFor="privacy-first">
                      Nombre
                    </label>
                    <input
                      id="privacy-first"
                      className={MODAL_INPUT}
                      value={firstName}
                      onChange={(event) => setFirstName(event.target.value)}
                      required
                    />
                  </div>
                  <div className={MODAL_FIELD}>
                    <label className={MODAL_LABEL} htmlFor="privacy-last">
                      Apellido
                    </label>
                    <input
                      id="privacy-last"
                      className={MODAL_INPUT}
                      value={lastName}
                      onChange={(event) => setLastName(event.target.value)}
                      required
                    />
                  </div>
                </div>
                <div className={MODAL_FIELD}>
                  <label className={MODAL_LABEL} htmlFor="privacy-phone">
                    Teléfono
                  </label>
                  <input
                    id="privacy-phone"
                    type="tel"
                    className={MODAL_INPUT}
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    required
                  />
                </div>
              </div>
            ) : null}
            {onOpenHousehold ? (
              <button type="button" className={IDENTITY_BTN} onClick={onOpenHousehold}>
                Ir a Mi hogar y familia
              </button>
            ) : null}
            {onOpenPlans ? (
              <button type="button" className={IDENTITY_BTN} onClick={onOpenPlans}>
                Ver tu plan
              </button>
            ) : null}
            <button
              type="button"
              className={BTN_DANGER_SOFT}
              onClick={() => void auth.signOut()}
            >
              Cerrar sesión Google
            </button>
          </div>
        </>
      ) : (
        <div className={`${SETTINGS_BLOCK} flex flex-col gap-4`}>
          <h4 className="text-sm font-semibold text-gray-900">Identidad local</h4>
          <p className="text-sm text-gray-500">
            Los datos de esta vista se guardan solo en este navegador.
          </p>
          {onEditLocalIdentity ? (
            <button type="button" className={IDENTITY_BTN} onClick={onEditLocalIdentity}>
              Editar identidad
            </button>
          ) : null}
          {onLocalSignOut ? (
            <button type="button" className={BTN_DANGER_SOFT} onClick={onLocalSignOut}>
              Cerrar sesión
            </button>
          ) : null}
        </div>
      )}

      <div className={`${SETTINGS_BLOCK} flex flex-col gap-4`}>
        <h4 className="text-sm font-semibold text-gray-900">Moneda habitual</h4>
        <p className="text-sm text-gray-500">
          Actualmente: <strong className="text-gray-800">{loadUserPreferences().defaultCurrency}</strong>.
          Puedes cambiarla por espacio desde el espacio, y por gasto en plan Plus.
        </p>
        <div className={MODAL_FIELD}>
          <label className={MODAL_LABEL} htmlFor="privacy-currency">
            Moneda
          </label>
          <select
            id="privacy-currency"
            className={MODAL_INPUT}
            value={defaultCurrency}
            onChange={(event) => setDefaultCurrencyValue(event.target.value)}
          >
            {COMMON_CURRENCIES.map((item) => (
              <option key={item.code} value={item.code}>
                {item.label} ({item.code})
              </option>
            ))}
          </select>
        </div>
      </div>

      {message ? (
        <p className="text-center text-sm font-medium text-teal">{message}</p>
      ) : null}

      <ModalFormActions onCancel={onClose} cancelLabel="Cerrar" submitLabel="Guardar" />
      </form>
    </Modal>
  )
}