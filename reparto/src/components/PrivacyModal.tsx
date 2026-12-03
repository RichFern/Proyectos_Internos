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

const SECTION_BOX =
  'mb-4 flex flex-col gap-4 rounded-xl border border-gray-100 bg-gray-50 p-4'

const IDENTITY_BTN =
  'w-full rounded-lg border border-gray-200 bg-white py-2.5 font-medium text-gray-700 shadow-sm'

const SELECT_CLS =
  'w-full rounded-lg border border-gray-200 bg-white p-3 outline-none focus:ring-2 focus:ring-teal-500'

const FIELD_INPUT =
  'w-full rounded-lg border border-gray-200 bg-white p-3 text-base outline-none focus:ring-2 focus:ring-teal'

const BTN_PRIMARY =
  'flex-1 rounded-xl bg-coral py-3 text-base font-bold text-white shadow-md'

const BTN_SECONDARY =
  'flex-1 rounded-xl border border-gray-200 bg-white py-3 text-base font-semibold text-gray-700 shadow-sm'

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

  const saveLocalCurrency = (event: FormEvent) => {
    event.preventDefault()
    setDefaultCurrency(defaultCurrency)
    onUpdateLocalCurrency?.(defaultCurrency)
    setMessage('Moneda habitual actualizada')
  }

  const saveCloudProfile = (event: FormEvent) => {
    event.preventDefault()
    if (!onUpdateProfile) return
    void onUpdateProfile({
      firstName,
      lastName,
      phone,
      defaultCurrency,
    }).then(() => {
      setDefaultCurrency(defaultCurrency)
      setMessage('Perfil actualizado')
    })
  }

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

  return (
    <Modal title="Ajustes" subtitle="Cuenta y preferencias" onClose={onClose}>
      {auth.cloudEnabled ? (
        <>
          <div className={SECTION_BOX}>
            <h4 className="text-sm font-semibold text-gray-900">Perfil y cuenta Google</h4>
            <p className="text-sm text-gray-500">
              Sesión: <strong className="text-gray-800">{auth.user?.email ?? '—'}</strong>
            </p>
            {profile && onUpdateProfile ? (
              <form className="flex flex-col gap-4" onSubmit={saveCloudProfile}>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium text-gray-600">Nombre</span>
                    <input
                      className={FIELD_INPUT}
                      value={firstName}
                      onChange={(event) => setFirstName(event.target.value)}
                      required
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium text-gray-600">Apellido</span>
                    <input
                      className={FIELD_INPUT}
                      value={lastName}
                      onChange={(event) => setLastName(event.target.value)}
                      required
                    />
                  </label>
                </div>
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-gray-600">Teléfono</span>
                  <input
                    type="tel"
                    className={FIELD_INPUT}
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    required
                  />
                </label>
              </form>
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
              className={IDENTITY_BTN}
              onClick={() => void auth.signOut()}
            >
              Cerrar sesión Google
            </button>
          </div>
        </>
      ) : (
        <div className={SECTION_BOX}>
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
            <button type="button" className={IDENTITY_BTN} onClick={onLocalSignOut}>
              Cerrar sesión
            </button>
          ) : null}
        </div>
      )}

      <div className={SECTION_BOX}>
        <h4 className="text-sm font-semibold text-gray-900">Moneda habitual</h4>
        <p className="text-sm text-gray-500">
          Actualmente: <strong className="text-gray-800">{loadUserPreferences().defaultCurrency}</strong>.
          Puedes cambiarla por espacio desde el espacio, y por gasto en plan Plus.
        </p>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-gray-600">Selector</span>
          <select
            className={SELECT_CLS}
            value={defaultCurrency}
            onChange={(event) => setDefaultCurrencyValue(event.target.value)}
          >
            {COMMON_CURRENCIES.map((item) => (
              <option key={item.code} value={item.code}>
                {item.label} ({item.code})
              </option>
            ))}
          </select>
        </label>
        {!auth.cloudEnabled && onUpdateLocalCurrency ? (
          <form className="sr-only" onSubmit={saveLocalCurrency} id="privacy-currency-form" />
        ) : null}
      </div>

      {message ? (
        <p className="mb-2 text-center text-sm font-medium text-teal">{message}</p>
      ) : null}

      <div className="mt-6 flex gap-3">
        <button type="button" className={BTN_PRIMARY} onClick={handleBottomSave}>
          Guardar
        </button>
        <button type="button" className={BTN_SECONDARY} onClick={onClose}>
          Cerrar
        </button>
      </div>
    </Modal>
  )
}