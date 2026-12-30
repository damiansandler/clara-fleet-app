/** The films and their first picture, by language and name. They are recorded with scripts/guide/record.mjs. */
export const FILES = import.meta.glob<string>('./films/*/*.{mp4,webp}', { eager: true, query: '?url', import: 'default' })
