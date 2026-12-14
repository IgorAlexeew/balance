import type { ComponentProps } from 'react'
import { Link } from 'react-router'
import { useMediaQuery } from '@/shared/lib/use-media-query'
import { captureMotion } from '@/shared/lib/motion'

/** In reduced motion skip the capture of the previous page altogether. */
export function PageLink(props: ComponentProps<typeof Link>) {
  const turn = useMediaQuery(captureMotion)
  return <Link {...props} viewTransition={turn} />
}
