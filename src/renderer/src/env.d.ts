/// <reference types="vite/client" />

import type { DramaApi } from '@shared/ipc-contract'

declare global {
  interface Window {
    api: DramaApi
  }
}

export {}
