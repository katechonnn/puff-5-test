// ─── V5: GLITCH / RGB SPLIT ───────────────────────────────────────────────────
// Three additive passes (R, G, B) each offset horizontally.
// Inflation widens the split and triggers horizontal band glitches.
// VHS scanlines + noise static overlay. Phosphor green tint at rest.
// Paste into editor.p5js.org and run.

const WORD        = "SCARED";
const SAMPLE_STEP = 6;

let pts       = [];
let inflation = 0;
let dir       = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  colorMode(RGB);
  sampleText();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  sampleText();
}

function sampleText() {
  const W  = windowWidth;
  const H  = windowHeight;
  const sz = min(W / (WORD.length * 0.72), 175);

  const c      = document.createElement('canvas');
  c.width      = W;
  c.height     = H;
  const ctx    = c.getContext('2d');
  ctx.fillStyle     = '#000';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle     = '#fff';
  ctx.font          = `bold ${sz}px Georgia, serif`;
  ctx.textAlign     = 'center';
  ctx.textBaseline  = 'middle';
  ctx.fillText(WORD, W / 2, H / 2);

  const px = ctx.getImageData(0, 0, W, H).data;
  pts = [];

  for (let x = 0; x < W; x += SAMPLE_STEP) {
    for (let y = 0; y < H; y += SAMPLE_STEP) {
      const i = (x + y * W) * 4;
      if (px[i] > 128) {
        pts.push({
          x:      x,
          y:      y,
          r:      random(3, 8),
          phase:  random(TWO_PI),
          bandID: floor(y / 18),
        });
      }
    }
  }
}

function mousePressed() {
  if (dir === 0) dir = 1;
}

function updateInflation() {
  const dt = deltaTime / 1000;
  if (dir === 1) {
    inflation = min(inflation + dt * 0.72, 1);
    if (inflation >= 1) dir = -1;
  } else if (dir === -1) {
    inflation = max(inflation - dt * 0.42, 0);
    if (inflation <= 0) dir = 0;
  }
}

function ease(t) {
  return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
}

function draw() {
  updateInflation();

  background(6, 5, 10);

  const inf     = ease(inflation);
  const t       = frameCount;
  const split   = lerp(0, 28, inf) + sin(t * 0.13) * 3 * inf;
  const puffR   = lerp(1, 2.1, inf);

  blendMode(ADD);

  for (const p of pts) {
    // horizontal band glitch — sporadic rows shift when inflated
    const bandActive = inf > 0.25 && (p.bandID % 7 === 2 || p.bandID % 11 === 0);
    const bandOff    = bandActive
      ? sin(t * 0.25 + p.bandID * 0.4) * 22 * inf
      : 0;

    const cx = p.x + bandOff;
    const cy = p.y;
    const r  = p.r * puffR;

    noStroke();

    // RED — shifted left
    fill(255, 0, 0, 150);
    circle(cx - split, cy, r * 2);

    // GREEN — center (phosphor tint at low inflation)
    const gG = lerp(210, 255, inf);
    fill(0, gG, 0, 150);
    circle(cx, cy, r * 2);

    // BLUE — shifted right
    fill(0, 0, 255, 150);
    circle(cx + split, cy, r * 2);

    // white overlap core (fades as channels separate)
    fill(255, 255, 255, lerp(60, 10, inf));
    circle(cx, cy, r * 1.1);
  }

  blendMode(BLEND);

  // scanlines — semi-transparent black bars every 3px
  noStroke();
  for (let y = 0; y < height; y += 3) {
    fill(0, 0, 0, 28);
    rect(0, y, width, 1.5);
  }

  // noise static — sparse bright pixels, stronger at peak
  if (inf > 0.1) {
    for (let n = 0; n < floor(inf * 120); n++) {
      const nx = random(width);
      const ny = random(height);
      const nb = random(100, 255);
      stroke(nb, nb, nb, random(80, 200));
      strokeWeight(random(0.5, 1.5));
      point(nx, ny);
    }
  }
  noStroke();

  // hint text
  if (inf < 0.02 && dir === 0) {
    fill(0, 210, 80, abs(sin(t * 0.03)) * 140);
    textAlign(CENTER, CENTER);
    textFont('Courier New');
    textSize(11);
    text('CLICK TO INFLATE', width / 2, height * 0.62);
  }
}