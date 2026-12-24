import type { PlaybackState, VideoPlayer } from '../domain/videoPlayer'

// Sous-ensemble de l'API IFrame de YouTube utilisé ici.
// https://developers.google.com/youtube/iframe_api_reference
interface YTPlayer {
  playVideo(): void
  pauseVideo(): void
  seekTo(seconds: number, allowSeekAhead: boolean): void
  getCurrentTime(): number
  getDuration(): number
  getAvailablePlaybackRates(): number[]
  setPlaybackRate(rate: number): void
  getVideoData?(): { title?: string; author?: string }
  destroy(): void
}

interface YTNamespace {
  Player: new (
    element: HTMLElement,
    options: {
      videoId: string
      width: string
      height: string
      playerVars: Record<string, string | number>
      events: {
        onReady: () => void
        onStateChange: (event: { data: number }) => void
        onError: (event: { data: number }) => void
      }
    },
  ) => YTPlayer
}

declare global {
  interface Window {
    YT?: YTNamespace
    onYouTubeIframeAPIReady?: () => void
  }
}

const LOAD_TIMEOUT_MS = 20_000

const STATES: Record<number, PlaybackState> = {
  [-1]: 'idle',
  0: 'ended',
  1: 'playing',
  2: 'paused',
  3: 'buffering',
  5: 'idle',
}

// YouTube renvoie le même code si l'auteur interdit l'intégration ou s'il bloque la connexion (anti-robot).
const EMBED_FORBIDDEN =
  "YouTube refuse de lire cette vidéo ici. Si les autres marchent, son auteur bloque sûrement l'intégration."
const ERRORS: Record<number, string> = {
  2: "L'identifiant de la vidéo n'est pas valide.",
  5: 'Le lecteur YouTube a rencontré une erreur. Recharge la page.',
  100: 'Cette vidéo est introuvable ou privée.',
  101: EMBED_FORBIDDEN,
  150: EMBED_FORBIDDEN,
  153: "YouTube n'a pas pu identifier la page. Ouvre l'app par son adresse http, pas comme un fichier.",
}

let apiPromise: Promise<YTNamespace> | null = null

function loadApi(): Promise<YTNamespace> {
  apiPromise ??= new Promise<YTNamespace>((resolve, reject) => {
    if (window.YT?.Player) return resolve(window.YT)
    window.onYouTubeIframeAPIReady = () => resolve(window.YT!)
    const script = document.createElement('script')
    script.src = 'https://www.youtube.com/iframe_api'
    script.onerror = () => {
      script.remove()
      apiPromise = null // permet de réessayer
      reject(new Error('YouTube est injoignable. Vérifie ta connexion.'))
    }
    document.head.append(script)
  })
  return apiPromise
}

export interface PlayerEvents {
  onStateChange(state: PlaybackState): void
  onError(message: string): void
}

export async function createYouTubePlayer(
  container: HTMLElement,
  videoId: string,
  events: PlayerEvents,
  options: { startSec?: number; controls?: boolean } = {},
): Promise<VideoPlayer> {
  const api = await loadApi()

  // YouTube remplace l'élément qu'on lui donne : on lui en crée un hors du DOM géré par Vue.
  const target = document.createElement('div')
  container.replaceChildren(target)

  const player = await new Promise<YTPlayer>((resolve, reject) => {
    const timeout = setTimeout(
      () => reject(new Error('Le lecteur YouTube met trop de temps à répondre. Recharge la page.')),
      LOAD_TIMEOUT_MS,
    )
    const instance = new api.Player(target, {
      videoId,
      width: '100%',
      height: '100%',
      playerVars: {
        // Sinon, la barre YouTube masquerait le clavier de la vidéo.
        controls: options.controls ? 1 : 0,
        start: Math.floor(options.startSec ?? 0),
        fs: 0,
        playsinline: 1,
        rel: 0,
        disablekb: 1,
        origin: window.location.origin,
      },
      events: {
        onReady: () => {
          clearTimeout(timeout)
          resolve(instance)
        },
        onStateChange: ({ data }) => events.onStateChange(STATES[data] ?? 'idle'),
        onError: ({ data }) =>
          events.onError(ERRORS[data] ?? `YouTube a renvoyé une erreur (code ${data}).`),
      },
    })
  })

  return {
    play: () => player.playVideo(),
    pause: () => player.pauseVideo(),
    seekTo: (seconds) => player.seekTo(seconds, true),
    getCurrentTime: () => player.getCurrentTime() ?? 0,
    getDuration: () => player.getDuration() ?? 0,
    getTitle: () => player.getVideoData?.().title ?? '',
    getChannel: () => player.getVideoData?.().author ?? '',
    getAvailableRates: () => player.getAvailablePlaybackRates(),
    setRate: (rate) => player.setPlaybackRate(rate),
    destroy: () => player.destroy(),
  }
}
