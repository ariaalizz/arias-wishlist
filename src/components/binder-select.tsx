import { binders } from '../lib/store'

interface Props {
  value: string
  onChange: (id: string) => void
  label?: string
  none?: string
}

export function BinderSelect({ value, onChange, label = 'binder', none = 'no binder (loose)' }: Props) {
  return (
    <label class="field">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.currentTarget.value)}>
        <option value="">{none}</option>
        {binders.value.map((b) => (
          <option value={b.id}>
            {b.name} · {b.layout}-pocket
          </option>
        ))}
      </select>
    </label>
  )
}
