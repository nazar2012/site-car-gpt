import { useState } from "react";

export default function CarImage({
  src,
  alt = "Car",
  className = "",
  loading = "lazy",
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div className={`car-image-wrap ${className} ${failed ? "image-fallback" : ""}`}>
      {!failed ? (
        <img
          src={src}
          alt={alt}
          loading={loading}
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="image-placeholder">
          <div className="placeholder-car">
            <span className="placeholder-window" />
            <span className="placeholder-wheel wheel-left" />
            <span className="placeholder-wheel wheel-right" />
          </div>
          <span className="placeholder-label">
            AUTOVERSE
            <small>PHOTO UNAVAILABLE</small>
          </span>
        </div>
      )}
    </div>
  );
}