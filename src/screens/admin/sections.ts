import {
  CreditCard, FileSpreadsheet, Fuel, IdCard, LayoutGrid, List, type LucideIcon, MapPin, ReceiptText, SlidersHorizontal, Truck,
} from 'lucide-react'

export type Section =
  | 'dashboard' | 'purchases' | 'reports' | 'closing' | 'rules' | 'vehicles' | 'drivers' | 'cards' | 'stations' | 'tanks'

/** The same icon in the menu and at the top of each page, so it's clear what is being looked at. */
export const SECTION_ICON: Record<Section, LucideIcon> = {
  dashboard: LayoutGrid, purchases: List, vehicles: Truck, drivers: IdCard, cards: CreditCard,
  stations: MapPin, tanks: Fuel, closing: ReceiptText, reports: FileSpreadsheet, rules: SlidersHorizontal,
}
