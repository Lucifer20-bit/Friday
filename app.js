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
  showToast(paused ? "FRIDAY is paused. No tasks will run." : "FRIDAY is active and ready.");
});

const modal = document.querySelector("#modal-backdrop");
const openModal = () => {
  modal.hidden = false;
  document.querySelector("#modal-confirm").focus();
};
const closeModal = () => {
  modal.hidden = true;
  document.querySelector("#approve-button").focus();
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
});

function finishApproval(message) {
  document.querySelector("#approval-card").remove();
  document.querySelector("#approval-count").textContent = "0";
  document.querySelector(".pending-history")?.remove();
  closeModal();
  showToast(message);
}

document.querySelector("#modal-confirm").addEventListener("click", () => {
  finishApproval("Approved in this demo. No real email was sent.");
});
document.querySelector("#decline-button").addEventListener("click", () => {
  finishApproval("Request declined. No email was sent.");
});

document.querySelectorAll(".switch input").forEach((input) => {
  input.addEventListener("change", () => {
    const service = input.closest(".permission-card").querySelector(".permission-copy strong").textContent;
    showToast(input.checked ? `${service} access enabled in this demo.` : `${service} access revoked in this demo.`);
  });
});

document.querySelectorAll(".folder-remove").forEach((button) => {
  button.addEventListener("click", () => {
    const folderName = button.closest(".folder-row").querySelector("strong").textContent;
    button.closest(".folder-row").remove();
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
    window.setTimeout(() => {
      button.dataset.confirming = "false";
      button.textContent = "Revoke all access";
    }, 4000);
    return;
  }
  document.querySelectorAll(".switch input").forEach((input) => {
    input.checked = false;
    input.dispatchEvent(new Event("change"));
  });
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
