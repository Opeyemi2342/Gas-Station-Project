document.addEventListener("DOMContentLoaded", () => {

    // ==========================================
    // 0. PROFILE MODAL & MENISCUS NAV
    // ==========================================
    const profileBtn = document.getElementById("profile-nav-btn");
    const profileModal = document.getElementById("profile-modal");
    const closeProfileModal = document.getElementById("close-profile-modal");
    const closeProfileModalBtn = document.getElementById("close-profile-modal-btn");
    const clearDataBtn = document.getElementById("clear-data-btn");

    function openProfileModal() {
        if (!profileModal) return;
        const wallet = Number(localStorage.getItem("fuelless_wallet_balance") || 0);
        const totalFuel = Number(localStorage.getItem("fuelless_total_litres") || 0);
        const walletDisplay = document.getElementById("profile-wallet-display");
        const fuelDisplay = document.getElementById("profile-fuel-display");
        if (walletDisplay) {
            walletDisplay.textContent = "₦" + wallet.toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        }
        if (fuelDisplay) fuelDisplay.textContent = totalFuel.toFixed(1) + " L";
        profileModal.classList.remove("hidden");
        profileModal.classList.add("flex");
        document.body.style.overflow = "hidden";
    }

    function closeProfile() {
        if (!profileModal) return;
        profileModal.classList.add("hidden");
        profileModal.classList.remove("flex");
        document.body.style.overflow = "";
    }

    profileBtn?.addEventListener("click", (e) => { e.preventDefault(); openProfileModal(); });
    closeProfileModal?.addEventListener("click", closeProfile);
    closeProfileModalBtn?.addEventListener("click", closeProfile);
    clearDataBtn?.addEventListener("click", () => {
        if (confirm("Are you sure you want to reset your local app data?")) {
            localStorage.clear();
            location.reload();
        }
    });

    const nav = document.getElementById("meniscus-nav");
    const bead = document.getElementById("meniscus-bead");
    const cutout = document.getElementById("meniscus-cutout");
    const beadIcon = document.getElementById("meniscus-bead-icon");
    const mainContent = document.getElementById("main-content");

    if (nav && bead && cutout && beadIcon) {
        const items = Array.from(nav.querySelectorAll(".meniscus-item"));
        let activeIndex = 3;
        let isDragging = false;

        function getCenterXForIndex(index) {
            const item = items[index];
            if (!item) return 0;
            const navRect = nav.getBoundingClientRect();
            const itemRect = item.getBoundingClientRect();
            return (itemRect.left - navRect.left + itemRect.width / 2) - 38;
        }

        function setBeadPosition(x, scale = 1) {
            const navRect = nav.getBoundingClientRect();
            const clampedX = Math.max(4, Math.min(Math.max(4, navRect.width - 80), x));
            nav.style.setProperty("--bead-x", `${clampedX}px`);
            nav.style.setProperty("--bead-scale", `${scale}`);
        }

        function navigateSmoothly(href) {
            if (!href || href === "#") return;
            mainContent?.classList.add("page-transition-out");
            setTimeout(() => { window.location.href = href; }, 180);
        }

        function selectTab(index, { navigate = false } = {}) {
            activeIndex = Math.max(0, Math.min(items.length - 1, index));
            const targetItem = items[activeIndex];
            if (!targetItem) return;
            items.forEach((el, idx) => el.classList.toggle("is-active", idx === activeIndex));
            beadIcon.className = `fa-solid ${targetItem.dataset.icon || "fa-receipt"} text-base`;
            nav.style.setProperty("--bead-color", targetItem.dataset.color || "#4ade80");
            nav.style.setProperty("--bead-glow", targetItem.dataset.glow || "rgba(74,222,128,.45)");
            setBeadPosition(getCenterXForIndex(activeIndex), 1);
            const href = targetItem.getAttribute("href");
            if (!href || href === "#") {
                if (targetItem.id === "profile-nav-btn") openProfileModal();
                return;
            }
            if (navigate) navigateSmoothly(href);
        }

        bead.classList.add("dragging");
        cutout.classList.add("dragging");
        selectTab(3);
        requestAnimationFrame(() => {
            bead.classList.remove("dragging");
            cutout.classList.remove("dragging");
        });

        items.forEach((item, idx) => {
            item.addEventListener("click", (e) => {
                const href = item.getAttribute("href");
                e.preventDefault();
                if (!href || href === "#") return selectTab(idx);
                selectTab(idx, { navigate: true });
            });
        });

        function onPointerMove(e) {
            if (!isDragging) return;
            const navRect = nav.getBoundingClientRect();
            setBeadPosition(e.clientX - navRect.left - 38, 1.12);
        }

        function onPointerUp(e) {
            if (!isDragging) return;
            isDragging = false;
            bead.classList.remove("dragging");
            cutout.classList.remove("dragging");
            window.removeEventListener("pointermove", onPointerMove);
            window.removeEventListener("pointerup", onPointerUp);
            const navRect = nav.getBoundingClientRect();
            const nearestIdx = items.reduce((best, _, idx) => {
                const d = Math.abs(getCenterXForIndex(idx) - (e.clientX - navRect.left - 38));
                return d < best.d ? { idx, d } : best;
            }, { idx: activeIndex, d: Infinity }).idx;
            selectTab(nearestIdx, { navigate: nearestIdx !== activeIndex });
        }

        bead.addEventListener("pointerdown", (e) => {
            e.preventDefault();
            isDragging = true;
            bead.classList.add("dragging");
            cutout.classList.add("dragging");
            window.addEventListener("pointermove", onPointerMove);
            window.addEventListener("pointerup", onPointerUp);
        });

        window.addEventListener("resize", () => setBeadPosition(getCenterXForIndex(activeIndex), 1));
    }

    // ==========================================
    // 1. LOAD PURCHASE & STATION LOGO HELPER
    // ==========================================
    let storedPurchases = [];
    try {
        const parsed = JSON.parse(localStorage.getItem("fuelless_purchases") || "[]");
        if (Array.isArray(parsed)) storedPurchases = parsed;
    } catch (err) {
        console.error("Could not read purchase records:", err);
    }

    const activePurchaseContainer = document.getElementById("active-purchase-container");
    const noPurchasesContainer = document.getElementById("no-purchases-container");
    if (!storedPurchases.length) {
        activePurchaseContainer?.classList.add("hidden");
        noPurchasesContainer?.classList.remove("hidden");
        return;
    }
    activePurchaseContainer?.classList.remove("hidden");
    noPurchasesContainer?.classList.add("hidden");

    const activePassData = storedPurchases[0];

    const BRAND_LOGOS = [
        { match: ["total", "totalenergies"], file: "totalenergies.png", pill: "bg-red-600 text-white", label: "TOT" },
        { match: ["nnpc"], file: "nnpc.png", pill: "bg-emerald-700 text-white", label: "NNPC" },
        { match: ["conoil"], file: "conoil.png", pill: "bg-amber-600 text-white", label: "CON" },
        { match: ["mrs"], file: "mrs.png", pill: "bg-blue-700 text-white", label: "MRS" },
        { match: ["forte", "ardova", "ap"], file: "forte.jpeg", pill: "bg-rose-700 text-white", label: "AP" },
        { match: ["mobil", "exxon"], file: "mobil.png", pill: "bg-sky-700 text-white", label: "MOB" },
        { match: ["nipco"], file: "nipco.png", pill: "bg-yellow-600 text-white", label: "NIP" },
        { match: ["rainoil"], file: "rainoil.png", pill: "bg-teal-700 text-white", label: "RAIN" },
        { match: ["petrocam"], file: "petrocam.png", pill: "bg-emerald-800 text-white", label: "PET" },
        { match: ["oando"], file: "oando.png", pill: "bg-purple-700 text-white", label: "OAN" }
    ];

    function buildStationLogoHtml(stationName, sizeClass = "w-12 h-12") {
        const lower = (stationName || "").toLowerCase();
        const found = BRAND_LOGOS.find(b => b.match.some(k => lower.includes(k)));
        if (!found) {
            return `
                <div class="${sizeClass} rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
                    <i class="fa-solid fa-gas-pump text-base"></i>
                </div>
            `;
        }
        return `
            <div class="relative ${sizeClass} shrink-0">
                <img src="./assets/logos/${found.file}" alt="${stationName}"
                    onerror="this.classList.add('hidden'); this.nextElementSibling.classList.remove('hidden');"
                    class="${sizeClass} rounded-xl object-contain bg-white border border-gray-200 p-1">
                <div class="hidden ${sizeClass} rounded-xl ${found.pill} font-extrabold flex items-center justify-center text-[10px]">
                    ${found.label}
                </div>
            </div>
        `;
    }

    // ==========================================
    // 2. RENDER PASS & QR CODE
    // ==========================================
    const stationLogoEl = document.getElementById("pass-station-logo");
    const stationNameEl = document.getElementById("pass-station-name");
    const stationAddressEl = document.getElementById("pass-station-address");
    const litresEl = document.getElementById("pass-litres");
    const amountEl = document.getElementById("pass-amount");
    const passCodeEl = document.getElementById("pass-code-text");
    const validityDateEl = document.getElementById("validity-date-text");
    const countdownEl = document.getElementById("countdown-timer");
    const qrContainer = document.getElementById("qrcode");

    const passCode = activePassData.passCode || "FL-2682-7K9P";
    const stationName = activePassData.station || "Fuel Station";
    const stationAddress = activePassData.address || "Address unavailable";
    const litres = Number(activePassData.litres) || 0;
    const totalPaid = Number(activePassData.totalPaid) || 0;

    if (stationLogoEl) stationLogoEl.innerHTML = buildStationLogoHtml(stationName, "w-12 h-12");
    if (stationNameEl) stationNameEl.textContent = stationName;
    if (stationAddressEl) stationAddressEl.textContent = stationAddress;
    if (litresEl) litresEl.textContent = litres.toFixed(1) + " L";
    if (amountEl) amountEl.textContent = "₦" + totalPaid.toLocaleString("en-NG");
    if (passCodeEl) passCodeEl.textContent = passCode;

    const qrString = `FUELESS-PASS:${passCode}|${stationName}|${litres.toFixed(1)}L`;
    if (qrContainer) {
        qrContainer.innerHTML = "";
        if (typeof window.QRCode !== "undefined") {
            new window.QRCode(qrContainer, {
                text: qrString,
                width: 160,
                height: 160,
                colorDark: "#073621",
                colorLight: "#ffffff",
                correctLevel: window.QRCode.CorrectLevel.H
            });
        }
    }

    const ONE_DAY = 24 * 60 * 60 * 1000;
    let expiresAt = Number(activePassData.expiresAt);
    if (!Number.isFinite(expiresAt) || expiresAt <= 0) {
        const purchasedAt = Number(activePassData.purchasedAt) || Date.now();
        expiresAt = purchasedAt + ONE_DAY;
        activePassData.purchasedAt = purchasedAt;
        activePassData.expiresAt = expiresAt;
        localStorage.setItem("fuelless_purchases", JSON.stringify(storedPurchases));
    }

    function formatExpiryDate(ts) {
        return new Date(ts).toLocaleString("en-NG", {
            weekday: "long", month: "short", day: "numeric", year: "numeric",
            hour: "numeric", minute: "2-digit", hour12: true
        });
    }
    if (validityDateEl) validityDateEl.textContent = formatExpiryDate(expiresAt);

    let countdownInterval = null;
    let isExpired = false;

    function updateCountdown() {
        const remaining = expiresAt - Date.now();
        if (remaining <= 0) {
            isExpired = true;
            if (countdownInterval) clearInterval(countdownInterval);
            if (countdownEl) {
                countdownEl.textContent = "EXPIRED";
                countdownEl.className = "text-xs font-bold text-red-700 bg-red-100 px-3 py-1 rounded-full";
            }
            return;
        }
        const totalSec = Math.floor(remaining / 1000);
        const h = String(Math.floor(totalSec / 3600)).padStart(2, "0");
        const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
        const s = String(totalSec % 60).padStart(2, "0");
        if (countdownEl) countdownEl.textContent = `${h}:${m}:${s} left`;
    }
    updateCountdown();
    if (!isExpired) countdownInterval = setInterval(updateCountdown, 1000);

    document.getElementById("test-scan-btn")?.addEventListener("click", (e) => {
        e.preventDefault();
        alert(
            Date.now() >= expiresAt
                ? `THIS FUEL PASS HAS EXPIRED.\nPass Code: ${passCode}`
                : `[Attendant Scanner Simulation]\nPass Code: ${passCode}\nStation: ${stationName}\nLitres: ${litres.toFixed(1)} L\nStatus: VERIFIED`
        );
    });

    // ==========================================
    // 3. THERMAL RECEIPT MODAL & EXACT EXPORT
    // ==========================================
    const exportModal = document.getElementById("export-modal");
    const exportCard = document.getElementById("export-card");
    const receiptPaidStamp = document.getElementById("receipt-paid-stamp");
    const receiptPrintingStatus = document.getElementById("receipt-printing-status");
    const exportStationLogo = document.getElementById("export-station-logo");
    const exportStationName = document.getElementById("export-station-name");
    const exportStationAddress = document.getElementById("export-station-address");
    const exportPassCode = document.getElementById("export-pass-code");
    const exportLitres = document.getElementById("export-litres");
    const exportAmount = document.getElementById("export-amount");
    const exportValidity = document.getElementById("export-validity");
    const exportQrContainer = document.getElementById("export-qrcode");
    const printReceiptAgainBtn = document.getElementById("print-receipt-again-btn");
    const saveReceiptPdfBtn = document.getElementById("save-receipt-pdf-btn");
    const closeExportModalBtn = document.getElementById("close-export-modal-btn");

    let receiptStampTimer = null;
    let receiptIsSaving = false;

    function setReceiptStatus(msg) {
        if (receiptPrintingStatus) receiptPrintingStatus.textContent = msg;
    }

    function populateReceiptModal() {
        if (exportStationLogo) exportStationLogo.innerHTML = buildStationLogoHtml(stationName, "w-9 h-9");
        if (exportStationName) exportStationName.textContent = stationName;
        if (exportStationAddress) exportStationAddress.textContent = stationAddress;
        if (exportPassCode) exportPassCode.textContent = passCode;
        if (exportLitres) exportLitres.textContent = `${litres.toFixed(1)} L`;
        if (exportAmount) exportAmount.textContent = `₦${totalPaid.toLocaleString("en-NG")}`;
        if (exportValidity) exportValidity.textContent = formatExpiryDate(expiresAt);

        if (exportQrContainer) {
            exportQrContainer.innerHTML = "";
            if (typeof window.QRCode !== "undefined") {
                new window.QRCode(exportQrContainer, {
                    text: qrString,
                    width: 120,
                    height: 120,
                    colorDark: "#073621",
                    colorLight: "#ffffff",
                    correctLevel: window.QRCode.CorrectLevel.H
                });
            }
        }
    }

    function playReceiptAnimation() {
        if (!exportModal || !exportCard || !receiptPaidStamp) return;
        clearTimeout(receiptStampTimer);
        exportCard.classList.remove("is-printing");
        receiptPaidStamp.classList.remove("is-stamped");
        exportModal.classList.remove("hidden");
        exportModal.classList.add("flex");
        document.body.style.overflow = "hidden";
        setReceiptStatus("Printing your fuel pass...");
        void exportCard.offsetWidth;
        requestAnimationFrame(() => exportCard.classList.add("is-printing"));
        receiptStampTimer = setTimeout(() => {
            receiptPaidStamp.classList.add("is-stamped");
            setReceiptStatus(isExpired ? "Receipt printed — pass expired" : "Receipt verified & ready to save");
        }, 900);
    }

    async function prepareReceiptForExport() {
        if (!exportCard) throw new Error("Receipt element missing.");
        clearTimeout(receiptStampTimer);
        exportCard.classList.add("is-printing");
        receiptPaidStamp?.classList.add("is-stamped");
        exportCard.style.opacity = "1";
        exportCard.style.transform = "none";
        exportCard.querySelectorAll(".receipt-row").forEach(row => {
            row.style.opacity = "1";
            row.style.transform = "none";
        });
        if (receiptPaidStamp) {
            receiptPaidStamp.style.opacity = "1";
            receiptPaidStamp.style.transform = "rotate(-14deg)";
        }

        const imgs = Array.from(exportCard.querySelectorAll("img"));
        await Promise.all(imgs.map(img => img.complete ? Promise.resolve() : new Promise(res => {
            img.onload = res;
            img.onerror = res;
        })));
    }

    function getSafeReceiptFilename(ext) {
        return `Fuelless-Receipt-${String(passCode).replace(/[^a-z0-9_-]/gi, "-")}.${ext}`;
    }

    function cloneConfig(clonedDoc) {
        const clonedReceipt = clonedDoc.getElementById("export-card");
        if (clonedReceipt) {
            clonedReceipt.style.opacity = "1";
            clonedReceipt.style.transform = "none";
            clonedReceipt.style.animation = "none";
            clonedReceipt.style.boxShadow = "none";
        }
        clonedDoc.querySelectorAll("#export-card .receipt-row").forEach(row => {
            row.style.opacity = "1";
            row.style.transform = "none";
            row.style.animation = "none";
        });
        const clonedStamp = clonedDoc.getElementById("receipt-paid-stamp");
        if (clonedStamp) {
            clonedStamp.style.opacity = "1";
            clonedStamp.style.transform = "rotate(-14deg)";
            clonedStamp.style.animation = "none";
        }
    }

    async function captureReceiptCanvas() {
        const opts = {
            backgroundColor: "#ffffff",
            scale: Math.max(2.5, window.devicePixelRatio || 1),
            useCORS: true,
            allowTaint: false,
            logging: false,
            scrollX: 0,
            scrollY: 0,
            onclone: cloneConfig
        };

        try {
            return await window.html2canvas(exportCard, opts);
        } catch (e) {
            console.warn("Receipt capture with logo failed, retrying without logo:", e);
            const logoEl = document.getElementById("export-station-logo");
            if (logoEl) logoEl.style.display = "none";
            try {
                return await window.html2canvas(exportCard, opts);
            } finally {
                if (logoEl) logoEl.style.display = "";
            }
        }
    }

    async function captureReceiptImage() {
        if (!exportCard || !printReceiptAgainBtn || receiptIsSaving) return;
        receiptIsSaving = true;
        const origHtml = printReceiptAgainBtn.innerHTML;
        printReceiptAgainBtn.disabled = true;
        printReceiptAgainBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i><span>Saving...</span>`;

        try {
            await prepareReceiptForExport();
            setReceiptStatus("Saving receipt PNG...");

            if (typeof window.html2canvas !== "function") {
                throw new Error("Image export library failed to load.");
            }

            const canvas = await captureReceiptCanvas();
            if (!canvas) throw new Error("No canvas generated");

            const link = document.createElement("a");
            link.download = getSafeReceiptFilename("png");
            link.href = canvas.toDataURL("image/png");
            document.body.appendChild(link);
            link.click();
            link.remove();

            setReceiptStatus("Receipt image saved!");
            printReceiptAgainBtn.innerHTML = `<i class="fa-solid fa-check"></i><span>Saved!</span>`;
            setTimeout(() => { if (printReceiptAgainBtn) printReceiptAgainBtn.innerHTML = origHtml; }, 2000);
        } catch (err) {
            console.error("Image export error:", err);
            setReceiptStatus("Could not save image. Check Console (F12) for details.");
            printReceiptAgainBtn.innerHTML = origHtml;
        } finally {
            printReceiptAgainBtn.disabled = false;
            receiptIsSaving = false;
        }
    }

    async function saveReceiptAsPDF() {
        if (!exportCard || !saveReceiptPdfBtn || receiptIsSaving) return;
        receiptIsSaving = true;
        const origHtml = saveReceiptPdfBtn.innerHTML;
        saveReceiptPdfBtn.disabled = true;
        if (printReceiptAgainBtn) printReceiptAgainBtn.disabled = true;
        saveReceiptPdfBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i><span>Saving...</span>`;

        try {
            await prepareReceiptForExport();
            setReceiptStatus("Generating exact receipt PDF...");

            if (typeof window.html2canvas !== "function") {
                window.print();
                return;
            }

            const canvas = await captureReceiptCanvas();
            if (!canvas) throw new Error("No canvas generated");

            const imgData = canvas.toDataURL("image/jpeg", 0.98);
            const JsPDFCtor = window.jspdf?.jsPDF || window.html2pdf?.jsPDF;

            if (typeof JsPDFCtor === "function") {
                const widthMm = 90;
                const heightMm = (canvas.height / canvas.width) * widthMm;
                const pdf = new JsPDFCtor({
                    unit: "mm",
                    format: [widthMm, heightMm],
                    orientation: "portrait",
                    compress: true
                });
                pdf.addImage(imgData, "JPEG", 0, 0, widthMm, heightMm, undefined, "FAST");
                pdf.save(getSafeReceiptFilename("pdf"));
            } else if (typeof window.html2pdf === "function") {
                const hMm = Math.max(140, Math.ceil((canvas.height / canvas.width) * 90));
                await window.html2pdf().set({
                    margin: 0,
                    filename: getSafeReceiptFilename("pdf"),
                    image: { type: "jpeg", quality: 0.98 },
                    jsPDF: { unit: "mm", format: [90, hMm], orientation: "portrait", compress: true }
                }).fromImg(imgData).save();
            } else {
                window.print();
            }

            setReceiptStatus("Receipt PDF saved!");
            saveReceiptPdfBtn.innerHTML = `<i class="fa-solid fa-check"></i><span>Saved!</span>`;
            setTimeout(() => { if (saveReceiptPdfBtn) saveReceiptPdfBtn.innerHTML = origHtml; }, 2000);
        } catch (err) {
            console.error("PDF export error:", err);
            setReceiptStatus("Opening print dialog as PDF fallback...");
            window.print();
            saveReceiptPdfBtn.innerHTML = origHtml;
        } finally {
            saveReceiptPdfBtn.disabled = false;
            if (printReceiptAgainBtn) printReceiptAgainBtn.disabled = false;
            receiptIsSaving = false;
        }
    }

    document.getElementById("download-receipt-btn")?.addEventListener("click", (e) => {
        e.preventDefault();
        updateCountdown();
        populateReceiptModal();
        playReceiptAnimation();
    });

    printReceiptAgainBtn?.addEventListener("click", captureReceiptImage);
    saveReceiptPdfBtn?.addEventListener("click", saveReceiptAsPDF);

    function closeExportModal() {
        if (!exportModal || receiptIsSaving) return;
        clearTimeout(receiptStampTimer);
        exportCard?.classList.remove("is-printing");
        receiptPaidStamp?.classList.remove("is-stamped");
        exportModal.classList.add("hidden");
        exportModal.classList.remove("flex");
        document.body.style.overflow = "";
    }

    closeExportModalBtn?.addEventListener("click", closeExportModal);
    exportModal?.addEventListener("click", (e) => { if (e.target === exportModal) closeExportModal(); });
    document.addEventListener("keydown", (e) => {
        if (e.key !== "Escape") return;
        if (exportModal && !exportModal.classList.contains("hidden")) closeExportModal();
        else if (profileModal && !profileModal.classList.contains("hidden")) closeProfile();
    });
});