'use client'

import { RefreshRouteOnSave } from '@payloadcms/live-preview-react'
import { useRouter } from 'next/navigation'
import { useSyncExternalStore } from 'react'

import { Draft } from '@/ds/templates/Draft'
import type { Dictionary } from '@/i18n/en'

// Payload's listener: after each save the server draws the page anew, and the browser changes what differs.
function Live() {
  const { refresh } = useRouter()
  return <RefreshRouteOnSave refresh={refresh} serverURL={location.origin} />
}

const never = () => () => {}

// Beside the fields the panel itself says that this is a draft, and a line would cover the page.
export default function Editor({ words }: { words: Dictionary['draft'] }) {
  const inBrowser = useSyncExternalStore(
    never,
    () => true,
    () => false,
  )
  if (!inBrowser) return null
  const inPanel = window.parent !== window
  return (
    <>
      {!inPanel && <Draft words={words} />}
      {(inPanel || window.opener) && <Live />}
    </>
  )
}
