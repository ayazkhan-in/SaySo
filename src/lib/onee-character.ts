import { createAvatar } from "@bible-strong/avatar-react";
import type { AvatarCharacter } from "@bible-strong/avatar-core";

/**
 * Onee procedural character geometry from smontlouis/bible-strong-avatar-lab
 * (`src/features/editor/defaultLibrary.json`), recolored in SaySo's brand palette.
 *
 * Original Onee geometry:
 * - primary cone: width 250, height 182.006640625, depth 225
 * - morphRoundness: 1.2003515624999999, tipRoundness: 2, baseRoundness: 2
 * - eye vertical shift: 18.613671875 / (182.006640625 / 2) ≈ 0.20454
 */
export const ONEE_CHARACTER: AvatarCharacter = {
  name: "Onee",
  body: {
    primary: {
      type: "cone",
      width: 250,
      height: 182.006640625,
      depth: 225,
      roundness: 0,
      morphRoundness: 1.2003515624999999,
      tipRoundness: 2,
      baseRoundness: 2,
    },
    nodes: [],
  },
  colors: {
    // SaySo brand red body with crisp white eyes for strong contrast and friendliness.
    body: "#d92632",
    eyes: "#ffffff",
  },
  style: {
    outline: {
      enabled: true,
      color: "#9b161f",
      width: 3,
      opacity: 0.28,
    },
  },
  face: {
    eyes: {
      width: 1,
      height: 1,
      gap: 1,
      shiftY: 18.613671875 / (182.006640625 / 2),
    },
    perspective: 1,
  },
};

export const OneeAvatar = createAvatar(ONEE_CHARACTER);
