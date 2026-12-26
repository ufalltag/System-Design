import { useId, type ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export type FieldProps = ComponentProps<'input'> & {
  label: string
  hint?: string
  error?: string
}

export function Field({
  label, hint, error, id, className, 'aria-describedby': describedBy, ...props
}: FieldProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const description = [describedBy, hint && `${inputId}-hint`, error && `${inputId}-error`]
    .filter(Boolean).join(' ')

  return (
    <div className="grid min-w-0 gap-1.5 wrap-anywhere">
      <label htmlFor={inputId} className="text-sm font-medium">{label}</label>
      <input
        {...props}
        id={inputId}
        aria-describedby={description || undefined}
        aria-invalid={error ? true : props['aria-invalid']}
        className={cn(
          'min-h-11 w-full min-w-0 rounded-md border border-zinc-500 bg-card px-3 py-2',
          'enabled:hover:border-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
          'disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground aria-invalid:border-red-700',
          className,
        )}
      />
      {hint && <p id={`${inputId}-hint`} className="text-sm text-muted-foreground">{hint}</p>}
      {error && <p id={`${inputId}-error`} role="alert" className="text-sm text-red-700">{error}</p>}
    </div>
  )
}
