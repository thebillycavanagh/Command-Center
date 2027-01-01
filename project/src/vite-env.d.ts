/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_AGENT_BACKEND?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
