-- La base existente fue creada con `prisma db push`.
-- Esta migración agrega los datos necesarios para el cierre contable.
ALTER TABLE `Egreso`
  ADD COLUMN `formaPago` VARCHAR(191) NOT NULL DEFAULT 'EFECTIVO';

-- Completa la relación entre ingresos y sus dueños.
ALTER TABLE `Ingreso`
  ADD CONSTRAINT `Ingreso_clienteId_fkey`
  FOREIGN KEY (`clienteId`) REFERENCES `Cliente`(`id`)
  ON DELETE SET NULL ON UPDATE CASCADE;
