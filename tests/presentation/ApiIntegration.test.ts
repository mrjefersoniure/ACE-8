import { AddressInfo } from "net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../../src/app.js";
import { AppContainerFactory } from "../../src/presentation/factories/AppContainerFactory.js";
import {
  InMemoryMaintenanceRepository,
  InMemoryServiceOrderRepository,
  InMemoryUserRepository,
} from "../helpers/InMemoryRepositories.js";

describe("Presentation Layer - API RESTful Integration", () => {
  let baseUrl = "";
  let server: ReturnType<ReturnType<typeof createApp>["listen"]>;

  beforeAll(async () => {
    const deps = AppContainerFactory.createWithRepositories({
      userRepository: new InMemoryUserRepository(),
      maintenanceRepository: new InMemoryMaintenanceRepository(),
      serviceOrderRepository: new InMemoryServiceOrderRepository(),
      jwtSecret: "test-secret",
    });
    const app = createApp(deps);
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const address = server.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${address.port}/api`;
        resolve();
      });
    });
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it("GET /api/health deve retornar status ok", async () => {
    const res = await fetch(`${baseUrl}/health`);
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.status).toBe("ok");
  });

  it("fluxo completo: cadastro, login, abertura de chamado, comentário, OS e métricas", async () => {
    // 1. Registrar ADMIN
    const regAdmin = await fetch(`${baseUrl}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Admin Teste",
        email: "admin@teste.com",
        password: "password123",
        role: "ADMIN",
      }),
    });
    expect(regAdmin.status).toBe(201);
    const { token: adminToken } = await regAdmin.json();

    // 2. Registrar COLLABORATOR
    const regCollab = await fetch(`${baseUrl}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Colaborador Teste",
        email: "collab@teste.com",
        password: "password123",
        role: "COLLABORATOR",
      }),
    });
    expect(regCollab.status).toBe(201);
    const { token: collabToken } = await regCollab.json();

    // 3. Acesso sem token deve retornar 401
    const unauthRes = await fetch(`${baseUrl}/maintenances`);
    expect(unauthRes.status).toBe(401);

    // 4. Colaborador abre chamado de manutenção
    const createMaintRes = await fetch(`${baseUrl}/maintenances`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${collabToken}`,
      },
      body: JSON.stringify({
        occurrence: "Cabo da estação de polia rompido",
        unit: "Quixadá Centro",
        category: "Equipamentos",
        priority: "urgent",
        estimatedCost: 220,
      }),
    });
    expect(createMaintRes.status).toBe(201);
    const maint = await createMaintRes.json();
    expect(maint.status).toBe("open");

    // 5. Colaborador tenta mudar status -> 403 Forbidden
    const forbiddenStatus = await fetch(`${baseUrl}/maintenances/${maint.id}/status`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${collabToken}`,
      },
      body: JSON.stringify({ status: "in_progress" }),
    });
    expect(forbiddenStatus.status).toBe(403);

    // 6. Admin inicia atendimento -> 200 OK
    const startMaint = await fetch(`${baseUrl}/maintenances/${maint.id}/status`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status: "in_progress" }),
    });
    expect(startMaint.status).toBe(200);
    expect((await startMaint.json()).status).toBe("in_progress");

    // 7. Adicionar comentário
    const commentRes = await fetch(`${baseUrl}/maintenances/${maint.id}/comments`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ comment: "Cabo novo comprado." }),
    });
    expect(commentRes.status).toBe(201);

    // 8. Criar Ordem de Serviço vinculada
    const createSoRes = await fetch(`${baseUrl}/service-orders`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        description: "Compra e troca do cabo de aço",
        amount: 220,
        expenseDate: "2026-10-20",
        unit: "Quixadá Centro",
        maintenanceRequestId: maint.id,
      }),
    });
    expect(createSoRes.status).toBe(201);
    const so = await createSoRes.json();

    // 9. Aprovar OS
    const approveSoRes = await fetch(`${baseUrl}/service-orders/${so.id}/status`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ paymentStatus: "approved" }),
    });
    expect(approveSoRes.status).toBe(200);
    expect((await approveSoRes.json()).paymentStatus).toBe("approved");

    // 10. Consultar métricas
    const metricsRes = await fetch(`${baseUrl}/maintenances/metrics`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(metricsRes.status).toBe(200);
    const metrics = await metricsRes.json();
    expect(metrics.total).toBe(1);
    expect(metrics.byStatus.in_progress).toBe(1);
  });
});
