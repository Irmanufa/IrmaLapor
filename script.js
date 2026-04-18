// ========== DATA ==========
let reports = [];
let currentReportId = null;
let isEditing = false;

const ADMIN_WA_NUMBER = "6285926406250";

// ========== INITIALIZATION ==========
function init() {
  loadReports();
  setupEventListeners();
  updateDateTime();
  setInterval(updateDateTime, 1000);
  renderDashboard();
  renderHistory();
}

function loadReports() {
  const stored = localStorage.getItem("irma_laporan_crud");
  if (stored) {
    reports = JSON.parse(stored);
  } else {
    reports = [];
  }
  updateCounters();
}

function saveReports() {
  localStorage.setItem("irma_laporan_crud", JSON.stringify(reports));
  updateCounters();
  renderDashboard();
  renderHistory();
}

function updateCounters() {
  const total = reports.length;
  const pending = reports.filter((r) => r.status === "Menunggu").length;
  const processed = reports.filter((r) => r.status === "Diproses").length;
  const done = reports.filter((r) => r.status === "Selesai").length;

  const statTotal = document.getElementById("statTotal");
  const statPending = document.getElementById("statPending");
  const statProcess = document.getElementById("statProcess");
  const statDone = document.getElementById("statDone");
  const totalCount = document.getElementById("totalCount");

  if (statTotal) statTotal.innerText = total;
  if (statPending) statPending.innerText = pending;
  if (statProcess) statProcess.innerText = processed;
  if (statDone) statDone.innerText = done;
  if (totalCount) totalCount.innerText = total;
}

// ========== DASHBOARD ==========
function renderDashboard() {
  const jenisMap = {};
  reports.forEach((r) => {
    jenisMap[r.jenisLaporan] = (jenisMap[r.jenisLaporan] || 0) + 1;
  });

  const chartContainer = document.getElementById("chartContainer");
  if (chartContainer) {
    chartContainer.innerHTML = "";
    const colors = [
      "#0f3b2c",
      "#f59e0b",
      "#3b82f6",
      "#ef4444",
      "#8b5cf6",
      "#ec489a",
      "#06b6d4",
    ];
    let idx = 0;
    const maxCount = Math.max(...Object.values(jenisMap), 1);

    for (let [jenis, count] of Object.entries(jenisMap)) {
      const percent = (count / maxCount) * 100;
      const div = document.createElement("div");
      div.className = "chart-item";
      div.innerHTML = `
                <div class="chart-label">${jenis}</div>
                <div class="chart-bar" style="width: ${percent}%; background: ${colors[idx % colors.length]}">${count}</div>
            `;
      chartContainer.appendChild(div);
      idx++;
    }

    if (Object.keys(jenisMap).length === 0) {
      chartContainer.innerHTML =
        '<p style="color: #94a3b8; text-align: center;">Belum ada data laporan</p>';
    }
  }

  const recentContainer = document.getElementById("recentList");
  if (recentContainer) {
    const recent = [...reports].slice(0, 5);
    if (recent.length === 0) {
      recentContainer.innerHTML =
        '<div class="empty-state">📭 Belum ada laporan</div>';
    } else {
      recentContainer.innerHTML = recent
        .map((r, idx) => {
          const originalIdx = reports.indexOf(r);
          return `
                    <div class="report-card" onclick="showDetail(${originalIdx})">
                        <div class="report-header">
                            <span class="report-nama">${escapeHtml(r.nama)}</span>
                            <span class="report-badge badge-jenis">${r.jenisLaporan}</span>
                        </div>
                        <div class="report-deskripsi">${escapeHtml(r.deskripsi.substring(0, 100))}${r.deskripsi.length > 100 ? "..." : ""}</div>
                        <div class="report-footer">
                            <span>📅 ${r.tanggal}</span>
                            <span class="status status-${r.status}">${r.status}</span>
                        </div>
                    </div>
                `;
        })
        .join("");
    }
  }
}

// ========== HISTORY ==========
function renderHistory() {
  const searchTerm =
    document.getElementById("searchInput")?.value.toLowerCase() || "";
  const filterJenis = document.getElementById("filterJenis")?.value || "all";
  const filterDivisi = document.getElementById("filterDivisi")?.value || "all";

  let filtered = reports.filter((r) => {
    const matchSearch =
      r.nama.toLowerCase().includes(searchTerm) ||
      r.deskripsi.toLowerCase().includes(searchTerm);
    const matchJenis = filterJenis === "all" || r.jenisLaporan === filterJenis;
    const matchDivisi = filterDivisi === "all" || r.divisi === filterDivisi;
    return matchSearch && matchJenis && matchDivisi;
  });

  const container = document.getElementById("reportsList");
  if (!container) return;

  if (filtered.length === 0) {
    container.innerHTML =
      '<div class="empty-state">📭 Tidak ada laporan yang ditemukan</div>';
    return;
  }

  container.innerHTML = filtered
    .map((r, idx) => {
      const originalIdx = reports.indexOf(r);
      let priorityClass = "";
      if (r.priority === "Darurat") priorityClass = "urgent";
      if (r.priority === "Penting") priorityClass = "penting";

      return `
            <div class="report-card ${priorityClass}" onclick="showDetail(${originalIdx})">
                <div class="report-header">
                    <span class="report-nama"><i class="fas fa-user"></i> ${escapeHtml(r.nama)} (${r.jk})</span>
                    <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                        <span class="report-badge badge-jenis">${r.jenisLaporan}</span>
                        <span class="report-badge" style="background: #e0f2fe; color: #0369a1;">${r.divisi}</span>
                    </div>
                </div>
                <div class="report-deskripsi">${escapeHtml(r.deskripsi.substring(0, 150))}${r.deskripsi.length > 150 ? "..." : ""}</div>
                <div class="report-footer">
                    <span><i class="far fa-calendar-alt"></i> ${r.tanggal}</span>
                    <span><i class="fas fa-flag"></i> ${r.priority}</span>
                    <span class="status status-${r.status}">${r.status}</span>
                </div>
            </div>
        `;
    })
    .join("");
}

// ========== CREATE / UPDATE REPORT ==========
document.getElementById("reportForm")?.addEventListener("submit", function (e) {
  e.preventDefault();

  const editId = document.getElementById("editId").value;
  const nama = document.getElementById("nama").value.trim();
  const jk = document.getElementById("jk").value;
  const divisi = document.getElementById("divisi").value;
  const jenisLaporan = document.getElementById("jenisLaporan").value;
  const deskripsi = document.getElementById("deskripsi").value.trim();
  const priority =
    document.querySelector('input[name="priority"]:checked')?.value || "Normal";
  const gambarFile = document.getElementById("gambar").files[0];

  if (!nama || !jk || !divisi || !jenisLaporan || !deskripsi) {
    showToast("Lengkapi semua data!", "error");
    return;
  }

  showLoading(true);

  const processSave = (gambarData) => {
    if (editId) {
      // UPDATE
      const index = reports.findIndex((r) => r.id == editId);
      if (index !== -1) {
        reports[index] = {
          ...reports[index],
          nama,
          jk,
          divisi,
          jenisLaporan,
          deskripsi,
          priority,
          gambarData: gambarData || reports[index].gambarData,
        };
        saveReports();
        showLoading(false);
        showToast("Laporan berhasil diupdate!", "success");
        resetForm();
        document.querySelector('[data-page="history"]').click();
      }
    } else {
      // CREATE
      const newReport = {
        id: Date.now(),
        nama,
        jk,
        divisi,
        jenisLaporan,
        deskripsi,
        priority,
        status: "Menunggu",
        gambarData: gambarData || null,
        tanggal: new Date().toLocaleString("id-ID", {
          hour12: false,
          day: "2-digit",
          month: "long",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }),
      };
      reports.unshift(newReport);
      saveReports();
      resetForm();
      showLoading(false);
      sendToWhatsApp(newReport);
      showToast(
        "Laporan berhasil dikirim! Notifikasi sudah masuk ke Ketua IRMA",
        "success",
      );
      document.querySelector('[data-page="history"]').click();
    }
  };

  if (gambarFile) {
    const reader = new FileReader();
    reader.onload = (ev) => processSave(ev.target.result);
    reader.readAsDataURL(gambarFile);
  } else {
    processSave(null);
  }
});

function resetForm() {
  document.getElementById("reportForm").reset();
  document.getElementById("editId").value = "";
  document.getElementById("previewImg").innerHTML = "";
  document.getElementById("submitBtn").innerHTML =
    '<i class="fas fa-paper-plane"></i> Kirim Laporan';
  document.getElementById("cancelEditBtn").style.display = "none";
  isEditing = false;
}

// ========== EDIT FUNCTION ==========
function editReport(id) {
  const report = reports.find((r) => r.id == id);
  if (!report) return;

  document.getElementById("editId").value = report.id;
  document.getElementById("nama").value = report.nama;
  document.getElementById("jk").value = report.jk;
  document.getElementById("divisi").value = report.divisi;
  document.getElementById("jenisLaporan").value = report.jenisLaporan;
  document.getElementById("deskripsi").value = report.deskripsi;
  document.getElementById("charCount").innerText = report.deskripsi.length;

  const priorityRadios = document.querySelectorAll('input[name="priority"]');
  priorityRadios.forEach((radio) => {
    if (radio.value === report.priority) radio.checked = true;
  });

  if (report.gambarData) {
    document.getElementById("previewImg").innerHTML =
      `<img src="${report.gambarData}" alt="Preview">`;
  }

  document.getElementById("submitBtn").innerHTML =
    '<i class="fas fa-save"></i> Update Laporan';
  document.getElementById("cancelEditBtn").style.display = "block";
  isEditing = true;

  document.querySelector('[data-page="report"]').click();
  showToast("Mode Edit: Silakan perbarui data", "info");
}

// ========== DELETE FUNCTION (DENGAN KONFIRMASI CSS) ==========
function deleteReport(id) {
  showConfirm({
    title: "Hapus Laporan",
    message:
      "Apakah Anda yakin ingin menghapus laporan ini? Tindakan ini tidak dapat dibatalkan.",
    icon: "warning",
    onConfirm: () => {
      reports = reports.filter((r) => r.id != id);
      saveReports();
      document.getElementById("detailModal").style.display = "none";
      showToast("Laporan berhasil dihapus!", "success");
    },
  });
}

// ========== SEND TO WHATSAPP ==========
function sendToWhatsApp(report) {
  let message = `*📢 LAPORAN IRMA MASUK*%0A`;
  message += `━━━━━━━━━━━━━━━━━━━━%0A`;
  message += `🆔 ID: ${report.id}%0A`;
  message += `👤 Nama: ${report.nama} (${report.jk})%0A`;
  message += `🏢 Divisi: ${report.divisi}%0A`;
  message += `📌 Jenis: ${report.jenisLaporan}%0A`;
  message += `⚠️ Prioritas: ${report.priority}%0A`;
  message += `📅 Waktu: ${report.tanggal}%0A`;
  message += `━━━━━━━━━━━━━━━━━━━━%0A`;
  message += `📝 *DESKRIPSI:*%0A`;
  message += `${report.deskripsi.substring(0, 500)}%0A`;
  if (report.gambarData) {
    message += `%0A📸 *Laporan menyertakan gambar bukti*%0A`;
  }
  message += `━━━━━━━━━━━━━━━━━━━━%0A`;
  message += `🕌 IRMA LAPOR - Masjid Jami Nurul Falah`;

  window.open(`https://wa.me/${ADMIN_WA_NUMBER}?text=${message}`, "_blank");
  showToast("Membuka WhatsApp...", "info");
}

// ========== SHOW DETAIL MODAL ==========
function showDetail(index) {
  currentReportId = reports[index].id;
  const r = reports[index];
  if (!r) return;

  const modalBody = document.getElementById("modalBody");
  modalBody.innerHTML = `
        <p><strong>🆔 ID Laporan:</strong> ${r.id}</p>
        <p><strong>👤 Nama:</strong> ${escapeHtml(r.nama)} (${r.jk})</p>
        <p><strong>🏢 Divisi:</strong> ${r.divisi}</p>
        <p><strong>📌 Jenis Laporan:</strong> ${r.jenisLaporan}</p>
        <p><strong>⚠️ Prioritas:</strong> <span style="color: ${r.priority === "Darurat" ? "#dc2626" : r.priority === "Penting" ? "#f59e0b" : "#10b981"}">${r.priority}</span></p>
        <p><strong>📌 Status:</strong> <span class="status status-${r.status}">${r.status}</span></p>
        <p><strong>📅 Waktu:</strong> ${r.tanggal}</p>
        <hr style="margin: 16px 0;">
        <p><strong>📝 Deskripsi:</strong></p>
        <p style="background: #f1f5f9; padding: 16px; border-radius: 12px; white-space: pre-wrap;">${escapeHtml(r.deskripsi)}</p>
        ${r.gambarData ? `<p><strong>🖼️ Bukti Gambar:</strong></p><img src="${r.gambarData}" alt="Bukti">` : '<p><i class="fas fa-image"></i> Tidak ada lampiran gambar</p>'}
    `;

  document.getElementById("detailModal").style.display = "flex";
}

// ========== PDF GENERATE ==========
async function generatePDF(report) {
  showLoading(true);

  const pdfContainer = document.createElement("div");
  pdfContainer.style.width = "800px";
  pdfContainer.style.padding = "30px";
  pdfContainer.style.fontFamily = "Inter, sans-serif";
  pdfContainer.style.backgroundColor = "white";
  pdfContainer.style.color = "#1e293b";
  pdfContainer.style.position = "absolute";
  pdfContainer.style.left = "-9999px";
  pdfContainer.style.top = "-9999px";

  let imageHtml = "";
  if (report.gambarData) {
    imageHtml = `
            <div style="margin: 20px 0; page-break-inside: avoid;">
                <strong>🖼️ Bukti Gambar:</strong>
                <div style="margin-top: 12px; text-align: center;">
                    <img src="${report.gambarData}" style="max-width: 100%; height: auto; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
                </div>
            </div>
        `;
  }

  pdfContainer.innerHTML = `
        <div style="text-align: center; margin-bottom: 30px; border-bottom: 3px solid #0f3b2c; padding-bottom: 20px;">
            <i class="fas fa-mosque" style="font-size: 48px; color: #0f3b2c;"></i>
            <h2 style="color: #0f3b2c; margin: 10px 0;">IRMA LAPOR</h2>
            <p>Ikatan Remaja Masjid Jami Nurul Falah</p>
            <p style="font-size: 12px;">Desa Ujungjaya</p>
        </div>
        
        <h3 style="color: #0f3b2c; margin-bottom: 20px;">LAPORAN RESMI</h3>
        
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
            <tr><td style="padding: 8px 0; width: 130px;"><strong>ID Laporan</strong></td><td>: ${report.id}</td></tr>
            <tr><td style="padding: 8px 0;"><strong>Nama Pelapor</strong></td><td>: ${report.nama} (${report.jk})</td></tr>
            <tr><td style="padding: 8px 0;"><strong>Divisi</strong></td><td>: ${report.divisi}</td></tr>
            <tr><td style="padding: 8px 0;"><strong>Jenis Laporan</strong></td><td>: ${report.jenisLaporan}</td></tr>
            <tr><td style="padding: 8px 0;"><strong>Prioritas</strong></td><td>: ${report.priority}</td></tr>
            <tr><td style="padding: 8px 0;"><strong>Status</strong></td><td>: ${report.status}</td></tr>
            <tr><td style="padding: 8px 0;"><strong>Waktu Laporan</strong></td><td>: ${report.tanggal}</td></tr>
        </table>
        
        <div style="margin: 20px 0; page-break-inside: avoid;">
            <strong>📝 Deskripsi Kejadian:</strong>
            <p style="background: #f1f5f9; padding: 16px; border-radius: 12px; margin-top: 8px; line-height: 1.6;">${report.deskripsi.replace(/\n/g, "<br>")}</p>
        </div>
        
        ${imageHtml}
        
        <hr style="margin: 30px 0 20px;">
        <p style="text-align: center; font-size: 11px; color: #64748b;">Dokumen resmi dicetak dari IRMA LAPOR</p>
    `;

  document.body.appendChild(pdfContainer);

  try {
    const images = pdfContainer.querySelectorAll("img");
    for (let img of images) {
      if (img.complete === false) {
        await new Promise((resolve) => {
          img.onload = resolve;
        });
      }
    }

    const canvas = await html2canvas(pdfContainer, {
      scale: 2,
      backgroundColor: "#ffffff",
      logging: false,
    });

    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF("p", "mm", "a4");
    const imgData = canvas.toDataURL("image/png");
    const imgWidth = 210;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    pdf.addImage(imgData, "PNG", 0, 0, imgWidth, imgHeight);
    pdf.save(`Laporan_IRMA_${report.id}.pdf`);
    showLoading(false);
    showToast("PDF berhasil dicetak!", "success");
  } catch (error) {
    console.error("PDF Error:", error);
    showLoading(false);
    showToast("Gagal membuat PDF", "error");
  } finally {
    document.body.removeChild(pdfContainer);
  }
}

// ========== UPDATE STATUS ==========
function updateStatus(id) {
  const report = reports.find((r) => r.id == id);
  if (!report) return;
  const statuses = ["Menunggu", "Diproses", "Selesai"];
  const currentIndex = statuses.indexOf(report.status);
  const nextStatus = statuses[(currentIndex + 1) % statuses.length];
  report.status = nextStatus;
  saveReports();
  showDetail(reports.findIndex((r) => r.id == id));
  showToast(`Status diubah menjadi ${nextStatus}`, "success");
}

// ========== TOAST NOTIFICATION CSS ==========
function showToast(message, type = "success") {
  const toast = document.getElementById("toast");
  const toastIcon = document.getElementById("toastIcon");
  const toastTitle = document.getElementById("toastTitle");
  const toastMessage = document.getElementById("toastMessage");

  let iconClass = "success";
  let title = "Sukses!";

  switch (type) {
    case "success":
      iconClass = "success";
      title = "✓ Sukses!";
      toastIcon.innerHTML = '<i class="fas fa-check-circle"></i>';
      break;
    case "error":
      iconClass = "error";
      title = "✗ Gagal!";
      toastIcon.innerHTML = '<i class="fas fa-times-circle"></i>';
      break;
    case "warning":
      iconClass = "warning";
      title = "⚠️ Peringatan";
      toastIcon.innerHTML = '<i class="fas fa-exclamation-triangle"></i>';
      break;
    case "info":
      iconClass = "info";
      title = "ℹ️ Informasi";
      toastIcon.innerHTML = '<i class="fas fa-info-circle"></i>';
      break;
  }

  toastIcon.className = `toast-icon ${iconClass}`;
  toastTitle.innerText = title;
  toastMessage.innerText = message;

  toast.classList.add("show");

  setTimeout(() => {
    toast.classList.remove("show");
  }, 3500);
}

// ========== CONFIRM MODAL CSS ==========
function showConfirm({
  title,
  message,
  icon = "question",
  onConfirm,
  onCancel,
}) {
  const modal = document.getElementById("confirmModal");
  const header = document.getElementById("confirmHeader");
  const messageEl = document.getElementById("confirmMessage");
  const yesBtn = document.getElementById("confirmYesBtn");
  const noBtn = document.getElementById("confirmNoBtn");

  let iconHtml = "";
  let iconColor = "";

  switch (icon) {
    case "warning":
      iconHtml =
        '<i class="fas fa-exclamation-triangle" style="color: #f59e0b;"></i>';
      iconColor = "#f59e0b";
      break;
    case "danger":
      iconHtml = '<i class="fas fa-trash-alt" style="color: #ef4444;"></i>';
      iconColor = "#ef4444";
      break;
    default:
      iconHtml =
        '<i class="fas fa-question-circle" style="color: #fbbf24;"></i>';
      iconColor = "#fbbf24";
  }

  header.innerHTML = `
        ${iconHtml}
        <h3>${title}</h3>
    `;
  header.style.background = `linear-gradient(135deg, #0f3b2c 0%, #0a2a1f 100%)`;

  messageEl.innerText = message;

  // Update button text based on icon
  if (icon === "warning" || icon === "danger") {
    yesBtn.innerHTML = '<i class="fas fa-trash"></i> Ya, Hapus';
    yesBtn.style.background = "#ef4444";
  } else {
    yesBtn.innerHTML = '<i class="fas fa-check"></i> Ya';
    yesBtn.style.background = "#ef4444";
  }

  modal.style.display = "flex";

  const handleYes = () => {
    modal.style.display = "none";
    if (onConfirm) onConfirm();
    cleanup();
  };

  const handleNo = () => {
    modal.style.display = "none";
    if (onCancel) onCancel();
    cleanup();
  };

  const cleanup = () => {
    yesBtn.removeEventListener("click", handleYes);
    noBtn.removeEventListener("click", handleNo);
  };

  yesBtn.addEventListener("click", handleYes);
  noBtn.addEventListener("click", handleNo);
}

// ========== LOADING OVERLAY ==========
function showLoading(show) {
  const overlay = document.getElementById("loadingOverlay");
  if (show) {
    overlay.classList.add("active");
  } else {
    overlay.classList.remove("active");
  }
}

// ========== UTILITIES ==========
function escapeHtml(str) {
  if (!str) return "";
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function updateDateTime() {
  const now = new Date();
  const options = {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  };
  const dateTimeElem = document.getElementById("dateTime");
  if (dateTimeElem) {
    dateTimeElem.innerHTML = now.toLocaleDateString("id-ID", options);
  }
}

// ========== MOBILE MENU ==========
function openSidebar() {
  document.getElementById("sidebar")?.classList.add("open");
  document.getElementById("mobileOverlay")?.classList.add("active");
  document.body.style.overflow = "hidden";
}

function closeSidebar() {
  document.getElementById("sidebar")?.classList.remove("open");
  document.getElementById("mobileOverlay")?.classList.remove("active");
  document.body.style.overflow = "";
}

// ========== EVENT LISTENERS ==========
function setupEventListeners() {
  // Navigation
  document.querySelectorAll(".nav-link").forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      const page = link.dataset.page;
      document
        .querySelectorAll(".page")
        .forEach((p) => p.classList.remove("active"));
      document.getElementById(`${page}Page`).classList.add("active");
      document
        .querySelectorAll(".nav-link")
        .forEach((nav) => nav.classList.remove("active"));
      link.classList.add("active");
      if (page === "history") renderHistory();
      if (page === "dashboard") renderDashboard();
      if (window.innerWidth <= 768) closeSidebar();
    });
  });

  // Mobile menu
  document.getElementById("menuToggle")?.addEventListener("click", openSidebar);
  document
    .getElementById("sidebarClose")
    ?.addEventListener("click", closeSidebar);
  document
    .getElementById("mobileOverlay")
    ?.addEventListener("click", closeSidebar);

  // Filter
  document
    .getElementById("searchInput")
    ?.addEventListener("input", () => renderHistory());
  document
    .getElementById("filterJenis")
    ?.addEventListener("change", () => renderHistory());
  document
    .getElementById("filterDivisi")
    ?.addEventListener("change", () => renderHistory());

  // Cancel edit
  document
    .getElementById("cancelEditBtn")
    ?.addEventListener("click", resetForm);

  // Export CSV
  document.getElementById("exportBtn")?.addEventListener("click", () => {
    let csv =
      "ID,Nama,JK,Divisi,Jenis Laporan,Prioritas,Status,Tanggal,Deskripsi\n";
    reports.forEach((r) => {
      csv += `"${r.id}","${r.nama}","${r.jk}","${r.divisi}","${r.jenisLaporan}","${r.priority}","${r.status}","${r.tanggal}","${r.deskripsi.replace(/"/g, '""')}"\n`;
    });
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `irma_laporan_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Data berhasil diexport!", "success");
  });

  // Modal buttons
  document.getElementById("editBtn")?.addEventListener("click", () => {
    if (currentReportId) {
      document.getElementById("detailModal").style.display = "none";
      editReport(currentReportId);
    }
  });

  document.getElementById("deleteBtn")?.addEventListener("click", () => {
    if (currentReportId) deleteReport(currentReportId);
  });

  document.getElementById("pdfBtn")?.addEventListener("click", async () => {
    if (currentReportId) {
      const report = reports.find((r) => r.id == currentReportId);
      if (report) await generatePDF(report);
    }
  });

  document.getElementById("waBtn")?.addEventListener("click", () => {
    if (currentReportId) {
      const report = reports.find((r) => r.id == currentReportId);
      if (report) sendToWhatsApp(report);
    }
  });

  document.getElementById("statusBtn")?.addEventListener("click", () => {
    if (currentReportId) updateStatus(currentReportId);
  });

  // Modal close
  document.querySelector(".modal-close")?.addEventListener("click", () => {
    document.getElementById("detailModal").style.display = "none";
  });
  window.addEventListener("click", (e) => {
    if (e.target === document.getElementById("detailModal")) {
      document.getElementById("detailModal").style.display = "none";
    }
  });

  // Toast close button
  document.getElementById("toastClose")?.addEventListener("click", () => {
    document.getElementById("toast").classList.remove("show");
  });

  // File upload
  const fileDrop = document.getElementById("fileDrop");
  const gambarInput = document.getElementById("gambar");
  if (fileDrop) {
    fileDrop.addEventListener("click", () => gambarInput.click());
    fileDrop.addEventListener("dragover", (e) => {
      e.preventDefault();
      fileDrop.style.borderColor = "#0f3b2c";
    });
    fileDrop.addEventListener("dragleave", () => {
      fileDrop.style.borderColor = "#cbd5e1";
    });
    fileDrop.addEventListener("drop", (e) => {
      e.preventDefault();
      const file = e.dataTransfer.files[0];
      if (file && file.type.startsWith("image/")) {
        gambarInput.files = e.dataTransfer.files;
        previewImage(file);
      }
      fileDrop.style.borderColor = "#cbd5e1";
    });
  }
  if (gambarInput) {
    gambarInput.addEventListener("change", (e) => {
      if (e.target.files[0]) previewImage(e.target.files[0]);
    });
  }

  // Char counter
  document.getElementById("deskripsi")?.addEventListener("input", function () {
    document.getElementById("charCount").innerText = this.value.length;
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 768) closeSidebar();
  });
}

function previewImage(file) {
  const reader = new FileReader();
  reader.onload = (e) => {
    const preview = document.getElementById("previewImg");
    if (preview)
      preview.innerHTML = `<img src="${e.target.result}" alt="Preview">`;
  };
  reader.readAsDataURL(file);
}

// Start
init();
