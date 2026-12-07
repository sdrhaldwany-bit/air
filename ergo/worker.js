const ORIGIN = "https://sdrhaldwany-bit.github.io";
const MODEL = "global.amazon.ergo-1.0";
const BEDROCK_URL = "https://bedrock-runtime.us-west-2.amazonaws.com/openai/v1/chat/completions";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "access-control-allow-origin": ORIGIN,
      "access-control-allow-methods": "POST, OPTIONS, GET",
      "access-control-allow-headers": "Content-Type",
      "vary": "Origin"
    }
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";
    if (origin && origin !== ORIGIN) return json({ error: "Origin not allowed." }, 403);
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: {
        "access-control-allow-origin": ORIGIN,
        "access-control-allow-methods": "POST, OPTIONS, GET",
        "access-control-allow-headers": "Content-Type",
        "access-control-max-age": "86400", "vary": "Origin"
      }});
    }
    if (request.method === "GET" && url.pathname === "/") {
      return json({ name: "ERGO AI API", status: "online", model: MODEL, configured: Boolean(env.AWS_BEARER_TOKEN_BEDROCK) });
    }
    if (request.method !== "POST" || url.pathname !== "/chat") return json({ error: "Not found." }, 404);
    if (!env.AWS_BEARER_TOKEN_BEDROCK) return json({ error: "لم يتم إعداد مفتاح Amazon Bedrock بعد." }, 503);

    let body;
    try {
      const raw = await request.text();
      if (raw.length > 180000) return json({ error: "حجم الطلب أكبر من المسموح." }, 413);
      body = JSON.parse(raw);
    } catch { return json({ error: "طلب غير صالح." }, 400); }

    if (!Array.isArray(body.messages) || body.messages.length < 1 || body.messages.length > 30) return json({ error: "قائمة الرسائل غير صالحة." }, 400);
    const messages = body.messages
      .filter(m => m && ["user", "assistant"].includes(m.role) && typeof m.content === "string")
      .slice(-24)
      .map(m => ({ role: m.role, content: m.content.slice(0, 16000) }));
    if (!messages.length || !messages.some(m => m.role === "user")) return json({ error: "اكتب رسالة أولاً." }, 400);

    const payload = {
      model: MODEL,
      messages: [
        { role: "system", content: "You are ERGO AI, a helpful and precise assistant. Reply in the language used by the user, including Arabic dialects. Be direct, accurate, and transparent about uncertainty. Do not claim to have used tools or accessed accounts unless actually available." },
        ...messages
      ],
      max_tokens: 8192,
      temperature: 0.6,
      stream: false
    };

    let upstream;
    try {
      upstream = await fetch(BEDROCK_URL, {
        method: "POST",
        headers: { "authorization": "Bearer " + env.AWS_BEARER_TOKEN_BEDROCK, "content-type": "application/json" },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(55000)
      });
    } catch { return json({ error: "تعذر الاتصال بخدمة Amazon Bedrock." }, 502); }

    const resultText = await upstream.text();
    let result;
    try { result = JSON.parse(resultText); } catch { return json({ error: "وصل رد غير مفهوم من خدمة النموذج." }, 502); }
    if (!upstream.ok) {
      const detail = result?.error?.message || result?.message || "Amazon Bedrock rejected the request.";
      return json({ error: String(detail).slice(0, 700) }, upstream.status === 429 ? 429 : 502);
    }
    const answer = result?.choices?.[0]?.message?.content;
    if (typeof answer !== "string" || !answer.trim()) return json({ error: "لم يرجع النموذج نص إجابة." }, 502);
    return json({ reply: answer, model: MODEL, usage: result.usage || null });
  }
};