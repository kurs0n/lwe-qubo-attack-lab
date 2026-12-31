import { motion, useScroll, useSpring } from 'motion/react'
import type { ReactNode } from 'react'
import { AppHeader } from './AppHeader'

interface ArticleLayoutProps {
  children: ReactNode
  onToggleMode: () => void
}

/**
 * Single-page scrolling editorial shell for the LWE -> QUBO interactive article
 * and bottom Attack Lab workbench.
 */
export function ArticleLayout({ children, onToggleMode }: ArticleLayoutProps) {
  const { scrollYProgress } = useScroll()
  const readingProgress = useSpring(scrollYProgress, {
    stiffness: 260,
    damping: 32,
    restDelta: 0.001,
  })

  return (
    <div className="min-h-screen bg-page text-ink">
      <AppHeader mode="article" onToggleMode={onToggleMode}>
        {/* Subtle editorial reading progress bar */}
        <motion.div
          style={{ scaleX: readingProgress }}
          className="h-[2px] origin-left bg-brand"
        />
      </AppHeader>

      <main className="mx-auto max-w-5xl px-4 pb-24 pt-14 sm:px-6 sm:pt-20">
        {children}
      </main>
    </div>
  )
}
