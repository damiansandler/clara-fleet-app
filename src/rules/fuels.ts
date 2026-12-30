/** A flex vehicle takes gasoline, ethanol or both. It's common in Brazil. */
export const FLEX = 'flex'

/** The fuels a vehicle can be filled with, from what vehicles.csv says it uses */
export const fuelsFor = (uses: string): string[] => (uses === FLEX ? ['gasoline', 'ethanol'] : [uses])

export const takes = (uses: string, fuel: string) => uses === fuel || fuelsFor(uses).includes(fuel)
