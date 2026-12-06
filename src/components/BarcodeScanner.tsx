import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { BarcodeDetector, prepareZXingModule } from 'barcode-detector/ponyfill'
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url'
import { X } from 'lucide-react'

// iPhone Safari has no built-in BarcodeDetector, so this uses the zxing-cpp WebAssembly
// reader. Serve the .wasm from this site (not the library's default CDN) so it's precached
// with the app and scanning a book to check the library works offline.
prepareZXingModule({
  overrides: { locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? wasmUrl : prefix + path) },
  fireImmediately: true,
})

/** Book barcodes are EAN-13 starting 978/979; this skips the small price add-on beside them. */
const ISBN_BARCODE = /^97[89]\d{10}$/

interface BarcodeScannerProps {
  onDetected: (isbn: string) => void
  onClose: () => void
}

/**
 * Full-screen rear camera that reads a book's ISBN barcode. Calls onDetected once, after the
 * same ISBN is read twice in a row (guards against a misread frame). Lazy-load this component.
 */
export default function BarcodeScanner({ onDetected, onClose }: BarcodeScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [state, setState] = useState<'starting' | 'scanning' | { error: string }>('starting')
  const detected = useEffectEvent((isbn: string) => onDetected(isbn))

  useEffect(() => {
    let stopped = false
    let stream: MediaStream | null = null
    let timer: ReturnType<typeof setTimeout> | undefined

    ;(async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setState({ error: "This browser can't use the camera here." })
        return
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
        })
      } catch (err) {
        const denied = err instanceof DOMException && err.name === 'NotAllowedError'
        setState({
          error: denied
            ? 'Camera access is off. On iPhone: Settings → Apps → Safari → Camera → Allow, then try again.'
            : 'No camera found.',
        })
        return
      }
      const video = videoRef.current
      if (stopped || !video) return
      video.srcObject = stream
      await video.play().catch(() => {})
      setState('scanning')

      const detector = new BarcodeDetector({ formats: ['ean_13'] })
      let last = ''
      const tick = async () => {
        if (stopped) return
        if (video.readyState >= 2) {
          try {
            const codes = await detector.detect(video)
            const isbn = codes.map((c) => c.rawValue).find((v) => ISBN_BARCODE.test(v))
            if (isbn && isbn === last) {
              stopped = true
              navigator.vibrate?.(50)
              detected(isbn)
              return
            }
            last = isbn ?? ''
          } catch {
            // A frame that can't be read; keep going.
          }
        }
        if (!stopped) timer = setTimeout(tick, 100)
      }
      tick()
    })()

    return () => {
      stopped = true
      clearTimeout(timer)
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [])

  return (
    <div role="dialog" aria-modal="true" aria-label="Scan barcode" className="fixed inset-0 z-50 bg-black text-white">
      <video ref={videoRef} playsInline muted autoPlay className="absolute inset-0 size-full object-cover" />

      {/* Aiming box; the shadow dims everything around it. */}
      {state === 'scanning' && (
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-36 w-[min(80vw,22rem)] -translate-x-1/2 -translate-y-1/2 rounded-xl border-2 border-white/90 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]">
          <div className="absolute inset-x-3 top-1/2 h-0.5 -translate-y-1/2 bg-red-500/80" />
        </div>
      )}

      <div className="absolute inset-x-0 top-0 flex items-center gap-2 px-3 pt-[calc(env(safe-area-inset-top)+0.5rem)]">
        <button
          type="button"
          aria-label="Close scanner"
          onClick={onClose}
          className="grid size-11 place-items-center rounded-full bg-black/50 active:bg-black/70"
        >
          <X className="size-6" />
        </button>
      </div>

      <p className="absolute inset-x-0 bottom-0 px-6 pb-[calc(env(safe-area-inset-bottom)+2rem)] text-center text-base font-medium drop-shadow">
        {state === 'starting' && 'Starting camera…'}
        {state === 'scanning' && 'Point at the barcode on the back of the book'}
        {typeof state === 'object' && state.error}
      </p>
    </div>
  )
}
