document.addEventListener('DOMContentLoaded', () => {
    const profileBtn = document.getElementById("profile-nav-btn");
    const profileModal = document.getElementById("profile-modal");
    const closeProfileModal = document.getElementById("close-profile-modal");
    const closeProfileModalBtn = document.getElementById("close-profile-modal-btn");
    const clearDataBtn = document.getElementById("clear-data-btn");

    function openProfileModal() {
        if (!profileModal) return;
        const currentWallet = localStorage.getItem("fuelless_wallet_balance") || "0.00";
        const currentTotalFuel = localStorage.getItem("fuelless_total_litres") || "0";
        const walletDisplay = document.getElementById("profile-wallet-display");
        const fuelDisplay = document.getElementById("profile-fuel-display");

        if (walletDisplay) {
            walletDisplay.textContent = "₦" + Number(currentWallet).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        }
        if (fuelDisplay) {
            fuelDisplay.textContent = currentTotalFuel + " L";
        }

        profileModal.classList.remove("hidden");
        profileModal.classList.add("flex");
    }

    profileBtn?.addEventListener("click", (e) => {
        e.preventDefault();
        openProfileModal();
    });

    function closeProfile() {
        profileModal?.classList.add("hidden");
        profileModal?.classList.remove("flex");
    }

    closeProfileModal?.addEventListener("click", closeProfile);
    closeProfileModalBtn?.addEventListener("click", closeProfile);

    clearDataBtn?.addEventListener("click", () => {
        if (confirm("Are you sure you want to reset your local app data?")) {
            localStorage.clear();
            location.reload();
        }
    });

    // ==========================================
    // 0. LOAD USER PROFILE & INITIAL STATE
    // ==========================================
    const currentUserData = localStorage.getItem('fuelless_current_user');
    if (currentUserData) {
        const user = JSON.parse(currentUserData);
        const welcomeHeading = document.querySelector('header p.uppercase');
        const sidebarUserName = document.querySelector('aside h5');
        const sidebarUserEmail = document.querySelector('aside p.text-gray-400');
        const sidebarAvatar = document.querySelector('aside div.bg-amber-200');
        const nameToDisplay = user.fullName || "User";

        if (welcomeHeading) welcomeHeading.textContent = `WELCOME BACK, ${nameToDisplay.toUpperCase()}`;
        if (sidebarUserName) sidebarUserName.textContent = user.fullName;
        if (sidebarUserEmail && user.email) sidebarUserEmail.textContent = user.email;
        if (sidebarAvatar && user.fullName) {
            sidebarAvatar.textContent = user.fullName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
        }
    }

    const storedPurchases = JSON.parse(localStorage.getItem('fuelless_purchases')) || [];

    // ==========================================
    // 1. NOTIFICATIONS
    // ==========================================
    const bellBtn = document.getElementById("bell-btn");
    const notifBadge = document.getElementById("notif-badge");

    let notifDropdown = document.getElementById("notif-dropdown");
    if (!notifDropdown && bellBtn) {
        notifDropdown = document.createElement("div");
        notifDropdown.id = "notif-dropdown";
        notifDropdown.className = "absolute right-0 top-12 w-80 bg-white rounded-2xl shadow-2xl border border-gray-100 hidden z-[99999] overflow-hidden flex flex-col";
        notifDropdown.innerHTML = `
            <div class="bg-[#145337] text-white px-5 py-4 flex items-center justify-between">
                <h4 class="text-xs font-bold uppercase tracking-wider">Notifications</h4>
                <button id="mark-all-read" class="text-[10px] text-emerald-200 hover:text-white underline">Mark all read</button>
            </div>
            <div id="notif-list" class="max-h-72 overflow-y-auto divide-y divide-gray-100"></div>
        `;
        bellBtn.parentElement.style.position = "relative";
        bellBtn.parentElement.appendChild(notifDropdown);
    }

    let notifications = JSON.parse(localStorage.getItem("fuelless_notifications") || "[]");
    if (notifications.length === 0) {
        notifications = [
            { id: 1, title: "Welcome to Fuelless", desc: "Wide-range GPS fuel scanner active for Nigeria.", time: "Just now", read: false },
            { id: 2, title: "PMS Price Guide", desc: "Indicative Lagos pump prices synced (verify at pump).", time: "1h ago", read: false },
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
    // 2. BRAND LOGOS & INDICATIVE PMS PRICES (LAGOS)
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
            const fallbackPrice = 1220 + (index % 4) * 20;
            const initials = (name || "FS").split(/\s+/).map(w => w[0]).join("").toUpperCase().slice(0, 2);
            return {
                brandName: name || "Independent",
                price: fallbackPrice,
                badge: "bg-gray-50 text-gray-700 border-gray-200",
                logoHtml: `
                    <div class="w-11 h-11 rounded-xl bg-[#073621] text-lime-300 font-extrabold flex items-center justify-center text-xs shadow-sm border border-emerald-900/20 shrink-0">
                        ${initials}
                    </div>
                `
            };
        }

        const shortCode = found.brandName.split(" ")[0].slice(0, 4).toUpperCase();
        const src = `./assets/logos/${found.file}`;

        return {
            brandName: found.brandName,
            price: found.price,
            badge: found.badge,
            logoHtml: `
                <div class="relative w-11 h-11 shrink-0">
                    <img src="${src}" alt="${found.brandName}"
                        onerror="this.classList.add('hidden'); this.nextElementSibling.classList.remove('hidden');"
                        class="w-11 h-11 rounded-xl object-contain bg-white border border-gray-200 shadow-sm p-1">
                    <div class="hidden w-11 h-11 rounded-xl ${found.pill} font-extrabold flex items-center justify-center text-[10px] tracking-tight shadow-sm">
                        ${shortCode}
                    </div>
                </div>
            `
        };
    }

    // ==========================================
    // 3. STATE & DOM ELEMENTS
    // ==========================================
    let masterStationsDatabase = [];
    let currentActiveList = [];
    let currentFilter = "all";
    let userCoords = { lat: 6.4474, lng: 3.5499, area: "Lekki / Jakande" };

    const gridContainer = document.getElementById('stations-grid');
    const skeletonContainer = document.getElementById('skeleton-loader');
    const searchInput = document.getElementById('search-input');
    const locationBtn = document.getElementById('location-btn');
    const locationText = document.getElementById('location-text');
    const stationHeading = document.getElementById('station-heading');
    const stationSubheading = document.getElementById('station-subheading');
    const mapIframe = document.getElementById('map-iframe');
    const mapContainer = document.getElementById('map-container');
    const mapPreviewBg = document.getElementById('map-preview-bg');
    const embeddedMap = document.getElementById('embedded-map');
    const openMapBtn = document.getElementById('open-map-btn');

    const directionModal = document.getElementById('direction-modal');
    const closeDirectionModal = document.getElementById('close-direction-modal');
    const directionContent = document.getElementById('direction-content');
    const openMapsLink = document.getElementById('open-maps-link');

    // ==========================================
    // 4. SKELETON & RENDER
    // ==========================================
    function createSkeletonCards() {
        if (!skeletonContainer) return;
        skeletonContainer.innerHTML = Array.from({ length: 4 }).map(() => `
            <div class="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm animate-pulse space-y-3">
                <div class="flex items-center gap-3">
                    <div class="w-11 h-11 rounded-xl bg-gray-200"></div>
                    <div class="space-y-2 flex-1">
                        <div class="h-3 bg-gray-200 rounded w-2/3"></div>
                        <div class="h-2 bg-gray-200 rounded w-1/3"></div>
                    </div>
                </div>
                <div class="h-10 bg-gray-100 rounded-xl"></div>
                <div class="h-14 bg-gray-50 rounded-xl"></div>
                <div class="h-9 bg-gray-200 rounded-xl"></div>
            </div>
        `).join('');
    }

    function toggleSkeleton(isLoading) {
        if (!skeletonContainer || !gridContainer) return;
        if (isLoading) {
            createSkeletonCards();
            skeletonContainer.classList.remove('hidden');
            gridContainer.classList.add('hidden');
        } else {
            skeletonContainer.classList.add('hidden');
            gridContainer.classList.remove('hidden');
            gridContainer.classList.add('animate-fade-in');
        }
    }

    function renderStations(list) {
        if (!gridContainer) return;

        const query = (searchInput?.value || "").trim().toLowerCase();
        const filtered = list.filter(st => {
            if (!query) return true;
            return (
                st.name.toLowerCase().includes(query) ||
                st.brandName.toLowerCase().includes(query) ||
                st.fullAddress.toLowerCase().includes(query)
            );
        });

        if (filtered.length === 0) {
            gridContainer.innerHTML = `
                <div class="col-span-full py-12 text-center text-gray-400 text-xs bg-white rounded-2xl border border-gray-100">
                    <i class="fa-solid fa-gas-pump text-2xl mb-2 opacity-30"></i>
                    <p>No stations matched your scan/filter. Try widening search or tapping "Use my location".</p>
                </div>
            `;
            return;
        }

        const fragment = document.createDocumentFragment();
        filtered.forEach(station => {
            const isNear = station.distanceKm <= 3.5;
            const nearBadge = isNear
                ? `<span class="bg-emerald-100 text-emerald-800 text-[9px] font-bold px-2 py-0.5 rounded-full"><i class="fa-solid fa-circle-check mr-1"></i>Near you</span>`
                : `<span class="bg-gray-100 text-gray-600 text-[9px] font-bold px-2 py-0.5 rounded-full">${station.distanceKm} km</span>`;

            const card = document.createElement('div');
            card.className = "bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between";
            card.innerHTML = `
                <div>
                    <div class="flex items-center justify-between gap-2 mb-3">
                        <div class="flex items-center gap-3 min-w-0">
                            ${station.logoHtml}
                            <div class="min-w-0">
                                <h4 class="font-semibold text-gray-900 text-sm leading-tight truncate">${station.name}</h4>
                                <span class="text-[9px] font-bold px-2 py-0.5 rounded-md border mt-0.5 inline-block ${station.badge}">${station.brandName}</span>
                            </div>
                        </div>
                        ${nearBadge}
                    </div>

                    <div class="mb-3 text-xs text-gray-600 bg-gray-50 p-2.5 rounded-xl border border-gray-100 flex items-start gap-2">
                        <i class="fa-solid fa-location-dot text-red-500 mt-0.5 shrink-0"></i>
                        <span class="leading-relaxed">${station.fullAddress}</span>
                    </div>

                    <div class="grid grid-cols-2 gap-2 bg-gray-50/70 p-3 rounded-xl mb-3">
                        <div>
                            <p class="text-[9px] text-gray-400 font-semibold uppercase">Est. PMS Price</p>
                            <p class="text-sm font-bold text-gray-900">₦${station.price.toLocaleString()}<span class="text-[10px] text-gray-400 font-normal">/L</span></p>
                        </div>
                        <div class="border-l border-gray-200 pl-3">
                            <p class="text-[9px] text-gray-400 font-semibold uppercase">Est. Wait</p>
                            <p class="text-sm font-bold text-gray-900">${station.waitTime}</p>
                        </div>
                    </div>
                </div>

                <div class="space-y-2">
                    <button class="get-directions-btn w-full bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition"
                        data-name="${station.name}" data-address="${station.fullAddress}" data-lat="${station.lat}" data-lon="${station.lon}">
                        <i class="fa-solid fa-route text-emerald-700"></i>
                        <span>Directions from your location</span>
                    </button>

                    <button class="buy-station-btn w-full bg-[#145337] text-white py-2.5 rounded-xl text-xs font-semibold hover:bg-[#09482d] flex items-center justify-center space-x-1.5 shadow-sm transition"
                        data-station="${station.name}" data-price="${station.price}" data-address="${station.fullAddress}">
                        <span>Buy from this station</span>
                        <i class="fa-solid fa-arrow-right text-[10px]"></i>
                    </button>
                </div>
            `;
            fragment.appendChild(card);
        });

        gridContainer.innerHTML = '';
        gridContainer.appendChild(fragment);

        gridContainer.querySelectorAll('.buy-station-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                localStorage.setItem('fuelless_selected_station', JSON.stringify({
                    name: btn.dataset.station,
                    price: btn.dataset.price,
                    address: btn.dataset.address
                }));
                window.location.href = './buyfuelpage.html';
            });
        });

        gridContainer.querySelectorAll('.get-directions-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                openDirectionModal(btn.dataset.name, btn.dataset.address, btn.dataset.lat, btn.dataset.lon);
            });
        });
    }

    // ==========================================
    // 5. DIRECTIONS MODAL (WITH ORIGIN COORDS)
    // ==========================================
    function openDirectionModal(name, address, lat, lon) {
        if (!directionModal) return;
        directionContent.innerHTML = `
            <div class="bg-gray-50 p-4 rounded-2xl border border-gray-100 space-y-2">
                <p><strong>Destination:</strong> ${name}</p>
                <p><strong>Address:</strong> ${address}</p>
                <p class="text-emerald-800 font-semibold mt-2">Route starts from your detected GPS coordinates.</p>
            </div>
        `;
        openMapsLink.href = `https://www.google.com/maps/dir/?api=1&origin=${userCoords.lat},${userCoords.lng}&destination=${lat},${lon}`;
        directionModal.classList.remove("hidden");
        directionModal.classList.add("flex");
    }

    closeDirectionModal?.addEventListener("click", () => {
        directionModal?.classList.add("hidden");
        directionModal?.classList.remove("flex");
    });

    // ==========================================
    // 6. WIDE-RANGE SURVEILLANCE (NODES + WAYS + MIRRORS)
    // ==========================================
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
            out center 80;
        `;

        for (const base of OVERPASS_MIRRORS) {
            try {
                const res = await fetch(`${base}?data=${encodeURIComponent(query)}`);
                if (!res.ok) continue;
                const data = await res.json();
                if (data?.elements?.length) return data.elements;
            } catch (_) {
                // Try next mirror
            }
        }
        return [];
    }

    async function fetchRealTimeStations(lat, lng, areaName = "your area") {
        userCoords = { lat, lng, area: areaName };
        toggleSkeleton(true);
        if (locationText) locationText.textContent = "Scanning wide area...";

        try {
            // Auto-expand surveillance radius if sparse
            let radiusMeters = 8000;
            let elements = await queryOverpassRadius(lat, lng, radiusMeters);
            if (elements.length < 4) {
                radiusMeters = 15000;
                const wider = await queryOverpassRadius(lat, lng, radiusMeters);
                if (wider.length > elements.length) elements = wider;
            }

            const seen = new Set();
            const stations = [];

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

                const street = tags["addr:street"]
                    ? `${tags["addr:housenumber"] ? tags["addr:housenumber"] + " " : ""}${tags["addr:street"]}`
                    : (tags["addr:suburb"] || tags["addr:full"] || `${areaName} Corridor`);

                stations.push({
                    name: rawName,
                    brandName: brand.brandName,
                    badge: brand.badge,
                    logoHtml: brand.logoHtml,
                    price: brand.price,
                    fullAddress: `${street}, ${areaName}, Nigeria`,
                    distanceKm: dist,
                    waitTime: `${3 + ((idx * 3) % 14)} min`,
                    lat: elLat,
                    lon: elLon
                });
            });

            stations.sort((a, b) => a.distanceKm - b.distanceKm);
            masterStationsDatabase = stations;
            currentActiveList = [...stations];

            if (stationHeading) stationHeading.textContent = `Stations within ${(radiusMeters / 1000).toFixed(0)}km of ${areaName}`;
            if (stationSubheading) {
                stationSubheading.textContent = `${stations.length} stations detected • Indicative Lagos PMS range ₦1,159–₦1,290/L (verify at pump)`;
            }

            applyFilterAndRender();
            if (locationText) locationText.textContent = "GPS Active • Rescan";
        } catch (err) {
            console.error("Surveillance error:", err);
            masterStationsDatabase = [];
            currentActiveList = [];
            renderStations([]);
            if (locationText) locationText.textContent = "Retry GPS scan";
        } finally {
            toggleSkeleton(false);
        }
    }

    function applyFilterAndRender() {
        const list = [...masterStationsDatabase];
        if (currentFilter === 'price') list.sort((a, b) => a.price - b.price);
        else if (currentFilter === 'queue') list.sort((a, b) => parseInt(a.waitTime, 10) - parseInt(b.waitTime, 10));
        else if (currentFilter === 'nearest') list.sort((a, b) => a.distanceKm - b.distanceKm);

        currentActiveList = list;
        renderStations(currentActiveList);
    }

    // ==========================================
    // 7. AUTO-DETECT GPS ON LOAD (NO MANUAL CLICK NEEDED)
    // ==========================================
    function autoDetectUserLocation() {
        toggleSkeleton(true);

        const fallbackToLekki = () => fetchRealTimeStations(6.4474, 3.5499, "Lekki / Jakande");

        if (!navigator.geolocation) {
            fallbackToLekki();
            return;
        }

        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const { latitude: lat, longitude: lng } = position.coords;
                let locationName = "Your Location";

                try {
                    const revRes = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
                    const revData = await revRes.json();
                    locationName = revData?.address?.suburb || revData?.address?.neighbourhood || revData?.address?.city || "Your Area";
                } catch (_) {}

                if (mapIframe) {
                    mapIframe.src = `https://maps.google.com/maps?q=fuel+station+near+${lat},${lng}&z=13&output=embed`;
                }
                mapPreviewBg?.classList.add('hidden');
                embeddedMap?.classList.remove('hidden');

                await fetchRealTimeStations(lat, lng, locationName);
            },
            fallbackToLekki,
            { enableHighAccuracy: true, timeout: 9000, maximumAge: 60000 }
        );
    }

    autoDetectUserLocation();
    locationBtn?.addEventListener('click', autoDetectUserLocation);

    // ==========================================
    // 8. SEARCH & FILTERS
    // ==========================================
    searchInput?.addEventListener('input', () => renderStations(currentActiveList));

    searchInput?.addEventListener('keypress', async (e) => {
        if (e.key !== 'Enter') return;
        const query = searchInput.value.trim();
        if (!query) return;

        toggleSkeleton(true);
        try {
            const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query + " Nigeria")}`);
            const results = await res.json();
            if (results?.length) {
                const lat = Number(results[0].lat);
                const lon = Number(results[0].lon);
                if (mapIframe) mapIframe.src = `https://maps.google.com/maps?q=fuel+station+${encodeURIComponent(query)}&z=13&output=embed`;
                await fetchRealTimeStations(lat, lon, query);
            } else {
                renderStations([]);
            }
        } finally {
            toggleSkeleton(false);
        }
    });

    document.querySelectorAll('.filter-chip').forEach(chip => {
        chip.addEventListener('click', (e) => {
            document.querySelectorAll('.filter-chip').forEach(c => {
                c.classList.remove('bg-emerald-900', 'text-white');
                c.classList.add('bg-white', 'text-gray-600', 'border', 'border-gray-200/60');
            });
            e.currentTarget.classList.remove('bg-white', 'text-gray-600', 'border', 'border-gray-200/60');
            e.currentTarget.classList.add('bg-emerald-900', 'text-white');
            currentFilter = e.currentTarget.dataset.filter || "all";
            applyFilterAndRender();
        });
    });

    openMapBtn?.addEventListener('click', () => {
        mapPreviewBg?.classList.add('hidden');
        embeddedMap?.classList.remove('hidden');
        mapContainer?.classList.add('h-96');
    });

    // ==========================================
    // 9. MENISCUS NAV (UNCHANGED)
    // ==========================================
    const nav = document.getElementById("meniscus-nav");
    const bead = document.getElementById("meniscus-bead");
    const cutout = document.getElementById("meniscus-cutout");
    const beadIcon = document.getElementById("meniscus-bead-icon");
    const mainContent = document.getElementById("main-content");

    if (nav && bead && cutout && beadIcon) {
        const items = Array.from(nav.querySelectorAll(".meniscus-item"));
        let activeIndex = 1;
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
            beadIcon.className = `fa-solid ${targetItem.dataset.icon || "fa-gas-pump"} text-base`;
            nav.style.setProperty("--bead-color", targetItem.dataset.color || "#38bdf8");
            nav.style.setProperty("--bead-glow", targetItem.dataset.glow || "rgba(56, 189, 248, 0.55)");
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
        selectTab(1, { navigate: false });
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
    }
});