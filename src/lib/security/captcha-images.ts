export type CaptchaCategory = "cats" | "dogs" | "bicycles";

export type CaptchaImage = {
  id: string;
  category: CaptchaCategory;
  src: string;
};

export const captchaImages: CaptchaImage[] = [
  // Cats
  { id: "cat-01", category: "cats", src: "/captcha-images/cat-01.jpg" },
  { id: "cat-02", category: "cats", src: "/captcha-images/cat-02.jpg" },
  { id: "cat-03", category: "cats", src: "/captcha-images/cat-03.jpg" },
  { id: "cat-04", category: "cats", src: "/captcha-images/cat-04.jpg" },
  { id: "cat-05", category: "cats", src: "/captcha-images/cat-05.jpg" },
  { id: "cat-06", category: "cats", src: "/captcha-images/cat-06.jpg" },

  // Dogs
  { id: "dog-01", category: "dogs", src: "/captcha-images/dog-01.jpg" },
  { id: "dog-02", category: "dogs", src: "/captcha-images/dog-02.jpg" },
  { id: "dog-03", category: "dogs", src: "/captcha-images/dog-03.jpg" },
  { id: "dog-04", category: "dogs", src: "/captcha-images/dog-04.jpg" },
  { id: "dog-05", category: "dogs", src: "/captcha-images/dog-05.jpg" },
  { id: "dog-06", category: "dogs", src: "/captcha-images/dog-06.jpg" },

  // Bicycles
  {
    id: "bicycle-01",
    category: "bicycles",
    src: "/captcha-images/bicycle-01.jpg",
  },
  {
    id: "bicycle-02",
    category: "bicycles",
    src: "/captcha-images/bicycle-02.jpg",
  },
  {
    id: "bicycle-03",
    category: "bicycles",
    src: "/captcha-images/bicycle-03.jpg",
  },
  {
    id: "bicycle-04",
    category: "bicycles",
    src: "/captcha-images/bicycle-04.jpg",
  },
  {
    id: "bicycle-05",
    category: "bicycles",
    src: "/captcha-images/bicycle-05.jpg",
  },
  {
    id: "bicycle-06",
    category: "bicycles",
    src: "/captcha-images/bicycle-06.jpg",
  },
];
