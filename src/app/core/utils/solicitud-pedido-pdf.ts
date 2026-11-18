import type { SolicitudPedido } from '../models/compras/solicitud-pedido';

async function generarSolicitudPedidoPdf(solicitud: SolicitudPedido) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);
  const doc = new jsPDF({ format: 'a4', unit: 'mm' });
  const margen = 15;
  const fecha = new Intl.DateTimeFormat('es-PE', { timeZone: 'UTC' }).format(new Date(solicitud.fechaSolicitud));

  doc.setProperties({ title: `Solicitud de pedido ${solicitud.numero}`, author: 'OneMASS' });
  doc.setTextColor(64, 59, 150);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('OneMASS', margen, 16);
  doc.setFontSize(20);
  doc.text('Solicitud de pedido', margen, 27);
  doc.setTextColor(35, 37, 55);
  doc.setFontSize(10);
  doc.text(`N.º ${solicitud.numero}`, margen, 35);
  doc.setDrawColor(64, 59, 150);
  doc.line(margen, 39, 195, 39);

  autoTable(doc, {
    startY: 45,
    margin: { left: margen, right: margen },
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 2.5, overflow: 'linebreak' },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 35 }, 1: { cellWidth: 55 }, 2: { fontStyle: 'bold', cellWidth: 35 }, 3: { cellWidth: 55 } },
    body: [
      ['Fecha', fecha, 'Estado', solicitud.estado.replaceAll('_', ' ')],
      ['Área solicitante', solicitud.areaSolicitante, 'Tipo de compra', solicitud.tipo],
    ],
  });
  autoTable(doc, {
    startY: 67,
    margin: { left: margen, right: margen, bottom: 32 },
    head: [['N.º', 'SKU', 'Descripción', 'Unidad', 'Cantidad']],
    body: solicitud.detalles.map(d => [String(d.numeroLinea), d.productoSku ?? '—', d.descripcion, d.unidad, String(d.cantidad)]),
    headStyles: { fillColor: [64, 59, 150] },
    styles: { fontSize: 9, cellPadding: 2.5, overflow: 'linebreak' },
    columnStyles: { 0: { cellWidth: 12 }, 1: { cellWidth: 26 }, 3: { cellWidth: 24 }, 4: { cellWidth: 22, halign: 'right' } },
    rowPageBreak: 'avoid',
  });

  const observacion = solicitud.observacion?.trim();
  const ultimoY = (doc as typeof doc & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 70;
  if (observacion) {
    let y = ultimoY + 9;
    const lineas = doc.splitTextToSize(`Observación: ${observacion}`, 180) as string[];
    if (y + lineas.length * 5 > 255) { doc.addPage(); y = 20; }
    doc.setFont('helvetica', 'normal');
    doc.text(lineas, margen, y);
  }

  const paginas = doc.getNumberOfPages();
  for (let pagina = 1; pagina <= paginas; pagina++) {
    doc.setPage(pagina);
    if (pagina === paginas) {
      doc.setDrawColor(100, 100, 100);
      doc.line(24, 268, 85, 268);
      doc.line(125, 268, 186, 268);
      doc.setFontSize(9);
      doc.text('Solicitante', 54, 273, { align: 'center' });
      doc.text('Jefatura / autorización', 155, 273, { align: 'center' });
    }
    doc.setFontSize(8);
    doc.setTextColor(100, 100, 100);
    doc.text(solicitud.numero, margen, 286);
    doc.text(`Página ${pagina} de ${paginas}`, 195, 286, { align: 'right' });
  }
  return doc;
}

export async function verSolicitudPedidoPdf(solicitud: SolicitudPedido, ventana = window.open('', '_blank')): Promise<void> {
  if (!ventana) throw new Error('Permite las ventanas emergentes para ver el PDF.');
  try {
    ventana.document.body.textContent = 'Generando PDF...';
    const doc = await generarSolicitudPedidoPdf(solicitud);
    const url = URL.createObjectURL(doc.output('blob'));
    ventana.location.href = url;
    window.setTimeout(() => URL.revokeObjectURL(url), 10 * 60 * 1000);
  } catch (error) {
    ventana.close();
    throw error;
  }
}

export async function descargarSolicitudPedidoPdf(solicitud: SolicitudPedido): Promise<void> {
  const doc = await generarSolicitudPedidoPdf(solicitud);
  const numero = solicitud.numero.replace(/[^a-z0-9-]/gi, '-');
  doc.save(`solicitud-pedido-${numero}.pdf`);
}
