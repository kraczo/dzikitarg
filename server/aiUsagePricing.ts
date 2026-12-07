// USD per million tokens, OpenAI pricing verified 2026-12-06.
// Stored costs are immutable snapshots; changing rates never reprices history.
export const priceVersion = 'openai-2026-12-06';
const integer = (v: unknown): v is number => Number.isSafeInteger(v) && Number(v) >= 0;
export function measureUsage(body: any) {
  const u = body?.usage;
  const input = u?.input_tokens, output = u?.output_tokens;
  const cached = u?.input_tokens_details?.cached_tokens;
  const writes = u?.input_tokens_details?.cache_write_tokens;
  const longWrites = u?.input_tokens_details?.cache_write_tokens_details?.ttl_12h_tokens;
  const valid = [input, output, cached, writes].every(integer) && cached + writes <= input;
  const counts = {input:integer(input) ? input : null, output:integer(output) ? output : null, cached:integer(cached) ? cached : null, writes:integer(writes) ? writes : null};
  if (!valid || body?.model !== 'gpt-6-luna' || !['flex','default','standard'].includes(body?.service_tier) ||
      ((writes > 0 || longWrites !== undefined) && (!integer(longWrites) || longWrites > writes))) return {...counts, cost:null};
  // Integer picodollars avoid rounding very small per-request charges.
  const factor = body.service_tier === 'flex' ? 1n : 2n;
  const long = longWrites ?? 0;
  const pico = factor * (BigInt(input-cached-writes)*50000n + BigInt(cached)*5000n +
    BigInt(writes-long)*62500n + BigInt(long)*125000n + BigInt(output)*250000n);
  return {...counts, cost:(pico/1000000000000n).toString()+'.'+(pico%1000000000000n).toString().padStart(12,'0')};
}
