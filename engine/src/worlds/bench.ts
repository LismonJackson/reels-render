import * as THREE from "three";
import { World, WAssets, HeroRig, makeSky, Particles, makeFogCard, makeHalo, RIM, blinkAt, smoother, lerp, hash } from "../kit/worldsKit";
import { drawWorldHero } from "../kit/heroWorlds";
import { CHAR } from "../kit/shade";
import { makeProceduralPBR } from "../kit/proceduralTextures";
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export function makeBench(_a: WAssets): World {
  const root = new THREE.Group();
  const fog = new THREE.Fog("#1a2030", 14, 90);
  root.add(makeSky({ bot: "#3a3450", mid: "#1c2440", top: "#0a0e1c" }));
  const hemi = new THREE.HemisphereLight("#8fa8ff", "#40301c", 0.7);
  const sun = new THREE.DirectionalLight("#ffe0b0", 3.2); sun.position.set(6, 12, 8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 60 });
  root.add(hemi, sun, sun.target);
  const pb = makeProceduralPBR("weatheredPlanks", { repeat: 8 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ map: pb.map, normalMap: pb.normalMap, roughnessMap: pb.roughnessMap }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; root.add(floor);
  const st = makeProceduralPBR("stuccoBrick", { repeat: 4 });
  const wall = new THREE.Mesh(new THREE.BoxGeometry(40, 9, 0.5), new THREE.MeshStandardMaterial({ map: st.map, normalMap: st.normalMap, color: "#c8b8a0" }));
  wall.position.set(0, 4.5, -9); wall.receiveShadow = true; root.add(wall);
  for (let i = 0; i < 40; i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.5 + hash(i, 1), 0.5 + 1.5 * hash(i, 2), 0.5 + hash(i, 3)), new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(0.07 + 0.05 * hash(i, 4), 0.4, 0.35), roughness: 0.8 }));
    b.position.set(-9 + 18 * hash(i, 5), b.geometry.parameters.height / 2, -8 + 7 * hash(i, 6)); b.castShadow = b.receiveShadow = true;
    if (Math.abs(b.position.x) < 1.5 && b.position.z > -4) b.position.x += 3;
    root.add(b);
  }
  const coil = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.3, 16, 40), new THREE.MeshStandardMaterial({ color: "#c0c4cc", metalness: 1, roughness: 0.25 }));
  coil.rotation.x = Math.PI / 2; coil.position.set(2.6, 3.2, -3); coil.castShadow = true; root.add(coil);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 3, 24), new THREE.MeshStandardMaterial({ color: "#b06a2c", metalness: 0.7, roughness: 0.4 }));
  col.position.set(2.6, 1.5, -3); col.castShadow = true; root.add(col);
  const pl = new THREE.PointLight("#9fc0ff", 30, 12, 1.6); pl.position.set(2.6, 3.4, -3); root.add(pl);
  const h = makeHalo("#9fc0ff", 2.4, 1.2); h.position.copy(pl.position); root.add(h);
  const fc = makeFogCard(30, 8, "#40506a", 0.25, 2.1); fc.position.set(0, 3, -6); root.add(fc);
  const dust = new Particles({ count: 900, box: [V(-6, 0.1, -8), V(6, 5, 3)], vel: [0.05, 0.03, 0.02], size: 0.02, color: "#cfe0ff", opacity: 0.6, mode: "dot", wobble: 0.2, additive: true, seed: 3 });
  root.add(dust.mesh);
  const hero = new HeroRig(root, 1.5, 0.5);
  const hp = V(-0.6, 0, -1.5);
  return {
    root, fog, bloom: { intensity: 0.8, threshold: 0.8, radius: 0.62 }, exposure: 1.05,
    update(t, cam) {
      CHAR.uCharTint.value.set(0.95, 0.97, 1.05); CHAR.uCharShade.value = 0.8;
      RIM.uRimR.value.set(0.3, 0.4, 0.7); RIM.uRimL.value.set(0.3, 0.2, 0.1); RIM.uRimW.value = 1;
      const k = smoother(t / 8);
      cam.fov = 42; cam.updateProjectionMatrix();
      cam.position.set(lerp(-1.5, 1.2, k), 1.7, lerp(6.5, 4.6, k)); cam.lookAt(0.6, 1.9, -2);
      pl.intensity = 30 * (0.7 + 0.3 * Math.sin(t * 31) * Math.sin(t * 17));
      const tq = Math.round(t * 12.5) / 12.5; const blink = blinkAt(t, 2);
      hero.update(hp, cam, `b_${tq}_${blink}`, (p) => drawWorldHero(p, { outfit: "general", t: tq, look: 0.6, arm: 0.8, blink, expr: "wow" }));
      (fc.material as THREE.ShaderMaterial).uniforms.uTime.value = t; dust.set(t, fog);
      return { focus: hp.clone().add(V(0, 1.5, 0)), cInf: 8 };
    },
  };
}
