import { cookies } from "next/headers";
import { verify, COOKIE } from "./auth";

/** The currently logged-in admin's session, or null. Use in server components / route handlers. */
export async function currentAdmin() {
  const store = await cookies();
  return verify(store.get(COOKIE)?.value);
}