import { useId } from 'react'
import type {
  FieldsetHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
} from 'react'

interface FormFieldProps {
  id: string
  label: string
  hint?: string
  error?: string
  required?: boolean
  children: ReactNode
}

function FormField({ id, label, hint, error, required, children }: FormFieldProps) {
  return (
    <div className="ui-form-field">
      <label className="ui-form-label" htmlFor={id}>
        {label}
        {required && <span className="ui-required-mark" aria-hidden="true"> *</span>}
      </label>
      {children}
      {error ? (
        <span className="ui-field-error" id={`${id}-error`}>{error}</span>
      ) : hint ? (
        <span className="ui-field-hint" id={`${id}-hint`}>{hint}</span>
      ) : null}
    </div>
  )
}

interface SharedControlProps {
  label: string
  hint?: string
  error?: string
  id?: string
  required?: boolean
}

function useFieldIds(id: string | undefined, hint: string | undefined, error: string | undefined) {
  const generatedId = useId()
  const fieldId = id ?? generatedId
  const describedBy = [
    hint ? `${fieldId}-hint` : '',
    error ? `${fieldId}-error` : '',
  ].filter(Boolean).join(' ') || undefined

  return { fieldId, describedBy }
}

type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> & SharedControlProps

export function TextField({
  label,
  hint,
  error,
  id,
  required,
  type = 'text',
  className = '',
  ...inputProps
}: TextFieldProps) {
  const { fieldId, describedBy } = useFieldIds(id, hint, error)

  return (
    <FormField id={fieldId} label={label} hint={hint} error={error} required={required}>
      <input
        {...inputProps}
        id={fieldId}
        type={type}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={`ui-control${error ? ' has-error' : ''}${className ? ` ${className}` : ''}`}
      />
    </FormField>
  )
}

interface SelectOption {
  value: string
  label: string
}

type SelectFieldProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id'> & SharedControlProps & {
  options: SelectOption[]
}

export function SelectField({
  label,
  hint,
  error,
  id,
  required,
  options,
  className = '',
  ...selectProps
}: SelectFieldProps) {
  const { fieldId, describedBy } = useFieldIds(id, hint, error)

  return (
    <FormField id={fieldId} label={label} hint={hint} error={error} required={required}>
      <select
        {...selectProps}
        id={fieldId}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={`ui-control ui-select${error ? ' has-error' : ''}${className ? ` ${className}` : ''}`}
      >
        {options.map((option) => (
          <option value={option.value} key={option.value}>{option.label}</option>
        ))}
      </select>
    </FormField>
  )
}

type DateFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'type'> & SharedControlProps

export function DateField({
  label,
  hint,
  error,
  id,
  required,
  className = '',
  ...inputProps
}: DateFieldProps) {
  const { fieldId, describedBy } = useFieldIds(id, hint, error)

  return (
    <FormField id={fieldId} label={label} hint={hint} error={error} required={required}>
      <input
        {...inputProps}
        id={fieldId}
        type="date"
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={`ui-control${error ? ' has-error' : ''}${className ? ` ${className}` : ''}`}
      />
    </FormField>
  )
}

interface FormSectionProps extends FieldsetHTMLAttributes<HTMLFieldSetElement> {
  title: string
  description?: string
  children: ReactNode
}

export function FormSection({ title, description, children, className = '', ...props }: FormSectionProps) {
  return (
    <fieldset {...props} className={`ui-form-section${className ? ` ${className}` : ''}`}>
      <legend>{title}</legend>
      {description && <p className="ui-form-section-description">{description}</p>}
      <div className="ui-form-section-content">{children}</div>
    </fieldset>
  )
}
