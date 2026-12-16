import { useId } from 'react'
import { Check, type LucideIcon } from 'lucide-react'

type Option<T> = { value: T; text: string; icon: LucideIcon; lang?: string }

// Keep the browser's select semantics, keyboard handling and top-layer positioning.
export function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
  disabled,
}: {
  label: string
  options: Option<T>[]
  value: T
  onChange: (value: T) => void
  disabled?: boolean
}) {
  const id = useId()
  const Active = options.find((item) => item.value === value)?.icon
  return (
    <div className="choice">
      <label htmlFor={id}>{label}</label>
      <div className="choiceField">
        {Active && <Active aria-hidden="true" />}
        <select
          id={id}
          disabled={disabled}
          value={value}
          onChange={(e) => onChange(options[e.currentTarget.selectedIndex].value)}
        >
          {options.map(({ value, icon: Icon, text, lang }) => (
            <option key={value} value={value} lang={lang}>
              <Icon aria-hidden="true" />
              <span>{text}</span>
              <Check className="tick" aria-hidden="true" />
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}
