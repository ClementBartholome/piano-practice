import { beforeEach, describe, expect, it, vi } from 'vitest'
import { LoopController } from './loopController'

const section = { id: 'a', name: 'Intro', startSec: 10, endSec: 20 }

describe('LoopController', () => {
  let clock = 0
  const seekTo = vi.fn<(seconds: number) => void>()
  let loop: LoopController

  beforeEach(() => {
    clock = 0
    seekTo.mockReset()
    loop = new LoopController({ seekTo }, () => clock)
    loop.section = section
  })

  it("reprend avant le début de la section, avec l'élan", () => {
    loop.tick(19.9)
    expect(seekTo).not.toHaveBeenCalled()
    loop.tick(20)
    expect(seekTo).toHaveBeenCalledExactlyOnceWith(8)
  })

  it('ne remonte jamais avant le début de la vidéo', () => {
    loop.section = { ...section, startSec: 1 }
    loop.replay()
    expect(seekTo).toHaveBeenCalledWith(0)
  })

  it('ne relance pas de saut tant que le lecteur annonce encore l’ancienne position', () => {
    loop.tick(20)
    clock = 50
    loop.tick(20.05)
    clock = 100
    loop.tick(20.1)
    expect(seekTo).toHaveBeenCalledTimes(1)
  })

  it('réessaie si le saut n’a pas abouti', () => {
    loop.tick(20)
    clock = 1600
    loop.tick(21.6)
    expect(seekTo).toHaveBeenCalledTimes(2)
  })

  it('boucle plusieurs fois de suite', () => {
    loop.tick(20)
    loop.tick(8)
    loop.tick(20)
    expect(seekTo).toHaveBeenCalledTimes(2)
  })

  it('laisse la vidéo continuer quand la boucle est désactivée', () => {
    loop.enabled = false
    loop.tick(25)
    expect(seekTo).not.toHaveBeenCalled()
  })

  it("considère l'élan comme faisant partie de la boucle", () => {
    expect(loop.contains(8)).toBe(true)
    expect(loop.contains(7.9)).toBe(false)
    expect(loop.contains(20)).toBe(false)
  })
})
