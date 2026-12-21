import { isCommonPassword } from "./common-passwords";

export type PasswordStrength = {
  score: number;
  label: "Very Weak" | "Weak" | "Strong" | "Very Strong";
  feedback: string[];
};

export function evaluatePasswordStrength(password: string): PasswordStrength {
  if (!password) {
    return {
      score: 0,
      label: "Very Weak",
      feedback: [],
    };
  }

  let score = 0;
  const feedback: string[] = [];

  // Password length
  if (password.length >= 12) score++;
  if (password.length >= 16) score++;
  if (password.length >= 20) score++;

  // Character variety
  const characterTypes = [
    /[a-z]/.test(password),
    /[A-Z]/.test(password),
    /[0-9]/.test(password),
    /[^a-zA-Z0-9]/.test(password),
  ].filter(Boolean).length;

  if (characterTypes >= 3) score++;

  // Predictable patterns
  if (/(.)\1{2,}/.test(password)) {
    score--;
    feedback.push("Avoid repeating the same character.");
  }

  if (
    /(0123|1234|2345|3456|4567|5678|6789|abcd|bcde|cdef|qwerty)/i.test(password)
  ) {
    score--;
    feedback.push("Avoid predictable sequences.");
  }

  // Common passwords
  if (isCommonPassword(password)) {
    score = 0;
    feedback.push("This password is too common.");
  }

  score = Math.max(0, Math.min(3, score));

  const labels = ["Very Weak", "Weak", "Strong", "Very Strong"] as const;

  if (password.length < 12) {
    feedback.push("Use at least 12 characters.");
  }

  if (password.length >= 12 && feedback.length === 0) {
    feedback.push("Good password choice.");
  }

  return {
    score,
    label: labels[score],
    feedback,
  };
}
