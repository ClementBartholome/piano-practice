import { beforeEach, describe, expect, it, vi } from 'vitest'
import { LoopController } from './loopController'

describe('LoopController', () => {
  let clock = 0
  const seekTo = vi.fn<(seconds: number) => void>()
  const onTurn = vi.fn<() => void>()
  let loop: LoopController

  beforeEach(() => {
    clock = 0
    seekTo.mockReset()
    onTurn.mockReset()
    loop = new LoopController({ seekTo }, onTurn, () => clock)
    loop.range = { startSec: 10, endSec: 20 }
  })

  it("reprend avant le début, avec l'élan, et compte un tour", () => {
    loop.tick(19.9)
    expect(seekTo).not.toHaveBeenCalled()
    loop.tick(20)
    expect(seekTo).toHaveBeenCalledExactlyOnceWith(8)
    expect(onTurn).toHaveBeenCalledTimes(1)
  })

  it('ne remonte jamais avant le début de la vidéo', () => {
    loop.range = { startSec: 1, endSec: 20 }
    loop.replay()
    expect(seekTo).toHaveBeenCalledWith(0)
  })

  it('ne compte pas de tour quand on rejoue à la main', () => {
    loop.replay()
    expect(onTurn).not.toHaveBeenCalled()
  })

  it('ne relance pas de saut tant que le lecteur annonce encore l’ancienne position', () => {
    loop.tick(20)
    clock = 50
    loop.tick(20.05)
    expect(seekTo).toHaveBeenCalledTimes(1)
  })

  it('réessaie si le saut n’a pas abouti, sans compter un tour de plus', () => {
    loop.tick(20)
    clock = 1600
    loop.tick(21.6)
    expect(seekTo).toHaveBeenCalledTimes(2)
    expect(onTurn).toHaveBeenCalledTimes(1)
  })

  it('boucle plusieurs fois de suite', () => {
    loop.tick(20)
    loop.tick(8)
    loop.tick(20)
    expect(onTurn).toHaveBeenCalledTimes(2)
  })

  it('laisse la vidéo continuer sans passage défini', () => {
    loop.range = null
    loop.tick(25)
    expect(seekTo).not.toHaveBeenCalled()
  })

  it.each([
    ['recule', 17, -5, 12],
    ["recule jusqu'à l'élan, pas plus", 10, -5, 8],
    ['avance', 12, 5, 17],
    ['repart au début si on dépasse la fin', 17, 5, 8],
  ])('skip : %s', (_, from, delta, expected) => {
    loop.skip(from, delta)
    expect(seekTo).toHaveBeenCalledExactlyOnceWith(expected)
    expect(onTurn).not.toHaveBeenCalled()
  })
})
