import { createHash, randomBytes } from "crypto";

const PEPPER = process.env.PASSWORD_PEPPER || "petclinic-local-pepper";

export function hashPassword(password: string): string {
  return createHash("sha256")
    .update(`${password}:${PEPPER}`)
    .digest("hex");
}

export function verifyPassword(password: string, passwordHash: string): boolean {
  return hashPassword(password) === passwordHash;
}

export function generateTempToken(length = 32): string {
  return randomBytes(length).toString("hex");
}
