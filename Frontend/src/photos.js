import { slugify } from "./data.js";

// Vite loads every picture inside src/assets (and any folder inside it) automatically.
const files = import.meta.glob("./assets/**/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}", {
  eager: true,
  query: "?url",
  import: "default",
});

// Build a lookup: "metro-hackathon-2026" -> the picture's address.
// The file name is cleaned up first, so "Metro Hackathon 2026.JPG" works too.
const photos = {};
for (const [path, url] of Object.entries(files)) {
  const name = path.split("/").pop().replace(/\.[^.]+$/, "");
  photos[slugify(name)] = url;
}

// To see which pictures Vite found, remove the two slashes at the start of the next line,
// save, then open the browser console (F12).
// console.log("Photos found:", Object.keys(photos));

export const photoFor = (event) => {
  const title = slugify(event.title);

  // 1st choice: a photo named exactly after the event title
  if (photos[title]) return photos[title];

  // 2nd choice: a partly matching name, for example "football.jpg" for "Inter-Department Football"
  const partial = Object.keys(photos).find((name) => name.length >= 4 && (title.includes(name) || name.includes(title)));
  if (partial) return photos[partial];

  // 3rd choice: a photo named after the category, for example "Tech.jpg"
  return photos[slugify(event.category)] || "";
};