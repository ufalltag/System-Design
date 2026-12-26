import { useId } from 'react'
import { cn } from '@/lib/utils'

interface ChoicesProps<T extends string | number> {
  label: string
  options: [T, string][]
  value?: T
  error?: string
  onChange: (value: T) => void
  columns?: string
  showRadio?: boolean
}

export function Choices<T extends string | number>({
  label, options, value, error, onChange, columns, showRadio = !columns,
}: ChoicesProps<T>) {
  const id = useId()
  return (
    <fieldset className="min-w-0" aria-describedby={error ? id : undefined}>
      <legend className="mb-2 text-sm font-medium">{label}</legend>
      <div className={cn('grid gap-2', columns)}>
        {options.map(([key, text]) => (
          <label key={key} className={cn(
            'flex min-h-11 cursor-pointer items-center gap-2 rounded-md border bg-card px-3 py-2 text-sm',
            'hover:border-input has-checked:border-primary has-checked:bg-accent has-checked:font-medium',
            'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring',
            columns && (showRadio ? 'gap-1.5 px-2 sm:px-3' : 'justify-center'),
            error ? 'border-destructive' : 'border-border',
          )}>
            <input type="radio" name={id} value={key} checked={value === key}
              aria-invalid={!!error} aria-describedby={error ? id : undefined}
              required onChange={() => onChange(key)}
              className={showRadio ? 'size-4 shrink-0 accent-primary' : 'sr-only'} />
            {text}
          </label>
        ))}
      </div>
      {error && <p role="alert" id={id} className="mt-2 text-sm text-destructive">{error}</p>}
    </fieldset>
  )
}
