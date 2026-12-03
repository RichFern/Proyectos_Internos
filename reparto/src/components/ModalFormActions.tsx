import type { ReactNode } from 'react'
import {
  BANK_ACTIONS,
  BANK_BTN_CANCEL,
  BANK_BTN_PRIMARY,
  MODAL_BTN_CANCEL,
  MODAL_BTN_PRIMARY,
  MODAL_FOOTER,
} from './modalForm'

interface Props {
  onCancel?: () => void
  cancelLabel?: string
  submitLabel?: string
  submitType?: 'submit' | 'button'
  onPrimaryClick?: () => void
  submitDisabled?: boolean
  children?: ReactNode
  /** Pie masivo estilo app bancaria (primario gris oscuro ancho completo). */
  banking?: boolean
}

export function ModalFormActions({
  onCancel,
  cancelLabel = 'Cancelar',
  submitLabel,
  submitType = 'submit',
  onPrimaryClick,
  submitDisabled,
  children,
  banking = false,
}: Props) {
  if (banking) {
    return (
      <div className={BANK_ACTIONS}>
        {children}
        {onCancel ? (
          <button type="button" className={BANK_BTN_CANCEL} onClick={onCancel}>
            {cancelLabel}
          </button>
        ) : null}
        {submitLabel ? (
          <button
            type={submitType}
            className={BANK_BTN_PRIMARY}
            disabled={submitDisabled}
            onClick={submitType === 'button' ? onPrimaryClick : undefined}
          >
            {submitLabel}
          </button>
        ) : null}
      </div>
    )
  }

  return (
    <div className={MODAL_FOOTER}>
      {onCancel ? (
        <button type="button" className={MODAL_BTN_CANCEL} onClick={onCancel}>
          {cancelLabel}
        </button>
      ) : null}
      {children}
      {submitLabel ? (
        <button
          type={submitType}
          className={MODAL_BTN_PRIMARY}
          disabled={submitDisabled}
          onClick={submitType === 'button' ? onPrimaryClick : undefined}
        >
          {submitLabel}
        </button>
      ) : null}
    </div>
  )
}