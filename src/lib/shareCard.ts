import { ScoringResult } from './scoring';

const CARD_W = 1080;
const CARD_H = 1350;
const PAD_X = 92;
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
  ctx.fillRect(46, 46, CARD_W - 80, CARD_H - 80);

  ctx.fillStyle = '#F7F4EB';
  ctx.fillRect(36, 36, CARD_W - 80, CARD_H - 80);

  ctx.strokeStyle = '#141518';
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 36, CARD_W - 80, CARD_H - 80);

  // Top header: Site name
  let y = 104;
  ctx.fillStyle = '#141518';
  ctx.font = '600 32px "Newsreader", Georgia, serif';
  ctx.fillText('Which Indian Political Figure Are You?', PAD_X, y);

  y += 24;
  ctx.strokeStyle = '#141518';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(PAD_X, y);
  ctx.lineTo(CARD_W - PAD_X, y);
  ctx.stroke();

  // Single Nearest Figure + Portrait (or Mixed)
  y += 56;
  if (result.isMixed || !result.nearestFigure) {
    ctx.fillStyle = '#525760';
    ctx.font = '600 22px "Source Sans 3", sans-serif';
    ctx.fillText('POSITION PROFILE', PAD_X, y);

    y += 88;
    ctx.fillStyle = '#141518';
    ctx.font = '600 80px "Newsreader", Georgia, serif';
    ctx.fillText('Mixed', PAD_X, y);
    y += 42;
  } else {
    const figure = result.nearestFigure;
    const portraitSize = 156;
    const portraitX = CARD_W - PAD_X - portraitSize;
    const portraitY = y - 14;
    const textMaxW = CONTENT_W - portraitSize - 32;

    ctx.fillStyle = '#525760';
    ctx.font = '600 20px "Source Sans 3", sans-serif';
    ctx.fillText(
      `CLOSEST MATCH · ${figure.category.toUpperCase()}`,
      PAD_X,
      y
    );

    const portraitImg = await loadImage(figure.portrait);
    if (portraitImg) {
      // Hard offset shadow + crisp ink border around portrait
      ctx.fillStyle = '#141518';
      ctx.fillRect(portraitX + 6, portraitY + 6, portraitSize, portraitSize);

      ctx.save();
      ctx.beginPath();
      ctx.rect(portraitX, portraitY, portraitSize, portraitSize);
      ctx.clip();

      const scale = Math.max(
        portraitSize / portraitImg.width,
        portraitSize / portraitImg.height
      );
      const drawW = portraitImg.width * scale;
      const drawH = portraitImg.height * scale;
      const drawX = portraitX + (portraitSize - drawW) / 2;
      const drawY = portraitY + (portraitSize - drawH) / 4;
      ctx.drawImage(portraitImg, drawX, drawY, drawW, drawH);
      ctx.restore();

      ctx.strokeStyle = '#141518';
      ctx.lineWidth = 3;
      ctx.strokeRect(portraitX, portraitY, portraitSize, portraitSize);
    }

    ctx.fillStyle = '#141518';
    ctx.font = '600 66px "Newsreader", Georgia, serif';
    const nameLines = wrapText(ctx, figure.name, textMaxW).slice(0, 2);

    let ny = y + 72;
    for (const line of nameLines) {
      ctx.fillText(line, PAD_X, ny);
      ny += 74;
    }

    y = Math.max(ny, portraitY + portraitSize) + 28;
  }

  // Rule
  ctx.strokeStyle = '#141518';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(PAD_X, y);
  ctx.lineTo(CARD_W - PAD_X, y);
  ctx.stroke();

  // Ideology mix bars
  y += 52;
  ctx.fillStyle = '#525760';
  ctx.font = '600 22px "Source Sans 3", sans-serif';
  ctx.fillText('TRADITION MIX', PAD_X, y);

  y += 42;
  for (const item of result.ideologyMix) {
    const pct = Math.round(item.percentage);
    ctx.fillStyle = '#141518';
    ctx.font = '600 28px "Source Sans 3", sans-serif';
    ctx.fillText(item.name, PAD_X, y);

    const pctText = `${pct}%`;
    const pctWidth = ctx.measureText(pctText).width;
    ctx.fillText(pctText, CARD_W - PAD_X - pctWidth, y);

    y += 16;
    ctx.fillStyle = '#EFE9D8';
    ctx.fillRect(PAD_X, y, CONTENT_W, 14);
    ctx.strokeStyle = '#141518';
    ctx.lineWidth = 2;
    ctx.strokeRect(PAD_X, y, CONTENT_W, 14);

    ctx.fillStyle = '#1F3A8A';
    const fillW = Math.max(4, (CONTENT_W * item.percentage) / 100);
    ctx.fillRect(PAD_X, y, fillW, 14);

    y += 44;
  }

  // Tension callout box
  y += 16;
  ctx.fillStyle = '#525760';
  ctx.font = '600 22px "Source Sans 3", sans-serif';
  ctx.fillText('YOUR TENSION', PAD_X, y);

  y += 20;
  ctx.font = '400 32px "Newsreader", Georgia, serif';
  const tensionLines = wrapText(ctx, result.tension, CONTENT_W - 48).slice(0, 3);
  const boxH = Math.max(114, tensionLines.length * 42 + 40);

  ctx.fillStyle = '#141518';
  ctx.fillRect(PAD_X + 6, y + 6, CONTENT_W, boxH);

  ctx.fillStyle = '#F2C94C';
  ctx.fillRect(PAD_X, y, CONTENT_W, boxH);
  ctx.strokeStyle = '#141518';
  ctx.lineWidth = 3;
  ctx.strokeRect(PAD_X, y, CONTENT_W, boxH);

  ctx.fillStyle = '#141518';
  let textY = y + 48;
  for (const line of tensionLines) {
    ctx.fillText(line, PAD_X + 24, textY);
    textY += 42;
  }

  // Footer
  const footerRuleY = CARD_H - 144;
  ctx.strokeStyle = '#141518';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(PAD_X, footerRuleY);
  ctx.lineTo(CARD_W - PAD_X, footerRuleY);
  ctx.stroke();

  ctx.fillStyle = '#525760';
  ctx.font = '400 23px "Source Sans 3", sans-serif';
  ctx.fillText(
    'Shows how closely your answers resemble each tradition.',
    PAD_X,
    footerRuleY + 44
  );

  ctx.fillStyle = '#1F3A8A';
  ctx.font = '600 24px "Source Sans 3", sans-serif';
  ctx.fillText(siteUrl, PAD_X, footerRuleY + 84);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to export PNG'));
    }, 'image/png');
  });
}
