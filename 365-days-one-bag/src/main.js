import { buildTimeline, TOTAL_FRAMES } from './timeline.js';
import { drawBackdrop, drawStructureAndFloor, drawBagAndChain, drawParticles } from './draw_world.js';
import { drawFighters } from './draw_fighter.js';
import { drawLaneDividers, drawSpeedLines, drawFloatingCaptions, drawTopHud, drawTransitionCard, drawEndSlam } from './draw_hud.js';

const W = 1080, H = 1920;
const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');

// Offscreen canvas for instant 1-frame B&W inverted impact flash
const bufCanvas = document.createElement('canvas');
bufCanvas.width = W;
bufCanvas.height = H;
const bctx = bufCanvas.getContext('2d');

const { frames } = buildTimeline();
window.TOTAL_FRAMES = TOTAL_FRAMES;

window.renderFrame = (fIdx) => {
  const f = Math.max(0, Math.min(TOTAL_FRAMES - 1, Math.round(fIdx)));
  const state = frames[f];

  // If on pure black transition card, draw card directly
  if (state.seg.card) {
    drawTransitionCard(ctx, state);
    return f;
  }

  // Render scene into offscreen buffer first (so we can apply camera zoom + B&W impact inversion cleanly)
  bctx.clearRect(0, 0, W, H);
  bctx.save();
  bctx.translate(W * 0.5 + state.camShakeX, H * 0.5 + state.camShakeY);
  bctx.scale(state.camZoom, state.camZoom);
  bctx.translate(-state.camFocusX, -state.camFocusY);

  drawBackdrop(bctx, state);
  drawLaneDividers(bctx);
  drawStructureAndFloor(bctx, state);
  for (let i = 0; i < 3; i++) drawBagAndChain(bctx, i, state);
  drawFighters(bctx, state);
  drawParticles(bctx, state);
  drawFloatingCaptions(bctx, state);
  bctx.restore();

  // Copy buffer to main canvas (with 1-frame stark B&W inverted impact flash on hero climax frames!)
  ctx.clearRect(0, 0, W, H);
  if (state.bwFlash) {
    ctx.save();
    ctx.filter = 'invert(1) grayscale(1) contrast(2.3)';
    ctx.drawImage(bufCanvas, 0, 0);
    ctx.restore();
  } else {
    ctx.drawImage(bufCanvas, 0, 0);
  }

  // Unshaken radial speed lines + Top HUD + Final End Slam
  drawSpeedLines(ctx, state.speedLines);
  drawTopHud(ctx, state);
  drawEndSlam(ctx, state);
  return f;
};

const qs = new URLSearchParams(location.search);
window.ready = document.fonts.ready.then(() => true);
if (qs.has('f')) {
  window.ready.then(() => window.renderFrame(parseInt(qs.get('f'), 10)));
}
