
/* =====================================================
   HAMMAD'S WEBSITE
   Personal Study Library
   Storage: IndexedDB
   No Firebase, No Supabase, No paid database
   ===================================================== */

"use strict";

// ==========================================
// 1. CONFIGURATION
// ==========================================

const DB_NAME = "HammadsStudyLibrary";
const DB_VERSION = 1;
const STORE_NAME = "materials";

const SUBJECTS = [
    "Programming Fundamentals",
    "Computer Networks",
    "ICT",
    "English",
    "Islamiyat",
    "Holy Quran",
    "Math",
    "Other Materials"
];

let db;
let materials = [];
let currentPage = "dashboard";
let toastTimer;


// ==========================================
// 2. HTML ELEMENTS
// ==========================================

const $ = (selector) => document.querySelector(selector);

const uploadModal = $("#uploadModal");
const uploadForm = $("#uploadForm");
const materialFile = $("#materialFile");
const materialName = $("#materialName");
const materialSubject = $("#materialSubject");
const materialDescription = $("#materialDescription");

const toast = $("#toast");


// ==========================================
// 3. DATABASE INITIALIZATION
// ==========================================

function openDatabase() {

    return new Promise((resolve, reject) => {

        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = (event) => {

            const database = event.target.result;

            if (!database.objectStoreNames.contains(STORE_NAME)) {

                const store = database.createObjectStore(
                    STORE_NAME,
                    { keyPath: "id" }
                );

                store.createIndex("subject", "subject", {
                    unique: false
                });

                store.createIndex("date", "date", {
                    unique: false
                });

            }

        };

        request.onsuccess = () => {
            resolve(request.result);
        };

        request.onerror = () => {
            reject(request.error);
        };

        request.onblocked = () => {
            reject(new Error(
                "Database is blocked. Close other tabs using this website."
            ));
        };

    });

}


// ==========================================
// 4. DATABASE OPERATIONS
// ==========================================

function getAllMaterials() {

    return new Promise((resolve, reject) => {

        const transaction = db.transaction(STORE_NAME, "readonly");

        const store = transaction.objectStore(STORE_NAME);

        const request = store.getAll();

        request.onsuccess = () => resolve(request.result);

        request.onerror = () => reject(request.error);

    });

}


function saveMaterial(material) {

    return new Promise((resolve, reject) => {

        const transaction = db.transaction(STORE_NAME, "readwrite");

        const store = transaction.objectStore(STORE_NAME);

        store.put(material);

        transaction.oncomplete = () => resolve();

        transaction.onerror = () => reject(transaction.error);

        transaction.onabort = () => reject(
            transaction.error || new Error("Storage transaction failed.")
        );

    });

}


function deleteMaterial(id) {

    return new Promise((resolve, reject) => {

        const transaction = db.transaction(STORE_NAME, "readwrite");

        const store = transaction.objectStore(STORE_NAME);

        store.delete(id);

        transaction.oncomplete = () => resolve();

        transaction.onerror = () => reject(transaction.error);

        transaction.onabort = () => reject(transaction.error);

    });

}


// ==========================================
// 5. STORAGE PERMISSION
// ==========================================

async function requestPersistentStorage() {

    if (!navigator.storage || !navigator.storage.persist) {
        return;
    }

    try {
        await navigator.storage.persist();
    } catch (error) {
        console.warn("Persistent storage request unavailable:", error);
    }

}


async function getStorageInformation() {

    if (!navigator.storage || !navigator.storage.estimate) {

        $("#storageText").textContent = "Storage estimate unavailable";

        return;

    }

    try {

        const estimate = await navigator.storage.estimate();

        const usage = estimate.usage || 0;
        const quota = estimate.quota || 0;

        const usedMB = usage / (1024 * 1024);
        const totalMB = quota / (1024 * 1024);

        const percentage = quota > 0
            ? Math.min(100, (usage / quota) * 100)
            : 0;

        $("#storageBar").style.width = percentage + "%";

        $("#storageText").textContent =
            `${formatSize(usage)} used of ${formatSize(quota)}`;

        $("#storageUsed").textContent = formatSize(usage);

    } catch (error) {

        console.warn("Storage estimate error:", error);

    }

}


// ==========================================
// 6. HELPER FUNCTIONS
// ==========================================

function formatSize(bytes) {

    if (!bytes || bytes <= 0) return "0 MB";

    const mb = bytes / (1024 * 1024);

    if (mb < 1) {
        return (bytes / 1024).toFixed(1) + " KB";
    }

    if (mb >= 1024) {
        return (mb / 1024).toFixed(2) + " GB";
    }

    return mb.toFixed(2) + " MB";

}


function formatDate(date) {

    return new Date(date).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });

}


function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, character => {

        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];

    });

}


function getFileExtension(filename) {

    const parts = filename.split(".");

    return parts.length > 1
        ? parts.pop().toLowerCase()
        : "";

}


function getFileCategory(file) {

    const extension = getFileExtension(file.name);

    if (file.type === "application/pdf" || extension === "pdf") {
        return "pdf";
    }

    if (file.type.startsWith("image/")) {
        return "image";
    }

    const documentExtensions = [
        "doc", "docx", "txt", "rtf", "odt"
    ];

    if (documentExtensions.includes(extension)) {
        return "document";
    }

    const presentationExtensions = [
        "ppt", "pptx", "odp"
    ];

    if (presentationExtensions.includes(extension)) {
        return "presentation";
    }

    return "other";

}


function getFileLabel(filename) {

    const extension = getFileExtension(filename);

    return extension
        ? extension.toUpperCase()
        : "FILE";

}


function showToast(message) {

    clearTimeout(toastTimer);

    toast.textContent = message;

    toast.classList.add("show");

    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 3000);

}


// ==========================================
// 7. NAVIGATION
// ==========================================

function showPage(pageName) {

    const page = document.getElementById(pageName + "Page");

    if (!page) return;

    currentPage = pageName;

    document.querySelectorAll(".page").forEach(section => {
        section.classList.remove("active");
    });

    page.classList.add("active");

    document.querySelectorAll("[data-page]").forEach(button => {

        button.classList.toggle(
            "active",
            button.dataset.page === pageName
        );

    });

    const titles = {
        dashboard: "Dashboard",
        subjects: "All Subjects",
        materials: "All Materials",
        favorites: "Favorites",
        other: "Other Materials"
    };

    $("#breadcrumbTitle").textContent =
        titles[pageName] || "Dashboard";

    $("#sidebar").classList.remove("open");

    renderAll();

}


function openSubject(subject) {

    $("#subjectFilter").value =
        subject === "Other Materials" ? "Other Materials" : subject;

    $("#materialSearch").value = "";

    showPage("materials");

    renderAll();

}


// ==========================================
// 8. SUBJECT CARD GENERATOR
// ==========================================

const SUBJECT_DESCRIPTIONS = {
    "Programming Fundamentals":
        "Programming concepts, C++ and practical work.",

    "Computer Networks":
        "Networking concepts, protocols and notes.",

    "ICT":
        "Information and communication technology.",

    "English":
        "Grammar, writing, vocabulary and lectures.",

    "Islamiyat":
        "Islamic studies, lectures and notes.",

    "Holy Quran":
        "Quranic studies and learning resources.",

    "Math":
        "Mathematics, formulas and solved problems.",

    "Other Materials":
        "Books, documents and extra resources."
};


function createSubjectCard(subject, index) {

    const descriptions = SUBJECT_DESCRIPTIONS;

    const count = materials.filter(item =>
        item.subject === subject
    ).length;

    const icons = {
        "Programming Fundamentals": "&lt;/&gt;",
        "Computer Networks": "⌘",
        "ICT": "▣",
        "English": "Aa",
        "Islamiyat": "☾",
        "Holy Quran": "۞",
        "Math": "∑",
        "Other Materials": "＋"
    };

    const classes = [
        "programming-icon",
        "network-icon",
        "ict-icon",
        "english-icon",
        "islamiyat-icon",
        "quran-icon",
        "math-icon",
        "other-icon"
    ];

    return `
        <article class="subject-card" data-subject="${escapeHTML(subject)}">

            <div class="subject-card-top">

                <div class="subject-icon ${classes[index]}">
                    ${icons[subject]}
                </div>

                <span class="subject-number">
                    ${String(index + 1).padStart(2, "0")}
                </span>

            </div>

            <h3>${escapeHTML(subject)}</h3>

            <p>${escapeHTML(descriptions[subject])}</p>

            <div class="subject-card-footer">

                <span class="material-count">
                    ${count} materials
                </span>

                <span>→</span>

            </div>

        </article>
    `;

}


function renderSubjects() {

    const normalSubjects = SUBJECTS.slice(0, 7);

    $("#allSubjectsGrid").innerHTML = normalSubjects
        .map((subject, index) => createSubjectCard(subject, index))
        .join("");

    $("#subjectsGrid").innerHTML =
        SUBJECTS.map((subject, index) =>
            createSubjectCard(subject, index)
        ).join("");

    // Other Materials is already represented on the dashboard.
    // Keep the original eight-card layout.

}


// ==========================================
// 9. MATERIAL ICONS
// ==========================================

function getMaterialIcon(category) {

    const icons = {
        pdf: "PDF",
        image: "IMG",
        document: "DOC",
        presentation: "PPT",
        other: "FILE"
    };

    return icons[category] || "FILE";

}


// ==========================================
// 10. MATERIAL ROW GENERATOR
// ==========================================

function createMaterialRow(item) {

    const favoriteIcon = item.favorite ? "★" : "☆";

    return `

        <div class="material-row">

            <div class="material-file-icon">
                ${getMaterialIcon(item.category)}
            </div>

            <div class="material-info">

                <h3>${escapeHTML(item.name)}</h3>

                <p>
                    ${escapeHTML(item.subject)}
                    · ${formatSize(item.size)}
                    · ${formatDate(item.date)}
                </p>

            </div>

            <div class="material-actions">

                <button
                    class="favorite-material ${item.favorite ? "is-favorite" : ""}"
                    data-action="favorite"
                    data-id="${escapeHTML(item.id)}"
                    title="Toggle favorite"
                >${favoriteIcon}</button>

                <button
                    data-action="open"
                    data-id="${escapeHTML(item.id)}"
                >Open</button>

                <button
                    data-action="download"
                    data-id="${escapeHTML(item.id)}"
                >Download</button>

                <button
                    class="delete-material"
                    data-action="delete"
                    data-id="${escapeHTML(item.id)}"
                    title="Delete material"
                >Delete</button>

            </div>

        </div>

    `;

}


// ==========================================
// 11. RENDER MATERIAL LISTS
// ==========================================

function renderRecentMaterials() {

    const recent = [...materials]
        .sort((a, b) => b.date - a.date)
        .slice(0, 5);

    $("#recentMaterials").innerHTML =
        recent.map(createMaterialRow).join("");

    $("#recentEmpty").style.display =
        recent.length ? "none" : "block";

}


function renderAllMaterials() {

    const search = $("#materialSearch").value
        .trim()
        .toLowerCase();

    const subject = $("#subjectFilter").value;

    const category = $("#typeFilter").value;

    const filtered = materials
        .filter(item => {

            const matchesSearch =
                item.name.toLowerCase().includes(search) ||
                item.subject.toLowerCase().includes(search) ||
                (item.description || "").toLowerCase().includes(search);

            const matchesSubject =
                subject === "all" || item.subject === subject;

            const matchesCategory =
                category === "all" || item.category === category;

            return matchesSearch && matchesSubject && matchesCategory;

        })
        .sort((a, b) => b.date - a.date);

    $("#allMaterialsList").innerHTML =
        filtered.map(createMaterialRow).join("");

    $("#materialsEmpty").style.display =
        filtered.length ? "none" : "block";

}


function renderFavorites() {

    const favorites = materials
        .filter(item => item.favorite)
        .sort((a, b) => b.date - a.date);

    $("#favoritesList").innerHTML =
        favorites.map(createMaterialRow).join("");

    $("#favoritesEmpty").style.display =
        favorites.length ? "none" : "block";

}


function renderOtherMaterials() {

    const other = materials
        .filter(item => item.subject === "Other Materials")
        .sort((a, b) => b.date - a.date);

    $("#otherMaterialsList").innerHTML =
        other.map(createMaterialRow).join("");

    $("#otherEmpty").style.display =
        other.length ? "none" : "block";

}


// ==========================================
// 12. DASHBOARD STATISTICS
// ==========================================

function updateStatistics() {

    $("#totalSubjects").textContent = "7";

    $("#totalMaterials").textContent = materials.length;

    $("#totalFavorites").textContent =
        materials.filter(item => item.favorite).length;

    const totalSize = materials.reduce(
        (sum, item) => sum + item.size,
        0
    );

    $("#storageUsed").textContent = formatSize(totalSize);

}


// ==========================================
// 13. COMPLETE RENDER
// ==========================================

function renderAll() {

    renderSubjects();

    renderRecentMaterials();

    renderAllMaterials();

    renderFavorites();

    renderOtherMaterials();

    updateStatistics();

    getStorageInformation();

}


// ==========================================
// 14. UPLOAD MODAL
// ==========================================

function openUploadModal(defaultSubject = "") {

    uploadForm.reset();

    $("#selectedFileName").textContent = "No file selected";

    materialSubject.value = defaultSubject;

    uploadModal.classList.add("open");

    materialName.focus();

}


function closeUploadModal() {

    uploadModal.classList.remove("open");

    uploadForm.reset();

    $("#selectedFileName").textContent = "No file selected";

}


// ==========================================
// 15. FILE SELECTION
// ==========================================

materialFile.addEventListener("change", () => {

    const file = materialFile.files[0];

    if (!file) {

        $("#selectedFileName").textContent = "No file selected";

        return;

    }

    $("#selectedFileName").textContent =
        `${file.name} (${formatSize(file.size)})`;

    if (!materialName.value.trim()) {

        materialName.value =
            file.name.replace(/\.[^/.]+$/, "");

    }

});


// ==========================================
// 16. SAVE UPLOADED MATERIAL
// ==========================================

uploadForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    const file = materialFile.files[0];

    const name = materialName.value.trim();

    const subject = materialSubject.value;

    const description = materialDescription.value.trim();

    if (!file || !name || !subject) {

        showToast("Please complete all required fields.");

        return;

    }

    if (!SUBJECTS.includes(subject)) {

        showToast("Please select a valid subject.");

        return;

    }

    const button = $("#saveMaterialButton");

    button.disabled = true;

    button.textContent = "Saving...";

    try {

        // Check browser storage before saving.

        if (navigator.storage && navigator.storage.estimate) {

            const estimate = await navigator.storage.estimate();

            const available =
                (estimate.quota || 0) - (estimate.usage || 0);

            if (file.size > available * 0.8) {

                throw new Error(
                    "Not enough browser storage available for this file."
                );

            }

        }

        const material = {

            id: crypto.randomUUID(),

            name: name,

            subject: subject,

            description: description,

            filename: file.name,

            type: file.type,

            category: getFileCategory(file),

            size: file.size,

            date: Date.now(),

            favorite: false,

            file: file

        };

        await saveMaterial(material);

        await refreshMaterials();

        closeUploadModal();

        showToast("Material saved successfully!");

    } catch (error) {

        console.error(error);

        showToast(
            error.name === "QuotaExceededError"
                ? "Browser storage is full. Export a backup or free some space."
                : error.message || "Unable to save material."
        );

    } finally {

        button.disabled = false;

        button.textContent = "Save Material";

    }

});


// ==========================================
// 17. REFRESH MATERIALS
// ==========================================

async function refreshMaterials() {

    materials = await getAllMaterials();

    renderAll();

}


// ==========================================
// 18. DOWNLOAD FILE
// ==========================================

function downloadMaterial(item) {

    const url = URL.createObjectURL(item.file);

    const anchor = document.createElement("a");

    anchor.href = url;

    anchor.download = item.filename;

    document.body.appendChild(anchor);

    anchor.click();

    anchor.remove();

    setTimeout(() => URL.revokeObjectURL(url), 60000);

    showToast("Download started.");

}


// ==========================================
// 19. OPEN FILE
// ==========================================

function openMaterial(item) {

    const url = URL.createObjectURL(item.file);

    const newWindow = window.open(url, "_blank");

    if (!newWindow) {

        URL.revokeObjectURL(url);

        showToast("Allow pop-ups to open this material.");

        return;

    }

    setTimeout(() => URL.revokeObjectURL(url), 60000);

}


// ==========================================
// 20. FAVORITE MATERIAL
// ==========================================

async function toggleFavorite(id) {

    const item = materials.find(material =>
        material.id === id
    );

    if (!item) return;

    item.favorite = !item.favorite;

    await saveMaterial(item);

    await refreshMaterials();

    showToast(
        item.favorite
            ? "Added to favorites."
            : "Removed from favorites."
    );

}


// ==========================================
// 21. DELETE MATERIAL
// ==========================================

async function removeMaterial(id) {

    const item = materials.find(material =>
        material.id === id
    );

    if (!item) return;

    const confirmed = confirm(
        `Are you sure you want to delete "${item.name}"?`
    );

    if (!confirmed) return;

    try {

        await deleteMaterial(id);

        await refreshMaterials();

        showToast("Material deleted successfully.");

    } catch (error) {

        console.error(error);

        showToast("Unable to delete material.");

    }

}


// ==========================================
// 22. MATERIAL ACTIONS
// ==========================================

document.addEventListener("click", async (event) => {

    const button = event.target.closest("[data-action]");

    if (!button) return;

    const action = button.dataset.action;

    const id = button.dataset.id;

    const item = materials.find(material =>
        material.id === id
    );

    if (!item) return;

    try {

        if (action === "favorite") {

            await toggleFavorite(id);

        }

        else if (action === "download") {

            downloadMaterial(item);

        }

        else if (action === "open") {

            openMaterial(item);

        }

        else if (action === "delete") {

            await removeMaterial(id);

        }

    } catch (error) {

        console.error(error);

        showToast("An error occurred.");

    }

});


// ==========================================
// 23. NAVIGATION EVENTS
// ==========================================

document.addEventListener("click", (event) => {

    const pageButton = event.target.closest("[data-page]");

    if (pageButton) {

        showPage(pageButton.dataset.page);

        return;

    }

    const subjectButton = event.target.closest("[data-subject]");

    if (subjectButton) {

        openSubject(subjectButton.dataset.subject);

    }

});


// ==========================================
// 24. SEARCH AND FILTER EVENTS
// ==========================================

$("#materialSearch").addEventListener("input", renderAllMaterials);

$("#subjectFilter").addEventListener("change", renderAllMaterials);

$("#typeFilter").addEventListener("change", renderAllMaterials);


// ==========================================
// 25. UPLOAD BUTTONS
// ==========================================

$("#uploadButton").addEventListener("click", () => {
    openUploadModal();
});

$("#emptyUploadButton").addEventListener("click", () => {
    openUploadModal();
});

$("#materialsUploadButton").addEventListener("click", () => {
    openUploadModal();
});

$("#otherUploadButton").addEventListener("click", () => {
    openUploadModal("Other Materials");
});

$("#closeModal").addEventListener("click", closeUploadModal);

$("#cancelUpload").addEventListener("click", closeUploadModal);

uploadModal.addEventListener("click", (event) => {

    if (event.target === uploadModal) {
        closeUploadModal();
    }

});

document.addEventListener("keydown", (event) => {

    if (event.key === "Escape") {
        closeUploadModal();
    }

});


// ==========================================
// 26. MOBILE SIDEBAR
// ==========================================

$("#menuButton").addEventListener("click", () => {

    $("#sidebar").classList.toggle("open");

});


// ==========================================
// 27. DARK MODE
// ==========================================

function loadTheme() {

    const savedTheme = localStorage.getItem("hammad-theme");

    if (savedTheme === "dark") {

        document.body.classList.add("dark-theme");

    }

}


$("#themeButton").addEventListener("click", () => {

    document.body.classList.toggle("dark-theme");

    const isDark = document.body.classList.contains("dark-theme");

    localStorage.setItem(
        "hammad-theme",
        isDark ? "dark" : "light"
    );

});


// ==========================================
// 28. BACKUP AND RESTORE CONTROLS
// ==========================================

function createBackupControls() {

    const actions = $(".topbar-actions");

    const backupButton = document.createElement("button");

    backupButton.className = "icon-button";

    backupButton.textContent = "↓";

    backupButton.title = "Export backup";

    backupButton.id = "backupButton";

    actions.insertBefore(
        backupButton,
        $("#themeButton")
    );

    const restoreButton = document.createElement("button");

    restoreButton.className = "icon-button";

    restoreButton.textContent = "↑";

    restoreButton.title = "Import backup";

    restoreButton.id = "restoreButton";

    actions.insertBefore(
        restoreButton,
        $("#themeButton")
    );

    const input = document.createElement("input");

    input.type = "file";

    input.accept = ".json,application/json";

    input.id = "restoreInput";

    input.hidden = true;

    document.body.appendChild(input);

    backupButton.addEventListener("click", exportBackup);

    restoreButton.addEventListener("click", () => input.click());

    input.addEventListener("change", importBackup);

}


// ==========================================
// 29. EXPORT BACKUP
// ==========================================

function blobToBase64(blob) {

    return new Promise((resolve, reject) => {

        const reader = new FileReader();

        reader.onload = () => {

            const result = reader.result;

            resolve(result.split(",")[1]);

        };

        reader.onerror = () => reject(reader.error);

        reader.readAsDataURL(blob);

    });

}


async function exportBackup() {

    if (!materials.length) {

        showToast("There are no materials to back up.");

        return;

    }

    try {

        showToast("Preparing your backup...");

        const backupMaterials = [];

        for (const item of materials) {

            backupMaterials.push({

                ...item,

                file: await blobToBase64(item.file)

            });

        }

        const backup = {

            application: "Hammad's Website",

            version: 1,

            exportedAt: new Date().toISOString(),

            materials: backupMaterials

        };

        const blob = new Blob(
            [JSON.stringify(backup)],
            { type: "application/json" }
        );

        const url = URL.createObjectURL(blob);

        const anchor = document.createElement("a");

        anchor.href = url;

        anchor.download =
            "hammad-website-backup-" +
            new Date().toISOString().slice(0, 10) +
            ".json";

        document.body.appendChild(anchor);

        anchor.click();

        anchor.remove();

        URL.revokeObjectURL(url);

        showToast("Backup exported successfully!");

    } catch (error) {

        console.error(error);

        showToast("Backup failed. Try with fewer or smaller files.");

    }

}


// ==========================================
// 30. IMPORT BACKUP
// ==========================================

function base64ToBlob(base64, type) {

    const binary = atob(base64);

    const bytes = new Uint8Array(binary.length);

    for (let i = 0; i < binary.length; i++) {

        bytes[i] = binary.charCodeAt(i);

    }

    return new Blob([bytes], { type: type || "" });

}


async function importBackup(event) {

    const file = event.target.files[0];

    if (!file) return;

    try {

        const text = await file.text();

        const backup = JSON.parse(text);

        if (
            backup.application !== "Hammad's Website" ||
            backup.version !== 1 ||
            !Array.isArray(backup.materials)
        ) {

            throw new Error("Invalid backup file.");

        }

        if (backup.materials.length > 5000) {

            throw new Error("Backup contains too many records.");

        }

        const confirmed = confirm(
            `Import ${backup.materials.length} materials? ` +
            "Existing materials with the same IDs will be replaced."
        );

        if (!confirmed) return;

        const imported = [];

        for (const item of backup.materials) {

            if (
                !item.id ||
                !item.name ||
                !SUBJECTS.includes(item.subject) ||
                typeof item.file !== "string"
            ) {

                throw new Error("Backup contains invalid material records.");

            }

            if (
                !Number.isFinite(item.size) ||
                item.size < 0 ||
                item.size > 1024 * 1024 * 1024
            ) {

                throw new Error("A backup file has an invalid size.");

            }

            imported.push({

                ...item,

                file: base64ToBlob(item.file, item.type)

            });

        }

        const existingIds = new Set(
            materials.map(item => item.id)
        );

        const newMaterials = imported.filter(item =>
            !existingIds.has(item.id)
        );

        const incomingSize = imported.reduce(
            (sum, item) => sum + item.size,
            0
        );

        if (navigator.storage && navigator.storage.estimate) {

            const estimate = await navigator.storage.estimate();

            const available =
                (estimate.quota || 0) - (estimate.usage || 0);

            if (incomingSize > available * 0.8) {

                throw new Error(
                    "Not enough browser storage available for this backup."
                );

            }

        }

        for (const item of imported) {

            await saveMaterial(item);

        }

        await refreshMaterials();

        showToast(
            `${imported.length} backup records processed successfully.`
        );

    } catch (error) {

        console.error(error);

        showToast(error.message || "Unable to import backup.");

    } finally {

        event.target.value = "";

    }

}


// ==========================================
// 31. APPLICATION INITIALIZATION
// ==========================================

async function initializeApp() {

    try {

        loadTheme();

        createBackupControls();

        await requestPersistentStorage();

        db = await openDatabase();

        await refreshMaterials();

        showToast("Hammad's Website is ready!");

        console.log(
            "Hammad's Website initialized successfully."
        );

    } catch (error) {

        console.error("Application initialization failed:", error);

        document.body.innerHTML = `

            <div style="
                max-width:600px;
                margin:100px auto;
                padding:30px;
                font-family:Arial,sans-serif;
                text-align:center;
            ">

                <h2>Unable to start the Study Library</h2>

                <p style="margin-top:15px;color:#777">
                    ${escapeHTML(error.message)}
                </p>

                <p style="margin-top:15px">
                    Please use an updated browser and make sure
                    JavaScript and IndexedDB are enabled.
                </p>

                <button onclick="location.reload()" style="
                    margin-top:20px;
                    padding:12px 20px;
                    background:#214f40;
                    color:white;
                    border:0;
                    border-radius:7px;
                    cursor:pointer;
                ">
                    Reload Website
                </button>

            </div>

        `;

    }

}


// ==========================================
// 32. START APPLICATION
// ==========================================

initializeApp();
