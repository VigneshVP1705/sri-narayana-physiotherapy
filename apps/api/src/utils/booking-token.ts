
import { createHash, randomBytes } from "node:crypto";

const TOKEN_EXPIRY_DAYS = 90;

export function generateBookingToken() {
  // Generate a cryptographically secure random token
  const token = randomBytes(32).toString("hex");

  // Store only the SHA-256 hash in the database
  const tokenHash = createHash("sha256")
    .update(token)
    .digest("hex");

  // Token expires after 90 days
  const expiresAt = new Date(
    Date.now() + TOKEN_EXPIRY_DAYS * 24 * 60 * 60 * 1000
  );

  return {
    token,
    tokenHash,
    expiresAt,
  };
}
