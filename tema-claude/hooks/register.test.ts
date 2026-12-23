import { expect, mock, test } from 'claude-code/testing'

import { theme } from './look'
import { checkColors } from './make-colors.js'
import { ESCENA } from './escena'

const RUN = {
  command: 'day1',
  origin: { kind: 'composer' },
  presentation: { isFullscreen: false, columns: 80 },
} as const

test('sets the look at start, and off/on is remembered', async ($, on) => {
  const calls: string[] = []
  mock.store(on)
  on('command.register', () => ({ value: { command: 'day1' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('theme.set', (_, e) => {
    calls.push(e.style ? 'styled' : 'plain')

    return { value: { isDrawn: true, requestId: 'theme' } }
  })
  on('theme.clear', () => {
    calls.push('clear')

    return { value: { isDrawn: false, reason: 'cleared' } }
  })
  const start = () => $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  await start()
  await $.command.run({ ...RUN, args: 'off' })
  await start()
  expect(calls).toEqual(['styled', 'clear'])
  await $.command.run({ ...RUN, args: 'on' })
  await start()
  expect(calls).toEqual(['styled', 'clear', 'styled', 'styled'])
})

test('the backdrop draws the map on desktop and mobile', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({
      plugin: 'day1-expediente',
      component: 'Backdrop',
      requestId: 'theme',
      surface,
      props: { scene: 'expediente', plugin: 'day1-expediente', glass: false },
    })
    expect(await ui.find({ type: 'Svg' })).toBeDefined()
    await ui.unmount()
  }
})

test('Desktop paints the colors, and the still scene is short enough', () => {
  expect(checkColors(theme).filter(l => /won't paint|paints nothing/.test(l))).toEqual([])
  expect(ESCENA.length < 110000).toBe(true)
})
