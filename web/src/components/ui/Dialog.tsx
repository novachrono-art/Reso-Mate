import { useEffect, useRef, type ReactNode } from 'react'
import en from '../../i18n/en.json'

interface Props {
  open: boolean
  title: string
  children: ReactNode
  onClose: () => void
}

export function Dialog({ open, title, children, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const trigger = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (open) {
      trigger.current = document.activeElement as HTMLElement
      dialog.current?.showModal()
    } else {
      dialog.current?.close()
    }
  }, [open])

  function close() {
    dialog.current?.close()
    onClose()
    trigger.current?.focus()
  }

  return (
    <dialog
      ref={dialog}
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
      aria-labelledby="dialog-title"
    >
      <h2 id="dialog-title">{title}</h2>
      {children}
      <button type="button" onClick={close}>{en.common.close}</button>
    </dialog>
  )
}
