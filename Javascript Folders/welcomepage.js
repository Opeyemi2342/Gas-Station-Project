document.addEventListener('DOMContentLoaded', () => {

    // ==========================================
    // 0. LOAD USER PROFILE & INITIAL STATE
    // ==========================================
    const currentUserData = localStorage.getItem('fuelless_current_user');
    let userEmail = "default_user";

    if (currentUserData) {
        const user = JSON.parse(currentUserData);
        userEmail = user.email ? user.email.toLowerCase() : "default_user";

        const welcomeHeading = document.querySelector('header p.uppercase');
        const sidebarUserName = document.querySelector('aside h5');
        const sidebarUserEmail = document.querySelector('aside p.text-gray-400');
        const sidebarAvatar = document.querySelector('aside div.bg-amber-200');
        const nameToDisplay = user.fullName || "User";

        if (welcomeHeading) welcomeHeading.textContent = `WELCOME BACK, ${nameToDisplay.toUpperCase()}`;
        if (sidebarUserName) sidebarUserName.textContent = user.fullName;
        if (sidebarUserEmail && user.email) sidebarUserEmail.textContent = user.email;
        if (sidebarAvatar && user.fullName) {
            sidebarAvatar.textContent = user.fullName
                .split(' ')
                .map(n => n[0])
                .join('')
                .toUpperCase()
                .slice(0, 2);
        }
    }

    const storageKey = `fuelless_account_${userEmail}`;
    let accountData = JSON.parse(localStorage.getItem(storageKey)) || {
        balance: 0.00,
        activePass: null,
        timeSavedMinutes: 0,
        totalFuelBought: 0.0,
        purchases: []
    };

    const globalWalletBalance = localStorage.getItem('fuelless_wallet_balance');
    if (globalWalletBalance !== null) {
        accountData.balance = parseFloat(globalWalletBalance);
    } else {
        localStorage.setItem('fuelless_wallet_balance', accountData.balance);
    }

    const storedPurchases = JSON.parse(localStorage.getItem('fuelless_purchases')) || [];
    const computedTotalLitres = storedPurchases.reduce((sum, p) => sum + (parseFloat(p.litres) || 0), 0);
    localStorage.setItem('fuelless_total_litres', computedTotalLitres.toFixed(1));

    const totalPurchasesCount = storedPurchases.length;
    const computedTimeSavedMins = totalPurchasesCount * 30;

    // ==========================================
    // 1. NOTIFICATIONS
    // ==========================================
    const bellBtn = document.getElementById("bell-btn");
    const notifBadge = document.getElementById("notif-badge");
    const notifDropdown = document.getElementById("notif-dropdown");

    let notifications = JSON.parse(localStorage.getItem("fuelless_notifications") || "[]");
    if (notifications.length === 0) {
        notifications = [
            { id: 1, title: "Welcome to Fuelless", desc: "Account successfully initialized for Nigeria.", time: "Just now", read: false },
            { id: 2, title: "Wide-Range GPS Active", desc: "Scanning closest fueling stations first.", time: "1h ago", read: false },
            { id: 3, title: "Security Token", desc: "Wallet encryption active and verified.", time: "2h ago", read: false }
        ];
        localStorage.setItem("fuelless_notifications", JSON.stringify(notifications));
    }

    if (storedPurchases.length > 0) {
        const latestPurchase = storedPurchases[0];
        const notifIdTag = `purchase_${latestPurchase.passCode}`;
        if (!notifications.some(n => n.tag === notifIdTag)) {
            notifications.unshift({
                id: Date.now(),
                tag: notifIdTag,
                title: "Fuel Pass Generated ⚡",
                desc: `Purchased ${latestPurchase.litres}L PMS from ${latestPurchase.station}.`,
                time: "Just now",
                read: false
            });
            localStorage.setItem("fuelless_notifications", JSON.stringify(notifications));
        }
    }

    function updateNotificationUI() {
        const unreadCount = notifications.filter(n => !n.read).length;
        if (!notifBadge) return;
        if (unreadCount > 0) {
            notifBadge.style.display = "flex";
            notifBadge.textContent = unreadCount > 9 ? "9+" : unreadCount;
        } else {
            notifBadge.style.display = "none";
        }
    }
    updateNotificationUI();

    function renderNotificationItems() {
        const listContainer = document.getElementById("notif-list");
        if (!listContainer) return;
        listContainer.innerHTML = notifications.length
            ? notifications.map(n => `
                <div class="p-4 text-xs transition hover:bg-gray-50 ${n.read ? 'opacity-70' : 'bg-emerald-50/40 font-semibold'}">
                    <div class="flex justify-between items-start mb-1">
                        <span class="text-gray-900 font-bold">${n.title}</span>
                        <span class="text-[9px] text-gray-400">${n.time}</span>
                    </div>
                    <p class="text-gray-600 font-normal leading-relaxed">${n.desc}</p>
                </div>
            `).join('')
            : `<div class="p-6 text-center text-xs text-gray-400">No notifications yet.</div>`;
    }

    bellBtn?.addEventListener("click", (e) => {
        e.stopPropagation();
        renderNotificationItems();
        notifDropdown?.classList.toggle("hidden");
    });

    document.addEventListener("click", (e) => {
        if (notifDropdown && !notifDropdown.contains(e.target) && !bellBtn?.contains(e.target)) {
            notifDropdown.classList.add("hidden");
        }
    });

    document.getElementById("mark-all-read")?.addEventListener("click", () => {
        notifications.forEach(n => (n.read = true));
        localStorage.setItem("fuelless_notifications", JSON.stringify(notifications));
        updateNotificationUI();
        renderNotificationItems();
    });

    // ==========================================
    // 2. ACCOUNT STATS, PASS & RECENT PURCHASES
    // ==========================================
    const walletBalanceEl = document.getElementById('wallet-balance');
    function slotMachineRollBalance(targetVal, duration = 800) {
        if (!walletBalanceEl) return;
        if (targetVal === 0) {
            walletBalanceEl.textContent = "₦0.00";
            return;
        }
        const startTime = performance.now();
        function rollStep(now) {
            const progress = Math.min((now - startTime) / duration, 1);
            if (progress < 1) {
                const scramble = Math.floor(Math.random() * 90000 + 1000) + Math.random();
                walletBalanceEl.textContent = `₦${scramble.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
                requestAnimationFrame(rollStep);
            } else {
                walletBalanceEl.textContent = `₦${targetVal.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
            }
        }
        requestAnimationFrame(rollStep);
    }
    slotMachineRollBalance(accountData.balance, 800);

    const activePassCardWidget = document.getElementById('active-pass-widget-container');
    if (activePassCardWidget && storedPurchases.length > 0) {
        const latest = storedPurchases[0];
        const expiryTime = Number(latest.expiresAt) || (Date.now() + 86400000);
        if (Date.now() < expiryTime) {
            activePassCardWidget.className = "bg-gradient-to-br from-[#145337] to-[#09482d] text-white p-5 rounded-2xl shadow-sm flex flex-col justify-between min-h-44 relative overflow-hidden";
            activePassCardWidget.innerHTML = `
                <div class="flex items-center justify-between text-xs">
                    <div class="flex items-center space-x-1.5">
                        <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                        <span class="font-bold text-emerald-200 uppercase tracking-wider text-[10px]">Active Fuel Pass</span>
                    </div>
                    <a href="./mypurchase.html" class="text-lime-300 font-semibold hover:underline text-[11px]">View pass &rarr;</a>
                </div>
                <div class="py-1">
                    <div class="flex items-baseline space-x-1 mb-0.5">
                        <span class="text-2xl font-bold text-white">${latest.litres}</span>
                        <span class="text-[10px] text-emerald-300 font-medium">LITRES</span>
                    </div>
                    <p class="text-[11px] text-emerald-100 mb-2 truncate">📍 ${latest.station}</p>
                    <span class="inline-block bg-emerald-800/80 text-yellow-300 font-mono text-[10px] px-2 py-0.5 rounded border border-emerald-700">Code: ${latest.passCode || 'FL-PASS'}</span>
                </div>
                <div></div>
            `;
        }
    }

    const timeSavedDisplay = document.getElementById('time-saved-display');
    if (timeSavedDisplay) {
        const hours = Math.floor(computedTimeSavedMins / 60);
        const mins = computedTimeSavedMins % 60;
        timeSavedDisplay.textContent = `${hours}h ${mins}m`;
        const subText = timeSavedDisplay.closest('.bg-white')?.querySelector('p.text-\\[11px\\]');
        if (subText) subText.textContent = `across ${totalPurchasesCount} purchase${totalPurchasesCount === 1 ? '' : 's'}`;
    }

    const totalFuelDisplay = document.getElementById('total-fuel-bought-display');
    if (totalFuelDisplay) totalFuelDisplay.textContent = `${computedTotalLitres.toFixed(1)} L`;

    function renderRecentPurchasesWidget() {
        const containerBox = document.getElementById('recent-purchases-box');
        if (!containerBox || storedPurchases.length === 0) return;

        const recentSlice = storedPurchases.slice(0, 2);
        containerBox.className = "w-full bg-white p-2 rounded-2xl border border-gray-100 shadow-sm";
        containerBox.innerHTML = `<div class="w-full space-y-2.5 p-2">` + recentSlice.map(p => `
            <div class="p-3 bg-gray-50 rounded-xl border border-gray-100 flex items-center justify-between text-xs">
                <div class="flex items-center gap-3 min-w-0">
                    <div class="w-8 h-8 rounded-lg bg-emerald-100 text-[#145337] flex items-center justify-center shrink-0">
                        <i class="fa-solid fa-gas-pump text-sm"></i>
                    </div>
                    <div class="min-w-0">
                        <h5 class="font-bold text-gray-900 truncate">${p.station}</h5>
                        <p class="text-[10px] text-gray-500 truncate">${p.litres}L • <span class="font-mono">${p.passCode || 'FL-PASS'}</span></p>
                    </div>
                </div>
                <div class="text-right shrink-0">
                    <span class="font-bold text-gray-900 block">&#8358;${Number(p.totalPaid).toLocaleString()}</span>
                    <span class="text-[9px] text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded-full inline-block">Completed</span>
                </div>
            </div>
        `).join('') + `</div>`;
    }
    renderRecentPurchasesWidget();

    // ==========================================
    // 3. BRAND LOGOS & INDICATIVE PMS PRICES
    // ==========================================
    const BRAND_CONFIG = [
        { match: ["total", "totalenergies"], brandName: "TotalEnergies", file: "totalenergies.png", price: 1265, badge: "bg-red-50 text-red-700 border-red-200", pill: "bg-red-600 text-white" },
        { match: ["nnpc", "megastation"], brandName: "NNPC Retail", file: "nnpc.png", price: 1159, badge: "bg-green-50 text-green-800 border-green-200", pill: "bg-emerald-700 text-white" },
        { match: ["conoil"], brandName: "Conoil", file: "conoil.png", price: 1245, badge: "bg-amber-50 text-amber-800 border-amber-200", pill: "bg-amber-600 text-white" },
        { match: ["mrs"], brandName: "MRS Oil", file: "mrs.png", price: 1290, badge: "bg-blue-50 text-blue-800 border-blue-200", pill: "bg-blue-700 text-white" },
        { match: ["forte", "ardova", "ap"], brandName: "Ardova / AP", file: "forte.jpeg", price: 1255, badge: "bg-rose-50 text-rose-800 border-rose-200", pill: "bg-rose-700 text-white" },
        { match: ["mobil", "exxon"], brandName: "Mobil", file: "mobil.png", price: 1280, badge: "bg-sky-50 text-sky-800 border-sky-200", pill: "bg-sky-700 text-white" },
        { match: ["nipco"], brandName: "NIPCO", file: "nipco.png", price: 1215, badge: "bg-yellow-50 text-yellow-800 border-yellow-200", pill: "bg-yellow-600 text-white" },
        { match: ["rainoil"], brandName: "Rainoil", file: "rainoil.png", price: 1235, badge: "bg-teal-50 text-teal-800 border-teal-200", pill: "bg-teal-700 text-white" },
        { match: ["petrocam"], brandName: "Petrocam", file: "petrocam.png", price: 1225, badge: "bg-emerald-50 text-emerald-800 border-emerald-200", pill: "bg-emerald-800 text-white" },
        { match: ["oando"], brandName: "Oando", file: "oando.png", price: 1260, badge: "bg-purple-50 text-purple-800 border-purple-200", pill: "bg-purple-700 text-white" }
    ];

    function getStationBrandDetails(name, index = 0) {
        const lower = (name || "").toLowerCase();
        const found = BRAND_CONFIG.find(cfg => cfg.match.some(k => lower.includes(k)));

        if (!found) {
            const initials = (name || "FS").split(/\s+/).map(w => w[0]).join("").toUpperCase().slice(0, 2);
            return {
                brandName: name || "Independent",
                price: 1225 + (index % 3) * 15,
                badge: "bg-gray-50 text-gray-700 border-gray-200",
                logoHtml: `
                    <div class="w-11 h-11 rounded-xl bg-[#073621] text-lime-300 font-extrabold flex items-center justify-center text-xs shadow-sm shrink-0">
                        ${initials}
                    </div>
                `
            };
        }

        const shortCode = found.brandName.split(" ")[0].slice(0, 4).toUpperCase();
        return {
            brandName: found.brandName,
            price: found.price,
            badge: found.badge,
            logoHtml: `
                <div class="relative w-11 h-11 shrink-0">
                    <img src="./assets/logos/${found.file}" alt="${found.brandName}"
                        onerror="this.classList.add('hidden'); this.nextElementSibling.classList.remove('hidden');"
                        class="w-11 h-11 rounded-xl object-contain bg-white border border-gray-200 shadow-sm p-1">
                    <div class="hidden w-11 h-11 rounded-xl ${found.pill} font-extrabold flex items-center justify-center text-[10px] shadow-sm">
                        ${shortCode}
                    </div>
                </div>
            `
        };
    }

    // ==========================================
    // 4. WIDE-RANGE SURVEILLANCE (CLOSEST FIRST)
    // ==========================================
    const locationTextEl = document.getElementById('user-location-text');
    const stationsContainer = document.getElementById('nearby-stations-container');

    const OVERPASS_MIRRORS = [
        "https://overpass-api.de/api/interpreter",
        "https://overpass.kumi.systems/api/interpreter",
        "https://maps.mail.ru/osm/tools/overpass/api/interpreter"
    ];

    function calculateDistance(lat1, lon1, lat2, lon2) {
        const R = 6371;
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLon = (lon2 - lon1) * Math.PI / 180;
        const a = Math.sin(dLat / 2) ** 2 +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
        return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    async function queryOverpassRadius(lat, lng, radiusMeters) {
        const query = `
            [out:json][timeout:25];
            (
              nwr["amenity"="fuel"](around:${radiusMeters},${lat},${lng});
            );
            out center 60;
        `;
        for (const base of OVERPASS_MIRRORS) {
            try {
                const res = await fetch(`${base}?data=${encodeURIComponent(query)}`);
                if (!res.ok) continue;
                const data = await res.json();
                if (data?.elements?.length) return data.elements;
            } catch (_) {}
        }
        return [];
    }

    function renderOverviewSkeleton() {
        if (!stationsContainer) return;
        stationsContainer.innerHTML = Array.from({ length: 3 }).map(() => `
            <div class="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm animate-pulse space-y-3">
                <div class="flex items-center gap-3">
                    <div class="w-11 h-11 rounded-xl bg-gray-200"></div>
                    <div class="space-y-2 flex-1">
                        <div class="h-3 bg-gray-200 rounded w-2/3"></div>
                        <div class="h-2 bg-gray-200 rounded w-1/3"></div>
                    </div>
                </div>
                <div class="h-12 bg-gray-100 rounded-xl"></div>
                <div class="h-9 bg-gray-200 rounded-xl"></div>
            </div>
        `).join('');
    }

    async function fetchLiveStations(lat, lng) {
        renderOverviewSkeleton();
        if (locationTextEl) locationTextEl.textContent = "Scanning wide area for closest stations...";

        try {
            let areaName = "your area";
            try {
                const revRes = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
                const revData = await revRes.json();
                areaName = revData?.address?.suburb || revData?.address?.neighbourhood || revData?.address?.city || "your area";
            } catch (_) {}

            let radiusMeters = 8000;
            let elements = await queryOverpassRadius(lat, lng, radiusMeters);
            if (elements.length < 3) {
                radiusMeters = 15000;
                const wider = await queryOverpassRadius(lat, lng, radiusMeters);
                if (wider.length > elements.length) elements = wider;
            }

            const seen = new Set();
            const liveList = [];

            elements.forEach((el, idx) => {
                const elLat = el.lat ?? el.center?.lat;
                const elLon = el.lon ?? el.center?.lon;
                if (typeof elLat !== "number" || typeof elLon !== "number") return;

                const tags = el.tags || {};
                const rawName = tags.name || tags.brand || tags.operator || `Fuel Station #${idx + 1}`;
                const key = `${rawName.toLowerCase()}_${elLat.toFixed(3)}_${elLon.toFixed(3)}`;
                if (seen.has(key)) return;
                seen.add(key);

                const dist = Number(calculateDistance(lat, lng, elLat, elLon).toFixed(1));
                const brand = getStationBrandDetails(rawName, idx);
                const street = tags["addr:street"] ? `${tags["addr:street"]}, ${areaName}` : `${areaName}, Nigeria`;

                liveList.push({
                    name: rawName,
                    brandName: brand.brandName,
                    badge: brand.badge,
                    logoHtml: brand.logoHtml,
                    price: brand.price,
                    address: street,
                    distanceKm: dist,
                    queueStatus: idx % 2 === 0 ? "Low queue" : "Moderate",
                    queueColor: idx % 2 === 0 ? "text-emerald-600" : "text-amber-600",
                    dotColor: idx % 2 === 0 ? "bg-emerald-500" : "bg-amber-500",
                    waitTime: `${3 + (idx * 2)} min`
                });
            });

            // Closest stations first
            liveList.sort((a, b) => a.distanceKm - b.distanceKm);

            if (locationTextEl) {
                locationTextEl.textContent = `Closest stations within ${(radiusMeters / 1000).toFixed(0)}km of ${areaName} • Est. PMS (verify at pump)`;
            }

            renderOverviewStations(liveList.slice(0, 3));
        } catch (err) {
            console.error("Failed to fetch live location stations:", err);
            if (locationTextEl) locationTextEl.textContent = "Unable to scan live stations right now.";
            renderOverviewStations([]);
        }
    }

    function renderOverviewStations(stations) {
        if (!stationsContainer) return;

        if (stations.length === 0) {
            stationsContainer.innerHTML = `
                <div class="col-span-full py-8 text-center text-gray-400 text-xs bg-white rounded-2xl border border-gray-100">
                    <i class="fa-solid fa-gas-pump text-xl mb-2 opacity-30"></i>
                    <p>No fueling stations detected nearby. Tap "View all" to run a full search.</p>
                </div>
            `;
            return;
        }

        stationsContainer.innerHTML = '';
        stations.forEach((station, idx) => {
            const card = document.createElement('div');
            card.className = "bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between hover:shadow-md transition-all";
            card.innerHTML = `
                <div>
                    <div class="flex items-center justify-between gap-2 mb-3">
                        <div class="flex items-center gap-3 min-w-0">
                            ${station.logoHtml}
                            <div class="min-w-0">
                                <h4 class="font-semibold text-gray-900 text-sm truncate">${station.name}</h4>
                                <span class="text-[9px] font-bold px-2 py-0.5 rounded-md border mt-0.5 inline-block ${station.badge}">${station.brandName}</span>
                            </div>
                        </div>
                        <span class="text-[10px] font-bold ${idx === 0 ? 'text-emerald-800 bg-emerald-100' : 'text-emerald-700 bg-emerald-50'} px-2.5 py-1 rounded-full shrink-0">
                            ${idx === 0 ? 'Closest' : 'Open'}
                        </span>
                    </div>

                    <p class="text-[11px] text-gray-500 mb-4 line-clamp-2">
                        <i class="fa-solid fa-location-dot text-[10px] mr-1 text-emerald-700"></i>${station.address}
                    </p>

                    <div class="grid grid-cols-2 gap-2 bg-gray-50/60 p-3 rounded-xl mb-4">
                        <div>
                            <p class="text-[9px] text-gray-400 font-semibold uppercase">Est. PMS</p>
                            <p class="text-sm font-bold text-gray-900">₦${station.price.toLocaleString()}<span class="text-[10px] text-gray-400 font-normal">/L</span></p>
                        </div>
                        <div class="border-l border-gray-200 pl-3">
                            <p class="text-[9px] text-gray-400 font-semibold uppercase">Distance</p>
                            <p class="text-sm font-bold text-gray-900">${station.distanceKm} km</p>
                        </div>
                    </div>

                    <div class="flex items-center justify-between text-[11px] text-gray-500 mb-4">
                        <span class="flex items-center ${station.queueColor}">
                            <span class="w-1.5 h-1.5 ${station.dotColor} rounded-full mr-1.5"></span> ${station.queueStatus}
                        </span>
                        <span class="flex items-center text-gray-400">
                            <i class="fa-regular fa-clock mr-1"></i> ~ ${station.waitTime}
                        </span>
                    </div>
                </div>

                <button class="buy-station-btn w-full bg-[#145337] hover:bg-[#09482d] text-white py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center space-x-1.5 transition-colors shadow-sm cursor-pointer">
                    <span>Buy from this station</span>
                    <i class="fa-solid fa-arrow-right text-[10px]"></i>
                </button>
            `;

            card.querySelector('.buy-station-btn').addEventListener('click', () => {
                localStorage.setItem('fuelless_selected_station', JSON.stringify({
                    name: station.name,
                    address: station.address,
                    price: station.price
                }));
                window.location.href = './buyfuelpage.html';
            });

            stationsContainer.appendChild(card);
        });
    }

    if ("geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(
            (pos) => fetchLiveStations(pos.coords.latitude, pos.coords.longitude),
            () => fetchLiveStations(6.4474, 3.5499),
            { timeout: 9000, enableHighAccuracy: true, maximumAge: 60000 }
        );
    } else {
        fetchLiveStations(6.4474, 3.5499);
    }

    // ==========================================
    // 5. MODALS, SCROLL REVEAL, WALLET & NAV
    // ==========================================
    const viewHistoryBtn = document.getElementById('view-history-btn');
    const historyModal = document.getElementById('history-modal');
    const historyModalBody = document.getElementById('history-modal-body');

    function openHistoryModal() {
        if (!historyModal || !historyModalBody) return;
        const purchases = JSON.parse(localStorage.getItem('fuelless_purchases')) || [];
        historyModalBody.innerHTML = purchases.length === 0
            ? `<div class="text-center py-12 text-gray-400"><i class="fa-solid fa-receipt text-4xl mb-3 opacity-30"></i><h4 class="text-sm font-semibold text-gray-700 mb-1">No Purchase History Found</h4></div>`
            : `<div class="space-y-3">` + purchases.map(p => `
                <div class="p-4 bg-gray-50/80 rounded-2xl border border-gray-100 flex items-center justify-between">
                    <div>
                        <h4 class="text-sm font-bold text-gray-900">${p.station}</h4>
                        <p class="text-xs text-gray-500">${p.address}</p>
                    </div>
                    <div class="text-right">
                        <span class="text-sm font-bold text-gray-900 block">₦${Number(p.totalPaid).toLocaleString()}</span>
                        <span class="text-xs text-gray-500">${p.litres} L</span>
                    </div>
                </div>
            `).join('') + `</div>`;
        historyModal.classList.remove('hidden');
        historyModal.classList.add('flex');
    }

    viewHistoryBtn?.addEventListener('click', openHistoryModal);
    document.getElementById('close-history-modal')?.addEventListener('click', () => {
        historyModal?.classList.add('hidden');
        historyModal?.classList.remove('flex');
    });
    document.getElementById('close-history-modal-btn')?.addEventListener('click', () => {
        historyModal?.classList.add('hidden');
        historyModal?.classList.remove('flex');
    });

    const profileBtn = document.getElementById("profile-nav-btn");
    const profileModal = document.getElementById("profile-modal");
    function openProfileModal() {
        if (!profileModal) return;
        const currentBalance = localStorage.getItem("fuelless_wallet_balance") || "0.00";
        const currentTotalFuel = localStorage.getItem("fuelless_total_litres") || "0";
        const walletDisp = document.getElementById("profile-wallet-display");
        const fuelDisp = document.getElementById("profile-fuel-display");
        if (walletDisp) walletDisp.textContent = "₦" + parseFloat(currentBalance).toLocaleString();
        if (fuelDisp) fuelDisp.textContent = currentTotalFuel + " L";
        profileModal.classList.remove("hidden");
        profileModal.classList.add("flex");
    }
    profileBtn?.addEventListener("click", (e) => { e.preventDefault(); openProfileModal(); });
    document.getElementById("close-profile-modal")?.addEventListener("click", () => {
        profileModal?.classList.add("hidden");
        profileModal?.classList.remove("flex");
    });
    document.getElementById("close-profile-modal-btn")?.addEventListener("click", () => {
        profileModal?.classList.add("hidden");
        profileModal?.classList.remove("flex");
    });
    document.getElementById("clear-data-btn")?.addEventListener("click", () => {
        if (confirm("Are you sure you want to reset your local app data?")) {
            localStorage.clear();
            location.reload();
        }
    });

    const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.remove('opacity-0', 'translate-y-8');
                entry.target.classList.add('opacity-100', 'translate-y-0');
            }
        });
    }, { threshold: 0.1 });
    document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

    document.getElementById('add-money-btn')?.addEventListener('click', () => {
        const inputAmount = prompt("Enter amount to add to your fuel wallet (e.g., 15000):", "15000");
        if (inputAmount === null) return;
        const addedValue = parseFloat(inputAmount);
        if (!isNaN(addedValue) && addedValue > 0) {
            accountData.balance += addedValue;
            localStorage.setItem('fuelless_wallet_balance', accountData.balance);
            localStorage.setItem(storageKey, JSON.stringify(accountData));
            slotMachineRollBalance(accountData.balance, 1400);
            notifications.unshift({
                id: Date.now(),
                title: "Wallet Funded 💳",
                desc: `Added ₦${addedValue.toLocaleString()} to your fuel wallet.`,
                time: "Just now",
                read: false
            });
            localStorage.setItem("fuelless_notifications", JSON.stringify(notifications));
            updateNotificationUI();
        }
    });

    const nav = document.getElementById("meniscus-nav");
    const bead = document.getElementById("meniscus-bead");
    const cutout = document.getElementById("meniscus-cutout");
    const beadIcon = document.getElementById("meniscus-bead-icon");
    const mainContent = document.getElementById("main-content");

    if (nav && bead && cutout && beadIcon) {
        const items = Array.from(nav.querySelectorAll(".meniscus-item"));
        let activeIndex = 0;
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
            beadIcon.className = `fa-solid ${targetItem.dataset.icon || "fa-house"} text-base`;
            nav.style.setProperty("--bead-color", targetItem.dataset.color || "#a3e635");
            nav.style.setProperty("--bead-glow", targetItem.dataset.glow || "rgba(163, 230, 53, 0.55)");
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
        selectTab(0, { navigate: false });
        requestAnimationFrame(() => {
            bead.classList.remove("dragging");
            cutout.classList.remove("dragging");
        });

        items.forEach((item, idx) => {
            item.addEventListener("click", (e) => {
                const href = item.getAttribute("href");
                e.preventDefault();
                if (!href || href === "#") return selectTab(idx, { navigate: false });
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
        document.querySelectorAll("[data-nav-link]").forEach(link => {
            link.addEventListener("click", (e) => {
                const href = link.getAttribute("href");
                if (!href || href === "#") return;
                e.preventDefault();
                navigateSmoothly(href);
            });
        });
    }
});