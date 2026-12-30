import { useLweLab } from './lwe-lab-context'
import { ArticleParagraph } from '../ui/ArticleParagraph'
import { FigureFrame } from '../ui/FigureFrame'

export function LweSetup() {
  const { parameters, setParameters, instance } = useLweLab()
  const update = (changes: Partial<typeof parameters>) =>
    setParameters({ ...parameters, ...changes })

  return (
    <section aria-labelledby="lwe-setup-heading" className="mx-auto mt-12 max-w-3xl">
      <h2 id="lwe-setup-heading" className="article-heading mb-6 font-medium">
        Set the LWE instance for this article
      </h2>
      <ArticleParagraph>
        Choose the parameters once here. The observations, QUBO, exhaustive
        search, simulated annealing, and tabu search below all use this same
        generated instance. The live landscape is limited to 8 bits to keep
        interactive rendering responsive.
      </ArticleParagraph>
      <FigureFrame title="Shared LWE parameters" badge={`seed ${parameters.seed}`}>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1 text-sm font-medium text-ink">
            Secret length n
            <span className="font-mono text-brand">{parameters.n} bits</span>
            <input type="range" min="4" max="8" step="1" value={parameters.n}
              aria-label="Secret length n"
              onChange={event => {
                const n = event.currentTarget.valueAsNumber
                update({ n, m: Math.min(2 * n, Math.max(n, parameters.m)) })
              }} className="lab-slider w-full" />
          </label>
          <label className="grid gap-1 text-sm font-medium text-ink">
            Observation count m
            <span className="font-mono text-brand">{parameters.m} rows</span>
            <input type="range" min={parameters.n} max={2 * parameters.n} step="1"
              value={parameters.m} aria-label="Observation count m"
              onChange={event => update({ m: event.currentTarget.valueAsNumber })}
              className="lab-slider w-full" />
          </label>
          <label className="grid gap-1 text-sm font-medium text-ink">
            Maximum noise |eᵢ|
            <span className="font-mono text-noise">{parameters.noiseBound}</span>
            <input type="range" min="0" max="4" step="1" value={parameters.noiseBound}
              aria-label="Maximum noise"
              onChange={event => update({ noiseBound: event.currentTarget.valueAsNumber })}
              className="lab-slider w-full" />
          </label>
          <label className="grid gap-1 text-sm font-medium text-ink">
            Maximum coefficient |Aᵢⱼ|
            <span className="font-mono text-brand">{parameters.coefficientBound}</span>
            <input type="range" min="1" max="10" step="1" value={parameters.coefficientBound}
              aria-label="Maximum matrix coefficient"
              onChange={event => update({ coefficientBound: event.currentTarget.valueAsNumber })}
              className="lab-slider w-full" />
          </label>
          <label className="grid gap-1 text-sm font-medium text-ink sm:col-span-2">
            Instance seed
            <input type="number" min="0" max="2147483647" step="1" value={parameters.seed}
              aria-label="Instance seed"
              onChange={event => {
                const seed = event.currentTarget.valueAsNumber
                if (Number.isSafeInteger(seed) && seed >= 0 && seed <= 2147483647) update({ seed })
              }} className="w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 font-mono" />
          </label>
        </div>
        <p className="mt-4 border-t border-border-subtle pt-3 text-sm text-ink-secondary" role="status">
          Shared instance: A is {instance.m} × {instance.n}; secret, error, and
          observations are used consistently by every exercise below.
        </p>
      </FigureFrame>
    </section>
  )
}
