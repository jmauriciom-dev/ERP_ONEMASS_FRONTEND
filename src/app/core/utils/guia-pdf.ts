import type { GuiaRemision } from '../models/distribucion/distribucion';

const numero = new Intl.NumberFormat('es-PE', { maximumFractionDigits: 4 });

export async function generarGuiaPdf(guia: GuiaRemision, pedido: string) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);
  const doc = new jsPDF({ format: 'a4', unit: 'mm' });
  const margen = 15;

  doc.setProperties({ title: `Guía de remisión ${guia.numeroCompleto}`, author: 'OneMASS' });
  doc.setTextColor(64, 59, 150);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('OneMASS', margen, 16);
  doc.setFontSize(22);
  doc.text('Guía de remisión', margen, 26);
  doc.setTextColor(32, 35, 56);
  doc.setFontSize(10);
  doc.text(`${guia.numeroCompleto}  |  Pedido ${pedido}`, margen, 33);
  doc.setDrawColor(64, 59, 150);
  doc.line(margen, 37, 195, 37);
  doc.setTextColor(115, 77, 0);
  doc.text('Documento de prueba · Emisión simulada', margen, 44);

  autoTable(doc, {
    startY: 49,
    margin: { top: margen, right: margen, bottom: 18, left: margen },
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 2.4, overflow: 'linebreak' },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 27, fillColor: [245, 245, 250] },
      1: { cellWidth: 63 },
      2: { fontStyle: 'bold', cellWidth: 27, fillColor: [245, 245, 250] },
      3: { cellWidth: 63 },
    },
    rowPageBreak: 'avoid',
    body: [
      ['Emisión', guia.fechaEmision, 'Inicio del traslado', guia.fechaInicioTraslado],
      ['Origen', guia.puntoPartida, 'Destino', guia.puntoLlegada],
      ['Motivo', guia.motivoTraslado, 'Modalidad', guia.modalidadTransporte],
      ['Bultos', numero.format(guia.cantidadBultos), 'Peso bruto', numero.format(guia.pesoBrutoTotalKg) + ' kg'],
      ['Placa', guia.placa || 'Pendiente', 'Licencia', guia.conductorLicencia || 'Pendiente'],
      ['Conductor', { content: guia.conductorNombre || 'Pendiente', colSpan: 3 }],
    ],
  });

  autoTable(doc, {
    margin: { top: margen, right: margen, bottom: 18, left: margen },
    head: [['N.º', 'Mercadería trasladada', 'Unidad', 'Cantidad']],
    body: guia.detalles.map((linea) => [
      String(linea.numeroLinea), linea.descripcion, linea.unidad, numero.format(linea.cantidad),
    ]),
    headStyles: { fillColor: [64, 59, 150] },
    styles: { fontSize: 9, cellPadding: 2.4, overflow: 'linebreak' },
    columnStyles: { 0: { cellWidth: 12 }, 2: { cellWidth: 20 }, 3: { cellWidth: 22, halign: 'right' } },
    rowPageBreak: 'avoid',
  });

  const paginas = doc.getNumberOfPages();
  for (let pagina = 1; pagina <= paginas; pagina++) {
    doc.setPage(pagina);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(90, 91, 113);
    doc.text(guia.numeroCompleto, margen, 286);
    doc.text(`Página ${pagina} de ${paginas}`, 195, 286, { align: 'right' });
  }

  return doc;
}

export async function descargarGuiaPdf(guia: GuiaRemision, pedido: string): Promise<void> {
  const doc = await generarGuiaPdf(guia, pedido);
  const identificador = guia.numeroCompleto.replace(/[^a-z0-9-]/gi, '-');
  doc.save(`guia-remision-${identificador}.pdf`);
}
