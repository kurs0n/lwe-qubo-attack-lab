import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { FIGURE_REVEAL } from '../../design/motion'
import { cn } from '../../lib/cn'

interface FigureFrameProps {
  title: string
  badge?: string
  caption?: ReactNode
  toolbar?: ReactNode
  children: ReactNode
  className?: string
}

/**
 * Editorial breakout figure container modeled after ngrok's interactive essays.
 */
export function FigureFrame({
  title,
  badge,
  caption,
  toolbar,
  children,
  className,
}: FigureFrameProps) {
  return (
    <motion.figure
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '-40px' }}
      variants={FIGURE_REVEAL}
      className={cn('my-10 w-full', className)}
    >
      <div className="overflow-hidden rounded-2xl border border-border-subtle bg-surface">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-sm font-semibold text-ink">
              {title}
            </span>
            {badge && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-2.5 py-0.5 font-mono text-[11px] font-medium text-brand">
                <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                {badge}
              </span>
            )}
          </div>
          {toolbar && <div className="flex items-center gap-2">{toolbar}</div>}
        </div>

        <div className="p-5 sm:p-7">{children}</div>
      </div>

      {caption && (
        <figcaption className="mt-3 px-1 text-sm leading-relaxed text-ink-muted">
          {caption}
        </figcaption>
      )}
    </motion.figure>
  )
}
