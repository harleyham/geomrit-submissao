const fs = require('fs');
const PDFDocument = require('pdfkit');
const { getEventLogoAbsPath } = require('./event-logo');

// Dimensões do logo sem dependências: PNG (IHDR, offsets 16/20) ou JPEG
// (marcadores SOF). Retorna null quando não consegue ler.
function getImageSize(absPath) {
  try {
    const buf = fs.readFileSync(absPath);
    if (buf.length > 24 && buf.readUInt32BE(0) === 0x89504e47) {
      const width = buf.readUInt32BE(16);
      const height = buf.readUInt32BE(20);
      return width > 0 && height > 0 ? { width, height } : null;
    }
    if (buf.length > 4 && buf[0] === 0xff && buf[1] === 0xd8) {
      let offset = 2;
      while (offset + 9 < buf.length) {
        if (buf[offset] !== 0xff) { offset += 1; continue; }
        const marker = buf[offset + 1];
        if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
          const width = buf.readUInt16BE(offset + 7);
          const height = buf.readUInt16BE(offset + 5);
          return width > 0 && height > 0 ? { width, height } : null;
        }
        if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) { offset += 2; continue; }
        offset += 2 + buf.readUInt16BE(offset + 2);
      }
    }
  } catch (_) { return null; }
  return null;
}

// Relatório final de análise dos artigos (PDF): nome do evento, local e
// período de realização, listagem dos artigos ordenados pela Nota Média
// (artigos sem nota ao final) e nomes dos revisores atribuídos. Apenas
// apresentação — consultas, ordenação e formatação da nota são da rota.

function formatBRDate(value) {
  const match = String(value || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : '';
}

function eventPeriod(event) {
  const start = formatBRDate(event.date_start);
  const end = formatBRDate(event.date_end);
  if (start && end) return `${start} a ${end}`;
  if (start) return `a partir de ${start}`;
  if (end) return `até ${end}`;
  return 'A definir';
}

// No relatório, a coluna exibe apenas a Nota Média (duas casas em vírgula);
// a contagem de pareceres considerados não entra no PDF.
function formatNota(row) {
  if (!row || !(Number(row.scored_count) > 0)) return '—';
  return Number(row.avg_score).toFixed(2).replace('.', ',');
}

function createArticleReportPdf(event, rows, reviewerNames = []) {
  const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 40 });

  const pageWidth = doc.page.width - 80;
  const noteWidth = pageWidth * 0.14;
  const decisionWidth = pageWidth * 0.16;
  const columns = [
    { label: '#', x: 40, width: 24 },
    { label: 'Artigo', x: 64, width: pageWidth - 24 - noteWidth - decisionWidth, center: true },
    { label: 'Nota Média', x: 64 + pageWidth - 24 - noteWidth - decisionWidth, width: noteWidth, center: true },
    { label: 'Decisão', x: 64 + pageWidth - 24 - decisionWidth, width: decisionWidth, center: true }
  ];
  const bottomMargin = 40;

  // Logo do evento (quando houver) como primeiro elemento, no topo da
  // página e centralizado: dimensões lidas do arquivo (mantendo a proporção,
  // sem ampliar), x centralizado e cursor avançado manualmente abaixo dele.
  const logoAbs = getEventLogoAbsPath(event);
  if (logoAbs) {
    try {
      const maxW = 160;
      const maxH = 80;
      const size = getImageSize(logoAbs);
      let w = maxW;
      let h = maxH;
      if (size) {
        const scale = Math.min(maxW / size.width, maxH / size.height, 1);
        w = Math.max(1, Math.round(size.width * scale));
        h = Math.max(1, Math.round(size.height * scale));
      }
      const x = 40 + (pageWidth - w) / 2;
      doc.image(logoAbs, x, 40, { width: w, height: h });
      doc.y = 40 + h + 14;
    } catch (err) {
      console.error('Erro ao renderizar o logo do evento no PDF:', err && err.message);
    }
  }

  doc.fontSize(16).font('Helvetica-Bold').text('Relatório Final de Análise dos Artigos', { align: 'center' });
  doc.moveDown(0.4);
  doc.fontSize(11).font('Helvetica-Bold').text(String(event.name || ''), { align: 'center' });
  doc.fontSize(9).font('Helvetica').text(`Local: ${String(event.location || '').trim() || 'Não informado'}`, { align: 'center' });
  doc.fontSize(9).font('Helvetica').text(`Período: ${eventPeriod(event)}`, { align: 'center' });
  doc.moveDown(0.5);
  doc.fontSize(8).font('Helvetica').text(
    `Artigos ordenados pela Nota Média (média aritmética das notas dos revisores; artigos sem nota ao final). ` +
    `Exportado em ${new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })} · ${rows.length} artigo(s)`,
    { align: 'center' }
  );
  doc.moveDown(0.8);

  // Cabeçalhos de Artigo/Nota Média/Decisão centralizados em relação às
  // colunas (alinham com os dados centralizados); "#" permanece à esquerda.
  function drawHeader(yPos) {
    doc.fontSize(8).font('Helvetica-Bold');
    columns.forEach((col) => doc.text(col.label, col.x, yPos, { width: col.width, align: col.center ? 'center' : 'left' }));
    doc.moveTo(40, yPos + 14).lineTo(40 + pageWidth, yPos + 14).stroke({ color: '#999999' });
    return yPos + 22;
  }

  let y = drawHeader(doc.y);

  if (!rows.length) {
    doc.font('Helvetica').fontSize(10).text('Nenhum artigo submetido neste evento.', 40, y);
    return doc;
  }

  rows.forEach((row, index) => {
    doc.font('Helvetica').fontSize(8);
    const title = String(row.title || 'Sem título');
    const nota = formatNota(row);
    const decision = String(row.decision || '—');
    const rowHeight = Math.max(
      doc.heightOfString(title, { width: columns[1].width }),
      doc.heightOfString(nota, { width: columns[2].width }),
      doc.heightOfString(decision, { width: columns[3].width }),
      12
    ) + 8;
    if (y + rowHeight > doc.page.height - bottomMargin) {
      doc.addPage();
      y = drawHeader(40);
      doc.font('Helvetica').fontSize(8);
    }
    doc.text(String(index + 1), columns[0].x, y, { width: columns[0].width });
    doc.text(title, columns[1].x, y, { width: columns[1].width });
    doc.text(nota, columns[2].x, y, { width: columns[2].width, align: 'center' });
    doc.text(decision, columns[3].x, y, { width: columns[3].width, align: 'center' });
    doc.moveTo(40, y + rowHeight - 4).lineTo(40 + pageWidth, y + rowHeight - 4).stroke({ color: '#dddddd' });
    y += rowHeight;
  });

  // Revisores ao final do documento, um por linha, com espaçamento entre as
  // linhas para assinatura digital (nomes do evento, ordem alfabética).
  if (reviewerNames && reviewerNames.length) {
    doc.moveDown(1.5);
    if (doc.y + 70 > doc.page.height - bottomMargin) {
      doc.addPage();
      y = 40;
    } else {
      y = doc.y;
    }
    doc.font('Helvetica-Bold').fontSize(11).text('Revisores', 40, y, { width: pageWidth });
    doc.font('Helvetica').fontSize(10);
    // Espaçamento generoso entre os nomes: cada linha reserva área para a
    // inclusão posterior da assinatura digital de cada revisor.
    reviewerNames.forEach((name) => {
      if (doc.y + 70 > doc.page.height - bottomMargin) {
        doc.addPage();
        doc.font('Helvetica').fontSize(10);
      }
      doc.text(String(name), 40, doc.y, { width: pageWidth });
      doc.moveDown(3);
    });
  }

  return doc;
}

module.exports = { createArticleReportPdf, formatNota, eventPeriod };