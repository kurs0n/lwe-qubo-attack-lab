import { useEffect, useRef, useState } from 'react'
import * as web from '@typegpu/kit/web'
import type { Board, PathSegment } from './annealing-landscape'
import { createScene, type ScenePalette, type SceneStep } from './annealing-scene'

const supportsWebGPU = typeof navigator !== 'undefined' && 'gpu' in navigator

function readPalette(): ScenePalette {
  const style = getComputedStyle(document.documentElement)
  const rgb = (name: string) => {
    const hex = style.getPropertyValue(name).trim().slice(1)
    return [0, 2, 4].map(at => parseInt(hex.slice(at, at + 2), 16) / 255) as [number, number, number]
  }
  return {
    low: rgb('--qubo-negative'),
    high: rgb('--qubo-positive'),
    surface: rgb('--bg-surface'),
    ink: rgb('--ink-primary'),
    brand: rgb('--accent-brand'),
    optimal: rgb('--optimal-accent'),
  }
}

function hostLandscape(
  canvas: HTMLCanvasElement,
  board: Board,
  distance: number,
  labels: { current: HTMLElement; minimum: HTMLElement },
  onError: (error: unknown) => void,
) {
  const at = [0, 0, 0]
  const options = {
    landscape: board,
    palette: readPalette(),
    distance,
    reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
  }
  return web.host(createScene, options, {
    canvas,
    alphaMode: 'premultiplied',
    onError,
    onFrame: ({ scene }) => {
      for (const [label, point] of [[labels.current, scene.current], [labels.minimum, scene.pinTop]] as const) {
        label.hidden = !scene.view.projectAt(point, at)
        label.style.left = `${at[0] * 100}%`
        label.style.top = `${at[1] * 100}%`
      }
    },
  })
}

interface LandscapeCanvasProps {
  board: Board
  segments: readonly PathSegment[]
  step: SceneStep
  rotation: number
  /** Camera distance; it stays fixed while the view turns. */
  distance?: number
  label: string
  description: string
}

/** The WebGPU energy landscape with labels for the current state and the global minimum. */
export function LandscapeCanvas({ board, segments, step, rotation, distance = 14, label, description }: LandscapeCanvasProps) {
  const [error, setError] = useState<string | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const currentLabelRef = useRef<HTMLSpanElement>(null)
  const minimumLabelRef = useRef<HTMLSpanElement>(null)
  const hostedRef = useRef<ReturnType<typeof hostLandscape> | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const current = currentLabelRef.current
    const minimum = minimumLabelRef.current
    if (!canvas || !current || !minimum) return
    const hosted = hostLandscape(canvas, board, distance, { current, minimum }, cause => setError(String(cause)))
    const visibility = new IntersectionObserver(([entry]) => (entry.isIntersecting ? hosted.resume() : hosted.pause()))
    const theme = new MutationObserver(() => hosted.send(({ scene }) => scene.setPalette(readPalette())))
    visibility.observe(canvas)
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    hostedRef.current = hosted
    return () => {
      visibility.disconnect()
      theme.disconnect()
      hosted.destroy()
      hostedRef.current = null
    }
  }, [board, distance])

  useEffect(() => {
    hostedRef.current?.send(({ scene }) => scene.showRun(segments))
  }, [segments])

  useEffect(() => {
    hostedRef.current?.send(({ scene }) => scene.showStep(step))
  }, [step])

  useEffect(() => {
    hostedRef.current?.send(({ scene }) => scene.setYaw((rotation * Math.PI) / 180))
  }, [rotation])

  return (
    <div className="annealing-view">
      {supportsWebGPU && !error ? (
        <>
          <canvas ref={canvasRef} aria-label={description} role="img" />
          <span ref={currentLabelRef} className="annealing-label border-brand-border text-brand" hidden aria-hidden="true">
            {label}
          </span>
          <span ref={minimumLabelRef} className="annealing-label border-optimal-border text-optimal" hidden aria-hidden="true">
            global min
          </span>
        </>
      ) : (
        <p className="annealing-fallback">{error ?? 'The 3D landscape needs a browser with WebGPU, such as Chrome, Edge or Safari 26.'}</p>
      )}
    </div>
  )
}
