import { BookOpen, FlaskConical, Moon, Presentation, Sun } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTheme } from '../../hooks/useTheme'
import type { ViewMode } from '../../hooks/useViewMode'

const buttonClass = 'inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-border-strong hover:bg-subtle'

interface AppHeaderProps {
  mode: ViewMode
  onToggleMode: () => void
  children?: ReactNode
}

/** Top bar shared by the article and the presentation. */
export function AppHeader({ mode, onToggleMode, children }: AppHeaderProps) {
  const { isDark, toggleDark } = useTheme()

  return (
    <header className="sticky top-0 z-40 border-b border-border-subtle bg-page/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-white shadow-xs dark:text-page">
            <FlaskConical className="h-4 w-4" />
          </div>
          <span className="font-display text-sm font-bold tracking-tight text-ink">
            LWE → QUBO Attack Lab
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button type="button" onClick={toggleDark} aria-label="Toggle color theme" className={buttonClass}>
            {isDark ? (
              <>
                <Sun className="h-3.5 w-3.5 text-noise" />
                <span>Light</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 text-brand" />
                <span>Dark</span>
              </>
            )}
          </button>
          <button type="button" onClick={onToggleMode} className={buttonClass}
            aria-label={mode === 'article' ? 'Switch to presentation mode' : 'Switch to article mode'}>
            {mode === 'article' ? (
              <>
                <Presentation className="h-3.5 w-3.5 text-brand" />
                <span>Presentation</span>
              </>
            ) : (
              <>
                <BookOpen className="h-3.5 w-3.5 text-brand" />
                <span>Article</span>
              </>
            )}
          </button>
        </div>
      </div>
      {children}
    </header>
  )
}
