import { OrdenCompra } from '../models/compras/orden-compra';
import { SolicitudPedido } from '../models/compras/solicitud-pedido';

const escapar = (valor: unknown): string => String(valor ?? '—').replace(/[&<>"']/g, caracter => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[caracter] ?? caracter);

const fecha = (valor: string | null): string => valor
  ? new Intl.DateTimeFormat('es-PE', { timeZone: 'UTC', day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(valor))
  : '—';

const importe = (valor: number): string => new Intl.NumberFormat('es-PE', {
  minimumFractionDigits: 2, maximumFractionDigits: 2,
}).format(valor);

export function abrirDocumentoCompras(): Window | null {
  return window.open('', '_blank', 'width=1000,height=750');
}

function imprimir(ventana: Window, titulo: string, contenido: string): void {
  ventana.addEventListener('load', () => { ventana.focus(); ventana.print(); }, { once: true });
  ventana.document.open();
  ventana.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${escapar(titulo)}</title>
    <style>
      @page { size: A4; margin: 16mm; }
      body { font: 12px Arial, sans-serif; color: #17212d; }
      header { display: flex; justify-content: space-between; align-items: start; border-bottom: 4px solid #ffbb00; padding-bottom: 12px; }
      h1 { font-size: 21px; margin: 0 0 4px; } h2 { font-size: 13px; margin: 20px 0 8px; }
      .marca { color: #403b96; font-size: 17px; font-weight: bold; display: flex; align-items: center; gap: 10px; }
      .marca img { width: 42px; height: 42px; object-fit: contain; }
      .numero { text-align: right; } .numero strong { display: block; font-size: 15px; }
      .datos { display: grid; grid-template-columns: 1fr 1fr; gap: 9px 25px; margin: 20px 0; }
      .datos div { min-height: 28px; } .datos small { display: block; color: #5b6570; margin-bottom: 3px; }
      table { width: 100%; border-collapse: collapse; margin-top: 16px; }
      th, td { border: 1px solid #aeb9c3; padding: 7px; text-align: left; }
      th { background: #e7eef4; } .num { text-align: right; }
      .totales { margin: 15px 0 0 auto; width: 270px; } .totales div { display: flex; justify-content: space-between; padding: 5px 0; }
      .totales .final { border-top: 2px solid #174b78; font-weight: bold; font-size: 14px; }
      .observacion { margin-top: 20px; white-space: pre-wrap; }
      .firmas { display: flex; justify-content: space-around; margin-top: 80px; gap: 35px; }
      .firmas div { border-top: 1px solid #17212d; padding-top: 7px; text-align: center; width: 220px; }
      @media screen { body { max-width: 800px; margin: 35px auto; } }
    </style></head><body>${contenido}</body></html>`);
  ventana.document.close();
}

export function imprimirSolicitudPedido(s: SolicitudPedido, ventana: Window): void {
  const filas = s.detalles.map(d => `<tr><td>${d.numeroLinea}</td><td>${escapar(d.productoSku)}</td><td>${escapar(d.descripcion)}</td><td>${escapar(d.unidad)}</td><td class="num">${d.cantidad}</td></tr>`).join('');
  imprimir(ventana, `Solicitud de pedido ${s.numero}`, `
    <header><div><div class="marca"><img src="/imagenes/logo_ONEMASS.png" alt="OneMASS">ONEMASS · Sistema de Gestión Empresarial</div><h1>Solicitud de pedido</h1></div><div class="numero">N.º<strong>${escapar(s.numero)}</strong></div></header>
    <div class="datos"><div><small>Fecha de solicitud</small>${fecha(s.fechaSolicitud)}</div><div><small>Área solicitante</small>${escapar(s.areaSolicitante)}</div>
    <div><small>Tipo</small>${escapar(s.tipo)}</div><div><small>Estado</small>${escapar(s.estado)}</div></div>
    <h2>Detalle solicitado</h2><table><thead><tr><th>N.º</th><th>SKU</th><th>Descripción</th><th>Unidad</th><th class="num">Cantidad</th></tr></thead><tbody>${filas}</tbody></table>
    ${s.observacion ? `<p class="observacion"><strong>Observación:</strong> ${escapar(s.observacion)}</p>` : ''}
    <div class="firmas"><div>Solicitante</div><div>Jefatura / autorización</div></div>`);
}

export function imprimirOrdenCompra(o: OrdenCompra, ventana: Window): void {
  const filas = o.detalles.map(d => `<tr><td>${d.numeroLinea}</td><td>${escapar(d.productoSku)}</td><td>${escapar(d.productoNombre)}</td><td class="num">${d.cantidadOrdenada}</td><td class="num">${importe(d.precioUnitario)}</td><td class="num">${importe(d.importeTotal)}</td></tr>`).join('');
  imprimir(ventana, `Orden de compra ${o.numero}`, `
    <header><div><div class="marca"><img src="/imagenes/logo_ONEMASS.png" alt="OneMASS">ONEMASS · Sistema de Gestión Empresarial</div><h1>Orden de compra</h1></div><div class="numero">N.º<strong>${escapar(o.numero)}</strong></div></header>
    <div class="datos"><div><small>Proveedor</small>${escapar(o.proveedorRazonSocial)}</div><div><small>RUC</small>${escapar(o.proveedorRuc)}</div>
    <div><small>Dirección del proveedor</small>${escapar(o.proveedorDireccion)}</div><div><small>Fecha de emisión</small>${fecha(o.fechaEmision)}</div>
    <div><small>Entrega esperada</small>${fecha(o.fechaEntregaEsperada)}</div><div><small>Moneda</small>${escapar(o.monedaCodigo)}</div>
    <div><small>Tipo de compra</small>${escapar(o.tipoCompra)}</div><div><small>Conformidad de servicio</small>${fecha(o.fechaConformidadServicio)}</div>
    <div><small>Solicitud de cotización</small>${escapar(o.solicitudCotizacionNumero)}</div><div><small>Solicitudes de pedido</small>${escapar(o.solicitudesPedido?.join(', '))}</div></div>
    <h2>Detalle de la orden</h2><table><thead><tr><th>N.º</th><th>SKU</th><th>Producto</th><th class="num">Cantidad</th><th class="num">Precio</th><th class="num">Importe</th></tr></thead><tbody>${filas}</tbody></table>
    <div class="totales"><div><span>Subtotal</span><span>${importe(o.subtotal)}</span></div><div><span>Impuestos</span><span>${importe(o.impuestoTotal)}</span></div><div class="final"><span>Total ${escapar(o.monedaCodigo)}</span><span>${importe(o.importeTotal)}</span></div></div>
    ${o.observacion ? `<p class="observacion"><strong>Observación:</strong> ${escapar(o.observacion)}</p>` : ''}
    <div class="firmas"><div>Responsable de compras</div><div>Proveedor / recepción</div></div>`);
}
