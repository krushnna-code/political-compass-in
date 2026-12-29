import { ScoringResult } from './scoring';

const CARD_W = 1080;
const CARD_H = 1350;
const PAD_X = 96;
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
  let y = 110;
  ctx.fillStyle = '#141518';
  ctx.font = '600 34px "Newsreader", Georgia, serif';
  ctx.fillText('Which Political Figure Are You?', PAD_X, y);

  y += 28;
  ctx.strokeStyle = '#141518';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(PAD_X, y);
  ctx.lineTo(CARD_W - PAD_X, y);
  ctx.stroke();

  // Nearest thinker section
  y += 66;
  ctx.fillStyle = '#525760';
  ctx.font = '600 22px "Source Sans 3", sans-serif';
  ctx.fillText('NEAREST THINKER', PAD_X, y);

  y += 92;
  const headline =
    result.isMixed || !result.nearestThinker
      ? 'Mixed'
      : result.nearestThinker.name;
  ctx.fillStyle = '#141518';
  ctx.font = '500 84px "Newsreader", Georgia, serif';
  const headlineLines = wrapText(ctx, headline, CONTENT_W);
  for (const line of headlineLines) {
    ctx.fillText(line, PAD_X, y);
    y += 92;
  }

  // Rule
  y += 10;
  ctx.strokeStyle = '#141518';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(PAD_X, y);
  ctx.lineTo(CARD_W - PAD_X, y);
  ctx.stroke();

  // Ideology mix bars
  y += 56;
  ctx.fillStyle = '#525760';
  ctx.font = '600 22px "Source Sans 3", sans-serif';
  ctx.fillText('TRADITION MIX', PAD_X, y);

  y += 44;
  for (const item of result.ideologyMix) {
    const pct = Math.round(item.percentage);
    ctx.fillStyle = '#141518';
    ctx.font = '600 28px "Source Sans 3", sans-serif';
    ctx.fillText(item.name, PAD_X, y);

    const pctText = `${pct}%`;
    const pctWidth = ctx.measureText(pctText).width;
    ctx.fillText(pctText, CARD_W - PAD_X - pctWidth, y);

    y += 16;
    // Track with crisp 2px ink border
    ctx.fillStyle = '#EFE9D8';
    ctx.fillRect(PAD_X, y, CONTENT_W, 14);
    ctx.strokeStyle = '#141518';
    ctx.lineWidth = 2;
    ctx.strokeRect(PAD_X, y, CONTENT_W, 14);

    // Fill in editorial ink blue
    ctx.fillStyle = '#1F3A8A';
    const fillW = Math.max(4, (CONTENT_W * item.percentage) / 100);
    ctx.fillRect(PAD_X, y, fillW, 14);

    y += 46;
  }

  // Tension callout box
  y += 18;
  ctx.fillStyle = '#525760';
  ctx.font = '600 22px "Source Sans 3", sans-serif';
  ctx.fillText('YOUR TENSION', PAD_X, y);

  y += 22;
  ctx.font = '400 34px "Newsreader", Georgia, serif';
  const tensionLines = wrapText(ctx, result.tension, CONTENT_W - 48).slice(0, 3);
  const boxH = Math.max(120, tensionLines.length * 44 + 44);

  // Hard offset shadow + warm ochre callout box
  ctx.fillStyle = '#141518';
  ctx.fillRect(PAD_X + 6, y + 6, CONTENT_W, boxH);

  ctx.fillStyle = '#F2C94C';
  ctx.fillRect(PAD_X, y, CONTENT_W, boxH);
  ctx.strokeStyle = '#141518';
  ctx.lineWidth = 3;
  ctx.strokeRect(PAD_X, y, CONTENT_W, boxH);

  ctx.fillStyle = '#141518';
  let textY = y + 52;
  for (const line of tensionLines) {
    ctx.fillText(line, PAD_X + 24, textY);
    textY += 44;
  }

  // Footer
  const footerRuleY = CARD_H - 148;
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
    footerRuleY + 46
  );

  ctx.fillStyle = '#1F3A8A';
  ctx.font = '600 24px "Source Sans 3", sans-serif';
  ctx.fillText(siteUrl, PAD_X, footerRuleY + 86);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to export PNG'));
    }, 'image/png');
  });
}
