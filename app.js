
const $ = id => document.getElementById(id);

let tabs = [];
let activeTab = null;
let nextId = 1;

const getTab = () => tabs.find(t => t.id === activeTab);

function normalize(value) {
    value = value.trim();

    if (!value) return "";

    if (/^https?:\/\//i.test(value)) return value;

    if (/^[\w-]+(\.[\w-]+)+(:\d+)?(\/.*)?$/i.test(value)) {
        return "https://" + value;
    }

    return "https://www.google.com/search?q=" +
        encodeURIComponent(value);
}

function home() {
    $("homepage").hidden = false;
    $("browserView").hidden = true;
    $("address").value = "";
    $("status").textContent = "Ready";
}

function navigate(value, save = true) {
    const tab = getTab();
    const url = normalize(value);

    if (!tab || !url) return;

    if (save) {
        tab.history = tab.history.slice(0, tab.index + 1);
        tab.history.push(url);
        tab.index++;
    }

    tab.url = url;
    tab.title = new URL(url).hostname;

    $("homepage").hidden = true;
    $("browserView").hidden = false;
    $("address").value = url;
    $("website").src = url;
    $("warning").hidden = false;
    $("status").textContent = "Loading " + tab.title;

    saveHistory(url);
    renderTabs();
}

function saveHistory(url) {
    let history = JSON.parse(localStorage.getItem("nexus-history") || "[]");
    history = history.filter(x => x.url !== url);
    history.unshift({
        url,
        date: new Date().toLocaleString()
    });

    localStorage.setItem("nexus-history", JSON.stringify(history.slice(0,100)));
}

function newTab() {
    const tab = {
        id: nextId++,
        title: "New Tab",
        url: "",
        history: [],
        index: -1
    };

    tabs.push(tab);
    activeTab = tab.id;

    renderTabs();
    home();
}

function renderTabs() {
    $("tabs").innerHTML = "";

    tabs.forEach(tab => {
        const element = document.createElement("div");
        element.className = "tab" +
            (tab.id === activeTab ? " active" : "");

        const name = document.createElement("button");
        name.className = "tab-name";
        name.textContent = tab.title;
        name.onclick = () => activateTab(tab.id);

        const close = document.createElement("button");
        close.textContent = "×";
        close.onclick = () => closeTab(tab.id);

        element.append(name, close);
        $("tabs").append(element);
    });
}

function activateTab(id) {
    activeTab = id;
    const tab = getTab();

    renderTabs();

    if (tab.url) {
        $("homepage").hidden = true;
        $("browserView").hidden = false;
        $("address").value = tab.url;
        $("website").src = tab.url;
        $("warning").hidden = false;
    } else {
        home();
    }
}

function closeTab(id) {
    if (tabs.length === 1) {
        tabs = [];
        newTab();
        return;
    }

    const index = tabs.findIndex(t => t.id === id);
    tabs = tabs.filter(t => t.id !== id);

    if (activeTab === id) {
        activateTab(tabs[Math.max(0,index-1)].id);
    }

    renderTabs();
}

$("addressForm").onsubmit = e => {
    e.preventDefault();
    navigate($("address").value);
};

$("searchForm").onsubmit = e => {
    e.preventDefault();
    navigate($("searchInput").value);
};

$("newTab").onclick = newTab;
$("homeBtn").onclick = home;

$("back").onclick = () => {
    const tab = getTab();

    if (tab && tab.index > 0) {
        tab.index--;
        navigateWithoutSaving(tab.history[tab.index]);
    }
};

$("forward").onclick = () => {
    const tab = getTab();

    if (tab && tab.index < tab.history.length - 1) {
        tab.index++;
        navigateWithoutSaving(tab.history[tab.index]);
    }
};

function navigateWithoutSaving(url) {
    const tab = getTab();
    tab.url = url;

    $("address").value = url;
    $("website").src = url;
    $("warning").hidden = false;
    $("homepage").hidden = true;
    $("browserView").hidden = false;
    renderTabs();
}

$("reload").onclick = () => {
    if (getTab()?.url) {
        $("website").src = getTab().url;
    } else {
        home();
    }
};

$("directOpen").onclick = () => {
    const tab = getTab();
    if (tab?.url) window.location.href = tab.url;
};

$("website").onload = () => {
    $("warning").hidden = false;
    $("status").textContent = "Website frame loaded";
};

document.querySelectorAll("[data-url]").forEach(button => {
    button.onclick = () => navigate(button.dataset.url);
});

$("bookmark").onclick = () => {
    const tab = getTab();

    if (!tab?.url) return;

    let bookmarks = JSON.parse(
        localStorage.getItem("nexus-bookmarks") || "[]"
    );

    if (!bookmarks.some(x => x.url === tab.url)) {
        bookmarks.push({title:tab.title,url:tab.url});
    }

    localStorage.setItem("nexus-bookmarks",JSON.stringify(bookmarks));
    $("status").textContent = "Bookmark saved";
};

function showPanel(title, items, key) {
    $("panel").hidden = false;
    $("panelTitle").textContent = title;
    $("panelItems").innerHTML = "";

    items.forEach(item => {
        const button = document.createElement("button");
        button.textContent = item.title || item.url;
        button.onclick = () => {
            $("panel").hidden = true;
            navigate(item.url);
        };

        $("panelItems").append(button);
    });
}

$("history").onclick = () => {
    const items = JSON.parse(
        localStorage.getItem("nexus-history") || "[]"
    );
    showPanel("Browsing History",items);
};

$("bookmark").addEventListener("contextmenu",e => {
    e.preventDefault();

    const items = JSON.parse(
        localStorage.getItem("nexus-bookmarks") || "[]"
    );

    showPanel("Bookmarks",items);
});

$("closePanel").onclick = () => {
    $("panel").hidden = true;
};

$("themeBtn").onclick = () => {
    document.body.classList.toggle("light");

    localStorage.setItem(
        "nexus-theme",
        document.body.classList.contains("light") ? "light" : "dark"
    );
};

if (localStorage.getItem("nexus-theme") === "light") {
    document.body.classList.add("light");
}

newTab();
