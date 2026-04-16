/** Podstawowa ochrona przed SSRF przy fetchu po stronie serwera. */
export function assertPublicHttpUrl(urlString: string): URL {
  let u: URL;
  try {
    u = new URL(urlString);
  } catch {
    throw new Error("Nieprawidłowy URL");
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") {
    throw new Error("Dozwolone są tylko http i https");
  }
  const h = u.hostname.toLowerCase();
  if (
    h === "localhost" ||
    h === "127.0.0.1" ||
    h === "0.0.0.0" ||
    h === "[::1]" ||
    h.endsWith(".localhost") ||
    h.endsWith(".local")
  ) {
    throw new Error("Ten adres hosta jest zablokowany");
  }
  return u;
}
