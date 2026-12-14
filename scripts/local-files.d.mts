import type { IncomingMessage, ServerResponse } from 'node:http'

interface LocalEnv { AMPLIFY_BACKEND_URL: string; AMPLIFY_BACKEND_PUBLISHABLE_KEY: string }
export function localFiles(env: LocalEnv, root?: string): (request: IncomingMessage, response: ServerResponse, next: () => void) => Promise<unknown>
