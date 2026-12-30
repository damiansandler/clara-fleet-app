/** The last address of each list, with its filters, so that a page goes back to it as it was. */
const last: Record<string, string> = {}
export const rememberList = (path: string) => {
  last[path.split('?')[0]] = path
}
export const listPath = (path: string) => last[path] ?? path
