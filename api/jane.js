/* Vercel serverless function — Jane's secure proxy.

   The frontend posts { system, messages, model, max_tokens } here, and
   this function calls Anthropic with the server-side ANTHROPIC_API_KEY.
   The key is NEVER exposed to the browser. Set ANTHROPIC_API_KEY (no
   VITE_ prefix) in your Vercel project's Environment Variables, and set
   VITE_JANE_PROXY=1 so the frontend knows to route through here.

   Runs on the Node.js runtime. */

const ANTHROPIC_URL = "https://api.anthropic.com/v1/messages";
// claude-sonnet-4-5 was retired on 30 Nov 2026, which broke Jane.
const DEFAULT_MODEL = "claude-sonnet-5-5";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) {
    return res.status(500).json({ error: "Server is missing ANTHROPIC_API_KEY" });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
    const { system, messages, max_tokens = 2000, schema } = body;
    // Low keeps chat fast; explaining nature asks for medium, to get it right.
    const effort = body.effort === "medium" ? "medium" : "low";
    // JANE_MODEL (Vercel env) lets you swap models without a redeploy of the
    // frontend — e.g. when Anthropic retires the current one.
    const model = process.env.JANE_MODEL || body.model || DEFAULT_MODEL;

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "messages array is required" });
    }

    const upstream = await fetch(ANTHROPIC_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
      },
      // Sonnet 5.5 thinks by default and that counts against max_tokens.
      body: JSON.stringify({ model, max_tokens, system, messages, output_config: { effort, ...(schema ? { format: { type: "json_schema", schema } } : {}) } }),
    });

    if (!upstream.ok) {
      const detail = await upstream.text();
      console.error("[jane] Anthropic error", upstream.status, detail);
      return res.status(upstream.status).json({ error: "Anthropic error", detail });
    }

    const data = await upstream.json();
    const text = (data.content || [])
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("")
      .trim();
    if (!text) console.warn("[jane] empty reply, stop_reason:", data.stop_reason);
    return res.status(200).json({ text, stop_reason: data.stop_reason });
  } catch (e) {
    return res.status(500).json({ error: "Proxy failure", detail: String(e) });
  }
}
