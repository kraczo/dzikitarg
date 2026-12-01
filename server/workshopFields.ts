import { parcelSizes } from './shipping.js';
import { z } from 'zod';
export const templateFields = z.object({
  mode: z.enum(['', 'ready', 'made']),
  time: z.enum(['', '1d', '2d', '3d', '5d', '1w', '1-2w', '2-3w', '4-6w']),
  care: z.string().max(2000),
  packing: z.string().max(2000),
});
export const hasTime = (v: {mode: string; time: string}) => Boolean(v.mode) === Boolean(v.time);
const details = templateFields.extend({ shipping_size: z.enum(parcelSizes).nullish(), repeat: z.boolean() }).refine(hasTime);
export const named = z.object({ name: z.string().trim().min(1).max(80) });

export function fail(statusCode: number) { return Object.assign(new Error('invalid_request'), { statusCode }); }
export function parse<T>(schema: z.ZodType<T>, input: unknown) {
  const result = schema.safeParse(input);
  if (!result.success) throw fail(400);
  return result.data;
}
export const workshopDetails = (input: unknown) => parse(details, input);
