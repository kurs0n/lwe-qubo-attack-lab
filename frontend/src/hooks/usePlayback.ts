import { useEffect, useState } from 'react'

const PLAYBACK_MS = 100

/** Step index with play/pause that advances every {@link PLAYBACK_MS} and stops at the last step. */
export function usePlayback(last: number) {
  const [stepIndex, setStepIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const isPlaying = playing && stepIndex < last

  useEffect(() => {
    if (!isPlaying) return
    const timer = setInterval(() => setStepIndex(index => Math.min(index + 1, last)), PLAYBACK_MS)
    return () => clearInterval(timer)
  }, [isPlaying, last])

  const goTo = (index: number) => {
    setPlaying(false)
    setStepIndex(index)
  }
  const toggle = () => {
    if (!isPlaying && stepIndex === last) setStepIndex(0)
    setPlaying(!isPlaying)
  }
  return { stepIndex, isPlaying, goTo, toggle }
}
