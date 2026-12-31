import * as T from "three";
import type { RemasterFrameState as State } from "../shared";
import { reflectSource } from "./wetDeck";
import type { combat } from "./diver";

export function beetles(
  world: T.Group,
  shell: T.Group,
  bolt: T.Group,
  fx: ReturnType<typeof combat>,
) {
  const group = new T.Group();
  const materials = new Set<T.Material>();
  function body(slot: number) {
    const model = shell.clone();
    model.name = "beetle-" + slot;
    group.add(model);
    const cores: T.MeshStandardMaterial[] = [];
    model.traverse((o) => {
      if (!(o instanceof T.Mesh) || o.material.name !== "furnaceRed") return;
      // Only the furnace flashes. Preserve the injected program on the private copy.
      const base = o.material,
        m = base.clone();
      m.onBeforeCompile = base.onBeforeCompile;
      m.customProgramCacheKey = base.customProgramCacheKey;
      o.material = m;
      materials.add(m);
      cores.push(m);
    });
    const joint = (n: string) => model.getObjectByName(n)!;
    return {
      model,
      cores,
      left: joint("carapaceL"),
      right: joint("carapaceR"),
      jawL: joint("mandibleL"),
      jawR: joint("mandibleR"),
    };
  }
  const pair = [body(22), body(23)];
  const shots = Array.from({ length: 6 }, () => {
    const m = bolt.clone();
    m.traverse((o) => (o.renderOrder = 120));
    group.add(m);
    return m;
  });
  reflectSource(group);
  world.add(group);
  function update(s?: State, portrait = false, yaw = 0) {
    for (const o of group.children) o.visible = false;
    const b = s?.boss;
    if (!s || b?.id !== "boss_beetle" || !b.parts) return;
    const f = s.frame;
    // The adapter removes invisible blasts even while the controller remains active.
    for (const a of b.parts) {
      if (a.kind === "explosion" && !portrait) {
        fx.burst(a.x, a.y, f, 29);
        fx.dot(a.x, a.y, 23, 4 + Math.sin(f * 0.7), 0xffcf61, 5);
        for (const i of a.oamIndices) {
          const o = s.debug.oam[i];
          if (o?.visible) fx.burst(o.x + 4, o.y + 4, f + i, 12);
        }
      } else if (a.kind === "boss_projectile" && !portrait) {
        const m = shots[a.slot - 16];
        m.visible = true;
        m.position.set(a.x, 120 - a.y, 0);
        m.scale.x = a.facing;
      } else if (a.kind === "boss_beetle") {
        const { model, cores, left, right, jawL, jawR } = pair[a.slot - 22];
        const roll = a.typeId === 0x71,
          charge = a.typeId === 0x9c;
        const pulse = Math.sin(f * (charge ? 0.45 : 0.16) + a.slot);
        model.visible = true;
        // Project in front of the raised decks without shifting the OAM anchor.
        const z = portrait ? 0 : 20;
        const scale = 1 - (z * Math.tan(T.MathUtils.degToRad(13))) / 120;
        model.position.set(128 + (a.x - 128) * scale, (120 - a.y) * scale, z);
        model.scale.set(a.facing * scale, scale, scale);
        model.rotation.set(
          0,
          portrait ? -yaw : 0,
          roll ? -a.facing * f * 0.23 : charge ? -0.14 : 0.035 * pulse,
        );
        left.rotation.z = -(right.rotation.z = roll
          ? -0.12
          : charge
            ? 0.29
            : 0.06 + 0.04 * pulse);
        jawL.rotation.z = -(jawR.rotation.z =
          a.typeId === 0x6e ? 0.38 : 0.08 + pulse * 0.06);
        for (const m of cores) {
          m.emissive.setHex(a.hitFlash ? 0xffe8ac : 0xff0802);
          m.emissiveIntensity = a.hitFlash ? 9 : (charge ? 8 : 5) + pulse;
        }
      }
    }
  }
  return {
    update,
    dispose() {
      group.removeFromParent();
      materials.forEach((m) => m.dispose());
    },
  };
}
