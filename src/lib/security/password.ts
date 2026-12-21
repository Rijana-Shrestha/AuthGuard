import argon2 from "argon2";
import { z } from "zod";
import { isCommonPassword } from "./common-passwords";

export const passwordSchema = z
  .string()
  .min(12, "Password must contain at least 12 characters.")
  .max(128, "Password cannot exceed 128 characters.")
  .refine(
    (password) => password.trim().length > 0,
    "Password cannot contain only spaces.",
  )
  .refine(
    (password) => /[A-Z]/.test(password),
    "Password must contain at least one uppercase letter.",
  )
  .refine(
    (password) => /[a-z]/.test(password),
    "Password must contain at least one lowercase letter.",
  )
  .refine(
    (password) => /[0-9]/.test(password),
    "Password must contain at least one number.",
  )
  .refine(
    (password) => /[^A-Za-z0-9]/.test(password),
    "Password must contain at least one special character.",
  )
  .refine(
    (password) => !isCommonPassword(password),
    "This password is too common. Please choose a stronger password.",
  );

export async function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });
}

export async function verifyPassword(
  passwordHash: string,
  password: string,
): Promise<boolean> {
  return argon2.verify(passwordHash, password);
}
