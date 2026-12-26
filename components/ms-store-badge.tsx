'use client'

import { useEffect, useState } from 'react'

const BADGE_SCRIPT_URL = 'https://get.microsoft.com/badge/ms-store-badge.bundled.js'

function isInsideDesktopApp(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return true

  const ua = navigator.userAgent || ''
  const nav = navigator as Navigator & { standalone?: boolean }
  const win = window as Window & { electron?: unknown }

  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: window-controls-overlay)').matches ||
    nav.standalone === true
  const isElectron = /Electron/i.test(ua) || Boolean(win.electron)
  const isWindowsStoreApp = /PreptioApp|WWAHost|MSAppHost|ms-appx/i.test(ua)

  return isStandalone || isElectron || isWindowsStoreApp
}

function shouldShowBadge(): boolean {
  if (isInsideDesktopApp()) return false

  const ua = navigator.userAgent || ''
  const isMobile = /Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua)
  const isDesktopChrome =
    !isMobile && /Chrome|Chromium|Edg\//i.test(ua) && !/Firefox|FxiOS/i.test(ua)

  return isMobile || isDesktopChrome
}

/**
 * Official Microsoft Store badge for the Preptio Windows app.
 * Only shown to mobile browsers and desktop Chrome/Chromium browsers;
 * hidden when Preptio is already running inside the installed desktop app.
 */
export function MsStoreBadge() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (!shouldShowBadge()) return

    setVisible(true)

    if (!document.querySelector(`script[src="${BADGE_SCRIPT_URL}"]`)) {
      const script = document.createElement('script')
      script.type = 'module'
      script.src = BADGE_SCRIPT_URL
      script.async = true
      script.dataset.msStoreBadge = '1'
      document.head.appendChild(script)
    }
  }, [])

  if (!visible) return null

  return (
    <div
      className="fixed bottom-3 left-3 z-40 origin-bottom-left scale-[0.85] sm:bottom-4 sm:left-4 sm:scale-90"
      aria-label="Get Preptio for Windows from the Microsoft Store"
    >
      <ms-store-badge
        productid="9NXTLW6G5FVT"
        window-mode="full"
        theme="auto"
        size="medium"
        language="en-pk"
        animation="on"
      />
    </div>
  )
}
