import type { ComponentPropsWithoutRef, ReactNode } from 'react'
import { cn } from '../../lib/cn'

export function ArticleParagraph({ className, ...props }: ComponentPropsWithoutRef<'p'>) {
  return <p className={cn('article-prose', className)} {...props} />
}

export function Highlight({ children }: { children: ReactNode }) {
  return <span className="article-highlight">{children}</span>
}
