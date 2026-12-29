// Zero-overhead GPU Directional Camera-Velocity Motion Blur Effect for fast whip-pans, flying swoops & dives.
// Computes 9-tap directional blur along screen-space velocity (uVel.xy) + radial zoom blur (uZoom) whenever
// camera motion exceeds threshold, staying 100% razor-sharp on slow/steady shots at zero extra render passes.
import * as THREE from "three";
import { BlendFunction, Effect } from "postprocessing";

const FRAG = /* glsl */ `
uniform vec2 uVel;
uniform float uZoom;
uniform float uMaxPx;

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  float mag = length(uVel) + abs(uZoom) * 0.5;
  if (mag < 0.0015) {
    outputColor = inputColor;
    return;
  }
  vec2 rad = (uv - vec2(0.5)) * uZoom;
  vec2 dir = uVel + rad;
  float len = length(dir);
  float cap = uMaxPx / max(resolution.x, 1.0);
  if (len > cap) dir *= cap / len;

  vec4 sum = vec4(0.0);
  const int SAMPLES = 9;
  for (int i = 0; i < SAMPLES; i++) {
    float f = (float(i) / float(SAMPLES - 1)) - 0.5;
    vec2 suv = clamp(uv + dir * f, vec2(0.001), vec2(0.999));
    sum += texture2D(inputBuffer, suv);
  }
  outputColor = sum / float(SAMPLES);
}
`;

export class CameraMotionBlurEffect extends Effect {
  constructor(maxPx = 42) {
    super("CameraMotionBlurEffect", FRAG, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map<string, THREE.Uniform>([
        ["uVel", new THREE.Uniform(new THREE.Vector2(0, 0))],
        ["uZoom", new THREE.Uniform(0)],
        ["uMaxPx", new THREE.Uniform(maxPx)],
      ]),
    });
  }

  /** Set screen-space velocity (UV delta per frame) and radial zoom blur intensity */
  setMotion(vx: number, vy: number, zoom = 0) {
    (this.uniforms.get("uVel")!.value as THREE.Vector2).set(vx, vy);
    this.uniforms.get("uZoom")!.value = zoom;
  }
}

/** Measure screen-space velocity (UV delta/frame) between two camera states at a reference focus point */
export function computeCameraBlur(
  camPrev: { pos: THREE.Vector3; quat: THREE.Quaternion; fov: number },
  camNow: THREE.PerspectiveCamera,
  focusWorld: THREE.Vector3,
  strength = 0.55
): { vx: number; vy: number; zoom: number } {
  const tmpCam = camNow.clone();
  tmpCam.position.copy(camPrev.pos);
  tmpCam.quaternion.copy(camPrev.quat);
  tmpCam.fov = camPrev.fov;
  tmpCam.updateProjectionMatrix();
  tmpCam.updateMatrixWorld();

  const p0 = focusWorld.clone().project(tmpCam);
  const p1 = focusWorld.clone().project(camNow);

  const dx = (p1.x - p0.x) * 0.5;
  const dy = (p1.y - p0.y) * 0.5;

  // Threshold out gentle drifting (<0.011 UV/frame ~ 12 px) so calm shots stay crisp; blur kicks in on fast swoops/whips
  const speed = Math.hypot(dx, dy);
  const ramp = Math.max(0, Math.min(1, (speed - 0.011) / 0.035));
  const dDist = camPrev.pos.distanceTo(focusWorld) - camNow.position.distanceTo(focusWorld);
  const fovDelta = Math.abs(camNow.fov - camPrev.fov);
  const zoomRaw = (dDist * 0.012 + fovDelta * 0.008) * strength;
  const zoomRamp = Math.max(0, Math.min(1, (Math.abs(zoomRaw) - 0.006) / 0.02));

  return {
    vx: dx * strength * ramp,
    vy: dy * strength * ramp,
    zoom: zoomRaw * zoomRamp,
  };
}
