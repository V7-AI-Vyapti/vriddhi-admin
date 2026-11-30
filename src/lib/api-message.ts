export function apiMessage(body: unknown, fallback: string): string {
  if (!body || typeof body !== "object") return fallback;
  const message = "message" in body ? body.message : null;
  if (typeof message === "string" && message.trim()) return message.trim();
  if (Array.isArray(message)) {
    const text = message.map(String).filter(Boolean).join(" ");
    if (text) return text;
  }
  return fallback;
}
