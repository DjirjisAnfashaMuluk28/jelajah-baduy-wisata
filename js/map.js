const GENERAL_VIEW = { center: [-6.601, 106.224], zoom: 14 };
const DEFAULT_DESTINATION_ID = "baduy-luar";
const DEFAULT_SOURCE = "koordinat referensi";
const mappable = DESTINATIONS.filter(destination => destination.coords && !destination.restricted);
const noteEl = document.getElementById("mapNote");
const osmLink = document.getElementById("osmLink");
const gmapsLink = document.getElementById("gmapsLink");
const mapList = document.getElementById("mapList");
const mapContainer = document.getElementById("map");
const markers = {};
let map = null;
let userMarker = null;
let selectedDestinationId = null;
let mapResizeFrame = 0;

// Geser daftar secara horizontal saja, tanpa memindahkan halaman.
function revealSelectedDestination() {
  if (!selectedDestinationId || mapList.scrollWidth <= mapList.clientWidth) return;
  const selected = mapList.querySelector('button[aria-current="true"]');
  if (!selected) return;
  const listBounds = mapList.getBoundingClientRect();
  const itemBounds = selected.getBoundingClientRect();
  if (itemBounds.left < listBounds.left + 4) {
    mapList.scrollLeft += itemBounds.left - listBounds.left - 4;
  } else if (itemBounds.right > listBounds.right - 4) {
    mapList.scrollLeft += itemBounds.right - listBounds.right + 4;
  }
}

function mapPopupOptions() {
  const maxWidth = Math.max(80, Math.min(300, mapContainer.clientWidth - 64));
  return {
    minWidth: Math.min(120, maxWidth),
    maxWidth,
    maxHeight: Math.max(80, Math.min(280, mapContainer.clientHeight - 100)),
    autoPanPadding: [8, 8]
  };
}

function resizeMap() {
  if (mapResizeFrame) return;
  mapResizeFrame = requestAnimationFrame(() => {
    mapResizeFrame = 0;
    revealSelectedDestination();
    if (!map) return;
    map.invalidateSize({ pan: false });
    const options = mapPopupOptions();
    [...Object.values(markers), userMarker].forEach(layer => {
      const popup = layer?.getPopup();
      if (!popup) return;
      Object.assign(popup.options, options);
      if (popup.isOpen()) popup.update();
    });
  });
}

window.addEventListener("resize", resizeMap, { passive: true });
window.visualViewport?.addEventListener("resize", resizeMap, { passive: true });
if ("ResizeObserver" in window) new ResizeObserver(resizeMap).observe(mapContainer);

function moveMap(center, zoom) {
  if (!map) return;
  if (prefersReducedMotion.matches) map.setView(center, zoom);
  else map.flyTo(center, zoom);
}

function searchQuery(destination) {
  return destination.lookup || `${destination.name}, Kanekes, Lebak, Banten`;
}

function googleMapsUrl(destination) {
  const query = destination.coords ? destination.coords.join(",") : searchQuery(destination);
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

function updateLinks(destination) {
  // Marker, popup, dan tautan eksternal memakai pasangan koordinat yang sama.
  gmapsLink.href = googleMapsUrl(destination);
  if (destination.coords) {
    const [lat, lon] = destination.coords;
    osmLink.href = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=16/${lat}/${lon}`;
  } else {
    osmLink.href = `https://www.openstreetmap.org/search?query=${encodeURIComponent(searchQuery(destination))}`;
  }
}

// Popup dibangun sebagai node DOM supaya teks data tidak pernah diperlakukan sebagai HTML.
function buildPopup(destination) {
  const title = document.createElement("strong");
  title.textContent = destination.mapLabel || destination.name;
  const position = document.createElement("small");
  position.textContent = `Posisi: ${destination.source || DEFAULT_SOURCE}`;
  const link = document.createElement("a");
  link.href = googleMapsUrl(destination);
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = "Buka di Google Maps";
  const popup = document.createElement("div");
  popup.append(title, document.createElement("br"), destination.short, document.createElement("br"), position, document.createElement("br"), link);
  return popup;
}

function addMarker(destination) {
  if (!map || !destination.coords || destination.restricted || markers[destination.id]) return;
  const marker = L.marker(destination.coords, { title: destination.name })
    .addTo(map)
    .bindPopup(buildPopup(destination), mapPopupOptions());
  marker.on("click", () => focusDestination(destination));
  markers[destination.id] = marker;
}

function focusDestination(destination) {
  selectedDestinationId = destination.id;
  document.querySelectorAll("#mapList button").forEach(button => {
    button.setAttribute("aria-current", String(button.dataset.id === destination.id));
  });
  revealSelectedDestination();

  updateLinks(destination);

  if (destination.restricted) {
    if (map) { map.closePopup(); moveMap(GENERAL_VIEW.center, GENERAL_VIEW.zoom); }
    noteEl.textContent = "Kawasan ini memiliki akses adat terbatas dan sengaja tidak ditandai di peta.";
    return;
  }

  if (destination.coords && map) {
    map.invalidateSize();
    moveMap(destination.coords, 15);
    if (markers[destination.id]) markers[destination.id].openPopup();
    noteEl.textContent = `${destination.mapLabel || destination.name} — ${destination.coords.join(", ")}. Marker dan tombol Google Maps menunjuk koordinat yang sama. Konfirmasi akses kepada pemandu lokal.`;
  } else {
    if (map) { map.closePopup(); moveMap(GENERAL_VIEW.center, GENERAL_VIEW.zoom); }
    noteEl.textContent = destination.coords
      ? `${destination.name}: peta interaktif belum tersedia. Gunakan tautan peta untuk membuka lokasinya.`
      : `${destination.name}: belum memiliki satu titik lokasi terverifikasi. Marker yang terlihat adalah destinasi lain; tautan peta hanya melakukan pencarian nama kawasan.`;
  }
}

DESTINATIONS.forEach(destination => {
  const li = document.createElement("li");
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.id = destination.id;
  const name = document.createElement("span");
  name.textContent = destination.name;
  const status = document.createElement("small");
  status.textContent = destination.restricted
    ? "Tidak ditandai (akses adat)"
    : destination.coords ? "Titik Google Maps" : "Belum ada titik terverifikasi";
  button.append(name, status);
  button.addEventListener("click", () => focusDestination(destination));
  li.appendChild(button);
  mapList.appendChild(li);
});

if (window.L && mapContainer) {
  map = L.map("map", { scrollWheelZoom: false, minZoom: 8 }).setView(GENERAL_VIEW.center, GENERAL_VIEW.zoom);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(map);
  L.control.scale({ metric: true, imperial: false }).addTo(map);

  map.on("click", () => map.scrollWheelZoom.enable());
  map.on("mouseout", () => map.scrollWheelZoom.disable());

  mappable.forEach(addMarker);
} else {
  noteEl.textContent = "Peta tidak dapat dimuat. Periksa koneksi internet dan pemuatan Leaflet.";
  mapContainer.classList.add("map-fallback");
  const fallbackTitle = document.createElement("strong");
  fallbackTitle.textContent = "Peta interaktif belum tersedia";
  const fallbackText = document.createElement("p");
  fallbackText.textContent = "Pilih destinasi, lalu gunakan tombol OpenStreetMap atau Google Maps di bawah untuk membuka lokasinya.";
  mapContainer.append(fallbackTitle, fallbackText);
}

// Pilihan awal dan tombol peta sudah selaras saat halaman pertama dibuka.
const requestedId = new URLSearchParams(location.search).get("destinasi");
const requestedDestination = DESTINATIONS.find(destination => destination.id === requestedId);
const initialDestination = requestedDestination ?? DESTINATIONS.find(destination => destination.id === DEFAULT_DESTINATION_ID) ?? mappable[0] ?? DESTINATIONS[0];
if (initialDestination) focusDestination(initialDestination);
if (!requestedDestination && map && mappable.length) {
  map.stop();
  map.fitBounds(L.latLngBounds(mappable.map(destination => destination.coords)), { padding: [35, 35], maxZoom: 15 });
}

document.getElementById("locateBtn").addEventListener("click", () => {
  if (!map) {
    noteEl.textContent = "Peta belum tersedia.";
    return;
  }
  if (!navigator.geolocation) {
    noteEl.textContent = "Browser ini tidak mendukung fitur lokasi.";
    return;
  }
  noteEl.textContent = "Meminta izin lokasi dari browser...";
  navigator.geolocation.getCurrentPosition(position => {
    const point = [position.coords.latitude, position.coords.longitude];
    if (userMarker) map.removeLayer(userMarker);
    userMarker = L.circleMarker(point, {
      radius: 8, color: "#FFFFFF", weight: 3, fillColor: "#8B7355", fillOpacity: 1
    }).addTo(map).bindPopup("Lokasi Anda", mapPopupOptions()).openPopup();
    map.flyTo(point, 13);
    noteEl.textContent = "Lokasi Anda ditampilkan. Fitur ini membutuhkan izin lokasi browser dan biasanya HTTPS atau localhost.";
  }, () => {
    noteEl.textContent = "Lokasi tidak tersedia atau izin ditolak. Anda tetap dapat memilih destinasi secara manual.";
  }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
});
