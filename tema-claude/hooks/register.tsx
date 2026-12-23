import type { EngineInterface, Register } from 'claude-code'

import { ESCENA } from './escena'
import { LOOK, NOMBRE_ESCENA, STYLE } from './look'

const PLUGIN = 'day1-expediente'
const COMANDO = 'day1'
const APAGADO = 'isOff'

const mostrar = async ($: EngineInterface) => {
  try {
    return await $.theme.set({ ...LOOK, style: STYLE })
  } catch (error) {
    // Una versión que no acepta `style` conserva el mapa y los colores.
    $.ui.log(String(error))

    return await $.theme.set(LOOK)
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: COMANDO,
      description: 'Activa o desactiva el tema Expediente DAY1 (on / off)',
    })

    if ((await $.store.get(APAGADO)) !== true) {
      await mostrar($)
    }

    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }

    if (e.props.plugin !== PLUGIN || e.props.scene !== NOMBRE_ESCENA) {
      return next(e)
    }

    const { Svg } = $.ui.resolve(e)

    return (
      <Svg
        source={ESCENA}
        alt="Mapa de operaciones de DAY1Robotics: México, sus corrientes marinas y el robot Kaax"
        isInteractive
      />
    )
  })

  on('command.run', { command: COMANDO }, async ($, e) => {
    const arg = e.args.trim().toLowerCase()

    if (arg === 'off') {
      await $.store.set(APAGADO, true)
      await $.theme.clear()

      return { text: `Expediente DAY1 archivado. Para reabrirlo: /${COMANDO} on` }
    }

    if (arg === 'on') {
      await $.store.set(APAGADO, false)
      const set = await mostrar($)

      return {
        text: set.isDrawn
          ? 'Expediente DAY1 abierto.'
          : `Expediente DAY1 activado, pero aquí no se dibuja: ${set.reason}`,
      }
    }

    return { text: `Uso: /${COMANDO} on | off` }
  })
}
