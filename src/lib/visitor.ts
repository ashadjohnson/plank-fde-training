/** Name of the cookie that holds the anonymous visitor id. */
export const visitorCookie = "visitor";

/** How long the visitor cookie lives, in seconds (one year). */
export const visitorCookieMaxAge = 60 * 60 * 24 * 365;

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Makes a new random visitor id. It says nothing about the person. */
export function newVisitorId(): string {
  return crypto.randomUUID();
}

/** True when the value has the shape of an id from newVisitorId. */
export function isVisitorId(value: string | undefined): value is string {
  return value !== undefined && uuidPattern.test(value);
}
