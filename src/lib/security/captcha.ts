import "server-only";

import { createHash, randomBytes } from "crypto";
import { prisma } from "../prisma";
import { captchaImages, type CaptchaCategory } from "./captcha-images";

const CAPTCHA_EXPIRY_MINUTES = 5;
const MAX_ATTEMPTS = 5;
const IMAGES_PER_CHALLENGE = 9;
const CORRECT_IMAGES = 3;

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function shuffle<T>(items: T[]): T[] {
  const shuffled = [...items];

  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = randomBytes(4).readUInt32BE(0) % (i + 1);
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled;
}

function chooseRandomCategory(): CaptchaCategory {
  const categories: CaptchaCategory[] = ["cats", "dogs", "bicycles"];

  return categories[randomBytes(4).readUInt32BE(0) % categories.length];
}

export async function createCaptchaChallenge() {
  const category = chooseRandomCategory();

  const correctImages = shuffle(
    captchaImages.filter((image) => image.category === category),
  ).slice(0, CORRECT_IMAGES);

  const otherImages = shuffle(
    captchaImages.filter((image) => image.category !== category),
  ).slice(0, IMAGES_PER_CHALLENGE - CORRECT_IMAGES);

  const challengeImages = shuffle([...correctImages, ...otherImages]);

  const token = randomBytes(32).toString("hex");

  const expiresAt = new Date(Date.now() + CAPTCHA_EXPIRY_MINUTES * 60 * 1000);

  await prisma.captchaChallenge.create({
    data: {
      tokenHash: hashToken(token),
      expectedImageIds: correctImages.map((image) => image.id),
      expiresAt,
    },
  });

  return {
    token,
    instruction: `Select all images containing ${category}.`,
    images: challengeImages.map(({ id, src }) => ({ id, src })),
    expiresAt,
  };
}

export async function verifyCaptchaChallenge(
  token: string,
  selectedImageIds: string[],
): Promise<boolean> {
  if (
    !/^[a-f0-9]{64}$/.test(token) ||
    !Array.isArray(selectedImageIds) ||
    selectedImageIds.length !== CORRECT_IMAGES ||
    selectedImageIds.some((id) => typeof id !== "string") ||
    new Set(selectedImageIds).size !== selectedImageIds.length
  ) {
    return false;
  }

  const tokenHash = hashToken(token);

  return prisma.$transaction(async (tx) => {
    const challenge = await tx.captchaChallenge.findUnique({
      where: { tokenHash },
    });

    if (!challenge) return false;

    if (
      challenge.usedAt ||
      challenge.expiresAt <= new Date() ||
      challenge.attempts >= MAX_ATTEMPTS
    ) {
      return false;
    }

    const expected = new Set(challenge.expectedImageIds);
    const selected = new Set(selectedImageIds);

    const correct =
      expected.size === selected.size &&
      [...expected].every((id) => selected.has(id));

    if (!correct) {
      const updated = await tx.captchaChallenge.updateMany({
        where: {
          id: challenge.id,
          usedAt: null,
          attempts: { lt: MAX_ATTEMPTS },
          expiresAt: { gt: new Date() },
        },
        data: { attempts: { increment: 1 } },
      });

      return false;
    }

    await tx.captchaChallenge.update({
      where: { id: challenge.id },
      data: { usedAt: new Date() },
    });

    return true;
  });
}
