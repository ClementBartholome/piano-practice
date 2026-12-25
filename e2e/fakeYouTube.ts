import type { BrowserContext } from '@playwright/test'

/** Position avant le saut, position demandée. */
export type Seek = [from: number, to: number]

declare global {
  interface Window {
    /** Sauts demandés au faux lecteur, dans l'ordre. */
    seeks: Seek[]
  }
}

interface FakeOptions {
  playerVars: { start: number }
  events: { onReady(): void; onStateChange(event: { data: number }): void }
}

/** Remplace l'API de YouTube, qui bloque les navigateurs hébergés dans le cloud. Sérialisée : ne dépend de rien d'autre. */
function install() {
  const target = window as unknown as { YT: unknown; onYouTubeIframeAPIReady(): void }
  window.seeks = []
  target.YT = {
    Player: function (this: object, element: HTMLElement, options: FakeOptions) {
      const frame = document.createElement('iframe')
      element.replaceWith(frame)
      let position = options.playerVars.start
      let isPlaying = false
      let rate = 1
      let last = performance.now()
      const advance = () => {
        const now = performance.now()
        if (isPlaying) position += ((now - last) / 1000) * rate
        last = now
      }
      const setPlaying = (value: boolean) => {
        advance()
        isPlaying = value
        options.events.onStateChange({ data: value ? 1 : 2 })
      }
      Object.assign(this, {
        playVideo: () => setPlaying(true),
        pauseVideo: () => setPlaying(false),
        seekTo(seconds: number) {
          advance()
          window.seeks.push([position, seconds])
          position = seconds
          if (!isPlaying) setPlaying(true) // comme le vrai avant la première lecture
        },
        getCurrentTime() {
          advance()
          return position
        },
        getDuration: () => 200,
        getAvailablePlaybackRates: () => [0.5, 0.75, 1],
        setPlaybackRate(value: number) {
          advance()
          rate = value
        },
        getVideoData: () => ({ title: 'Comptine - Piano', author: 'Chaîne' }),
        destroy: () => frame.remove(),
      })
      setTimeout(() => options.events.onReady(), 50)
    },
  }
  target.onYouTubeIframeAPIReady()
}

export async function fakeYouTube(context: BrowserContext): Promise<void> {
  await context.route('**/iframe_api', (route) =>
    route.fulfill({ contentType: 'text/javascript', body: `(${install.toString()})()` }),
  )
}
