// Builds a calendar file (.ics) that phones and computers can add to their calendar.
const pad = (n) => String(n).padStart(2, "0");
const dateOnly = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
const dateTime = (d) => `${dateOnly(d)}T${pad(d.getHours())}${pad(d.getMinutes())}00`;

// commas, semicolons and new lines must be escaped inside a calendar file
const escapeText = (text) =>
  String(text || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

// long lines are split, as the calendar format requires
const fold = (line) => {
  const chars = Array.from(line);
  const parts = [];
  for (let i = 0; i < chars.length; i += 60) parts.push(chars.slice(i, i + 60).join(""));
  return parts.join("\r\n ");
};

// "9:00 AM" -> { h: 9, min: 0 }. Returns null if the time cannot be read.
function parseTime(text) {
  const m = /^\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)\s*$/i.exec(text || "");
  if (!m) return null;
  const hour = Number(m[1]);
  if (hour < 1 || hour > 12) return null;
  return { h: (hour % 12) + (m[3].toLowerCase() === "pm" ? 12 : 0), min: Number(m[2] || 0) };
}

export function buildIcs(event) {
  const [y, mo, d] = event.date.split("-").map(Number);
  const time = parseTime(event.time);
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//ECA Finder//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:event-${event.id}@eca-finder`,
    `DTSTAMP:${stamp}`,
  ];

  if (time) {
    const start = new Date(y, mo - 1, d, time.h, time.min);
    const end = new Date(start.getTime() + 2 * 60 * 60 * 1000); // assume 2 hours
    lines.push(`DTSTART:${dateTime(start)}`, `DTEND:${dateTime(end)}`);
  } else {
    // no readable time: make it an all-day event
    lines.push(`DTSTART;VALUE=DATE:${dateOnly(new Date(y, mo - 1, d))}`, `DTEND;VALUE=DATE:${dateOnly(new Date(y, mo - 1, d + 1))}`);
  }

  lines.push(
    `SUMMARY:${escapeText(event.title)}`,
    `LOCATION:${escapeText(event.venue)}`,
    `DESCRIPTION:${escapeText(event.description)}`,
    "END:VEVENT",
    "END:VCALENDAR"
  );
  return lines.map(fold).join("\r\n") + "\r\n";
}

export function downloadIcs(event) {
  const blob = new Blob([buildIcs(event)], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${event.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "event"}.ics`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}