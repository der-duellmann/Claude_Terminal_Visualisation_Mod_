import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { Answers } from '../types'

// Final answers of finished main-loop turns (trimmed), newest last.
const answers = atom({ plugin: 'chat-farben', key: 'answers' } as const, [] as Answers)
const KEEP = 300

const isFinal = (text: string, list: Answers) => {
  const t = text.trim()
  if (t === '') return false
  return list.some(a => a === t || (t.length > 40 && a.includes(t)))
}

export const register: Register = on => {
  // Remember each finished turn's final answer, so its block draws as an answer.
  on('turn.complete', async ($, e, next) => {
    const answer = e.answer.trim()
    if (e.agentId === undefined && answer !== '') {
      await update($, answers, list => [...(list ?? []), answer].slice(-KEEP))
    }
    return next(e)
  })

  // Your own prompts: a magenta framed box.
  on('ui.render', { component: 'UserMessage' }, async ($, e, next) => {
    const kind = e.props.origin.kind
    if (e.surface !== 'terminal' || (kind !== 'composer' && kind !== 'bridge')) {
      return next(e)
    }
    const { Box, Text } = $.ui.resolve(e)
    return (
      <Box borderStyle="round" borderColor="permission" paddingX={1} flexDirection="column">
        <Text color="permission" bold>Du</Text>
        <Text bold>{e.props.text}</Text>
      </Box>
    )
  })

  // Claude: final answers framed in green, status messages in between dim and italic.
  on('ui.render', { component: 'AssistantMessage' }, async ($, e, next) => {
    if (e.surface !== 'terminal') {
      return next(e)
    }
    const { Box, Text } = $.ui.resolve(e)
    const list = await read($, answers)

    if (isFinal(e.props.text, list ?? [])) {
      return (
        <Box borderStyle="round" borderColor="success" paddingX={1} flexDirection="column">
          <Text color="success" bold>Antwort</Text>
          {await next(e)}
        </Box>
      )
    }

    return (
      <Box paddingLeft={2}>
        <Text dimColor italic>· {e.props.text.trim()}</Text>
      </Box>
    )
  })
}
