import { createContext, useContext, useState, type ReactNode } from 'react'
import type { AddOn, PackageId } from '../config/business'

type Pkg = PackageId | 'unsure'
type BookingState = {
  pkg: Pkg
  setPkg: (p: Pkg) => void
  addOns: AddOn[]
  toggleAddOn: (a: AddOn, on?: boolean) => void
}
const Ctx = createContext<BookingState | null>(null)

export function BookingProvider({ children }: { children: ReactNode }) {
  const [pkg, setPkg] = useState<Pkg>('gold')
  const [addOns, setAddOns] = useState<AddOn[]>([])
  const toggleAddOn = (a: AddOn, on?: boolean) =>
    setAddOns((cur) => {
      const has = cur.includes(a)
      const want = on ?? !has
      if (want === has) return cur
      return want ? [...cur, a] : cur.filter((x) => x !== a)
    })
  return <Ctx.Provider value={{ pkg, setPkg, addOns, toggleAddOn }}>{children}</Ctx.Provider>
}

export function useBooking() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useBooking outside BookingProvider')
  return v
}
