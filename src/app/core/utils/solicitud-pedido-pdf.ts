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
  doc.setFillColor(248, 248, 253);
  doc.roundedRect(margen, 10, 180, 32, 2, 2, 'F');
  try {
    const respuesta = await fetch('/imagenes/logo_ONEMASS.png');
    if (respuesta.ok) {
      const imagen = await createImageBitmap(await respuesta.blob());
      const lienzo = document.createElement('canvas');
      lienzo.width = 260;
      lienzo.height = 260;
      lienzo.getContext('2d')?.drawImage(imagen, 0, 0, 260, 260);
      imagen.close();
      doc.addImage(lienzo.toDataURL('image/png'), 'PNG', margen + 3, 12, 25, 25);
    }
  } catch {
    // El documento sigue disponible si falla la carga del recurso gráfico.
  }
  doc.setTextColor(64, 59, 150);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text('ONEMASS', margen + 31, 21);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text('Sistema de Gestión Empresarial', margen + 31, 27);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('SOLICITUD DE PEDIDO', 192, 21, { align: 'right' });
  doc.setTextColor(35, 37, 55);
  doc.setFontSize(9);
  doc.text(`N.º ${solicitud.numero}`, 192, 29, { align: 'right' });
  doc.setDrawColor(255, 187, 0);
  doc.setLineWidth(1.2);
  doc.line(margen, 43, 195, 43);

  autoTable(doc, {
    startY: 49,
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
    startY: ((doc as typeof doc & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 66) + 7,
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
