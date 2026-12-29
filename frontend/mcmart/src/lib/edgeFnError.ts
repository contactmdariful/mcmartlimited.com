// Helper to extract a JSON error body from a supabase.functions.invoke()
// failure. Supabase JS surfaces non-2xx as FunctionsHttpError with the raw
// Response stashed in `.context` (sometimes `.context.response`). In some
// versions `.context` is already a parsed object. We handle all shapes.

export interface EdgeFnErrorBody {
  error?: string;
  code?: string;
  retry_after_seconds?: number;
  [k: string]: unknown;
}

function isResponseLike(x: any): x is Response {
  return !!x && typeof x === 'object' && typeof x.clone === 'function' &&
    typeof x.text === 'function';
}

export async function readEdgeFnErrorBody(
  err: unknown,
): Promise<EdgeFnErrorBody | null> {
  if (!err) return null;
  try {
    const ctx = (err as any).context;

    // Case A: context is already a plain object with `error`/`code`.
    if (ctx && typeof ctx === 'object' && !isResponseLike(ctx) &&
        !isResponseLike(ctx.response)) {
      if ('error' in ctx || 'code' in ctx) return ctx as EdgeFnErrorBody;
    }

    // Case B: context is a Response, or context.response is a Response.
    const res: Response | undefined = isResponseLike(ctx)
      ? ctx
      : isResponseLike(ctx?.response)
      ? ctx.response
      : undefined;

    if (res) {
      const text = await res.clone().text();
      if (!text) return null;
      try {
        return JSON.parse(text) as EdgeFnErrorBody;
      } catch {
        return { error: text };
      }
    }

    // Case C: fall back to the error's own message if it looks like JSON.
    const msg = (err as any)?.message;
    if (typeof msg === 'string') {
      const m = msg.match(/\{[\s\S]*\}/);
      if (m) {
        try {
          return JSON.parse(m[0]) as EdgeFnErrorBody;
        } catch { /* ignore */ }
      }
    }
  } catch (e) {
    console.warn('[readEdgeFnErrorBody] parse failed', e);
  }
  return null;
}
