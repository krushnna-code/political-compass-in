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

  // 2. Hero Match Zone (Fixed grid: y = 160..410)
  if (result.isMixed || !result.nearestFigure) {
    // Kicker pill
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
    const figure = result.nearestFigure;
    const portraitW = 168;
    const portraitH = 204;
    const portraitX = CARD_W - PAD_X - portraitW;
    const portraitY = 162;
    const textMaxW = CONTENT_W - portraitW - 40;

    // Kicker pill
    const badgeLabel = `CLOSEST MATCH · ${figure.category.toUpperCase()}`;
    ctx.font = '700 17px "Source Sans 3", sans-serif';
    const badgeW = ctx.measureText(badgeLabel).width + 28;
    ctx.fillStyle = '#141518';
    ctx.fillRect(PAD_X + 3, 165, badgeW, 34);
    ctx.fillStyle = '#F2C94C';
    ctx.fillRect(PAD_X, 162, badgeW, 34);
    ctx.strokeStyle = '#141518';
    ctx.lineWidth = 2;
    ctx.strokeRect(PAD_X, 162, badgeW, 34);

    ctx.fillStyle = '#141518';
    ctx.fillText(badgeLabel, PAD_X + 14, 185);

    // Portrait on right
    const portraitImg = await loadImage(figure.portrait);
    if (portraitImg) {
      ctx.fillStyle = '#141518';
      ctx.fillRect(portraitX + 6, portraitY + 6, portraitW, portraitH);

      ctx.save();
      ctx.beginPath();
      ctx.rect(portraitX, portraitY, portraitW, portraitH);
      ctx.clip();

      const scale = Math.max(
        portraitW / portraitImg.width,
        portraitH / portraitImg.height
      );
      const drawW = portraitImg.width * scale;
      const drawH = portraitImg.height * scale;
      const drawX = portraitX + (portraitW - drawW) / 2;
      const drawY = portraitY + (portraitH - drawH) / 5;
      ctx.drawImage(portraitImg, drawX, drawY, drawW, drawH);
      ctx.restore();

      ctx.strokeStyle = '#141518';
      ctx.lineWidth = 3;
      ctx.strokeRect(portraitX, portraitY, portraitW, portraitH);
    }

    // Figure name (auto-fit 64px -> 54px if long)
    let fontSize = 64;
    ctx.font = `600 ${fontSize}px "Newsreader", Georgia, serif`;
    let nameLines = wrapText(ctx, figure.name, textMaxW);
    if (nameLines.length > 2) {
      fontSize = 52;
      ctx.font = `600 ${fontSize}px "Newsreader", Georgia, serif`;
      nameLines = wrapText(ctx, figure.name, textMaxW).slice(0, 2);
    }

    ctx.fillStyle = '#141518';
    let ny = 264;
    for (const line of nameLines) {
      ctx.fillText(line, PAD_X, ny);
      ny += fontSize + 6;
    }

    // Brief 2-line summary
    ctx.fillStyle = '#525760';
    ctx.font = '400 23px "Source Sans 3", sans-serif';
    const summaryLines = wrapText(ctx, figure.summary, textMaxW).slice(0, 2);
    let sy = Math.max(ny + 6, 326);
    for (const line of summaryLines) {
      ctx.fillText(line, PAD_X, sy);
      sy += 29;
    }

    if (result.counterpartFigure) {
      const cpLabel = `Closest ${result.counterpartFigure.category} parallel: `;
      ctx.font = '700 20px "Source Sans 3", sans-serif';
      ctx.fillStyle = '#141518';
      ctx.fillText(cpLabel, PAD_X, 394);
      const cpLabelW = ctx.measureText(cpLabel).width;
      ctx.font = '600 20px "Source Sans 3", sans-serif';
      ctx.fillStyle = '#1F3A8A';
      ctx.fillText(result.counterpartFigure.name, PAD_X + cpLabelW, 394);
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

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to export PNG'));
    }, 'image/png');
  });
}
