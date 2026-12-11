const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

// Navbar transparan di hero, lalu berlapis kaca gelap saat digulir.
const siteNav = document.querySelector(".nav");
function updateMenuSpace() {
  const viewport = window.visualViewport;
  const viewportBottom = viewport ? viewport.height + viewport.offsetTop : window.innerHeight;
  const availableHeight = Math.max(0, viewportBottom - siteNav.getBoundingClientRect().bottom - 12);
  siteNav.style.setProperty("--menu-available-height", `${availableHeight}px`);
}
const updateNavAppearance = () => {
  siteNav.classList.toggle("scrolled", siteNav.classList.contains("inner-nav") || window.scrollY > 40);
  updateMenuSpace();
};
window.addEventListener("scroll", updateNavAppearance, { passive: true });
window.addEventListener("resize", updateMenuSpace, { passive: true });
window.visualViewport?.addEventListener("resize", updateMenuSpace, { passive: true });
window.visualViewport?.addEventListener("scroll", updateMenuSpace, { passive: true });
updateNavAppearance();

// Navbar mobile
const toggle = document.getElementById("navToggle");
const menu = document.getElementById("menu");
const mobileNavigation = window.matchMedia("(max-width: 1080px)");

function setMenuOpen(isOpen, returnFocus = false) {
  if (isOpen) updateMenuSpace();
  menu.classList.toggle("open", isOpen);
  siteNav.classList.toggle("menu-open", isOpen);
  toggle.setAttribute("aria-expanded", String(isOpen));
  toggle.setAttribute("aria-label", isOpen ? "Tutup menu" : "Buka menu");
  toggle.textContent = isOpen ? "Tutup" : "Menu";
  if (returnFocus) toggle.focus();
}

// Tinggi aktual juga mencakup perubahan akibat pembesaran teks.
function updateHeaderSize() {
  document.documentElement.style.setProperty("--header-offset", `${Math.ceil(siteNav.getBoundingClientRect().height)}px`);
  updateMenuSpace();
}
updateHeaderSize();
if ("ResizeObserver" in window) {
  new ResizeObserver(updateHeaderSize).observe(siteNav);
} else {
  window.addEventListener("resize", updateHeaderSize, { passive: true });
  window.addEventListener("load", updateHeaderSize, { once: true });
}

toggle.addEventListener("click", () => {
  setMenuOpen(toggle.getAttribute("aria-expanded") !== "true");
});

menu.addEventListener("click", event => {
  if (event.target.closest("a")) {
    setMenuOpen(false);
  }
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape" && menu.classList.contains("open")) {
    setMenuOpen(false, true);
  }
});

document.addEventListener("click", event => {
  if (!siteNav.contains(event.target)) setMenuOpen(false);
});
siteNav.addEventListener("focusout", event => {
  if (!siteNav.contains(event.relatedTarget)) setMenuOpen(false);
});
// Safari versi lama menyediakan addListener untuk perubahan media query.
const resetMenu = () => setMenuOpen(false);
if (mobileNavigation.addEventListener) mobileNavigation.addEventListener("change", resetMenu);
else mobileNavigation.addListener(resetMenu);

// Teruskan tautan lama yang menunjuk bagian beranda ke halaman terkait.
if (document.getElementById("beranda") && location.hash) {
  const oldPage = location.hash.slice(1);
  const link = [...menu.querySelectorAll("a")].find(item =>
    item.getAttribute("href") === oldPage + ".html"
  );
  if (link) location.replace(link.href);
}
