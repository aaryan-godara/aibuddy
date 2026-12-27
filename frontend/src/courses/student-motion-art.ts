type Region = { x: number; y: number; width: number; height: number };
export type PhotoPosition = { scale: number; offsetX: number; offsetY: number };

export const studentMotion = {
  // The two reference screenshots embed the same photo. These map its pixels to the hero asset.
  reference: { scaleX: .96824, scaleY: .96819, offsetY: -7.87 },
  hands: { x: 780, y: 770, width: 300, height: 112 },
  portrait: { x: 520, y: 400, width: 300, height: 310 },
  handOutline: 'M28 30 L58 15 Q61 14 70 16 L95 14 Q99 14 104 21 L112 21 Q115 21 119 27 L131 40 Q138 49 140 57 Q139 64 131 62 L115 52 L106 42 Q100 40 93 43 L107 51 Q124 52 124 62 Q123 72 110 74 L73 79 L54 80 Q49 47 28 30Z M138 95 Q131 59 151 63 L166 39 Q181 20 192 36 Q197 36 204 30 Q218 22 223 41 Q240 29 247 56 Q261 51 266 73 Q267 84 253 78 L249 78 Q240 104 230 108 Q202 68 166 79 L143 98Z',
  headOutline: 'M29 228 Q26 203 19 175 Q13 157 14 128 Q13 94 29 69 Q35 48 57 43 Q67 8 88 12 L107 18 Q131 9 151 24 L179 31 Q204 30 221 46 Q251 53 266 81 Q284 100 283 128 Q290 146 269 162 Q256 176 240 169 Q248 180 233 187 L231 192 L234 198 L228 196 L228 213 Q229 221 233 231 Q235 241 220 243 Q219 256 212 266 Q204 277 198 293 Q193 304 174 301 Q119 231 29 228Z',
  keystrokes: [0, 2, 1, 0, 3, 0, 1, 2, 0, 3],
  intervalMs: [148, 125, 185, 156, 215, 128, 162],
  pressMs: 218,
  lingerMs: 135,
  blinkAt: [.24, .69],
  blinkMs: 166,
  blinkGapMs: 850,
  nods: [[.14, .069, 1], [.453, .062, .8], [.77, .065, 1]],
  lighting: { first: [.29, .115], warm: [.583, .114], cool: [.894, .079] },
} as const;

export const clamp = (value: number) => Math.max(0, Math.min(1, value));

function sourceRect({ x, y, width, height }: Region): Region {
  const { scaleX, scaleY, offsetY } = studentMotion.reference;
  return { x: x * scaleX, y: y * scaleY + offsetY, width: width * scaleX, height: height * scaleY };
}

export function positionStudentLayer(canvas: HTMLCanvasElement, region: Region, { scale, offsetX, offsetY }: PhotoPosition) {
  const source = sourceRect(region);
  const { scaleX, scaleY } = studentMotion.reference;
  canvas.style.transform = `matrix(${scale * scaleX},0,0,${scale * scaleY},${offsetX + source.x * scale},${offsetY + source.y * scale})`;
}

function surface({ width, height }: Region, willReadFrequently = true) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently });
  if (!context) throw new Error('Character canvas unavailable');
  return context;
}

function samplePhoto(context: CanvasRenderingContext2D, image: HTMLImageElement, region: Region) {
  const source = sourceRect(region);
  context.drawImage(image, source.x, source.y, source.width, source.height, 0, 0, region.width, region.height);
}

export function createHands(context: CanvasRenderingContext2D, image: HTMLImageElement) {
  const { width, height } = studentMotion.hands;
  const source = surface(studentMotion.hands);
  samplePhoto(source, image, studentMotion.hands);
  const raw = source.getImageData(0, 0, width, height).data;
  source.clearRect(0, 0, width, height);
  source.fill(new Path2D(studentMotion.handOutline));
  const mask = source.getImageData(0, 0, width, height).data;
  const output = context.createImageData(width, height);
  const pixels = output.data;
  const points: [index: number, x: number, y: number, left: number, first: number, second: number, third: number, backing: number][] = [];

  for (let y = 2; y < height - 2; y++) {
    for (let x = 32; x < 280; x++) {
      const left = x < 142;
      const wrist = left
        ? clamp((x - 57) / 56) * clamp((78 - y) / 15) * clamp((143 - x) / 5) * clamp((64 - y) / 10)
        : clamp((x - 146) / 32) * clamp((89 - y) / 21) * clamp((72 + Math.max(0, x - 218) * .51 - y) / 15);
      if (!wrist) continue;
      const joint = left ? clamp((x - 80) / 54) : .42 + .58 * clamp((y - 32) / 38);
      const strength = wrist * joint;
      if (!strength) continue;

      const i = (y * width + x) * 4;
      let backing = i;
      if (mask[i + 3]) {
        // Use stationary pixels next to the silhouette where a key press exposes the keyboard.
        let xx = x;
        let yy = y;
        if ((left && x > 110) || (!left && x > 232)) {
          while (xx < width - 3 && mask[(yy * width + xx) * 4 + 3]) xx++;
          xx += 2;
        } else if (y < 48) {
          while (yy > 2 && mask[(yy * width + xx) * 4 + 3]) yy--;
          yy--;
        } else {
          xx = left ? 129 : 271;
          yy = left ? 66 : 76;
        }
        backing = (yy * width + xx) * 4;
      }
      if (left) {
        points.push([i, x, y, strength, 0, 0, 0, backing]);
      } else {
        const first = Math.exp(-(((x - 181) / 20) ** 2));
        const second = Math.exp(-(((x - 210) / 20) ** 2));
        const third = Math.exp(-(((x - 251) / 20) ** 2));
        const weight = strength / (first + second + third);
        points.push([i, x, y, 0, first * weight, second * weight, third * weight, backing]);
      }
    }
  }

  return (taps: Float32Array) => {
    pixels.fill(0);
    for (const [i, x, y, a, b, c, d, backing] of points) {
      const left = a * taps[0];
      const right = b * taps[1] + c * taps[2] + d * taps[3];
      if (left + right < .001) continue;
      const u = x + 1.9 * left - 1.8 * right;
      const v = y + 6.6 * left + 5.8 * right;
      const ix = Math.floor(u);
      const iy = Math.floor(v);
      const k = (iy * width + ix) * 4;
      const f = u - ix;
      const g = v - iy;
      const below = k + 4 * width;
      // Weight each color by its own mask coverage before interpolating across the edge.
      const m = (1 - f) * (1 - g) * mask[k + 3] / 255;
      const n = f * (1 - g) * mask[k + 7] / 255;
      const o = (1 - f) * g * mask[below + 3] / 255;
      const q = f * g * mask[below + 7] / 255;
      const movingAlpha = m + n + o + q;
      const exposed = Math.max(0, mask[i + 3] / 255 - movingAlpha);
      const alpha = movingAlpha + exposed;
      if (!alpha) continue;
      for (let channel = 0; channel < 3; channel++) {
        const moving = raw[k + channel] * m + raw[k + 4 + channel] * n +
          raw[below + channel] * o + raw[below + 4 + channel] * q;
        pixels[i + channel] = (moving + raw[backing + channel] * exposed) / alpha;
      }
      pixels[i + 3] = alpha * 255;
    }
    context.putImageData(output, 0, 0);
  };
}

const pulse = (progress: number, center: number, width: number) => Math.exp(-(((progress - center) / width) ** 2));

export function createPortrait(target: CanvasRenderingContext2D, image: HTMLImageElement) {
  const region = studentMotion.portrait;
  const { width, height } = region;
  const source = surface(region);
  const head = surface(region);
  const backing = surface(region);
  const context = surface(region, false);
  const outline = new Path2D(studentMotion.headOutline);
  samplePhoto(source, image, region);
  head.save();
  head.clip(outline);
  head.drawImage(source.canvas, 0, 0);
  head.restore();

  const mask = head.getImageData(0, 0, width, height).data;
  const raw = source.getImageData(0, 0, width, height).data;
  const repair = backing.createImageData(width, height);
  const offsets = [1, -1, width, -width];
  // Reconstruct only the narrow strip that the rotating silhouette may uncover.
  for (let y = 6; y < height - 6; y++) {
    for (let x = 6; x < width - 6; x++) {
      const i = (y * width + x) * 4;
      if (!mask[i + 3]) continue;
      edge: for (let radius = 1; radius <= 5; radius++) {
        for (const offset of offsets) {
          if (mask[i + 4 * radius * offset + 3]) continue;
          const sample = i + 4 * (radius + 1) * offset;
          repair.data[i] = raw[sample];
          repair.data[i + 1] = raw[sample + 1];
          repair.data[i + 2] = raw[sample + 2];
          repair.data[i + 3] = mask[i + 3];
          break edge;
        }
      }
    }
  }
  backing.putImageData(repair, 0, 0);
  const neck = context.createRadialGradient(89, 277, 53, 89, 277, 95);
  neck.addColorStop(0, 'transparent');
  neck.addColorStop(1, 'black');

  return (progress: number, blink: number) => {
    const { nods, lighting } = studentMotion;
    const nod = nods.reduce((sum, [at, width, weight]) => sum + weight * pulse(progress, at, width), 0);
    const warm = pulse(progress, ...lighting.warm);
    const cool = pulse(progress, ...lighting.cool);
    const settle = clamp((1 - progress) / .05);
    const light = (pulse(progress, ...lighting.first) + warm + cool) * settle;
    const angle = .019 * nod * settle - .006 * light;

    context.clearRect(0, 0, width, height);
    context.save();
    context.translate(148, 265);
    context.rotate(angle);
    context.translate(-148, -265);
    context.drawImage(head.canvas, 0, 0);
    context.clip(outline);
    // Keep reflections and eyelid paint on pixels covered by the portrait.
    context.globalCompositeOperation = 'source-atop';

    if (blink > .001) {
      context.save();
      context.globalAlpha = blink;
      const lid = context.createLinearGradient(227, 188, 231, 197);
      lid.addColorStop(0, '#9f5942');
      lid.addColorStop(1, '#cf8362');
      context.fillStyle = lid;
      context.beginPath();
      context.ellipse(229.5, 193, 3.7, 4.8, .1, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = '#321514';
      context.lineWidth = 1.45;
      context.beginPath();
      context.moveTo(227, 193);
      context.quadraticCurveTo(229, 196, 233, 197);
      context.stroke();
      context.restore();
    }

    const glow = context.createRadialGradient(231, 231, 0, 231, 231, 59);
    glow.addColorStop(0, `rgb(255,${Math.round(201 - 27 * warm + 41 * cool)},${Math.round(173 - 69 * warm + 55 * cool)})`);
    glow.addColorStop(1, 'rgba(255,180,140,0)');
    context.globalAlpha = .19 * light;
    context.fillStyle = glow;
    context.fillRect(168, 169, 80, 126);
    context.restore();

    context.save();
    context.globalCompositeOperation = 'destination-over';
    context.globalAlpha = clamp(Math.abs(angle) * 220);
    context.drawImage(backing.canvas, 0, 0);
    context.globalAlpha = 1;
    context.globalCompositeOperation = 'destination-in';
    context.fillStyle = neck;
    context.fillRect(0, 0, width, height);
    context.restore();

    // Replace the visible pixels only after the entire portrait frame is ready.
    target.save();
    target.globalCompositeOperation = 'copy';
    target.drawImage(context.canvas, 0, 0);
    target.restore();
  };
}
