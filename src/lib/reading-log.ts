type Paper = { title: string; authors: string[] };
type Totals = { paperCount: number; totalMinutes: number };
type Day = Totals & { date: string; papers: Paper[] };

const monthFormat = new Intl.DateTimeFormat("en", { year: "numeric", month: "long", timeZone: "UTC" });
const dayFormat = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" });
const paperCount = (n: number) => n === 1 ? "1 paper" : `${n} papers`;

function duration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `${rest}m`;
  return rest ? `${hours}h ${rest}m` : `${hours}h`;
}

function check(ok: unknown): asserts ok {
  if (!ok) throw new Error("Invalid reading data");
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validTotals(value: Record<string, unknown>): value is Record<string, unknown> & Totals {
  return [value.paperCount, value.totalMinutes].every(n =>
    typeof n === "number" && Number.isSafeInteger(n) && n >= 0);
}

function validText(value: unknown) {
  return typeof value === "string" && value.trim().length > 0;
}

function validPapers(value: unknown): value is Paper[] {
  return Array.isArray(value) && value.every(p => record(p) && validText(p.title)
    && Array.isArray(p.authors) && p.authors.length > 0 && p.authors.every(validText));
}

function validDays(days: unknown, month: string): days is Day[] {
  return Array.isArray(days) && days.length > 0 && days.every((day, i) => {
    if (!record(day) || !validTotals(day) || typeof day.date !== "string") return false;
    const date = day.date;
    return date.startsWith(month + "-") && /^\d{4}-\d{2}-\d{2}$/.test(date)
      && new Date(date).toISOString().slice(0, 10) === date
      && (!i || days[i - 1].date > date)
      && validPapers(day.papers) && day.paperCount > 0 && day.paperCount === day.papers.length;
  });
}

function element<K extends keyof HTMLElementTagNameMap>(tag: K, text?: string, className?: string) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (className) el.className = className;
  return el;
}

function button(label: string, action: () => void) {
  const control = element("button", label, "text-action");
  control.type = "button";
  control.addEventListener("click", action);
  return control;
}

function notice(text: string) {
  const el = element("p", text, "notice");
  el.setAttribute("role", "status");
  return el;
}

function failed(target: HTMLElement, retry: () => void) {
  const error = notice("Unable to load reading log.");
  error.append(button("Retry", retry));
  target.replaceChildren(error);
}

function paperList(papers: Paper[], pageSize = papers.length) {
  const container = element("div");
  const list = element("ul", undefined, "papers fade-list");
  const more = button("Show more", next);
  more.classList.add("more");
  container.append(list, more);
  function next() {
    const start = list.childElementCount;
    for (const paper of papers.slice(start, start + pageSize)) {
      const row = element("li", undefined, "fade-row");
      const copy = element("div", paper.title);
      copy.append(element("span", paper.authors.join(", ")));
      row.append(copy);
      list.append(row);
    }
    more.hidden = list.childElementCount >= papers.length;
  }
  next();
  return container;
}

function dayList(days: Day[]) {
  const list = document.createDocumentFragment();
  for (const day of days) {
    const details = element("details", undefined, "day");
    details.setAttribute("name", "reading-date");
    const date = element("time", dayFormat.format(new Date(day.date)));
    date.dateTime = day.date;
    const summary = element("summary", undefined, "fade-row");
    summary.append(date, element("span", paperCount(day.paperCount)), element("span", duration(day.totalMinutes)));
    details.append(summary, paperList(day.papers));
    list.append(details);
  }
  return list;
}

function onOpen(id: string, load: () => void) {
  const panel = document.querySelector<HTMLDetailsElement>("#" + id)!;
  function firstOpen() {
    if (!panel.open) return;
    panel.removeEventListener("toggle", firstOpen);
    load();
  }
  panel.addEventListener("toggle", firstOpen);
  firstOpen();
}

export function mountReadingLog(root: string) {
  const base = root.replace(/\/+$/, "") + "/";
  async function read(path: string) {
    const response = await fetch(base + path, { credentials: "omit" });
    if (!response.ok) throw new Error("Reading data unavailable");
    const data: unknown = await response.json();
    check(record(data) && data.version === 1);
    return data;
  }

  const summary = document.getElementById("summary")!;
  const library = document.getElementById("library")!;
  const calendar = document.getElementById("calendar")!;

  async function loadSummary() {
    summary.replaceChildren(notice("Loading…"));
    try {
      const data = await read("summary.json");
      check(validTotals(data));
      if (!data.paperCount) {
        summary.replaceChildren(notice("No reading records yet."));
        return;
      }
      const count = element("div", undefined, "stat fade-row");
      const time = element("div", undefined, "stat fade-row");
      count.append(element("span", "Papers read"), element("span", String(data.paperCount)));
      time.append(element("span", "Reading time"), element("span", duration(data.totalMinutes)));
      summary.replaceChildren(count, time);
      document.getElementById("archive")!.hidden = false;
      onOpen("papers", loadPapers);
      onOpen("daily", loadIndex);
    } catch {
      failed(summary, loadSummary);
    }
  }

  async function loadPapers() {
    library.replaceChildren(notice("Loading…"));
    try {
      const { papers } = await read("papers.json");
      check(validPapers(papers));
      library.replaceChildren(papers.length ? paperList(papers, 10) : notice("No reading records yet."));
    } catch {
      failed(library, loadPapers);
    }
  }

  async function loadIndex() {
    calendar.replaceChildren(notice("Loading…"));
    try {
      const { months } = await read("index.json");
      check(Array.isArray(months) && months.every((m, i) =>
        typeof m === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(m) && (!i || months[i - 1] > m)));
      if (!months.length) {
        calendar.replaceChildren(notice("No reading records yet."));
        return;
      }
      showCalendar(months);
    } catch {
      failed(calendar, loadIndex);
    }
  }

  function showCalendar(months: string[]) {
    const cache = new Map<string, Day[]>();
    let position = 0;
    let request = 0;
    const bar = element("div", undefined, "month-bar");
    const title = element("h3");
    title.setAttribute("aria-live", "polite");
    const older = button("", () => select(position + 1));
    const newer = button("", () => select(position - 1));
    older.setAttribute("aria-label", "Previous month");
    newer.setAttribute("aria-label", "Next month");
    bar.append(title, older, newer);
    const body = element("div", undefined, "fade-list");
    calendar.replaceChildren(bar, body);

    async function select(index: number) {
      const month = months[index];
      if (!month) return;
      position = index;
      const current = ++request;
      title.textContent = monthFormat.format(new Date(month + "-01"));
      older.disabled = index === months.length - 1;
      newer.disabled = index === 0;
      body.replaceChildren(notice("Loading…"));
      try {
        let days = cache.get(month);
        if (!days) {
          const data = await read(`daily/${month}.json`);
          check(data.month === month && validDays(data.days, month));
          days = data.days;
          cache.set(month, days);
        }
        if (current === request) body.replaceChildren(dayList(days));
      } catch {
        if (current === request) failed(body, () => select(index));
      }
    }
    select(0);
  }

  loadSummary();
}
