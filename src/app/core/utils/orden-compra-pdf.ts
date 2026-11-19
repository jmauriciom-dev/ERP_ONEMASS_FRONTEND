import type { OrdenCompra } from '../models/compras/orden-compra';

async function generarOrdenCompraPdf(orden: OrdenCompra) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const doc = new jsPDF({ format: 'a4', unit: 'mm' });
  doc.setProperties({ title: `Orden de compra ${orden.numero}`, author: 'OneMASS' });
  doc.setFillColor(248, 248, 253);
  doc.roundedRect(15, 10, 180, 32, 2, 2, 'F');
  const respuesta = await fetch('/imagenes/logo_ONEMASS.png');
  if (!respuesta.ok) throw new Error('No se pudo cargar el logo de OneMASS para la orden.');
  const imagen = await createImageBitmap(await respuesta.blob());
  const lienzo = document.createElement('canvas');
  lienzo.width = lienzo.height = 260;
  const contexto = lienzo.getContext('2d');
  if (!contexto) throw new Error('No se pudo preparar el logo de la orden.');
  contexto.drawImage(imagen, 0, 0, 260, 260);
  imagen.close();
  doc.addImage(lienzo.toDataURL('image/png'), 'PNG', 18, 12, 25, 25);
  doc.setTextColor(64, 59, 150);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(17); doc.text('ONEMASS', 46, 21);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.text('Sistema de Gestión Empresarial', 46, 27);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.text('ORDEN DE COMPRA', 192, 21, { align: 'right' });
  doc.setFontSize(9); doc.text(orden.numero, 192, 29, { align: 'right' });
  doc.setDrawColor(255, 187, 0); doc.setLineWidth(1.2); doc.line(15, 43, 195, 43);

  autoTable(doc, {
    startY: 49, margin: { left: 15, right: 15 }, theme: 'plain',
    styles: { fontSize: 9, cellPadding: 2.5 },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 33 }, 1: { cellWidth: 57 }, 2: { fontStyle: 'bold', cellWidth: 33 }, 3: { cellWidth: 57 } },
    body: [
      ['Proveedor', orden.proveedorRazonSocial, 'RUC', orden.proveedorRuc],
      ['Fecha de emisión', orden.fechaEmision, 'Estado', orden.estado],
      ['Moneda', orden.monedaCodigo, 'Tipo de compra', orden.tipoCompra],
      ['Cotización', orden.solicitudCotizacionNumero ?? '—', 'Solicitud', orden.solicitudesPedido?.join(', ') || '—'],
    ],
  });
  const datosY = (doc as typeof doc & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 80;
  autoTable(doc, {
    startY: datosY + 8, margin: { left: 15, right: 15, bottom: 35 }, theme: 'grid',
    head: [['Ítem', 'Descripción', 'Cantidad', 'Precio unitario', 'Base', 'IGV', 'Total']],
    body: orden.detalles.map(d => [
      String(d.numeroLinea), d.productoNombre, String(d.cantidadOrdenada),
      d.precioUnitario.toFixed(2), d.subtotal.toFixed(2), d.importeImpuesto.toFixed(2), d.importeTotal.toFixed(2),
    ]),
    headStyles: { fillColor: [64, 59, 150] },
    styles: { fontSize: 8, cellPadding: 2.3, overflow: 'linebreak' },
    columnStyles: { 0: { cellWidth: 12 }, 2: { cellWidth: 23, halign: 'right' }, 3: { cellWidth: 25, halign: 'right' }, 4: { cellWidth: 22, halign: 'right' }, 5: { cellWidth: 20, halign: 'right' }, 6: { cellWidth: 22, halign: 'right' } },
    rowPageBreak: 'avoid',
  });
  let y = ((doc as typeof doc & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 100) + 10;
  if (y > 242) { doc.addPage(); y = 24; }
  doc.setFontSize(10); doc.setTextColor(35, 37, 55);
  doc.text(`Base sin IGV: ${orden.monedaCodigo} ${orden.subtotal.toFixed(2)}`, 195, y, { align: 'right' });
  if (orden.descuentoTotal) doc.text(`Descuento aplicado: ${orden.monedaCodigo} ${orden.descuentoTotal.toFixed(2)}`, 195, y + 6, { align: 'right' });
  doc.text(`IGV: ${orden.monedaCodigo} ${orden.impuestoTotal.toFixed(2)}`, 195, y + (orden.descuentoTotal ? 12 : 6), { align: 'right' });
  doc.setFont('helvetica', 'bold');
  doc.text(`Total: ${orden.monedaCodigo} ${orden.importeTotal.toFixed(2)}`, 195, y + (orden.descuentoTotal ? 20 : 14), { align: 'right' });
  const paginas = doc.getNumberOfPages();
  for (let pagina = 1; pagina <= paginas; pagina++) {
    doc.setPage(pagina); doc.setDrawColor(210, 210, 220); doc.line(15, 280, 195, 280);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(100, 100, 100);
    doc.text(orden.numero, 15, 286); doc.text(`Página ${pagina} de ${paginas}`, 195, 286, { align: 'right' });
  }
  return doc;
}

export async function verOrdenCompraPdf(orden: OrdenCompra, ventana: Window | null): Promise<void> {
  if (!ventana) throw new Error('Permite las ventanas emergentes para ver el PDF.');
  try {
    ventana.document.body.textContent = 'Generando PDF...';
    const doc = await generarOrdenCompraPdf(orden);
    const url = URL.createObjectURL(doc.output('blob'));
    ventana.location.href = url;
    window.setTimeout(() => URL.revokeObjectURL(url), 10 * 60 * 1000);
  } catch (error) { ventana.close(); throw error; }
}

export async function descargarOrdenCompraPdf(orden: OrdenCompra): Promise<void> {
  const doc = await generarOrdenCompraPdf(orden);
  doc.save(`orden-compra-${orden.numero.replace(/[^a-z0-9-]/gi, '-')}.pdf`);
}
