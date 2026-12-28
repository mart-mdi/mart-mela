import type { InputHTMLAttributes } from 'react'
import type { Errors, Person } from '../lib/registration'

type FieldProps = InputHTMLAttributes<HTMLInputElement> & { id: string; label: string; error?: string }

export function Field({ id, label, error, ...input }: FieldProps) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} name={id} aria-invalid={!!error} aria-describedby={error ? `${id}-e` : undefined} {...input} />
      {error && <p className="err" id={`${id}-e`}>{error}</p>}
    </div>
  )
}

export function PersonFields({ value, errors, onChange }: { value: Person; errors: Errors; onChange: (p: Partial<Person>) => void }) {
  return (
    <>
      <Field id="name" label="Name" placeholder="Your full name" autoComplete="name"
        value={value.name} error={errors.name} onChange={(e) => onChange({ name: e.target.value })} />
      <Field id="phone" label="Phone" placeholder="10-digit mobile number" type="tel" autoComplete="tel"
        value={value.phone} error={errors.phone} onChange={(e) => onChange({ phone: e.target.value })} />
      <Field id="email" label="Email" placeholder="you@example.com" type="email" autoComplete="email"
        value={value.email} error={errors.email} onChange={(e) => onChange({ email: e.target.value })} />
    </>
  )
}

/** After a failed submit, put the cursor on the first field that needs fixing. */
export const focusFirstError = (form: HTMLFormElement) =>
  requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())

export function PreviewNote() {
  return <p className="note">Registration isn't open yet. You can try this form, but nothing you enter is saved or sent.</p>
}
