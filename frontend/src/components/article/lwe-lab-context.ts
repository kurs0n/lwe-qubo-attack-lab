import { createContext, useContext } from 'react'
import type { LWEInstance, QUBO } from '@lwe-qubo/core'

export interface LweParameters {
  n: number
  m: number
  noiseBound: number
  coefficientBound: number
  seed: number
}

interface LweLabValue {
  parameters: LweParameters
  setParameters: (parameters: LweParameters) => void
  instance: LWEInstance
  qubo: QUBO
  instanceKey: string
}

export const initialParameters: LweParameters = {
  n: 6,
  m: 8,
  noiseBound: 1,
  coefficientBound: 4,
  seed: 17,
}

export const LweLabContext = createContext<LweLabValue | null>(null)

export function useLweLab() {
  const value = useContext(LweLabContext)
  if (!value) {
    throw new Error('useLweLab must be used within LweLabProvider')
  }
  return value
}
