(() => {
  "use strict";

  const PALETTE = {
    navy: "#0B2545",
    navyLight: "#38BDF8",
    teal: "#0D9488",
    tealBright: "#14B8A6",
    cyan: "#06B6D4",
    sky: "#0284C7",
    emerald: "#059669",
    amber: "#D97706",
    seriesLight: ["#0B2545", "#0D9488", "#0284C7", "#14B8A6", "#334155", "#059669", "#2563EB", "#64748B"],
    seriesDark: ["#38BDF8", "#2DD4BF", "#60A5FA", "#34D399", "#818CF8", "#06B6D4", "#94A3B8", "#FBBF24"],
  };

  const AGE_GROUPS = ["18–25", "26–35", "36–45", "46–55", "56–65", "66+"];

  const inrFormatter = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  });

  const numFormatter = new Intl.NumberFormat("en-IN");
  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  const state = {
    model: null,
    activeTab: "doctors",
    theme: "light",
    filters: {
      startDate: "",
      endDate: "",
      specialty: "all",
      doctorId: "all",
      city: "all",
    },
    tableSort: {
      key: "consultations",
      dir: "desc",
    },
    tableSearch: "",
    charts: {},
    chartConfigs: {},
    insights: {},
    kpiNumericCache: {},
    kpiAnimations: {},
    modalChart: null,
    modalChartId: null,
  };

  const dom = {};

  function cacheDom() {
    dom.html = document.documentElement;
    dom.loader = document.getElementById("appLoader");
    dom.bgStage = document.getElementById("bgStage");
    dom.navTabsWrap = document.getElementById("navTabs");
    dom.navIndicator = document.getElementById("navIndicator");
    dom.navTabs = Array.from(document.querySelectorAll(".nav-tab"));
    dom.views = {
      doctors: document.getElementById("view-doctors"),
      patients: document.getElementById("view-patients"),
      financial: document.getElementById("view-financial"),
    };
    dom.badge = document.getElementById("dataIntegrityBadge");
    dom.badgeText = document.getElementById("dataIntegrityText");
    dom.themeToggle = document.getElementById("themeToggleBtn");
    dom.errorBanner = document.getElementById("loadErrorBanner");
    dom.errorTitle = document.getElementById("loadErrorTitle");
    dom.errorMessage = document.getElementById("loadErrorMessage");
    dom.manualFileInput = document.getElementById("manualFileInput");

    dom.startDate = document.getElementById("filterStartDate");
    dom.endDate = document.getElementById("filterEndDate");
    dom.specialty = document.getElementById("filterSpecialty");
    dom.doctor = document.getElementById("filterDoctor");
    dom.city = document.getElementById("filterCity");
    dom.resetBtn = document.getElementById("resetFiltersBtn");
    dom.recordCounter = document.getElementById("recordCounter");

    dom.doctorSearch = document.getElementById("doctorTableSearch");
    dom.doctorTableHeaders = Array.from(document.querySelectorAll("#doctorSummaryTable thead th.sortable"));
    dom.doctorTableBody = document.getElementById("doctorSummaryBody");

    dom.modal = document.getElementById("chartFullscreenModal");
    dom.modalBackdrop = document.getElementById("modalBackdrop");
    dom.modalCloseBtn = document.getElementById("modalCloseBtn");
    dom.modalTitle = document.getElementById("modalChartTitle");
    dom.modalTag = document.getElementById("modalChartTag");
    dom.modalCanvas = document.getElementById("modalChartCanvas");
    dom.modalInsights = document.getElementById("modalInsightsPanel");
  }

  // Theme tokens for Chart.js
  function getThemeColors() {
    const dark = state.theme === "dark";
    return {
      dark,
      primary: dark ? "#38BDF8" : PALETTE.navy,
      secondary: dark ? "#2DD4BF" : PALETTE.teal,
      areaFill: dark ? "rgba(45, 212, 191, 0.16)" : "rgba(13, 148, 136, 0.14)",
      areaFillNavy: dark ? "rgba(56, 189, 248, 0.14)" : "rgba(11, 37, 69, 0.10)",
      grid: dark ? "rgba(148, 163, 184, 0.12)" : "#EFF4F8",
      tick: dark ? "#94A3B8" : "#475569",
      border: dark ? "#0D1D35" : "#FFFFFF",
      series: dark ? PALETTE.seriesDark : PALETTE.seriesLight,
      amber: dark ? "#FBBF24" : PALETTE.amber,
      tooltipBg: dark ? "rgba(4, 13, 26, 0.96)" : "rgba(7, 25, 48, 0.95)",
    };
  }

  // Formatting utilities
  const formatINR = (val) => inrFormatter.format(Math.round(Number(val) || 0));
  const formatNum = (val) => numFormatter.format(Math.round(Number(val) || 0));
  const formatMin = (val) => `${(Number(val) || 0).toFixed(1)} min`;
  const formatPct = (val) => `${(Number(val) || 0).toFixed(1)}%`;
  const signedPct = (val) => `${val >= 0 ? "+" : ""}${val.toFixed(1)}%`;

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function calculateAge(dobStr, referenceDate = new Date()) {
    const parts = String(dobStr || "").split("-").map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
    const [year, month, day] = parts;
    let age = referenceDate.getFullYear() - year;
    const mDiff = referenceDate.getMonth() + 1 - month;
    if (mDiff < 0 || (mDiff === 0 && referenceDate.getDate() < day)) {
      age -= 1;
    }
    return age;
  }

  function getAgeGroup(age) {
    if (age === null || age < 0) return "Unknown";
    if (age <= 25) return "18–25";
    if (age <= 35) return "26–35";
    if (age <= 45) return "36–45";
    if (age <= 55) return "46–55";
    if (age <= 65) return "56–65";
    return "66+";
  }

  function formatMonthLabel(ym) {
    const [y, m] = ym.split("-").map(Number);
    const d = new Date(y, m - 1, 1);
    return d.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
  }

  function getMonthRange(startStr, endStr) {
    if (!startStr || !endStr) return [];
    const [sy, sm] = startStr.slice(0, 7).split("-").map(Number);
    const [ey, em] = endStr.slice(0, 7).split("-").map(Number);
    const months = [];
    let y = sy;
    let m = sm;
    while (y < ey || (y === ey && m <= em)) {
      months.push(`${y}-${String(m).padStart(2, "0")}`);
      m += 1;
      if (m > 12) {
        m = 1;
        y += 1;
      }
      if (months.length > 120) break;
    }
    return months;
  }

  // Animated KPI number counter
  function animateKpiValue(elementId, targetVal, formatter) {
    const el = document.getElementById(elementId);
    if (!el) return;

    if (state.kpiAnimations[elementId]) {
      cancelAnimationFrame(state.kpiAnimations[elementId]);
    }

    if (targetVal === null || Number.isNaN(targetVal)) {
      el.textContent = "—";
      state.kpiNumericCache[elementId] = 0;
      return;
    }

    const startVal = state.kpiNumericCache[elementId];
    if (motionQuery.matches || startVal === undefined || startVal === targetVal) {
      el.textContent = formatter(targetVal);
      state.kpiNumericCache[elementId] = targetVal;
      return;
    }

    const duration = 380;
    const startTime = performance.now();

    function step(now) {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = startVal + (targetVal - startVal) * eased;
      el.textContent = formatter(current);
      if (progress < 1) {
        state.kpiAnimations[elementId] = requestAnimationFrame(step);
      } else {
        el.textContent = formatter(targetVal);
        state.kpiNumericCache[elementId] = targetVal;
      }
    }

    state.kpiAnimations[elementId] = requestAnimationFrame(step);
  }

  // Data loading with .json primary and .html fallback
  async function fetchDataset(primaryUrl, fallbackUrl) {
    const urls = [primaryUrl, fallbackUrl];
    let lastError = null;
    for (const url of urls) {
      try {
        const res = await fetch(url, { cache: "no-store" });
        if (!res.ok) {
          lastError = new Error(`HTTP ${res.status} for ${url}`);
          continue;
        }
        const data = await res.json();
        if (!Array.isArray(data)) {
          throw new Error(`Expected JSON array in ${url}`);
        }
        return data;
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError || new Error(`Failed to load ${primaryUrl}`);
  }

  // Build relational model and validate joins/calculations
  function buildRelationalModel(rawDoctors, rawPatients, rawRecords) {
    const doctorsMap = new Map();
    let duplicateDoctors = 0;
    for (const doc of rawDoctors) {
      const id = String(doc.Doctor_ID || "").trim();
      if (!id) continue;
      if (doctorsMap.has(id)) {
        duplicateDoctors += 1;
        continue;
      }
      doctorsMap.set(id, {
        Doctor_ID: id,
        Doctor_Name: String(doc.Doctor_Name || "").trim(),
        Short_Name: String(doc.Doctor_Name || "").replace(/^Dr\.?\s+/i, "").trim(),
        Specialty: String(doc.Specialty || "Unknown").trim(),
        Experience_Years: Number(doc.Experience_Years) || 0,
        Consultation_Fee_INR: Number(doc.Consultation_Fee_INR) || 0,
      });
    }

    const patientsMap = new Map();
    let duplicatePatients = 0;
    const today = new Date();
    for (const pat of rawPatients) {
      const id = String(pat.Patient_ID || "").trim();
      if (!id) continue;
      if (patientsMap.has(id)) {
        duplicatePatients += 1;
        continue;
      }
      const age = calculateAge(pat.Date_of_Birth, today);
      patientsMap.set(id, {
        Patient_ID: id,
        Patient_Name: String(pat.Patient_Name || "").trim(),
        Date_of_Birth: String(pat.Date_of_Birth || "").trim(),
        Age: age,
        Age_Group: getAgeGroup(age),
        City: String(pat.City || "Unknown").trim(),
        Coverage: String(pat.Coverage || "Unknown").trim(),
      });
    }

    const seenRecordIds = new Set();
    let duplicateRecords = 0;
    let orphanRecords = 0;
    let billingMismatches = 0;
    const linkedRecords = [];

    for (const rec of rawRecords) {
      const recordId = String(rec.Record_ID || "").trim();
      if (!recordId) continue;
      if (seenRecordIds.has(recordId)) {
        duplicateRecords += 1;
        continue;
      }
      seenRecordIds.add(recordId);

      const patientId = String(rec.Patient_ID || "").trim();
      const doctorId = String(rec.Doctor_ID || "").trim();
      const patient = patientsMap.get(patientId);
      const doctor = doctorsMap.get(doctorId);

      if (!patient || !doctor) {
        orphanRecords += 1;
        continue;
      }

      const consultFee = Number(rec.Consultation_Fee_INR) || 0;
      const testFee = Number(rec.Test_Fee_INR) || 0;
      const totalBilled = Number(rec.Total_Billed_INR) || 0;
      if (Math.abs(consultFee + testFee - totalBilled) > 0.01) {
        billingMismatches += 1;
      }

      const visitDate = String(rec.Visit_Date || "").trim();
      linkedRecords.push({
        Record_ID: recordId,
        Patient_ID: patientId,
        Doctor_ID: doctorId,
        Visit_Date: visitDate,
        Month_Key: visitDate.slice(0, 7),
        Visit_Type: String(rec.Visit_Type || "Consultation").trim(),
        Visit_Reason: String(rec.Visit_Reason || "Other").trim(),
        Wait_Minutes: Number(rec.Wait_Minutes) || 0,
        Consultation_Minutes: Number(rec.Consultation_Minutes) || 0,
        Consultation_Fee_INR: consultFee,
        Test_Fee_INR: testFee,
        Total_Billed_INR: totalBilled,
        Payment_Status: String(rec.Payment_Status || "Pending").trim(),
        patient,
        doctor,
      });
    }

    linkedRecords.sort((a, b) => a.Visit_Date.localeCompare(b.Visit_Date));

    const minDate = linkedRecords.length ? linkedRecords[0].Visit_Date : "";
    const maxDate = linkedRecords.length ? linkedRecords[linkedRecords.length - 1].Visit_Date : "";

    const specialties = Array.from(new Set(Array.from(doctorsMap.values()).map((d) => d.Specialty))).sort();
    const doctors = Array.from(doctorsMap.values()).sort((a, b) => a.Doctor_Name.localeCompare(b.Doctor_Name));
    const cities = Array.from(new Set(Array.from(patientsMap.values()).map((p) => p.City))).sort();

    return {
      doctorsMap,
      patientsMap,
      records: linkedRecords,
      specialties,
      doctors,
      cities,
      minDate,
      maxDate,
      validation: {
        doctorCount: doctorsMap.size,
        patientCount: patientsMap.size,
        recordCount: linkedRecords.length,
        duplicateDoctors,
        duplicatePatients,
        duplicateRecords,
        orphanRecords,
        billingMismatches,
      },
    };
  }

  function populateFilterControls(model) {
    dom.startDate.min = model.minDate;
    dom.startDate.max = model.maxDate;
    dom.endDate.min = model.minDate;
    dom.endDate.max = model.maxDate;

    dom.specialty.innerHTML = '<option value="all">All Specialties</option>';
    for (const sp of model.specialties) {
      const opt = document.createElement("option");
      opt.value = sp;
      opt.textContent = sp;
      dom.specialty.appendChild(opt);
    }

    dom.city.innerHTML = '<option value="all">All Cities</option>';
    for (const city of model.cities) {
      const opt = document.createElement("option");
      opt.value = city;
      opt.textContent = city;
      dom.city.appendChild(opt);
    }

    syncDoctorOptions();
    resetFilters(false);
  }

  function syncDoctorOptions() {
    if (!state.model) return;
    const selectedSpecialty = state.filters.specialty;
    const currentDoc = state.filters.doctorId;

    const matchingDoctors =
      selectedSpecialty === "all"
        ? state.model.doctors
        : state.model.doctors.filter((d) => d.Specialty === selectedSpecialty);

    dom.doctor.innerHTML = '<option value="all">All Doctors</option>';
    for (const doc of matchingDoctors) {
      const opt = document.createElement("option");
      opt.value = doc.Doctor_ID;
      opt.textContent =
        selectedSpecialty === "all" ? `${doc.Doctor_Name} (${doc.Specialty})` : doc.Doctor_Name;
      dom.doctor.appendChild(opt);
    }

    if (!matchingDoctors.some((d) => d.Doctor_ID === currentDoc)) {
      state.filters.doctorId = "all";
    }
    dom.doctor.value = state.filters.doctorId;
  }

  function resetFilters(shouldRender = true) {
    if (!state.model) return;
    state.filters.startDate = state.model.minDate;
    state.filters.endDate = state.model.maxDate;
    state.filters.specialty = "all";
    state.filters.doctorId = "all";
    state.filters.city = "all";
    state.tableSearch = "";

    dom.startDate.value = state.filters.startDate;
    dom.endDate.value = state.filters.endDate;
    dom.specialty.value = "all";
    dom.city.value = "all";
    dom.doctorSearch.value = "";
    syncDoctorOptions();

    if (shouldRender) renderActiveDashboard();
  }

  function getFilteredRecords() {
    if (!state.model) return [];
    const { startDate, endDate, specialty, doctorId, city } = state.filters;
    return state.model.records.filter((r) => {
      if (startDate && r.Visit_Date < startDate) return false;
      if (endDate && r.Visit_Date > endDate) return false;
      if (specialty !== "all" && r.doctor.Specialty !== specialty) return false;
      if (doctorId !== "all" && r.Doctor_ID !== doctorId) return false;
      if (city !== "all" && r.patient.City !== city) return false;
      return true;
    });
  }

  // Chart Insights & Dual-Hover Controller
  function setChartInsights(canvasId, items) {
    state.insights[canvasId] = items;
    const container = document.querySelector(`[data-insights-for="${canvasId}"]`);
    if (!container) return;

    if (!items || !items.length) {
      container.innerHTML = `
        <div class="insights-head">
          <span class="insights-badge">Key Insights</span>
          <button type="button" class="insights-close" aria-label="Close insights">&times;</button>
        </div>
        <ul class="insights-list"><li>No data available for the active filter selection.</li></ul>`;
    } else {
      container.innerHTML = `
        <div class="insights-head">
          <span class="insights-badge">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 2v4"/><path d="m16.2 7.8 2.9-2.9"/><path d="M18 12h4"/><path d="m16.2 16.2 2.9 2.9"/><path d="M12 18v4"/><path d="m4.9 19.1 2.9-2.9"/><path d="M2 12h4"/><path d="m4.9 4.9 2.9 2.9"/></svg>
            Key Insights
          </span>
          <button type="button" class="insights-close" aria-label="Close insights">&times;</button>
        </div>
        <ul class="insights-list">
          ${items.map((html) => `<li>${html}</li>`).join("")}
        </ul>`;
    }

    const closeBtn = container.querySelector(".insights-close");
    if (closeBtn) {
      closeBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const card = container.closest(".chart-card");
        if (card) {
          card.classList.remove("is-insights-pinned", "show-insights");
          const btn = card.querySelector(".btn-insight-toggle");
          if (btn) {
            btn.classList.remove("is-active");
            btn.setAttribute("aria-expanded", "false");
          }
        }
      });
    }
  }

  function setEmptyState(canvasId, isEmpty) {
    const overlay = document.querySelector(`[data-empty-for="${canvasId}"]`);
    if (overlay) {
      overlay.classList.toggle("hidden", !isEmpty);
    }
  }

  function upsertChart(canvasId, config) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    if (state.charts[canvasId]) {
      state.charts[canvasId].destroy();
    }

    const tc = getThemeColors();
    const animDuration = motionQuery.matches ? 0 : 480;
    const card = canvas.closest(".chart-card");

    const enrichedConfig = {
      ...config,
      options: {
        ...config.options,
        animation: { duration: animDuration, easing: "easeOutQuart" },
        onHover: (event, activeElements) => {
          if (!card) return;
          if (activeElements && activeElements.length > 0) {
            // Data point hovered: show Chart.js tooltip, suppress background Key Insights
            card.classList.remove("show-insights");
            canvas.style.cursor = "pointer";
          } else {
            canvas.style.cursor = "default";
            if (!card.classList.contains("is-insights-pinned") && card.matches(":hover")) {
              card.classList.add("show-insights");
            }
          }
        },
        plugins: {
          ...config.options?.plugins,
          tooltip: {
            backgroundColor: tc.tooltipBg,
            titleColor: "#FFFFFF",
            bodyColor: "#E2E8F0",
            footerColor: "#5EEAD4",
            borderColor: "rgba(45, 212, 191, 0.35)",
            borderWidth: 1,
            padding: 11,
            cornerRadius: 10,
            displayColors: true,
            ...config.options?.plugins?.tooltip,
          },
        },
      },
    };

    state.chartConfigs[canvasId] = enrichedConfig;
    state.charts[canvasId] = new Chart(canvas.getContext("2d"), enrichedConfig);
  }

  // Dashboard 1: Doctor Performance
  function renderDoctorDashboard(records) {
    const tc = getThemeColors();
    const docStats = new Map();
    let totalConsultMin = 0;
    let totalWaitMin = 0;

    for (const r of records) {
      totalConsultMin += r.Consultation_Minutes;
      totalWaitMin += r.Wait_Minutes;

      let entry = docStats.get(r.Doctor_ID);
      if (!entry) {
        entry = {
          Doctor_ID: r.Doctor_ID,
          Doctor_Name: r.doctor.Doctor_Name,
          Short_Name: r.doctor.Short_Name,
          Specialty: r.doctor.Specialty,
          Experience_Years: r.doctor.Experience_Years,
          consultations: 0,
          sumConsultMin: 0,
          sumWaitMin: 0,
          totalBilled: 0,
        };
        docStats.set(r.Doctor_ID, entry);
      }
      entry.consultations += 1;
      entry.sumConsultMin += r.Consultation_Minutes;
      entry.sumWaitMin += r.Wait_Minutes;
      entry.totalBilled += r.Total_Billed_INR;
    }

    const totalConsultations = records.length;
    const doctorRows = Array.from(docStats.values()).map((d) => ({
      ...d,
      avgConsult: d.consultations ? d.sumConsultMin / d.consultations : 0,
      avgWait: d.consultations ? d.sumWaitMin / d.consultations : 0,
    }));

    const specCount = new Set(doctorRows.map((d) => d.Specialty)).size;
    const avgPerDoc = doctorRows.length ? totalConsultations / doctorRows.length : 0;
    const overallAvgWait = totalConsultations ? totalWaitMin / totalConsultations : 0;
    const overallAvgDur = totalConsultations ? totalConsultMin / totalConsultations : 0;

    // Animated KPIs
    animateKpiValue("kpi-doc-total", doctorRows.length, formatNum);
    document.getElementById("kpi-doc-total-sub").textContent =
      doctorRows.length === 1
        ? "1 matching specialist"
        : `Across ${specCount} ${specCount === 1 ? "specialty" : "specialties"}`;

    animateKpiValue("kpi-doc-consultations", totalConsultations, formatNum);
    document.getElementById("kpi-doc-consultations-sub").textContent =
      doctorRows.length ? `${avgPerDoc.toFixed(1)} avg per doctor` : "No consultations";

    animateKpiValue("kpi-doc-duration", overallAvgDur, formatMin);
    animateKpiValue("kpi-doc-wait", overallAvgWait, formatMin);

    const empty = totalConsultations === 0;

    // 1. Top 10 Doctors by Consultations (Horizontal Bar)
    const sortedDocsByConsult = [...doctorRows].sort(
      (a, b) => b.consultations - a.consultations || a.Doctor_Name.localeCompare(b.Doctor_Name)
    );
    const top10 = sortedDocsByConsult.slice(0, 10);

    setEmptyState("chartDocTop10", empty);
    upsertChart("chartDocTop10", {
      type: "bar",
      data: {
        labels: top10.map((d) => d.Short_Name),
        datasets: [
          {
            label: "Consultations",
            data: top10.map((d) => d.consultations),
            backgroundColor: top10.map((_, i) => (i === 0 ? tc.primary : tc.secondary)),
            hoverBackgroundColor: tc.primary,
            borderRadius: 6,
            barPercentage: 0.72,
          },
        ],
      },
      options: {
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              title: (items) => {
                const d = top10[items[0].dataIndex];
                return `#${items[0].dataIndex + 1} · ${d.Doctor_Name} (${d.Specialty})`;
              },
              label: (ctx) => {
                const d = top10[ctx.dataIndex];
                const share = totalConsultations ? (d.consultations / totalConsultations) * 100 : 0;
                const vsAvg = avgPerDoc ? ((d.consultations - avgPerDoc) / avgPerDoc) * 100 : 0;
                return [
                  `Consultations: ${formatNum(d.consultations)} (${share.toFixed(1)}% of total)`,
                  `Vs Doctor Avg (${avgPerDoc.toFixed(1)}): ${signedPct(vsAvg)}`,
                  `Avg Duration: ${d.avgConsult.toFixed(1)} min`,
                ];
              },
            },
          },
        },
        scales: {
          x: { beginAtZero: true, ticks: { precision: 0, color: tc.tick }, grid: { color: tc.grid } },
          y: { grid: { display: false }, ticks: { font: { size: 11 }, color: tc.tick } },
        },
      },
    });

    if (empty) {
      setChartInsights("chartDocTop10", []);
    } else {
      const leader = top10[0];
      const leaderShare = (leader.consultations / totalConsultations) * 100;
      const top3Sum = sortedDocsByConsult.slice(0, 3).reduce((s, d) => s + d.consultations, 0);
      const top10Sum = top10.reduce((s, d) => s + d.consultations, 0);
      const vsAvg = avgPerDoc ? ((leader.consultations - avgPerDoc) / avgPerDoc) * 100 : 0;
      setChartInsights("chartDocTop10", [
        `<strong>${escapeHtml(leader.Doctor_Name)}</strong> leads with <strong>${formatNum(leader.consultations)}</strong> consultations (<strong>${leaderShare.toFixed(1)}%</strong> share).`,
        `Top 3 doctors account for <strong>${((top3Sum / totalConsultations) * 100).toFixed(1)}%</strong> of visits; Top 10 represent <strong>${((top10Sum / totalConsultations) * 100).toFixed(1)}%</strong>.`,
        `Top performer volume is <strong>${signedPct(vsAvg)}</strong> vs the active doctor average (${avgPerDoc.toFixed(1)}).`,
      ]);
    }

    // 2. Consultations by Specialty (Donut)
    const specCounts = new Map();
    for (const r of records) {
      specCounts.set(r.doctor.Specialty, (specCounts.get(r.doctor.Specialty) || 0) + 1);
    }
    const specEntries = Array.from(specCounts.entries()).sort((a, b) => b[1] - a[1]);
    const specAvg = specEntries.length ? totalConsultations / specEntries.length : 0;

    setEmptyState("chartDocSpecialty", empty);
    upsertChart("chartDocSpecialty", {
      type: "doughnut",
      data: {
        labels: specEntries.map(([sp]) => sp),
        datasets: [
          {
            data: specEntries.map(([, c]) => c),
            backgroundColor: tc.series,
            borderWidth: 2,
            borderColor: tc.border,
            hoverOffset: 8,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "62%",
        plugins: {
          legend: { position: "right", labels: { boxWidth: 11, font: { size: 11 }, color: tc.tick } },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const val = ctx.parsed;
                const pct = totalConsultations ? (val / totalConsultations) * 100 : 0;
                const vsAvg = specAvg ? ((val - specAvg) / specAvg) * 100 : 0;
                return [
                  `${ctx.label}: ${formatNum(val)} visits (${pct.toFixed(1)}%)`,
                  `Vs Specialty Avg (${specAvg.toFixed(1)}): ${signedPct(vsAvg)}`,
                ];
              },
            },
          },
        },
      },
    });

    if (empty) {
      setChartInsights("chartDocSpecialty", []);
    } else {
      const [topSpec, topSpecCount] = specEntries[0];
      const top2Sum = specEntries.slice(0, 2).reduce((s, [, c]) => s + c, 0);
      const [lowSpec, lowSpecCount] = specEntries[specEntries.length - 1];
      const insights = [
        `<strong>${escapeHtml(topSpec)}</strong> leads specialty demand with <strong>${formatNum(topSpecCount)}</strong> consultations (<strong>${((topSpecCount / totalConsultations) * 100).toFixed(1)}%</strong>).`,
        `Top 2 specialties cover <strong>${((top2Sum / totalConsultations) * 100).toFixed(1)}%</strong> of total consultation load.`,
      ];
      if (specEntries.length > 1) {
        insights.push(
          `<strong>${escapeHtml(lowSpec)}</strong> is lowest at <strong>${formatNum(lowSpecCount)}</strong> visits (a <strong>${formatNum(topSpecCount - lowSpecCount)}</strong>-visit spread).`
        );
      }
      setChartInsights("chartDocSpecialty", insights);
    }

    // 3. Monthly Consultation Trend (Line)
    const months = getMonthRange(
      state.filters.startDate || state.model.minDate,
      state.filters.endDate || state.model.maxDate
    );
    const monthCounts = new Map(months.map((m) => [m, 0]));
    for (const r of records) {
      if (monthCounts.has(r.Month_Key)) {
        monthCounts.set(r.Month_Key, monthCounts.get(r.Month_Key) + 1);
      }
    }
    const monthSeries = months.map((m) => monthCounts.get(m) || 0);
    const monthAvg = months.length ? totalConsultations / months.length : 0;

    setEmptyState("chartDocMonthly", empty);
    upsertChart("chartDocMonthly", {
      type: "line",
      data: {
        labels: months.map(formatMonthLabel),
        datasets: [
          {
            label: "Consultations",
            data: monthSeries,
            borderColor: tc.primary,
            backgroundColor: tc.areaFill,
            pointBackgroundColor: tc.secondary,
            pointBorderColor: tc.border,
            pointRadius: 3.5,
            pointHoverRadius: 6.5,
            borderWidth: 2.5,
            tension: 0.32,
            fill: true,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const idx = ctx.dataIndex;
                const val = ctx.parsed.y;
                const share = totalConsultations ? (val / totalConsultations) * 100 : 0;
                const lines = [`Consultations: ${formatNum(val)} (${share.toFixed(1)}% of total)`];
                if (idx > 0 && monthSeries[idx - 1] > 0) {
                  const mom = ((val - monthSeries[idx - 1]) / monthSeries[idx - 1]) * 100;
                  lines.push(`MoM Change: ${signedPct(mom)} vs ${formatMonthLabel(months[idx - 1])}`);
                } else {
                  const vsAvg = monthAvg ? ((val - monthAvg) / monthAvg) * 100 : 0;
                  lines.push(`Vs Monthly Avg (${monthAvg.toFixed(1)}): ${signedPct(vsAvg)}`);
                }
                return lines;
              },
            },
          },
        },
        scales: {
          x: { grid: { display: false }, ticks: { font: { size: 10.5 }, color: tc.tick } },
          y: { beginAtZero: true, ticks: { precision: 0, color: tc.tick }, grid: { color: tc.grid } },
        },
      },
    });

    if (empty) {
      setChartInsights("chartDocMonthly", []);
    } else {
      let peakIdx = 0;
      let lowIdx = 0;
      for (let i = 1; i < monthSeries.length; i++) {
        if (monthSeries[i] > monthSeries[peakIdx]) peakIdx = i;
        if (monthSeries[i] < monthSeries[lowIdx]) lowIdx = i;
      }
      const insights = [
        `Peak activity occurred in <strong>${formatMonthLabel(months[peakIdx])}</strong> with <strong>${formatNum(monthSeries[peakIdx])}</strong> consultations.`,
      ];
      if (months.length >= 2) {
        const last = monthSeries[monthSeries.length - 1];
        const prev = monthSeries[monthSeries.length - 2];
        if (prev > 0) {
          const mom = ((last - prev) / prev) * 100;
          insights.push(
            `Latest month (<strong>${formatMonthLabel(months[months.length - 1])}</strong>) changed by <strong>${signedPct(mom)}</strong> vs ${formatMonthLabel(months[months.length - 2])}.`
          );
        }
        insights.push(
          `Lowest volume was <strong>${formatMonthLabel(months[lowIdx])}</strong> (${formatNum(monthSeries[lowIdx])}); monthly avg is <strong>${monthAvg.toFixed(1)}</strong>.`
        );
      }
      setChartInsights("chartDocMonthly", insights);
    }

    // 4. Average Waiting Time by Doctor (Bar Chart)
    const waitSorted = [...doctorRows].sort(
      (a, b) => b.avgWait - a.avgWait || a.Doctor_Name.localeCompare(b.Doctor_Name)
    );
    setEmptyState("chartDocWait", empty);
    upsertChart("chartDocWait", {
      type: "bar",
      data: {
        labels: waitSorted.map((d) => d.Short_Name),
        datasets: [
          {
            label: "Avg Wait (min)",
            data: waitSorted.map((d) => Number(d.avgWait.toFixed(1))),
            backgroundColor: waitSorted.map((d) => (d.avgWait >= overallAvgWait ? tc.primary : tc.secondary)),
            borderRadius: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              title: (items) => {
                const d = waitSorted[items[0].dataIndex];
                return `${d.Doctor_Name} (${d.Specialty})`;
              },
              label: (ctx) => {
                const d = waitSorted[ctx.dataIndex];
                const diff = d.avgWait - overallAvgWait;
                const visitShare = totalConsultations ? (d.consultations / totalConsultations) * 100 : 0;
                return [
                  `Avg Wait: ${d.avgWait.toFixed(1)} min (${diff >= 0 ? "+" : ""}${diff.toFixed(1)}m vs overall avg)`,
                  `Consultations: ${formatNum(d.consultations)} (${visitShare.toFixed(1)}% share)`,
                ];
              },
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { autoSkip: false, maxRotation: 55, minRotation: 45, font: { size: 9.5 }, color: tc.tick },
          },
          y: {
            beginAtZero: true,
            title: { display: true, text: "Minutes", font: { size: 11 }, color: tc.tick },
            ticks: { color: tc.tick },
            grid: { color: tc.grid },
          },
        },
      },
    });

    if (empty) {
      setChartInsights("chartDocWait", []);
    } else {
      const highest = waitSorted[0];
      const lowest = waitSorted[waitSorted.length - 1];
      const aboveAvgCount = waitSorted.filter((d) => d.avgWait > overallAvgWait).length;
      const insights = [
        `Longest avg wait is <strong>${escapeHtml(highest.Doctor_Name)}</strong> at <strong>${highest.avgWait.toFixed(1)} min</strong>.`,
        `<strong>${aboveAvgCount}</strong> of <strong>${waitSorted.length}</strong> active doctors exceed the overall avg wait of <strong>${overallAvgWait.toFixed(1)} min</strong>.`,
      ];
      if (waitSorted.length > 1) {
        insights.push(
          `Shortest wait is <strong>${escapeHtml(lowest.Doctor_Name)}</strong> (<strong>${lowest.avgWait.toFixed(1)} min</strong>), a <strong>${(highest.avgWait - lowest.avgWait).toFixed(1)} min</strong> spread.`
        );
      }
      setChartInsights("chartDocWait", insights);
    }

    // 5. Interactive Table
    renderDoctorSummaryTable(doctorRows);
  }

  function renderDoctorSummaryTable(doctorRows) {
    const query = state.tableSearch.trim().toLowerCase();
    let rows = doctorRows;
    if (query) {
      rows = doctorRows.filter(
        (d) =>
          d.Doctor_Name.toLowerCase().includes(query) ||
          d.Specialty.toLowerCase().includes(query)
      );
    }

    const { key, dir } = state.tableSort;
    const factor = dir === "asc" ? 1 : -1;
    rows = [...rows].sort((a, b) => {
      const va = a[key];
      const vb = b[key];
      if (typeof va === "string") {
        return va.localeCompare(vb) * factor;
      }
      return (va - vb) * factor;
    });

    for (const th of dom.doctorTableHeaders) {
      th.classList.remove("is-sorted-asc", "is-sorted-desc");
      if (th.dataset.sort === key) {
        th.classList.add(dir === "asc" ? "is-sorted-asc" : "is-sorted-desc");
      }
    }

    if (!rows.length) {
      dom.doctorTableBody.innerHTML =
        '<tr><td colspan="7" class="table-empty">No doctors match the active filters or search query.</td></tr>';
      return;
    }

    dom.doctorTableBody.innerHTML = rows
      .map(
        (d) => `
        <tr>
          <td><strong>${escapeHtml(d.Doctor_Name)}</strong></td>
          <td><span class="specialty-pill">${escapeHtml(d.Specialty)}</span></td>
          <td class="num">${d.Experience_Years} yr</td>
          <td class="num">${formatNum(d.consultations)}</td>
          <td class="num">${d.avgConsult.toFixed(1)} m</td>
          <td class="num">${d.avgWait.toFixed(1)} m</td>
          <td class="num">${formatINR(d.totalBilled)}</td>
        </tr>`
      )
      .join("");
  }

  // Dashboard 2: Patient Analysis
  function renderPatientDashboard(records) {
    const tc = getThemeColors();
    const uniquePatients = new Map();
    for (const r of records) {
      let entry = uniquePatients.get(r.Patient_ID);
      if (!entry) {
        entry = { patient: r.patient, visits: 0 };
        uniquePatients.set(r.Patient_ID, entry);
      }
      entry.visits += 1;
    }

    const uniqueCount = uniquePatients.size;
    const totalVisits = records.length;
    let repeatCount = 0;
    let ageSum = 0;
    let ageValidCount = 0;

    const ageBuckets = new Map(AGE_GROUPS.map((g) => [g, 0]));
    const cityCounts = new Map();
    const coverageCounts = new Map();

    for (const { patient, visits } of uniquePatients.values()) {
      if (visits >= 2) repeatCount += 1;
      if (patient.Age !== null) {
        ageSum += patient.Age;
        ageValidCount += 1;
      }
      ageBuckets.set(patient.Age_Group, (ageBuckets.get(patient.Age_Group) || 0) + 1);
      cityCounts.set(patient.City, (cityCounts.get(patient.City) || 0) + 1);
      coverageCounts.set(patient.Coverage, (coverageCounts.get(patient.Coverage) || 0) + 1);
    }

    const repeatRate = uniqueCount ? (repeatCount / uniqueCount) * 100 : 0;
    const avgAge = ageValidCount ? ageSum / ageValidCount : 0;

    // Animated KPIs
    animateKpiValue("kpi-pat-unique", uniqueCount, formatNum);
    document.getElementById("kpi-pat-unique-sub").textContent =
      `${cityCounts.size} ${cityCounts.size === 1 ? "city" : "cities"} represented`;

    animateKpiValue("kpi-pat-visits", totalVisits, formatNum);
    document.getElementById("kpi-pat-visits-sub").textContent = uniqueCount
      ? `${(totalVisits / uniqueCount).toFixed(2)} visits per patient`
      : "No visits";

    animateKpiValue("kpi-pat-repeat", repeatRate, formatPct);
    document.getElementById("kpi-pat-repeat-sub").textContent = `${formatNum(repeatCount)} repeat visitors`;

    animateKpiValue("kpi-pat-age", ageValidCount ? avgAge : null, (v) => `${v.toFixed(1)} yrs`);

    const empty = totalVisits === 0;

    // 1. Patient Age Group Distribution (Column Chart)
    const ageValues = AGE_GROUPS.map((g) => ageBuckets.get(g) || 0);
    const ageAvgBucket = AGE_GROUPS.length ? uniqueCount / AGE_GROUPS.length : 0;

    setEmptyState("chartPatAge", empty);
    upsertChart("chartPatAge", {
      type: "bar",
      data: {
        labels: AGE_GROUPS,
        datasets: [
          {
            label: "Unique Patients",
            data: ageValues,
            backgroundColor: tc.primary,
            hoverBackgroundColor: tc.secondary,
            borderRadius: 6,
            barPercentage: 0.66,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const v = ctx.parsed.y;
                const pct = uniqueCount ? (v / uniqueCount) * 100 : 0;
                const vsAvg = ageAvgBucket ? ((v - ageAvgBucket) / ageAvgBucket) * 100 : 0;
                return [
                  `Unique Patients: ${formatNum(v)} (${pct.toFixed(1)}% share)`,
                  `Vs Bracket Avg (${ageAvgBucket.toFixed(1)}): ${signedPct(vsAvg)}`,
                ];
              },
            },
          },
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: tc.tick } },
          y: { beginAtZero: true, ticks: { precision: 0, color: tc.tick }, grid: { color: tc.grid } },
        },
      },
    });

    if (empty) {
      setChartInsights("chartPatAge", []);
    } else {
      let maxGroup = AGE_GROUPS[0];
      let maxVal = -1;
      for (const g of AGE_GROUPS) {
        if ((ageBuckets.get(g) || 0) > maxVal) {
          maxVal = ageBuckets.get(g) || 0;
          maxGroup = g;
        }
      }
      const seniors = (ageBuckets.get("56–65") || 0) + (ageBuckets.get("66+") || 0);
      setChartInsights("chartPatAge", [
        `The <strong>${maxGroup}</strong> bracket is largest with <strong>${formatNum(maxVal)}</strong> patients (<strong>${((maxVal / uniqueCount) * 100).toFixed(1)}%</strong>).`,
        `Patients aged 56+ represent <strong>${((seniors / uniqueCount) * 100).toFixed(1)}%</strong> of unique visitors (<strong>${formatNum(seniors)}</strong>).`,
        `Mean age across all <strong>${formatNum(uniqueCount)}</strong> unique patients is <strong>${avgAge.toFixed(1)} yrs</strong>.`,
      ]);
    }

    // 2. Patients by City (Horizontal Bar)
    const cityEntries = Array.from(cityCounts.entries()).sort((a, b) => b[1] - a[1]);
    const cityAvg = cityEntries.length ? uniqueCount / cityEntries.length : 0;

    setEmptyState("chartPatCity", empty);
    upsertChart("chartPatCity", {
      type: "bar",
      data: {
        labels: cityEntries.map(([c]) => c),
        datasets: [
          {
            label: "Unique Patients",
            data: cityEntries.map(([, n]) => n),
            backgroundColor: cityEntries.map((_, i) => (i === 0 ? tc.primary : tc.secondary)),
            borderRadius: 6,
            barPercentage: 0.62,
          },
        ],
      },
      options: {
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const v = ctx.parsed.x;
                const pct = uniqueCount ? (v / uniqueCount) * 100 : 0;
                const vsAvg = cityAvg ? ((v - cityAvg) / cityAvg) * 100 : 0;
                return [
                  `Unique Patients: ${formatNum(v)} (${pct.toFixed(1)}% share)`,
                  `Vs City Avg (${cityAvg.toFixed(1)}): ${signedPct(vsAvg)}`,
                ];
              },
            },
          },
        },
        scales: {
          x: { beginAtZero: true, ticks: { precision: 0, color: tc.tick }, grid: { color: tc.grid } },
          y: { grid: { display: false }, ticks: { color: tc.tick } },
        },
      },
    });

    if (empty) {
      setChartInsights("chartPatCity", []);
    } else {
      const [topCity, topCityCount] = cityEntries[0];
      const top2CitySum = cityEntries.slice(0, 2).reduce((s, [, n]) => s + n, 0);
      const insights = [
        `<strong>${escapeHtml(topCity)}</strong> leads patient reach with <strong>${formatNum(topCityCount)}</strong> unique patients (<strong>${((topCityCount / uniqueCount) * 100).toFixed(1)}%</strong>).`,
        `Top ${Math.min(2, cityEntries.length)} cities contribute <strong>${((top2CitySum / uniqueCount) * 100).toFixed(1)}%</strong> of unique patients.`,
        `Patient distribution spans <strong>${cityEntries.length}</strong> cities, averaging <strong>${cityAvg.toFixed(1)}</strong> patients each.`,
      ];
      setChartInsights("chartPatCity", insights);
    }

    // 3. Insurance Coverage Distribution (Donut)
    const covEntries = Array.from(coverageCounts.entries()).sort((a, b) => b[1] - a[1]);
    setEmptyState("chartPatCoverage", empty);
    upsertChart("chartPatCoverage", {
      type: "doughnut",
      data: {
        labels: covEntries.map(([c]) => c),
        datasets: [
          {
            data: covEntries.map(([, n]) => n),
            backgroundColor: tc.series,
            borderWidth: 2,
            borderColor: tc.border,
            hoverOffset: 8,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "62%",
        plugins: {
          legend: { position: "right", labels: { boxWidth: 11, font: { size: 11.5 }, color: tc.tick } },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const v = ctx.parsed;
                const pct = uniqueCount ? (v / uniqueCount) * 100 : 0;
                return `${ctx.label}: ${formatNum(v)} patients (${pct.toFixed(1)}% of unique)`;
              },
            },
          },
        },
      },
    });

    if (empty) {
      setChartInsights("chartPatCoverage", []);
    } else {
      const [topCov, topCovCount] = covEntries[0];
      const selfPay = coverageCounts.get("Self-pay") || 0;
      const insured = uniqueCount - selfPay;
      setChartInsights("chartPatCoverage", [
        `<strong>${escapeHtml(topCov)}</strong> is the largest segment at <strong>${((topCovCount / uniqueCount) * 100).toFixed(1)}%</strong> (<strong>${formatNum(topCovCount)}</strong> patients).`,
        `Insured plans cover <strong>${((insured / uniqueCount) * 100).toFixed(1)}%</strong> of patients vs <strong>${((selfPay / uniqueCount) * 100).toFixed(1)}%</strong> Self-pay.`,
        `<strong>${formatNum(repeatCount)}</strong> patients (<strong>${repeatRate.toFixed(1)}%</strong>) returned for 2+ visits.`,
      ]);
    }

    // 4. Monthly Patient Visits (Line)
    const months = getMonthRange(
      state.filters.startDate || state.model.minDate,
      state.filters.endDate || state.model.maxDate
    );
    const monthlyVisits = new Map(months.map((m) => [m, 0]));
    for (const r of records) {
      if (monthlyVisits.has(r.Month_Key)) {
        monthlyVisits.set(r.Month_Key, monthlyVisits.get(r.Month_Key) + 1);
      }
    }
    const visitSeries = months.map((m) => monthlyVisits.get(m) || 0);
    const avgMonthlyVisits = months.length ? totalVisits / months.length : 0;

    setEmptyState("chartPatMonthly", empty);
    upsertChart("chartPatMonthly", {
      type: "line",
      data: {
        labels: months.map(formatMonthLabel),
        datasets: [
          {
            label: "Patient Visits",
            data: visitSeries,
            borderColor: tc.secondary,
            backgroundColor: tc.areaFill,
            pointBackgroundColor: tc.primary,
            pointBorderColor: tc.border,
            pointRadius: 3.5,
            pointHoverRadius: 6.5,
            borderWidth: 2.5,
            tension: 0.32,
            fill: true,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const idx = ctx.dataIndex;
                const val = ctx.parsed.y;
                const share = totalVisits ? (val / totalVisits) * 100 : 0;
                const lines = [`Visits: ${formatNum(val)} (${share.toFixed(1)}% of total)`];
                if (idx > 0 && visitSeries[idx - 1] > 0) {
                  const mom = ((val - visitSeries[idx - 1]) / visitSeries[idx - 1]) * 100;
                  lines.push(`MoM Change: ${signedPct(mom)} vs ${formatMonthLabel(months[idx - 1])}`);
                }
                return lines;
              },
            },
          },
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: tc.tick } },
          y: { beginAtZero: true, ticks: { precision: 0, color: tc.tick }, grid: { color: tc.grid } },
        },
      },
    });

    if (empty) {
      setChartInsights("chartPatMonthly", []);
    } else {
      let peakIdx = 0;
      for (let i = 1; i < visitSeries.length; i++) {
        if (visitSeries[i] > visitSeries[peakIdx]) peakIdx = i;
      }
      const peakDiff = avgMonthlyVisits ? ((visitSeries[peakIdx] - avgMonthlyVisits) / avgMonthlyVisits) * 100 : 0;
      const insights = [
        `Footfall peaked in <strong>${formatMonthLabel(months[peakIdx])}</strong> at <strong>${formatNum(visitSeries[peakIdx])}</strong> visits (<strong>${signedPct(peakDiff)}</strong> vs monthly avg).`,
        `<strong>${repeatRate.toFixed(1)}%</strong> of patients visited more than once (<strong>${(totalVisits / uniqueCount).toFixed(2)}</strong> visits/patient).`,
      ];
      if (months.length >= 2 && visitSeries[months.length - 2] > 0) {
        const mom = ((visitSeries[months.length - 1] - visitSeries[months.length - 2]) / visitSeries[months.length - 2]) * 100;
        insights.unshift(
          `Patient visits ${mom >= 0 ? "increased" : "decreased"} by <strong>${Math.abs(mom).toFixed(1)}%</strong> in ${formatMonthLabel(months[months.length - 1])} vs ${formatMonthLabel(months[months.length - 2])}.`
        );
      }
      setChartInsights("chartPatMonthly", insights.slice(0, 3));
    }

    // 5. Most Common Visit Reasons (Bar)
    const reasonCounts = new Map();
    for (const r of records) {
      reasonCounts.set(r.Visit_Reason, (reasonCounts.get(r.Visit_Reason) || 0) + 1);
    }
    const reasonEntries = Array.from(reasonCounts.entries()).sort((a, b) => b[1] - a[1]);
    const avgReason = reasonEntries.length ? totalVisits / reasonEntries.length : 0;

    setEmptyState("chartPatReasons", empty);
    upsertChart("chartPatReasons", {
      type: "bar",
      data: {
        labels: reasonEntries.map(([r]) => r),
        datasets: [
          {
            label: "Visits",
            data: reasonEntries.map(([, n]) => n),
            backgroundColor: reasonEntries.map((_, i) => (i < 3 ? tc.primary : tc.secondary)),
            borderRadius: 5,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const v = ctx.parsed.y;
                const pct = totalVisits ? (v / totalVisits) * 100 : 0;
                const vsAvg = avgReason ? ((v - avgReason) / avgReason) * 100 : 0;
                return [
                  `Visits: ${formatNum(v)} (${pct.toFixed(1)}% share · Rank #${ctx.dataIndex + 1})`,
                  `Vs Reason Avg (${avgReason.toFixed(1)}): ${signedPct(vsAvg)}`,
                ];
              },
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { autoSkip: false, maxRotation: 40, minRotation: 25, font: { size: 10.5 }, color: tc.tick },
          },
          y: { beginAtZero: true, ticks: { precision: 0, color: tc.tick }, grid: { color: tc.grid } },
        },
      },
    });

    if (empty) {
      setChartInsights("chartPatReasons", []);
    } else {
      const [topReason, topReasonCount] = reasonEntries[0];
      const top3Sum = reasonEntries.slice(0, 3).reduce((s, [, n]) => s + n, 0);
      setChartInsights("chartPatReasons", [
        `<strong>${escapeHtml(topReason)}</strong> is the top clinical driver with <strong>${formatNum(topReasonCount)}</strong> visits (<strong>${((topReasonCount / totalVisits) * 100).toFixed(1)}%</strong>).`,
        `Top ${Math.min(3, reasonEntries.length)} reasons generate <strong>${((top3Sum / totalVisits) * 100).toFixed(1)}%</strong> of all filtered visits.`,
        `Visits span <strong>${reasonEntries.length}</strong> clinical reasons, averaging <strong>${avgReason.toFixed(1)}</strong> visits each.`,
      ]);
    }
  }

  // Dashboard 3: Financial Analysis
  function renderFinancialDashboard(records) {
    const tc = getThemeColors();
    let totalBilled = 0;
    let totalCollected = 0;
    let totalPending = 0;
    let totalConsultFee = 0;
    let totalTestFee = 0;
    let pendingCount = 0;
    let paidCount = 0;

    const months = getMonthRange(
      state.filters.startDate || state.model.minDate,
      state.filters.endDate || state.model.maxDate
    );
    const monthlyFin = new Map(
      months.map((m) => [m, { billed: 0, collected: 0, consultFee: 0, testFee: 0 }])
    );
    const specBilled = new Map();
    const specCounts = new Map();
    const docBilled = new Map();

    for (const r of records) {
      totalBilled += r.Total_Billed_INR;
      totalConsultFee += r.Consultation_Fee_INR;
      totalTestFee += r.Test_Fee_INR;

      if (r.Payment_Status === "Paid") {
        totalCollected += r.Total_Billed_INR;
        paidCount += 1;
      } else {
        totalPending += r.Total_Billed_INR;
        pendingCount += 1;
      }

      const mf = monthlyFin.get(r.Month_Key);
      if (mf) {
        mf.billed += r.Total_Billed_INR;
        if (r.Payment_Status === "Paid") mf.collected += r.Total_Billed_INR;
        mf.consultFee += r.Consultation_Fee_INR;
        mf.testFee += r.Test_Fee_INR;
      }

      specBilled.set(r.doctor.Specialty, (specBilled.get(r.doctor.Specialty) || 0) + r.Total_Billed_INR);
      specCounts.set(r.doctor.Specialty, (specCounts.get(r.doctor.Specialty) || 0) + 1);

      let docEntry = docBilled.get(r.Doctor_ID);
      if (!docEntry) {
        docEntry = {
          Doctor_Name: r.doctor.Doctor_Name,
          Short_Name: r.doctor.Short_Name,
          Specialty: r.doctor.Specialty,
          billed: 0,
          visits: 0,
        };
        docBilled.set(r.Doctor_ID, docEntry);
      }
      docEntry.billed += r.Total_Billed_INR;
      docEntry.visits += 1;
    }

    const totalVisits = records.length;
    const avgBill = totalVisits ? totalBilled / totalVisits : 0;
    const collectionRate = totalBilled ? (totalCollected / totalBilled) * 100 : 0;
    const pendingRate = totalBilled ? (totalPending / totalBilled) * 100 : 0;

    // Animated KPIs
    animateKpiValue("kpi-fin-billed", totalBilled, formatINR);
    document.getElementById("kpi-fin-billed-sub").textContent = `${formatNum(totalVisits)} billed visits`;

    animateKpiValue("kpi-fin-collected", totalCollected, formatINR);
    document.getElementById("kpi-fin-collected-sub").textContent = `${collectionRate.toFixed(1)}% collection rate`;

    animateKpiValue("kpi-fin-pending", totalPending, formatINR);
    document.getElementById("kpi-fin-pending-sub").textContent = `${formatNum(pendingCount)} pending invoices`;

    animateKpiValue("kpi-fin-avg", avgBill, formatINR);

    const empty = totalVisits === 0;

    // 1. Monthly Billing Trend (Line)
    const billedSeries = months.map((m) => monthlyFin.get(m)?.billed || 0);
    const collectedSeries = months.map((m) => monthlyFin.get(m)?.collected || 0);

    setEmptyState("chartFinMonthly", empty);
    upsertChart("chartFinMonthly", {
      type: "line",
      data: {
        labels: months.map(formatMonthLabel),
        datasets: [
          {
            label: "Total Billed",
            data: billedSeries,
            borderColor: tc.primary,
            backgroundColor: tc.areaFillNavy,
            pointBackgroundColor: tc.primary,
            borderWidth: 2.5,
            pointRadius: 3,
            pointHoverRadius: 6,
            tension: 0.32,
            fill: true,
          },
          {
            label: "Collected",
            data: collectedSeries,
            borderColor: tc.secondary,
            backgroundColor: "transparent",
            pointBackgroundColor: tc.secondary,
            borderWidth: 2,
            borderDash: [5, 4],
            pointRadius: 2.5,
            pointHoverRadius: 5.5,
            tension: 0.32,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: "top", labels: { boxWidth: 12, font: { size: 11 }, color: tc.tick } },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const idx = ctx.dataIndex;
                const val = ctx.parsed.y;
                const share = totalBilled ? (val / totalBilled) * 100 : 0;
                if (ctx.datasetIndex === 0) {
                  return `Total Billed: ${formatINR(val)} (${share.toFixed(1)}% of period)`;
                }
                const monthBilled = billedSeries[idx] || 0;
                const rate = monthBilled ? (val / monthBilled) * 100 : 0;
                return `Collected: ${formatINR(val)} (${rate.toFixed(1)}% of month billed)`;
              },
            },
          },
        },
        scales: {
          x: { grid: { display: false }, ticks: { font: { size: 10.5 }, color: tc.tick } },
          y: {
            beginAtZero: true,
            grid: { color: tc.grid },
            ticks: { callback: (v) => formatINR(v), font: { size: 10.5 }, color: tc.tick },
          },
        },
      },
    });

    if (empty) {
      setChartInsights("chartFinMonthly", []);
    } else {
      let peakIdx = 0;
      for (let i = 1; i < billedSeries.length; i++) {
        if (billedSeries[i] > billedSeries[peakIdx]) peakIdx = i;
      }
      const peakRate = billedSeries[peakIdx] ? (collectedSeries[peakIdx] / billedSeries[peakIdx]) * 100 : 0;
      const insights = [
        `Peak billing reached <strong>${formatINR(billedSeries[peakIdx])}</strong> in <strong>${formatMonthLabel(months[peakIdx])}</strong> (${peakRate.toFixed(1)}% collected).`,
        `Overall collection efficiency is <strong>${collectionRate.toFixed(1)}%</strong> with <strong>${formatINR(totalPending)}</strong> pending.`,
      ];
      if (months.length >= 2 && billedSeries[months.length - 2] > 0) {
        const mom = ((billedSeries[months.length - 1] - billedSeries[months.length - 2]) / billedSeries[months.length - 2]) * 100;
        insights.splice(
          1,
          0,
          `Latest month billing changed by <strong>${signedPct(mom)}</strong> vs ${formatMonthLabel(months[months.length - 2])}.`
        );
      }
      setChartInsights("chartFinMonthly", insights);
    }

    // 2. Amount Billed by Specialty (Bar)
    const specEntries = Array.from(specBilled.entries()).sort((a, b) => b[1] - a[1]);
    setEmptyState("chartFinSpecialty", empty);
    upsertChart("chartFinSpecialty", {
      type: "bar",
      data: {
        labels: specEntries.map(([sp]) => sp),
        datasets: [
          {
            label: "Amount Billed",
            data: specEntries.map(([, val]) => val),
            backgroundColor: specEntries.map((_, i) => (i === 0 ? tc.primary : tc.secondary)),
            borderRadius: 6,
            barPercentage: 0.62,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const sp = specEntries[ctx.dataIndex][0];
                const v = ctx.parsed.y;
                const pct = totalBilled ? (v / totalBilled) * 100 : 0;
                const spVisits = specCounts.get(sp) || 1;
                return [
                  `Billed: ${formatINR(v)} (${pct.toFixed(1)}% of total)`,
                  `Avg Bill / Visit: ${formatINR(v / spVisits)} (${formatNum(spVisits)} visits)`,
                ];
              },
            },
          },
        },
        scales: {
          x: { grid: { display: false }, ticks: { font: { size: 10.5 }, color: tc.tick } },
          y: {
            beginAtZero: true,
            grid: { color: tc.grid },
            ticks: { callback: (v) => formatINR(v), font: { size: 10.5 }, color: tc.tick },
          },
        },
      },
    });

    if (empty) {
      setChartInsights("chartFinSpecialty", []);
    } else {
      const [topSpec, topSpecBill] = specEntries[0];
      const top3Count = Math.min(3, specEntries.length);
      const top3Sum = specEntries.slice(0, top3Count).reduce((s, [, v]) => s + v, 0);
      const topSpecAvg = topSpecBill / (specCounts.get(topSpec) || 1);
      setChartInsights("chartFinSpecialty", [
        `<strong>${escapeHtml(topSpec)}</strong> leads revenue at <strong>${formatINR(topSpecBill)}</strong> (<strong>${((topSpecBill / totalBilled) * 100).toFixed(1)}%</strong>).`,
        `The top ${top3Count} ${top3Count === 1 ? "specialty contributes" : "specialties contribute"} <strong>${((top3Sum / totalBilled) * 100).toFixed(1)}%</strong> of total billing (<strong>${formatINR(top3Sum)}</strong>).`,
        `Avg bill in ${escapeHtml(topSpec)} is <strong>${formatINR(topSpecAvg)}</strong> vs <strong>${formatINR(avgBill)}</strong> overall.`,
      ]);
    }

    // 3. Paid vs Pending Amount (Donut)
    setEmptyState("chartFinStatus", empty);
    upsertChart("chartFinStatus", {
      type: "doughnut",
      data: {
        labels: ["Paid", "Pending"],
        datasets: [
          {
            data: [totalCollected, totalPending],
            backgroundColor: [tc.secondary, tc.amber],
            borderWidth: 2,
            borderColor: tc.border,
            hoverOffset: 8,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "62%",
        plugins: {
          legend: { position: "right", labels: { boxWidth: 12, font: { size: 12 }, color: tc.tick } },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const v = ctx.parsed;
                const pct = totalBilled ? (v / totalBilled) * 100 : 0;
                const count = ctx.dataIndex === 0 ? paidCount : pendingCount;
                return [
                  `${ctx.label}: ${formatINR(v)} (${pct.toFixed(1)}% of billing)`,
                  `Invoices: ${formatNum(count)} · Avg: ${formatINR(count ? v / count : 0)}`,
                ];
              },
            },
          },
        },
      },
    });

    if (empty) {
      setChartInsights("chartFinStatus", []);
    } else {
      const avgPending = pendingCount ? totalPending / pendingCount : 0;
      const avgPaid = paidCount ? totalCollected / paidCount : 0;
      setChartInsights("chartFinStatus", [
        `Collected payments total <strong>${formatINR(totalCollected)}</strong> (<strong>${collectionRate.toFixed(1)}%</strong> of total billing).`,
        `Outstanding payments represent <strong>${pendingRate.toFixed(1)}%</strong> of total billing (<strong>${formatINR(totalPending)}</strong> across ${formatNum(pendingCount)} invoices).`,
        `Avg pending invoice is <strong>${formatINR(avgPending)}</strong> vs <strong>${formatINR(avgPaid)}</strong> for paid visits.`,
      ]);
    }

    // 4. Consultation Fees vs Test Fees (Stacked Column)
    const consultSeries = months.map((m) => monthlyFin.get(m)?.consultFee || 0);
    const testSeries = months.map((m) => monthlyFin.get(m)?.testFee || 0);

    setEmptyState("chartFinFeeSplit", empty);
    upsertChart("chartFinFeeSplit", {
      type: "bar",
      data: {
        labels: months.map(formatMonthLabel),
        datasets: [
          {
            label: "Consultation Fees",
            data: consultSeries,
            backgroundColor: tc.primary,
            borderRadius: 4,
          },
          {
            label: "Test Fees",
            data: testSeries,
            backgroundColor: tc.secondary,
            borderRadius: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: "top", labels: { boxWidth: 12, font: { size: 11 }, color: tc.tick } },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const idx = ctx.dataIndex;
                const val = ctx.parsed.y;
                const monthTotal = (consultSeries[idx] || 0) + (testSeries[idx] || 0);
                const mixPct = monthTotal ? (val / monthTotal) * 100 : 0;
                return `${ctx.dataset.label}: ${formatINR(val)} (${mixPct.toFixed(1)}% of month)`;
              },
              footer: (items) => {
                const sum = items.reduce((acc, item) => acc + item.parsed.y, 0);
                return `Month Total: ${formatINR(sum)}`;
              },
            },
          },
        },
        scales: {
          x: { stacked: true, grid: { display: false }, ticks: { color: tc.tick } },
          y: {
            stacked: true,
            beginAtZero: true,
            grid: { color: tc.grid },
            ticks: { callback: (v) => formatINR(v), font: { size: 10.5 }, color: tc.tick },
          },
        },
      },
    });

    if (empty) {
      setChartInsights("chartFinFeeSplit", []);
    } else {
      const consultPct = totalBilled ? (totalConsultFee / totalBilled) * 100 : 0;
      const testPct = totalBilled ? (totalTestFee / totalBilled) * 100 : 0;
      let peakTestIdx = 0;
      for (let i = 1; i < testSeries.length; i++) {
        if (testSeries[i] > testSeries[peakTestIdx]) peakTestIdx = i;
      }
      setChartInsights("chartFinFeeSplit", [
        `Consultation fees generate <strong>${consultPct.toFixed(1)}%</strong> (<strong>${formatINR(totalConsultFee)}</strong>) vs Test fees at <strong>${testPct.toFixed(1)}%</strong> (<strong>${formatINR(totalTestFee)}</strong>).`,
        `Test fee billing peaked in <strong>${formatMonthLabel(months[peakTestIdx])}</strong> at <strong>${formatINR(testSeries[peakTestIdx])}</strong>.`,
        `Avg visit yields <strong>${formatINR(totalConsultFee / totalVisits)}</strong> in consult fees + <strong>${formatINR(totalTestFee / totalVisits)}</strong> in diagnostics.`,
      ]);
    }

    // 5. Top 10 Doctors by Amount Billed (Horizontal Bar)
    const sortedFinDocs = Array.from(docBilled.values()).sort(
      (a, b) => b.billed - a.billed || a.Doctor_Name.localeCompare(b.Doctor_Name)
    );
    const top10Fin = sortedFinDocs.slice(0, 10);

    setEmptyState("chartFinTopDoctors", empty);
    upsertChart("chartFinTopDoctors", {
      type: "bar",
      data: {
        labels: top10Fin.map((d) => d.Short_Name),
        datasets: [
          {
            label: "Amount Billed",
            data: top10Fin.map((d) => d.billed),
            backgroundColor: top10Fin.map((_, i) => (i === 0 ? tc.primary : tc.secondary)),
            borderRadius: 6,
            barPercentage: 0.72,
          },
        ],
      },
      options: {
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              title: (items) => {
                const d = top10Fin[items[0].dataIndex];
                return `#${items[0].dataIndex + 1} · ${d.Doctor_Name} (${d.Specialty})`;
              },
              label: (ctx) => {
                const d = top10Fin[ctx.dataIndex];
                const share = totalBilled ? (d.billed / totalBilled) * 100 : 0;
                const docAvg = d.visits ? d.billed / d.visits : 0;
                return [
                  `Billed: ${formatINR(d.billed)} (${share.toFixed(1)}% of total revenue)`,
                  `Avg per Visit: ${formatINR(docAvg)} across ${formatNum(d.visits)} visits`,
                ];
              },
            },
          },
        },
        scales: {
          x: {
            beginAtZero: true,
            grid: { color: tc.grid },
            ticks: { callback: (v) => formatINR(v), font: { size: 10.5 }, color: tc.tick },
          },
          y: { grid: { display: false }, ticks: { font: { size: 11 }, color: tc.tick } },
        },
      },
    });

    if (empty) {
      setChartInsights("chartFinTopDoctors", []);
    } else {
      const topDoc = top10Fin[0];
      const top3Rev = sortedFinDocs.slice(0, 3).reduce((s, d) => s + d.billed, 0);
      const top10Rev = top10Fin.reduce((s, d) => s + d.billed, 0);
      setChartInsights("chartFinTopDoctors", [
        `<strong>${escapeHtml(topDoc.Doctor_Name)}</strong> leads billing with <strong>${formatINR(topDoc.billed)}</strong> (<strong>${((topDoc.billed / totalBilled) * 100).toFixed(1)}%</strong> share).`,
        `Top 3 doctors generate <strong>${((top3Rev / totalBilled) * 100).toFixed(1)}%</strong> of revenue; Top 10 represent <strong>${((top10Rev / totalBilled) * 100).toFixed(1)}%</strong>.`,
        `Top biller averages <strong>${formatINR(topDoc.billed / topDoc.visits)}</strong> per visit across <strong>${formatNum(topDoc.visits)}</strong> visits.`,
      ]);
    }
  }

  function renderActiveDashboard() {
    if (!state.model) return;
    const filtered = getFilteredRecords();
    dom.recordCounter.textContent = `${formatNum(filtered.length)} / ${formatNum(state.model.records.length)} visits`;

    if (state.activeTab === "doctors") {
      renderDoctorDashboard(filtered);
    } else if (state.activeTab === "patients") {
      renderPatientDashboard(filtered);
    } else if (state.activeTab === "financial") {
      renderFinancialDashboard(filtered);
    }

    if (state.modalChartId && !dom.modal.classList.contains("hidden")) {
      refreshFullscreenModal(state.modalChartId);
    }
  }

  function updateNavIndicator() {
    const activeBtn = dom.navTabs.find((b) => b.dataset.tab === state.activeTab);
    if (!activeBtn || !dom.navIndicator) return;
    const left = activeBtn.offsetLeft;
    const width = activeBtn.offsetWidth;
    dom.navIndicator.style.width = `${width}px`;
    dom.navIndicator.style.transform = `translateX(${left}px)`;
  }

  function switchTab(tabName) {
    if (!dom.views[tabName]) return;
    state.activeTab = tabName;

    for (const btn of dom.navTabs) {
      const isCurrent = btn.dataset.tab === tabName;
      btn.classList.toggle("is-active", isCurrent);
      if (isCurrent) btn.setAttribute("aria-current", "page");
      else btn.removeAttribute("aria-current");
    }

    updateNavIndicator();

    for (const [name, el] of Object.entries(dom.views)) {
      const active = name === tabName;
      el.hidden = !active;
      el.classList.toggle("is-active", active);
    }

    renderActiveDashboard();
  }

  // Light / Dark Mode
  function applyTheme(theme, rerender = true) {
    state.theme = theme === "dark" ? "dark" : "light";
    dom.html.setAttribute("data-theme", state.theme);
    dom.themeToggle.setAttribute(
      "aria-label",
      state.theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
    );
    try {
      localStorage.setItem("medpulse-theme", state.theme);
    } catch (_) {
      // Ignore storage restrictions
    }
    if (rerender && state.model) {
      renderActiveDashboard();
    }
  }

  function initTheme() {
    let saved = null;
    try {
      saved = localStorage.getItem("medpulse-theme");
    } catch (_) {
      saved = null;
    }
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    applyTheme(saved || (prefersDark ? "dark" : "light"), false);
  }

  // Fullscreen Chart Modal
  function refreshFullscreenModal(chartId) {
    const card = document.querySelector(`.chart-card[data-chart-id="${chartId}"]`);
    const cfg = state.chartConfigs[chartId];
    if (!card || !cfg) return;

    const title = card.querySelector("h2")?.textContent || "Chart View";
    const tag = card.querySelector(".card-tag")?.textContent || "Expanded";
    dom.modalTitle.textContent = title;
    dom.modalTag.textContent = tag;

    const insights = state.insights[chartId] || [];
    dom.modalInsights.innerHTML = `
      <h3>Key Insights</h3>
      <ul>
        ${
          insights.length
            ? insights.map((item) => `<li>${item}</li>`).join("")
            : "<li>No records match the current filters.</li>"
        }
      </ul>`;

    if (state.modalChart) {
      state.modalChart.destroy();
    }
    const clonedConfig = {
      type: cfg.type,
      data: cfg.data,
      options: {
        ...cfg.options,
        onHover: undefined,
      },
    };
    state.modalChart = new Chart(dom.modalCanvas.getContext("2d"), clonedConfig);
  }

  function openChartModal(chartId) {
    if (!state.chartConfigs[chartId]) return;
    state.modalChartId = chartId;
    dom.modal.classList.remove("hidden");
    refreshFullscreenModal(chartId);
  }

  function closeChartModal() {
    dom.modal.classList.add("hidden");
    if (state.modalChart) {
      state.modalChart.destroy();
      state.modalChart = null;
    }
    state.modalChartId = null;
  }

  // Cursor Parallax for Dynamic Background
  function initCursorParallax() {
    if (!dom.bgStage || motionQuery.matches) return;
    let rafPending = false;
    let targetX = 50;
    let targetY = 30;
    let px = 0;
    let py = 0;

    window.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType !== "mouse" || motionQuery.matches) return;
        targetX = (e.clientX / window.innerWidth) * 100;
        targetY = (e.clientY / window.innerHeight) * 100;
        px = ((e.clientX / window.innerWidth) - 0.5) * -18;
        py = ((e.clientY / window.innerHeight) - 0.5) * -14;

        if (!rafPending) {
          rafPending = true;
          requestAnimationFrame(() => {
            dom.bgStage.style.setProperty("--mx", `${targetX.toFixed(1)}%`);
            dom.bgStage.style.setProperty("--my", `${targetY.toFixed(1)}%`);
            dom.bgStage.style.setProperty("--px", `${px.toFixed(1)}px`);
            dom.bgStage.style.setProperty("--py", `${py.toFixed(1)}px`);
            rafPending = false;
          });
        }
      },
      { passive: true }
    );
  }

  function bindChartCardInteractions() {
    const chartCards = Array.from(document.querySelectorAll(".chart-card"));

    for (const card of chartCards) {
      const chartId = card.dataset.chartId;
      const infoBtn = card.querySelector(".btn-insight-toggle");
      const expandBtn = card.querySelector(".btn-expand-chart");

      // Show Key Insights when hovering non-data areas of the chart card
      card.addEventListener("mousemove", (e) => {
        if (card.classList.contains("is-insights-pinned")) return;
        const chart = state.charts[chartId];
        const emptyOverlay = card.querySelector(".empty-overlay");
        const isEmpty = emptyOverlay && !emptyOverlay.classList.contains("hidden");
        const overActions = e.target.closest(".card-actions");

        if (isEmpty || overActions) {
          card.classList.remove("show-insights");
          return;
        }

        if (chart && e.target.tagName === "CANVAS") {
          const active = chart.getElementsAtEventForMode(e, "nearest", { intersect: true }, false);
          if (active.length > 0) {
            card.classList.remove("show-insights");
            return;
          }
        }
        card.classList.add("show-insights");
      });

      card.addEventListener("mouseleave", () => {
        if (!card.classList.contains("is-insights-pinned")) {
          card.classList.remove("show-insights");
        }
      });

      if (infoBtn) {
        infoBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          const willPin = !card.classList.contains("is-insights-pinned");
          card.classList.toggle("is-insights-pinned", willPin);
          card.classList.toggle("show-insights", willPin);
          infoBtn.classList.toggle("is-active", willPin);
          infoBtn.setAttribute("aria-expanded", String(willPin));
        });
      }

      if (expandBtn) {
        expandBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          openChartModal(chartId);
        });
      }
    }
  }

  function initializeWithData(rawDoctors, rawPatients, rawRecords) {
    const model = buildRelationalModel(rawDoctors, rawPatients, rawRecords);
    state.model = model;

    const v = model.validation;
    const issues = v.duplicateDoctors + v.duplicatePatients + v.duplicateRecords + v.orphanRecords + v.billingMismatches;
    dom.badge.classList.toggle("is-error", issues > 0);
    dom.badgeText.textContent =
      issues === 0
        ? `${formatNum(v.doctorCount)} Doctors · ${formatNum(v.patientCount)} Patients · ${formatNum(v.recordCount)} Visits`
        : `Loaded with ${issues} integrity warnings`;
    dom.badge.title =
      `Verified relationships: ${v.recordCount} visits linked to ${v.patientCount} patients & ${v.doctorCount} doctors. ` +
      `Duplicates: ${v.duplicateRecords}, Orphans: ${v.orphanRecords}, Billing mismatches: ${v.billingMismatches}.`;

    dom.errorBanner.classList.add("hidden");
    populateFilterControls(model);
    renderActiveDashboard();
    updateNavIndicator();

    setTimeout(() => {
      dom.loader?.classList.add("is-done");
    }, motionQuery.matches ? 0 : 180);
  }

  function bindEvents() {
    for (const btn of dom.navTabs) {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    }

    window.addEventListener("resize", updateNavIndicator);

    dom.themeToggle.addEventListener("click", () => {
      applyTheme(state.theme === "dark" ? "light" : "dark", true);
    });

    dom.startDate.addEventListener("change", () => {
      state.filters.startDate = dom.startDate.value;
      if (state.filters.endDate && state.filters.startDate > state.filters.endDate) {
        state.filters.endDate = state.filters.startDate;
        dom.endDate.value = state.filters.endDate;
      }
      renderActiveDashboard();
    });

    dom.endDate.addEventListener("change", () => {
      state.filters.endDate = dom.endDate.value;
      if (state.filters.startDate && state.filters.endDate < state.filters.startDate) {
        state.filters.startDate = state.filters.endDate;
        dom.startDate.value = state.filters.startDate;
      }
      renderActiveDashboard();
    });

    dom.specialty.addEventListener("change", () => {
      state.filters.specialty = dom.specialty.value;
      syncDoctorOptions();
      renderActiveDashboard();
    });

    dom.doctor.addEventListener("change", () => {
      state.filters.doctorId = dom.doctor.value;
      renderActiveDashboard();
    });

    dom.city.addEventListener("change", () => {
      state.filters.city = dom.city.value;
      renderActiveDashboard();
    });

    dom.resetBtn.addEventListener("click", () => resetFilters(true));

    document.addEventListener("click", (e) => {
      if (e.target.classList.contains("btn-empty-reset")) {
        resetFilters(true);
      }
    });

    dom.doctorSearch.addEventListener("input", () => {
      state.tableSearch = dom.doctorSearch.value;
      if (state.activeTab === "doctors") renderActiveDashboard();
    });

    for (const th of dom.doctorTableHeaders) {
      th.addEventListener("click", () => {
        const key = th.dataset.sort;
        if (state.tableSort.key === key) {
          state.tableSort.dir = state.tableSort.dir === "asc" ? "desc" : "asc";
        } else {
          state.tableSort.key = key;
          state.tableSort.dir = key === "Doctor_Name" || key === "Specialty" ? "asc" : "desc";
        }
        if (state.activeTab === "doctors") renderActiveDashboard();
      });
    }

    dom.modalCloseBtn.addEventListener("click", closeChartModal);
    dom.modalBackdrop.addEventListener("click", closeChartModal);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !dom.modal.classList.contains("hidden")) {
        closeChartModal();
      }
    });

    dom.manualFileInput.addEventListener("change", async (e) => {
      const files = Array.from(e.target.files || []);
      if (!files.length) return;
      try {
        let doctors = null;
        let patients = null;
        let records = null;
        for (const file of files) {
          const parsed = JSON.parse(await file.text());
          const lower = file.name.toLowerCase();
          if (lower.includes("doctor")) doctors = parsed;
          else if (lower.includes("patient")) patients = parsed;
          else if (lower.includes("record")) records = parsed;
        }
        if (!doctors || !patients || !records) {
          throw new Error("Please select all three files: Doctors, Patients, and Record.");
        }
        initializeWithData(doctors, patients, records);
      } catch (err) {
        dom.errorTitle.textContent = "Could not parse selected files";
        dom.errorMessage.textContent = err.message;
      }
    });

    bindChartCardInteractions();
    initCursorParallax();
  }

  async function bootstrap() {
    cacheDom();
    initTheme();
    bindEvents();
    updateNavIndicator();

    if (window.Chart) {
      Chart.defaults.font.family = '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    }

    try {
      const [doctors, patients, records] = await Promise.all([
        fetchDataset("./data/Doctors.json", "./Doctors.json"),
        fetchDataset("./data/Patients.json", "./Patients.json"),
        fetchDataset("./data/Record.json", "./Record.json"),
      ]);
      initializeWithData(doctors, patients, records);
    } catch (err) {
      dom.badge.classList.add("is-error");
      dom.badgeText.textContent = "Data load blocked — select JSON files";
      dom.errorBanner.classList.remove("hidden");
      dom.loader?.classList.add("is-done");
      console.error("Failed to load healthcare datasets:", err);
    }
  }

  document.addEventListener("DOMContentLoaded", bootstrap);
})();
