import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("123456", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@sistema.com" },
    update: {},
    create: {
      name: "Administrador Sistema",
      email: "admin@sistema.com",
      passwordHash,
      role: "ADMIN",
      sector: "Diretoria",
    },
  });

  const technician = await prisma.user.upsert({
    where: { email: "tecnico@sistema.com" },
    update: {},
    create: {
      name: "Carlos Técnico",
      email: "tecnico@sistema.com",
      passwordHash,
      role: "TECHNICIAN",
      sector: "Manutenção",
    },
  });

  const collaborator = await prisma.user.upsert({
    where: { email: "colaborador@sistema.com" },
    update: {},
    create: {
      name: "Ana Recepção",
      email: "colaborador@sistema.com",
      passwordHash,
      role: "COLLABORATOR",
      sector: "Quixadá Centro",
    },
  });

  const existingMaint = await prisma.maintenanceRequest.count();
  if (existingMaint === 0) {
    const now = new Date();
    const maint1 = await prisma.maintenanceRequest.create({
      data: {
        occurrence: "Esteira 03 apresentando ruído no motor",
        unit: "Quixadá Centro",
        category: "Equipamentos",
        priority: "high",
        status: "in_progress",
        estimatedCost: 450.0,
        slaDeadline: new Date(now.getTime() + 24 * 60 * 60 * 1000),
        requesterId: collaborator.id,
      },
    });

    await prisma.maintenanceComment.create({
      data: {
        maintenanceRequestId: maint1.id,
        userId: technician.id,
        comment: "Rolamento identificado com desgaste. Peça solicitada.",
      },
    });

    await prisma.serviceOrder.create({
      data: {
        description: "Substituição de rolamento da Esteira 03",
        amount: 450.0,
        paymentStatus: "approved",
        expenseDate: now.toISOString().split("T")[0],
        unit: "Quixadá Centro",
        category: "Peças e Reparos",
        notes: "Aprovado pela gerência para execução imediata.",
        requesterId: technician.id,
        maintenanceRequestId: maint1.id,
      },
    });

    await prisma.maintenanceRequest.create({
      data: {
        occurrence: "Ar-condicionado da sala de musculação não gela",
        unit: "Quixadá Centro",
        category: "Climatização",
        priority: "urgent",
        status: "open",
        estimatedCost: 300.0,
        slaDeadline: new Date(now.getTime() + 4 * 60 * 60 * 1000),
        requesterId: admin.id,
      },
    });
  }

  console.log("Seed concluído com sucesso! Usuários: admin@sistema.com, tecnico@sistema.com, colaborador@sistema.com (senha: 123456)");
}

main()
  .catch((e) => {
    console.error("Erro no seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
