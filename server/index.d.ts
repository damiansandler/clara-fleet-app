import type { Server } from 'node:http'
export function createApp(options: { dir: string; password?: string; measure?: { key?: string; to?: string } }): Server
