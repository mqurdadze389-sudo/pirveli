import { z } from "zod";
import { gelToTetri } from "@/lib/money";

/** Prices are typed in lari ("12,50" or "12.50") and stored in tetri. */
const gel = (max: number) =>
  z
    .string()
    .trim()
    .transform((s) => s.replace(",", "."))
    .pipe(z.string().regex(/^\d+(\.\d{1,2})?$/, { error: "შეიყვანე თანხა, მაგ. 45 ან 45,50" }))
    .transform((s) => gelToTetri(Number(s)))
    .refine((n) => n <= max * 100, { error: `მაქსიმუმ ${max} ₾` });

const wholeNumber = (max: number) =>
  z
    .string()
    .trim()
    .regex(/^\d{1,6}$/, { error: "შეიყვანე მთელი რიცხვი" })
    .transform(Number)
    .refine((n) => n <= max, { error: `მაქსიმუმ ${max}` });

export const shopSchema = z.object({
  name: z.string().trim().min(2, { error: "სახელი ძალიან მოკლეა" }).max(80, { error: "სახელი ძალიან გრძელია" }),
  bio: z.string().trim().max(2000, { error: "მაქსიმუმ 2000 სიმბოლო" }),
  tbilisi: gel(1000),
  regions: gel(1000),
  processingDays: wholeNumber(90),
});

export const productSchema = z.object({
  title: z.string().trim().min(2, { error: "სათაური ძალიან მოკლეა" }).max(140, { error: "მაქსიმუმ 140 სიმბოლო" }),
  categoryId: z.string().regex(/^[a-f\d]{24}$/, { error: "აირჩიე კატეგორია" }),
  description: z.string().trim().max(5000, { error: "მაქსიმუმ 5000 სიმბოლო" }),
  price: gel(100_000).refine((n) => n > 0, { error: "ფასი 0-ზე მეტი უნდა იყოს" }),
  // Empty means made to order.
  stock: z.union([z.literal("").transform(() => null), wholeNumber(100_000)]),
});
