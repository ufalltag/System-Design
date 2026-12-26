import { CircleAlert } from 'lucide-react'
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
    <div className="grid min-w-0 gap-2 wrap-anywhere">
      <label htmlFor={inputId} className="text-sm font-medium">{label}</label>
      <input
        {...props}
        id={inputId}
        aria-describedby={description || undefined}
        aria-invalid={error ? true : props['aria-invalid']}
        className={cn(
          'min-h-11 w-full min-w-0 rounded-md border bg-card px-3 py-2',
          'enabled:hover:not-aria-invalid:border-foreground placeholder:text-muted-foreground',
          'disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground',
          className,
        )}
      />
      {hint && <p id={`${inputId}-hint`} className="text-sm text-muted-foreground">{hint}</p>}
      {error && (
        <p id={`${inputId}-error`} role="alert" className="flex items-start gap-2 text-sm text-destructive">
          <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  )
}
