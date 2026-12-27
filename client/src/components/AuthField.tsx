import type { ChangeEvent, InputHTMLAttributes } from 'react'

interface AuthFieldProps {
  id: string
  label: string
  value: string
  onChange: (event: ChangeEvent<HTMLInputElement>) => void
  error?: string
  type?: InputHTMLAttributes<HTMLInputElement>['type']
  autoComplete: string
  placeholder?: string
}

export function AuthField({
  id,
  label,
  value,
  onChange,
  error,
  type = 'text',
  autoComplete,
  placeholder,
}: AuthFieldProps) {
  const errorId = `${id}-error`

  return (
    <div>
      <label
        className="mb-2 block text-sm font-bold text-slate-200"
        htmlFor={id}
      >
        {label}
      </label>
      <input
        aria-describedby={error ? errorId : undefined}
        aria-invalid={Boolean(error)}
        autoComplete={autoComplete}
        className={`min-h-12 w-full rounded-xl border bg-slate-900/80 px-4 text-sm text-white outline-none transition placeholder:text-slate-600 focus:ring-2 ${
          error
            ? 'border-rose-300/50 focus:border-rose-200 focus:ring-rose-200/20'
            : 'border-white/10 focus:border-cyan-200/60 focus:ring-cyan-200/15'
        }`}
        id={id}
        onChange={onChange}
        placeholder={placeholder}
        required
        type={type}
        value={value}
      />
      {error && (
        <p className="mt-1.5 text-xs font-medium text-rose-200" id={errorId}>
          {error}
        </p>
      )}
    </div>
  )
}
