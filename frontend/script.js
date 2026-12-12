
const API_URL = "https://campus-lost-and-found-portal-u94z.onrender.com";

// ===============================
// TOAST NOTIFICATIONS
// ===============================

const showToast = (message, type = "info") => {
    let container = document.getElementById("toast-container");

    if (!container) {
        container = document.createElement("div");
        container.id = "toast-container";
        document.body.appendChild(container);
    }

    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;

    const icon = type === "success" ? "✓" :
        type === "error" ? "✕" : "ℹ";

    toast.textContent = `${icon} ${message}`;
    container.appendChild(toast);

    setTimeout(() => {
        toast.classList.add("toast-hide");
        setTimeout(() => toast.remove(), 300);
    }, 3200);
};


// ===============================
// AUTH HELPER
// ===============================

const getAuthData = () => {
    const token = localStorage.getItem("token");
    let user = null;

    try {
        user = JSON.parse(localStorage.getItem("user") || "null");
    } catch {
        user = null;
    }

    return { token, user };
};


const updateNavbarState = () => {
    const { token, user } = getAuthData();
    const nav = document.querySelector("nav");

    if (!nav) return;

    const currentPath =
        window.location.pathname.split("/").pop() || "index.html";

    nav.querySelectorAll("a").forEach(link => {
        if (link.getAttribute("href") === currentPath) {
            link.classList.add("active");
        } else {
            link.classList.remove("active");
        }
    });

    if (token && user) {
        const loginLink = nav.querySelector('a[href="login.html"]');
        const registerLink = nav.querySelector('a[href="register.html"]');

        if (loginLink) loginLink.style.display = "none";
        if (registerLink) registerLink.style.display = "none";
    }
};


// ===============================
// LOGIN
// ===============================

const loginUser = async () => {
    const email = document.getElementById("email")?.value.trim();
    const password = document.getElementById("password")?.value;

    if (!email || !password) {
        showToast("Please enter email and password", "error");
        return;
    }

    const button = document.getElementById("loginButton");

    try {
        if (button) {
            button.disabled = true;
            button.textContent = "Logging in...";
        }

        const response = await fetch(`${API_URL}/api/auth/login`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        console.log("Login response:", data);

        if (!response.ok) {
            throw new Error(data.message || "Login failed");
        }

        if (!data.token || !data.user) {
            throw new Error("Invalid login response from server");
        }

        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));

        showToast("Login successful! Welcome back.", "success");

        setTimeout(() => {
            if (data.user.role === "admin") {
                window.location.href = "admin.html";
            } else {
                window.location.href = "dashboard.html";
            }
        }, 700);

    } catch (error) {
        console.error("Login error:", error);
        showToast(error.message || "Login failed", "error");

        if (button) {
            button.disabled = false;
            button.textContent = "Login";
        }
    }
};


// ===============================
// REGISTER
// ===============================

const registerUser = async () => {
    const name = document.getElementById("name")?.value.trim();
    const email = document.getElementById("email")?.value.trim();
    const password = document.getElementById("password")?.value;

    if (!name || !email || !password) {
        showToast("Please fill all fields", "error");
        return;
    }

    try {
        const response = await fetch(`${API_URL}/api/auth/register`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ name, email, password })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Registration failed");
        }

        showToast("Registration successful! Redirecting to login...", "success");

        setTimeout(() => {
            window.location.href = "login.html";
        }, 800);

    } catch (error) {
        console.error("Registration error:", error);
        showToast(error.message, "error");
    }
};


// ===============================
// REPORT ITEM
// ===============================

const reportItem = async () => {
    const { token } = getAuthData();

    if (!token) {
        showToast("Please login first to report an item", "error");
        window.location.href = "login.html";
        return;
    }

    const itemName = document.getElementById("itemName")?.value.trim();
    const category = document.getElementById("category")?.value;
    const description = document.getElementById("description")?.value.trim();
    const location = document.getElementById("location")?.value.trim();
    const date = document.getElementById("date")?.value;
    const type = document.getElementById("type")?.value;
    const image = document.getElementById("image")?.value.trim();

    if (!itemName || !category || !description || !location || !date || !type) {
        showToast("Please fill all required fields", "error");
        return;
    }

    try {
        const response = await fetch(`${API_URL}/api/items`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({
                itemName, category, description,
                location, date, type, image
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Failed to report item");
        }

        showToast("Item reported successfully!", "success");

        setTimeout(() => {
            window.location.href = "index.html";
        }, 700);

    } catch (error) {
        console.error(error);
        showToast(error.message, "error");
    }
};


// ===============================
// DATE FORMAT
// ===============================

const formatDate = (date) => {
    if (!date) return "";

    const d = new Date(date);

    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();

    return `${day}/${month}/${year}`;
};


// ===============================
// DISPLAY ITEM DATA
// ===============================

let currentLoadedItems = [];

const updateItemBadgeCount = (count) => {
    const badge = document.getElementById("itemCounterBadge");

    if (badge) {
        badge.textContent =
            `${count} ${count === 1 ? "record" : "records"} found`;
    }

    const heroLiveCount = document.getElementById("heroLiveCount");

    if (heroLiveCount) {
        heroLiveCount.textContent =
            `Connected (${count} active ${count === 1 ? "item" : "items"})`;
    }
};


const displayItems = (items) => {
    const container =
        document.getElementById("itemsContainer") ||
        document.getElementById("itemsList");

    if (!container) return;

    container.innerHTML = "";
    currentLoadedItems = Array.isArray(items) ? items : [];

    updateItemBadgeCount(currentLoadedItems.length);

    if (currentLoadedItems.length === 0) {
        container.innerHTML =
            "<p class='empty-state'>No items found matching your filters.</p>";
        return;
    }

    currentLoadedItems.forEach(item => {
        const card = document.createElement("div");
        card.className = `item-card type-${item.type || "other"}`;

        const imageTag = item.image
            ? `<img src="${item.image}" alt="Item image" onerror="this.style.display='none';">`
            : "";

        const claimButton = item.status === "active"
            ? `<button type="button" class="claim-btn" onclick="showClaimForm('${item._id}')">Claim Item</button>`
            : "";

        card.innerHTML = `
            <div class="item-card-inner">
                <div class="item-card-header">
                    <h3>${item.itemName || "Unnamed Item"}</h3>
                    <span class="type-pill ${item.type || ""}">${item.type || ""}</span>
                </div>

                ${imageTag}

                <div class="item-card-details">
                    <div class="item-detail-row">
                        <span class="label-tag">Category:</span>
                        <span class="val-tag">${item.category || "N/A"}</span>
                    </div>

                    <div class="item-detail-row">
                        <span class="label-tag">Description:</span>
                        <span class="val-tag">${item.description || "N/A"}</span>
                    </div>

                    <div class="item-detail-row">
                        <span class="label-tag">Location:</span>
                        <span class="val-tag">${item.location || "N/A"}</span>
                    </div>

                    <div class="item-detail-row">
                        <span class="label-tag">Date:</span>
                        <span class="val-tag">${formatDate(item.date)}</span>
                    </div>

                    <div class="item-detail-row">
                        <span class="label-tag">Status:</span>
                        <span class="status ${item.status || ""}">${item.status || "N/A"}</span>
                    </div>
                </div>
            </div>

            <div class="item-card-actions">
                <button type="button" class="details-btn"
                    onclick="openItemModal('${item._id}')">Quick View</button>
                ${claimButton}
            </div>
        `;

        container.appendChild(card);
    });
};


// ===============================
// LOAD ITEMS
// ===============================

const loadItems = async () => {
    const container =
        document.getElementById("itemsContainer") ||
        document.getElementById("itemsList");

    if (!container) return;

    container.innerHTML =
        "<p class='empty-state'>Loading campus listings...</p>";

    try {
        const response = await fetch(`${API_URL}/api/items`);

        if (!response.ok) {
            throw new Error("Failed to load items");
        }

        const items = await response.json();
        displayItems(items);

    } catch (error) {
        console.error("Load items error:", error);
        container.innerHTML =
            "<p class='empty-state'>Failed to load items.</p>";
    }
};


// ===============================
// ITEM MODAL
// ===============================

const openItemModal = (itemId) => {
    const item = currentLoadedItems.find(i => i._id === itemId);

    if (!item) return;

    const modal = document.getElementById("itemDetailModal");
    const modalTitle = document.getElementById("modalItemTitle");
    const modalBody = document.getElementById("modalItemBody");

    if (!modal || !modalTitle || !modalBody) return;

    modalTitle.textContent = item.itemName || "Item Details";

    modalBody.innerHTML = `
        <p><strong>Category:</strong> ${item.category || "N/A"}</p>
        <p><strong>Description:</strong> ${item.description || "N/A"}</p>
        <p><strong>Location:</strong> ${item.location || "N/A"}</p>
        <p><strong>Date:</strong> ${formatDate(item.date)}</p>
        <p><strong>Status:</strong> ${item.status || "N/A"}</p>

        ${item.status === "active"
            ? `<button type="button" onclick="closeItemModal(); showClaimForm('${item._id}')">Proceed to Claim</button>`
            : ""}
    `;

    modal.style.display = "flex";
};


const closeItemModal = () => {
    const modal = document.getElementById("itemDetailModal");

    if (modal) modal.style.display = "none";
};

window.openItemModal = openItemModal;
window.closeItemModal = closeItemModal;


// ===============================
// SEARCH AND FILTER
// ===============================

const searchItems = async () => {
    const params = new URLSearchParams();

    const search =
        document.getElementById("searchInput")?.value ||
        document.getElementById("search")?.value || "";

    const location =
        document.getElementById("locationFilter")?.value || "";

    const category =
        document.getElementById("categoryFilter")?.value || "";

    const type =
        document.getElementById("typeFilter")?.value || "";

    const sort =
        document.getElementById("dateSort")?.value || "";

    if (search) params.append("search", search);
    if (location) params.append("location", location);
    if (category) params.append("category", category);
    if (type) params.append("type", type);

    try {
        const response = await fetch(
            `${API_URL}/api/items?${params.toString()}`
        );

        if (!response.ok) {
            throw new Error("Failed to search items");
        }

        const items = await response.json();

        if (Array.isArray(items)) {
            if (sort === "newest") {
                items.sort((a, b) =>
                    new Date(b.date) - new Date(a.date)
                );
            } else if (sort === "oldest") {
                items.sort((a, b) =>
                    new Date(a.date) - new Date(b.date)
                );
            }

            displayItems(items);
        }

    } catch (error) {
        console.error("Search error:", error);
        showToast("Failed to search items", "error");
    }
};


// ===============================
// DEBOUNCE
// ===============================

const debounce = (callback, delay) => {
    let timer;

    return (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => callback(...args), delay);
    };
};


// ===============================
// CLAIM FORM
// ===============================

const showClaimForm = (itemId) => {
    const section = document.getElementById("claimSection");
    const input = document.getElementById("claimItemId");

    if (!section || !input) return;

    input.value = itemId;
    section.style.display = "block";
    section.scrollIntoView({ behavior: "smooth" });

    showToast("Please enter your claim details", "info");
};

window.showClaimForm = showClaimForm;


// ===============================
// SUBMIT CLAIM
// ===============================

const submitClaim = async () => {
    const { token } = getAuthData();

    if (!token) {
        showToast("Please login first", "error");
        window.location.href = "login.html";
        return;
    }

    const item = document.getElementById("claimItemId")?.value;
    const message =
        document.getElementById("claimMessage")?.value.trim();

    if (!message) {
        showToast("Please enter claim details", "error");
        return;
    }

    try {
        const response = await fetch(`${API_URL}/api/claims`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({ item, message })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Failed to submit claim");
        }

        showToast("Claim submitted successfully!", "success");

        document.getElementById("claimMessage").value = "";
        document.getElementById("claimSection").style.display = "none";

        loadItems();

    } catch (error) {
        console.error(error);
        showToast(error.message, "error");
    }
};


// ===============================
// USER DASHBOARD
// ===============================

const loadDashboard = async () => {
    const { token, user } = getAuthData();

    if (!token || !user) {
        window.location.href = "login.html";
        return;
    }

    const welcome = document.getElementById("welcomeMessage");

    if (welcome) {
        welcome.textContent =
            `Welcome back, ${user.name} (${user.email || ""})`;
    }

    loadMyItems();
    loadMyClaims();
};


// ===============================
// MY ITEMS
// ===============================

const loadMyItems = async () => {
    const { token, user } = getAuthData();

    try {
        const response = await fetch(`${API_URL}/api/items`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error("Failed to load your items");
        }

        const items = await response.json();

        const userId = user?.id || user?._id;

        const myItems = Array.isArray(items)
            ? items.filter(item => {
                const reportedBy =
                    item.reportedBy?._id || item.reportedBy;

                return String(reportedBy) === String(userId);
            })
            : [];

        const container =
            document.getElementById("myListings") ||
            document.getElementById("myItems");

        if (!container) return;

        container.innerHTML = "";

        if (myItems.length === 0) {
            container.innerHTML =
                "<p class='empty-state'>You haven't reported any items yet.</p>";
            return;
        }

        myItems.forEach(item => {
            const card = document.createElement("div");
            card.className = "item-card";

            card.innerHTML = `
                <div class="item-card-inner">
                    <h3>${item.itemName}</h3>
                    <p><strong>Category:</strong> ${item.category}</p>
                    <p><strong>Description:</strong> ${item.description}</p>
                    <p><strong>Location:</strong> ${item.location}</p>
                    <p><strong>Date:</strong> ${formatDate(item.date)}</p>
                    <p><strong>Status:</strong> ${item.status}</p>
                </div>
            `;

            container.appendChild(card);
        });

    } catch (error) {
        console.error("My items error:", error);
    }
};


// ===============================
// MY CLAIMS
// ===============================

const loadMyClaims = async () => {
    const { token } = getAuthData();

    try {
        const response = await fetch(`${API_URL}/api/claims/my`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error("Failed to load claims");
        }

        const claims = await response.json();
        const container = document.getElementById("myClaims");

        if (!container) return;

        container.innerHTML = "";

        if (!Array.isArray(claims) || claims.length === 0) {
            container.innerHTML =
                "<p class='empty-state'>No claim requests found.</p>";
            return;
        }

        claims.forEach(claim => {
            const card = document.createElement("div");
            card.className = "item-card";

            card.innerHTML = `
                <div class="item-card-inner">
                    <h3>${claim.item?.itemName || "Unknown Item"}</h3>
                    <p><strong>Claim Message:</strong> ${claim.message}</p>
                    <p><strong>Status:</strong> ${claim.status}</p>
                </div>
            `;

            container.appendChild(card);
        });

    } catch (error) {
        console.error("My claims error:", error);
    }
};


// ===============================
// ADMIN DASHBOARD
// ===============================

const loadAdminDashboard = async () => {
    const { token, user } = getAuthData();

    if (!token || !user || user.role !== "admin") {
        showToast("Admin access required", "error");
        window.location.href = "login.html";
        return;
    }

    loadAdminItems();
    loadAdminClaims();
};


// ===============================
// ADMIN ITEMS
// ===============================

const loadAdminItems = async () => {
    const { token } = getAuthData();

    try {
        const response = await fetch(`${API_URL}/api/items`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error("Failed to load admin items");
        }

        const items = await response.json();

        const total = document.getElementById("totalListings");

        if (total && Array.isArray(items)) {
            total.textContent = items.length;
        }

        const container =
            document.getElementById("adminListings") ||
            document.getElementById("adminItems");

        if (!container) return;

        container.innerHTML = "";

        if (!Array.isArray(items) || items.length === 0) {
            container.innerHTML =
                "<p class='empty-state'>No items found.</p>";
            return;
        }

        items.forEach(item => {
            const card = document.createElement("div");
            card.className = "item-card";

            card.innerHTML = `
                <div class="item-card-inner">
                    <h3>${item.itemName}</h3>
                    <p><strong>Category:</strong> ${item.category}</p>
                    <p><strong>Location:</strong> ${item.location}</p>
                    <p><strong>Date:</strong> ${formatDate(item.date)}</p>
                    <p><strong>Status:</strong> ${item.status}</p>
                </div>
            `;

            container.appendChild(card);
        });

    } catch (error) {
        console.error("Admin items error:", error);
    }
};


// ===============================
// ADMIN CLAIMS
// ===============================

const loadAdminClaims = async () => {
    const { token } = getAuthData();

    try {
        const response = await fetch(`${API_URL}/api/claims`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error("Failed to load admin claims");
        }

        const claims = await response.json();

        const total = document.getElementById("totalClaims");
        const pending = document.getElementById("pendingClaims");

        if (total) total.textContent = claims.length;

        if (pending && Array.isArray(claims)) {
            pending.textContent =
                claims.filter(c => c.status === "pending").length;
        }

        const container = document.getElementById("adminClaims");

        if (!container) return;

        container.innerHTML = "";

        if (!Array.isArray(claims) || claims.length === 0) {
            container.innerHTML =
                "<p class='empty-state'>No claim requests found.</p>";
            return;
        }

        claims.forEach(claim => {
            const card = document.createElement("div");
            card.className = "item-card";

            const buttons = claim.status === "pending"
                ? `
                    <div class="item-card-actions">
                        <button onclick="updateClaimStatus('${claim._id}', 'approved')">Approve Claim</button>
                        <button onclick="updateClaimStatus('${claim._id}', 'rejected')">Reject Claim</button>
                    </div>
                `
                : "";

            card.innerHTML = `
                <div class="item-card-inner">
                    <h3>${claim.item?.itemName || "Unknown Item"}</h3>
                    <p><strong>Claimed By:</strong>
                        ${claim.claimedBy?.name || "N/A"}
                        (${claim.claimedBy?.email || "N/A"})
                    </p>
                    <p><strong>Message:</strong> ${claim.message}</p>
                    <p><strong>Status:</strong> ${claim.status}</p>
                </div>
                ${buttons}
            `;

            container.appendChild(card);
        });

    } catch (error) {
        console.error("Admin claims error:", error);
    }
};


// ===============================
// UPDATE CLAIM STATUS
// ===============================

const updateClaimStatus = async (claimId, status) => {
    const { token } = getAuthData();

    try {
        const response = await fetch(
            `${API_URL}/api/claims/${claimId}/status`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ status })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Failed to update claim");
        }

        showToast(`Claim marked as ${status}!`, "success");

        loadAdminClaims();
        loadAdminItems();

    } catch (error) {
        console.error(error);
        showToast(error.message, "error");
    }
};

window.updateClaimStatus = updateClaimStatus;


// ===============================
// LOGOUT
// ===============================

const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    showToast("Logged out successfully", "info");

    setTimeout(() => {
        window.location.href = "login.html";
    }, 400);
};


// ===============================
// PAGE LOAD & EVENT LISTENERS
// ===============================

document.addEventListener("DOMContentLoaded", () => {

    console.log("Campus Lost & Found JavaScript loaded");

    updateNavbarState();

    // LOGIN FORM
    const loginForm = document.getElementById("loginForm");

    if (loginForm) {
        loginForm.addEventListener("submit", (event) => {
            event.preventDefault();
            console.log("Login form submitted");
            loginUser();
        });
    }

    // REGISTER FORM
    const registerForm = document.getElementById("registerForm");

    if (registerForm) {
        registerForm.addEventListener("submit", (event) => {
            event.preventDefault();
            registerUser();
        });
    }

    // REPORT FORM
    document.getElementById("reportForm")?.addEventListener("submit", event => {
        event.preventDefault();
        reportItem();
    });

    // CLAIM FORM
    document.getElementById("claimForm")?.addEventListener("submit", event => {
        event.preventDefault();
        submitClaim();
    });

    // SEARCH
    const debouncedSearch = debounce(searchItems, 300);

    const searchInput = document.getElementById("searchInput");

    searchInput?.addEventListener("input", debouncedSearch);

    searchInput?.addEventListener("keydown", event => {
        if (event.key === "Enter") {
            event.preventDefault();
            searchItems();
        }
    });

    document.getElementById("locationFilter")
        ?.addEventListener("input", debouncedSearch);

    document.getElementById("categoryFilter")
        ?.addEventListener("change", searchItems);

    document.getElementById("typeFilter")
        ?.addEventListener("change", searchItems);

    document.getElementById("dateSort")
        ?.addEventListener("change", searchItems);

    document.getElementById("searchBtn")
        ?.addEventListener("click", searchItems);

    // CATEGORY CHIPS
    const chipButtons = document.querySelectorAll("#categoryChips .chip");

    chipButtons.forEach(chip => {
        chip.addEventListener("click", () => {
            chipButtons.forEach(c => c.classList.remove("active"));
            chip.classList.add("active");

            const category =
                document.getElementById("categoryFilter");

            if (category) {
                category.value = chip.getAttribute("data-cat") || "";
            }

            searchItems();
        });
    });

    // MODAL
    window.addEventListener("keydown", event => {
        if (event.key === "Escape") closeItemModal();
    });

    const modal = document.getElementById("itemDetailModal");

    if (modal) {
        modal.addEventListener("click", event => {
            if (event.target === modal) closeItemModal();
        });
    }

    // LOGOUT
    document.getElementById("logoutBtn")
        ?.addEventListener("click", logout);

    document.getElementById("adminLogoutBtn")
        ?.addEventListener("click", logout);

    // LOAD HOME PAGE ITEMS
    if (
        document.getElementById("itemsContainer") ||
        document.getElementById("itemsList")
    ) {
        loadItems();
    }

    // LOAD USER DASHBOARD
    if (
        document.getElementById("dashboardPage") ||
        document.getElementById("myListings") ||
        document.getElementById("myItems")
    ) {
        loadDashboard();
    }

    // LOAD ADMIN DASHBOARD
    if (
        document.getElementById("adminPage") ||
        document.getElementById("adminListings") ||
        document.getElementById("adminItems")
    ) {
        loadAdminDashboard();
    }

});
