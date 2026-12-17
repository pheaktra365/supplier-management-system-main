const API_URL = "/api/suppliers";
const rowsElement = document.querySelector("#supplier-rows");
const loadingState = document.querySelector("#loading-state");
const emptyState = document.querySelector("#empty-state");
const searchInput = document.querySelector("#search-input");
const statusFilter = document.querySelector("#status-filter");
const modal = document.querySelector("#supplier-modal");
const form = document.querySelector("#supplier-form");
const formError = document.querySelector("#form-error");
let suppliers = [];
let editingId = null;
let toastTimeout;
let modalPreviousFocus = null;

const icons = {
  mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="m4.5 7 7.5 6 7.5-6"/></svg>',
  phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.2 3.8 10 7.4 8.4 9.5a15 15 0 0 0 6.1 6.1l2.1-1.6 3.6 2.8-.8 3.2c-.2.7-.9 1.1-1.6 1A17.8 17.8 0 0 1 3.6 6.1c-.1-.7.3-1.4 1-1.6l2.6-.7Z"/></svg>',
  more: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></svg>',
};

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);
}

function initials(name = "") {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] || "").join("").toUpperCase() || "?";
}

function hashColor(value = "") {
  let hash = 0;
  for (const character of value) hash = (hash * 31 + character.charCodeAt(0)) | 0;
  return Math.abs(hash) % 6;
}

function visibleSuppliers() {
  const query = searchInput.value.trim().toLowerCase();
  const status = statusFilter.value;
  return suppliers.filter((supplier) => {
    const matchesStatus = status === "all" || supplier.status === status;
    const searchable = [supplier.supplier_name, supplier.contact_person, supplier.email, supplier.phone, supplier.address]
      .filter(Boolean).join(" ").toLowerCase();
    return matchesStatus && searchable.includes(query);
  });
}

function renderSuppliers() {
  const visible = visibleSuppliers();
  const hasSuppliers = suppliers.length > 0;
  rowsElement.innerHTML = visible.map((supplier) => {
    const status = supplier.status === "Inactive" ? "inactive" : "active";
    return `<tr>
      <td><div class="supplier-cell"><span class="avatar supplier-avatar color-${hashColor(supplier.supplier_name)}">${escapeHtml(initials(supplier.supplier_name))}</span><div class="supplier-copy"><strong>${escapeHtml(supplier.supplier_name)}</strong><span>Supplier ID · ${escapeHtml(String(supplier.id))}</span></div></div></td>
      <td>${supplier.contact_person ? `<span class="contact-name">${escapeHtml(supplier.contact_person)}</span>` : '<span class="muted-value">Not provided</span>'}</td>
      <td>${supplier.email ? `<a class="table-contact" href="mailto:${escapeHtml(supplier.email)}">${icons.mail}<span>${escapeHtml(supplier.email)}</span></a>` : '<span class="muted-value">Not provided</span>'}</td>
      <td>${supplier.phone ? `<a class="table-contact" href="tel:${escapeHtml(supplier.phone)}">${icons.phone}<span>${escapeHtml(supplier.phone)}</span></a>` : '<span class="muted-value">Not provided</span>'}</td>
      <td><span class="status-badge ${status}"><span></span>${escapeHtml(supplier.status || "Active")}</span></td>
      <td><div class="row-actions"><button class="icon-button row-menu" type="button" data-action="menu" data-id="${escapeHtml(String(supplier.id))}" aria-label="Actions for ${escapeHtml(supplier.supplier_name)}">${icons.more}</button><div class="action-menu" hidden><button type="button" data-action="edit" data-id="${escapeHtml(String(supplier.id))}">Edit details</button><button class="delete-action" type="button" data-action="delete" data-id="${escapeHtml(String(supplier.id))}">Delete supplier</button></div></div></td>
    </tr>`;
  }).join("");

  loadingState.hidden = true;
  emptyState.hidden = visible.length > 0;
  if (!visible.length) {
    const filtered = hasSuppliers && (searchInput.value.trim() || statusFilter.value !== "all");
    document.querySelector("#empty-title").textContent = filtered ? "No matching suppliers" : "No suppliers yet";
    document.querySelector("#empty-copy").textContent = filtered
      ? "Try a different search or status filter."
      : "Add your first supplier to start building your directory.";
    const emptyAdd = document.querySelector("#empty-add");
    emptyAdd.hidden = filtered;
    emptyAdd.textContent = "Add your first supplier";
    emptyAdd.dataset.action = "";
  }
  document.querySelector("#result-count").textContent = `${visible.length}`;
  document.querySelector("#table-summary").textContent = visible.length
    ? `Showing ${visible.length} of ${suppliers.length} supplier${suppliers.length === 1 ? "" : "s"}`
    : "No suppliers to show";

}

async function request(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { "X-SupplyDesk":"1", "Content-Type": "application/json", ...options.headers },
  });
  if(response.status === 401) location.replace("/login.html");
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.success === false) {
    throw new Error(payload.message || `Request failed (${response.status})`);
  }
  return payload;
}

async function loadSuppliers() {
  loadingState.hidden = false;
  emptyState.hidden = true;
  try {
    const [payload,overview] = await Promise.all([request(API_URL),request("/api/overview")]);
    suppliers = Array.isArray(payload.data) ? payload.data : [];
    renderSuppliers();
    dashboard(overview);
  } catch (error) {
    loadingState.hidden = true;
    suppliers = [];
  
    showToast(error.message || "Unable to load suppliers.", "error");
    document.querySelector("#empty-title").textContent = "Couldn't load suppliers";
    document.querySelector("#empty-copy").textContent = error.message || "Check your connection and try again.";
    const retryButton = document.querySelector("#empty-add");
    retryButton.textContent = "Try again";
    retryButton.dataset.action = "retry";
    retryButton.hidden = false;
    emptyState.hidden = false;
    document.querySelector("#result-count").textContent = "0";
    document.querySelector("#table-summary").textContent = "Couldn't load suppliers";
  }
}

function openModal(supplier = null) {
  modalPreviousFocus = document.activeElement;
  editingId = supplier ? supplier.id : null;
  form.reset();
  formError.hidden = true;
  formError.textContent = "";
  document.querySelector("#modal-title").textContent = supplier ? "Edit supplier" : "Add a supplier";
  document.querySelector("#save-supplier span").textContent = supplier ? "Save changes" : "Save supplier";
  if (supplier) {
    for (const [key, value] of Object.entries(supplier)) {
      if (form.elements.namedItem(key)) form.elements.namedItem(key).value = value || "";
    }
  }
  modal.hidden = false;
  document.body.classList.add("modal-open");
  form.elements.namedItem("supplier_name").focus();
}

function closeModal() {
  modal.hidden = true;
  document.body.classList.remove("modal-open");
  editingId = null;
  if (modalPreviousFocus instanceof HTMLElement) modalPreviousFocus.focus();
}

function showToast(message, type = "success") {
  const region = document.querySelector("#toast-region");
  region.innerHTML = `<div class="toast toast-${type}"><span class="toast-indicator"></span><span>${escapeHtml(message)}</span><button type="button" aria-label="Dismiss notification">×</button></div>`;
  region.querySelector("button").addEventListener("click", () => { region.innerHTML = ""; });
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => { region.innerHTML = ""; }, 4200);
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const isEditing = editingId !== null;
  const submitButton = document.querySelector("#save-supplier");
  const values = Object.fromEntries(new FormData(form).entries());
  values.supplier_name = values.supplier_name.trim();
  for (const key of ["contact_person", "email", "phone", "address"]) values[key] = values[key].trim();
  submitButton.disabled = true;
  submitButton.querySelector("span").textContent = isEditing ? "Saving..." : "Adding...";
  formError.hidden = true;
  try {
    await request(editingId ? `${API_URL}/${encodeURIComponent(editingId)}` : API_URL, {
      method: editingId ? "PUT" : "POST",
      body: JSON.stringify(values),
    });
    closeModal();
    showToast(isEditing ? "Supplier details updated." : "Supplier added to your directory.");
    await loadSuppliers();
  } catch (error) {
    formError.textContent = error.message || "Unable to save supplier.";
    formError.hidden = false;
  } finally {
    submitButton.disabled = false;
    submitButton.querySelector("span").textContent = isEditing ? "Save changes" : "Save supplier";
  }
});

rowsElement.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const supplier = suppliers.find((item) => String(item.id) === button.dataset.id);
  if (!supplier) return;
  if (button.dataset.action === "menu") {
    const menu = button.parentElement.querySelector(".action-menu");
    document.querySelectorAll(".action-menu").forEach((item) => { if (item !== menu) item.hidden = true; });
    menu.hidden = !menu.hidden;
  } else if (button.dataset.action === "edit") {
    document.querySelectorAll(".action-menu").forEach((item) => { item.hidden = true; });
    openModal(supplier);
  } else if (button.dataset.action === "delete") {
    document.querySelectorAll(".action-menu").forEach((item) => { item.hidden = true; });
    if (!window.confirm(`Delete ${supplier.supplier_name}? This can't be undone.`)) return;
    try {
      await request(`${API_URL}/${encodeURIComponent(supplier.id)}`, { method: "DELETE" });
      await loadSuppliers();
      showToast("Supplier deleted.");
    } catch (error) {
      showToast(error.message || "Unable to delete supplier.", "error");
    }
  }
});

document.querySelector("#add-supplier").addEventListener("click", () => openModal());
document.querySelector("#empty-add").addEventListener("click", (event) => {
  if (event.currentTarget.dataset.action === "retry") {
    event.currentTarget.dataset.action = "";
    loadSuppliers();
  } else {
    openModal();
  }
});
document.querySelector("#close-modal").addEventListener("click", closeModal);
document.querySelector("#cancel-modal").addEventListener("click", closeModal);
modal.addEventListener("click", (event) => { if (event.target === modal) closeModal(); });
searchInput.addEventListener("input", renderSuppliers);
statusFilter.addEventListener("change", renderSuppliers);
document.addEventListener("click", (event) => {
  if (!event.target.closest(".row-actions")) document.querySelectorAll(".action-menu").forEach((menu) => { menu.hidden = true; });
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !modal.hidden) closeModal();
  if (event.key === "Escape" && sidebar.classList.contains("sidebar-open")) setMobileSidebar(false);
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    searchInput.focus();
  }
});

document.querySelector("#export-csv").addEventListener("click", () => {
  if (!suppliers.length) {
    showToast("There are no suppliers to export.", "error");
    return;
  }
  const visible = visibleSuppliers();
  if (!visible.length) {
    showToast("No suppliers match the current filters.", "error");
    return;
  }
  const columns = ["supplier_name", "contact_person", "email", "phone", "address", "status"];
  const csvCell = (value) => {
    let text = String(value || "");
    if (/^[=+\-@]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
  };
  const csv = [columns.join(","), ...visible.map((supplier) => columns.map((column) => csvCell(supplier[column])).join(","))].join("\r\n");
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `suppliers-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
  showToast("Supplier list exported.");
});

document.querySelector("#today-date").textContent = new Intl.DateTimeFormat("en", {
  weekday: "short", month: "short", day: "numeric",
}).format(new Date());
const sidebar = document.querySelector("#sidebar");
const sidebarBackdrop = document.querySelector("#sidebar-backdrop");
function setMobileSidebar(open) {
  sidebar.classList.toggle("sidebar-open", open);
  sidebarBackdrop.classList.toggle("visible", open);
  document.querySelector("#mobile-menu").setAttribute("aria-expanded", String(open));
}
document.querySelector("#mobile-menu").addEventListener("click", () => {
  setMobileSidebar(!sidebar.classList.contains("sidebar-open"));
});
sidebarBackdrop.addEventListener("click", () => setMobileSidebar(false));
document.querySelectorAll(".nav-link").forEach((link) => {
  link.addEventListener("click", (event) => {
    if (link.getAttribute("aria-disabled") === "true") {
      event.preventDefault();
      return;
    }
    document.querySelectorAll(".nav-link").forEach((item) => item.classList.remove("active"));
    link.classList.add("active");
    setMobileSidebar(false);
  });
});

const el = selector => document.querySelector(selector);
function dashboard({stats,user}) {
  for (const [name,value] of Object.entries({total:stats.total,active:stats.active,inactive:stats.inactive,contact:stats.contacts,nav:stats.total}))
    el("#"+name+"-count").textContent = Number(value).toLocaleString();
  el(".user-copy strong").textContent = user;
  document.querySelectorAll(".avatar-user,.avatar-top").forEach(a=>a.textContent=initials(user));
  const percent = +stats.total ? Math.round(stats.active / stats.total * 100) : 0;
  el("#pct").textContent = percent+"% active";
  el("progress").value = percent;
  el("#week").textContent = stats.added+" added in the last 7 days";
  el("#latest").replaceChildren();
  if(!suppliers.length) el("#latest").textContent = "Add your first supplier to get started.";
  for(const item of suppliers.slice(0,5)){
    const row=document.createElement("div");
    const state=document.createElement("span");
    state.textContent=item.status;
    row.append(item.supplier_name,state);
    el("#latest").append(row);
  }
}
function view(){
  const overview=location.hash !== "#suppliers";
  el("#summary").hidden=!overview;
  el(".directory-card").hidden=overview;
  el(".stats-grid").hidden=!overview;
  el(".breadcrumbs strong").textContent=overview?"Overview":"Suppliers";
  el("h1").textContent=overview?"Supplier overview":"Your suppliers";
  el(".eyebrow").textContent=overview?"WORKSPACE":"SUPPLIER DIRECTORY";
  document.querySelectorAll("[data-nav]").forEach(a=>a.classList.toggle("active",a.hash===(overview?"#overview":"#suppliers")));
  window.scrollTo(0,0);
}
el("#logout").onclick=async()=>{
  try{await request("/api/logout",{method:"POST"});location.replace("/login.html");}
  catch{showToast("Sign out failed. Please retry.","error");}
};
window.addEventListener("pageshow",e=>{if(e.persisted)location.reload()});
window.addEventListener("hashchange",view);
view();
loadSuppliers();
