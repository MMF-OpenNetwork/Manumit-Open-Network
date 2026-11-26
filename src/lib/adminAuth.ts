
import { headers } from "next/headers";
import { timingSafeEqual } from "crypto";

/**
 * Verify admin Basic Auth credentials.
 */
export async function assertAdmin(): Promise<void> {
  const adminUsername = process.env.ADMIN_USERNAME;
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminUsername || !adminPassword) {
    throw new Error("Admin access is not configured.");
  }

  const authHeader = (await headers()).get("authorization");

  if (!authHeader?.startsWith("Basic ")) {
    throw new Error("Unauthorized.");
  }

  let decoded: string;

  try {
    decoded = Buffer.from(
      authHeader.slice(6),
      "base64"
    ).toString("utf8");
  } catch {
    throw new Error("Unauthorized.");
  }

  const separatorIndex = decoded.indexOf(":");

  if (separatorIndex < 0) {
    throw new Error("Unauthorized.");
  }

  const username = decoded.slice(0, separatorIndex);
  const password = decoded.slice(separatorIndex + 1);

  const suppliedUsername = Buffer.from(username);
  const expectedUsername = Buffer.from(adminUsername);

  const suppliedPassword = Buffer.from(password);
  const expectedPassword = Buffer.from(adminPassword);

  const usernameValid =
    suppliedUsername.length === expectedUsername.length &&
    timingSafeEqual(suppliedUsername, expectedUsername);

  const passwordValid =
    suppliedPassword.length === expectedPassword.length &&
    timingSafeEqual(suppliedPassword, expectedPassword);

  if (!usernameValid || !passwordValid) {
    throw new Error("Unauthorized.");
  }
}
