export const CATEGORIES = ["All", "Tech", "Sports", "Cultural", "Workshops", "Social Service"];

export const formatDate = (iso) =>
  new Date(iso + "T00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export const shortDate = (iso) =>
  new Date(iso + "T00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" }).toUpperCase();

// "Metro Hackathon 2026" -> "metro-hackathon-2026"
export const slugify = (text) =>
  text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

// ---------- dates and countdowns ----------
const DAY = 24 * 60 * 60 * 1000;

// today's date on this computer, written like "2026-11-18"
export const todayISO = () => {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
};

// 0 = today, 1 = tomorrow, -1 = yesterday ...
export const daysUntil = (iso) =>
  Math.round((new Date(iso + "T00:00") - new Date(todayISO() + "T00:00")) / DAY);

export const isUpcoming = (event) => daysUntil(event.date) >= 0;

// the small label on each card
export const countdown = (iso) => {
  const n = daysUntil(iso);
  if (n < 0) return { text: "Past event", kind: "past" };
  if (n === 0) return { text: "Today!", kind: "today" };
  if (n === 1) return { text: "Tomorrow", kind: "soon" };
  return { text: `In ${n} days`, kind: "soon" };
};

// the longer sentence on the event page
export const startsIn = (iso) => {
  const n = daysUntil(iso);
  if (n < 0) return "This event has ended";
  if (n === 0) return "Happening today!";
  if (n === 1) return "Starts tomorrow";
  return `Starts in ${n} days`;
};
