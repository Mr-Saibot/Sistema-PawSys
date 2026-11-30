import { jsPDF } from 'jspdf';
import type { Ingreso } from '../tipos';

export function descargarComprobantePago(
  ingreso: Ingreso,
  nombreCliente: string,
): void {
  const documento = new jsPDF();
  const margen = 20;
  const ancho = 170;
  const fecha = new Date(ingreso.fecha).toLocaleDateString('es-PY');
  const formaPago = obtenerTextoFormaPago(ingreso.formaPago);

  documento.setFillColor(34, 92, 77);
  documento.rect(0, 0, 210, 35, 'F');
  documento.setTextColor(255, 255, 255);
  documento.setFontSize(22);
  documento.text('PawSys', margen, 16);
  documento.setFontSize(11);
  documento.text('Comprobante digital de pago', margen, 26);

  documento.setTextColor(45, 55, 52);
  documento.setFontSize(11);
  documento.text(`Comprobante N.° ${ingreso.id}`, margen, 52);
  documento.text(`Fecha: ${fecha}`, margen, 60);
  documento.line(margen, 68, margen + ancho, 68);

  documento.setTextColor(90, 100, 96);
  documento.setFontSize(10);
  documento.text('CLIENTE', margen, 82);
  documento.setTextColor(45, 55, 52);
  documento.setFontSize(12);
  documento.text(nombreCliente, margen, 91);

  documento.setTextColor(90, 100, 96);
  documento.setFontSize(10);
  documento.text('DETALLE DEL PAGO', margen, 110);
  documento.setTextColor(45, 55, 52);
  documento.setFontSize(12);
  documento.text(ajustarTexto(ingreso.concepto, 85), margen, 121);
  documento.setFontSize(10);
  documento.text(`Forma de pago: ${formaPago}`, margen, 132);
  documento.text(`Registrado por: ${ingreso.responsable}`, margen, 140);

  documento.setFillColor(241, 247, 244);
  documento.roundedRect(margen, 153, ancho, 27, 3, 3, 'F');
  documento.setTextColor(90, 100, 96);
  documento.text('TOTAL PAGADO', margen + 8, 164);
  documento.setTextColor(34, 92, 77);
  documento.setFontSize(18);
  documento.text(formatearGuaranies(ingreso.monto), margen + 8, 174);

  documento.setTextColor(110, 120, 116);
  documento.setFontSize(9);
  documento.text(
    'Este documento es un comprobante digital de pago y no constituye una factura fiscal.',
    margen,
    205,
  );
  documento.save(`comprobante-pago-${ingreso.id}.pdf`);
}

function obtenerTextoFormaPago(formaPago: string): string {
  if (formaPago === 'TRANSFERENCIA_QR') {
    return 'Transferencia / QR';
  }
  if (formaPago === 'TARJETA') {
    return 'Tarjeta';
  }
  return 'Efectivo';
}

function formatearGuaranies(monto: number | string): string {
  return new Intl.NumberFormat('es-PY', {
    style: 'currency',
    currency: 'PYG',
    maximumFractionDigits: 0,
  }).format(Number(monto));
}

function ajustarTexto(texto: string, maximo: number): string {
  if (texto.length <= maximo) {
    return texto;
  }
  return `${texto.slice(0, maximo - 3)}...`;
}
