-- CreateEnum
CREATE TYPE "Rol" AS ENUM ('admin', 'gestor', 'consulta');

-- CreateEnum
CREATE TYPE "TipoCertificacion" AS ENUM ('ingreso', 'permanencia');

-- CreateEnum
CREATE TYPE "TipoTrabajador" AS ENUM ('operativo', 'administrativo');

-- CreateTable
CREATE TABLE "Usuario" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "rol" "Rol" NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Certificacion" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "tipo" "TipoCertificacion" NOT NULL,
    "vigenciaMeses" INTEGER NOT NULL,

    CONSTRAINT "Certificacion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Cargo" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,

    CONSTRAINT "Cargo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Taladro" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,

    CONSTRAINT "Taladro_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Trabajador" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "documento" TEXT NOT NULL,
    "tipo" "TipoTrabajador" NOT NULL,
    "cargoId" TEXT,
    "taladroId" TEXT,

    CONSTRAINT "Trabajador_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CertTrabajador" (
    "id" TEXT NOT NULL,
    "trabajadorId" TEXT NOT NULL,
    "certId" TEXT NOT NULL,
    "fechaInicioVigencia" DATE NOT NULL,
    "archivoNombre" TEXT,
    "archivoUrl" TEXT,
    "archivoPublicId" TEXT,
    "ultimoEstadoNotificado" TEXT,

    CONSTRAINT "CertTrabajador_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PushSuscripcion" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "endpoint" TEXT NOT NULL,
    "p256dh" TEXT NOT NULL,
    "auth" TEXT NOT NULL,

    CONSTRAINT "PushSuscripcion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_CargoToCertificacion" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_CargoToCertificacion_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_email_key" ON "Usuario"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Trabajador_documento_key" ON "Trabajador"("documento");

-- CreateIndex
CREATE UNIQUE INDEX "CertTrabajador_trabajadorId_certId_key" ON "CertTrabajador"("trabajadorId", "certId");

-- CreateIndex
CREATE UNIQUE INDEX "PushSuscripcion_endpoint_key" ON "PushSuscripcion"("endpoint");

-- CreateIndex
CREATE INDEX "_CargoToCertificacion_B_index" ON "_CargoToCertificacion"("B");

-- AddForeignKey
ALTER TABLE "Trabajador" ADD CONSTRAINT "Trabajador_cargoId_fkey" FOREIGN KEY ("cargoId") REFERENCES "Cargo"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Trabajador" ADD CONSTRAINT "Trabajador_taladroId_fkey" FOREIGN KEY ("taladroId") REFERENCES "Taladro"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CertTrabajador" ADD CONSTRAINT "CertTrabajador_trabajadorId_fkey" FOREIGN KEY ("trabajadorId") REFERENCES "Trabajador"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CertTrabajador" ADD CONSTRAINT "CertTrabajador_certId_fkey" FOREIGN KEY ("certId") REFERENCES "Certificacion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PushSuscripcion" ADD CONSTRAINT "PushSuscripcion_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_CargoToCertificacion" ADD CONSTRAINT "_CargoToCertificacion_A_fkey" FOREIGN KEY ("A") REFERENCES "Cargo"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_CargoToCertificacion" ADD CONSTRAINT "_CargoToCertificacion_B_fkey" FOREIGN KEY ("B") REFERENCES "Certificacion"("id") ON DELETE CASCADE ON UPDATE CASCADE;
