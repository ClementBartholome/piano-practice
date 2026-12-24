import { describe, expect, it } from 'vitest'
import { parseYouTubeId, readSharedLink } from './youtubeUrl'

it.each([
  'https://youtu.be/43Qx8wuQh-Y?is=J5lr-zUqxgwwcIyn',
  'https://www.youtube.com/watch?v=43Qx8wuQh-Y&t=42s',
  'https://m.youtube.com/watch?app=desktop&v=43Qx8wuQh-Y',
  'https://www.youtube.com/shorts/43Qx8wuQh-Y',
  'youtu.be/43Qx8wuQh-Y',
  '  43Qx8wuQh-Y ',
])('reconnaît %s', (input) => expect(parseYouTubeId(input)).toBe('43Qx8wuQh-Y'))

it.each(['', 'coucou', 'https://vimeo.com/123456789', 'https://youtube.com/@vanerien', 'https://evil.com/?v=43Qx8wuQh-Y'])(
  'rejette « %s »',
  (input) => expect(parseYouTubeId(input)).toBeNull(),
)

describe('readSharedLink', () => {
  const share = (params: Record<string, string>) => readSharedLink(`?${new URLSearchParams(params)}`)
  const link = 'https://youtu.be/DOCJWYCdtU4?si=abc'
  it.each([
    ['lien seul', { text: link }, link],
    ['lien dans un texte', { title: 'To Zanarkand', text: `Impressions : regarde ${link}\nsur YouTube` }, link],
    ['lien dans url', { url: link, text: 'To Zanarkand' }, link],
    ['autre lien avant', { text: `https://example.com ${link}` }, link],
    ['aucune vidéo', { text: 'https://example.com/a' }, 'https://example.com/a'],
    ['mot de 11 lettres', { text: 'impressions' }, 'impressions'],
  ])('%s', (_label, params, expected) => expect(share(params as Record<string, string>)).toBe(expected))
  it.each(['', '?', '?text=', '?autre=1'])('rien de partagé : « %s »', (search) => expect(readSharedLink(search)).toBeNull())
})
