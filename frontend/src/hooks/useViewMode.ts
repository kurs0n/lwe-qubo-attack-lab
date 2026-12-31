import { useState } from 'react'

export type ViewMode = 'article' | 'presentation'

const MODE_PARAM = 'mode'

function readInitialMode(): ViewMode {
  return new URLSearchParams(window.location.search).get(MODE_PARAM) === 'presentation' ? 'presentation' : 'article'
}

/** Article or presentation, mirrored in the URL so a reload or a shared link keeps the mode. */
export function useViewMode() {
  const [mode, setMode] = useState<ViewMode>(readInitialMode)

  const toggleMode = () => {
    const next = mode === 'article' ? 'presentation' : 'article'
    const url = new URL(window.location.href)
    if (next === 'presentation') url.searchParams.set(MODE_PARAM, next)
    else url.searchParams.delete(MODE_PARAM)
    url.hash = ''
    window.history.replaceState(null, '', url)
    setMode(next)
  }

  return { mode, toggleMode }
}
