import type { jsPDF } from 'jspdf';

/** Cabecera institucional común; el contenido propio de cada documento empieza debajo. */
export async function agregarCabeceraOneMass(doc: jsPDF, titulo: string, referencia: string): Promise<void> {
  doc.setFillColor(248, 248, 253);
  doc.roundedRect(15, 10, 180, 32, 2, 2, 'F');
  try {
    const respuesta = await fetch('/imagenes/logo_ONEMASS.png');
    if (respuesta.ok) {
      const imagen = await createImageBitmap(await respuesta.blob());
      const lienzo = document.createElement('canvas');
      lienzo.width = lienzo.height = 260;
      lienzo.getContext('2d')?.drawImage(imagen, 0, 0, 260, 260);
      imagen.close();
      doc.addImage(lienzo.toDataURL('image/png'), 'PNG', 18, 12, 25, 25);
    }
  } catch {
    // El documento conserva su texto y se puede descargar aunque falle la imagen.
  }
  doc.setTextColor(64, 59, 150);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text('ONEMASS', 46, 21);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text('Sistema de Gestión Empresarial', 46, 27);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(titulo, 192, 21, { align: 'right' });
  doc.setFontSize(9);
  doc.text(referencia, 192, 29, { align: 'right' });
  doc.setDrawColor(255, 187, 0);
  doc.setLineWidth(1.2);
  doc.line(15, 43, 195, 43);
}
