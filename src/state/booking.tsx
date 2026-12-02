import { createContext, useContext, useState, type ReactNode } from 'react'
import type { PackageId } from '../config/business'

type Pkg = PackageId | 'unsure'
const Ctx = createContext<{ pkg: Pkg; setPkg: (p: Pkg) => void } | null>(null)

export function BookingProvider({ children }: { children: ReactNode }) {
  const [pkg, setPkg] = useState<Pkg>('full')
  return <Ctx.Provider value={{ pkg, setPkg }}>{children}</Ctx.Provider>
}

export function useBooking() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useBooking outside BookingProvider')
  return v
}
