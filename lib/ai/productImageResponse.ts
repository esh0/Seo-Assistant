import { z } from "zod";

const altEntrySchema = z.object({
  alt: z.string(),
});

export const productImageAgentResponseSchema = z.object({
  images: z.array(
    z.object({
      url: z.string().optional(),
      index: z.number().int().optional(),
      alts: z.array(altEntrySchema).min(1),
      filename: z.string().min(1),
    })
  ),
  /** Propozycja opisu produktu — gdy włączono generowanie w żądaniu. */
  proposedProductDescription: z.string().min(1).optional(),
  /** Propozycje tytułów produktu SEO — gdy włączono generowanie w żądaniu. */
  proposedProductTitles: z.array(z.object({ title: z.string().min(1) })).min(1).optional(),
});

export type ProductImageAgentResponse = z.infer<typeof productImageAgentResponseSchema>;
