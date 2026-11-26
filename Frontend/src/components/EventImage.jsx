import { useState } from "react";
import CategoryArt from "./CategoryArt.jsx";
import { shortDate } from "../data.js";
import { photoFor } from "../photos.js";

// objectPosition decides which part of a tall photo stays visible in the wide box.
// "center 35%" keeps people's faces in view. Use "center" for the exact middle.
const fill = {
  position: "absolute",
  top: 0,
  left: 0,
  width: "100%",
  height: "100%",
  objectFit: "cover",
  objectPosition: "center 35%",
};
const badgeStyle = { position: "relative", zIndex: 1 };

// Shows, in this order: the photo uploaded in Club Admin, your photo from src/assets,
// and finally the category drawing if there is no photo.
// Put it inside a box that has position: "relative" and a fixed shape.
export default function EventImage({ event, alt = "", showDate = true, artSize = 72 }) {
  const [failed, setFailed] = useState(false);
  const src = event.image || photoFor(event);

  return (
    <>
      {failed || !src ? (
        <CategoryArt category={event.category} size={artSize} />
      ) : (
        <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} style={fill} />
      )}
      {showDate && (
        <span className="badge" style={badgeStyle}>{shortDate(event.date)}</span>
      )}
    </>
  );
}