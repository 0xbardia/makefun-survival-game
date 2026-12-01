// Emberwood — the heads-up display: health, hunger and warmth bars, the
// clock, the pack, crafting hints, and the messages. One job: draw the
// game's state on top of the world, in the same hand-drawn art as the world.
import { ITEM_COLORS, ITEM_LABELS, RECIPES } from './config.js';
import { canAfford } from './inventory.js';
import { inventoryList } from './inventory.js';
import { gameStatus } from './engine.js';

function bar(ctx, x, y, w, h, fraction, fill, label, valueText) {
  ctx.save();
  ctx.fillStyle = 'rgba(12, 16, 12, 0.72)';
  roundRect(ctx, x - 4, y - 4, w + 8, h + 8, 7);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, x, y, w, h, 4);
  ctx.fill();
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, Math.max(0, w * Math.min(1, Math.max(0, fraction))), h, 4);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 8, y + h / 2 + 0.5);
  ctx.textAlign = 'right';
  ctx.fillText(valueText, x + w - 8, y + h / 2 + 0.5);
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawClock(ctx, game, cx, y) {
  const status = gameStatus(game);
  ctx.save();
  ctx.fillStyle = 'rgba(12, 16, 12, 0.72)';
  roundRect(ctx, cx - 130, y - 20, 260, 40, 10);
  ctx.fill();
  // A little sun/moon dial: an arc the sun crosses by day, the moon by night.
  const t = status.timeOfDay / 240;
  const angle = Math.PI * (1 - t);
  const dialX = cx - 100;
  const dialY = y;
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(dialX, dialY + 8, 12, Math.PI, 0);
  ctx.stroke();
  const orbX = dialX + Math.cos(angle) * 12;
  const orbY = dialY + 8 - Math.sin(angle) * 12;
  ctx.fillStyle = status.phase === 'Night' ? '#e8e4d2' : '#ffd75e';
  ctx.beginPath();
  ctx.arc(orbX, orbY, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(status.clock, cx - 78, y + 1);
  ctx.restore();
}

function drawInventoryBar(ctx, game, view) {
  const items = inventoryList(game.inv);
  const slotW = 92;
  const totalW = items.length * slotW + 8;
  const x0 = (view.width - totalW) / 2;
  const y = view.height - 54;
  ctx.save();
  ctx.fillStyle = 'rgba(12, 16, 12, 0.72)';
  roundRect(ctx, x0 - 8, y - 8, totalW + 16, 48, 10);
  ctx.fill();
  items.forEach((item, i) => {
    const x = x0 + i * slotW;
    ctx.fillStyle = ITEM_COLORS[item.kind];
    ctx.beginPath();
    ctx.arc(x + 16, y + 16, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(item.label, x + 30, y + 10);
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(String(item.count), x + 30, y + 26);
  });
  ctx.restore();
}

function drawCraftHints(ctx, game, view) {
  const y = view.height - 96;
  ctx.save();
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const hints = Object.values(RECIPES).map((r) => {
    if (r.label === 'Stone Axe' && game.inv.axe) return { text: `[${r.key}] ${r.label} — equipped`, ok: true };
    const ok = canAfford(game.inv, r.cost);
    return { text: `[${r.key}] ${r.label} — ${ok ? 'ready' : 'need ' + Object.entries(r.cost).map(([k, v]) => `${v} ${ITEM_LABELS[k].toLowerCase()}`).join(' + ')}`, ok };
  });
  hints.push({ text: '[4] Cook meal at a fire (3 berries) — [F] eat berries — [E] use fire / shelter', ok: game.inv.berry >= 3 });
  const text = hints.map((h) => h.text).join('   •   ');
  const w = ctx.measureText(text).width + 24;
  ctx.fillStyle = 'rgba(12, 16, 12, 0.6)';
  roundRect(ctx, (view.width - w) / 2, y - 13, w, 26, 8);
  ctx.fill();
  ctx.fillStyle = '#f2ead8';
  ctx.fillText(text, view.width / 2, y + 1);
  ctx.restore();
}

function drawMessages(ctx, game, view) {
  ctx.save();
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const recent = game.messages.slice(-4);
  recent.forEach((m, i) => {
    const age = game.time - m.t;
    const alpha = Math.max(0, Math.min(1, 1.6 - age / 12));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#fff';
    ctx.fillText(m.text, 18, view.height - 130 - (recent.length - 1 - i) * 20);
  });
  ctx.restore();
}

function drawControlsHint(ctx, view) {
  ctx.save();
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('WASD move • Click to chop / fight • E use • 1/2/3 craft • 4 cook • F eat', view.width - 16, 22);
  ctx.restore();
}

/** The full in-play HUD. */
export function drawHUD(ctx, game, view) {
  const p = game.player;
  const x = 16;
  let y = 16;
  bar(ctx, x, y, 230, 18, p.hp / 100, '#d84a4a', 'Health', `${Math.ceil(p.hp)}`);
  y += 26;
  bar(ctx, x, y, 230, 18, p.hunger / 100, '#e08a3c', 'Hunger', `${Math.ceil(p.hunger)}`);
  y += 26;
  bar(ctx, x, y, 230, 18, p.warmth / 100, '#5aa3d8', 'Warmth', `${Math.ceil(p.warmth)}`);
  drawClock(ctx, game, view.width / 2, 34);
  drawInventoryBar(ctx, game, view);
  drawCraftHints(ctx, game, view);
  drawMessages(ctx, game, view);
  drawControlsHint(ctx, view);
  if (game.inv.axe) {
    ctx.save();
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd75e';
    ctx.fillText('Stone Axe equipped', 18, y + 38);
    ctx.restore();
  }
}

/** The title screen, drawn over the living world. */
export function drawTitle(ctx, game, view) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 12, 10, 0.45)';
  ctx.fillRect(0, 0, view.width, view.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f7ead0';
  ctx.font = 'bold 84px Georgia, serif';
  ctx.fillText('EMBERWOOD', view.width / 2, view.height / 2 - 96);
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillStyle = '#d8c9a3';
  ctx.fillText('A forager. A wood. One long night at a time.', view.width / 2, view.height / 2 - 52);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#f2ead8';
  const lines = [
    'Gather wood, stone, berries and fiber by day.',
    'Craft a campfire, a stone axe and a lean-to — then hold the night against the wolves.',
    'Eat to stay fed, stay warm, and see how many dawns you can greet.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, view.width / 2, view.height / 2 + 6 + i * 26));
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = '#ffd75e';
  ctx.fillText('Click or press Enter to begin', view.width / 2, view.height / 2 + 116);
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(242, 234, 216, 0.8)';
  ctx.fillText('WASD move  •  Mouse aim, click to chop and fight  •  E use fire / shelter  •  1 campfire  2 axe  3 shelter  4 cook  •  F eat berries', view.width / 2, view.height / 2 + 150);
  ctx.restore();
}

/** The game-over screen. */
export function drawGameOver(ctx, game, view) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 8, 10, 0.62)';
  ctx.fillRect(0, 0, view.width, view.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f7ead0';
  ctx.font = 'bold 56px Georgia, serif';
  ctx.fillText('The wood keeps your story.', view.width / 2, view.height / 2 - 60);
  ctx.font = '20px Georgia, serif';
  ctx.fillStyle = '#d8c9a3';
  ctx.fillText(game.overReason || '', view.width / 2, view.height / 2 - 16);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#f2ead8';
  ctx.fillText(
    `You survived ${game.stats.daysSurvived} night${game.stats.daysSurvived === 1 ? '' : 's'}  •  gathered ${game.stats.gathered} things  •  crafted ${game.stats.crafted}  •  drove off ${game.stats.wolvesSlain} wolves`,
    view.width / 2, view.height / 2 + 28,
  );
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillStyle = '#ffd75e';
  ctx.fillText('Press R to try again', view.width / 2, view.height / 2 + 72);
  ctx.restore();
}
