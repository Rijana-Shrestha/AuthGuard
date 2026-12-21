const commonPasswords = [
  "password",
  "password123",
  "password1234",
  "123456",
  "12345678",
  "123456789",
  "1234567890",
  "qwerty",
  "qwerty123",
  "abc123",
  "111111",
  "000000",
  "123123",
  "iloveyou",
  "admin",
  "admin123",
  "letmein",
  "welcome",
  "welcome123",
  "monkey",
  "dragon",
  "football",
  "sunshine",
  "princess",
  "master",
  "login",
  "passw0rd",
  "Password1",
  "P@ssw0rd",
  "qwertyuiop",
];

const commonPasswordSet = new Set(
  commonPasswords.map((password) => password.toLowerCase()),
);

export function isCommonPassword(password: string): boolean {
  return commonPasswordSet.has(password.toLowerCase());
}
