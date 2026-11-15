import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import Papa from 'papaparse';

export const exportToPDF = ({
  title = 'Report',
  subtitle = 'MEDTRACK AI Healthcare Inventory & Safety System',
  columns,
  rows,
  fileName = 'report.pdf',
}) => {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'pt',
    format: 'a4',
  });

  // Header Title
  doc.setFillColor(10, 37, 64); // Navy
  doc.rect(0, 0, doc.internal.pageSize.width, 60, 'F');

  doc.setFontSize(18);
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.text('MEDTRACK AI – ' + title.toUpperCase(), 40, 36);

  doc.setFontSize(10);
  doc.setTextColor(200, 220, 240);
  doc.setFont('helvetica', 'normal');
  doc.text(`${subtitle} | Generated on ${new Date().toLocaleString()}`, 40, 50);

  // Table
  autoTable(doc, {
    startY: 80,
    head: [columns],
    body: rows,
    theme: 'grid',
    headStyles: {
      fillColor: [13, 148, 136], // Teal
      textColor: [255, 255, 255],
      fontSize: 10,
      fontStyle: 'bold',
    },
    bodyStyles: {
      fontSize: 9,
      textColor: [30, 41, 59],
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    margin: { left: 40, right: 40 },
  });

  doc.save(fileName);
};

export const exportToCSV = (data, fileName = 'export.csv') => {
  const csv = Papa.unparse(data);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', fileName);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
