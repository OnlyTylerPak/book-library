import { useState } from 'react'
import { coverUrl } from '@/lib/supabase'
import { cn } from '@/lib/utils'

interface CoverImageProps {
  title: string
  coverPath: string | null
  className?: string
  /** Placeholder letter size; defaults suit the 48 × 72 thumbnail. */
  letterClassName?: string
  /** Placeholder shows the whole title (for big covers on the shelf) instead of its first letter. */
  titlePlaceholder?: boolean
}

/** Book cover at 2:3, or a gray placeholder with the title's first letter when there is none (or it fails to load). */
export function CoverImage({ title, coverPath, className, letterClassName, titlePlaceholder }: CoverImageProps) {
  const src = coverUrl(coverPath)
  const [failedSrc, setFailedSrc] = useState<string | null>(null)

  if (!src || failedSrc === src) {
    return (
      <div
        aria-hidden
        className={cn(
          'grid aspect-[2/3] place-items-center rounded-sm bg-muted font-semibold text-muted-foreground',
          className,
        )}
      >
        {titlePlaceholder ? (
          <span className="line-clamp-5 px-1.5 text-center text-xs leading-tight">{title}</span>
        ) : (
          <span className={cn('text-xl', letterClassName)}>{title.trim().charAt(0).toUpperCase()}</span>
        )}
      </div>
    )
  }

  return (
    <img
      src={src}
      // Supabase allows CORS; requesting covers that way lets the service worker cache them as
      // normal responses (opaque ones count ~7 MB each against storage quota in Chrome).
      crossOrigin={src.includes('.supabase.co/') ? 'anonymous' : undefined}
      alt=""
      loading="lazy"
      decoding="async"
      onError={() => setFailedSrc(src)}
      className={cn('aspect-[2/3] rounded-sm bg-muted object-cover shadow-sm', className)}
    />
  )
}
