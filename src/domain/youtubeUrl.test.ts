import { expect, it } from 'vitest'
import { parseYouTubeId } from './youtubeUrl'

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
