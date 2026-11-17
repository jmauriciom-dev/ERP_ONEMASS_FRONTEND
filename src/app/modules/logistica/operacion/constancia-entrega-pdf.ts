import type { RecepcionTienda } from '../../../core/models/distribucion/distribucion';

interface ContextoEntrega {
  viaje: string;
  pedido: string;
  guia: string;
  origen: string;
  destino: string;
  placa: string;
  conductor: string;
}

export async function generarConstanciaEntregaPdf(recepcion: RecepcionTienda, contexto: ContextoEntrega) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);
  const doc = new jsPDF({ format: 'a4', unit: 'mm' });
  const numero = new Intl.NumberFormat('es-PE', { maximumFractionDigits: 4 });
  const referencia = 'CE-' + recepcion.id;
  const fechaRecepcion = new Date(recepcion.fechaRecepcion);
  const fecha = Number.isNaN(fechaRecepcion.getTime())
    ? recepcion.fechaRecepcion
    : fechaRecepcion.toLocaleString('es-PE');
  const margen = 15;

  doc.setProperties({ title: 'Constancia de entrega ' + referencia, author: 'OneMASS' });
  doc.setTextColor(64, 59, 150);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('OneMASS', margen, 16);
  doc.setFontSize(22);
  doc.text('Constancia de entrega', margen, 27);
  doc.setTextColor(32, 35, 56);
  doc.setFontSize(10);
  doc.text('Referencia ' + referencia + ' | Recepción ' + recepcion.id, margen, 35);
  doc.setDrawColor(64, 59, 150);
  doc.line(margen, 40, 195, 40);

  autoTable(doc, {
    startY: 46,
    margin: { top: margen, right: margen, bottom: 20, left: margen },
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 3, overflow: 'linebreak' },
    columnStyles: { 0: { cellWidth: 36, fontStyle: 'bold', fillColor: [245, 245, 250] } },
    rowPageBreak: 'avoid',
    body: [
      ['Viaje', contexto.viaje],
      ['Pedido', contexto.pedido],
      ['Guía de remisión', contexto.guia],
      ['Origen', contexto.origen],
      ['Destino', contexto.destino],
      ['Vehículo', contexto.placa],
      ['Conductor', contexto.conductor],
      ['Fecha de recepción', fecha],
      ['Estado registrado', recepcion.estado],
    ],
  });

  autoTable(doc, {
    margin: { top: margen, right: margen, bottom: 20, left: margen },
    head: [['Producto', 'Enviado', 'Recibido', 'Diferencia']],
    body: recepcion.detalles.map(linea => [
      linea.productoNombre,
      numero.format(linea.cantidadEnviada),
      numero.format(linea.cantidadRecibida),
      numero.format(linea.diferencia),
    ]),
    headStyles: { fillColor: [64, 59, 150] },
    styles: { fontSize: 9, cellPadding: 3, overflow: 'linebreak' },
    columnStyles: {
      0: { cellWidth: 102 },
      1: { cellWidth: 26, halign: 'right' },
      2: { cellWidth: 26, halign: 'right' },
      3: { cellWidth: 26, halign: 'right' },
    },
    rowPageBreak: 'avoid',
  });

  autoTable(doc, {
    margin: { top: margen, right: margen, bottom: 20, left: margen },
    theme: 'plain',
    styles: { fontSize: 9, cellPadding: 3, overflow: 'linebreak' },
    body: [
      ['Observaciones de recepción', recepcion.observacion || 'Sin observaciones registradas.'],
      [{ content: 'Constancia interna generada con los datos de recepción registrados en el ERP.', colSpan: 2 }],
      [{ content: 'Firma de quien entrega ____________________    Firma de quien recibe ____________________', colSpan: 2 }],
      [{ content: 'Nombre y documento de quien recibe __________________________________________________', colSpan: 2 }],
    ],
  });

  const paginas = doc.getNumberOfPages();
  for (let pagina = 1; pagina <= paginas; pagina++) {
    doc.setPage(pagina);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(90, 91, 113);
    doc.text(referencia, margen, 286);
    doc.text('Página ' + pagina + ' de ' + paginas, 195, 286, { align: 'right' });
  }
  return doc;
}
