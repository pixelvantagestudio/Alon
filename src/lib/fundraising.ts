export const pesos = (amount: string | number | null | undefined) =>
  new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(Number(amount ?? 0))

export function percentOf(amount: number | string, target: number | string) {
  return Number(target) > 0 ? Number(amount) / Number(target) * 100 : 0
}

export function validPhp(value: string) {
  return /^\d+(?:\.\d{1,2})?$/.test(value.trim()) && Number(value) <= 100000000
}
