import { z } from "zod";
import { passwordSchema } from "./password";

// Username validation
export const usernameSchema = z
  .string()
  .trim()
  .min(3, "Username must contain at least 3 characters.")
  .max(30, "Username cannot exceed 30 characters.")
  .regex(
    /^[a-zA-Z0-9_]+$/,
    "Username can only contain letters, numbers and underscores.",
  );

// Email validation and normalisation
export const emailSchema = z
  .string()
  .trim()
  .email("Please enter a valid email address.")
  .max(254, "Email address is too long.")
  .transform((email) => email.toLowerCase());

// Combined registration validation
export const registrationSchema = z.object({
  username: usernameSchema,
  email: emailSchema,
  password: passwordSchema,
});

export type RegistrationInput = z.infer<typeof registrationSchema>;
