"use strict";

const preview = document.querySelector(".workspace-demo");
if (preview) {
  const views = [
    {
      title: "Saved query · Operator directory",
      connection: "Zion · staging",
      database: "zion_archive",
      queryName: "Operator directory",
      queryTitle: "Operator directory — Zion · staging",
      queryItems: ["Mission activity", "Operator directory", "Dormant accounts"],
      selectedQuery: 1,
      tables: ["operatives", "missions", "access_logs", "comms"],
      query: "<span>SELECT</span> codename, team, last_seen <span>FROM</span> operatives <span>WHERE</span> status = <em>'active'</em> <span>ORDER BY</span> last_seen <span>DESC</span>;",
      columns: ["codename", "team", "last_seen"],
      rows: [["Neo", "Operators", "09:42:18"], ["Trinity", "Operators", "09:40:03"], ["Morpheus", "Command", "09:36:51"], ["Switch", "Operators", "09:31:27"], ["Apoc", "Operators", "09:22:09"]],
      elapsed: "0.006"
    },
    {
      title: "Custom query · Mission activity",
      connection: "Nebuchadnezzar · dev",
      database: "matrix_core",
      queryName: "Untitled Query",
      queryTitle: "Untitled Query — Nebuchadnezzar · dev",
      queryItems: ["Mission activity", "Operator directory", "Untitled Query"],
      selectedQuery: 2,
      tables: ["missions", "mission_events", "crew", "ships"],
      query: "<span>SELECT</span> m.name <span>AS</span> mission, <span>COUNT</span>(e.id) <span>AS</span> event_count, m.status <span>FROM</span> missions m <span>LEFT JOIN</span> mission_events e <span>ON</span> e.mission_id = m.id <span>WHERE</span> m.status &lt;&gt; <em>'archived'</em> <span>GROUP BY</span> m.name, m.status <span>ORDER BY</span> event_count <span>DESC</span>;",
      columns: ["mission", "event_count", "status"],
      rows: [["Sentinel sweep", "12", "Active"], ["Power grid", "8", "Review"], ["Zion relay", "5", "Active"], ["Nebuchadnezzar", "3", "Standby"]],
      elapsed: "0.014"
    },
    {
      title: "Saved query · Anomaly report",
      connection: "Zion · staging",
      database: "zion_archive",
      queryName: "Anomaly report",
      queryTitle: "Anomaly report — Zion · staging",
      queryItems: ["Mission activity", "Operator directory", "Anomaly report"],
      selectedQuery: 2,
      tables: ["access_logs", "agents", "sessions", "routes"],
      query: "<span>SELECT</span> agent, route, attempts, detected_at <span>FROM</span> access_logs <span>WHERE</span> attempts &gt; 3 <span>ORDER BY</span> detected_at <span>DESC</span>;",
      columns: ["agent", "route", "attempts", "detected_at"],
      rows: [["Smith", "/construct/7", "18", "09:41:02"], ["Brown", "/zion/relay", "7", "09:36:44"], ["Jones", "/operator/neo", "4", "09:28:11"]],
      elapsed: "0.021"
    },
    {
      title: "Search Everywhere · Find a table",
      connection: "Zion · staging",
      database: "zion_archive",
      queryName: "Mission activity",
      queryTitle: "Mission activity — Zion · staging",
      queryItems: ["Mission activity", "Operator directory", "Mission brief"],
      selectedQuery: 0,
      tables: ["missions", "mission_events", "mission_crew", "mission_notes"],
      query: "<span>SELECT</span> name, status, launched_at <span>FROM</span> missions <span>WHERE</span> status != <em>'complete'</em> <span>ORDER BY</span> launched_at <span>DESC</span>;",
      columns: ["name", "status", "launched_at"],
      rows: [["Sentinel sweep", "Active", "09:12:00"], ["Power grid", "Review", "08:44:31"], ["Zion relay", "Active", "08:06:13"]],
      elapsed: "0.009",
      mode: "search"
    },
    {
      title: "Protected action · DELETE",
      connection: "Matrix · prod",
      database: "construct",
      queryName: "Purge expired sessions",
      queryTitle: "Purge expired sessions — Matrix · prod",
      queryItems: ["Agent activity", "Session audit", "Purge expired sessions"],
      selectedQuery: 2,
      tables: ["agents", "sessions", "access_logs", "constructs"],
      query: "<span class=\"sql-danger\">DELETE</span> <span>FROM</span> sessions <span>WHERE</span> expires_at &lt; <span>NOW</span>();",
      columns: ["session_id", "agent", "expires_at"],
      rows: [["s-0182", "Smith", "08:12:00"], ["s-0219", "Brown", "08:15:31"], ["s-0304", "Jones", "08:17:49"]],
      elapsed: "—",
      mode: "guard"
    },
    {
      title: "Query error · Missing relation",
      connection: "Nebuchadnezzar · dev",
      database: "matrix_core",
      queryName: "Portal cleanup",
      queryTitle: "Portal cleanup — Nebuchadnezzar · dev",
      queryItems: ["Mission activity", "Portal cleanup", "Operator directory"],
      selectedQuery: 1,
      tables: ["portals", "portal_events", "routes", "crew"],
      query: "<span>SELECT</span> portal_id, opened_at <span>FROM</span> port_holes <span>WHERE</span> status = <em>'open'</em>;",
      columns: ["result"],
      rows: [],
      elapsed: "0.003",
      mode: "error",
      message: "Relation ‘port_holes’ does not exist. Check the table name or choose a table from the active schema."
    }
  ];

  if (views.length < 6 || views.some((view) => !view.title || !view.query || !Array.isArray(view.rows))) {
    throw new Error("The interactive preview needs six complete app states.");
  }

  const connection = preview.querySelector(".connection-label");
  const workspace = preview.querySelector(".workspace");
  const statusConnection = preview.querySelector(".status-connection");
  const statusDatabase = preview.querySelector(".status-database");
  const statusState = preview.querySelector(".status-state");
  const queryName = preview.querySelector(".active-query-label");
  const queryTitle = preview.querySelector(".workspace-title");
  const queryCode = preview.querySelector(".query-code");
  const tableList = preview.querySelector(".table-list");
  const queryList = preview.querySelector(".query-list");
  const table = preview.querySelector(".results-table");
  const tableWrap = preview.querySelector(".results-table-wrap");
  const queryMessage = preview.querySelector(".query-message");
  const resultCount = preview.querySelector(".result-count");
  const resultsToolbar = preview.querySelector(".results-toolbar");
  const elapsed = preview.querySelector(".query-time");
  const authOverlay = preview.querySelector(".auth-overlay");
  const searchOverlay = preview.querySelector(".search-overlay");
  const counter = preview.querySelector(".demo-counter");
  const stateName = preview.querySelector(".demo-state-name");
  const autoButton = preview.querySelector(".demo-auto");
  let current = 0;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let paused = reducedMotion.matches;
  let timer;
  let transitionTimer;
  let pendingIndex;

  function replaceList(list, values, selectedIndex) {
    list.replaceChildren(...values.map((value, index) => {
      const item = document.createElement("li");
      item.textContent = `▤  ${value}`;
      if (index === selectedIndex) item.className = "selected";
      return item;
    }));
  }

  function render(index) {
    current = (index + views.length) % views.length;
    const view = views[current];
    connection.textContent = view.connection;
    statusConnection.textContent = view.connection;
    statusDatabase.textContent = view.database;
    statusState.textContent = view.mode === "error" ? "Query failed" : "Connected";
    queryName.textContent = view.queryName;
    queryTitle.textContent = view.queryTitle;
    queryCode.innerHTML = view.query;
    replaceList(tableList, view.tables, -1);
    replaceList(queryList, view.queryItems, view.selectedQuery);

    const head = document.createElement("tr");
    for (const column of view.columns) {
      const cell = document.createElement("th");
      cell.textContent = column;
      head.append(cell);
    }
    table.tHead.replaceChildren(head);
    const body = document.createDocumentFragment();
    for (const row of view.rows) {
      const tr = document.createElement("tr");
      for (const value of row) {
        const cell = document.createElement("td");
        cell.textContent = value;
        tr.append(cell);
      }
      body.append(tr);
    }
    table.tBodies[0].replaceChildren(body);

    const isError = view.mode === "error";
    tableWrap.hidden = isError;
    resultsToolbar.hidden = isError;
    queryMessage.hidden = !isError;
    queryMessage.textContent = view.message || "";
    authOverlay.hidden = view.mode !== "guard";
    searchOverlay.hidden = view.mode !== "search";
    resultCount.textContent = isError ? "Query failed" : `${view.rows.length} row(s)`;
    elapsed.textContent = view.elapsed;
    counter.textContent = `${String(current + 1).padStart(2, "0")} / ${String(views.length).padStart(2, "0")}`;
    stateName.textContent = view.title;
  }

  function transitionTo(index) {
    window.clearTimeout(transitionTimer);
    if (reducedMotion.matches) {
      pendingIndex = undefined;
      render(index);
      return;
    }
    const nextIndex = (index + views.length) % views.length;
    pendingIndex = nextIndex;
    workspace.classList.add("is-switching");
    transitionTimer = window.setTimeout(() => {
      render(nextIndex);
      pendingIndex = undefined;
      workspace.classList.remove("is-switching");
    }, 220);
  }

  function scheduleNext() {
    window.clearTimeout(timer);
    if (paused || document.hidden) return;
    timer = window.setTimeout(() => {
      transitionTo(current + 1);
      scheduleNext();
    }, 3000 + Math.random() * 2000);
  }

  preview.querySelector(".demo-prev").addEventListener("click", () => {
    transitionTo((pendingIndex ?? current) - 1);
    scheduleNext();
  });
  preview.querySelector(".demo-next").addEventListener("click", () => {
    transitionTo((pendingIndex ?? current) + 1);
    scheduleNext();
  });
  autoButton.addEventListener("click", () => {
    paused = !paused;
    autoButton.textContent = paused ? "Resume" : "Pause";
    autoButton.setAttribute("aria-label", paused ? "Resume automatic preview" : "Pause automatic preview");
    scheduleNext();
  });
  document.addEventListener("visibilitychange", scheduleNext);
  reducedMotion.addEventListener("change", (event) => {
    if (event.matches) {
      window.clearTimeout(transitionTimer);
      pendingIndex = undefined;
      workspace.classList.remove("is-switching");
      paused = true;
      autoButton.hidden = true;
    } else {
      autoButton.hidden = false;
      autoButton.textContent = paused ? "Resume" : "Pause";
    }
    autoButton.setAttribute("aria-label", paused ? "Resume automatic preview" : "Pause automatic preview");
    scheduleNext();
  });

  render(0);
  autoButton.hidden = paused;
  autoButton.setAttribute("aria-label", paused ? "Resume automatic preview" : "Pause automatic preview");
  scheduleNext();
}
