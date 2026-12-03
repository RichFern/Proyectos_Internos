import type { ReactNode } from 'react'
import { MODAL_BTN_CANCEL, MODAL_BTN_PRIMARY, MODAL_FOOTER } from './modalForm'

interface Props {
  onCancel?: () => void
  cancelLabel?: string
  submitLabel?: string
  submitType?: 'submit' | 'button'
  onPrimaryClick?: () => void
  submitDisabled?: boolean
  children?: ReactNode
}

export function ModalFormActions({
  onCancel,
  cancelLabel = 'Cancelar',
  submitLabel,
  submitType = 'submit',
  onPrimaryClick,
  submitDisabled,
  children,
}: Props) {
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