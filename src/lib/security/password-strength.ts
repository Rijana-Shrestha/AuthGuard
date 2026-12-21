export type PasswordStrength = {
  score: number;
  label: string;
  feedback: string[];
};

export function evaluatePasswordStrength(password: string): PasswordStrength {
  const checks = [
    {
      passed: password.length >= 12,
      message: "Use at least 12 characters.",
    },
    {
      passed: /[A-Z]/.test(password),
      message: "Add at least one uppercase letter (A-Z).",
    },
    {
      passed: /[a-z]/.test(password),
      message: "Add at least one lowercase letter (a-z).",
    },
    {
      passed: /[0-9]/.test(password),
      message: "Add at least one number (0-9).",
    },
    {
      passed: /[^A-Za-z0-9]/.test(password),
      message: "Add at least one special character (!@#$...).",
    },
  ];

  const score = checks.filter((check) => check.passed).length;

  let label = "Very Weak";

  if (score === 5) {
    label = "Strong";
  } else if (score >= 3) {
    label = "Moderate";
  } else if (score >= 1) {
    label = "Weak";
  }

  return {
    score,
    label,
    feedback: checks
      .filter((check) => !check.passed)
      .map((check) => check.message),
  };
}

// Shared password strength colours across AuthGuard.
export function getPasswordStrengthColors(score: number) {
  if (score <= 2) {
    return {
      bar: "bg-red-500",
      text: "text-red-600",
    };
  }

  if (score <= 4) {
    return {
      bar: "bg-amber-500",
      text: "text-amber-600",
    };
  }

  return {
    bar: "bg-green-500",
    text: "text-green-600",
  };
}
