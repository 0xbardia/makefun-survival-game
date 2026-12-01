// Emberwood — the look of the wood: ground, pond, trees, rocks, bushes,
// structures, Wren, the wolves, firelight, rain and the night itself.
// One job: turn the game state into a picture, with a camera that follows
// the player and a darkness overlay that leaves pools of light.
import { CAMPFIRE_LIGHT_RADIUS, WORLD } from './config.js';
import { darknessAt, rainLevel } from './daynight.js';
import { nodeRadius } from './world.js';
import { roundRect } from './hud.js';

export function createCamera(view) {
  return { x: 0, y: 0, width: view.width, height: view.height };
}

export function followCamera(camera, game) {
  const p = game.player;
  camera.x = Math.max(0, Math.min(WORLD.width - camera.width, p.x - camera.width / 2));
  camera.y = Math.max(0, Math.min(WORLD.height - camera.height, p.y - camera.height / 2));
  game.camera = camera;
}

function drawGround(ctx, camera, game) {
  const t = game.time;
  // Mottled grass: a base green with slow-drifting patches of shade.
  ctx.fillStyle = '#4a7a3d';
  ctx.fillRect(camera.x, camera.y, camera.width, camera.height);
  for (let i = 0; i < 90; i += 1) {
    const px = ((i * 173.3 + t * 0) % WORLD.width);
    const py = ((i * 311.7) % WORLD.height);
    if (px < camera.x - 90 || px > camera.x + camera.width + 90) continue;
    if (py < camera.y - 90 || py > camera.y + camera.height + 90) continue;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,180,0.05)';
    ctx.beginPath();
    ctx.ellipse(px, py, 70 + (i % 5) * 12, 46 + (i % 3) * 10, (i % 7) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Grass tufts.
  ctx.strokeStyle = 'rgba(30, 70, 25, 0.55)';
  ctx.lineWidth = 1.5;
  for (const tuft of game.world.tufts) {
    if (tuft.x < camera.x - 20 || tuft.x > camera.x + camera.width + 20) continue;
    if (tuft.y < camera.y - 20 || tuft.y > camera.y + camera.height + 20) continue;
    ctx.beginPath();
    ctx.moveTo(tuft.x - 4, tuft.y);
    ctx.lineTo(tuft.x - 6 + tuft.lean * 10, tuft.y - 9);
    ctx.moveTo(tuft.x, tuft.y);
    ctx.lineTo(tuft.x + tuft.lean * 10, tuft.y - 11);
    ctx.moveTo(tuft.x + 4, tuft.y);
    ctx.lineTo(tuft.x + 6 + tuft.lean * 10, tuft.y - 8);
    ctx.stroke();
  }
  // Wildflowers.
  for (const f of game.world.flowers) {
    if (f.x < camera.x - 10 || f.x > camera.x + camera.width + 10) continue;
    if (f.y < camera.y - 10 || f.y > camera.y + camera.height + 10) continue;
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.arc(f.x, f.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // The pond, with a slow shimmer.
  const pond = game.world.pond;
  ctx.fillStyle = '#3d6f8e';
  ctx.beginPath();
  ctx.ellipse(pond.x, pond.y, pond.r, pond.r * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    const w = 40 + ((t * 12 + i * 47) % 90);
    ctx.beginPath();
    ctx.ellipse(pond.x - 30 + i * 30, pond.y - 10 + i * 14, w, w * 0.28, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawTree(ctx, node, time) {
  const sway = Math.sin(time * 0.9 + node.x * 0.05) * 2;
  ctx.fillStyle = '#5d4126';
  ctx.fillRect(node.x - 4, node.y - 6, 8, 16);
  const shades = ['#2e5d2a', '#356b30', '#2a5226'];
  const base = shades[node.variant % shades.length];
  ctx.fillStyle = base;
  for (const [ox, oy, r] of [[0, -26, 22], [-12, -14, 15], [12, -14, 15]]) {
    ctx.beginPath();
    ctx.arc(node.x + ox + sway * 0.4, node.y + oy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,200,0.12)';
  ctx.beginPath();
  ctx.arc(node.x - 7 + sway * 0.4, node.y - 32, 9, 0, Math.PI * 2);
  ctx.fill();
  if (node.hp < node.maxHp) drawNodeHealth(ctx, node);
}

function drawRock(ctx, node) {
  ctx.fillStyle = '#8b939c';
  ctx.beginPath();
  ctx.moveTo(node.x - 18, node.y + 8);
  ctx.lineTo(node.x - 12, node.y - 12);
  ctx.lineTo(node.x + 6, node.y - 16);
  ctx.lineTo(node.x + 18, node.y + 2);
  ctx.lineTo(node.x + 10, node.y + 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.moveTo(node.x - 12, node.y - 12);
  ctx.lineTo(node.x + 6, node.y - 16);
  ctx.lineTo(node.x + 2, node.y - 4);
  ctx.lineTo(node.x - 8, node.y - 2);
  ctx.closePath();
  ctx.fill();
  if (node.hp < node.maxHp) drawNodeHealth(ctx, node);
}

function drawBush(ctx, node, time) {
  const bob = Math.sin(time * 1.7 + node.y * 0.08) * 1.5;
  ctx.fillStyle = '#3c6b34';
  ctx.beginPath();
  ctx.arc(node.x - 8, node.y + bob, 11, 0, Math.PI * 2);
  ctx.arc(node.x + 8, node.y + bob, 11, 0, Math.PI * 2);
  ctx.arc(node.x, node.y - 6 + bob, 12, 0, Math.PI * 2);
  ctx.fill();
  if (node.hp > 0) {
    ctx.fillStyle = '#c94f6d';
    const berries = node.hp;
    for (let i = 0; i < berries; i += 1) {
      const a = (i / 3) * Math.PI * 2 + 0.6;
      ctx.beginPath();
      ctx.arc(node.x + Math.cos(a) * 8, node.y - 2 + Math.sin(a) * 6 + bob, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (node.hp < node.maxHp) drawNodeHealth(ctx, node);
}

function drawGrassNode(ctx, node) {
  ctx.strokeStyle = '#8fbf6a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = -1; i <= 1; i += 1) {
    ctx.moveTo(node.x + i * 5, node.y + 4);
    ctx.lineTo(node.x + i * 7, node.y - 10 - Math.abs(i) * -2);
  }
  ctx.stroke();
}

function drawNodeHealth(ctx, node) {
  const w = 30;
  const frac = Math.max(0, node.hp / node.maxHp);
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(node.x - w / 2, node.y - 52, w, 5);
  ctx.fillStyle = '#ffd75e';
  ctx.fillRect(node.x - w / 2, node.y - 52, w * frac, 5);
}

function drawStructure(ctx, s, time) {
  if (s.kind === 'shelter') {
    ctx.fillStyle = '#6b4e2e';
    ctx.beginPath();
    ctx.moveTo(s.x - 42, s.y + 18);
    ctx.lineTo(s.x - 30, s.y - 26);
    ctx.lineTo(s.x + 34, s.y - 26);
    ctx.lineTo(s.x + 42, s.y + 18);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#4a3419';
    ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(s.x + i * 14, s.y - 24);
      ctx.lineTo(s.x + i * 16, s.y + 16);
      ctx.stroke();
    }
    ctx.fillStyle = '#2e2113';
    ctx.fillRect(s.x - 14, s.y - 2, 28, 20);
    return;
  }
  // Campfire: stone ring, logs, and a flame that breathes.
  ctx.fillStyle = '#7d838c';
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(s.x + Math.cos(a) * 20, s.y + Math.sin(a) * 14, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#5d4126';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(s.x - 12, s.y - 4);
  ctx.lineTo(s.x + 12, s.y + 4);
  ctx.moveTo(s.x + 12, s.y - 4);
  ctx.lineTo(s.x - 12, s.y + 4);
  ctx.stroke();
  if (s.lit && s.fuel > 0) {
    const flicker = 1 + Math.sin(time * 9 + s.x) * 0.12 + Math.sin(time * 23) * 0.08;
    // A soft glow behind the flame, so the fire reads even in daylight.
    const glow = ctx.createRadialGradient(s.x, s.y - 8, 4, s.x, s.y - 8, 54 * flicker);
    glow.addColorStop(0, 'rgba(255, 170, 60, 0.4)');
    glow.addColorStop(1, 'rgba(255, 170, 60, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(s.x, s.y - 8, 54 * flicker, 0, Math.PI * 2);
    ctx.fill();
    // A teardrop flame, layered: outer orange, mid gold, inner pale heart.
    const flame = (scale, color) => {
      const h = 26 * scale * flicker;
      const w = 11 * scale * flicker;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y - 8 - h);
      ctx.quadraticCurveTo(s.x + w, s.y - 8 - h * 0.45, s.x + w * 0.7, s.y - 2);
      ctx.quadraticCurveTo(s.x, s.y + 5, s.x - w * 0.7, s.y - 2);
      ctx.quadraticCurveTo(s.x - w, s.y - 8 - h * 0.45, s.x, s.y - 8 - h);
      ctx.fill();
    };
    flame(1, '#e85d1f');
    flame(0.68, '#ff9a2e');
    flame(0.38, '#ffe08a');
    // Rising embers.
    ctx.fillStyle = '#ffcf5e';
    for (let i = 0; i < 4; i += 1) {
      const ey = s.y - 18 - ((time * 22 + i * 17) % 46);
      const ex = s.x + Math.sin(time * 3 + i * 2.4) * 7;
      ctx.globalAlpha = 1 - (s.y - 18 - ey) / 46;
      ctx.fillRect(ex, ey, 2.5, 2.5);
    }
    ctx.globalAlpha = 1;
  } else {
    ctx.fillStyle = 'rgba(20,20,20,0.6)';
    ctx.beginPath();
    ctx.arc(s.x, s.y - 4, 8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlayer(ctx, game, time) {
  const p = game.player;
  const bob = Math.sin(p.steps) * 2;
  ctx.save();
  ctx.translate(p.x, p.y + bob * 0.3);
  if (p.hurtFlash > 0) {
    ctx.globalAlpha = 0.6 + 0.4 * Math.sin(time * 40);
  }
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 13, 15, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // A warm outline ring so Wren reads against the grass.
  ctx.strokeStyle = 'rgba(20, 14, 8, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, -2, 16, 15, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Cloak, bright rust so the player is the warmest shape on the screen.
  ctx.fillStyle = '#b0612f';
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.quadraticCurveTo(15, -7, 13, 11);
  ctx.lineTo(-13, 11);
  ctx.quadraticCurveTo(-15, -7, 0, -16);
  ctx.fill();
  // Belt and trim.
  ctx.strokeStyle = '#f2d06b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-11, 4);
  ctx.lineTo(11, 4);
  ctx.stroke();
  // Hood and face.
  ctx.fillStyle = '#7a4522';
  ctx.beginPath();
  ctx.arc(0, -13, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f0c08f';
  ctx.beginPath();
  ctx.arc(Math.cos(p.dir) * 2.5, -13 + Math.sin(p.dir) * 2.5, 6, 0, Math.PI * 2);
  ctx.fill();
  // The stone axe, carried at the side when it is owned.
  if (game.inv.axe) {
    const ax = Math.cos(p.dir + 0.9) * 14;
    const ay = Math.sin(p.dir + 0.9) * 14;
    ctx.strokeStyle = '#5d4126';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(ax + Math.cos(p.dir) * 8, ay + Math.sin(p.dir) * 8);
    ctx.stroke();
    ctx.fillStyle = '#9aa3ad';
    ctx.beginPath();
    ctx.arc(ax + Math.cos(p.dir) * 10, ay + Math.sin(p.dir) * 10, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // The swing arc, while swinging.
  if (p.swingTimer > 0) {
    ctx.strokeStyle = 'rgba(255, 240, 180, 0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 36, p.swingAngle - 0.9, p.swingAngle + 0.9);
    ctx.stroke();
  }
  ctx.restore();
}

function drawWolf(ctx, wolf, time) {
  const run = Math.sin(time * 11 + wolf.phase) * 3;
  ctx.save();
  ctx.translate(wolf.x, wolf.y);
  if (wolf.flash > 0) ctx.globalAlpha = 0.55;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 10, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6f7680';
  ctx.beginPath();
  ctx.ellipse(0, 0, 17, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  // Head, ears, snout — facing the player is implied by the head offset.
  const hx = 16;
  ctx.beginPath();
  ctx.arc(hx, -3, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(hx - 3, -9);
  ctx.lineTo(hx - 1, -15);
  ctx.lineTo(hx + 3, -9);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(hx + 3, -9);
  ctx.lineTo(hx + 6, -14);
  ctx.lineTo(hx + 8, -8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3a3f46';
  ctx.beginPath();
  ctx.arc(hx + 6, -2, 2.2, 0, Math.PI * 2);
  ctx.fill();
  // Eyes: two amber glints, the thing you see first at night.
  ctx.fillStyle = '#ffb02e';
  ctx.beginPath();
  ctx.arc(hx + 3, -5, 1.6, 0, Math.PI * 2);
  ctx.arc(hx + 3, -1, 1.6, 0, Math.PI * 2);
  ctx.fill();
  // Tail and legs.
  ctx.strokeStyle = '#6f7680';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-16, -2);
  ctx.quadraticCurveTo(-24, -6 + run, -22, 2);
  ctx.stroke();
  ctx.lineWidth = 3;
  for (const [lx, lo] of [[-10, 0], [-4, run], [6, -run], [11, 0]]) {
    ctx.beginPath();
    ctx.moveTo(lx, 6);
    ctx.lineTo(lx + lo * 0.4, 12);
    ctx.stroke();
  }
  // Health ticks over a wounded wolf.
  if (wolf.hp < 30) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(-14, -24, 28, 4);
    ctx.fillStyle = '#e05a5a';
    ctx.fillRect(-14, -24, 28 * (wolf.hp / 30), 4);
  }
  ctx.restore();
}

function drawRain(ctx, camera, game, level) {
  if (level <= 0) return;
  ctx.save();
  ctx.strokeStyle = `rgba(180, 200, 230, ${0.35 * level})`;
  ctx.lineWidth = 1.5;
  const t = game.time * 520;
  for (let i = 0; i < 90; i += 1) {
    const x = ((i * 137.5 + t * 0.35) % (camera.width + 40)) - 20;
    const y = ((i * 89.3 + t) % (camera.height + 40)) - 20;
    ctx.beginPath();
    ctx.moveTo(camera.x + x, camera.y + y);
    ctx.lineTo(camera.x + x - 6, camera.y + y + 16);
    ctx.stroke();
  }
  ctx.restore();
}

/** Paint the night over the world, then cut pools of light back out. The
 *  dark is painted on a scratch canvas first: erasing on the main canvas
 *  would punch holes through the world underneath. */
let scratch = null;
function drawDarkness(ctx, camera, game) {
  const darkness = darknessAt(game);
  if (darkness <= 0.01) return;
  if (!scratch) {
    scratch = document.createElement('canvas');
  }
  if (scratch.width !== camera.width || scratch.height !== camera.height) {
    scratch.width = camera.width;
    scratch.height = camera.height;
  }
  const sctx = scratch.getContext('2d');
  sctx.clearRect(0, 0, camera.width, camera.height);
  sctx.fillStyle = `rgba(6, 10, 26, ${darkness * 0.92})`;
  sctx.fillRect(0, 0, camera.width, camera.height);
  // Light pools: the player, every lit fire. 'destination-out' erases the dark.
  sctx.globalCompositeOperation = 'destination-out';
  const ox = camera.x;
  const oy = camera.y;
  const lights = [{ x: game.player.x - ox, y: game.player.y - oy, r: 150 }];
  for (const s of game.structures) {
    if (s.kind === 'campfire' && s.lit && s.fuel > 0) {
      const flicker = 1 + Math.sin(game.time * 7 + s.x) * 0.06;
      lights.push({ x: s.x - ox, y: s.y - oy, r: CAMPFIRE_LIGHT_RADIUS * flicker });
    }
  }
  for (const light of lights) {
    const grad = sctx.createRadialGradient(light.x, light.y, 10, light.x, light.y, light.r);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(0.7, 'rgba(0,0,0,0.75)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    sctx.fillStyle = grad;
    sctx.beginPath();
    sctx.arc(light.x, light.y, light.r, 0, Math.PI * 2);
    sctx.fill();
  }
  sctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(scratch, camera.x, camera.y);
}

/** After the night is painted, the wolves' eyes shine through it: two amber
 *  glints per wolf, so the threat reads even where the dark is deepest. */
function drawWolfEyeGlints(ctx, game) {
  if (darknessAt(game) < 0.05) return;
  ctx.save();
  ctx.shadowColor = '#ffb02e';
  ctx.shadowBlur = 9;
  ctx.fillStyle = '#ffcf5e';
  for (const wolf of game.wolves) {
    if (wolf.hp <= 0) continue;
    ctx.beginPath();
    ctx.arc(wolf.x + 19, wolf.y - 8, 2.4, 0, Math.PI * 2);
    ctx.arc(wolf.x + 19, wolf.y - 4, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Draw one frame of the world. `view` is the canvas size in CSS pixels. */
export function drawWorld(ctx, game, camera, view) {
  ctx.save();
  ctx.translate(-camera.x, -camera.y);
  drawGround(ctx, camera, game);
  // Y-sorted draw: things lower on the screen overlap things above them.
  const drawables = [];
  for (const node of game.world.nodes) {
    if (node.hp <= 0) continue;
    if (node.x < camera.x - 60 || node.x > camera.x + camera.width + 60) continue;
    if (node.y < camera.y - 80 || node.y > camera.y + camera.height + 60) continue;
    drawables.push({ y: node.y, draw: () => {
      if (node.kind === 'tree') drawTree(ctx, node, game.time);
      else if (node.kind === 'rock') drawRock(ctx, node);
      else if (node.kind === 'bush') drawBush(ctx, node, game.time);
      else drawGrassNode(ctx, node);
    } });
  }
  for (const s of game.structures) {
    drawables.push({ y: s.y, draw: () => drawStructure(ctx, s, game.time) });
  }
  for (const wolf of game.wolves) {
    drawables.push({ y: wolf.y, draw: () => drawWolf(ctx, wolf, game.time) });
  }
  drawables.push({ y: game.player.y, draw: () => drawPlayer(ctx, game, game.time) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();
  drawRain(ctx, camera, game, rainLevel(game));
  drawDarkness(ctx, camera, game);
  drawWolfEyeGlints(ctx, game);
  ctx.restore();
}
