import { fitEnvelope } from "./envelope";
import type { Kit } from "./geometry";
export function relic(k: Kit) {
  const {
    name,
    root: p,
    form,
    mat,
    steel,
    brass,
    dark,
    hot,
    light,
    sides,
    shell,
    ring,
    lathe,
    tube,
    half,
  } = k;
  steel.setRoughnessFactor(0.59).setBaseColorFactor([0.38, 0.6, 0.77, 1]);
  brass.setBaseColorFactor([0.34, 0.15, 0.046, 1]);
  dark.setBaseColorFactor([0.016, 0.026, 0.05, 1]);
  const gold = mat("sun", 0xffbb25, 0.3, 0.8, "energy", 1);
  if (name === "pickup_heal") {
    const glass = mat("ampoule", 0xafffff, 0, 1, "glass")
      .setAlphaMode("BLEND")
      .setBaseColorFactor([0.4, 1, 0.9, 0.32]);

    lathe(p, glass, 0, 0, 0, 3.2, 8, 3.2, 0, 0, 6);
    const vital = mat("vital", 0x08eb73, 0, 0.8, "energy", 1);
    shell(
      p,
      vital,
      0,
      0,
      0,
      [
        [0, 4],
        [2.7, 1],
        [2, -3],
        [0, -4],
        [-2, -3],
        [-2.7, 1],
      ],
      3,
    );
    for (const s of sides) {
      lathe(p, steel, 0, s * 4, 0, 3.45, 1.8, 3.45, 0, 0, 8);
      shell(
        p,
        brass,
        0,
        0,
        2,
        [
          [s * 2, -4],
          [s * 3, -3],
          [s * 3, 4],
          [s * 2, 3],
        ],
        1,
      );
    }
    lathe(p, brass, 0, 5, 0, 2.3, 1.5);
    shell(
      p,
      steel,
      0,
      0,
      3.4,
      [
        [-0.6, 2],
        [0.6, 2],
        [0.6, 0.6],
        [2, 0.6],
        [2, -0.6],
        [0.6, -0.6],
        [0.6, -2],
        [-0.6, -2],
        [-0.6, -0.6],
        [-2, -0.6],
        [-2, 0.6],
        [-0.6, 0.6],
      ],
      0.25,
    );
  } else if (name === "pickup_ninpo") {
    const ink = mat("spirit", 0x149aff, 0.1, 0.8, "energy", 1);
    shell(
      p,
      ink,
      0,
      0,
      0,
      [
        [-4, -2],
        [0, -4],
        [4, -2],
        [3, 4],
        [-3, 4],
      ],
      0.5,
    );
    for (const s of sides) {
      lathe(p, dark, 0, s * 4, 0, 1, 10, 1, half);
      for (const t of sides)
        lathe(p, brass, t * 4.6, s * 4, 0, 1.3, 0.9, 1.3, half);
      tube(p, brass, 0.22, [3 * s, -4, 0.4], [3 * s, 4, 0.4]);
    }
    shell(
      p,
      steel,
      0,
      0,
      0.5,
      [
        [0, 3],
        [-2, 0],
        [0, 0.2],
        [-1, -3],
        [2, 1],
        [0, 0.8],
      ],
      0.32,
    );
  } else if (name === "pickup_sword") {
    shell(
      p,
      steel,
      0,
      0,
      0,
      [
        [-3, -2],
        [1, 4],
        [3, 4],
        [4, 6],
        [7, 7],
        [6, 4],
        [-2, -3],
      ],
      0.55,
    );
    tube(p, light, 0.4, [-2, -2, 0.4], [5, 5, 0.4], [6.8, 6.8, 0.4]);
    tube(p, dark, 0.6, [-6, -6, 0], [-2, -2, 0]);
    shell(
      p,
      brass,
      0,
      0,
      0,
      [
        [-6, 1],
        [-3, 0],
        [0, -3],
        [1, -6],
        [-3, -3],
      ],
      1.2,
    );
    for (let i = 3; i <= 6; i++)
      tube(
        p,
        gold,
        0.2,
        [-i - 0.45, -i + 0.45, 0.5],
        [-i + 0.45, -i - 0.45, 0.5],
      );
  } else if (name === "pickup_1up") {
    lathe(p, dark, 0, 0, 0, 5, 1, 5, 0, half, 8);
    for (const s of sides)
      shell(
        p,
        brass,
        0,
        0,
        0,
        [
          [0, s * 6],
          [5, s * 3],
          [0, s * 4],
          [-5, s * 3],
        ],
        1,
      );
    ring(p, gold, 0, 0, 0.6, 4.45, 0.2);
    // Original swept-wing falcon crest.
    for (const s of sides)
      shell(
        p,
        brass,
        0,
        0,
        1,
        [
          [0, -1],
          [s * 3, 3],
          [s * 7, 4],
          [s * 4, 1],
          [s * 5, 1],
          [s * 2, -2],
          [0, -4],
        ],
        0.45,
      );
    shell(
      p,
      gold,
      0,
      0,
      1.5,
      [
        [-1, 2],
        [0.6, 2.6],
        [2, 1],
        [0.5, 1],
        [0, -3],
      ],
      0.4,
    );
  } else {
    shell(
      p,
      brass,
      0,
      0,
      0,
      [
        [-5, 5],
        [-2, 3],
        [0, 5],
        [2, 3],
        [5, 5],
        [4, -2],
        [0, -6],
        [-4, -2],
      ],
      1,
    );
    shell(
      p,
      dark,
      0,
      0,
      0.6,
      [
        [-4, 3],
        [0, 4],
        [4, 3],
        [3, -2],
        [0, -5],
        [-3, -2],
      ],
      0.4,
    );
    shell(
      p,
      hot,
      0,
      0,
      1,
      [
        [0, -4],
        [-3, -1],
        [-3, 3],
        [-2, 1],
        [0, 7],
        [1, 2],
        [3, 4],
        [3, 0],
      ],
      0.35,
    );
    shell(
      p,
      gold,
      0,
      0,
      1.5,
      [
        [0, -3],
        [-1.5, 0],
        [0, 3],
        [1.5, 0],
      ],
      0.4,
    );
  }
  fitEnvelope(k);
}
