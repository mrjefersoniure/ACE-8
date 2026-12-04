let token = localStorage.getItem("zaut_token") || "";
let currentUser = null;
let currentDetailContext = null; // { type: 'maintenance' | 'serviceOrder', id: string }

const STATUS_LABELS = {
  open: "Aberto",
  in_progress: "Em andamento",
  completed: "Concluído",
  cancelled: "Cancelado",
  pending: "Pendente",
  approved: "Aprovada",
  paid: "Paga",
  rejected: "Rejeitada",
};

const PRIORITY_LABELS = {
  low: "Baixa",
  medium: "Média",
  high: "Alta",
  urgent: "Urgente",
};

function showToast(message, type = "success") {
  const container = document.getElementById("toastContainer");
  const el = document.createElement("div");
  el.className = `toast toast-${type}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

async function api(path, options = {}) {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`/api${path}`, { ...options, headers });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || data.error || `Erro HTTP ${res.status}`);
  }
  return data;
}

function formatCurrency(val) {
  return Number(val || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function formatDate(iso) {
  return new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

// AUTH
function switchAuthTab(tab) {
  document.getElementById("tabLoginBtn").classList.toggle("active", tab === "login");
  document.getElementById("tabRegisterBtn").classList.toggle("active", tab === "register");
  document.getElementById("loginForm").classList.toggle("hidden", tab !== "login");
  document.getElementById("registerForm").classList.toggle("hidden", tab !== "register");
}

function fillDemoLogin(email) {
  document.getElementById("loginEmail").value = email;
  document.getElementById("loginPassword").value = "123456";
}

async function handleLogin(e) {
  e.preventDefault();
  try {
    const data = await api("/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: document.getElementById("loginEmail").value,
        password: document.getElementById("loginPassword").value,
      }),
    });
    token = data.token;
    localStorage.setItem("zaut_token", token);
    currentUser = data.user;
    enterApp();
    showToast(`Bem-vindo, ${currentUser.name}!`);
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function handleRegister(e) {
  e.preventDefault();
  try {
    const data = await api("/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: document.getElementById("regName").value,
        email: document.getElementById("regEmail").value,
        password: document.getElementById("regPassword").value,
        role: document.getElementById("regRole").value,
        sector: document.getElementById("regSector").value || undefined,
      }),
    });
    token = data.token;
    localStorage.setItem("zaut_token", token);
    currentUser = data.user;
    enterApp();
    showToast("Conta criada com sucesso!");
  } catch (err) {
    showToast(err.message, "error");
  }
}

function handleLogout() {
  token = "";
  currentUser = null;
  localStorage.removeItem("zaut_token");
  document.getElementById("appView").classList.add("hidden");
  document.getElementById("authView").classList.remove("hidden");
}

async function bootstrap() {
  if (!token) return;
  try {
    currentUser = await api("/auth/me");
    enterApp();
  } catch {
    handleLogout();
  }
}

function enterApp() {
  document.getElementById("authView").classList.add("hidden");
  document.getElementById("appView").classList.remove("hidden");
  document.getElementById("userName").textContent = currentUser.name;
  document.getElementById("userAvatar").textContent = currentUser.name.charAt(0).toUpperCase();
  document.getElementById("userRoleBadge").textContent = currentUser.role;
  navigateTo("dashboard");
}

function navigateTo(section) {
  document.querySelectorAll(".nav-item").forEach((b) => {
    b.classList.toggle("active", b.dataset.section === section);
  });
  document.querySelectorAll(".page-section").forEach((s) => s.classList.add("hidden"));
  document.getElementById(`section-${section}`).classList.remove("hidden");

  const titles = {
    dashboard: ["Visão Geral", "Resumo operacional de chamados, SLA e custos"],
    maintenances: ["Chamados de Manutenção", "Acompanhamento de ocorrências, SLA e atendimento"],
    serviceOrders: ["Ordens de Serviço (OS)", "Controle financeiro, aprovações e pagamentos"],
  };
  document.getElementById("pageTitle").textContent = titles[section][0];
  document.getElementById("pageSubtitle").textContent = titles[section][1];

  if (section === "dashboard") loadDashboard();
  if (section === "maintenances") loadMaintenances();
  if (section === "serviceOrders") loadServiceOrders();
}

// DASHBOARD
async function loadDashboard() {
  try {
    const [metrics, maintenances] = await Promise.all([
      api("/maintenances/metrics"),
      api("/maintenances"),
    ]);
    document.getElementById("kpiTotal").textContent = metrics.total;
    document.getElementById("kpiOpen").textContent = metrics.byStatus.open || 0;
    document.getElementById("kpiInProgress").textContent = metrics.byStatus.in_progress || 0;
    document.getElementById("kpiCompleted").textContent = metrics.byStatus.completed || 0;
    document.getElementById("kpiCost").textContent = formatCurrency(metrics.totalEstimatedCost);
    document.getElementById("kpiSla").textContent = metrics.slaBreachedCount;

    renderMaintenancesTable(maintenances.slice(0, 5), "dashboardRecentList", true);
  } catch (err) {
    showToast(err.message, "error");
  }
}

// MAINTENANCES
async function loadMaintenances() {
  try {
    const params = new URLSearchParams();
    const status = document.getElementById("filterMaintStatus").value;
    const priority = document.getElementById("filterMaintPriority").value;
    const unit = document.getElementById("filterMaintUnit").value.trim();
    if (status) params.set("status", status);
    if (priority) params.set("priority", priority);
    if (unit) params.set("unit", unit);

    const items = await api(`/maintenances?${params.toString()}`);
    renderMaintenancesTable(items, "maintenancesTableWrap", false);
  } catch (err) {
    showToast(err.message, "error");
  }
}

function renderMaintenancesTable(items, targetId, compact) {
  const wrap = document.getElementById(targetId);
  if (!items.length) {
    wrap.innerHTML = `<p class="muted">Nenhum chamado encontrado.</p>`;
    return;
  }

  const canManage = currentUser.role === "ADMIN" || currentUser.role === "TECHNICIAN";
  const isAdmin = currentUser.role === "ADMIN";

  wrap.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>Ocorrência</th>
          <th>Unidade</th>
          <th>Prioridade</th>
          <th>Status</th>
          <th>SLA</th>
          <th>Custo Est.</th>
          ${compact ? "" : "<th>Ações</th>"}
        </tr>
      </thead>
      <tbody>
        ${items
          .map(
            (m) => `
          <tr>
            <td><strong>${m.occurrence}</strong><br><small class="muted">${m.category}</small></td>
            <td>${m.unit}</td>
            <td><span class="badge badge-${m.priority}">${PRIORITY_LABELS[m.priority] || m.priority}</span></td>
            <td><span class="badge badge-${m.status}">${STATUS_LABELS[m.status] || m.status}</span></td>
            <td>${formatDate(m.slaDeadline)} ${m.slaBreached ? '<span class="text-red">(Vencido)</span>' : ""}</td>
            <td>${formatCurrency(m.estimatedCost)}</td>
            ${
              compact
                ? ""
                : `<td class="actions-cell">
                    <button class="btn btn-sm btn-secondary" onclick="openMaintenanceDetails('${m.id}')">Detalhes</button>
                    ${canManage && m.status === "open" ? `<button class="btn btn-sm btn-warn" onclick="transitionMaintenance('${m.id}', 'in_progress')">Iniciar</button>` : ""}
                    ${canManage && m.status === "in_progress" ? `<button class="btn btn-sm btn-success" onclick="transitionMaintenance('${m.id}', 'completed')">Concluir</button>` : ""}
                    ${canManage && (m.status === "open" || m.status === "in_progress") ? `<button class="btn btn-sm btn-danger" onclick="cancelMaintenance('${m.id}')">Cancelar</button>` : ""}
                    ${isAdmin ? `<button class="btn btn-sm btn-danger" onclick="deleteMaintenance('${m.id}')">Excluir</button>` : ""}
                  </td>`
            }
          </tr>`
          )
          .join("")}
      </tbody>
    </table>`;
}

async function handleCreateMaintenance(e) {
  e.preventDefault();
  try {
    await api("/maintenances", {
      method: "POST",
      body: JSON.stringify({
        occurrence: document.getElementById("newMaintOccurrence").value,
        unit: document.getElementById("newMaintUnit").value,
        category: document.getElementById("newMaintCategory").value,
        priority: document.getElementById("newMaintPriority").value,
        estimatedCost: Number(document.getElementById("newMaintCost").value || 0),
      }),
    });
    closeModal("modalNewMaintenance");
    e.target.reset();
    showToast("Chamado aberto com sucesso!");
    loadDashboard();
    loadMaintenances();
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function transitionMaintenance(id, status) {
  try {
    await api(`/maintenances/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    showToast(`Status atualizado para "${STATUS_LABELS[status]}"`);
    loadMaintenances();
    loadDashboard();
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function cancelMaintenance(id) {
  const reason = prompt("Informe o motivo do cancelamento:");
  if (!reason) return;
  try {
    await api(`/maintenances/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status: "cancelled", cancelReason: reason }),
    });
    showToast("Chamado cancelado.");
    loadMaintenances();
    loadDashboard();
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function deleteMaintenance(id) {
  if (!confirm("Deseja excluir este chamado?")) return;
  try {
    await api(`/maintenances/${id}`, { method: "DELETE" });
    showToast("Chamado excluído.");
    loadMaintenances();
    loadDashboard();
  } catch (err) {
    showToast(err.message, "error");
  }
}

// SERVICE ORDERS
async function loadServiceOrders() {
  try {
    const params = new URLSearchParams();
    const paymentStatus = document.getElementById("filterSoStatus").value;
    const unit = document.getElementById("filterSoUnit").value.trim();
    if (paymentStatus) params.set("paymentStatus", paymentStatus);
    if (unit) params.set("unit", unit);

    const items = await api(`/service-orders?${params.toString()}`);
    renderServiceOrdersTable(items);
  } catch (err) {
    showToast(err.message, "error");
  }
}

function renderServiceOrdersTable(items) {
  const wrap = document.getElementById("serviceOrdersTableWrap");
  if (!items.length) {
    wrap.innerHTML = `<p class="muted">Nenhuma ordem de serviço encontrada.</p>`;
    return;
  }
  const isAdmin = currentUser.role === "ADMIN";

  wrap.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>Descrição</th>
          <th>Unidade</th>
          <th>Valor</th>
          <th>Data</th>
          <th>Status</th>
          <th>Ações</th>
        </tr>
      </thead>
      <tbody>
        ${items
          .map(
            (so) => `
          <tr>
            <td><strong>${so.description}</strong><br><small class="muted">${so.category}</small></td>
            <td>${so.unit}</td>
            <td><strong>${formatCurrency(so.amount)}</strong></td>
            <td>${so.expenseDate}</td>
            <td><span class="badge badge-${so.paymentStatus}">${STATUS_LABELS[so.paymentStatus] || so.paymentStatus}</span></td>
            <td class="actions-cell">
              <button class="btn btn-sm btn-secondary" onclick="openServiceOrderDetails('${so.id}')">Detalhes</button>
              ${isAdmin && so.paymentStatus === "pending" ? `<button class="btn btn-sm btn-success" onclick="transitionServiceOrder('${so.id}', 'approved')">Aprovar</button>` : ""}
              ${isAdmin && so.paymentStatus === "approved" ? `<button class="btn btn-sm btn-success" onclick="transitionServiceOrder('${so.id}', 'paid')">Pagar</button>` : ""}
              ${isAdmin && (so.paymentStatus === "pending" || so.paymentStatus === "approved") ? `<button class="btn btn-sm btn-danger" onclick="transitionServiceOrder('${so.id}', 'rejected')">Rejeitar</button>` : ""}
              ${isAdmin ? `<button class="btn btn-sm btn-danger" onclick="deleteServiceOrder('${so.id}')">Excluir</button>` : ""}
            </td>
          </tr>`
          )
          .join("")}
      </tbody>
    </table>`;
}

async function openNewServiceOrderModal() {
  document.getElementById("newSoDate").value = new Date().toISOString().split("T")[0];
  try {
    const maints = await api("/maintenances");
    const select = document.getElementById("newSoMaintId");
    select.innerHTML = `<option value="">Nenhum vínculo</option>` +
      maints.map((m) => `<option value="${m.id}">${m.occurrence} (${m.unit})</option>`).join("");
  } catch {}
  document.getElementById("modalNewServiceOrder").classList.remove("hidden");
}

function openNewMaintenanceModal() {
  document.getElementById("modalNewMaintenance").classList.remove("hidden");
}

function closeModal(id) {
  document.getElementById(id).classList.add("hidden");
}

async function handleCreateServiceOrder(e) {
  e.preventDefault();
  try {
    const maintId = document.getElementById("newSoMaintId").value;
    await api("/service-orders", {
      method: "POST",
      body: JSON.stringify({
        description: document.getElementById("newSoDescription").value,
        amount: Number(document.getElementById("newSoAmount").value),
        expenseDate: document.getElementById("newSoDate").value,
        unit: document.getElementById("newSoUnit").value,
        category: document.getElementById("newSoCategory").value,
        notes: document.getElementById("newSoNotes").value || undefined,
        maintenanceRequestId: maintId || undefined,
      }),
    });
    closeModal("modalNewServiceOrder");
    e.target.reset();
    showToast("Ordem de serviço criada!");
    loadServiceOrders();
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function transitionServiceOrder(id, paymentStatus) {
  try {
    await api(`/service-orders/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ paymentStatus }),
    });
    showToast(`OS atualizada para "${STATUS_LABELS[paymentStatus]}"`);
    loadServiceOrders();
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function deleteServiceOrder(id) {
  if (!confirm("Deseja excluir esta ordem de serviço?")) return;
  try {
    await api(`/service-orders/${id}`, { method: "DELETE" });
    showToast("Ordem de serviço excluída.");
    loadServiceOrders();
  } catch (err) {
    showToast(err.message, "error");
  }
}

// DETAILS & COMMENTS
async function openMaintenanceDetails(id) {
  currentDetailContext = { type: "maintenance", id };
  const m = await api(`/maintenances/${id}`);
  document.getElementById("detailsTitle").textContent = "Detalhes do Chamado";
  document.getElementById("detailsBody").innerHTML = `
    <strong>Ocorrência:</strong> ${m.occurrence}<br>
    <strong>Unidade:</strong> ${m.unit} &nbsp;|&nbsp; <strong>Categoria:</strong> ${m.category}<br>
    <strong>Prioridade:</strong> ${PRIORITY_LABELS[m.priority]} &nbsp;|&nbsp; <strong>Status:</strong> ${STATUS_LABELS[m.status]}<br>
    <strong>Custo Estimado:</strong> ${formatCurrency(m.estimatedCost)} &nbsp;|&nbsp; <strong>SLA:</strong> ${formatDate(m.slaDeadline)}
    ${m.cancelReason ? `<br><strong>Motivo Cancelamento:</strong> ${m.cancelReason}` : ""}
  `;
  renderComments(m.comments);
  document.getElementById("modalDetails").classList.remove("hidden");
}

async function openServiceOrderDetails(id) {
  currentDetailContext = { type: "serviceOrder", id };
  const so = await api(`/service-orders/${id}`);
  document.getElementById("detailsTitle").textContent = "Detalhes da Ordem de Serviço";
  document.getElementById("detailsBody").innerHTML = `
    <strong>Descrição:</strong> ${so.description}<br>
    <strong>Unidade:</strong> ${so.unit} &nbsp;|&nbsp; <strong>Categoria:</strong> ${so.category}<br>
    <strong>Valor:</strong> ${formatCurrency(so.amount)} &nbsp;|&nbsp; <strong>Status:</strong> ${STATUS_LABELS[so.paymentStatus]}<br>
    <strong>Data da Despesa:</strong> ${so.expenseDate}
    ${so.notes ? `<br><strong>Observações:</strong> ${so.notes}` : ""}
  `;
  renderComments(so.comments);
  document.getElementById("modalDetails").classList.remove("hidden");
}

function renderComments(comments) {
  const list = document.getElementById("commentsList");
  if (!comments || !comments.length) {
    list.innerHTML = `<p class="muted">Nenhum comentário ainda.</p>`;
    return;
  }
  list.innerHTML = comments
    .map(
      (c) => `
      <div class="comment-item">
        <small>${c.userName || "Usuário"} • ${formatDate(c.createdAt)}</small>
        ${c.comment}
      </div>`
    )
    .join("");
}

async function handleAddComment(e) {
  e.preventDefault();
  if (!currentDetailContext) return;
  const input = document.getElementById("newCommentInput");
  const comment = input.value.trim();
  if (!comment) return;

  try {
    const endpoint =
      currentDetailContext.type === "maintenance"
        ? `/maintenances/${currentDetailContext.id}/comments`
        : `/service-orders/${currentDetailContext.id}/comments`;

    await api(endpoint, {
      method: "POST",
      body: JSON.stringify({ comment }),
    });
    input.value = "";
    if (currentDetailContext.type === "maintenance") {
      await openMaintenanceDetails(currentDetailContext.id);
    } else {
      await openServiceOrderDetails(currentDetailContext.id);
    }
    showToast("Comentário adicionado!");
  } catch (err) {
    showToast(err.message, "error");
  }
}

bootstrap();
