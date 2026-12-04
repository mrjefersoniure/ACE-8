import { Router } from "express";

export function createDocsRouter(): Router {
  const router = Router();

  router.get("/", (_req, res) => {
    res.type("html").send(`<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Zaut Maintenance API MVP — APS II</title>
  <style>
    * { box-sizing: border-box; font-family: system-ui, -apple-system, sans-serif; }
    body { margin: 0; background: #0f172a; color: #e2e8f0; padding: 24px; }
    .container { max-width: 980px; margin: 0 auto; }
    h1 { margin: 0 0 6px; font-size: 1.6rem; color: #38bdf8; }
    .sub { color: #94a3b8; margin-bottom: 20px; font-size: 0.95rem; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    .card { background: #1e293b; border: 1px solid #334155; border-radius: 10px; padding: 16px; }
    .card h2 { margin: 0 0 12px; font-size: 1.05rem; color: #f8fafc; }
    label { display: block; font-size: 0.8rem; color: #94a3b8; margin-top: 8px; }
    input, select, textarea { width: 100%; padding: 8px 10px; margin-top: 4px; border-radius: 6px; border: 1px solid #475569; background: #0f172a; color: #f8fafc; }
    button { margin-top: 12px; padding: 8px 14px; border: 0; border-radius: 6px; background: #0284c7; color: #fff; font-weight: 600; cursor: pointer; }
    button:hover { background: #0369a1; }
    button.sec { background: #334155; }
    button.sec:hover { background: #475569; }
    pre { background: #020617; border: 1px solid #334155; border-radius: 8px; padding: 14px; overflow: auto; max-height: 360px; font-size: 0.85rem; color: #a5f3fc; }
    .badge { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 0.75rem; background: #065f46; color: #6ee7b7; margin-left: 8px; }
    @media (max-width: 760px) { .grid { grid-template-columns: 1fr; } }
  </style>
</head>
<body>
  <div class="container">
    <h1>Zaut Maintenance API MVP <span class="badge">Local Server :3001</span></h1>
    <div class="sub">Análise e Projeto de Sistemas II (UniCatólica 2026.2) — Clean Architecture, DDD, SOLID, GoF &amp; GRASP</div>

    <div class="grid">
      <div class="card">
        <h2>1. Autenticação (JWT)</h2>
        <label>E-mail</label>
        <input id="email" value="admin@sistema.com" />
        <label>Senha</label>
        <input id="password" type="password" value="123456" />
        <button onclick="login()">Fazer Login</button>
        <button class="sec" onclick="callApi('GET', '/api/health', null, false)">Healthcheck</button>
        <button class="sec" onclick="callApi('GET', '/api/auth/me')">Meu Perfil</button>
      </div>

      <div class="card">
        <h2>2. Abrir Chamado de Manutenção</h2>
        <label>Ocorrência</label>
        <input id="occurrence" value="Esteira 04 com falha no painel" />
        <label>Unidade</label>
        <input id="unit" value="Quixadá Centro" />
        <label>Prioridade (Strategy SLA)</label>
        <select id="priority">
          <option value="low">low (168h)</option>
          <option value="medium">medium (72h)</option>
          <option value="high" selected>high (24h)</option>
          <option value="urgent">urgent (4h)</option>
        </select>
        <button onclick="createMaintenance()">Criar Chamado</button>
        <button class="sec" onclick="callApi('GET', '/api/maintenances')">Listar Chamados</button>
        <button class="sec" onclick="callApi('GET', '/api/maintenances/metrics')">Métricas</button>
        <button class="sec" onclick="callApi('GET', '/api/service-orders')">Listar OS</button>
      </div>
    </div>

    <div class="card" style="margin-top: 16px;">
      <h2>Resposta da API <span id="statusLabel" style="font-size:0.85rem;color:#94a3b8;"></span></h2>
      <pre id="output">Clique em "Fazer Login" ou "Healthcheck" para testar a API local.</pre>
    </div>
  </div>

  <script>
    let jwtToken = "";

    async function callApi(method, path, body = null, useAuth = true) {
      const headers = { "Content-Type": "application/json" };
      if (useAuth && jwtToken) headers["Authorization"] = "Bearer " + jwtToken;
      const res = await fetch(path, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
      });
      const text = await res.text();
      let parsed = text;
      try { parsed = JSON.stringify(JSON.parse(text), null, 2); } catch {}
      document.getElementById("statusLabel").textContent = "(" + method + " " + path + " → HTTP " + res.status + ")";
      document.getElementById("output").textContent = parsed;
      return { status: res.status, text };
    }

    async function login() {
      const email = document.getElementById("email").value;
      const password = document.getElementById("password").value;
      const r = await callApi("POST", "/api/auth/login", { email, password }, false);
      if (r.status === 200) {
        jwtToken = JSON.parse(r.text).token;
      }
    }

    async function createMaintenance() {
      await callApi("POST", "/api/maintenances", {
        occurrence: document.getElementById("occurrence").value,
        unit: document.getElementById("unit").value,
        priority: document.getElementById("priority").value,
        category: "Equipamentos",
        estimatedCost: 200
      });
    }
  </script>
</body>
</html>`);
  });

  return router;
}
