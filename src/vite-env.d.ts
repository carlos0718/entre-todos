/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly AMPLIFY_BACKEND_URL?: string
  readonly AMPLIFY_BACKEND_PUBLISHABLE_KEY?: string
  /** Dirección de la función functions/files. En desarrollo no hace falta: la atiende Vite. */
  readonly VITE_FILES_URL?: string
}
