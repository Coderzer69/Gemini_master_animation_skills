# Zach D. Films Engine API Reference

## src/shots.js structure

```js
const CAPTIONS = [[start, "text", end?], ...];
const FADES = [[start, end], ...];  // dips to black
const DURATION = <total seconds>;

function shot1({makeStage}) {
  const {scene, camera} = makeStage();
  // build scene
  return {
    scene, camera,
    update(t) {
      // t = seconds inside this shot
      // must depend only on t, no persistent state
      return {dof: {focus:5, aperture:0.02}, bloom: 0.4, exposure: 1.0};
    }
  };
}

const SHOTS = [
  {start: 0, end: 3.2, build: shot1},
  ...
];
```

## src/human.js

`makeHuman(outfit)` — outfit: `'vest'`, `'chainmail'`, `'plate'`, `'knight'`, `'archer'`

Pose joints: `pelvis spine chest neck head lSh lEl lWr rSh rEl rWr lHip lKn lAn rHip rKn rAn`

Methods:
- `setPose({joint: [x, y, z]})` — set joint rotations
- `setMouth(0..1)` — 0 = closed, 1 = fully open
- `lerpPose(poseA, poseB, t)` — interpolate between poses
- `standArmor(kind)` — preset standing pose for armour type

## src/props.js

Available props: `pistol`, `gunArm`, `bullet` (with flatten morph), `sword`, `shield`, `mace`, `arrow`, `bow`, `stand`, `glowSprite`, `sparks`, `streak`, `rippleOverlay`

`rippleOverlay` needs one mesh to sit on. For a multi-part target, give it an invisible disc with shadows off.

New props: small functions returning `THREE.Group`.

## src/anim.js

- `kf(t, [[t0,v0],[t1,v1],...], ease)` — keyframes
- `range(t, start, end)` → 0..1 clamped within that window
- `cam(fov)` — make a camera at given FOV (default 34)
- `place(camera, pos, lookAt)` — position camera
- `shake(camera, t, amplitude)` — camera shake
- `ikArm(shoulder, elbow, wrist, target)` — 2-bone IK for grabbing

## Caption band

At 9:16 (1080x1920), the caption band is approximately y 950 to 1030 in the internal 1280px render height. Keep faces and props clear of this band.

Frame is narrow at fov 34: ~19° wide. Keep projectiles in frame by riding behind them.
