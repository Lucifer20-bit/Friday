const views = {
  overview: document.querySelector("#overview-view"),
  access: document.querySelector("#access-view"),
  activity: document.querySelector("#activity-view"),
};

const viewTitles = {
  overview: "Overview",
  access: "Access & permissions",
  activity: "Activity history",
};

const toast = document.querySelector("#toast");
let toastTimeout;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("visible");
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => toast.classList.remove("visible"), 3000);
}

function navigateTo(viewName) {
  if (!views[viewName]) return;

  Object.entries(views).forEach(([name, view]) => {
    const active = name === viewName;
    view.hidden = !active;
    view.classList.toggle("active-view", active);
  });

  document.querySelectorAll(".nav-item").forEach((item) => {
    const active = item.dataset.view === viewName;
    item.classList.toggle("active", active);
    if (active) item.setAttribute("aria-current", "page");
    else item.removeAttribute("aria-current");
  });

  document.querySelector("#breadcrumb-current").textContent = viewTitles[viewName];
  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll("[data-view]").forEach((button) => {
  button.addEventListener("click", () => navigateTo(button.dataset.view));
});

document.querySelectorAll("[data-navigate]").forEach((button) => {
  button.addEventListener("click", () => navigateTo(button.dataset.navigate));
});

document.querySelector("#pause-button").addEventListener("click", (event) => {
  const button = event.currentTarget;
  const paused = button.getAttribute("aria-pressed") !== "true";
  button.setAttribute("aria-pressed", String(paused));
  button.classList.toggle("paused", paused);
  document.querySelector("#pause-label").textContent = paused ? "Assistant is paused" : "Assistant is active";
  document.querySelector(".live-tag").innerHTML = paused ? "<span></span> PAUSED" : "<span></span> READY";
  document.querySelector("#assistant-status-title").textContent = paused
    ? "FRIDAY is paused."
    : "Your assistant is ready when you are.";
  document.querySelector("#assistant-status-description").textContent = paused
    ? "No new requests will run until you resume the assistant."
    : "Access is limited to the apps and folders you chose.";
  showToast(paused ? "FRIDAY is paused. No tasks will run." : "FRIDAY is active and ready.");
});

const modal = document.querySelector("#modal-backdrop");
let modalTrigger = null;
const openModal = (event) => {
  modalTrigger = event.currentTarget;
  modal.hidden = false;
  document.querySelector("#modal-confirm").focus();
};
const closeModal = () => {
  modal.hidden = true;
  const fallback = document.querySelector("#approval-heading");
  const target = modalTrigger?.isConnected ? modalTrigger : fallback;
  modalTrigger = null;
  target.focus();
};

document.querySelector("#approve-button").addEventListener("click", openModal);
document.querySelector("#preview-button").addEventListener("click", openModal);
document.querySelector("#modal-close").addEventListener("click", closeModal);
document.querySelector("#modal-cancel").addEventListener("click", closeModal);
modal.addEventListener("click", (event) => {
  if (event.target === modal) closeModal();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !modal.hidden) closeModal();
  if (event.key !== "Tab" || modal.hidden) return;

  const focusable = [...modal.querySelectorAll("button:not([disabled])")];
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
});

function finishApproval(message, outcome) {
  document.querySelector("#approval-card").remove();
  document.querySelector("#approval-count").textContent = "0";
  document.querySelector("#approval-empty").hidden = false;
  const historyEntry = document.querySelector(".pending-history");
  if (historyEntry) {
    historyEntry.classList.remove("pending-history");
    historyEntry.querySelector(".activity-copy span").textContent = outcome === "approved"
      ? "Weekly project summary · Approved in demo; no email was sent."
      : "Weekly project summary · Declined; no email was sent.";
    const status = historyEntry.querySelector(".history-status");
    status.classList.remove("approval-status");
    status.classList.add("complete-status");
    status.textContent = outcome === "approved" ? "APPROVED · DEMO" : "DECLINED";
  }
  closeModal();
  showToast(message);
}

document.querySelector("#modal-confirm").addEventListener("click", () => {
  finishApproval("Approved in this demo. No real email was sent.", "approved");
});
document.querySelector("#decline-button").addEventListener("click", () => {
  finishApproval("Request declined. No email was sent.", "declined");
});

function updateConnectionIndicator(service, enabled) {
  const connection = [...document.querySelectorAll(".connection-item")]
    .find((item) => item.dataset.service === service);
  if (!connection) return;
  const indicator = connection.querySelector(".connected-dot");
  indicator.hidden = !enabled;
  connection.setAttribute("aria-label", `${service}: ${enabled ? "access enabled" : "access revoked"}`);
}

function updateAccessSummary() {
  const cards = [...document.querySelectorAll(".permission-card")];
  const filesEnabled = cards.find((card) => card.dataset.service === "My files")
    ?.querySelector(".switch input").checked ?? false;
  const enabledServices = cards.filter((card) => card.querySelector(".switch input").checked).length;
  const folderCount = document.querySelectorAll(".folder-row").length;
  const enabledGrants = enabledServices + (filesEnabled ? folderCount : 0);
  const count = document.querySelector("#access-grant-count");

  count.textContent = String(enabledGrants).padStart(2, "0");
  document.querySelector("#nav-access-count").textContent = String(enabledGrants);
  const meter = document.querySelector(".access-meter");
  meter.setAttribute("aria-label", `${enabledGrants} access grants enabled`);
  [...meter.children].forEach((bar, index) => {
    bar.classList.toggle("empty", index >= enabledGrants);
  });
  document.querySelector("#folder-count-tag").textContent = `${folderCount} FOLDER${folderCount === 1 ? "" : "S"}`;
}

document.querySelectorAll(".switch input").forEach((input) => {
  input.addEventListener("change", () => {
    const card = input.closest(".permission-card");
    const service = card.dataset.service;
    updateConnectionIndicator(service, input.checked);
    updateAccessSummary();
    showToast(input.checked ? `${service} access enabled in this demo.` : `${service} access revoked in this demo.`);
  });
  updateConnectionIndicator(input.closest(".permission-card").dataset.service, input.checked);
});
updateAccessSummary();

document.querySelectorAll(".folder-remove").forEach((button) => {
  button.addEventListener("click", () => {
    const folderName = button.closest(".folder-row").querySelector("strong").textContent;
    button.closest(".folder-row").remove();
    updateAccessSummary();
    showToast(`Access to ${folderName} removed in this demo.`);
  });
});

document.querySelector("#add-folder-button").addEventListener("click", () => {
  showToast("Folder selection is not connected in this demo.");
});

document.querySelector("#revoke-all-button").addEventListener("click", (event) => {
  const button = event.currentTarget;
  const isConfirming = button.dataset.confirming === "true";
  if (!isConfirming) {
    button.dataset.confirming = "true";
    button.textContent = "Confirm revoke";
    showToast("Select “Confirm revoke” again to disconnect all services.");
    window.clearTimeout(button.revokeTimeout);
    button.revokeTimeout = window.setTimeout(() => {
      button.dataset.confirming = "false";
      button.textContent = "Revoke all access";
    }, 4000);
    return;
  }
  window.clearTimeout(button.revokeTimeout);
  button.dataset.confirming = "false";
  button.textContent = "Revoke all access";
  document.querySelectorAll(".switch input").forEach((input) => {
    input.checked = false;
    updateConnectionIndicator(input.closest(".permission-card").dataset.service, false);
  });
  document.querySelectorAll(".folder-row").forEach((folder) => folder.remove());
  updateAccessSummary();
  showToast("All listed service access revoked in this demo.");
});

const recentActivity = document.querySelector("#recent-activity");
const fullActivity = document.querySelector("#full-activity");

function addActivity(request) {
  const row = document.createElement("article");
  row.className = "activity-row";
  const copy = document.createElement("div");
  copy.className = "activity-copy";
  const title = document.createElement("strong");
  title.textContent = "Request received";
  const description = document.createElement("span");
  description.textContent = request;
  copy.append(title, description);
  const time = document.createElement("time");
  time.textContent = "Just now";
  row.append(copy, time);
  recentActivity.prepend(row);

  const historyRow = document.createElement("article");
  historyRow.className = "history-row";
  const historyCopy = document.createElement("div");
  historyCopy.className = "activity-copy";
  const historyTitle = document.createElement("strong");
  historyTitle.textContent = "Request received";
  const historyDescription = document.createElement("span");
  historyDescription.textContent = request;
  historyCopy.append(historyTitle, historyDescription);
  const historyTime = document.createElement("time");
  historyTime.textContent = "Just now";
  const status = document.createElement("span");
  status.className = "history-status approval-status";
  status.textContent = "DEMO REQUEST";
  historyRow.append(historyCopy, historyTime, status);
  fullActivity.querySelector(".history-date").after(historyRow);
  showToast("Request added to demo activity. No external action was taken.");
}

document.querySelector("#prompt-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const input = document.querySelector("#prompt-input");
  if (document.querySelector("#pause-button").getAttribute("aria-pressed") === "true") {
    showToast("FRIDAY is paused. Resume the assistant before sending a request.");
    return;
  }
  const request = input.value.trim();
  if (!request) {
    input.focus();
    return;
  }
  addActivity(request);
  input.value = "";
});

document.querySelectorAll(".suggestion").forEach((button) => {
  button.addEventListener("click", () => {
    const input = document.querySelector("#prompt-input");
    input.value = button.dataset.prompt;
    input.focus();
  });
});

document.querySelector("#voice-button").addEventListener("click", () => {
  showToast("Voice input is not connected in this demo.");
});
document.querySelector("#download-history").addEventListener("click", () => {
  showToast("History export is not connected in this demo.");
});
document.querySelector(".banner-dismiss").addEventListener("click", (event) => {
  event.currentTarget.closest(".status-banner").remove();
});
