// Framer Motion variants shared with the portfolio's style (src/utils/animations.ts there).

export const fadeInUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5 },
};

export const cardHover = {
  whileHover: { y: -4 },
  transition: { type: "spring", stiffness: 200, damping: 20 },
} as const;
