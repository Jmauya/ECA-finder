export const CATEGORIES = ["All", "Tech", "Sports", "Cultural", "Workshops", "Social Service"];

export const formatDate = (iso) =>
  new Date(iso + "T00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export const shortDate = (iso) =>
  new Date(iso + "T00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" }).toUpperCase();
