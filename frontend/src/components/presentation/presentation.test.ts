import { describe, expect, it } from 'vitest'
import { deckReducer, initialDeck, type DeckAction } from './presentation-deck'
import {
  annealing, annealingHit, candidates, energyRange, instance, isTrap, optimum, qubo, secret, tabu, tabuHit, tiles,
} from './presentation-story'

const stateOf = (steps: readonly { state: readonly number[] }[], index: number) => steps[index].state.join('')

describe('frozen talk instance', () => {
  it('has the secret as its only optimum and a single trap', () => {
    expect(secret).toBe('111100')
    expect(optimum).toBe(4)
    expect(qubo.energy(instance.secret)).toBe(energyRange.min)
    expect(candidates.filter(({ energy }) => energy === optimum)).toHaveLength(1)
    expect(candidates.filter(({ bits }) => isTrap(bits)).map(({ bits }) => bits.join(''))).toEqual(['011001'])
  })

  it('scans every candidate once, one flip at a time', () => {
    expect(new Set(candidates.map(({ bits }) => bits.join(''))).size).toBe(64)
    expect([...tiles].sort((a, b) => a - b)).toEqual(candidates.map((_, index) => index))
    candidates.slice(1).forEach(({ bits }, index) =>
      expect(bits.filter((bit, i) => bit !== candidates[index].bits[i])).toHaveLength(1))
  })

  it('starts both heuristics together, traps them, and lets them find the secret', () => {
    expect(stateOf(annealing.steps, 0)).toBe('010011')
    expect(stateOf(tabu.steps, 0)).toBe('010011')
    expect(annealing.steps.findIndex(step => isTrap(step.state))).toBe(25)
    expect(annealingHit).toBe(31)
    expect(annealing.steps.at(-1)?.energy).toBe(optimum)
    expect(tabuHit).toBe(5)
    expect(tabu.steps.map(step => step.energy)).toEqual([34, 23, 15, 16, 7, 4])
    expect(isTrap(tabu.steps[2].state)).toBe(true)
  })
})

describe('deck navigation', () => {
  const reduce = deckReducer([0, 3, 0])
  const run = (...types: DeckAction['type'][]) =>
    types.reduce((state, type) => reduce(state, { type } as DeckAction), initialDeck)

  it('plays an animation before moving on', () => {
    expect(run('next')).toEqual({ slide: 1, step: 0, playing: false })
    expect(run('next', 'next')).toEqual({ slide: 1, step: 0, playing: true })
    expect(run('next', 'next', 'tick', 'tick', 'tick')).toEqual({ slide: 1, step: 3, playing: false })
    expect(run('next', 'next', 'tick', 'tick', 'tick', 'next')).toEqual({ slide: 2, step: 0, playing: false })
  })

  it('completes a running animation instead of skipping the slide', () => {
    expect(run('next', 'next', 'tick', 'next')).toEqual({ slide: 1, step: 3, playing: false })
  })

  it('rewinds before going back and stops at both ends', () => {
    expect(run('next', 'next', 'tick', 'previous')).toEqual({ slide: 1, step: 0, playing: false })
    expect(run('next', 'next', 'next', 'next', 'previous')).toEqual({ slide: 1, step: 3, playing: false })
    expect(run('previous')).toEqual(initialDeck)
    expect(run('next', 'next', 'next', 'next', 'next')).toEqual({ slide: 2, step: 0, playing: false })
  })
})
