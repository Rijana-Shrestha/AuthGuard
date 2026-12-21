"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";

type CaptchaImage = {
  id: string;
  src: string;
};

type CaptchaChallenge = {
  token: string;
  instruction: string;
  images: CaptchaImage[];
  expiresAt: string;
};

type ImageCaptchaProps = {
  onSubmit: (data: { token: string; selectedImageIds: string[] }) => void;
  disabled?: boolean;
};

export default function ImageCaptcha({
  onSubmit,
  disabled = false,
}: ImageCaptchaProps) {
  const [challenge, setChallenge] = useState<CaptchaChallenge | null>(null);
  const [selectedImages, setSelectedImages] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadChallenge = useCallback(async () => {
    setLoading(true);
    setError("");
    setSelectedImages([]);
    setChallenge(null);

    try {
      const response = await fetch("/api/captcha", {
        method: "GET",
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Unable to load CAPTCHA. Please try again.");
      }

      const data: CaptchaChallenge = await response.json();

      setChallenge(data);
    } catch {
      setError("Unable to load CAPTCHA. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadChallenge();
  }, [loadChallenge]);

  function toggleImage(imageId: string) {
    setSelectedImages((previous) =>
      previous.includes(imageId)
        ? previous.filter((id) => id !== imageId)
        : [...previous, imageId],
    );
  }

  function handleSubmit() {
    if (!challenge || selectedImages.length !== 3 || disabled) {
      return;
    }

    onSubmit({
      token: challenge.token,
      selectedImageIds: selectedImages,
    });
  }

  return (
    <section className="w-full space-y-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">
            Security Verification
          </h2>
          <p className="mt-1 text-sm text-gray-600">
            Complete the image challenge below.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadChallenge()}
          disabled={loading || disabled}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Refresh
        </button>
      </div>

      {loading && (
        <p className="py-8 text-center text-sm text-gray-500">
          Loading CAPTCHA...
        </p>
      )}

      {error && (
        <div className="space-y-3 text-center">
          <p className="text-sm text-red-600">{error}</p>
          <button
            type="button"
            onClick={() => void loadChallenge()}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Try again
          </button>
        </div>
      )}

      {challenge && !loading && (
        <>
          <div className="rounded-lg bg-blue-50 p-3">
            <p className="text-sm font-medium text-blue-900">
              {challenge.instruction}
            </p>
            <p className="mt-1 text-xs text-blue-700">
              Select all matching images.
            </p>
          </div>

          <div
            role="group"
            aria-label="CAPTCHA image selection"
            className="mx-auto grid max-w-[330px] grid-cols-3 gap-2"
          >
            {challenge.images.map((image) => {
              const isSelected = selectedImages.includes(image.id);

              return (
                <button
                  key={image.id}
                  type="button"
                  aria-pressed={isSelected}
                  aria-label={`Image ${image.id}`}
                  onClick={() => toggleImage(image.id)}
                  disabled={disabled}
                  className={`relative aspect-square overflow-hidden rounded-lg border-2 transition ${
                    isSelected
                      ? "border-blue-600 ring-2 ring-blue-200"
                      : "border-transparent hover:border-gray-300"
                  } disabled:cursor-not-allowed`}
                >
                  <Image
                    src={image.src}
                    alt="CAPTCHA selection"
                    fill
                    sizes="(max-width: 480px) 30vw, 160px"
                    className="object-cover"
                  />

                  {isSelected && (
                    <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white">
                      ✓
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <p className="text-sm text-gray-500">
            Selected: {selectedImages.length} / 3
          </p>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={selectedImages.length !== 3 || disabled}
            className="w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Verify
          </button>
        </>
      )}
    </section>
  );
}
