// Gross retail rates in grosze, checked at https://inpost.pl/cenniki on 2026-12-01.
export const parcelSizes = ['XS', 'A', 'B', 'C', 'D', 'pickup_only'] as const;
export type ParcelSize = typeof parcelSizes[number];
export const defaultParcelSize: ParcelSize = 'B';
export const tariffs = {
  XS: { paczkomat: 1149, courier: 1449, dimensions: '4 × 23 × 40 cm', kg: 3 },
  A: { paczkomat: 1649, courier: 1949, dimensions: '8 × 38 × 64 cm', kg: 25 },
  B: { paczkomat: 1849, courier: 2049, dimensions: '19 × 38 × 64 cm', kg: 25 },
  C: { paczkomat: 2049, courier: 2549, dimensions: '41 × 38 × 64 cm', kg: 25 },
  D: { paczkomat: null, courier: 3649, dimensions: '50 × 50 × 80 cm', kg: 25 },
  pickup_only: { paczkomat: null, courier: null, dimensions: '', kg: 0 },
} as const;

export function effectiveSize(offer?: string | null, studio?: string | null): ParcelSize {
  return parcelSizes.find(size => size === offer) ?? parcelSizes.find(size => size === studio) ?? defaultParcelSize;
}

export const formatGrosz = (value: number) => (value / 100).toLocaleString('pl-PL', { style: 'currency', currency: 'PLN' });
