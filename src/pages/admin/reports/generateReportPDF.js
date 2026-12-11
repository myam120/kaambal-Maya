// src/components/admin/reports/generateReportPDF.js
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import logoUrl from '../../../assets/logo-kaambal.png';

// Paleta apagada, basada en el logo (turquesa y mostaza).
const COLORS = {
  cream: [250, 247, 240],
  teal: [62, 130, 140],
  tealDark: [41, 88, 96],
  tealSoft: [226, 238, 239],
  gold: [201, 168, 92],
  goldSoft: [247, 240, 222],
  text: [58, 68, 70],
  muted: [125, 135, 135],
  line: [225, 230, 228],
  zebra: [249, 250, 249],
};

// Carga el logo y lo convierte a base64 conservando su proporción.
function loadLogo() {
  return new Promise((resolve) => {
    const img = new Image();

    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      canvas.getContext('2d').drawImage(img, 0, 0);

      resolve({
        dataUrl: canvas.toDataURL('image/png'),
        ratio: img.naturalWidth / img.naturalHeight,
      });
    };

    // Si el logo falla, el PDF se genera igual sin él.
    img.onerror = () => resolve(null);
    img.src = logoUrl;
  });
}

const cleanName = (value) =>
  String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/_+/g, '_');

export async function generateReportPDF({
  grades,
  statistics,
  reportType,
  reportTitle,
  selectedStudentData,
  selectedGroupData,
  formatDate,
  formatPercent,
}) {
  if (!grades.length) return;

  const logo = await loadLogo();

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // ---------- Encabezado ----------
  const headerHeight = 36;

  doc.setFillColor(...COLORS.cream);
  doc.rect(0, 0, pageWidth, headerHeight, 'F');

  // Línea de acento: turquesa + mostaza.
  doc.setFillColor(...COLORS.teal);
  doc.rect(0, headerHeight, pageWidth, 1.2, 'F');
  doc.setFillColor(...COLORS.gold);
  doc.rect(pageWidth - 60, headerHeight, 60, 1.2, 'F');

  if (logo) {
    const logoHeight = 26;
    const logoWidth = logoHeight * logo.ratio;
    doc.addImage(logo.dataUrl, 'PNG', 14, (headerHeight - logoHeight) / 2, logoWidth, logoHeight);
  } else {
    doc.setTextColor(...COLORS.tealDark);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(20);
    doc.text('KAAMBAL MAYA', 14, 20);
  }

  doc.setTextColor(...COLORS.tealDark);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('Reporte de desempeño académico', pageWidth - 14, 17, { align: 'right' });

  doc.setTextColor(...COLORS.muted);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('Plataforma de aprendizaje de lengua maya', pageWidth - 14, 24, { align: 'right' });

  // ---------- Información del reporte ----------
  doc.setTextColor(...COLORS.tealDark);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(`Reporte ${reportTitle}`, 14, 50);

  doc.setTextColor(...COLORS.text);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);

  const reportDescription =
    reportType === 'individual'
      ? `Alumno: ${selectedStudentData?.name || 'No seleccionado'}`
      : reportType === 'grupal'
        ? `Grupo: ${selectedGroupData?.name || 'No seleccionado'}`
        : 'Resultados de todos los alumnos registrados';

  doc.text(reportDescription, 14, 57);

  const generatedAt = new Date().toLocaleString('es-MX', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  doc.setTextColor(...COLORS.muted);
  doc.text(`Fecha de generación: ${generatedAt}`, 14, 63);

  // ---------- Resumen estadístico ----------
  const statsY = 71;
  const stats = [
    ['Intentos calificados', statistics.total],
    ['Alumnos evaluados', statistics.uniqueStudents],
    ['Aprobados', statistics.passed],
    ['No aprobados', statistics.failed],
    ['Promedio', formatPercent(statistics.average)],
  ];

  const gap = 4;
  const boxWidth = (pageWidth - 28 - gap * 4) / 5;

  stats.forEach(([label, value], index) => {
    const x = 14 + index * (boxWidth + gap);

    // La última tarjeta (promedio) usa el tono mostaza suave.
    const isLast = index === stats.length - 1;
    doc.setFillColor(...(isLast ? COLORS.goldSoft : COLORS.tealSoft));
    doc.roundedRect(x, statsY, boxWidth, 19, 2, 2, 'F');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.muted);
    doc.text(String(label), x + 4, statsY + 7);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...COLORS.tealDark);
    doc.text(String(value), x + 4, statsY + 14);
  });

  // ---------- Tabla ----------
  const tableRows = grades.map((grade) => [
    grade.studentName,
    grade.groupName,
    grade.activityTitle,
    grade.topicTitle,
    grade.levelName,
    `${formatPercent(grade.percentage)}\n${grade.score} / ${grade.maxScore} puntos`,
    grade.passed ? 'Aprobado' : 'No aprobado',
    formatDate(grade.finishedAt),
  ]);

  autoTable(doc, {
    startY: 98,
    head: [['Alumno', 'Grupo', 'Actividad', 'Tema', 'Nivel', 'Calificación', 'Resultado', 'Fecha']],
    body: tableRows,
    theme: 'grid',
    margin: { left: 14, right: 14, bottom: 18 },
    styles: {
      font: 'helvetica',
      fontSize: 8,
      cellPadding: 3,
      textColor: COLORS.text,
      lineColor: COLORS.line,
      lineWidth: 0.2,
      valign: 'middle',
    },
    headStyles: {
      fillColor: COLORS.tealSoft,
      textColor: COLORS.tealDark,
      fontStyle: 'bold',
      lineColor: COLORS.teal,
    },
    alternateRowStyles: { fillColor: COLORS.zebra },
    columnStyles: {
      0: { cellWidth: 35 },
      1: { cellWidth: 20 },
      2: { cellWidth: 48 },
      3: { cellWidth: 30 },
      4: { cellWidth: 27 },
      5: { cellWidth: 32 },
      6: { cellWidth: 28 },
      7: { cellWidth: 30 },
    },
    // Resultado en tonos suaves en lugar de texto plano.
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 6) {
        const passed = data.cell.raw === 'Aprobado';
        data.cell.styles.textColor = passed ? [64, 125, 96] : [168, 98, 98];
        data.cell.styles.fontStyle = 'bold';
      }
    },
    didDrawPage: () => {
      const pageNumber = doc.internal.getCurrentPageInfo().pageNumber;

      doc.setDrawColor(...COLORS.gold);
      doc.setLineWidth(0.4);
      doc.line(14, pageHeight - 13, pageWidth - 14, pageHeight - 13);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...COLORS.muted);
      doc.text('Kaambal Maya | Reporte académico', 14, pageHeight - 8);
      doc.text(`Página ${pageNumber}`, pageWidth - 14, pageHeight - 8, { align: 'right' });
    },
  });

  // ---------- Guardar ----------
  let fileName = 'reporte_general';

  if (reportType === 'individual') {
    fileName = `reporte_individual_${cleanName(selectedStudentData?.name)}`;
  } else if (reportType === 'grupal') {
    fileName = `reporte_grupal_${cleanName(selectedGroupData?.name)}`;
  }

  doc.save(`${fileName}_${new Date().toISOString().slice(0, 10)}.pdf`);
}