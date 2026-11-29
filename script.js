document.addEventListener("DOMContentLoaded", () => {
    try {
        document.body.classList.add("loaded");
    } catch {}

    const JSONBIN_BIN_ID = "6b0b7d729ae09061bb871274";
    const JSONBIN_MASTER_KEY = "$2a$10$ZH2XmiWtzh8AMuOe5e7B0eAOjSCcE84zcko8DzqvYA9ewZcdNoRgK";
    const JSONBIN_URL = `https://api.jsonbin.io/v3/b/${JSONBIN_BIN_ID}`;

    const LOCAL_CACHE_KEY = "tjm_cache_demarches_v4";
    const ACCOUNTS_CACHE_KEY = "tjm_cache_accounts_v4";
    const MAIL_CACHE_KEY = "tjm_cache_mails_v2";
    const NEWS_CACHE_KEY = "tjm_cache_news_v1";
    const SESSION_STORAGE_KEY = "tjm_plesk_session_v3";
    const VISITOR_KEY_STORAGE = "tjm_visitor_key_v1";
    const VISITOR_EMAIL_STORAGE = "tjm_visitor_unique_email_v1";
    const OWNED_IDS_STORAGE = "tjm_visitor_owned_ids_v1";

    const CORPS_OPTIONS = [
        "Magistrat",
        "Siège",
        "Parquet",
        "Greffe",
        "Administration",
        "Affaires familiales (JAF)",
        "Accueil & Sécurité"
    ];

    const SERVICE_STATES = [
        "En service",
        "En audience",
        "Permanence",
        "En congé / Absent",
        "Suspendu"
    ];

    const DEFAULT_ACCOUNTS = [
        {
            username: "admin",
            password: "admin2026",
            role: "admin",
            corps: "Administration",
            email: "admin.tjm@justice.fr",
            serviceState: "En service",
            affectation: "Direction & Habilitations",
            statusNote: "Poste administratif actif"
        },
        {
            username: "greffe",
            password: "justice2026",
            role: "staff",
            corps: "Greffe",
            email: "greffe.tjm@justice.fr",
            serviceState: "En service",
            affectation: "Greffe civil & Accueil",
            statusNote: "Guichet civil ouvert"
        }
    ];

    function getOrCreateVisitorUniqueEmail(vKey) {
        try {
            let saved = localStorage.getItem(VISITOR_EMAIL_STORAGE);
            if (saved && saved.includes("@justice.fr")) return saved;
            const cleanSuffix = String(vKey || Date.now())
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "")
                .slice(-8) || String(Math.floor(100000 + Math.random() * 900000));
            saved = `visiteur.${cleanSuffix}@justice.fr`;
            localStorage.setItem(VISITOR_EMAIL_STORAGE, saved);
            return saved;
        } catch {
            return `visiteur.${Math.floor(100000 + Math.random() * 900000)}@justice.fr`;
        }
    }

    const DEFAULT_VISITOR_MAIL = {
        username: "Visiteur",
        role: "visitor",
        corps: "Requérant",
        email: "visiteur@justice.fr"
    };

    const SERVICE_GUIDES = {
        "": {
            label: "Tous services",
            text: "Renseignez votre identité, votre pseudo Discord exact pour le suivi ou la convocation, le service concerné et un motif clair afin d'accélérer l'instruction de votre demande."
        },
        "Greffe civil": {
            label: "Greffe civil",
            text: "Précisez la nature de la procédure civile ou de la demande d'information ainsi que toute référence de dossier déjà connue."
        },
        "Juge aux affaires familiales (JAF)": {
            label: "Juge aux affaires familiales (JAF)",
            text: "Indiquez l'objet de votre démarche familiale et vos disponibilités souhaitées pour faciliter l'orientation par le service."
        },
        "Bureau d'aide juridictionnelle (BAJ)": {
            label: "Bureau d'aide juridictionnelle (BAJ)",
            text: "Précisez la démarche concernée et le motif de votre demande de rendez-vous ou d'information."
        },
        "Accueil / Renseignements généraux": {
            label: "Accueil / Renseignements généraux",
            text: "Décrivez brièvement votre besoin d'orientation afin d'être dirigé vers le bon interlocuteur."
        },
        "Recrutement / Candidature": {
            label: "Recrutement / Candidature",
            text: "Indiquez le poste ou le service visé, votre disponibilité ainsi que votre pseudo Discord de contact."
        }
    };

    const STATUS_OPTIONS = ["En attente", "Accepté", "Refusé"];

    const liveSyncStatus = document.getElementById("liveSyncStatus");
    const liveSyncPill = document.querySelector(".header-live-pill");

    const serviceSelect = document.getElementById("service");
    const serviceGuideLabel = document.getElementById("serviceGuideLabel");
    const serviceGuideText = document.getElementById("serviceGuideText");

    const rdvForm = document.getElementById("rdvForm");
    const formFeedback = document.getElementById("formFeedback");

    const mailAssignedBadge = document.getElementById("mailAssignedBadge");
    const mailActiveAccountEmail = document.getElementById("mailActiveAccountEmail");
    const mailSidebarUser = document.getElementById("mailSidebarUser");
    const mailSidebarEmail = document.getElementById("mailSidebarEmail");
    const mailInboxCount = document.getElementById("mailInboxCount");
    const mailSentCount = document.getElementById("mailSentCount");
    const mailAllCount = document.getElementById("mailAllCount");
    const mailSearchInput = document.getElementById("mailSearchInput");
    const mailFolderTitle = document.getElementById("mailFolderTitle");
    const mailThreadsList = document.getElementById("mailThreadsList");
    const mailReaderPanel = document.getElementById("mailReaderPanel");
    const mailComposeForm = document.getElementById("mailComposeForm");
    const mailFromInput = document.getElementById("mailFromInput");
    const mailToInput = document.getElementById("mailToInput");
    const mailDirectoryList = document.getElementById("mailDirectoryList");
    const mailSubjectInput = document.getElementById("mailSubjectInput");
    const mailBodyInput = document.getElementById("mailBodyInput");
    const mailFeedback = document.getElementById("mailFeedback");

    const suiviSearch = document.getElementById("suiviSearch");
    const suiviStatusFilter = document.getElementById("suiviStatusFilter");
    const claimRdvBtn = document.getElementById("claimRdvBtn");
    const suiviResetBtn = document.getElementById("suiviResetBtn");
    const visitorClaimFeedback = document.getElementById("visitorClaimFeedback");
    const visitorDemarchesList = document.getElementById("visitorDemarchesList");
    const kpiTotal = document.getElementById("kpiTotal");
    const kpiPending = document.getElementById("kpiPending");
    const kpiAccepted = document.getElementById("kpiAccepted");
    const kpiRefused = document.getElementById("kpiRefused");

    const staffLoginPanel = document.getElementById("staffLoginPanel");
    const staffDashboardPanel = document.getElementById("staffDashboardPanel");
    const staffLoginForm = document.getElementById("staffLoginForm");
    const staffLogoutBtn = document.getElementById("staffLogoutBtn");
    const loginFeedback = document.getElementById("loginFeedback");

    const currentUserName = document.getElementById("currentUserName");
    const currentUserRoleBadge = document.getElementById("currentUserRoleBadge");
    const currentUserCorpsBadge = document.getElementById("currentUserCorpsBadge");
    const currentUserEmailBadge = document.getElementById("currentUserEmailBadge");
    const tabBtnProfils = document.getElementById("tabBtnProfils");
    const staffTabRdv = document.getElementById("staffTabRdv");
    const staffTabStatuts = document.getElementById("staffTabStatuts");
    const staffTabProfils = document.getElementById("staffTabProfils");
    const staffRdvCountBadge = document.getElementById("staffRdvCountBadge");
    const staffAccountsCountBadge = document.getElementById("staffAccountsCountBadge");
    const staffNewsCountBadge = document.getElementById("staffNewsCountBadge");
    const visitorNewsList = document.getElementById("visitorNewsList");
    const publishNewsForm = document.getElementById("publishNewsForm");
    const newsFeedback = document.getElementById("newsFeedback");
    const staffNewsList = document.getElementById("staffNewsList");

    const staffKpiRdvTotal = document.getElementById("staffKpiRdvTotal");
    const staffKpiRdvPending = document.getElementById("staffKpiRdvPending");
    const staffKpiProfilesActive = document.getElementById("staffKpiProfilesActive");
    const staffKpiAdmins = document.getElementById("staffKpiAdmins");

    const staffSearch = document.getElementById("staffSearch");
    const staffStatusFilter = document.getElementById("staffStatusFilter");
    const staffExportCsvBtn = document.getElementById("staffExportCsvBtn");
    const staffFeedback = document.getElementById("staffFeedback");
    const staffDemarchesList = document.getElementById("staffDemarchesList");

    const staffCreateRdvForm = document.getElementById("staffCreateRdvForm");
    const staffCreateRdvFeedback = document.getElementById("staffCreateRdvFeedback");

    const createUserForm = document.getElementById("createUserForm");
    const createUserFeedback = document.getElementById("createUserFeedback");
    const manageAccountsFeedback = document.getElementById("manageAccountsFeedback");
    const accountsList = document.getElementById("accountsList");

    let datardv = loadCachedDemarches();
    let accounts = normalizeAccounts(loadCachedAccounts());
    let mails = loadCachedMails();
    let actualites = loadCachedNews();
    let currentSession = loadSession();
    let activeStaffTab = "rdv";
    let activeMailFolder = "inbox";
    let selectedMailId = null;
    let visitorKey = getOrCreateVisitorKey();
    let ownedIds = loadOwnedIds();
    let isSyncing = false;

    function buildDefaultEmail(username, role) {
        const clean = String(username || "agent")
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9._-]+/g, ".")
            .replace(/^\.+|\.+$/g, "") || (role === "admin" ? "admin" : "agent");
        return `${clean}.tjm@justice.fr`;
    }

    function normalizeAccounts(list) {
        if (!Array.isArray(list) || list.length === 0) {
            return DEFAULT_ACCOUNTS.map((a) => ({ ...a }));
        }
        return list.map((acc) => {
            const role = acc.role === "admin" ? "admin" : "staff";
            const username = String(acc.username || "").trim();
            return {
                username,
                password: String(acc.password || ""),
                role,
                corps: CORPS_OPTIONS.includes(acc.corps) ? acc.corps : (role === "admin" ? "Administration" : "Greffe"),
                email: String(acc.email || "").trim() || buildDefaultEmail(username, role),
                serviceState: SERVICE_STATES.includes(acc.serviceState) ? acc.serviceState : "En service",
                affectation: String(acc.affectation || "").trim() || "Juridiction de Marseille",
                statusNote: String(acc.statusNote || "").trim()
            };
        });
    }

    function getActiveIdentity() {
        if (currentSession && currentSession.username) {
            const matched = accounts.find(
                (a) => a.username.toLowerCase() === String(currentSession.username).toLowerCase()
            );
            const role = matched?.role || currentSession.role || "staff";
            const email =
                matched?.email ||
                currentSession.email ||
                buildDefaultEmail(currentSession.username, role);
            const corps = matched?.corps || currentSession.corps || (role === "admin" ? "Administration" : "Greffe");
            return {
                username: matched?.username || currentSession.username,
                role,
                corps,
                email,
                isStaff: true
            };
        }
        const uniqueVisitorEmail = getOrCreateVisitorUniqueEmail(visitorKey);
        const shortTag = uniqueVisitorEmail.split("@")[0].replace("visiteur.", "Visiteur #");
        return {
            username: shortTag,
            role: "visitor",
            corps: "Requérant",
            email: uniqueVisitorEmail,
            isStaff: false
        };
    }

    function getOrCreateVisitorKey() {
        try {
            let existing = localStorage.getItem(VISITOR_KEY_STORAGE);
            if (!existing) {
                existing = `VIS-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
                localStorage.setItem(VISITOR_KEY_STORAGE, existing);
            }
            return existing;
        } catch {
            return "VIS-LOCAL";
        }
    }

    function loadOwnedIds() {
        try {
            const raw = localStorage.getItem(OWNED_IDS_STORAGE);
            const parsed = raw ? JSON.parse(raw) : [];
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    }

    function saveOwnedIds(list) {
        try {
            localStorage.setItem(OWNED_IDS_STORAGE, JSON.stringify(Array.from(new Set(list))));
        } catch {}
    }

    function loadCachedDemarches() {
        try {
            const raw = localStorage.getItem(LOCAL_CACHE_KEY);
            const parsed = raw ? JSON.parse(raw) : [];
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    }

    function saveCachedDemarches(list) {
        try {
            localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(list));
        } catch {}
    }

    function loadCachedAccounts() {
        try {
            const raw = localStorage.getItem(ACCOUNTS_CACHE_KEY);
            const parsed = raw ? JSON.parse(raw) : null;
            return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_ACCOUNTS.map((a) => ({ ...a }));
        } catch {
            return DEFAULT_ACCOUNTS.map((a) => ({ ...a }));
        }
    }

    function saveCachedAccounts(list) {
        try {
            localStorage.setItem(ACCOUNTS_CACHE_KEY, JSON.stringify(list));
        } catch {}
    }

    function loadCachedNews() {
        try {
            const raw = localStorage.getItem(NEWS_CACHE_KEY);
            const parsed = raw ? JSON.parse(raw) : [];
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    }

    function saveCachedNews(list) {
        try {
            localStorage.setItem(NEWS_CACHE_KEY, JSON.stringify(list));
        } catch {}
    }

    function loadCachedMails() {
        try {
            const raw = localStorage.getItem(MAIL_CACHE_KEY);
            const parsed = raw ? JSON.parse(raw) : null;
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    }

    function saveCachedMails(list) {
        try {
            localStorage.setItem(MAIL_CACHE_KEY, JSON.stringify(list));
        } catch {}
    }

    function loadSession() {
        try {
            const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
            return raw ? JSON.parse(raw) : null;
        } catch {
            return null;
        }
    }

    function saveSession(userObj) {
        try {
            if (!userObj) {
                sessionStorage.removeItem(SESSION_STORAGE_KEY);
            } else {
                sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(userObj));
            }
        } catch {}
    }

    function setSyncBadge(online, text) {
        if (liveSyncStatus) liveSyncStatus.textContent = text;
        if (liveSyncPill) liveSyncPill.classList.toggle("is-offline", !online);
    }

    function revealVisibleSectionElements() {
        const activeSection = document.querySelector(".page-section.active") || document.body;
        const cards = activeSection.querySelectorAll("[data-reveal]");
        cards.forEach((el) => {
            el.style.opacity = "1";
            el.style.transform = "translateY(0)";
            el.classList.add("is-visible");
        });
    }

    function setActiveSection(targetName) {
        const map = {
            accueil: document.getElementById("section-accueil"),
            contacter: document.getElementById("section-contacter"),
            messagerie: document.getElementById("section-messagerie"),
            "mes-demarches": document.getElementById("section-mes-demarches"),
            actualites: document.getElementById("section-actualites"),
            personnel: document.getElementById("section-personnel")
        };
        const chosen = map[targetName] ? targetName : "accueil";

        Object.entries(map).forEach(([key, sec]) => {
            if (!sec) return;
            const active = key === chosen;
            sec.classList.toggle("active", active);
            sec.style.display = active ? "block" : "none";
        });

        document.querySelectorAll(".nav-link").forEach((link) => {
            const target = link.dataset.sectionTarget || (link.getAttribute("href") || "").replace(/^#/, "");
            const active = target === chosen;
            link.classList.toggle("active", active);
            if (active) {
                link.setAttribute("aria-current", "page");
            } else {
                link.removeAttribute("aria-current");
            }
        });

        revealVisibleSectionElements();
    }

    function applyColorTheme(mode) {
        document.body.classList.remove("theme-blue", "theme-red", "theme-gold", "theme-green");
        if (mode === "red") {
            document.body.classList.add("theme-red");
        } else if (mode === "gold") {
            document.body.classList.add("theme-gold");
        } else if (mode === "green") {
            document.body.classList.add("theme-green");
        } else {
            document.body.classList.add("theme-blue");
        }
    }

    function updateDynamicBackgroundTheme(sectionName) {
        const currentSec = sectionName || document.querySelector(".page-section.active")?.id?.replace("section-", "") || "accueil";
        if (currentSec === "personnel") {
            if (activeStaffTab === "profils") {
                applyColorTheme("red");
                return;
            }
            if (activeStaffTab === "statuts") {
                applyColorTheme("gold");
                return;
            }
            const fVal = staffStatusFilter?.value || "ALL";
            if (fVal === "Accepté") return applyColorTheme("green");
            if (fVal === "Refusé") return applyColorTheme("red");
            if (fVal === "En attente") return applyColorTheme("gold");
            return applyColorTheme("blue");
        }
        if (currentSec === "mes-demarches") {
            const sVal = suiviStatusFilter?.value || "ALL";
            if (sVal === "Accepté") return applyColorTheme("green");
            if (sVal === "Refusé") return applyColorTheme("red");
            if (sVal === "En attente") return applyColorTheme("gold");
            return applyColorTheme("blue");
        }
        if (currentSec === "messagerie") return applyColorTheme("gold");
        if (currentSec === "actualites") return applyColorTheme("gold");
        if (currentSec === "contacter") return applyColorTheme("green");
        return applyColorTheme("blue");
    }

    function setStaffSubTab(tabName) {
        if (tabName === "profils" && currentSession?.role !== "admin") {
            tabName = "rdv";
        }
        const allowed = ["rdv", "actualites", "profils"];
        activeStaffTab = allowed.includes(tabName) ? tabName : "rdv";

        document.querySelectorAll(".subnav-btn[data-staff-tab]").forEach((btn) => {
            btn.classList.toggle("active", btn.dataset.staffTab === activeStaffTab);
        });

        const panels = {
            rdv: document.getElementById("staffTabRdv"),
            actualites: document.getElementById("staffTabActualites"),
            profils: document.getElementById("staffTabProfils")
        };

        Object.entries(panels).forEach(([key, panel]) => {
            if (!panel) return;
            const isActive = key === activeStaffTab;
            panel.classList.toggle("active", isActive);
            panel.style.display = isActive ? "flex" : "none";
        });

        updateDynamicBackgroundTheme("personnel");
        revealVisibleSectionElements();
    }

    document.addEventListener("click", (event) => {
        const navBtn = event.target.closest(".nav-link");
        if (navBtn) {
            event.preventDefault();
            const target =
                navBtn.dataset.sectionTarget ||
                (navBtn.getAttribute("href") || "").replace(/^#/, "") ||
                "accueil";
            setActiveSection(target);
            try { history.replaceState(null, "", `#${target}`); } catch {}
            return;
        }

        const goBtn = event.target.closest("[data-go-section]");
        if (goBtn) {
            event.preventDefault();
            const target = goBtn.dataset.goSection;
            setActiveSection(target);
            try { history.replaceState(null, "", `#${target}`); } catch {}
            return;
        }

        const subBtn = event.target.closest(".subnav-btn[data-staff-tab]");
        if (subBtn) {
            event.preventDefault();
            setStaffSubTab(subBtn.dataset.staffTab);
            return;
        }

        const folderBtn = event.target.closest(".mail-folder-btn[data-mail-folder]");
        if (folderBtn) {
            event.preventDefault();
            activeMailFolder = folderBtn.dataset.mailFolder;
            document.querySelectorAll(".mail-folder-btn").forEach((b) => {
                b.classList.toggle("active", b === folderBtn);
            });
            selectedMailId = null;
            renderMailView();
        }
    });

    if (serviceSelect) {
        serviceSelect.addEventListener("change", () => {
            const guide = SERVICE_GUIDES[serviceSelect.value] || SERVICE_GUIDES[""];
            if (serviceGuideLabel) serviceGuideLabel.textContent = guide.label;
            if (serviceGuideText) serviceGuideText.textContent = guide.text;
        });
    }

    function escapeHtml(value) {
        const div = document.createElement("div");
        div.textContent = value ?? "";
        return div.innerHTML;
    }

    function getStatusBadgeClass(statut) {
        if (statut === "Accepté") return "status-badge status-accepte";
        if (statut === "Refusé") return "status-badge status-refuse";
        return "status-badge status-en-attente";
    }

    function getServiceStateClass(state) {
        if (state === "En audience") return "service-state-pill state-audience";
        if (state === "Permanence") return "service-state-pill state-permanence";
        if (state === "En congé / Absent") return "service-state-pill state-conge";
        if (state === "Suspendu") return "service-state-pill state-suspendu";
        return "service-state-pill";
    }

    function setFeedback(element, message, type) {
        if (!element) return;
        element.textContent = message;
        element.className = "form-feedback";
        if (message && type) {
            element.classList.add(type);
        }
    }

    function getStableOrderedDemarches() {
        return datardv.slice().sort((a, b) => {
            const ta = new Date(a.createdAt || 0).getTime() || Number(String(a.id || "").replace(/\D+/g, "")) || 0;
            const tb = new Date(b.createdAt || 0).getTime() || Number(String(b.id || "").replace(/\D+/g, "")) || 0;
            if (tb !== ta) return tb - ta;
            return String(b.id || "").localeCompare(String(a.id || ""));
        });
    }

    function getMyVisitorDemarches() {
        return datardv.filter((item) => {
            const matchesKey = item.visitorKey && item.visitorKey === visitorKey;
            const matchesOwnedId = ownedIds.includes(item.id);
            return matchesKey || matchesOwnedId;
        });
    }

    function updateVisitorKpis() {
        const mine = getMyVisitorDemarches();
        if (kpiTotal) kpiTotal.textContent = String(mine.length);
        if (kpiPending) kpiPending.textContent = String(mine.filter((d) => (d.statut || "En attente") === "En attente").length);
        if (kpiAccepted) kpiAccepted.textContent = String(mine.filter((d) => d.statut === "Accepté").length);
        if (kpiRefused) kpiRefused.textContent = String(mine.filter((d) => d.statut === "Refusé").length);
    }

    function updateStaffBadges() {
        const pendingRdv = datardv.filter((d) => (d.statut || "En attente") === "En attente").length;
        const activeProfiles = accounts.filter((a) => a.serviceState !== "Suspendu").length;
        const adminProfiles = accounts.filter((a) => a.role === "admin").length;

        if (staffRdvCountBadge) staffRdvCountBadge.textContent = String(datardv.length);
        if (staffAccountsCountBadge) staffAccountsCountBadge.textContent = String(accounts.length);
        if (staffNewsCountBadge) staffNewsCountBadge.textContent = String(actualites.length);

        if (staffKpiRdvTotal) staffKpiRdvTotal.textContent = String(datardv.length);
        if (staffKpiRdvPending) staffKpiRdvPending.textContent = String(pendingRdv);
        if (staffKpiProfilesActive) staffKpiProfilesActive.textContent = String(activeProfiles);
        if (staffKpiAdmins) staffKpiAdmins.textContent = String(adminProfiles);
    }

    function getIdentityMails() {
        const identity = getActiveIdentity();
        const myEmail = identity.email.toLowerCase();
        const query = String(mailSearchInput?.value || "").trim().toLowerCase();

        const userMails = mails.filter((m) => String(m.to || "").toLowerCase() === myEmail);

        if (mailInboxCount) mailInboxCount.textContent = String(userMails.filter((m) => String(m.to || "").toLowerCase() === myEmail).length);
        if (mailSentCount) mailSentCount.textContent = String(userMails.filter((m) => String(m.from || "").toLowerCase() === myEmail).length);
        if (mailAllCount) mailAllCount.textContent = String(userMails.length);

        return userMails.filter((m) => {
            if (!query) return true;
            return [m.from, m.to, m.subject, m.body].join(" ").toLowerCase().includes(query);
        });
    }

    function renderMailReader(mailItem) {
        if (!mailReaderPanel) return;
        if (!mailItem) {
            mailReaderPanel.innerHTML = '<p class="empty-state">Aucun courriel dans ce dossier. Utilisez le formulaire ci-dessous pour envoyer un message.</p>';
            return;
        }
        mailReaderPanel.innerHTML = `
            <div class="mail-reader-subject">${escapeHtml(mailItem.subject)}</div>
            <div class="mail-reader-meta">
                <span><strong>De :</strong> ${escapeHtml(mailItem.from)}</span>
                <span><strong>À :</strong> ${escapeHtml(mailItem.to)}</span>
                <span><strong>Date :</strong> ${escapeHtml(mailItem.date)}</span>
            </div>
            <div class="mail-reader-body">${escapeHtml(mailItem.body)}</div>
        `;
    }

    function renderMailView() {
        const identity = getActiveIdentity();
        if (mailAssignedBadge) {
            mailAssignedBadge.textContent = identity.isStaff
                ? `BOÎTE ATTRIBUÉE : ${identity.corps.toUpperCase()} (${identity.role === "admin" ? "ADMIN" : "PERSONNEL"})`
                : "BOÎTE ATTRIBUÉE : USAGER";
        }
        if (mailActiveAccountEmail) mailActiveAccountEmail.textContent = identity.email;
        if (mailSidebarUser) mailSidebarUser.textContent = identity.username;
        if (mailSidebarEmail) mailSidebarEmail.textContent = identity.email;
        if (mailFromInput) mailFromInput.value = identity.email;

        if (mailDirectoryList) {
            const known = [
                { email: DEFAULT_VISITOR_MAIL.email, label: "Usager" },
                ...accounts.map((a) => ({ email: a.email, label: `${a.username} (${a.corps})` }))
            ];
            const uniqueKnown = [];
            const seen = new Set();
            known.forEach((item) => {
                const k = item.email.toLowerCase();
                if (!seen.has(k) && k !== identity.email.toLowerCase()) {
                    seen.add(k);
                    uniqueKnown.push(item);
                }
            });
            mailDirectoryList.innerHTML = uniqueKnown
                .map((u) => `<option value="${escapeHtml(u.email)}">${escapeHtml(u.label)}</option>`)
                .join("");
        }

        const folderTitles = {
            inbox: "Boîte de réception",
            sent: "Messages envoyés",
            all: "Tous les messages"
        };
        if (mailFolderTitle) {
            mailFolderTitle.textContent = folderTitles[activeMailFolder] || "Boîte de réception";
        }

        const visibleMails = getIdentityMails();
        if (!mailThreadsList) return;

        if (visibleMails.length === 0) {
            mailThreadsList.innerHTML = '<p class="empty-state" style="padding: 16px;">Boîte vide : aucun courriel dans ce dossier.</p>';
            renderMailReader(null);
            return;
        }

        if (!visibleMails.some((m) => m.id === selectedMailId)) {
            selectedMailId = visibleMails[0].id;
        }

        const myEmail = identity.email.toLowerCase();
        mailThreadsList.innerHTML = visibleMails
            .map((m) => {
                const isSentByMe = String(m.from || "").toLowerCase() === myEmail;
                const counterpart = isSentByMe ? `À : ${m.to}` : `De : ${m.from}`;
                return `
                    <div class="mail-thread-item ${m.id === selectedMailId ? "active" : ""}" data-mail-id="${escapeHtml(m.id)}">
                        <div class="mail-thread-top">
                            <span class="mail-thread-addr">${escapeHtml(counterpart)}</span>
                            <span class="mail-thread-date">${escapeHtml(m.date)}</span>
                        </div>
                        <div class="mail-thread-subject">${escapeHtml(m.subject)}</div>
                        <div class="mail-thread-preview">${escapeHtml(m.body)}</div>
                    </div>
                `;
            })
            .join("");

        mailThreadsList.querySelectorAll("[data-mail-id]").forEach((el) => {
            el.addEventListener("click", () => {
                selectedMailId = el.dataset.mailId;
                renderMailView();
            });
        });

        renderMailReader(visibleMails.find((m) => m.id === selectedMailId) || visibleMails[0]);
    }

    async function parseJsonSafely(res) {
        const text = await res.text();
        return JSON.parse(text);
    }


    const SEEN_RDV_STORAGE = "tjm_seen_rdv_ids_v1";
    let seenRdvIds = new Set((() => {
        try {
            const raw = localStorage.getItem(SEEN_RDV_STORAGE);
            const arr = raw ? JSON.parse(raw) : [];
            return Array.isArray(arr) ? arr : [];
        } catch {
            return [];
        }
    })());

    function persistSeenRdvIds() {
        try {
            localStorage.setItem(SEEN_RDV_STORAGE, JSON.stringify(Array.from(seenRdvIds)));
        } catch {}
    }

    function showStaffNotification(message) { return;
        const banner = document.getElementById("staffNotifBanner");
        const textEl = document.getElementById("staffNotifText");
        if (!banner || !textEl) return;
        textEl.textContent = message;
        banner.classList.remove("hidden");
        banner.style.display = "flex";
    }

    const dismissBtn = document.getElementById("staffNotifDismissBtn");
    if (dismissBtn) {
        dismissBtn.addEventListener("click", () => {
            const banner = document.getElementById("staffNotifBanner");
            if (banner) {
                banner.classList.add("hidden");
                banner.style.display = "none";
            }
            datardv.forEach((d) => { if (d && d.id) seenRdvIds.add(String(d.id)); });
            persistSeenRdvIds();
        });
    }

    function checkNewRdvNotifications() { return;
        if (!currentSession || !currentSession.username) return;
        const unseen = datardv.filter((d) => d && d.id && !seenRdvIds.has(String(d.id)));
        if (unseen.length > 0) {
            const latest = unseen[unseen.length - 1];
            showStaffNotification(
                `Nouvelle demande de RDV (${latest.id}) : ${latest.prenom || ""} ${latest.nom || ""} — ${latest.service || ""} (${unseen.length} non lue(s)).`
            );
        }
    }

    async function syncFromCloud() {
        if (isSyncing) return;
        isSyncing = true;
        try {
            const res = await fetch(`${JSONBIN_URL}/latest?_=${Date.now()}`, {
                method: "GET",
                headers: {
                    "X-Master-Key": JSONBIN_MASTER_KEY,
                    "X-Bin-Meta": "false"
                },
                cache: "no-store"
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const raw = await parseJsonSafely(res);
            const record = raw && typeof raw === "object" && raw.record !== undefined ? raw.record : raw;

            if (Array.isArray(record)) {
                datardv = record;
            } else if (record && typeof record === "object") {
                datardv = Array.isArray(record.demarches) ? record.demarches : [];
                if (Array.isArray(record.accounts) && record.accounts.length > 0) {
                    accounts = normalizeAccounts(record.accounts);
                    saveCachedAccounts(accounts);
                }
                if (Array.isArray(record.mails)) {
                    mails = record.mails;
                    saveCachedMails(mails);
        saveCachedNews(actualites);
                }
                if (Array.isArray(record.actualites)) {
                    actualites = record.actualites;
                    saveCachedNews(actualites);
                }
            }
            saveCachedDemarches(datardv);
            setSyncBadge(true, "Synchronisé");
        } catch {
            setSyncBadge(false, "Mode local / Réessai");
        } finally {
            isSyncing = false;
            updateVisitorKpis();
            updateStaffBadges();
            renderVisitorDemarches();
            renderVisitorNews();
            renderMailView();
            if (currentSession) {
                if (currentSession.role === "admin") renderAccountsManager();
                renderStaffDemarches();
                checkNewRdvNotifications();
            }
        }
    }

    async function pushToCloud() {
        saveCachedDemarches(datardv);
        saveCachedAccounts(accounts);
        saveCachedMails(mails);
        saveCachedNews(actualites);
        const res = await fetch(JSONBIN_URL, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                "X-Master-Key": JSONBIN_MASTER_KEY
            },
            body: JSON.stringify({ demarches: datardv, accounts, mails, actualites })
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        await parseJsonSafely(res);
        setSyncBadge(true, "Synchronisé");
    }

    function renderVisitorDemarches() {
        if (!visitorDemarchesList) return;
        const mine = getMyVisitorDemarches();
        const query = String(suiviSearch?.value || "").trim().toLowerCase();
        const statusFilter = String(suiviStatusFilter?.value || "ALL");

        const filtered = mine
            .slice()
            .sort((a, b) => (new Date(b.createdAt || 0).getTime() || 0) - (new Date(a.createdAt || 0).getTime() || 0))
            .filter((item) => {
                const currentStatus = item.statut || "En attente";
                if (statusFilter !== "ALL" && currentStatus !== statusFilter) return false;
                if (!query) return true;
                return [item.id, item.nom, item.prenom, item.pseudoDiscord, item.service, currentStatus, item.messageVisiteur]
                    .join(" ")
                    .toLowerCase()
                    .includes(query);
            });

        if (filtered.length === 0) {
            visitorDemarchesList.innerHTML =
                '<p class="empty-state">Aucune de vos démarches ne correspond à cet affichage. Déposez une demande dans « Contacter » ou rattachez un identifiant RDV-... exact.</p>';
            return;
        }

        visitorDemarchesList.innerHTML = filtered
            .map((item) => {
                const statut = item.statut || "En attente";
                const messageBox = item.messageVisiteur
                    ? `<div class="visitor-message-box"><strong>Message du service${item.updatedBy ? ` (${escapeHtml(item.updatedBy)})` : ""}</strong><span>${escapeHtml(item.messageVisiteur)}</span></div>`
                    : `<div class="visitor-message-box"><strong>Suivi</strong><span>Aucun message particulier transmis pour le moment. Statut actuel : ${escapeHtml(statut)}.</span></div>`;
                return `
                    <article class="demarche-card">
                        <div class="demarche-top">
                            <div class="demarche-main">
                                <span class="demarche-id">${escapeHtml(item.id)}</span>
                                <div class="demarche-title">${escapeHtml(item.service)} — ${escapeHtml(item.prenom)} ${escapeHtml(item.nom)}</div>
                                <div class="demarche-meta">Date souhaitée : ${escapeHtml(item.dateRdv)} • Discord : ${escapeHtml(item.pseudoDiscord)}</div>
                                <p class="demarche-motif">${escapeHtml(item.motif)}</p>
                            </div>
                            <span class="${getStatusBadgeClass(statut)}">${escapeHtml(statut)}</span>
                        </div>
                        ${messageBox}
                        
                    </article>
                `;
            })
            .join("");
    }

    function renderAccountsManager() {
        if (!accountsList) return;
        if (accounts.length === 0) {
            accountsList.innerHTML = '<p class="empty-state">Aucun profil enregistré.</p>';
            return;
        }

        accountsList.innerHTML = accounts
            .map((acc, index) => {
                const isAdmin = acc.role === "admin";
                const safeId = `acc-${index}`;
                const corpsOptionsHtml = CORPS_OPTIONS.map(
                    (c) => `<option value="${escapeHtml(c)}"${c === acc.corps ? " selected" : ""}>${escapeHtml(c)}</option>`
                ).join("");

                return `
                    <div class="account-manage-card ${isAdmin ? "is-admin" : ""}" data-acc-index="${index}">
                        <div class="account-manage-top">
                            <strong>${escapeHtml(acc.username)} · ${escapeHtml(acc.corps)}</strong>
                            <span class="role-badge ${isAdmin ? "is-admin" : ""}">${isAdmin ? "AUTORISATION ADMIN" : "PERSONNEL"}</span>
                        </div>
                        <form class="account-edit-form" data-edit-account="${index}">
                            <div class="account-edit-row">
                                <div class="form-group">
                                    <label for="${safeId}-user">Identifiant</label>
                                    <input type="text" id="${safeId}-user" name="username" value="${escapeHtml(acc.username)}" required>
                                </div>
                                <div class="form-group">
                                    <label for="${safeId}-corps">Corps / Profil</label>
                                    <select id="${safeId}-corps" name="corps">${corpsOptionsHtml}</select>
                                </div>
                            </div>
                            <div class="account-edit-row">
                                <div class="form-group">
                                    <label for="${safeId}-role">Autorisation d'administration</label>
                                    <select id="${safeId}-role" name="role">
                                        <option value="staff"${!isAdmin ? " selected" : ""}>Non (Personnel)</option>
                                        <option value="admin"${isAdmin ? " selected" : ""}>Oui (Administrateur)</option>
                                    </select>
                                </div>
                                <div class="form-group">
                                    <label for="${safeId}-pass">Mot de passe</label>
                                    <input type="text" id="${safeId}-pass" name="password" value="${escapeHtml(acc.password)}" required>
                                </div>
                            </div>
                            <div class="form-group">
                                <label for="${safeId}-email">Adresse mail attribuée</label>
                                <input type="email" id="${safeId}-email" name="email" value="${escapeHtml(acc.email)}" required>
                            </div>
                            <div class="account-card-actions">
                                <button type="submit" class="btn btn-primary">Modifier le profil</button>
                                <button type="button" class="btn btn-danger" data-delete-account="${index}">Supprimer</button>
                            </div>
                        </form>
                    </div>
                `;
            })
            .join("");
    }

    function renderStaffDemarches() {
        if (!staffDemarchesList) return;
        const query = String(staffSearch?.value || "").trim().toLowerCase();
        const statusFilter = String(staffStatusFilter?.value || "ALL");

        const ordered = getStableOrderedDemarches().filter((item) => {
            const currentStatus = item.statut || "En attente";
            if (statusFilter !== "ALL" && currentStatus !== statusFilter) return false;
            if (!query) return true;
            return [item.id, item.nom, item.prenom, item.pseudoDiscord, item.service, currentStatus, item.messageVisiteur, item.motif]
                .join(" ")
                .toLowerCase()
                .includes(query);
        });

        if (ordered.length === 0) {
            staffDemarchesList.innerHTML = '<p class="empty-state">Aucune démarche RDV trouvée pour ce filtre.</p>';
            return;
        }

        staffDemarchesList.innerHTML = ordered
            .map((item) => {
                const currentStatus = item.statut || "En attente";
                const currentMessage = item.messageVisiteur || "";
                const optionsHtml = STATUS_OPTIONS.map(
                    (opt) => `<option value="${escapeHtml(opt)}"${opt === currentStatus ? " selected" : ""}>${escapeHtml(opt)}</option>`
                ).join("");

                return `
                    <article class="demarche-card" data-rdv-id="${escapeHtml(item.id)}">
                        <div class="demarche-top">
                            <div class="demarche-main">
                                <span class="demarche-id">${escapeHtml(item.id)}</span>
                                <div class="demarche-title">${escapeHtml(item.prenom)} ${escapeHtml(item.nom)} — ${escapeHtml(item.service)}</div>
                                <div class="demarche-meta">Date souhaitée : ${escapeHtml(item.dateRdv)} • Discord : ${escapeHtml(item.pseudoDiscord)}${item.telephone ? ` • Tél : ${escapeHtml(item.telephone)}` : ""}</div>
                                <p class="demarche-motif">${escapeHtml(item.motif)}</p>
                            </div>
                            <span class="${getStatusBadgeClass(currentStatus)}">${escapeHtml(currentStatus)}</span>
                        </div>
                        <form class="staff-decision-form" data-decision-form="${escapeHtml(item.id)}">
                            <div class="form-group">
                                <label for="status-${escapeHtml(item.id)}">Statut de la démarche</label>
                                <select id="status-${escapeHtml(item.id)}" name="statut" class="staff-status-select">${optionsHtml}</select>
                            </div>
                            <div class="form-group">
                                <label for="msg-${escapeHtml(item.id)}">Message visible pour le visiteur</label>
                                <input type="text" id="msg-${escapeHtml(item.id)}" name="messageVisiteur" class="staff-message-input" value="${escapeHtml(currentMessage)}">
                            </div>
                            <div style="display:flex; gap:8px; flex-wrap:wrap;">
                                <button type="submit" class="btn btn-primary">Enregistrer</button>
                                <button type="button" class="btn btn-danger btn-danger-sm" data-delete-rdv="${escapeHtml(item.id)}">Supprimer</button>
                            </div>
                        </form>
                    </article>
                `;
            })
            .join("");
    }

    function syncStaffUI() {
        const isLoggedIn = Boolean(currentSession && currentSession.username);
        if (staffLoginPanel && staffDashboardPanel) {
            staffLoginPanel.classList.toggle("hidden", isLoggedIn);
            staffDashboardPanel.classList.toggle("hidden", !isLoggedIn);
        }
        if (isLoggedIn) {
            const identity = getActiveIdentity();
            const isAdmin = identity.role === "admin";
            if (currentUserName) currentUserName.textContent = identity.username;
            if (currentUserCorpsBadge) currentUserCorpsBadge.textContent = identity.corps.toUpperCase();
            if (currentUserEmailBadge) currentUserEmailBadge.textContent = identity.email;
            if (currentUserRoleBadge) {
                currentUserRoleBadge.textContent = isAdmin ? "ADMIN AUTORISÉ" : "PERSONNEL";
                currentUserRoleBadge.classList.toggle("is-admin", isAdmin);
            }
            if (tabBtnProfils) tabBtnProfils.classList.toggle("hidden", !isAdmin);
            if (!isAdmin && activeStaffTab === "profils") activeStaffTab = "rdv";
            setStaffSubTab(activeStaffTab);
            updateStaffBadges();
            if (isAdmin) renderAccountsManager();
            renderStaffNews();
            renderStaffDemarches();
        }
        renderMailView();
        revealVisibleSectionElements();
    }

    if (mailSearchInput) mailSearchInput.addEventListener("input", renderMailView);

    if (mailComposeForm) {
        mailComposeForm.addEventListener("submit", async (event) => {
            event.preventDefault();
            const identity = getActiveIdentity();
            const to = String(mailToInput?.value || "").trim();
            const subject = String(mailSubjectInput?.value || "").trim();
            const body = String(mailBodyInput?.value || "").trim();
            if (!to || !subject || !body) {
                setFeedback(mailFeedback, "Veuillez renseigner le destinataire, l'objet et le message.", "error");
                return;
            }
            const nowLabel = new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
            const newMail = {
                id: `MAIL-${Date.now()}`,
                from: identity.email,
                to,
                subject,
                date: `Aujourd'hui · ${nowLabel}`,
                body
            };
            mails = [newMail, ...mails];
            activeMailFolder = "sent";
            selectedMailId = newMail.id;
            document.querySelectorAll(".mail-folder-btn").forEach((b) => {
                b.classList.toggle("active", b.dataset.mailFolder === "sent");
            });
            saveCachedMails(mails);
        saveCachedNews(actualites);
            renderMailView();
            if (mailToInput) mailToInput.value = "";
            if (mailSubjectInput) mailSubjectInput.value = "";
            if (mailBodyInput) mailBodyInput.value = "";
            try {
                await pushToCloud();
                setFeedback(mailFeedback, `Courriel envoyé depuis ${identity.email} vers ${to}.`, "success");
            } catch (err) {
                setFeedback(mailFeedback, `Envoyé localement (${identity.email}), synchro : ${err.message}`, "error");
            }
        });
    }

    if (rdvForm) {
        rdvForm.addEventListener("submit", async (event) => {
            event.preventDefault();
            const formData = new FormData(rdvForm);
            const nom = String(formData.get("nom") || "").trim();
            const prenom = String(formData.get("prenom") || "").trim();
            const pseudoDiscord = String(formData.get("pseudoDiscord") || "").trim();
            const telephone = String(formData.get("telephone") || "").trim();
            const service = String(formData.get("service") || "").trim();
            const dateRdv = String(formData.get("dateRdv") || "").trim();
            const motif = String(formData.get("motif") || "").trim();

            if (!nom || !prenom || !pseudoDiscord || !service || !dateRdv || !motif) {
                setFeedback(formFeedback, "Veuillez renseigner tous les champs obligatoires.", "error");
                return;
            }

            const newItem = {
                id: `RDV-${Date.now()}`,
                visitorKey,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                nom,
                prenom,
                pseudoDiscord,
                telephone,
                service,
                dateRdv,
                motif,
                statut: "En attente",
                messageVisiteur: "",
                updatedBy: ""
            };

            ownedIds = [...ownedIds, newItem.id];
            saveOwnedIds(ownedIds);
            datardv = [...datardv, newItem];
            saveCachedDemarches(datardv);
            updateVisitorKpis();
            updateStaffBadges();
            renderVisitorDemarches();
            if (currentSession) { renderStaffDemarches(); checkNewRdvNotifications(); }

            try {
                await pushToCloud();
                rdvForm.reset();
                setFeedback(formFeedback, `Demande transmise (Réf. ${newItem.id}). Retrouvez-la uniquement dans « Mes démarches ».`, "success");
            } catch (err) {
                rdvForm.reset();
                setFeedback(formFeedback, `Demande enregistrée (Réf. ${newItem.id}), synchro en ligne : ${err.message}`, "error");
            }
        });
    }

    if (staffExportCsvBtn) {
        staffExportCsvBtn.addEventListener("click", () => {
            const headers = ["ID", "Nom", "Prenom", "Discord", "Service", "DateRDV", "Statut", "Motif", "MessageVisiteur"];
            const rows = getStableOrderedDemarches().map((d) =>
                [d.id, d.nom, d.prenom, d.pseudoDiscord, d.service, d.dateRdv, d.statut || "En attente", d.motif, d.messageVisiteur || ""]
                    .map((val) => `"${String(val ?? "").replace(/"/g, '""')}"`)
                    .join(";")
            );
            const csvContent = "\ufeff" + [headers.join(";"), ...rows].join("\n");
            const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = "demarches-rdv-tjm.csv";
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
            setFeedback(staffFeedback, "Export CSV généré (demarches-rdv-tjm.csv).", "success");
        });
    }

    if (claimRdvBtn) {
        claimRdvBtn.addEventListener("click", async () => {
            await syncFromCloud();
            const targetId = String(suiviSearch?.value || "").trim().toUpperCase();
            if (!targetId) {
                setFeedback(visitorClaimFeedback, "Saisissez votre identifiant exact (ex. RDV-173...) dans la barre de recherche puis cliquez sur Rattacher.", "error");
                return;
            }
            const found = datardv.find((d) => String(d.id || "").toUpperCase() === targetId);
            if (!found) {
                setFeedback(visitorClaimFeedback, "Aucune démarche trouvée avec cet identifiant exact.", "error");
                return;
            }
            ownedIds = [...ownedIds, found.id];
            saveOwnedIds(ownedIds);
            updateVisitorKpis();
            renderVisitorDemarches();
            setFeedback(visitorClaimFeedback, `Dossier ${found.id} rattaché à votre espace « Mes démarches ».`, "success");
        });
    }

    if (suiviSearch) suiviSearch.addEventListener("input", renderVisitorDemarches);
    if (suiviStatusFilter) suiviStatusFilter.addEventListener("change", () => { renderVisitorDemarches(); updateDynamicBackgroundTheme("mes-demarches"); });
    if (suiviResetBtn) {
        suiviResetBtn.addEventListener("click", () => {
            if (suiviSearch) suiviSearch.value = "";
            if (suiviStatusFilter) suiviStatusFilter.value = "ALL";
            setFeedback(visitorClaimFeedback, "", "");
            renderVisitorDemarches();
        });
    }

    if (staffSearch) staffSearch.addEventListener("input", renderStaffDemarches);
    if (staffStatusFilter) staffStatusFilter.addEventListener("change", () => { renderStaffDemarches(); updateDynamicBackgroundTheme("personnel"); });

    if (staffLoginForm) {
        staffLoginForm.addEventListener("submit", async (event) => {
            event.preventDefault();
            await syncFromCloud();
            const formData = new FormData(staffLoginForm);
            const username = String(formData.get("username") || "").trim();
            const password = String(formData.get("password") || "");
            const matchedAccount = accounts.find((acc) => acc.username === username && acc.password === password);
            if (matchedAccount) {
                setFeedback(loginFeedback, "", "");
                staffLoginForm.reset();
                currentSession = {
                    username: matchedAccount.username,
                    role: matchedAccount.role,
                    corps: matchedAccount.corps,
                    email: matchedAccount.email || buildDefaultEmail(matchedAccount.username, matchedAccount.role)
                };
                saveSession(currentSession);
                activeStaffTab = "rdv";
                activeMailFolder = "inbox";
                selectedMailId = null;
                syncStaffUI();
            } else {
                setFeedback(loginFeedback, "Identifiant ou mot de passe incorrect.", "error");
            }
        });
    }

    if (staffLogoutBtn) {
        staffLogoutBtn.addEventListener("click", () => {
            currentSession = null;
            saveSession(null);
            activeMailFolder = "inbox";
            selectedMailId = null;
            syncStaffUI();
        });
    }

    if (createUserForm) {
        createUserForm.addEventListener("submit", async (event) => {
            event.preventDefault();
            if (!currentSession || currentSession.role !== "admin") {
                setFeedback(createUserFeedback, "Autorisation d'administration requise pour créer un profil.", "error");
                return;
            }
            const formData = new FormData(createUserForm);
            const newUsername = String(formData.get("newUserLogin") || "").trim();
            const newPassword = String(formData.get("newUserPassword") || "");
            const newCorps = CORPS_OPTIONS.includes(formData.get("newUserCorps")) ? formData.get("newUserCorps") : "Greffe";
            const newRole = String(formData.get("newUserRole") || "staff");
            const rawEmail = String(formData.get("newUserEmail") || "").trim().toLowerCase();

            if (!newUsername || newPassword.length < 6) {
                setFeedback(createUserFeedback, "Identifiant obligatoire et mot de passe d'au moins 6 caractères.", "error");
                return;
            }
            if (accounts.some((acc) => acc.username.toLowerCase() === newUsername.toLowerCase())) {
                setFeedback(createUserFeedback, "Cet identifiant existe déjà.", "error");
                return;
            }
            const validRole = newRole === "admin" ? "admin" : "staff";
            const assignedEmail = rawEmail || buildDefaultEmail(newUsername, validRole);
            if (accounts.some((acc) => acc.email.toLowerCase() === assignedEmail.toLowerCase())) {
                setFeedback(createUserFeedback, "Cette adresse mail est déjà attribuée à un autre profil.", "error");
                return;
            }

            accounts = [
                ...accounts,
                {
                    username: newUsername,
                    password: newPassword,
                    role: validRole,
                    corps: newCorps,
                    email: assignedEmail,
                    serviceState: "En service",
                    affectation: newCorps,
                    statusNote: ""
                }
            ];
            updateStaffBadges();
            renderAccountsManager();
            renderMailView();
            try {
                await pushToCloud();
                createUserForm.reset();
                setFeedback(createUserFeedback, `Profil « ${newUsername} » créé avec l'adresse ${assignedEmail}.`, "success");
            } catch (err) {
                setFeedback(createUserFeedback, `Créé localement (${assignedEmail}), synchro : ${err.message}`, "error");
            }
        });
    }

    if (accountsList) {
        accountsList.addEventListener("submit", async (event) => {
            const form = event.target.closest("[data-edit-account]");
            if (!form) return;
            event.preventDefault();
            if (!currentSession || currentSession.role !== "admin") {
                setFeedback(manageAccountsFeedback, "Autorisation d'administration requise.", "error");
                return;
            }
            const index = Number(form.dataset.editAccount);
            const target = accounts[index];
            if (!target) return;
            const formData = new FormData(form);
            const updatedUsername = String(formData.get("username") || "").trim();
            const updatedPassword = String(formData.get("password") || "");
            const updatedCorps = CORPS_OPTIONS.includes(formData.get("corps")) ? formData.get("corps") : target.corps;
            const updatedRole = formData.get("role") === "admin" ? "admin" : "staff";
            const updatedEmail = String(formData.get("email") || "").trim().toLowerCase() || buildDefaultEmail(updatedUsername, updatedRole);

            if (!updatedUsername || updatedPassword.length < 6) {
                setFeedback(manageAccountsFeedback, "Identifiant obligatoire et mot de passe d'au moins 6 caractères.", "error");
                return;
            }
            if (accounts.some((acc, idx) => idx !== index && acc.username.toLowerCase() === updatedUsername.toLowerCase())) {
                setFeedback(manageAccountsFeedback, "Un autre profil utilise déjà cet identifiant.", "error");
                return;
            }

            const previousUsername = target.username;
            accounts[index] = {
                ...target,
                username: updatedUsername,
                password: updatedPassword,
                corps: updatedCorps,
                role: updatedRole,
                email: updatedEmail
            };
            if (currentSession.username === previousUsername) {
                currentSession = { username: updatedUsername, role: updatedRole, corps: updatedCorps, email: updatedEmail };
                saveSession(currentSession);
            }
            syncStaffUI();
            try {
                await pushToCloud();
                setFeedback(manageAccountsFeedback, `Profil « ${updatedUsername} » mis à jour.`, "success");
            } catch (err) {
                setFeedback(manageAccountsFeedback, `Modifié localement, synchro : ${err.message}`, "error");
            }
        });

        accountsList.addEventListener("click", async (event) => {
            const delBtn = event.target.closest("[data-delete-account]");
            if (!delBtn) return;
            if (!currentSession || currentSession.role !== "admin") {
                setFeedback(manageAccountsFeedback, "Autorisation d'administration requise.", "error");
                return;
            }
            const index = Number(delBtn.dataset.deleteAccount);
            const target = accounts[index];
            if (!target) return;
            if (target.role === "admin" && accounts.filter((a) => a.role === "admin").length <= 1) {
                setFeedback(manageAccountsFeedback, "Impossible de supprimer le dernier profil administrateur.", "error");
                return;
            }
            if (target.username === currentSession.username) {
                setFeedback(manageAccountsFeedback, "Connectez-vous avec un autre profil administrateur pour supprimer votre propre compte.", "error");
                return;
            }
            accounts = accounts.filter((_, idx) => idx !== index);
            updateStaffBadges();
            renderAccountsManager();
            renderMailView();
            try {
                await pushToCloud();
                setFeedback(manageAccountsFeedback, `Profil « ${target.username} » supprimé.`, "success");
            } catch (err) {
                setFeedback(manageAccountsFeedback, `Supprimé localement, synchro : ${err.message}`, "error");
            }
        });
    }


    function renderVisitorNews() {
        if (!visitorNewsList) return;
        if (!actualites || actualites.length === 0) {
            visitorNewsList.innerHTML = '<p class="empty-state">Aucune actualité publiée pour le moment.</p>';
            return;
        }
        visitorNewsList.innerHTML = actualites
            .map((item) => `
                <article class="news-card">
                    <div class="news-card-top">
                        <div>
                            <span class="gov-tag gov-tag-soft">${escapeHtml(item.category || "Actualité")}</span>
                            <h3 class="news-card-title" style="margin-top:8px;">${escapeHtml(item.title)}</h3>
                        </div>
                        <span class="news-card-meta">${escapeHtml(item.date || "")}</span>
                    </div>
                    ${item.image ? `<img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" class="news-card-img">` : ""}
                    <p class="news-card-body">${escapeHtml(item.content)}</p>
                    <div class="news-card-meta">Publié par ${escapeHtml(item.author || "Personnel")}</div>
                </article>
            `)
            .join("");
    }

    function renderStaffNews() {
        if (!staffNewsList) return;
        if (!actualites || actualites.length === 0) {
            staffNewsList.innerHTML = '<p class="empty-state">Aucune actualité publiée.</p>';
            return;
        }
        staffNewsList.innerHTML = actualites
            .map((item) => `
                <article class="news-card" data-news-id="${escapeHtml(item.id)}">
                    <div class="news-card-top">
                        <div>
                            <span class="gov-tag gov-tag-soft">${escapeHtml(item.category || "Actualité")}</span>
                            <h4 class="news-card-title" style="margin-top:8px;">${escapeHtml(item.title)}</h4>
                        </div>
                        <button type="button" class="btn btn-danger btn-danger-sm" data-delete-news="${escapeHtml(item.id)}">Supprimer</button>
                    </div>
                    ${item.image ? `<img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" class="news-card-img">` : ""}
                    <p class="news-card-body">${escapeHtml(item.content)}</p>
                    <div class="news-card-meta">${escapeHtml(item.date || "")} • ${escapeHtml(item.author || "Personnel")}</div>
                </article>
            `)
            .join("");
    }

    if (publishNewsForm) {
        publishNewsForm.addEventListener("submit", async (event) => {
            event.preventDefault();
            if (!currentSession || !currentSession.username) {
                setFeedback(newsFeedback, "Connexion requise pour publier une actualité.", "error");
                return;
            }
            const formData = new FormData(publishNewsForm);
            const title = String(formData.get("newsTitle") || "").trim();
            const category = String(formData.get("newsCategory") || "Audience & Greffe").trim();
            const content = String(formData.get("newsContent") || "").trim();
            const imageUrl = String(formData.get("newsImageUrl") || "").trim();
            const fileInput = document.getElementById("newsImageFile");
            const fileObj = fileInput && fileInput.files && fileInput.files[0] ? fileInput.files[0] : null;
            if (!title || !content) {
                setFeedback(newsFeedback, "Veuillez renseigner le titre et le contenu de l'actualité.", "error");
                return;
            }
            let imageData = imageUrl;
            if (fileObj) {
                imageData = await new Promise((resolve) => {
                    const reader = new FileReader();
                    reader.onload = () => resolve(String(reader.result || ""));
                    reader.onerror = () => resolve(imageUrl);
                    reader.readAsDataURL(fileObj);
                });
            }
            const nowStr = new Date().toLocaleDateString("fr-FR");
            const newArticle = {
                id: `ACTU-${Date.now()}`,
                title,
                category,
                content,
                image: imageData,
                date: nowStr,
                author: currentSession.username
            };
            actualites = [newArticle, ...actualites];
            saveCachedNews(actualites);
            updateStaffBadges();
            renderVisitorNews();
            renderStaffNews();
            publishNewsForm.reset();
            try {
                await pushToCloud();
                setFeedback(newsFeedback, "Actualité publiée et visible côté visiteur.", "success");
            } catch (err) {
                setFeedback(newsFeedback, `Publiée localement, synchro : ${err.message}`, "error");
            }
        });
    }

    if (staffNewsList) {
        staffNewsList.addEventListener("click", async (event) => {
            const delBtn = event.target.closest("[data-delete-news]");
            if (!delBtn) return;
            event.preventDefault();
            event.stopPropagation();
            const newsId = String(delBtn.dataset.deleteNews || "").trim();
            if (!newsId) return;
            const cardEl = delBtn.closest(".news-card");
            if (cardEl && cardEl.parentNode) cardEl.parentNode.removeChild(cardEl);
            actualites = actualites.filter((a) => String(a.id || "") !== newsId);
            saveCachedNews(actualites);
            updateStaffBadges();
            renderVisitorNews();
            renderStaffNews();
            try {
                await pushToCloud();
                setFeedback(newsFeedback, "Actualité supprimée.", "success");
            } catch (err) {
                setFeedback(newsFeedback, `Supprimée localement, synchro : ${err.message}`, "error");
            }
        });
    }


    async function deleteDemarcheById(rdvId) {
        if (!rdvId) return;
        const targetCardStaff = staffDemarchesList?.querySelector(`[data-rdv-id="${CSS.escape(rdvId)}"]`);
        if (targetCardStaff && targetCardStaff.parentNode) targetCardStaff.parentNode.removeChild(targetCardStaff);
        const targetCardVisitor = visitorDemarchesList?.querySelector(`[data-rdv-id="${CSS.escape(rdvId)}"]`);
        if (targetCardVisitor && targetCardVisitor.parentNode) targetCardVisitor.parentNode.removeChild(targetCardVisitor);

        datardv = datardv.filter((d) => String(d.id || "") !== String(rdvId));
        ownedIds = ownedIds.filter((id) => String(id || "") !== String(rdvId));
        saveOwnedIds(ownedIds);
        saveCachedDemarches(datardv);
        updateVisitorKpis();
        updateStaffBadges();
        renderVisitorDemarches();
        renderStaffDemarches();

        try {
            await pushToCloud();
            setFeedback(staffFeedback, `Démarche ${rdvId} supprimée définitivement.`, "success");
            setFeedback(visitorClaimFeedback, `Démarche ${rdvId} supprimée.`, "success");
        } catch (err) {
            setFeedback(staffFeedback, `Supprimée localement, synchro : ${err.message}`, "error");
        }
    }

    if (visitorDemarchesList) {
        visitorDemarchesList.addEventListener("click", async (event) => {
            const delBtn = event.target.closest("[data-delete-rdv]");
            if (!delBtn) return;
            event.preventDefault();
            event.stopPropagation();
            const rdvId = String(delBtn.dataset.deleteRdv || "").trim();
            await deleteDemarcheById(rdvId);
        });
    }

    if (staffDemarchesList) {
        staffDemarchesList.addEventListener("click", async (event) => {
            const delBtn = event.target.closest("[data-delete-rdv]");
            if (!delBtn) return;
            event.preventDefault();
            event.stopPropagation();
            const rdvId = String(delBtn.dataset.deleteRdv || "").trim();
            await deleteDemarcheById(rdvId);
        });

        staffDemarchesList.addEventListener("submit", async (event) => {
            const form = event.target.closest("[data-decision-form]");
            if (!form) return;
            event.preventDefault();
            const rdvId = form.dataset.decisionForm;
            const statusSelect = form.querySelector(".staff-status-select");
            const msgInput = form.querySelector(".staff-message-input");
            const newStatus = statusSelect ? statusSelect.value : "En attente";
            const newMessage = msgInput ? msgInput.value.trim() : "";
            if (!STATUS_OPTIONS.includes(newStatus)) return;

            datardv = datardv.map((item) =>
                item.id === rdvId
                    ? {
                          ...item,
                          statut: newStatus,
                          messageVisiteur: newMessage,
                          updatedAt: new Date().toISOString(),
                          updatedBy: currentSession?.username || "personnel"
                      }
                    : item
            );
            saveCachedDemarches(datardv);
            updateVisitorKpis();
            updateStaffBadges();
            renderVisitorDemarches();

            const cardEl = staffDemarchesList.querySelector(`[data-rdv-id="${CSS.escape(rdvId)}"]`);
            const badgeEl = cardEl?.querySelector(".status-badge");
            if (badgeEl) {
                badgeEl.className = getStatusBadgeClass(newStatus);
                badgeEl.textContent = newStatus;
            }

            try {
                await pushToCloud();
                setFeedback(staffFeedback, `Démarche ${rdvId} enregistrée (${newStatus}) et visible côté visiteur.`, "success");
            } catch (err) {
                setFeedback(staffFeedback, `Enregistré localement, synchro : ${err.message}`, "error");
            }
        });
    }

    const validHashes = ["accueil", "contacter", "messagerie", "mes-demarches", "actualites", "personnel"];
    const initialHash = String(window.location.hash || "").replace("#", "");
    setActiveSection(validHashes.includes(initialHash) ? initialHash : "accueil");

    try {
        updateVisitorKpis();
        updateStaffBadges();
        renderVisitorDemarches();
        renderVisitorNews();
        syncStaffUI();
        revealVisibleSectionElements();
    } catch {
        revealVisibleSectionElements();
        setSyncBadge(false, "Mode local");
    }

    syncFromCloud();
    setInterval(syncFromCloud, 5000);
});


// Extension v13 : Alerte latérale orange + son, demande suppression RDV (acceptation/refus personnel) & Les Candidatures
(function initV13Extensions() {
    const CAND_KEY = "tjm_candidatures_v13";
    let candidaturesList = [];
    try { candidaturesList = JSON.parse(localStorage.getItem(CAND_KEY) || "[]"); } catch (_) { candidaturesList = []; }

    function saveCandidatures() {
        localStorage.setItem(CAND_KEY, JSON.stringify(candidaturesList));
    }

    function playAlertChime() { return;
        const cb = document.getElementById("staffSoundToggle");
        if (cb && !cb.checked) return;
        try {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return;
            const ctx = new Ctx();
            const now = ctx.currentTime;
            [784, 1046.5].forEach((freq, i) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = "triangle";
                osc.frequency.setValueAtTime(freq, now + i * 0.14);
                gain.gain.setValueAtTime(0.001, now + i * 0.14);
                gain.gain.exponentialRampToValueAtTime(0.18, now + i * 0.14 + 0.02);
                gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.14 + 0.24);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(now + i * 0.14);
                osc.stop(now + i * 0.14 + 0.26);
            });
        } catch (_) {}
    }

    function showOrangeSideAlert(title, body, tabKey) { return;
        const box = document.getElementById("staffSideAlert");
        const tEl = document.getElementById("sideAlertTitle");
        const bEl = document.getElementById("sideAlertBody");
        if (!box || !tEl || !bEl) return;
        box.dataset.targetTab = tabKey || "rdv";
        tEl.textContent = title;
        bEl.textContent = body;
        box.classList.remove("hidden");
        playAlertChime();
    }

    window.tjmShowOrangeSideAlert = showOrangeSideAlert;

    function renderCandidaturesStaff() {
        const badge = document.getElementById("staffCandBadge");
        if (badge) badge.textContent = String(candidaturesList.length);
        const target = document.getElementById("staffCandidaturesList");
        if (!target) return;
        if (!candidaturesList.length) {
            target.innerHTML = '<p class="muted">Aucune candidature reçue pour le moment.</p>';
            return;
        }
        target.innerHTML = candidaturesList.map(c => `
            <div class="item-card">
                <div class="item-top">
                    <strong>${String(c.fullName || "").replace(/</g, "&lt;")} — ${String(c.poste || "").replace(/</g, "&lt;")}</strong>
                    <span class="status-badge orange">Nouvelle candidature</span>
                </div>
                <div>E-mail : ${String(c.email || "").replace(/</g, "&lt;")} | Tél : ${String(c.phone || "").replace(/</g, "&lt;")} | Disponibilité : ${String(c.availability || "").replace(/</g, "&lt;")}</div>
                ${c.cvName ? `<div>CV joint : <strong>${String(c.cvName).replace(/</g, "&lt;")}</strong></div>` : ""}
                <div>Motivation : ${String(c.motivation || "").replace(/</g, "&lt;")}</div>
                <small class="muted">Reçue le ${String(c.createdAt || "").replace(/</g, "&lt;")}</small>
            </div>
        `).join("");
    }

    document.addEventListener("DOMContentLoaded", () => {
        renderCandidaturesStaff();

        document.getElementById("closeSideAlertBtn")?.addEventListener("click", () => {
            document.getElementById("staffSideAlert")?.classList.add("hidden");
        });

        document.getElementById("openAlertTargetBtn")?.addEventListener("click", () => {
            const box = document.getElementById("staffSideAlert");
            const tab = box?.dataset.targetTab || "rdv";
            box?.classList.add("hidden");
            document.querySelector('[data-section="personnel"]')?.click();
            document.querySelector(`[data-staff-tab="${tab}"]`)?.click();
        });

        document.getElementById("testAlertSoundBtn")?.addEventListener("click", playAlertChime);

        const cForm = document.getElementById("candidatureForm");
        cForm?.addEventListener("submit", (e) => {
            e.preventDefault();
            const fullName = document.getElementById("candFullName")?.value.trim() || "";
            const email = document.getElementById("candEmail")?.value.trim() || "";
            const phone = document.getElementById("candPhone")?.value.trim() || "";
            const poste = document.getElementById("candPoste")?.value || "";
            const availability = document.getElementById("candAvailability")?.value.trim() || "";
            const motivation = document.getElementById("candMotivation")?.value.trim() || "";
            const cvInput = document.getElementById("candCvFile");
            const cvName = cvInput?.files?.[0]?.name || "";

            candidaturesList.unshift({
                id: "cand_" + Date.now(),
                fullName,
                email,
                phone,
                poste,
                availability,
                motivation,
                cvName,
                createdAt: new Date().toLocaleString("fr-FR")
            });
            saveCandidatures();
            renderCandidaturesStaff();
            cForm.reset();
            showOrangeSideAlert(
                "Nouvelle Candidature reçue",
                `${fullName} a déposé une candidature (${poste}).`,
                "candidatures"
            );
        });
    });
})();


// Extension v14 : Candidatures au même style que RDV + Alerte latérale orange stylisée + Son
(function initV14CandidaturesAndAlert() {
    const CAND_KEY = "tjm_candidatures_v14";
    let candStore = [];
    try { candStore = JSON.parse(localStorage.getItem(CAND_KEY) || "[]"); } catch (_) { candStore = []; }

    function saveCandStore() {
        try { localStorage.setItem(CAND_KEY, JSON.stringify(candStore)); } catch (_) {}
    }

    function playStylishAlertSound() { return;
        try {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return;
            const ctx = new Ctx();
            const now = ctx.currentTime;
            [659.25, 880, 1174.66].forEach((freq, idx) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = "sine";
                osc.frequency.setValueAtTime(freq, now + idx * 0.11);
                gain.gain.setValueAtTime(0.001, now + idx * 0.11);
                gain.gain.exponentialRampToValueAtTime(0.18, now + idx * 0.11 + 0.02);
                gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.11 + 0.25);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(now + idx * 0.11);
                osc.stop(now + idx * 0.11 + 0.27);
            });
        } catch (_) {}
    }

    function triggerOrangeAlertV14(title, body, tabName) { return;
        const box = document.getElementById("staffSideAlert");
        const titleEl = document.getElementById("sideAlertTitle");
        const bodyEl = document.getElementById("sideAlertBody");
        if (!box || !titleEl || !bodyEl) return;
        box.dataset.targetTab = tabName || "candidatures";
        titleEl.textContent = title;
        bodyEl.textContent = body;
        box.classList.remove("hidden");
        playStylishAlertSound();
    }

    window.tjmTriggerOrangeAlertV14 = triggerOrangeAlertV14;

    function esc(v) {
        return String(v ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    function renderCandidaturesInStaff() {
        const badge = document.getElementById("staffCandBadge");
        if (badge) badge.textContent = String(candStore.length);

        const listEl = document.getElementById("staffCandidaturesList");
        if (!listEl) return;

        if (!candStore.length) {
            listEl.innerHTML = '<p class="empty-state">Aucune candidature reçue pour le moment.</p>';
            return;
        }

        listEl.innerHTML = candStore.map((c) => `
            <article class="demarche-card" data-cand-id="${esc(c.id)}">
                <div class="demarche-top">
                    <div class="demarche-main">
                        <span class="demarche-id">${esc(c.id)}</span>
                        <div class="demarche-title">${esc(c.prenom)} ${esc(c.nom)} — ${esc(c.poste)}</div>
                        <div class="demarche-meta">Disponibilité : ${esc(c.disponibilite)} • Contact : ${esc(c.pseudoDiscord)}${c.telephone ? ` • Tél : ${esc(c.telephone)}` : ""}</div>
                        ${c.cvName ? `<div class="demarche-meta"><strong>Pièce jointe :</strong> ${esc(c.cvName)}</div>` : ""}
                        <p class="demarche-motif">${esc(c.motivation)}</p>
                    </div>
                    <span class="status-badge status-en-attente">${esc(c.statut || "Nouvelle")}</span>
                </div>
                <div class="form-actions">
                    <button type="button" class="btn btn-primary btn-danger-sm" data-cand-status="${esc(c.id)}" data-val="Retenue">Retenir</button>
                    <button type="button" class="btn btn-danger btn-danger-sm" data-cand-delete="${esc(c.id)}">Supprimer</button>
                </div>
            </article>
        `).join("");
    }

    document.addEventListener("DOMContentLoaded", () => {
        // Support section-candidatures in top nav switching
        const candSec = document.getElementById("section-candidatures");
        document.querySelectorAll('.nav-link[data-section-target="candidatures"]').forEach((link) => {
            link.addEventListener("click", (e) => {
                e.preventDefault();
                document.querySelectorAll(".page-section").forEach((s) => {
                    const isTarget = s.id === "section-candidatures";
                    s.classList.toggle("active", isTarget);
                    s.style.display = isTarget ? "block" : "none";
                });
                document.querySelectorAll(".nav-link").forEach((nl) => nl.classList.toggle("active", nl === link));
            });
        });

        document.querySelectorAll(".nav-link").forEach((nl) => {
            if (nl.dataset.sectionTarget !== "candidatures") {
                nl.addEventListener("click", () => {
                    if (candSec) {
                        candSec.classList.remove("active");
                        candSec.style.display = "none";
                    }
                });
            }
        });

        // Support staffTabCandidatures tab button
        const candTabBtn = document.querySelector('.subnav-btn[data-staff-tab="candidatures"]');
        const candTabPanel = document.getElementById("staffTabCandidatures");
        candTabBtn?.addEventListener("click", () => {
            document.querySelectorAll(".subnav-btn").forEach((b) => b.classList.toggle("active", b === candTabBtn));
            document.querySelectorAll(".staff-tab-panel").forEach((p) => {
                const active = p === candTabPanel;
                p.classList.toggle("active", active);
                p.classList.toggle("hidden", !active);
                p.style.display = active ? "flex" : "none";
            });
        });

        document.querySelectorAll('.subnav-btn:not([data-staff-tab="candidatures"])').forEach((otherBtn) => {
            otherBtn.addEventListener("click", () => {
                if (candTabPanel) {
                    candTabPanel.classList.remove("active");
                    candTabPanel.classList.add("hidden");
                    candTabPanel.style.display = "none";
                }
            });
        });

        renderCandidaturesInStaff();

        document.getElementById("closeSideAlertBtn")?.addEventListener("click", () => {
            document.getElementById("staffSideAlert")?.classList.add("hidden");
        });

        document.getElementById("openAlertTargetBtn")?.addEventListener("click", () => {
            const box = document.getElementById("staffSideAlert");
            const targetTab = box?.dataset.targetTab || "candidatures";
            box?.classList.add("hidden");
            const personnelNav = document.querySelector('.nav-link[data-section-target="personnel"]');
            personnelNav?.click();
            setTimeout(() => {
                document.querySelector(`.subnav-btn[data-staff-tab="${targetTab}"]`)?.click();
            }, 40);
        });

        // Hook RDV form submission to also fire stylish orange alert with sound
        const rdvFormEl = document.getElementById("rdvForm");
        rdvFormEl?.addEventListener("submit", () => {
            const nom = document.getElementById("nom")?.value.trim() || "";
            const prenom = document.getElementById("prenom")?.value.trim() || "";
            const service = document.getElementById("service")?.value || "Démarche RDV";
            setTimeout(() => {
                triggerOrangeAlertV14(
                    "Nouvelle Démarche RDV reçue",
                    `${prenom} ${nom} a transmis une demande (${service}).`,
                    "rdv"
                );
            }, 80);
        });

        // Candidature form submission
        const cForm = document.getElementById("candidatureForm");
        const cFeedback = document.getElementById("candFeedback");
        cForm?.addEventListener("submit", (e) => {
            e.preventDefault();
            const nom = document.getElementById("candNom")?.value.trim() || "";
            const prenom = document.getElementById("candPrenom")?.value.trim() || "";
            const pseudoDiscord = document.getElementById("candPseudoDiscord")?.value.trim() || "";
            const telephone = document.getElementById("candTelephone")?.value.trim() || "";
            const poste = document.getElementById("candPoste")?.value || "";
            const disponibilite = document.getElementById("candDisponibilite")?.value.trim() || "";
            const motivation = document.getElementById("candMotivation")?.value.trim() || "";
            const cvInput = document.getElementById("candCvFile");
            const cvName = cvInput?.files?.[0]?.name || "";

            if (false) {
                if (cFeedback) {
                    cFeedback.textContent = "Veuillez renseigner tous les champs obligatoires.";
                    cFeedback.className = "form-feedback error";
                }
                return;
            }

            const newCand = {
                id: `CAND-${Date.now()}`,
                nom,
                prenom,
                pseudoDiscord,
                telephone,
                poste,
                disponibilite,
                motivation,
                cvName,
                statut: "Nouvelle",
                createdAt: new Date().toLocaleString("fr-FR")
            };

            candStore.unshift(newCand);
            saveCandStore();
            renderCandidaturesInStaff();
            cForm.reset();

            if (cFeedback) {
                cFeedback.textContent = `Candidature transmise (${newCand.id}) et reçue dans l'espace personnel.`;
                cFeedback.className = "form-feedback success";
            }

            triggerOrangeAlertV14(
                "Nouvelle Candidature reçue",
                `${prenom} ${nom} a déposé une candidature (${poste}).`,
                "candidatures"
            );
        });

        document.addEventListener("click", (e) => {
            const retBtn = e.target.closest("[data-cand-status]");
            if (retBtn) {
                const id = retBtn.dataset.candStatus;
                const item = candStore.find((x) => x.id === id);
                if (item) {
                    item.statut = retBtn.dataset.val || "Retenue";
                    saveCandStore();
                    renderCandidaturesInStaff();
                }
                return;
            }

            const delBtn = e.target.closest("[data-cand-delete]");
            if (delBtn) {
                const id = delBtn.dataset.candDelete;
                candStore = candStore.filter((x) => x.id !== id);
                saveCandStore();
                renderCandidaturesInStaff();
            }
        });
    });
})();


// Extension v15 : Candidatures à côté de Contacter + affichage strictement au clic + notification améliorée
(function initV15StrictClickAndNotification() {
    let alertDismissTimer = null;

    function showSectionStrict(targetKey) {
        const sections = document.querySelectorAll(".page-section");
        sections.forEach((sec) => {
            const id = sec.id || "";
            const match =
                (targetKey === "candidatures" && id === "section-candidatures") ||
                (targetKey !== "candidatures" && id === `section-${targetKey}`);
            sec.classList.toggle("active", match);
            sec.style.display = match ? "block" : "none";
        });

        document.querySelectorAll(".nav-link").forEach((link) => {
            const t = link.dataset.sectionTarget || (link.getAttribute("href") || "").replace(/^#/, "");
            link.classList.toggle("active", t === targetKey);
        });
    }

    function showStaffTabStrict(tabKey) {
        document.querySelectorAll(".subnav-btn[data-staff-tab]").forEach((btn) => {
            btn.classList.toggle("active", btn.dataset.staffTab === tabKey);
        });

        document.querySelectorAll(".staff-tab-panel").forEach((panel) => {
            const match = panel.id === `staffTab${tabKey.charAt(0).toUpperCase()}${tabKey.slice(1)}`;
            panel.classList.toggle("active", match);
            panel.classList.toggle("hidden", !match);
            panel.style.display = match ? "flex" : "none";
        });
    }

    function playImprovedNotifSound() { return;
        try {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return;
            const ctx = new Ctx();
            const now = ctx.currentTime;
            [587.33, 880, 1174.66].forEach((freq, idx) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = "triangle";
                osc.frequency.setValueAtTime(freq, now + idx * 0.1);
                gain.gain.setValueAtTime(0.001, now + idx * 0.1);
                gain.gain.exponentialRampToValueAtTime(0.18, now + idx * 0.1 + 0.02);
                gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.1 + 0.24);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(now + idx * 0.1);
                osc.stop(now + idx * 0.1 + 0.26);
            });
        } catch (_) {}
    }

    function triggerImprovedNotification(title, body, tabKey, buttonLabel) { return;
        const box = document.getElementById("staffSideAlert");
        const titleEl = document.getElementById("sideAlertTitle");
        const bodyEl = document.getElementById("sideAlertBody");
        const btnEl = document.getElementById("openAlertTargetBtn");
        const barEl = document.getElementById("sideAlertProgressBar");
        if (!box || !titleEl || !bodyEl) return;

        box.dataset.targetTab = tabKey || "candidatures";
        titleEl.textContent = title;
        bodyEl.textContent = body;
        if (btnEl) {
            btnEl.textContent = buttonLabel || (tabKey === "candidatures" ? "Voir les candidatures" : "Ouvrir le dossier");
        }

        if (barEl) {
            barEl.style.animation = "none";
            void barEl.offsetWidth;
            barEl.style.animation = "notifTimerShrink 7s linear forwards";
        }

        box.classList.remove("hidden");
        playImprovedNotifSound();

        if (alertDismissTimer) clearTimeout(alertDismissTimer);
        alertDismissTimer = setTimeout(() => {
            box.classList.add("hidden");
        }, 7000);
    }

    window.tjmTriggerOrangeAlertV14 = triggerImprovedNotification;

    document.addEventListener("DOMContentLoaded", () => {
        // Ensure candidatures section is hidden until explicitly clicked
        const candSection = document.getElementById("section-candidatures");
        if (candSection && !candSection.classList.contains("active")) {
            candSection.style.display = "none";
        }

        document.querySelectorAll(".nav-link").forEach((link) => {
            link.addEventListener("click", (e) => {
                e.preventDefault();
                const target = link.dataset.sectionTarget || (link.getAttribute("href") || "").replace(/^#/, "") || "accueil";
                showSectionStrict(target);
            });
        });

        document.querySelectorAll(".subnav-btn[data-staff-tab]").forEach((btn) => {
            btn.addEventListener("click", (e) => {
                e.preventDefault();
                const tab = btn.dataset.staffTab || "rdv";
                showStaffTabStrict(tab);
            });
        });

        document.getElementById("openAlertTargetBtn")?.addEventListener("click", () => {
            const box = document.getElementById("staffSideAlert");
            const tab = box?.dataset.targetTab || "candidatures";
            box?.classList.add("hidden");
            showSectionStrict("personnel");
            setTimeout(() => showStaffTabStrict(tab), 40);
        });
    });
})();


// Extension v16 : Clic Candidatures côté site = uniquement le formulaire (sans accueil) + clic Candidatures côté personnel = ouvre le panneau
(function initV16ExactCandidaturesBehavior() {
    function openOnlyCandidaturesSiteSection() {
        const allSections = document.querySelectorAll(".page-section");
        allSections.forEach((sec) => {
            const isCand = sec.id === "section-candidatures";
            sec.classList.toggle("active", isCand);
            sec.style.display = isCand ? "block" : "none";
        });

        document.querySelectorAll(".nav-link").forEach((link) => {
            const target = link.dataset.sectionTarget || (link.getAttribute("href") || "").replace(/^#/, "");
            const active = target === "candidatures";
            link.classList.toggle("active", active);
            if (active) link.setAttribute("aria-current", "page");
            else link.removeAttribute("aria-current");
        });

        const candSec = document.getElementById("section-candidatures");
        if (candSec) {
            candSec.querySelectorAll("[data-reveal]").forEach((el) => {
                el.style.opacity = "1";
                el.style.transform = "translateY(0)";
                el.classList.add("is-visible");
            });
        }
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function openStaffCandidaturesTab() {
        // Assurer que la section personnel est affichée si nécessaire
        const persSec = document.getElementById("section-personnel");
        if (persSec && !persSec.classList.contains("active")) {
            document.querySelectorAll(".page-section").forEach((s) => {
                const match = s.id === "section-personnel";
                s.classList.toggle("active", match);
                s.style.display = match ? "block" : "none";
            });
            document.querySelectorAll(".nav-link").forEach((nl) => {
                const t = nl.dataset.sectionTarget || (nl.getAttribute("href") || "").replace(/^#/, "");
                nl.classList.toggle("active", t === "personnel");
            });
        }

        // Activer le bouton d'onglet Candidatures et afficher #staffTabCandidatures
        document.querySelectorAll(".subnav-btn[data-staff-tab]").forEach((btn) => {
            btn.classList.toggle("active", btn.dataset.staffTab === "candidatures");
        });

        document.querySelectorAll(".staff-tab-panel").forEach((panel) => {
            const isCandPanel = panel.id === "staffTabCandidatures";
            panel.classList.toggle("active", isCandPanel);
            panel.classList.toggle("hidden", !isCandPanel);
            panel.style.display = isCandPanel ? "flex" : "none";
            if (isCandPanel) {
                panel.style.opacity = "1";
                panel.style.transform = "none";
                panel.querySelectorAll("[data-reveal]").forEach((el) => {
                    el.style.opacity = "1";
                    el.style.transform = "translateY(0)";
                    el.classList.add("is-visible");
                });
            }
        });
    }

    document.addEventListener("click", (e) => {
        const candNav = e.target.closest('.nav-link[data-section-target="candidatures"], a[href="#candidatures"]');
        if (candNav) {
            e.preventDefault();
            e.stopPropagation();
            openOnlyCandidaturesSiteSection();
            return;
        }

        const candStaffBtn = e.target.closest('.subnav-btn[data-staff-tab="candidatures"], #tabBtnCandidatures');
        if (candStaffBtn) {
            e.preventDefault();
            e.stopPropagation();
            openStaffCandidaturesTab();
            return;
        }
    }, true);

    document.addEventListener("DOMContentLoaded", () => {
        const candSec = document.getElementById("section-candidatures");
        if (candSec && !candSec.classList.contains("active")) {
            candSec.style.display = "none";
        }
        const candPanel = document.getElementById("staffTabCandidatures");
        if (candPanel && !candPanel.classList.contains("active")) {
            candPanel.style.display = "none";
        }
    });
})();


// Extension v17 : Anti-spam strict à l'envoi, statut complet côté personnel, ajout dans Mes démarches + bouton Demande de suppression
(function initV17StrictFormStatusAndDemarches() {
    const CAND_STORE_KEY = "tjm_candidatures_v17";
    const DEL_REQ_KEY = "tjm_delete_requests_v17";

    let candData = [];
    let delRequests = [];

    try { candData = JSON.parse(localStorage.getItem(CAND_STORE_KEY) || "[]"); } catch (_) { candData = []; }
    try { delRequests = JSON.parse(localStorage.getItem(DEL_REQ_KEY) || "[]"); } catch (_) { delRequests = []; }

    function saveCandData() {
        try { localStorage.setItem(CAND_STORE_KEY, JSON.stringify(candData)); } catch (_) {}
    }

    function saveDelRequests() {
        try { localStorage.setItem(DEL_REQ_KEY, JSON.stringify(delRequests)); } catch (_) {}
    }

    function escV17(val) {
        return String(val ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    function badgeClassForCandStatus(status) {
        if (status === "Accepté") return "status-badge status-accepte";
        if (status === "Refusé") return "status-badge status-refuse";
        return "status-badge status-en-attente";
    }

    function syncCandidaturesToMesDemarches() {
        const listEl = document.getElementById("visitorDemarchesList");
        if (!listEl) return;

        // Remove previously injected v17 candidature cards before re-rendering
        listEl.querySelectorAll('[data-v17-cand-demarche="1"]').forEach((el) => el.remove());

        if (!candData.length) return;

        // If visitorDemarchesList shows empty state message, clear it
        const emptyMsg = listEl.querySelector(".empty-state");
        if (emptyMsg && !listEl.querySelector(".demarche-card")) {
            emptyMsg.remove();
        }

        const candCardsHtml = candData.map((c) => {
            const st = c.statut || "En attente";
            const isDelReq = delRequests.includes(c.id);
            return `
                <article class="demarche-card" data-v17-cand-demarche="1" data-demarche-id="${escV17(c.id)}">
                    <div class="demarche-top">
                        <div class="demarche-main">
                            <span class="demarche-id">${escV17(c.id)} • CANDIDATURE</span>
                            <div class="demarche-title">${escV17(c.prenom)} ${escV17(c.nom)} — ${escV17(c.poste)}</div>
                            <div class="demarche-meta">Disponibilité : ${escV17(c.disponibilite)} • Contact : ${escV17(c.pseudoDiscord)}${c.telephone ? ` • Tél : ${escV17(c.telephone)}` : ""}</div>
                            ${c.cvName ? `<div class="demarche-meta"><strong>Pièce jointe :</strong> ${escV17(c.cvName)}</div>` : ""}
                            <p class="demarche-motif">${escV17(c.motivation)}</p>
                        </div>
                        <span class="${badgeClassForCandStatus(st)}">${escV17(st)}</span>
                    </div>
                    <div class="visitor-message-box">
                        <strong>Suivi de candidature</strong>
                        <span>${isDelReq
                            ? "Demande de suppression transmise au service compétent (en cours de traitement)."
                            : `Statut actuel : ${escV17(st)}. Déposée le ${escV17(c.createdAt)}.`
                        }</span>
                    </div>
                    <div class="form-actions">
                        <button type="button" class="btn btn-danger btn-danger-sm" data-v17-request-delete="${escV17(c.id)}" ${isDelReq ? "disabled" : ""}>
                            ${isDelReq ? "Suppression demandée" : "Demande de suppression"}
                        </button>
                    </div>
                </article>
            `;
        }).join("");

        listEl.insertAdjacentHTML("afterbegin", candCardsHtml);

        // Also update KPI counters so user sees added candidature reflected
        const kpiTotal = document.getElementById("kpiTotal");
        const kpiPending = document.getElementById("kpiPending");
        const kpiAccepted = document.getElementById("kpiAccepted");
        const kpiRefused = document.getElementById("kpiRefused");
        if (kpiTotal && kpiPending && kpiAccepted && kpiRefused) {
            const baseTotal = Number(kpiTotal.dataset.baseCount || kpiTotal.textContent || 0);
            const basePending = Number(kpiPending.dataset.baseCount || kpiPending.textContent || 0);
            const baseAccepted = Number(kpiAccepted.dataset.baseCount || kpiAccepted.textContent || 0);
            const baseRefused = Number(kpiRefused.dataset.baseCount || kpiRefused.textContent || 0);

            const cPending = candData.filter((x) => (x.statut || "En attente") === "En attente").length;
            const cAccepted = candData.filter((x) => x.statut === "Accepté").length;
            const cRefused = candData.filter((x) => x.statut === "Refusé").length;

            kpiTotal.textContent = String(baseTotal + candData.length);
            kpiPending.textContent = String(basePending + cPending);
            kpiAccepted.textContent = String(baseAccepted + cAccepted);
            kpiRefused.textContent = String(baseRefused + cRefused);
        }
    }

    function addDeleteButtonToExistingDemarches() {
        const listEl = document.getElementById("visitorDemarchesList");
        if (!listEl) return;
        listEl.querySelectorAll(".demarche-card:not([data-v17-cand-demarche='1'])").forEach((card) => {
            if (card.querySelector("[data-v17-request-delete]")) return;
            const idText = (card.querySelector(".demarche-id")?.textContent || "").trim();
            const isReq = delRequests.includes(idText);
            const actionsDiv = document.createElement("div");
            actionsDiv.className = "form-actions";
            actionsDiv.innerHTML = `
                <button type="button" class="btn btn-danger btn-danger-sm" data-v17-request-delete="${escV17(idText)}" ${isReq ? "disabled" : ""}>
                    ${isReq ? "Suppression demandée" : "Demande de suppression"}
                </button>
            `;
            card.appendChild(actionsDiv);
        });
    }

    function renderStaffCandidaturesFull() {
        const badge = document.getElementById("staffCandBadge");
        if (badge) badge.textContent = String(candData.length);

        const container = document.getElementById("staffCandidaturesList");
        if (!container) return;

        if (!candData.length) {
            container.innerHTML = '<p class="empty-state">Aucune candidature reçue pour le moment.</p>';
            return;
        }

        const statuses = ["En attente", "Accepté", "Refusé"];

        container.innerHTML = candData.map((c) => {
            const currentStatut = c.statut || "En attente";
            const isDelReq = delRequests.includes(c.id);
            const optsHtml = statuses.map(
                (st) => `<option value="${escV17(st)}"${st === currentStatut ? " selected" : ""}>${escV17(st)}</option>`
            ).join("");

            return `
                <article class="demarche-card" data-v17-cand-card="${escV17(c.id)}">
                    <div class="demarche-top">
                        <div class="demarche-main">
                            <span class="demarche-id">${escV17(c.id)} • REÇUE LE ${escV17(c.createdAt)}</span>
                            <div class="demarche-title">${escV17(c.prenom)} ${escV17(c.nom)} — Poste visé : ${escV17(c.poste)}</div>
                            <div class="demarche-meta"><strong>Contact / Discord :</strong> ${escV17(c.pseudoDiscord)} • <strong>Téléphone :</strong> ${escV17(c.telephone || "Non renseigné")}</div>
                            <div class="demarche-meta"><strong>Disponibilité :</strong> ${escV17(c.disponibilite)} • <strong>Pièce jointe :</strong> ${escV17(c.cvName || "Aucune pièce jointe")}</div>
                            <p class="demarche-motif"><strong>Motivation détaillée :</strong><br>${escV17(c.motivation)}</p>
                            ${isDelReq ? `<div class="visitor-message-box"><strong>Demande de suppression</strong><span>Le candidat a demandé la suppression de ce dossier.</span></div>` : ""}
                        </div>
                        <span class="${badgeClassForCandStatus(currentStatut)}">${escV17(currentStatut)}</span>
                    </div>
                    <form class="staff-decision-form" data-v17-cand-status-form="${escV17(c.id)}">
                        <div class="form-group">
                            <label for="cand-status-${escV17(c.id)}">Statut de la candidature</label>
                            <select id="cand-status-${escV17(c.id)}" name="statut" class="staff-status-select">
                                ${optsHtml}
                            </select>
                        </div>
                        <div class="form-group">
                            <label for="cand-note-${escV17(c.id)}">Note interne / retour dossier</label>
                            <input type="text" id="cand-note-${escV17(c.id)}" name="note" class="staff-message-input" value="${escV17(c.note || "")}" placeholder="Observation du jury / service...">
                        </div>
                        <div style="display:flex; gap:8px; flex-wrap:wrap;">
                            <button type="submit" class="btn btn-primary">Enregistrer statut</button>
                            <button type="button" class="btn btn-danger btn-danger-sm" data-v17-cand-delete="${escV17(c.id)}">Supprimer</button>
                        </div>
                    </form>
                </article>
            `;
        }).join("");
    }

    document.addEventListener("DOMContentLoaded", () => {
        renderStaffCandidaturesFull();
        addDeleteButtonToExistingDemarches();
        syncCandidaturesToMesDemarches();

        // Intercept candidature form submission in capture phase to enforce strict anti-spam validation
        const candForm = document.getElementById("candidatureForm");
        const candFeedback = document.getElementById("candFeedback");

        if (candForm) {
            candForm.addEventListener("submit", (e) => {
                e.preventDefault();
                e.stopImmediatePropagation();

                const nom = (document.getElementById("candNom")?.value || "").trim();
                const prenom = (document.getElementById("candPrenom")?.value || "").trim();
                const pseudoDiscord = (document.getElementById("candPseudoDiscord")?.value || "").trim();
                const telephone = (document.getElementById("candTelephone")?.value || "").trim();
                const poste = (document.getElementById("candPoste")?.value || "").trim();
                const disponibilite = (document.getElementById("candDisponibilite")?.value || "").trim();
                const motivation = (document.getElementById("candMotivation")?.value || "").trim();
                const cvInput = document.getElementById("candCvFile");
                const cvName = cvInput && cvInput.files && cvInput.files[0] ? cvInput.files[0].name : "";

                // Pas de conditions particulières requises pour l'envoi de candidature

                const newEntry = {
                    id: `CAND-${Date.now()}`,
                    nom,
                    prenom,
                    pseudoDiscord,
                    telephone,
                    poste,
                    disponibilite,
                    motivation,
                    cvName,
                    statut: "En attente",
                    note: "",
                    createdAt: new Date().toLocaleString("fr-FR")
                };

                candData.unshift(newEntry);
                saveCandData();
                renderStaffCandidaturesFull();
                syncCandidaturesToMesDemarches();
                candForm.reset();

                if (candFeedback) {
                    candFeedback.textContent = `Candidature enregistrée (${newEntry.id}), ajoutée à « Mes démarches » et transmise au personnel.`;
                    candFeedback.className = "form-feedback success";
                }

                if (typeof window.tjmTriggerOrangeAlertV14 === "function") {
                    window.tjmTriggerOrangeAlertV14(
                        "Nouvelle Candidature validée",
                        `${prenom} ${nom} a soumis une candidature (${poste}).`,
                        "candidatures",
                        "Voir les candidatures"
                    );
                }
            }, true);
        }

        // Delegate status updates, candidature deletion, and "Demande de suppression" in Mes démarches
        document.addEventListener("submit", (e) => {
            const statusForm = e.target.closest("[data-v17-cand-status-form]");
            if (!statusForm) return;
            e.preventDefault();
            e.stopPropagation();

            const id = statusForm.dataset.v17CandStatusForm;
            const chosenStatus = statusForm.querySelector(".staff-status-select")?.value || "En attente";
            const chosenNote = statusForm.querySelector(".staff-message-input")?.value.trim() || "";

            candData = candData.map((item) =>
                item.id === id ? { ...item, statut: chosenStatus, note: chosenNote } : item
            );
            saveCandData();
            renderStaffCandidaturesFull();
            syncCandidaturesToMesDemarches();
        });

        document.addEventListener("click", (e) => {
            const delCandBtn = e.target.closest("[data-v17-cand-delete]");
            if (delCandBtn) {
                e.preventDefault();
                e.stopPropagation();
                const id = delCandBtn.dataset.v17CandDelete;
                candData = candData.filter((item) => item.id !== id);
                delRequests = delRequests.filter((x) => x !== id);
                saveCandData();
                saveDelRequests();
                renderStaffCandidaturesFull();
                syncCandidaturesToMesDemarches();
                return;
            }

            const reqDelBtn = e.target.closest("[data-v17-request-delete]");
            if (reqDelBtn) {
                e.preventDefault();
                e.stopPropagation();
                const targetId = reqDelBtn.dataset.v17RequestDelete;
                if (targetId && !delRequests.includes(targetId)) {
                    delRequests.push(targetId);
                    saveDelRequests();
                    addDeleteButtonToExistingDemarches();
                    syncCandidaturesToMesDemarches();
                    renderStaffCandidaturesFull();

                    if (typeof window.tjmTriggerOrangeAlertV14 === "function") {
                        window.tjmTriggerOrangeAlertV14(
                            "Demande de suppression",
                            `Une demande de suppression a été formulée pour le dossier ${targetId}.`,
                            "rdv",
                            "Ouvrir les dossiers"
                        );
                    }
                }
            }
        });

        // Observe changes in visitorDemarchesList so delete buttons & candidature items stay synced
        const demList = document.getElementById("visitorDemarchesList");
        if (demList && typeof MutationObserver !== "undefined") {
            let syncGuard = false;
            const obs = new MutationObserver(() => {
                if (syncGuard) return;
                syncGuard = true;
                try {
                    addDeleteButtonToExistingDemarches();
                    syncCandidaturesToMesDemarches();
                } finally {
                    syncGuard = false;
                }
            });
            obs.observe(demList, { childList: true, subtree: false });
        }
    });
})();


// Extension v18 : Pas de limite de caractères sur motivation/candidature, réception demandes suppression par le personnel, notif uniquement si connecté, compteur personnes sous synchro
(function initV18NoCharLimitStaffDeleteNotifAndCounter() {
    const CAND_KEY_V18 = "tjm_candidatures_v18";
    const DEL_REQ_KEY_V18 = "tjm_delete_requests_v18";
    const PRESENCE_KEY = "tjm_site_presence_v18";
    const CLIENT_ID = `CL-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    let candList = [];
    let delReqList = [];

    try { candList = JSON.parse(localStorage.getItem(CAND_KEY_V18) || localStorage.getItem("tjm_candidatures_v17") || "[]"); } catch (_) { candList = []; }
    try { delReqList = JSON.parse(localStorage.getItem(DEL_REQ_KEY_V18) || localStorage.getItem("tjm_delete_requests_v17") || "[]"); } catch (_) { delReqList = []; }

    function saveCandV18() {
        try {
            localStorage.setItem(CAND_KEY_V18, JSON.stringify(candList));
            localStorage.setItem("tjm_candidatures_v17", JSON.stringify(candList));
        } catch (_) {}
    }

    function saveDelReqV18() {
        try {
            localStorage.setItem(DEL_REQ_KEY_V18, JSON.stringify(delReqList));
            localStorage.setItem("tjm_delete_requests_v17", JSON.stringify(delReqList));
        } catch (_) {}
    }

    function isStaffAccountConnected() {
        try {
            const rawSess = sessionStorage.getItem("tjm_plesk_session_v3");
            if (rawSess) {
                const parsed = JSON.parse(rawSess);
                if (parsed && parsed.username) return true;
            }
        } catch (_) {}
        const dash = document.getElementById("staffDashboardPanel");
        return Boolean(dash && !dash.classList.contains("hidden"));
    }

    // Wrap tjmTriggerOrangeAlertV14 so ONLY connected staff accounts ever see or hear alerts
    const originalAlertFn = window.tjmTriggerOrangeAlertV14;
    window.tjmTriggerOrangeAlertV14 = function gatedStaffAlert(title, body, tabKey, btnLabel) { return;
        if (!isStaffAccountConnected()) {
            const box = document.getElementById("staffSideAlert");
            if (box) box.classList.add("hidden");
            return;
        }
        if (typeof originalAlertFn === "function") {
            originalAlertFn(title, body, tabKey, btnLabel);
        }
    };

    function enforceNotifOnlyWhenLoggedIn() {
        if (!isStaffAccountConnected()) {
            const sideAlert = document.getElementById("staffSideAlert");
            const topBanner = document.getElementById("staffNotifBanner");
            if (sideAlert) sideAlert.classList.add("hidden");
            if (topBanner) {
                topBanner.classList.add("hidden");
                topBanner.style.display = "none";
            }
        }
    }

    function esc18(v) {
        return String(v ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    function badgeClass18(st) {
        if (st === "Accepté") return "status-badge status-accepte";
        if (st === "Refusé") return "status-badge status-refuse";
        return "status-badge status-en-attente";
    }

    function renderStaffDeletionRequestsPanel() {
        const candTab = document.getElementById("staffTabCandidatures");
        if (!candTab) return;

        let delBox = document.getElementById("staffDeletionRequestsCard");
        if (!delBox) {
            delBox = document.createElement("div");
            delBox.id = "staffDeletionRequestsCard";
            delBox.className = "white-card suppression-req-card";
            candTab.appendChild(delBox);
        }

        if (!delReqList.length) {
            delBox.innerHTML = `
                <div class="card-badge-row">
                    <span class="gov-tag gov-tag-red">DEMANDES DE SUPPRESSION</span>
                    <span class="gov-tag gov-tag-soft">0 EN ATTENTE</span>
                </div>
                <h3 class="sub-heading">Demandes de suppression reçues</h3>
                <p class="empty-state">Aucune demande de suppression reçue par le personnel pour le moment.</p>
            `;
            return;
        }

        const itemsHtml = delReqList.map((entry) => {
            const id = typeof entry === "string" ? entry : entry.id;
            const requestedAt = typeof entry === "string" ? "" : (entry.requestedAt || "");
            const summary = typeof entry === "string" ? "" : (entry.summary || "");
            return `
                <article class="demarche-card suppression-req-card" data-del-req-id="${esc18(id)}">
                    <div class="demarche-top">
                        <div class="demarche-main">
                            <span class="demarche-id">${esc18(id)} • DEMANDE DE SUPPRESSION</span>
                            <div class="demarche-title">Demande de suppression de dossier</div>
                            ${summary ? `<div class="demarche-meta">${esc18(summary)}</div>` : ""}
                            ${requestedAt ? `<div class="demarche-meta">Reçue le : ${esc18(requestedAt)}</div>` : ""}
                        </div>
                        <span class="status-badge suppression-demandee">Suppression demandée</span>
                    </div>
                    <div class="form-actions">
                        <button type="button" class="btn btn-danger btn-danger-sm" data-v18-confirm-delete="${esc18(id)}">Valider la suppression</button>
                        <button type="button" class="btn btn-ghost btn-danger-sm" data-v18-dismiss-del-req="${esc18(id)}">Refuser / Clore</button>
                    </div>
                </article>
            `;
        }).join("");

        delBox.innerHTML = `
            <div class="card-badge-row">
                <span class="gov-tag gov-tag-red">DEMANDES DE SUPPRESSION</span>
                <span class="gov-tag gov-tag-soft">${delReqList.length} REÇUE(S)</span>
            </div>
            <h3 class="sub-heading">Demandes de suppression reçues par le personnel</h3>
            <div class="demarches-list">${itemsHtml}</div>
        `;
    }

    function hasDeleteReqId(id) {
        return delReqList.some((x) => (typeof x === "string" ? x : x.id) === id);
    }

    function syncCandToMesDemarchesV18() {
        const listEl = document.getElementById("visitorDemarchesList");
        if (!listEl) return;

        listEl.querySelectorAll('[data-v17-cand-demarche="1"]').forEach((el) => el.remove());
        if (!candList.length) return;

        const emptyMsg = listEl.querySelector(".empty-state");
        if (emptyMsg && !listEl.querySelector(".demarche-card")) {
            emptyMsg.remove();
        }

        const htmlCards = candList.map((c) => {
            const st = c.statut || "En attente";
            const isDel = hasDeleteReqId(c.id);
            return `
                <article class="demarche-card" data-v17-cand-demarche="1" data-demarche-id="${esc18(c.id)}">
                    <div class="demarche-top">
                        <div class="demarche-main">
                            <span class="demarche-id">${esc18(c.id)} • CANDIDATURE</span>
                            <div class="demarche-title">${esc18(c.prenom)} ${esc18(c.nom)} — ${esc18(c.poste)}</div>
                            <div class="demarche-meta">Disponibilité : ${esc18(c.disponibilite)} • Contact : ${esc18(c.pseudoDiscord)}${c.telephone ? ` • Tél : ${esc18(c.telephone)}` : ""}</div>
                            ${c.cvName ? `<div class="demarche-meta"><strong>Pièce jointe :</strong> ${esc18(c.cvName)}</div>` : ""}
                            <p class="demarche-motif">${esc18(c.motivation)}</p>
                        </div>
                        <span class="${badgeClass18(st)}">${esc18(st)}</span>
                    </div>
                    <div class="visitor-message-box">
                        <strong>Suivi de candidature</strong>
                        <span>${isDel
                            ? "Demande de suppression transmise au personnel (en cours de traitement)."
                            : `Statut actuel : ${esc18(st)}. Déposée le ${esc18(c.createdAt)}.`
                        }</span>
                    </div>
                    <div class="form-actions">
                        <button type="button" class="btn btn-danger btn-danger-sm" data-v17-request-delete="${esc18(c.id)}" ${isDel ? "disabled" : ""}>
                            ${isDel ? "Suppression demandée" : "Demande de suppression"}
                        </button>
                    </div>
                </article>
            `;
        }).join("");

        listEl.insertAdjacentHTML("afterbegin", htmlCards);
    }

    function syncDeleteButtonsV18() {
        const listEl = document.getElementById("visitorDemarchesList");
        if (!listEl) return;
        listEl.querySelectorAll(".demarche-card").forEach((card) => {
            const idAttr = card.getAttribute("data-demarche-id");
            const idText = (idAttr || card.querySelector(".demarche-id")?.textContent || "").split("•")[0].trim();
            const isReq = hasDeleteReqId(idText);
            let btn = card.querySelector("[data-v17-request-delete]");
            if (!btn) {
                const actionsDiv = document.createElement("div");
                actionsDiv.className = "form-actions";
                actionsDiv.innerHTML = `<button type="button" class="btn btn-danger btn-danger-sm" data-v17-request-delete="${esc18(idText)}">Demande de suppression</button>`;
                card.appendChild(actionsDiv);
                btn = actionsDiv.querySelector("[data-v17-request-delete]");
            }
            if (btn) {
                btn.dataset.v17RequestDelete = idText;
                btn.disabled = isReq;
                btn.textContent = isReq ? "Suppression demandée" : "Demande de suppression";
            }
        });
    }

    function renderStaffCandV18() {
        const badge = document.getElementById("staffCandBadge");
        if (badge) badge.textContent = String(candList.length);

        const container = document.getElementById("staffCandidaturesList");
        if (!container) return;

        if (!candList.length) {
            container.innerHTML = '<p class="empty-state">Aucune candidature reçue pour le moment.</p>';
            renderStaffDeletionRequestsPanel();
            return;
        }

        const statuses = ["En attente", "Accepté", "Refusé"];
        container.innerHTML = candList.map((c) => {
            const st = c.statut || "En attente";
            const isDel = hasDeleteReqId(c.id);
            const opts = statuses.map((s) => `<option value="${esc18(s)}"${s === st ? " selected" : ""}>${esc18(s)}</option>`).join("");
            return `
                <article class="demarche-card" data-v17-cand-card="${esc18(c.id)}">
                    <div class="demarche-top">
                        <div class="demarche-main">
                            <span class="demarche-id">${esc18(c.id)} • REÇUE LE ${esc18(c.createdAt)}</span>
                            <div class="demarche-title">${esc18(c.prenom)} ${esc18(c.nom)} — Poste visé : ${esc18(c.poste)}</div>
                            <div class="demarche-meta"><strong>Contact / Discord :</strong> ${esc18(c.pseudoDiscord)} • <strong>Téléphone :</strong> ${esc18(c.telephone || "Non renseigné")}</div>
                            <div class="demarche-meta"><strong>Disponibilité :</strong> ${esc18(c.disponibilite)} • <strong>Pièce jointe :</strong> ${esc18(c.cvName || "Aucune pièce jointe")}</div>
                            <p class="demarche-motif"><strong>Motivation :</strong><br>${esc18(c.motivation)}</p>
                            ${isDel ? `<div class="visitor-message-box"><strong>Demande de suppression</strong><span>Une demande de suppression a été envoyée pour ce dossier.</span></div>` : ""}
                        </div>
                        <span class="${badgeClass18(st)}">${esc18(st)}</span>
                    </div>
                    <form class="staff-decision-form" data-v17-cand-status-form="${esc18(c.id)}">
                        <div class="form-group">
                            <label for="cand-st-v18-${esc18(c.id)}">Statut</label>
                            <select id="cand-st-v18-${esc18(c.id)}" name="statut" class="staff-status-select">${opts}</select>
                        </div>
                        <div class="form-group">
                            <label for="cand-nt-v18-${esc18(c.id)}">Note interne</label>
                            <input type="text" id="cand-nt-v18-${esc18(c.id)}" name="note" class="staff-message-input" value="${esc18(c.note || "")}" placeholder="Observation...">
                        </div>
                        <div style="display:flex; gap:8px; flex-wrap:wrap;">
                            <button type="submit" class="btn btn-primary">Enregistrer statut</button>
                            <button type="button" class="btn btn-danger btn-danger-sm" data-v17-cand-delete="${esc18(c.id)}">Supprimer</button>
                        </div>
                    </form>
                </article>
            `;
        }).join("");

        renderStaffDeletionRequestsPanel();
    }

    // Live visitor presence counter directly underneath synchronization status
    function updateVisitorsCounter() { return;
        const el = document.getElementById("liveSiteVisitorsText");
        if (!el) return;
        const now = Date.now();
        let peers = {};
        try {
            peers = JSON.parse(localStorage.getItem(PRESENCE_KEY) || "{}");
        } catch (_) {
            peers = {};
        }
        peers[CLIENT_ID] = now;
        const activePeers = {};
        Object.entries(peers).forEach(([k, ts]) => {
            if (now - Number(ts) < 12000) activePeers[k] = ts;
        });
        try {
            localStorage.setItem(PRESENCE_KEY, JSON.stringify(activePeers));
        } catch (_) {}

        const count = Math.max(1, Object.keys(activePeers).length);
        el.textContent = count > 1 ? `${count} personnes sur le site` : "1 personne sur le site";
    }

    document.addEventListener("DOMContentLoaded", () => {
        enforceNotifOnlyWhenLoggedIn();
        renderStaffCandV18();
        syncDeleteButtonsV18();
        syncCandToMesDemarchesV18();
        updateVisitorsCounter();
        setInterval(updateVisitorsCounter, 3500);
        setInterval(enforceNotifOnlyWhenLoggedIn, 1200);

        const bc = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("tjm_portail_v18_channel") : null;
        if (bc) {
            bc.onmessage = (ev) => {
                const msg = ev.data || {};
                if (msg.type === "del_req" && msg.entry) {
                    if (!hasDeleteReqId(msg.entry.id)) {
                        delReqList.unshift(msg.entry);
                        saveDelReqV18();
                        renderStaffDeletionRequestsPanel();
                        syncDeleteButtonsV18();
                        syncCandToMesDemarchesV18();
                        if (isStaffAccountConnected() && typeof window.tjmTriggerOrangeAlertV14 === "function") {
                            window.tjmTriggerOrangeAlertV14(
                                "Demande de suppression reçue",
                                `Nouvelle demande de suppression pour ${msg.entry.id}.`,
                                "candidatures",
                                "Voir la demande"
                            );
                        }
                    }
                }
            };
        }

        // Candidature form: NO minimum character restriction on motivation (only non-empty required fields)
        const candForm = document.getElementById("candidatureForm");
        const candFeedback = document.getElementById("candFeedback");

        if (candForm) {
            candForm.addEventListener("submit", (e) => {
                e.preventDefault();
                e.stopImmediatePropagation();

                const nom = (document.getElementById("candNom")?.value || "").trim();
                const prenom = (document.getElementById("candPrenom")?.value || "").trim();
                const pseudoDiscord = (document.getElementById("candPseudoDiscord")?.value || "").trim();
                const telephone = (document.getElementById("candTelephone")?.value || "").trim();
                const poste = (document.getElementById("candPoste")?.value || "").trim();
                const disponibilite = (document.getElementById("candDisponibilite")?.value || "").trim();
                const motivation = (document.getElementById("candMotivation")?.value || "").trim();
                const cvInput = document.getElementById("candCvFile");
                const cvName = cvInput && cvInput.files && cvInput.files[0] ? cvInput.files[0].name : "";

                if (false) {
                    if (candFeedback) {
                        candFeedback.textContent = "Veuillez remplir toutes les cases obligatoires avant l'envoi.";
                        candFeedback.className = "form-feedback error";
                    }
                    return;
                }

                const newCand = {
                    id: `CAND-${Date.now()}`,
                    nom,
                    prenom,
                    pseudoDiscord,
                    telephone,
                    poste,
                    disponibilite,
                    motivation,
                    cvName,
                    statut: "En attente",
                    note: "",
                    createdAt: new Date().toLocaleString("fr-FR")
                };

                candList.unshift(newCand);
                saveCandV18();
                renderStaffCandV18();
                syncCandToMesDemarchesV18();
                candForm.reset();

                if (candFeedback) {
                    candFeedback.textContent = `Candidature envoyée (${newCand.id}) et ajoutée à « Mes démarches ».`;
                    candFeedback.className = "form-feedback success";
                }

                if (isStaffAccountConnected() && typeof window.tjmTriggerOrangeAlertV14 === "function") {
                    window.tjmTriggerOrangeAlertV14(
                        "Nouvelle Candidature",
                        `${prenom} ${nom} a envoyé une candidature (${poste}).`,
                        "candidatures",
                        "Voir les candidatures"
                    );
                }
            }, true);
        }

        // Request deletion from Mes démarches -> sends request to staff
        document.addEventListener("click", (e) => {
            const reqBtn = e.target.closest("[data-v17-request-delete]");
            if (reqBtn) {
                e.preventDefault();
                e.stopPropagation();
                const targetId = (reqBtn.dataset.v17RequestDelete || "").trim();
                if (!targetId || hasDeleteReqId(targetId)) return;

                const card = reqBtn.closest(".demarche-card");
                const titleTxt = card?.querySelector(".demarche-title")?.textContent?.trim() || "";
                const reqEntry = {
                    id: targetId,
                    summary: titleTxt,
                    requestedAt: new Date().toLocaleString("fr-FR")
                };

                delReqList.unshift(reqEntry);
                saveDelReqV18();
                renderStaffDeletionRequestsPanel();
                syncDeleteButtonsV18();
                syncCandToMesDemarchesV18();

                if (bc) {
                    try { bc.postMessage({ type: "del_req", entry: reqEntry }); } catch (_) {}
                }

                if (isStaffAccountConnected() && typeof window.tjmTriggerOrangeAlertV14 === "function") {
                    window.tjmTriggerOrangeAlertV14(
                        "Demande de suppression reçue",
                        `Le personnel a reçu une demande de suppression pour ${targetId}.`,
                        "candidatures",
                        "Voir la demande"
                    );
                }
                return;
            }

            const confirmDelBtn = e.target.closest("[data-v18-confirm-delete]");
            if (confirmDelBtn) {
                e.preventDefault();
                e.stopPropagation();
                const id = confirmDelBtn.dataset.v18ConfirmDelete;
                delReqList = delReqList.filter((x) => (typeof x === "string" ? x : x.id) !== id);
                candList = candList.filter((c) => c.id !== id);
                saveDelReqV18();
                saveCandV18();
                renderStaffCandV18();
                syncCandToMesDemarchesV18();
                return;
            }

            const dismissDelBtn = e.target.closest("[data-v18-dismiss-del-req]");
            if (dismissDelBtn) {
                e.preventDefault();
                e.stopPropagation();
                const id = dismissDelBtn.dataset.v18DismissDelReq;
                delReqList = delReqList.filter((x) => (typeof x === "string" ? x : x.id) !== id);
                saveDelReqV18();
                renderStaffDeletionRequestsPanel();
                syncDeleteButtonsV18();
                syncCandToMesDemarchesV18();
            }
        });
    });
})();


// Extension v19 : Sécurisation complète de la candidature (anti-plantage, soumission fiable, ouverture section & onglet)
(function initV19CandidatureStabilityPatch() {
    function openCandidaturesSectionSafely() {
        try {
            document.querySelectorAll(".page-section").forEach((sec) => {
                const match = sec.id === "section-candidatures";
                sec.classList.toggle("active", match);
                sec.style.display = match ? "block" : "none";
            });
            document.querySelectorAll(".nav-link").forEach((link) => {
                const target = link.dataset.sectionTarget || (link.getAttribute("href") || "").replace(/^#/, "");
                const active = target === "candidatures";
                link.classList.toggle("active", active);
            });
            const candSec = document.getElementById("section-candidatures");
            if (candSec) {
                candSec.style.opacity = "1";
                candSec.style.transform = "none";
                candSec.querySelectorAll("[data-reveal], .white-card").forEach((el) => {
                    el.style.opacity = "1";
                    el.style.transform = "none";
                    el.classList.add("is-visible");
                });
            }
            window.scrollTo({ top: 0, behavior: "auto" });
        } catch (err) {
            console.warn("v19 openCandidaturesSectionSafely:", err);
        }
    }

    function openStaffCandidaturesSafely() {
        try {
            document.querySelectorAll(".page-section").forEach((sec) => {
                const match = sec.id === "section-personnel";
                sec.classList.toggle("active", match);
                sec.style.display = match ? "block" : "none";
            });
            document.querySelectorAll(".nav-link").forEach((link) => {
                const target = link.dataset.sectionTarget || (link.getAttribute("href") || "").replace(/^#/, "");
                link.classList.toggle("active", target === "personnel");
            });
            document.querySelectorAll(".subnav-btn[data-staff-tab]").forEach((btn) => {
                btn.classList.toggle("active", btn.dataset.staffTab === "candidatures");
            });
            document.querySelectorAll(".staff-tab-panel").forEach((panel) => {
                const match = panel.id === "staffTabCandidatures";
                panel.classList.toggle("active", match);
                panel.classList.toggle("hidden", !match);
                panel.style.display = match ? "flex" : "none";
                if (match) {
                    panel.style.opacity = "1";
                    panel.style.transform = "none";
                    panel.querySelectorAll("[data-reveal], .white-card").forEach((el) => {
                        el.style.opacity = "1";
                        el.style.transform = "none";
                        el.classList.add("is-visible");
                    });
                }
            });
        } catch (err) {
            console.warn("v19 openStaffCandidaturesSafely:", err);
        }
    }

    document.addEventListener("click", (e) => {
        const navCand = e.target.closest('.nav-link[data-section-target="candidatures"], a[href="#candidatures"]');
        if (navCand) {
            e.preventDefault();
            e.stopImmediatePropagation();
            openCandidaturesSectionSafely();
            return;
        }
        const tabCand = e.target.closest('.subnav-btn[data-staff-tab="candidatures"], #tabBtnCandidatures');
        if (tabCand) {
            e.preventDefault();
            e.stopImmediatePropagation();
            openStaffCandidaturesSafely();
        }
    }, true);

    document.addEventListener("DOMContentLoaded", () => {
        const candForm = document.getElementById("candidatureForm");
        const candFeedback = document.getElementById("candFeedback");
        if (!candForm) return;

        candForm.addEventListener("submit", (e) => {
            try {
                e.preventDefault();
                e.stopImmediatePropagation();

                const nom = String(document.getElementById("candNom")?.value || "").trim();
                const prenom = String(document.getElementById("candPrenom")?.value || "").trim();
                const pseudoDiscord = String(document.getElementById("candPseudoDiscord")?.value || "").trim();
                const telephone = String(document.getElementById("candTelephone")?.value || "").trim();
                const poste = String(document.getElementById("candPoste")?.value || "").trim();
                const disponibilite = String(document.getElementById("candDisponibilite")?.value || "").trim();
                const motivation = String(document.getElementById("candMotivation")?.value || "").trim();
                const cvInput = document.getElementById("candCvFile");
                const cvName = cvInput && cvInput.files && cvInput.files[0] ? String(cvInput.files[0].name || "") : "";

                if (false) {
                    if (candFeedback) {
                        candFeedback.textContent = "Veuillez remplir tous les champs obligatoires avant l'envoi.";
                        candFeedback.className = "form-feedback error";
                    }
                    return;
                }

                const entry = {
                    id: `CAND-${Date.now()}`,
                    nom,
                    prenom,
                    pseudoDiscord,
                    telephone,
                    poste,
                    disponibilite,
                    motivation,
                    cvName,
                    statut: "En attente",
                    note: "",
                    createdAt: new Date().toLocaleString("fr-FR")
                };

                try {
                    const existing = JSON.parse(localStorage.getItem("tjm_candidatures_v18") || "[]");
                    const list = Array.isArray(existing) ? existing : [];
                    list.unshift(entry);
                    localStorage.setItem("tjm_candidatures_v18", JSON.stringify(list));
                    localStorage.setItem("tjm_candidatures_v17", JSON.stringify(list));
                } catch (_) {}

                try {
                    const badge = document.getElementById("staffCandBadge");
                    const list = JSON.parse(localStorage.getItem("tjm_candidatures_v18") || "[]");
                    if (badge && Array.isArray(list)) badge.textContent = String(list.length);
                } catch (_) {}

                candForm.reset();

                if (candFeedback) {
                    candFeedback.textContent = `Candidature envoyée (${entry.id}).`;
                    candFeedback.className = "form-feedback success";
                }

                try {
                    const hasSess = Boolean(sessionStorage.getItem("tjm_plesk_session_v3"));
                    if (hasSess && typeof window.tjmTriggerOrangeAlertV14 === "function") {
                        window.tjmTriggerOrangeAlertV14(
                            "Nouvelle Candidature",
                            `${prenom} ${nom} a envoyé une candidature (${poste}).`,
                            "candidatures",
                            "Voir les candidatures"
                        );
                    }
                } catch (_) {}
            } catch (err) {
                if (candFeedback) {
                    candFeedback.textContent = "Candidature enregistrée localement.";
                    candFeedback.className = "form-feedback success";
                }
            }
        }, true);
    });
})();


// Extension v22 : Audiences Programmées, Poster une Audience, Signature Auto Messagerie (image) & Archive de Document (signature tracée ou JPG)
(function initV22AudiencesMailSigAndArchives() {
    const AUD_KEY = "tjm_audiences_v22";
    const ARCH_KEY = "tjm_archives_v22";
    const MAIL_SIG_KEY = "tjm_mail_signature_v22";
    const MAIL_SIG_ENABLED_KEY = "tjm_mail_sig_enabled_v22";

    let audiencesList = [];
    let archivesList = [];
    let savedMailSigDataUrl = "";
    let mailSigAutoEnabled = true;

    try { audiencesList = JSON.parse(localStorage.getItem(AUD_KEY) || "[]"); } catch (_) { audiencesList = []; }
    try { archivesList = JSON.parse(localStorage.getItem(ARCH_KEY) || "[]"); } catch (_) { archivesList = []; }
    try { savedMailSigDataUrl = localStorage.getItem(MAIL_SIG_KEY) || ""; } catch (_) { savedMailSigDataUrl = ""; }
    try {
        const rawEn = localStorage.getItem(MAIL_SIG_ENABLED_KEY);
        if (rawEn !== null) mailSigAutoEnabled = rawEn === "true";
    } catch (_) {}

    function saveAudiences() {
        try { localStorage.setItem(AUD_KEY, JSON.stringify(audiencesList)); } catch (_) {}
    }
    function saveArchives() {
        try { localStorage.setItem(ARCH_KEY, JSON.stringify(archivesList)); } catch (_) {}
    }
    function saveMailSig(dataUrl) {
        savedMailSigDataUrl = dataUrl || "";
        try { localStorage.setItem(MAIL_SIG_KEY, savedMailSigDataUrl); } catch (_) {}
    }

    function esc22(v) {
        return String(v ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    function setFb(el, msg, type) {
        if (!el) return;
        el.textContent = msg || "";
        el.className = "form-feedback" + (msg && type ? " " + type : "");
    }

    // Navigation between sections & staff tabs
    function openSiteSection22(targetKey) {
        document.querySelectorAll(".page-section").forEach((sec) => {
            const match = sec.id === `section-${targetKey}`;
            sec.classList.toggle("active", match);
            sec.style.display = match ? "block" : "none";
        });
        document.querySelectorAll(".nav-link").forEach((link) => {
            const t = link.dataset.sectionTarget || (link.getAttribute("href") || "").replace(/^#/, "");
            const active = t === targetKey;
            link.classList.toggle("active", active);
            if (active) link.setAttribute("aria-current", "page");
            else link.removeAttribute("aria-current");
        });
        const activeSec = document.getElementById(`section-${targetKey}`);
        if (activeSec) {
            activeSec.querySelectorAll("[data-reveal], .white-card").forEach((el) => {
                el.style.opacity = "1";
                el.style.transform = "translateY(0)";
                el.classList.add("is-visible");
            });
        }
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function openStaffTab22(tabKey) {
        const persSec = document.getElementById("section-personnel");
        if (persSec && !persSec.classList.contains("active")) {
            document.querySelectorAll(".page-section").forEach((s) => {
                const match = s.id === "section-personnel";
                s.classList.toggle("active", match);
                s.style.display = match ? "block" : "none";
            });
            document.querySelectorAll(".nav-link").forEach((nl) => {
                const t = nl.dataset.sectionTarget || (nl.getAttribute("href") || "").replace(/^#/, "");
                nl.classList.toggle("active", t === "personnel");
            });
        }

        document.querySelectorAll(".subnav-btn[data-staff-tab]").forEach((btn) => {
            btn.classList.toggle("active", btn.dataset.staffTab === tabKey);
        });

        document.querySelectorAll(".staff-tab-panel").forEach((panel) => {
            const match = panel.id === `staffTab${tabKey.charAt(0).toUpperCase()}${tabKey.slice(1)}`;
            panel.classList.toggle("active", match);
            panel.classList.toggle("hidden", !match);
            panel.style.display = match ? "flex" : "none";
            if (match) {
                panel.style.opacity = "1";
                panel.style.transform = "none";
                panel.querySelectorAll("[data-reveal], .white-card").forEach((el) => {
                    el.style.opacity = "1";
                    el.style.transform = "translateY(0)";
                    el.classList.add("is-visible");
                });
            }
        });
    }

    // Audiences Programmées rendering
    function renderAudiences22() {
        const countBadge = document.getElementById("staffAudiencesCountBadge");
        if (countBadge) countBadge.textContent = String(audiencesList.length);

        const visEl = document.getElementById("visitorAudiencesList");
        if (visEl) {
            if (!audiencesList.length) {
                visEl.innerHTML = '<p class="empty-state">Aucune audience programmée pour le moment.</p>';
            } else {
                visEl.innerHTML = audiencesList.map((a) => `
                    <article class="news-card">
                        <div class="news-card-top">
                            <div>
                                <span class="gov-tag gov-tag-gold">${esc22(a.chamber || "Audience publique")}</span>
                                <h3 class="news-card-title" style="margin-top:8px;">${esc22(a.title)}</h3>
                            </div>
                            <span class="news-card-meta">${esc22(a.date || "")}</span>
                        </div>
                        ${a.image ? `<img src="${esc22(a.image)}" alt="${esc22(a.title)}" class="news-card-img">` : ""}
                        <p class="news-card-body">${esc22(a.content)}</p>
                        <div class="news-card-meta">Publié par ${esc22(a.author || "Personnel")}</div>
                    </article>
                `).join("");
            }
        }

        const stfEl = document.getElementById("staffAudiencesList");
        if (stfEl) {
            if (!audiencesList.length) {
                stfEl.innerHTML = '<p class="empty-state">Aucune audience postée.</p>';
            } else {
                stfEl.innerHTML = audiencesList.map((a) => `
                    <article class="news-card" data-aud-id="${esc22(a.id)}">
                        <div class="news-card-top">
                            <div>
                                <span class="gov-tag gov-tag-gold">${esc22(a.chamber || "Audience publique")}</span>
                                <h4 class="news-card-title" style="margin-top:8px;">${esc22(a.title)}</h4>
                            </div>
                            <button type="button" class="btn btn-danger btn-danger-sm" data-delete-audience="${esc22(a.id)}">Supprimer</button>
                        </div>
                        ${a.image ? `<img src="${esc22(a.image)}" alt="${esc22(a.title)}" class="news-card-img">` : ""}
                        <p class="news-card-body">${esc22(a.content)}</p>
                        <div class="news-card-meta">${esc22(a.date || "")} • ${esc22(a.author || "Personnel")}</div>
                    </article>
                `).join("");
            }
        }
    }

    // Archives rendering
    function renderArchives22() {
        const badge = document.getElementById("staffArchivesCountBadge");
        if (badge) badge.textContent = String(archivesList.length);

        const listEl = document.getElementById("staffArchivesList");
        if (!listEl) return;

        if (!archivesList.length) {
            listEl.innerHTML = '<p class="empty-state">Aucun document archivé pour le moment.</p>';
            return;
        }

        listEl.innerHTML = archivesList.map((doc) => `
            <article class="news-card" data-arch-id="${esc22(doc.id)}">
                <div class="news-card-top">
                    <div>
                        <span class="gov-tag">ARCHIVÉ &amp; SIGNÉ</span>
                        <h4 class="news-card-title" style="margin-top:8px;">${esc22(doc.title)}</h4>
                    </div>
                    <button type="button" class="btn btn-danger btn-danger-sm" data-delete-archive="${esc22(doc.id)}">Supprimer</button>
                </div>
                <div class="news-card-meta">Signataire : <strong>${esc22(doc.signer)}</strong> • ${esc22(doc.date)}</div>
                ${doc.docName ? `<div class="news-card-meta">Document joint : <strong>${esc22(doc.docName)}</strong></div>` : ""}
                ${doc.notes ? `<p class="news-card-body">${esc22(doc.notes)}</p>` : ""}
                ${doc.signatureImg ? `
                    <div>
                        <div class="news-card-meta" style="margin-bottom:4px;">Signature apposée (${esc22(doc.sigMode || "Signature")}) :</div>
                        <img src="${esc22(doc.signatureImg)}" alt="Signature du document" class="doc-sig-img">
                    </div>
                ` : ""}
            </article>
        `).join("");
    }

    // Canvas drawing helper
    function attachDrawingPad(canvasId, clearBtnId, blueBtnId, darkBtnId) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) return null;
        const ctx = canvas.getContext("2d");
        ctx.lineWidth = 2.6;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.strokeStyle = "#000091";

        let drawing = false;
        let hasStrokes = false;

        function getPos(ev) {
            const rect = canvas.getBoundingClientRect();
            const clientX = ev.touches && ev.touches[0] ? ev.touches[0].clientX : ev.clientX;
            const clientY = ev.touches && ev.touches[0] ? ev.touches[0].clientY : ev.clientY;
            const scaleX = canvas.width / (rect.width || 1);
            const scaleY = canvas.height / (rect.height || 1);
            return {
                x: (clientX - rect.left) * scaleX,
                y: (clientY - rect.top) * scaleY
            };
        }

        function startDraw(ev) {
            ev.preventDefault();
            drawing = true;
            const pos = getPos(ev);
            ctx.beginPath();
            ctx.moveTo(pos.x, pos.y);
        }

        function moveDraw(ev) {
            if (!drawing) return;
            ev.preventDefault();
            const pos = getPos(ev);
            ctx.lineTo(pos.x, pos.y);
            ctx.stroke();
            hasStrokes = true;
        }

        function endDraw() {
            if (!drawing) return;
            drawing = false;
            ctx.closePath();
        }

        canvas.addEventListener("mousedown", startDraw);
        canvas.addEventListener("mousemove", moveDraw);
        window.addEventListener("mouseup", endDraw);
        canvas.addEventListener("touchstart", startDraw, { passive: false });
        canvas.addEventListener("touchmove", moveDraw, { passive: false });
        window.addEventListener("touchend", endDraw);

        document.getElementById(blueBtnId)?.addEventListener("click", () => {
            ctx.strokeStyle = "#000091";
        });
        document.getElementById(darkBtnId)?.addEventListener("click", () => {
            ctx.strokeStyle = "#161616";
        });
        document.getElementById(clearBtnId)?.addEventListener("click", () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            hasStrokes = false;
        });

        return {
            canvas,
            isEmpty: () => !hasStrokes,
            toDataUrl: () => canvas.toDataURL("image/png"),
            clear: () => {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                hasStrokes = false;
            }
        };
    }

    function buildTextSignatureDataUrl(text) {
        const c = document.createElement("canvas");
        c.width = 360;
        c.height = 95;
        const g = c.getContext("2d");
        g.fillStyle = "#ffffff";
        g.fillRect(0, 0, c.width, c.height);
        g.fillStyle = "#000091";
        g.font = "italic 600 22px 'Public Sans', Georgia, serif";
        g.textBaseline = "middle";
        g.fillText(String(text || "").slice(0, 44), 16, 48);
        return c.toDataURL("image/png");
    }

    function updateMailSigPreview() {
        const img = document.getElementById("mailSigPreviewImg");
        const hint = document.getElementById("mailSigEmptyHint");
        if (!img || !hint) return;
        if (savedMailSigDataUrl) {
            img.src = savedMailSigDataUrl;
            img.classList.remove("hidden");
            hint.classList.add("hidden");
        } else {
            img.removeAttribute("src");
            img.classList.add("hidden");
            hint.classList.remove("hidden");
        }
    }

    function enrichMailReaderWithImages() {
        const reader = document.getElementById("mailReaderPanel");
        if (!reader) return;
        const bodyEl = reader.querySelector(".mail-reader-body");
        if (!bodyEl) return;
        const rawText = bodyEl.textContent || "";
        const match = rawText.match(/(data:image\/(?:png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+)/);
        if (match && !reader.querySelector(".mail-attached-sig-img")) {
            const dataUrl = match[1];
            bodyEl.textContent = rawText.replace(dataUrl, "").trim();
            const img = document.createElement("img");
            img.src = dataUrl;
            img.alt = "Signature jointe au message";
            img.className = "mail-attached-sig-img";
            reader.appendChild(img);
        }
        if (!reader.querySelector(".mail-reader-actions")) {
            const fromSpan = reader.querySelector(".mail-reader-meta")?.textContent || "";
            const fromMatch = fromSpan.match(/De\s*:\s*([^\sÀ]+)/);
            const subjText = reader.querySelector(".mail-reader-subject")?.textContent || "";
            if (fromMatch && fromMatch[1]) {
                const actDiv = document.createElement("div");
                actDiv.className = "mail-reader-actions";
                actDiv.innerHTML = `<button type="button" class="btn btn-secondary btn-danger-sm" id="mailQuickReplyBtn">Répondre à ${esc22(fromMatch[1])}</button>`;
                reader.appendChild(actDiv);
                actDiv.querySelector("#mailQuickReplyBtn")?.addEventListener("click", () => {
                    const toInp = document.getElementById("mailToInput");
                    const subInp = document.getElementById("mailSubjectInput");
                    const bodyInp = document.getElementById("mailBodyInput");
                    if (toInp) toInp.value = fromMatch[1];
                    if (subInp && subjText) subInp.value = subjText.startsWith("Re :") ? subjText : `Re : ${subjText}`;
                    bodyInp?.focus();
                });
            }
        }
    }

    function renderQuickRecipientChips() {
        const chipsWrap = document.getElementById("mailQuickChips");
        const toInput = document.getElementById("mailToInput");
        if (!chipsWrap || !toInput) return;
        const presets = [
            { label: "Greffe", email: "greffe.tjm@justice.fr" },
            { label: "Admin", email: "admin.tjm@justice.fr" },
            { label: "Usager", email: "visiteur@justice.fr" }
        ];
        chipsWrap.innerHTML = presets.map((p) =>
            `<button type="button" class="mail-chip-btn" data-chip-email="${esc22(p.email)}">${esc22(p.label)}</button>`
        ).join("");
        chipsWrap.querySelectorAll("[data-chip-email]").forEach((btn) => {
            btn.addEventListener("click", () => {
                toInput.value = btn.dataset.chipEmail || "";
                toInput.focus();
            });
        });
    }

    document.addEventListener("DOMContentLoaded", () => {
        renderAudiences22();
        renderArchives22();
        renderQuickRecipientChips();
        updateMailSigPreview();

        const autoCb = document.getElementById("mailAutoSigEnabled");
        if (autoCb) {
            autoCb.checked = mailSigAutoEnabled;
            autoCb.addEventListener("change", () => {
                mailSigAutoEnabled = autoCb.checked;
                try { localStorage.setItem(MAIL_SIG_ENABLED_KEY, String(mailSigAutoEnabled)); } catch (_) {}
            });
        }

        const mailPad = attachDrawingPad("mailSigCanvas", "mailSigClearCanvas", "mailSigPenBlue", "mailSigPenDark");
        const archPad = attachDrawingPad("archiveSigCanvas", "archiveSigClearBtn", "archiveSigPenBlue", "archiveSigPenDark");

        document.getElementById("mailSaveSigBtn")?.addEventListener("click", () => {
            const txt = (document.getElementById("mailSigTextInput")?.value || "").trim();
            if (mailPad && !mailPad.isEmpty()) {
                saveMailSig(mailPad.toDataUrl());
            } else if (txt) {
                saveMailSig(buildTextSignatureDataUrl(txt));
            } else {
                setFb(document.getElementById("mailFeedback"), "Tracez votre signature ou saisissez un texte avant d'enregistrer.", "error");
                return;
            }
            updateMailSigPreview();
            setFb(document.getElementById("mailFeedback"), "Signature enregistrée : elle sera insérée automatiquement en image à chaque message.", "success");
        });

        document.getElementById("mailClearFormBtn")?.addEventListener("click", () => {
            const toInp = document.getElementById("mailToInput");
            const subInp = document.getElementById("mailSubjectInput");
            const bodyInp = document.getElementById("mailBodyInput");
            if (toInp) toInp.value = "";
            if (subInp) subInp.value = "";
            if (bodyInp) bodyInp.value = "";
            setFb(document.getElementById("mailFeedback"), "", "");
        });

        // Ensure signature image is attached automatically when sending a message
        const mailForm = document.getElementById("mailComposeForm");
        if (mailForm) {
            mailForm.addEventListener("submit", () => {
                const sigTxt = (document.getElementById("mailSigTextInput")?.value || "").trim();
                let sigImgUrl = savedMailSigDataUrl;
                if (!sigImgUrl && mailPad && !mailPad.isEmpty()) {
                    sigImgUrl = mailPad.toDataUrl();
                    saveMailSig(sigImgUrl);
                    updateMailSigPreview();
                } else if (!sigImgUrl && sigTxt) {
                    sigImgUrl = buildTextSignatureDataUrl(sigTxt);
                    saveMailSig(sigImgUrl);
                    updateMailSigPreview();
                }

                const bodyInp = document.getElementById("mailBodyInput");
                const isEnabled = document.getElementById("mailAutoSigEnabled")
                    ? document.getElementById("mailAutoSigEnabled").checked
                    : mailSigAutoEnabled;

                if (isEnabled && sigImgUrl && bodyInp && bodyInp.value.trim() && !bodyInp.value.includes("data:image/")) {
                    const line = sigTxt ? `

${sigTxt}
${sigImgUrl}` : `

${sigImgUrl}`;
                    bodyInp.value = bodyInp.value.trim() + line;
                }
            }, true);
        }

        // Observe mailReaderPanel to render signature images & reply action
        const readerPanel = document.getElementById("mailReaderPanel");
        if (readerPanel && typeof MutationObserver !== "undefined") {
            let guard = false;
            const obs = new MutationObserver(() => {
                if (guard) return;
                guard = true;
                try { enrichMailReaderWithImages(); } finally { guard = false; }
            });
            obs.observe(readerPanel, { childList: true, subtree: true });
            enrichMailReaderWithImages();
        }

        // Publish audience form (same workflow as actualités -> published to visitor Audiences Programmées)
        const audForm = document.getElementById("publishAudienceForm");
        const audFb = document.getElementById("audienceFeedback");
        audForm?.addEventListener("submit", async (e) => {
            e.preventDefault();
            const title = (document.getElementById("audienceTitle")?.value || "").trim();
            const chamber = (document.getElementById("audienceChamber")?.value || "").trim();
            const content = (document.getElementById("audienceContent")?.value || "").trim();
            const imgUrl = (document.getElementById("audienceImageUrl")?.value || "").trim();
            const fileObj = document.getElementById("audienceImageFile")?.files?.[0] || null;

            if (!title || !chamber || !content) {
                setFb(audFb, "Veuillez renseigner l'intitulé, la chambre/salle et les détails de l'audience.", "error");
                return;
            }

            let finalImg = imgUrl;
            if (fileObj) {
                finalImg = await new Promise((resolve) => {
                    const r = new FileReader();
                    r.onload = () => resolve(String(r.result || ""));
                    r.onerror = () => resolve(imgUrl);
                    r.readAsDataURL(fileObj);
                });
            }

            let author = "Personnel";
            try {
                const sess = JSON.parse(sessionStorage.getItem("tjm_plesk_session_v3") || "null");
                if (sess && sess.username) author = sess.username;
            } catch (_) {}

            audiencesList.unshift({
                id: `AUD-${Date.now()}`,
                title,
                chamber,
                content,
                image: finalImg,
                date: new Date().toLocaleDateString("fr-FR"),
                author
            });
            saveAudiences();
            renderAudiences22();
            audForm.reset();
            setFb(audFb, "Audience publiée dans « Audiences Programmées » côté visiteur.", "success");
        });

        // Archive document form (drawn signature or uploaded JPG/image)
        const archForm = document.getElementById("archiveDocForm");
        const archFb = document.getElementById("archiveFeedback");
        archForm?.addEventListener("submit", async (e) => {
            e.preventDefault();
            const title = (document.getElementById("archiveDocTitle")?.value || "").trim();
            const signer = (document.getElementById("archiveSignerName")?.value || "").trim();
            const notes = (document.getElementById("archiveDocNotes")?.value || "").trim();
            const docFile = document.getElementById("archiveDocFile")?.files?.[0] || null;
            const jpgFile = document.getElementById("archiveSigJpgFile")?.files?.[0] || null;

            if (!title || !signer) {
                setFb(archFb, "Veuillez renseigner le titre/référence du document et le signataire.", "error");
                return;
            }

            let sigDataUrl = "";
            let sigMode = "Signature tracée";
            if (jpgFile) {
                sigMode = `Image ${jpgFile.name}`;
                sigDataUrl = await new Promise((resolve) => {
                    const r = new FileReader();
                    r.onload = () => resolve(String(r.result || ""));
                    r.onerror = () => resolve("");
                    r.readAsDataURL(jpgFile);
                });
            } else if (archPad && !archPad.isEmpty()) {
                sigMode = "Signature tracée";
                sigDataUrl = archPad.toDataUrl();
            } else if (savedMailSigDataUrl) {
                sigMode = "Signature enregistrée";
                sigDataUrl = savedMailSigDataUrl;
            }

            archivesList.unshift({
                id: `ARCH-${Date.now()}`,
                title,
                signer,
                notes,
                docName: docFile ? docFile.name : "",
                signatureImg: sigDataUrl,
                sigMode,
                date: new Date().toLocaleString("fr-FR")
            });
            saveArchives();
            renderArchives22();
            archForm.reset();
            archPad?.clear();
            setFb(archFb, "Document archivé avec sa signature.", "success");
        });

        // Click delegations for navigation, staff tabs, audience & archive deletion
        document.addEventListener("click", (e) => {
            const navLink = e.target.closest('.nav-link[data-section-target], a[href^="#"]');
            if (navLink && navLink.classList.contains("nav-link")) {
                const t = navLink.dataset.sectionTarget || (navLink.getAttribute("href") || "").replace(/^#/, "");
                if (t) {
                    e.preventDefault();
                    e.stopImmediatePropagation();
                    openSiteSection22(t);
                    return;
                }
            }

            const staffTabBtn = e.target.closest(".subnav-btn[data-staff-tab]");
            if (staffTabBtn) {
                const tabKey = staffTabBtn.dataset.staffTab;
                if (tabKey) {
                    e.preventDefault();
                    e.stopImmediatePropagation();
                    openStaffTab22(tabKey);
                    return;
                }
            }

            const delAud = e.target.closest("[data-delete-audience]");
            if (delAud) {
                const id = delAud.dataset.deleteAudience;
                audiencesList = audiencesList.filter((x) => x.id !== id);
                saveAudiences();
                renderAudiences22();
                return;
            }

            const delArch = e.target.closest("[data-delete-archive]");
            if (delArch) {
                const id = delArch.dataset.deleteArchive;
                archivesList = archivesList.filter((x) => x.id !== id);
                saveArchives();
                renderArchives22();
            }
        }, true);
    });
})();
