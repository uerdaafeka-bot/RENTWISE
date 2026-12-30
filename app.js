
// Add your Supabase project URL and public anon/publishable key to enable the API.
// Never put a Supabase service_role key in a browser website.
const SUPABASE_URL = "https://YOUR_PROJECT_ID.supabase.co";
const SUPABASE_ANON_KEY = "YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY";

const apartmentGrid = document.getElementById("apartment-grid");
const featuredGrid = document.getElementById("featured-grid");
const favoritesGrid = document.getElementById("favorites-grid");
const locationFilter = document.getElementById("location-filter");
const priceFilter = document.getElementById("price-filter");
const roomsFilter = document.getElementById("rooms-filter");
const categoryFilter = document.getElementById("category-filter");
const heroLocation = document.getElementById("hero-location");
const resultsCount = document.getElementById("results-count");
const emptyState = document.getElementById("empty-state");
const detailsDialog = document.getElementById("details-dialog");
const dialogContent = document.getElementById("dialog-content");
const toast = document.getElementById("toast");

let homes = apartments.slice();
let favoriteIds = [];
let compareIds = [];
let toastTimer;

// Restore saved favorites. Invalid saved data is ignored and reported.
try {
    const savedIds = JSON.parse(localStorage.getItem("rentwise-favorites") || "[]");
    if (Array.isArray(savedIds)) {
        favoriteIds = savedIds;
    }
} catch (error) {
    console.warn("RentWise could not read saved favorites.", error);
}

function formatPrice(price) {
    return "€" + Number(price).toLocaleString("en-IE");
}

function escapeHTML(value) {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function getImageUrl(value) {
    const imageUrl = String(value || "");
    if (/^https?:\/\//i.test(imageUrl)) {
        return escapeHTML(imageUrl);
    }
    return "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1000&q=82";
}

function findHome(id) {
    for (let i = 0; i < homes.length; i++) {
        if (String(homes[i].id) === String(id)) {
            return homes[i];
        }
    }
    return null;
}

function isFavorite(id) {
    for (let i = 0; i < favoriteIds.length; i++) {
        if (String(favoriteIds[i]) === String(id)) {
            return true;
        }
    }
    return false;
}

function isCompared(id) {
    for (let i = 0; i < compareIds.length; i++) {
        if (String(compareIds[i]) === String(id)) {
            return true;
        }
    }
    return false;
}

function createHomeCard(home) {
    const card = document.createElement("article");
    const saved = isFavorite(home.id);
    const compared = isCompared(home.id);
    const roomsText = home.rooms === 1 ? "1 room" : home.rooms + " rooms";

    card.className = "home-card";
    card.innerHTML =
        '<div class="home-photo">' +
            '<img src="' + getImageUrl(home.image) + '" alt="' + escapeHTML(home.title) + ' in ' + escapeHTML(home.city) + '" loading="lazy">' +
            (home.featured ? '<span class="home-badge">A RENTWISE PICK</span>' : "") +
            '<button class="favorite-button ' + (saved ? "is-favorite" : "") + '" type="button" data-action="favorite" data-id="' + escapeHTML(home.id) + '" aria-label="' + (saved ? "Remove from" : "Add to") + ' favorites" aria-pressed="' + saved + '">♡</button>' +
        '</div>' +
        '<div class="home-card-body">' +
            '<p class="home-location"><span aria-hidden="true">⌖</span> ' + escapeHTML(home.location) + ', ' + escapeHTML(home.city) + '</p>' +
            '<div class="home-title-row"><h3>' + escapeHTML(home.title) + '</h3><strong>' + formatPrice(home.price) + '<small> / mo</small></strong></div>' +
            '<p class="home-description">' + escapeHTML(home.description) + '</p>' +
            '<div class="home-facts"><span>' + roomsText + '</span><span>' + Number(home.size) + ' m²</span><span>' + escapeHTML(home.category) + '</span></div>' +
            '<div class="card-action-row"><button class="details-button" type="button" data-action="details" data-id="' + escapeHTML(home.id) + '">View details <span aria-hidden="true">→</span></button>' +
            '<button class="compare-button ' + (compared ? "is-selected" : "") + '" type="button" data-action="compare" data-id="' + escapeHTML(home.id) + '" aria-pressed="' + compared + '">' + (compared ? "✓ Added" : "+ Compare") + '</button></div>' +
        '</div>';
    return card;
}

function getFilteredHomes() {
    const searchText = locationFilter.value.trim().toLowerCase();
    const maximumPrice = Number(priceFilter.value) || Infinity;
    const selectedRooms = Number(roomsFilter.value) || 0;
    const selectedCategory = categoryFilter.value;
    const filteredHomes = [];

    for (let i = 0; i < homes.length; i++) {
        const home = homes[i];
        const searchLocation = (home.city + " " + home.location + " " + home.title).toLowerCase();
        const matchesLocation = searchLocation.includes(searchText);
        const matchesPrice = Number(home.price) <= maximumPrice;
        let matchesRooms = true;
        if (selectedRooms === 4) {
            matchesRooms = Number(home.rooms) >= 4;
        } else if (selectedRooms > 0) {
            matchesRooms = Number(home.rooms) === selectedRooms;
        }
        const matchesCategory = selectedCategory === "" || home.category === selectedCategory;

        if (matchesLocation && matchesPrice && matchesRooms && matchesCategory) {
            filteredHomes.push(home);
        }
    }
    return filteredHomes;
}

function renderHomes() {
    const filteredHomes = getFilteredHomes();
    apartmentGrid.innerHTML = "";
    resultsCount.textContent = filteredHomes.length + (filteredHomes.length === 1 ? " home to explore" : " homes to explore");
    emptyState.hidden = filteredHomes.length > 0;

    for (let i = 0; i < filteredHomes.length; i++) {
        apartmentGrid.appendChild(createHomeCard(filteredHomes[i]));
    }
}

function renderFeatured() {
    featuredGrid.innerHTML = "";
    let shown = 0;
    for (let i = 0; i < homes.length && shown < 3; i++) {
        if (homes[i].featured) {
            featuredGrid.appendChild(createHomeCard(homes[i]));
            shown++;
        }
    }
    if (shown === 0) {
        featuredGrid.innerHTML = '<p class="section-message">Featured homes will appear here when listings are available.</p>';
    }
}

function saveFavorites() {
    try {
        localStorage.setItem("rentwise-favorites", JSON.stringify(favoriteIds));
    } catch (error) {
        console.error("RentWise could not save favorites.", error);
        showToast("Favorites could not be saved in this browser.");
    }
}

function renderFavorites() {
    favoritesGrid.innerHTML = "";
    document.getElementById("favorite-count").textContent = favoriteIds.length;

    if (favoriteIds.length === 0) {
        favoritesGrid.innerHTML =
            '<div class="favorites-empty"><span aria-hidden="true">♡</span><p>Your shortlist is ready when you are.</p><a href="#explore">Explore homes <span aria-hidden="true">→</span></a></div>';
        return;
    }

    for (let i = 0; i < favoriteIds.length; i++) {
        const home = findHome(favoriteIds[i]);
        if (home) {
            favoritesGrid.appendChild(createHomeCard(home));
        }
    }
}

function renderCompare() {
    const compareContent = document.getElementById("compare-content");
    const compareCount = document.getElementById("compare-count");
    compareContent.innerHTML = "";
    compareCount.textContent = compareIds.length;

    if (compareIds.length === 0) {
        compareContent.innerHTML = '<div class="compare-empty">Choose the “Compare” button on up to three apartment cards to see their details side by side.</div>';
        return;
    }

    const selectedHomes = [];
    for (let i = 0; i < compareIds.length; i++) {
        const home = findHome(compareIds[i]);
        if (home) {
            selectedHomes.push(home);
        }
    }

    let table = '<div class="compare-table-wrap"><table class="compare-table"><caption class="sr-only">Selected apartment comparison</caption><thead><tr><th scope="col">At a glance</th>';
    for (let i = 0; i < selectedHomes.length; i++) {
        const home = selectedHomes[i];
        table += '<th scope="col"><div class="compare-home"><img src="' + getImageUrl(home.image) + '" alt=""><span><strong>' + escapeHTML(home.title) + '</strong><small>' + escapeHTML(home.city) + '</small></span><button class="compare-remove" type="button" data-action="compare" data-id="' + escapeHTML(home.id) + '" aria-label="Remove ' + escapeHTML(home.title) + ' from comparison">×</button></div></th>';
    }
    table += "</tr></thead><tbody>";

    const labels = ["Monthly rent", "Rooms", "Size", "Category", "Location"];
    for (let row = 0; row < labels.length; row++) {
        table += "<tr><th scope=\"row\">" + labels[row] + "</th>";
        for (let i = 0; i < selectedHomes.length; i++) {
            const home = selectedHomes[i];
            let value = "";
            if (row === 0) value = formatPrice(home.price) + " / month";
            else if (row === 1) value = home.rooms + (home.rooms === 1 ? " room" : " rooms");
            else if (row === 2) value = home.size + " m²";
            else if (row === 3) value = escapeHTML(home.category);
            else value = escapeHTML(home.location) + ", " + escapeHTML(home.city);
            table += "<td" + (row === 0 ? ' class="compare-rent"' : "") + ">" + value + "</td>";
        }
        table += "</tr>";
    }
    table += '</tbody></table></div><p class="compare-disclaimer">Demonstration listings only; availability and prices are not real offers.</p>';
    compareContent.innerHTML = table;
}

function showToast(message) {
    window.clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.add("is-visible");
    toastTimer = window.setTimeout(function () {
        toast.classList.remove("is-visible");
    }, 2600);
}

function showHomeDetails(id) {
    const home = findHome(id);
    if (!home) {
        showToast("That listing is no longer available.");
        return;
    }

    const saved = isFavorite(home.id);
    dialogContent.innerHTML =
        '<img class="dialog-image" src="' + getImageUrl(home.image) + '" alt="' + escapeHTML(home.title) + ' in ' + escapeHTML(home.city) + '">' +
        '<div class="dialog-body">' +
            '<p class="dialog-kicker">' + escapeHTML(home.category) + ' · ' + escapeHTML(home.city) + '</p>' +
            '<p class="dialog-location">' + escapeHTML(home.location) + ', ' + escapeHTML(home.city) + '</p>' +
            '<h2 id="dialog-title">' + escapeHTML(home.title) + '</h2>' +
            '<p class="dialog-description">' + escapeHTML(home.description) + '</p>' +
            '<strong class="dialog-price">' + formatPrice(home.price) + ' <small>/ month</small></strong>' +
            '<div class="dialog-facts"><span><b>' + Number(home.rooms) + '</b> Rooms</span><span><b>' + Number(home.size) + ' m²</b> Size</span><span><b>' + escapeHTML(home.category) + '</b> Style</span></div>' +
            '<p class="dialog-demo-note">Demonstration listing only. This is not a real or currently available rental offer.</p>' +
            '<button class="dialog-save-button" type="button" data-action="favorite" data-id="' + escapeHTML(home.id) + '">' + (saved ? "♥ Saved to favorites" : "♡ Save to favorites") + '</button>' +
        '</div>';

    if (!detailsDialog.open) {
        detailsDialog.showModal();
    }
}

function resetFilters() {
    locationFilter.value = "";
    heroLocation.value = "";
    priceFilter.value = "";
    roomsFilter.value = "";
    categoryFilter.value = "";
    renderHomes();
}

function toggleFavorite(id) {
    const home = findHome(id);
    if (!home) {
        showToast("That listing could not be found.");
        return;
    }

    if (isFavorite(home.id)) {
        favoriteIds = favoriteIds.filter(function (favoriteId) {
            return String(favoriteId) !== String(home.id);
        });
        showToast("Removed from your favorites.");
    } else {
        favoriteIds.push(home.id);
        showToast("Saved to your favorites.");
    }

    saveFavorites();
    renderHomes();
    renderFeatured();
    renderFavorites();
    if (detailsDialog.open) {
        showHomeDetails(home.id);
    }
}

function toggleCompare(id) {
    const home = findHome(id);
    if (!home) {
        showToast("That listing could not be found.");
        return;
    }

    if (isCompared(home.id)) {
        compareIds = compareIds.filter(function (compareId) {
            return String(compareId) !== String(home.id);
        });
    } else if (compareIds.length < 3) {
        compareIds.push(home.id);
    } else {
        showToast("You can compare up to three homes at a time.");
        return;
    }

    renderHomes();
    renderFeatured();
    renderFavorites();
    renderCompare();
}

function normalizeApiHome(record, index) {
    return {
        id: record.id === undefined ? "api-" + index : record.id,
        title: record.title || record.name || "Rental home",
        city: record.city || "Kosovo",
        location: record.location || record.neighborhood || record.city || "Kosovo",
        price: Number(record.price || record.monthly_price || 0),
        rooms: Number(record.rooms || record.bedrooms || 1),
        bedrooms: Number(record.bedrooms || record.rooms || 1),
        bathrooms: Number(record.bathrooms || 1),
        size: Number(record.size || record.area || 0),
        category: record.category || "Apartment",
        featured: record.featured === true,
        image: record.image || record.image_url || "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1000&q=82",
        description: record.description || "A welcoming rental home in " + (record.city || "Kosovo") + "."
    };
}

function loadHomesFromSupabase() {
    const hasConfiguration = SUPABASE_URL.indexOf("YOUR_PROJECT_ID") === -1 &&
        SUPABASE_ANON_KEY.indexOf("YOUR_SUPABASE_") === -1;

    if (!hasConfiguration) {
        console.info("RentWise is using its local demonstration listings. Add Supabase URL and anon key in app.js to enable the API.");
        return;
    }

    fetch(SUPABASE_URL.replace(/\/$/, "") + "/rest/v1/apartments?select=*", {
        method: "GET",
        headers: {
            "apikey": SUPABASE_ANON_KEY,
            "Authorization": "Bearer " + SUPABASE_ANON_KEY,
            "Accept": "application/json"
        }
    })
        .then(function (response) {
            if (!response.ok) {
                throw new Error("Supabase returned HTTP " + response.status);
            }
            return response.json();
        })
        .then(function (records) {
            if (!Array.isArray(records)) {
                throw new Error("Supabase response was not a list of apartments.");
            }
            if (records.length === 0) {
                console.info("Supabase returned no apartments; keeping local demonstration listings.");
                return;
            }

            homes = [];
            for (let i = 0; i < records.length; i++) {
                homes.push(normalizeApiHome(records[i], i + 1));
            }
            renderHomes();
            renderFeatured();
            renderFavorites();
            renderCompare();
        })
        .catch(function (error) {
            console.warn("RentWise could not load Supabase listings; local demonstration listings remain available.", error);
        });
}

document.getElementById("hero-search").addEventListener("submit", function (event) {
    event.preventDefault();
    locationFilter.value = heroLocation.value;
    renderHomes();
    document.getElementById("explore").scrollIntoView({ behavior: "smooth" });
});

document.getElementById("filter-form").addEventListener("submit", function (event) {
    event.preventDefault();
    renderHomes();
});

locationFilter.addEventListener("input", function () {
    heroLocation.value = locationFilter.value;
    renderHomes();
});
priceFilter.addEventListener("change", renderHomes);
roomsFilter.addEventListener("change", renderHomes);
categoryFilter.addEventListener("change", renderHomes);
document.getElementById("reset-filters").addEventListener("click", resetFilters);
document.getElementById("empty-reset").addEventListener("click", resetFilters);

document.addEventListener("click", function (event) {
    const actionButton = event.target.closest("[data-action]");
    if (actionButton) {
        const id = actionButton.dataset.id;
        if (actionButton.dataset.action === "favorite") {
            toggleFavorite(id);
        } else if (actionButton.dataset.action === "details") {
            showHomeDetails(id);
        } else if (actionButton.dataset.action === "compare") {
            toggleCompare(id);
        }
        return;
    }

    const cityButton = event.target.closest("[data-city]");
    if (cityButton) {
        locationFilter.value = cityButton.dataset.city;
        heroLocation.value = cityButton.dataset.city;
        renderHomes();
        document.getElementById("explore").scrollIntoView({ behavior: "smooth" });
    }
});

document.getElementById("dialog-close").addEventListener("click", function () {
    detailsDialog.close();
});

detailsDialog.addEventListener("click", function (event) {
    if (event.target === detailsDialog) {
        detailsDialog.close();
    }
});

document.getElementById("contact-form").addEventListener("submit", function (event) {
    event.preventDefault();
    const form = event.currentTarget;
    const feedback = document.getElementById("form-feedback");

    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }

    feedback.textContent = "Thanks for getting in touch. This demo form does not send messages, but your form has been checked successfully.";
    form.reset();
});

const menuToggle = document.getElementById("menu-toggle");
const navMenu = document.getElementById("nav-menu");

menuToggle.addEventListener("click", function () {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Open navigation" : "Close navigation");
    navMenu.classList.toggle("is-open", !isOpen);
});

navMenu.addEventListener("click", function (event) {
    if (event.target.closest("a")) {
        navMenu.classList.remove("is-open");
        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.setAttribute("aria-label", "Open navigation");
    }
});

renderHomes();
renderFeatured();
renderFavorites();
renderCompare();
loadHomesFromSupabase();
