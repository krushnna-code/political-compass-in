import { ScoringResult } from './scoring';

const CARD_W = 1080;
const CARD_H = 1350;
const PAD_X = 88;
const CONTENT_W = CARD_W - PAD_X * 2;

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawPortrait(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  x: number,
  y: number,
  w: number,
  h: number
) {
  if (!img) return;
  ctx.fillStyle = '#141518';
  ctx.fillRect(x + 4, y + 4, w, h);

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  const scale = Math.max(w / img.width, h / img.height);
  const drawW = img.width * scale;
  const drawH = img.height * scale;
  const drawX = x + (w - drawW) / 2;
  const drawY = y + (h - drawH) / 5;
  ctx.drawImage(img, drawX, drawY, drawW, drawH);
  ctx.restore();

  ctx.strokeStyle = '#141518';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(x, y, w, h);
}

export async function generateShareCardBlob(
  result: ScoringResult,
  siteUrl: string
): Promise<Blob> {
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const canvas = document.createElement('canvas');
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  // Warm newsprint background
  ctx.fillStyle = '#F7F4EB';
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  // Neubrutalist hard offset frame
  ctx.fillStyle = '#141518';
  ctx.fillRect(46, 46, CARD_W - 84, CARD_H - 84);

  ctx.fillStyle = '#F7F4EB';
  ctx.fillRect(36, 36, CARD_W - 84, CARD_H - 84);

  ctx.strokeStyle = '#141518';
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 36, CARD_W - 84, CARD_H - 84);

  // 1. Top Masthead Bar
  ctx.fillStyle = '#141518';
  ctx.font = '600 28px "Newsreader", Georgia, serif';
  ctx.fillText('Which Indian Political Figure Are You?', PAD_X, 102);

  ctx.fillStyle = '#1F3A8A';
  ctx.font = '700 20px "Source Sans 3", sans-serif';
  const hostWidth = ctx.measureText(siteUrl).width;
  ctx.fillText(siteUrl, CARD_W - PAD_X - hostWidth, 102);

  ctx.strokeStyle = '#141518';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(PAD_X, 126);
  ctx.lineTo(CARD_W - PAD_X, 126);
  ctx.stroke();

  // 2. Hero Match Zone: Primary Match + Parallel Side by Side with Portraits
  if (result.isMixed || !result.nearestFigure) {
    ctx.fillStyle = '#F2C94C';
    ctx.fillRect(PAD_X, 162, 200, 34);
    ctx.strokeStyle = '#141518';
    ctx.lineWidth = 2;
    ctx.strokeRect(PAD_X, 162, 200, 34);

    ctx.fillStyle = '#141518';
    ctx.font = '700 17px "Source Sans 3", sans-serif';
    ctx.fillText('POSITION PROFILE', PAD_X + 14, 185);

    ctx.fillStyle = '#141518';
    ctx.font = '600 84px "Newsreader", Georgia, serif';
    ctx.fillText('Mixed', PAD_X, 294);

    ctx.fillStyle = '#525760';
    ctx.font = '400 26px "Source Sans 3", sans-serif';
    ctx.fillText(
      'Your positions sit near the centre across most axes.',
      PAD_X,
      352
    );
  } else {
    const primary = result.nearestFigure;
    const parallel = result.counterpartFigure;

    const [primaryImg, parallelImg] = await Promise.all([
      loadImage(primary.portrait),
      parallel ? loadImage(parallel.portrait) : Promise.resolve(null),
    ]);

    const colW = (CONTENT_W - 44) / 2;
    const rightX = PAD_X + colW + 44;
    const pW = 108;
    const pH = 130;

    // Left Column: Primary Match
    const primaryLabel = `CLOSEST · ${primary.category.toUpperCase()}`;
    ctx.font = '700 15px "Source Sans 3", sans-serif';
    const primaryBadgeW = ctx.measureText(primaryLabel).width + 22;
    ctx.fillStyle = '#141518';
    ctx.fillRect(PAD_X + 2, 164, primaryBadgeW, 30);
    ctx.fillStyle = '#F2C94C';
    ctx.fillRect(PAD_X, 162, primaryBadgeW, 30);
    ctx.strokeStyle = '#141518';
    ctx.lineWidth = 2;
    ctx.strokeRect(PAD_X, 162, primaryBadgeW, 30);
    ctx.fillStyle = '#141518';
    ctx.fillText(primaryLabel, PAD_X + 11, 182);

    drawPortrait(ctx, primaryImg, PAD_X, 214, pW, pH);

    ctx.fillStyle = '#141518';
    ctx.font = '600 40px "Newsreader", Georgia, serif';
    const leftTextX = PAD_X + pW + 20;
    const leftTextW = colW - pW - 20;
    const primaryLines = wrapText(ctx, primary.name, leftTextW).slice(0, 3);
    let ly = 254;
    for (const line of primaryLines) {
      ctx.fillText(line, leftTextX, ly);
      ly += 44;
    }

    // Vertical divider
    ctx.strokeStyle = '#D5D0C3';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(PAD_X + colW + 22, 164);
    ctx.lineTo(PAD_X + colW + 22, 376);
    ctx.stroke();

    // Right Column: Closest Parallel
    if (parallel) {
      const parallelLabel = `CLOSEST ${parallel.category.toUpperCase()} PARALLEL`;
      ctx.font = '700 15px "Source Sans 3", sans-serif';
      const parallelBadgeW = Math.min(
        colW,
        ctx.measureText(parallelLabel).width + 22
      );
      ctx.fillStyle = '#EFE9D8';
      ctx.fillRect(rightX, 162, parallelBadgeW, 30);
      ctx.strokeStyle = '#141518';
      ctx.lineWidth = 2;
      ctx.strokeRect(rightX, 162, parallelBadgeW, 30);
      ctx.fillStyle = '#141518';
      ctx.fillText(parallelLabel, rightX + 11, 182);

      drawPortrait(ctx, parallelImg, rightX, 214, pW, pH);

      ctx.fillStyle = '#141518';
      ctx.font = '600 38px "Newsreader", Georgia, serif';
      const rightTextX = rightX + pW + 20;
      const rightTextW = colW - pW - 20;
      const parallelLines = wrapText(ctx, parallel.name, rightTextW).slice(0, 3);
      let ry = 254;
      for (const line of parallelLines) {
        ctx.fillText(line, rightTextX, ry);
        ry += 42;
      }
    }
  }

  // Divider above Tradition Mix
  ctx.strokeStyle = '#141518';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(PAD_X, 412);
  ctx.lineTo(CARD_W - PAD_X, 412);
  ctx.stroke();

  // 3. Tradition Mix Zone (Fixed pitch: y = 458..850)
  ctx.fillStyle = '#525760';
  ctx.font = '700 20px "Source Sans 3", sans-serif';
  ctx.fillText('TRADITION MIX', PAD_X, 456);

  let barY = 504;
  for (const item of result.ideologyMix) {
    const pct = Math.round(item.percentage);
    ctx.fillStyle = '#141518';
    ctx.font = '600 27px "Source Sans 3", sans-serif';
    ctx.fillText(item.name, PAD_X, barY);

    const pctText = `${pct}%`;
    const pctWidth = ctx.measureText(pctText).width;
    ctx.fillText(pctText, CARD_W - PAD_X - pctWidth, barY);

    const trackY = barY + 14;
    ctx.fillStyle = '#EFE9D8';
    ctx.fillRect(PAD_X, trackY, CONTENT_W, 14);
    ctx.strokeStyle = '#141518';
    ctx.lineWidth = 2;
    ctx.strokeRect(PAD_X, trackY, CONTENT_W, 14);

    ctx.fillStyle = '#1F3A8A';
    const fillW = Math.max(4, (CONTENT_W * item.percentage) / 100);
    ctx.fillRect(PAD_X, trackY, fillW, 14);

    barY += 68;
  }

  // 4. Tension Callout Zone (Fixed anchor: y = 890..1130)
  ctx.fillStyle = '#525760';
  ctx.font = '700 20px "Source Sans 3", sans-serif';
  ctx.fillText('YOUR TENSION', PAD_X, 892);

  ctx.font = '400 31px "Newsreader", Georgia, serif';
  const tensionLines = wrapText(ctx, result.tension, CONTENT_W - 56).slice(0, 3);
  const boxY = 916;
  const boxH = Math.max(124, tensionLines.length * 42 + 48);

  ctx.fillStyle = '#141518';
  ctx.fillRect(PAD_X + 6, boxY + 6, CONTENT_W, boxH);

  ctx.fillStyle = '#F2C94C';
  ctx.fillRect(PAD_X, boxY, CONTENT_W, boxH);
  ctx.strokeStyle = '#141518';
  ctx.lineWidth = 3;
  ctx.strokeRect(PAD_X, boxY, CONTENT_W, boxH);

  ctx.fillStyle = '#141518';
  let textY = boxY + 52;
  for (const line of tensionLines) {
    ctx.fillText(line, PAD_X + 28, textY);
    textY += 42;
  }

  // 5. Footer
  const footerRuleY = CARD_H - 122;
  ctx.strokeStyle = '#141518';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(PAD_X, footerRuleY);
  ctx.lineTo(CARD_W - PAD_X, footerRuleY);
  ctx.stroke();

  ctx.fillStyle = '#525760';
  ctx.font = '400 22px "Source Sans 3", sans-serif';
  ctx.fillText(
    'Shows how closely your answers resemble each tradition.',
    PAD_X,
    footerRuleY + 46
  );

  ctx.fillStyle = '#141518';
  ctx.font = '600 20px "Source Sans 3", sans-serif';
  const creditText = 'Made by @Krushnx on X';
  const creditW = ctx.measureText(creditText).width;
  ctx.fillText(creditText, CARD_W - PAD_X - creditW, footerRuleY + 46);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to export PNG'));
    }, 'image/png');
  });
}
