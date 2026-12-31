export interface DeckState {
  slide: number
  /** Position in the current slide's animation. */
  step: number
  playing: boolean
}

export type DeckAction =
  | { type: 'next' | 'previous' | 'toggle' | 'tick' }
  | { type: 'open'; slide: number }
  | { type: 'seek'; step: number }

export const initialDeck: DeckState = { slide: 0, step: 0, playing: false }

/**
 * Deck navigation that works from a two-button clicker. `lastSteps` holds the final animation step
 * of every slide, 0 for a static one.
 *
 * "Next" plays the slide's animation, completes it if it is already playing, and only then moves
 * on. "Previous" rewinds the animation first, then returns to the end of the slide before.
 */
export function deckReducer(lastSteps: readonly number[]) {
  return (state: DeckState, action: DeckAction): DeckState => {
    const { slide, step, playing } = state
    const last = lastSteps[slide]
    switch (action.type) {
      case 'next':
        if (playing) return { slide, step: last, playing: false }
        if (step < last) return { slide, step, playing: true }
        return slide < lastSteps.length - 1 ? { slide: slide + 1, step: 0, playing: false } : state
      case 'previous':
        if (step > 0 || playing) return { slide, step: 0, playing: false }
        return slide > 0 ? { slide: slide - 1, step: lastSteps[slide - 1], playing: false } : state
      case 'toggle':
        if (playing) return { slide, step, playing: false }
        return last > 0 ? { slide, step: step === last ? 0 : step, playing: true } : state
      case 'tick':
        return playing ? { slide, step: Math.min(step + 1, last), playing: step + 1 < last } : state
      case 'open':
        return { slide: Math.min(Math.max(action.slide, 0), lastSteps.length - 1), step: 0, playing: false }
      case 'seek':
        return { slide, step: Math.min(Math.max(action.step, 0), last), playing: false }
    }
  }
}
