import { parcelSizes } from './shipping.js';
import { z } from 'zod';
export const templateFields = z.object({
  mode: z.enum(['', 'ready', 'made']),
  time: z.enum(['', '1d', '2d', '3d', '5d', '1w', '1-2w', '2-3w', '4-6w']),
  care: z.string().max(2000),
  packing: z.string().max(2000),
});
export const hasTime = (v: {mode: string; time: string}) => Boolean(v.mode) === Boolean(v.time);
const details = templateFields.extend({
  material:z.string().trim().max(120).optional(), dimensions:z.string().trim().max(120).optional(),
  technique:z.string().trim().max(120).optional(), story:z.string().trim().max(1200).optional(),
  question:z.string().trim().max(180).optional(), answer:z.string().trim().max(600).optional(),
  photos:z.array(z.object({src:z.string().max(2048), alt:z.string().trim().max(180), process:z.boolean().optional()})).max(100).optional(),
  personalization: z.object({
    prompt: z.string().trim().max(240),
    limit: z.number().int().min(1).max(500),
    required: z.boolean(),
  }).strict().optional(),
  bundleLimit:z.number().int().min(1).max(10).optional(),
  shipping_size: z.enum(parcelSizes).nullish(), repeat: z.boolean() }).refine(hasTime);
export const named = z.object({ name: z.string().trim().min(1).max(80) });

export function fail(statusCode: number) { return Object.assign(new Error('invalid_request'), { statusCode }); }
export function parse<T>(schema: z.ZodType<T>, input: unknown) {
  const result = schema.safeParse(input);
  if (!result.success) throw fail(400);
  return result.data;
}
export const workshopDetails = (input: unknown) => parse(details, input);
