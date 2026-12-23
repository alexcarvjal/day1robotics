import type { ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'

export const NOMBRE_ESCENA = 'expediente'

const TINTA = '#0a0b0b'
const PAPEL = '#f2efe8'
const ACENTO = '#3fc8ba'

export const { theme, problems } = makeColors({
  label: 'Expediente DAY1',
  // La sala de operaciones siempre está a oscuras: no hay versión clara.
  only: 'dark',
  dark: {
    gray: {
      anchors: {
        'surface-0': TINTA,
        'surface-1': '#101313',
        'surface-2': '#141818',
        'surface-3': '#191e1d',
        'text-primary': PAPEL,
        'text-secondary': '#cdccc5',
        'text-muted': '#a4a8a5',
      },
    },
    roles: { accent: ACENTO, danger: '#ff6f61', success: '#86cf7a', warning: '#e8b750', pro: '#b8a4e8' },
    git: { added: '#86cf7a', removed: '#ff6f61', modified: '#e8b750' },
  },
})

export const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: NOMBRE_ESCENA, glass: { blur: 2, tint: TINTA, opacity: 0.72 } },
}

export const STYLE: ThemeSetArgs['style'] = {
  // Tu mensaje: una ficha de papel con la esquina cortada.
  UserMessage: {
    color: '#0a0b0b',
    backgroundColor: PAPEL,
    paddingX: 18,
    paddingY: 11,
    fill: {
      vector: {
        viewBox: 48,
        slice: 16,
        paths: [{ d: 'M0 0H36L48 12V48H0Z', color: PAPEL }],
      },
    },
  },
  // La respuesta: placa casi opaca, para que el mapa nunca compita con el texto.
  AssistantMessage: {
    color: PAPEL,
    backgroundColor: '#0d1010f0',
    borderColor: '#2b3130',
    borderWidth: 1,
    radius: 2,
    paddingX: 18,
    paddingY: 13,
  },
  ToolUse: { color: '#cdccc5', backgroundColor: '#0d1010f0', radius: 2, paddingX: 8 },
}
