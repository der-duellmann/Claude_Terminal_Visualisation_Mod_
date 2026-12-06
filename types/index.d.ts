export type Answers = readonly string[]

declare module 'claude-code' {
  interface PluginState {
    'chat-farben': { answers: Answers }
  }
}
