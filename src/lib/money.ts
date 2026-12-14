/**
 * All money is stored as integer tetri (1 GEL = 100 tetri) to avoid float errors.
 */

export function gelToTetri(gel: number): number {
  return Math.round(gel * 100);
}

export function tetriToGel(tetri: number): number {
  return tetri / 100;
}

const formatter = new Intl.NumberFormat("ka-GE", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** 1250 → "12,50 ₾" */
export function formatPrice(tetri: number): string {
  return `${formatter.format(tetriToGel(tetri))} ₾`;
}

/** Commission in tetri, rounded to the nearest tetri. rate is e.g. 0.1 for 10%. */
export function commissionOf(amountTetri: number, rate: number): number {
  return Math.round(amountTetri * rate);
}
