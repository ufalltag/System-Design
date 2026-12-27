import { useLayoutEffect, useRef, type ReactNode } from 'react'

export function Modal({ title, children, close }: { title: string; children: ReactNode; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby="modal-heading"
      onCancel={close}
      className="m-auto w-[calc(100%-2rem)] max-w-form rounded-lg bg-card p-4 text-foreground backdrop:bg-black/40 sm:p-6"
    >
      <div className="grid gap-4">
        <h2 id="modal-heading">{title}</h2>
        {children}
      </div>
    </dialog>
  )
}
