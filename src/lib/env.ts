import { z } from "zod";

/**
 * Server environment, validated lazily on first use so that `next build`
 * doesn't fail for variables a given page never touches.
 * Variables needed by later phases are optional here and tightened when used.
 */
const schema = z.object({
  // Optional: without it the app runs on mock data from src/data/data.json.
  MONGODB_URI: z.string().optional(),
  APP_URL: z.string().url().default("http://localhost:3000"),

  // Phase 2 — auth
  JWT_SECRET: z.string().min(32).optional(),
  JWT_REFRESH_SECRET: z.string().min(32).optional(),

  // Phase 4 — images
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),

  // Phase 5 — email & payments
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().optional(),
  PAYMENT_PROVIDER: z.enum(["mock"]).default("mock"),
});

export type Env = z.infer<typeof schema>;

let parsed: Env | null = null;

export function env(): Env {
  if (parsed) return parsed;
  const result = schema.safeParse(process.env);
  if (!result.success) {
    const issues = result.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`Invalid environment variables:\n${issues}\nSee .env.example`);
  }
  parsed = result.data;
  return parsed;
}
