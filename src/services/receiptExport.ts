import { jsPDF } from 'jspdf';
import type { ApplicationRecord } from '../types.ts';
import { MOTTO, VANDERBILT_ASSETS } from '../shared/constants.ts';

function formatPtDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('pt-PT', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(d);
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push('');
      continue;
    }
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const candidate = `${current} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }
  return lines;
}

async function renderReceiptCanvas(app: ApplicationRecord): Promise<HTMLCanvasElement> {
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const width = 1240;
  const paddingX = 96;
  const contentWidth = width - paddingX * 2;

  // First pass to measure reason text height accurately
  const measureCanvas = document.createElement('canvas');
  measureCanvas.width = width;
  measureCanvas.height = 100;
  const mctx = measureCanvas.getContext('2d')!;
  mctx.font = '400 24px "Plus Jakarta Sans", system-ui, sans-serif';
  const reasonLines = wrapText(mctx, app.reason, contentWidth - 48);
  const reasonBlockHeight = Math.max(96, reasonLines.length * 36 + 52);

  const height = 1490 + Math.max(0, reasonBlockHeight - 120);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Background obsidian
  ctx.fillStyle = '#070707';
  ctx.fillRect(0, 0, width, height);

  // Subtle top radial gold aura
  const aura = ctx.createRadialGradient(width / 2, 160, 20, width / 2, 160, 560);
  aura.addColorStop(0, 'rgba(212, 175, 55, 0.14)');
  aura.addColorStop(1, 'rgba(7, 7, 7, 0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, width, 640);

  // Outer luxury gold double frame
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.65)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(36, 36, width - 72, height - 72);

  ctx.strokeStyle = 'rgba(212, 175, 55, 0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(50, 50, width - 100, height - 100);

  // Corner ornaments
  const cornerLen = 28;
  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = 3;
  const corners = [
    [36, 36, 1, 1],
    [width - 36, 36, -1, 1],
    [36, height - 36, 1, -1],
    [width - 36, height - 36, -1, -1],
  ];
  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + dy * cornerLen);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + dx * cornerLen, cy);
    ctx.stroke();
  }

  // Crest emblem
  let cursorY = 86;
  const crestImg = await loadImage(VANDERBILT_ASSETS.crest);
  if (crestImg) {
    const crestSize = 188;
    const cx = (width - crestSize) / 2;
    ctx.save();
    ctx.drawImage(crestImg, cx, cursorY, crestSize, crestSize);
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.7)';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 4, cursorY - 4, crestSize + 8, crestSize + 8);
    ctx.restore();
    cursorY += crestSize + 24;
  } else {
    cursorY += 40;
  }

  // Brand title
  ctx.textAlign = 'center';
  ctx.fillStyle = '#EBD288';
  ctx.font = '600 44px "Cinzel", Georgia, serif';
  ctx.fillText('VANDERBILT CLÃ', width / 2, cursorY + 34);
  cursorY += 58;

  // Motto
  ctx.fillStyle = '#C8A45D';
  ctx.font = '500 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(MOTTO, width / 2, cursorY + 18);
  cursorY += 44;

  // Document title
  ctx.fillStyle = '#F4EFE6';
  ctx.font = '500 32px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('Comprovativo Oficial de Candidatura', width / 2, cursorY + 26);
  cursorY += 56;

  // Divider
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(paddingX, cursorY);
  ctx.lineTo(width - paddingX, cursorY);
  ctx.stroke();
  cursorY += 36;

  // Protocol & Date box
  ctx.fillStyle = '#11100E';
  ctx.fillRect(paddingX, cursorY, contentWidth, 126);
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.35)';
  ctx.strokeRect(paddingX, cursorY, contentWidth, 126);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#A9A296';
  ctx.font = '500 17px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Número de Candidatura', paddingX + 34, cursorY + 42);
  ctx.fillStyle = '#EBD288';
  ctx.font = '600 34px "JetBrains Mono", monospace';
  ctx.fillText(app.protocol, paddingX + 34, cursorY + 90);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#A9A296';
  ctx.font = '500 17px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Data e Hora do Registo', width - paddingX - 34, cursorY + 42);
  ctx.fillStyle = '#F4EFE6';
  ctx.font = '500 24px "JetBrains Mono", monospace';
  ctx.fillText(formatPtDateTime(app.createdAt), width - paddingX - 34, cursorY + 86);
  cursorY += 162;

  // Status Banner
  ctx.fillStyle = '#15120A';
  ctx.fillRect(paddingX, cursorY, contentWidth, 74);
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.55)';
  ctx.strokeRect(paddingX, cursorY, contentWidth, 74);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#EBD288';
  ctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`Estado: ${app.statusLabel}`, width / 2, cursorY + 45);
  cursorY += 116;

  // Helper for section headings & data rows
  const drawSectionTitle = (title: string) => {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#D4AF37';
    ctx.font = '600 21px "Cinzel", Georgia, serif';
    ctx.fillText(title, paddingX, cursorY);
    cursorY += 16;
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(paddingX, cursorY);
    ctx.lineTo(width - paddingX, cursorY);
    ctx.stroke();
    cursorY += 32;
  };

  const drawTwoColRow = (
    leftLabel: string,
    leftValue: string,
    rightLabel: string,
    rightValue: string,
  ) => {
    const colGap = 48;
    const colW = (contentWidth - colGap) / 2;

    ctx.textAlign = 'left';
    ctx.fillStyle = '#A9A296';
    ctx.font = '500 17px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(leftLabel, paddingX, cursorY);
    ctx.fillText(rightLabel, paddingX + colW + colGap, cursorY);

    cursorY += 31;
    ctx.fillStyle = '#F4EFE6';
    ctx.font = '600 24px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(leftValue.slice(0, 38), paddingX, cursorY);
    ctx.fillText(rightValue.slice(0, 38), paddingX + colW + colGap, cursorY);

    cursorY += 46;
  };

  drawSectionTitle('I. Informações Pessoais');
  drawTwoColRow('Nome Completo', app.fullName, 'Username', `@${app.username}`);
  drawTwoColRow('Idade', `${app.age} anos`, 'Cidade', app.city);

  cursorY += 12;
  drawSectionTitle('II. Informações Familiares');
  drawTwoColRow(
    'Já pertenceu a outro clã?',
    app.previousClan ? `Sim — ${app.previousClanName}` : 'Não',
    'Recomendado por',
    app.recommendedBy || 'Sem recomendação informada',
  );
  drawTwoColRow(
    'Conhece algum membro atual?',
    app.knowsMember ? `Sim — ${app.knowsMemberDetails}` : 'Não',
    'Termos e Juramento',
    'Aceites e confirmados',
  );

  // Reason box
  ctx.textAlign = 'left';
  ctx.fillStyle = '#A9A296';
  ctx.font = '500 17px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Motivação para ingressar no Vanderbilt Clã', paddingX, cursorY);
  cursorY += 18;

  ctx.fillStyle = '#11100E';
  ctx.fillRect(paddingX, cursorY, contentWidth, reasonBlockHeight);
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.22)';
  ctx.strokeRect(paddingX, cursorY, contentWidth, reasonBlockHeight);

  ctx.fillStyle = '#F4EFE6';
  ctx.font = '400 23px "Plus Jakarta Sans", system-ui, sans-serif';
  let textY = cursorY + 42;
  for (const line of reasonLines) {
    ctx.fillText(line, paddingX + 24, textY);
    textY += 35;
  }
  cursorY += reasonBlockHeight + 48;

  // Confirmations
  drawSectionTitle('III. Declarações Obrigatórias');
  ctx.fillStyle = '#E5DEC9';
  ctx.font = '400 21px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    '✓  Li e compreendi as dez regras oficiais e o juramento do Vanderbilt Clã.',
    paddingX,
    cursorY,
  );
  cursorY += 36;
  ctx.fillText(
    '✓  Aceito os termos e comprometo-me a respeitar as regras, princípios e hierarquia.',
    paddingX,
    cursorY,
  );
  cursorY += 54;

  // Disclaimer note
  ctx.fillStyle = '#13110D';
  ctx.fillRect(paddingX, cursorY, contentWidth, 92);
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.22)';
  ctx.strokeRect(paddingX, cursorY, contentWidth, 92);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#C8A45D';
  ctx.font = '500 19px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    'Aviso: A entrada no grupo oficial do WhatsApp não significa aprovação automática.',
    width / 2,
    cursorY + 39,
  );
  ctx.fillStyle = '#A9A296';
  ctx.font = '400 17px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    'Guarde este comprovativo para acompanhamento junto à liderança do clã.',
    width / 2,
    cursorY + 69,
  );

  // Footer
  ctx.fillStyle = '#8F877B';
  ctx.font = '500 17px "Cinzel", Georgia, serif';
  ctx.fillText('VANDERBILT CLÃ © 2026  ·  VIDA NA BANDA', width / 2, height - 102);
  ctx.fillStyle = '#A9A296';
  ctx.font = 'italic 22px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('Um nome. Uma família. Um legado.', width / 2, height - 68);

  return canvas;
}

export async function downloadReceiptPng(app: ApplicationRecord): Promise<void> {
  const canvas = await renderReceiptCanvas(app);
  const dataUrl = canvas.toDataURL('image/png', 1.0);
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `comprovativo-${app.protocol}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function downloadReceiptPdf(app: ApplicationRecord): Promise<void> {
  const canvas = await renderReceiptCanvas(app);
  const imgData = canvas.toDataURL('image/png', 1.0);

  // Fit high-res canvas onto A4 page preserving aspect ratio with obsidian background
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  pdf.setFillColor(7, 7, 7);
  pdf.rect(0, 0, pageWidth, pageHeight, 'F');

  const margin = 8;
  const maxW = pageWidth - margin * 2;
  const maxH = pageHeight - margin * 2;
  const ratio = Math.min(maxW / canvas.width, maxH / canvas.height);
  const drawW = canvas.width * ratio;
  const drawH = canvas.height * ratio;
  const x = (pageWidth - drawW) / 2;
  const y = (pageHeight - drawH) / 2;

  pdf.addImage(imgData, 'PNG', x, y, drawW, drawH, undefined, 'FAST');
  pdf.save(`comprovativo-${app.protocol}.pdf`);
}
