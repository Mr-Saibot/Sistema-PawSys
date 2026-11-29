import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { Rol } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCajaDto } from './dto/create-caja.dto';

@Injectable()
export class CajaService {
  constructor(private readonly prisma: PrismaService) {}

  async abrir(dto: CreateCajaDto, usuarioId: number) {
    const cajaAbierta = await this.prisma.caja.findFirst({ where: { estado: 'ABIERTA' } });
    if (cajaAbierta) throw new BadRequestException('Ya existe una caja abierta');
    const administrador = await this.prisma.administrador.findUnique({ where: { usuarioId } });
    if (!administrador) throw new NotFoundException('No existe un perfil de administrador para este usuario');

    return this.prisma.caja.create({
      data: {
        saldoInicial: dto.saldoInicial,
        saldoActual: dto.saldoInicial,
        administradorId: administrador.id,
        estado: 'ABIERTA',
      },
    });
  }

  async cerrar(id: number) {
    return this.prisma.$transaction(async (transaction) => {
      const caja = await transaction.caja.findUnique({
        where: { id },
        include: { ingresos: true, egresos: true },
      });
      if (!caja) throw new NotFoundException(`Caja ${id} no encontrada`);
      if (caja.estado === 'CERRADA') {
        throw new BadRequestException('La caja ya está cerrada');
      }

      const resumen = this.crearResumen(caja);
      const cajaCerrada = await transaction.caja.update({
        where: { id },
        data: {
          estado: 'CERRADA',
          saldoActual: resumen.saldoFinal,
          fechaCierre: new Date(),
        },
      });

      return { caja: cajaCerrada, resumen };
    });
  }

  async reporteDiario(id: number, fechaSolicitada?: string) {
    const fecha = fechaSolicitada ?? this.fechaActualParaguay();
    const { inicio, fin } = this.rangoDelDiaParaguayo(fecha);
    const caja = await this.prisma.caja.findUnique({ where: { id } });
    if (!caja) throw new NotFoundException(`Caja ${id} no encontrada`);
    const [ingresos, egresos] = await Promise.all([
      this.prisma.ingreso.findMany({
        where: { cajaId: id, fecha: { gte: inicio, lt: fin } },
        orderBy: { fecha: 'asc' },
      }),
      this.prisma.egreso.findMany({
        where: { cajaId: id, fecha: { gte: inicio, lt: fin } },
        orderBy: { fecha: 'asc' },
      }),
    ]);

    return {
      cajaId: caja.id,
      estado: caja.estado,
      fecha,
      totalIngresos: ingresos.reduce((acc, curr) => acc + Number(curr.monto), 0),
      totalEgresos: egresos.reduce((acc, curr) => acc + Number(curr.monto), 0),
      ingresos,
      egresos,
    };
  }

  listar(rol: Rol) {
    if (rol === Rol.VETERINARIO) {
      return this.prisma.caja.findMany({
        where: { estado: 'ABIERTA' },
        select: {
          id: true,
          saldoInicial: true,
          saldoActual: true,
          estado: true,
          fechaApertura: true,
        },
      });
    }

    return this.prisma.caja.findMany({ include: { ingresos: true, egresos: true, administrador: true } });
  }

  private crearResumen(caja: {
    saldoInicial: unknown;
    ingresos: Array<{ monto: unknown; formaPago: string }>;
    egresos: Array<{ monto: unknown; formaPago: string }>;
  }) {
    const totalIngresos = this.totalPorMonto(caja.ingresos);
    const totalEgresos = this.totalPorMonto(caja.egresos);
    const saldoInicial = Number(caja.saldoInicial);

    return {
      saldoInicial,
      totalIngresos,
      totalEgresos,
      saldoFinal: saldoInicial + totalIngresos - totalEgresos,
      ingresosPorFormaPago: this.totalesPorFormaPago(caja.ingresos),
      egresosPorFormaPago: this.totalesPorFormaPago(caja.egresos),
    };
  }

  private totalPorMonto(movimientos: Array<{ monto: unknown }>): number {
    return movimientos.reduce((total, movimiento) => (
      total + Number(movimiento.monto)
    ), 0);
  }

  private totalesPorFormaPago(
    movimientos: Array<{ monto: unknown; formaPago: string }>,
  ): Record<string, number> {
    return movimientos.reduce<Record<string, number>>((totales, movimiento) => {
      const formaPago = movimiento.formaPago || 'SIN_ESPECIFICAR';
      totales[formaPago] = (totales[formaPago] ?? 0) + Number(movimiento.monto);
      return totales;
    }, {});
  }

  private fechaActualParaguay(): string {
    const partes = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Asuncion',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date());
    const obtener = (tipo: string) => partes.find((parte) => parte.type === tipo)?.value;
    return `${obtener('year')}-${obtener('month')}-${obtener('day')}`;
  }

  private rangoDelDiaParaguayo(fecha: string): { inicio: Date; fin: Date } {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
      throw new BadRequestException('La fecha debe tener el formato YYYY-MM-DD y ser válida');
    }
    const inicio = new Date(`${fecha}T00:00:00-03:00`);
    if (Number.isNaN(inicio.getTime())) {
      throw new BadRequestException('La fecha debe tener el formato YYYY-MM-DD y ser válida');
    }
    const fechaParaguay = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Asuncion',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(inicio);
    if (fechaParaguay !== fecha) {
      throw new BadRequestException('La fecha debe tener el formato YYYY-MM-DD y ser válida');
    }
    const fin = new Date(inicio);
    fin.setUTCDate(fin.getUTCDate() + 1);
    return { inicio, fin };
  }
}
