import { useState } from 'preact/hooks'

export function Photo({ src, alt }: { src: string | null; alt: string }) {
  const [ready, setReady] = useState(false)
  if (!src) return <div class="empty-art" aria-hidden="true">✧</div>
  return (
    <>
      {!ready && <div class="skeleton" />}
      <img src={src} alt={alt} loading="lazy" decoding="async" class={ready ? 'ready' : ''} onLoad={() => setReady(true)} onError={() => setReady(true)} />
    </>
  )
}
