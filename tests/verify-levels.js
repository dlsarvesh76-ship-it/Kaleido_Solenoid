/* Automated syntax & solvability verification for all 15 Kaleido Solenoid levels */
const fs = require('fs');
const vm = require('vm');
const path = require('path');

const root = path.resolve(__dirname, '..');
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, 'js', 'levels.js'), 'utf8'), sandbox);

const levels = sandbox.window.KALEIDO_LEVELS;
const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

function normDeg(d) {
  let x = d % 360;
  if (x > 180) x -= 360;
  if (x <= -180) x += 360;
  return x;
}

function angleInArc(a, s, e) {
  const aa = ((a % 360) + 360) % 360;
  const ss = ((s % 360) + 360) % 360;
  const ee = ((e % 360) + 360) % 360;
  return ss <= ee ? (aa >= ss && aa <= ee) : (aa >= ss || aa <= ee);
}

function hitBarrier(barriers, x1, y1, x2, y2) {
  const rP = Math.hypot(x1, y1);
  const rC = Math.hypot(x2, y2);
  const aC = normDeg(Math.atan2(y2, x2) * RAD2DEG);
  for (const b of barriers) {
    if (b.type === 'arc') {
      const crossed = (rP <= b.r && rC >= b.r) || (rP >= b.r && rC <= b.r) || Math.abs(rC - b.r) < 0.022;
      if (crossed && angleInArc(aC, b.startAngle, b.endAngle)) return true;
    } else if (b.type === 'radial') {
      if (rC >= b.rMin && rC <= b.rMax && Math.abs(normDeg(aC - b.angle)) < 4.5) return true;
    }
  }
  return false;
}

function canHitTarget(lvl, target, activatedSet) {
  const tideSign = lvl.tideMode === 'FLOOD' ? -1 : (lvl.tideMode === 'CALM' ? 0 : 1);
  const tideTurn = tideSign * (lvl.tideStrength || 0);
  const s = lvl.shards[0];
  const rOpts = s.movable ? [s.r, 0.32, 0.44, 0.70, 0.80] : [s.r];
  const angOpts = s.movable ? [s.angle, target.angle, normDeg(target.angle + 180)] : [s.angle];

  for (const sr of rOpts) {
    for (const sang of angOpts) {
      for (let aim = -180; aim < 180; aim += 4) {
        let x = Math.cos(sang * DEG2RAD) * sr;
        let y = Math.sin(sang * DEG2RAD) * sr;
        let vx = Math.cos(aim * DEG2RAD) * 0.95;
        let vy = Math.sin(aim * DEG2RAD) * 0.95;
        let ok = false;

        for (let step = 0; step < 80; step++) {
          const dt = 0.025;
          if (tideTurn !== 0) {
            const c = Math.cos(tideTurn * dt);
            const sn = Math.sin(tideTurn * dt);
            const nx = vx * c - vy * sn;
            const ny = vx * sn + vy * c;
            vx = nx;
            vy = ny;
          }
          const px = x;
          const py = y;
          x += vx * dt;
          y += vy * dt;
          if (hitBarrier(lvl.barriers, px, py, x, y)) break;

          let hitWrong = false;
          for (const t of lvl.targets) {
            if (activatedSet.has(t.order)) continue;
            const tx = Math.cos(t.angle * DEG2RAD) * t.r;
            const ty = Math.sin(t.angle * DEG2RAD) * t.r;
            if (Math.hypot(x - tx, y - ty) <= 0.093) {
              if (t.order === target.order) ok = true;
              else hitWrong = true;
              break;
            }
          }
          if (ok) return true;
          if (hitWrong || Math.hypot(x, y) > 1.06) break;
        }
      }
    }
  }
  return false;
}

if (!Array.isArray(levels) || levels.length !== 15) {
  throw new Error(`Expected 15 levels, got ${levels ? levels.length : 0}`);
}

for (const lvl of levels) {
  if (!lvl.tier || typeof lvl.tier !== 'string') {
    throw new Error(`Level ${lvl.id} is missing tier metadata`);
  }
  const minCost = lvl.targets.length * lvl.pulseCost;
  if (lvl.maxEnergy < minCost) {
    throw new Error(`Level ${lvl.id} has insufficient energy (${lvl.maxEnergy} < ${minCost})`);
  }
  const act = new Set();
  for (let o = 1; o <= lvl.targets.length; o++) {
    const t = lvl.targets.find((x) => x.order === o);
    if (!t) throw new Error(`Level ${lvl.id} missing target order ${o}`);
    if (!canHitTarget(lvl, t, act)) {
      throw new Error(`Level ${lvl.id} target ${o} is unreachable!`);
    }
    act.add(o);
  }
  console.log(`Level ${lvl.id} (${lvl.name}): OK (${lvl.targets.length} targets verified)`);
}
console.log('ALL 15 LEVELS VERIFIED SOLVABLE');
