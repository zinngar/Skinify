import { PlayerAnimation, type PlayerObject } from 'skinview3d';

/** Arms up and down in turn, a bounce and a hip sway. */
export class DanceAnimation extends PlayerAnimation {
  protected animate(player: PlayerObject): void {
    const t = this.progress * 6;
    const s = player.skin;
    const beat = Math.sin(t * 2);
    player.position.y = Math.abs(beat) * 0.8;
    s.body.rotation.y = Math.sin(t) * 0.25;
    s.head.rotation.y = Math.sin(t) * 0.35;
    s.head.rotation.z = Math.sin(t * 2) * 0.12;
    // One arm up, the other out, swapping each bar
    const up = Math.sin(t) > 0;
    s.rightArm.rotation.x = up ? Math.PI : 0;
    s.rightArm.rotation.z = up ? 0.3 + Math.sin(t * 4) * 0.25 : -0.4 - Math.abs(beat) * 0.3;
    s.leftArm.rotation.x = up ? 0 : Math.PI;
    s.leftArm.rotation.z = up ? 0.4 + Math.abs(beat) * 0.3 : -0.3 - Math.sin(t * 4) * 0.25;
    s.rightLeg.rotation.x = Math.max(0, beat) * -0.5;
    s.leftLeg.rotation.x = Math.max(0, -beat) * -0.5;
    player.cape.rotation.x = 0.2 + Math.abs(beat) * 0.15;
  }
}

/** A big overhead swing with the right arm, then a recovery. */
export class SwingAnimation extends PlayerAnimation {
  protected animate(player: PlayerObject): void {
    const s = player.skin;
    const phase = (this.progress * 0.9) % 1;
    // 0–0.45 wind up, 0.45–0.6 strike, 0.6–1 recover
    const ease = (x: number) => x * x * (3 - 2 * x);
    let arm: number;
    if (phase < 0.45) arm = -ease(phase / 0.45) * 2.8;
    else if (phase < 0.6) arm = -2.8 + ease((phase - 0.45) / 0.15) * 3.6;
    else arm = 0.8 - ease((phase - 0.6) / 0.4) * 0.8;
    s.rightArm.rotation.x = arm;
    s.rightArm.rotation.z = -0.15;
    s.body.rotation.y = -arm * 0.12;
    s.head.rotation.y = -arm * 0.06;
    s.leftArm.rotation.x = 0.4 + arm * 0.1;
    s.leftArm.rotation.z = 0.15;
    // Feet planted: front foot forward
    s.rightLeg.rotation.x = -0.25;
    s.leftLeg.rotation.x = 0.25;
    player.cape.rotation.x = 0.15 + Math.max(0, arm) * 0.15;
  }
}

/** Both arms up, jumping for joy. */
export class CheerAnimation extends PlayerAnimation {
  protected animate(player: PlayerObject): void {
    const s = player.skin;
    const t = this.progress * 8;
    const jump = Math.max(0, Math.sin(t));
    player.position.y = jump * 2.2;
    s.rightArm.rotation.x = Math.PI;
    s.leftArm.rotation.x = Math.PI;
    s.rightArm.rotation.z = 0.35 + Math.sin(t * 2) * 0.12;
    s.leftArm.rotation.z = -0.35 - Math.sin(t * 2) * 0.12;
    s.rightLeg.rotation.x = -jump * 0.3;
    s.leftLeg.rotation.x = jump * 0.3;
    s.head.rotation.x = -0.2 - jump * 0.1;
    player.cape.rotation.x = 0.1 + jump * 0.4;
  }
}

/** Sitting on the ground, legs out, gently looking around. */
export class SitAnimation extends PlayerAnimation {
  protected animate(player: PlayerObject): void {
    const s = player.skin;
    const t = this.progress * 1.5;
    player.position.y = -10;
    s.rightLeg.rotation.x = -Math.PI / 2;
    s.leftLeg.rotation.x = -Math.PI / 2;
    s.rightLeg.rotation.y = 0.2;
    s.leftLeg.rotation.y = -0.2;
    s.rightArm.rotation.x = -0.6;
    s.leftArm.rotation.x = -0.6;
    s.head.rotation.y = Math.sin(t) * 0.5;
    s.head.rotation.x = Math.sin(t * 0.7) * 0.1;
    player.cape.rotation.x = 0.05;
  }
}

/** Joint angles (degrees) for a pose you set with sliders. */
export interface PoseAngles {
  headTurn: number; headTilt: number;
  rightArm: number; leftArm: number; armSpread: number;
  rightLeg: number; leftLeg: number;
  turn: number;
}
export const DEFAULT_POSE: PoseAngles = { headTurn: 0, headTilt: 0, rightArm: 0, leftArm: 0, armSpread: 0, rightLeg: 0, leftLeg: 0, turn: 0 };

/** Holds whatever angles `angles` has (read every frame, so sliders apply at once). */
export class CustomPose extends PlayerAnimation {
  private angles: { current: PoseAngles };
  constructor(angles: { current: PoseAngles }) {
    super();
    this.angles = angles;
  }
  protected animate(player: PlayerObject): void {
    const a = this.angles.current;
    const r = Math.PI / 180;
    const s = player.skin;
    s.head.rotation.y = a.headTurn * r;
    s.head.rotation.x = -a.headTilt * r;
    // positive = forward/up
    s.rightArm.rotation.x = -a.rightArm * r;
    s.leftArm.rotation.x = -a.leftArm * r;
    s.rightArm.rotation.z = -a.armSpread * r;
    s.leftArm.rotation.z = a.armSpread * r;
    s.rightLeg.rotation.x = -a.rightLeg * r;
    s.leftLeg.rotation.x = -a.leftLeg * r;
    player.rotation.y = a.turn * r; // the whole model (arms aren't attached to the body)
  }
}
