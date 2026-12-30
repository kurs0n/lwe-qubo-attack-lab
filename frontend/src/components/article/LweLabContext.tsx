import { useMemo, useState, type ReactNode } from 'react'
import { generateLWEInstance, lweToQUBO } from '@lwe-qubo/core'
import { initialParameters, LweLabContext } from './lwe-lab-context'

export function LweLabProvider({ children }: { children: ReactNode }) {
  const [parameters, setParameters] = useState(initialParameters)
  const instance = useMemo(() => generateLWEInstance(parameters), [parameters])
  const qubo = useMemo(() => lweToQUBO(instance.A, instance.b), [instance])
  const instanceKey = JSON.stringify(parameters)

  return (
    <LweLabContext.Provider value={{ parameters, setParameters, instance, qubo, instanceKey }}>
      {children}
    </LweLabContext.Provider>
  )
}
