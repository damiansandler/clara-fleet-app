/** Looks for text without minding accents, capitals, spaces or dashes: "ana e" finds "Ana Esteves". */
export const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f\s\-.]/g, '').toLowerCase()

export const matches = (text: string, ...fields: (string | undefined)[]) => {
  const wanted = plain(text)
  return !wanted || fields.some((f) => f && plain(f).includes(wanted))
}
