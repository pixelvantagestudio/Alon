import { effectiveDate } from '../lib/legal'

export default function EffectiveDate({ value }: { value: unknown }) {
  const label = effectiveDate(value)
  return label ? <p className="text-sm text-mist mb-4">Effective <time dateTime={String(value)}>{label}</time></p> : null
}
