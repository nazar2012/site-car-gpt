import { useState, useEffect, useRef } from "react";
import { cars } from "./data/cars";
import CarImage from "./components/CarImage";
import EngineSimulator from "./components/EngineSimulator";
import Car3D from "./components/Car3D";
import DragRace from "./components/DragRace";
import { WheelRevealSection } from "./components/WheelRevealSection";
import { TrackHudOverlay } from "./components/TrackHudOverlay";

const carModels = {
  "ferrari-296": "ferrari",
  "porsche-911-gt3": "porsche",
  "bmw-m4": "bmw",
  "mercedes-amg-gt": "mercedes",
  "audi-r8": "audi",
  "nissan-gtr": "nissan",
};

const emptyCar = {
  name: "",
  brand: "",
  year: "2026",
  price: "",
  power: "",
  speed: "",
  maxSpeed: "",
  image: "",
  description: "",
  category: "Supercar",
};

const getStorage = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key)) || [];
  } catch {
    return [];
  }
};

const parseMetric = (value) => {
  const num = Number.parseFloat(String(value || "").replace(/[^\d.]/g, ""));
  return Number.isNaN(num) ? 0 : num;
};

export default function App() {
  const [activePage, setActivePage] = useState("home");
  const [dragChallengerId, setDragChallengerId] = useState(null);
  const [search, setSearch] = useState("");
  const [brand, setBrand] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [catalogSort, setCatalogSort] = useState("featured");

  const [favorites, setFavorites] = useState(() =>
    getStorage("autoverse-favorites")
  );
  const [garage, setGarage] = useState(() =>
    getStorage("autoverse-garage")
  );
  const [selectedCar, setSelectedCar] = useState(null);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [newCar, setNewCar] = useState({ ...emptyCar });
  const [garageSearch, setGarageSearch] = useState("");
  const [garageBrand, setGarageBrand] = useState("All");
  const [garageSort, setGarageSort] = useState("newest");
  const [garageView, setGarageView] = useState("grid");
  const [garageFavoritesOnly, setGarageFavoritesOnly] = useState(false);
  const [scrollY, setScrollY] = useState(0);
  const [toasts, setToasts] = useState([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [trackMode, setTrackMode] = useState(false);
  const [logoTapCount, setLogoTapCount] = useState(0);
  const logoTapCountRef = useRef(0);
  const logoTapTimerRef = useRef(null);
  const lastTapTimeRef = useRef(0);
  const progressRef = useRef(null);
  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const spotlightCar = cars.length
    ? cars[spotlightIndex % cars.length]
    : null;

  useEffect(() => {
    let ticking = false;

    const updateScroll = () => {
      const y = window.scrollY;
      const nextScrolled = y > 24;
      setScrolled((prev) => (prev !== nextScrolled ? nextScrolled : prev));

      if (progressRef.current) {
        const docHeight =
          document.documentElement.scrollHeight - window.innerHeight;
        const ratio = docHeight > 0 ? Math.min(1, Math.max(0, y / docHeight)) : 0;
        progressRef.current.style.transform = `scaleX(${ratio})`;
      }

      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(updateScroll);
        ticking = true;
      }
    };

    const onMouseMove = (e) => {
      const track = e.target.closest?.(".racing-track");
      if (track) {
        const r = track.getBoundingClientRect();
        const tx = ((e.clientY - r.top) / r.height - 0.5) * -5;
        const ty = ((e.clientX - r.left) / r.width - 0.5) * 6;
        track.style.setProperty("--tilt-x", `${tx.toFixed(2)}deg`);
        track.style.setProperty("--tilt-y", `${ty.toFixed(2)}deg`);
      }
    };

    updateScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("mousemove", onMouseMove, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("mousemove", onMouseMove);
    };
  }, [activePage]);

  const navigateTo = (page) => {
    setActivePage(page);
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openDragRaceWithCar = (carId = null) => {
    if (carId) setDragChallengerId(carId);
    setSelectedCar(null);
    navigateTo("drag");
  };

  const handleSecretLogoTap = () => {
    const now = Date.now();
    if (now - lastTapTimeRef.current < 60) return;
    lastTapTimeRef.current = now;

    clearTimeout(logoTapTimerRef.current);
    const next = logoTapCountRef.current + 1;

    if (next >= 5) {
      logoTapCountRef.current = 0;
      setLogoTapCount(0);
      setTrackMode((prev) => !prev);
      notify("TRACK TELEMETRY HUD ACTIVATED");
      if (navigator.vibrate) navigator.vibrate([30, 40, 60]);
      return;
    }

    logoTapCountRef.current = next;
    setLogoTapCount(next);

    logoTapTimerRef.current = setTimeout(() => {
      logoTapCountRef.current = 0;
      setLogoTapCount(0);
    }, 2500);
  };

  const handleSelectBrandFromMarquee = (brandName) => {
    const exactBrand = brands.find(
      (b) => b.toLowerCase() === brandName.toLowerCase()
    );

    if (exactBrand) {
      setBrand(exactBrand);
      setSearch("");
    } else {
      setBrand("All");
      setSearch(brandName);
    }

    setCategoryFilter("All");
    navigateTo("cars");
  };

  const importInputRef = useRef(null);

  const notify = (message, tone = "accent") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  };

  useEffect(() => {
    const handleScroll = () => {
      setScrollY(window.scrollY);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    setGalleryIndex(0);
  }, [selectedCar?.id]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        if (selectedCar) setSelectedCar(null);
        if (showForm) setShowForm(false);
      }

      if (selectedCar && carModels[selectedCar.id]) {
        if (event.key === "ArrowLeft") {
          setGalleryIndex((prev) => (prev === 0 ? 2 : prev - 1));
        } else if (event.key === "ArrowRight") {
          setGalleryIndex((prev) => (prev === 2 ? 0 : prev + 1));
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedCar, showForm]);

  useEffect(() => {
    document.body.style.overflow = selectedCar || showForm ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [selectedCar, showForm]);

  const allCars = [...cars, ...garage].filter(Boolean);

  const normalizedCars = allCars.map((car) => ({
    ...car,
    name: car.name || `${car.brand} ${car.model || ""}`.trim(),
    power: car.power || `${car.hp || "—"} HP`,
    speed: car.speed || car.acceleration || "—",
    maxSpeed:
      car.maxSpeed ||
      (typeof car.speed === "number" ? `${car.speed} km/h` : "—"),
    category: car.category || car.type || "Car",
    price: Number(String(car.price || 0).replace(/[$,]/g, "")) || 0,
  }));

  const brands = [
    "All",
    ...new Set(normalizedCars.map((car) => car.brand).filter(Boolean)),
  ];

  const categories = [
    "All",
    ...new Set(normalizedCars.map((car) => car.category).filter(Boolean)),
  ];

  const searchValue = search.trim().toLowerCase();

  const filteredCars = normalizedCars
    .filter((car) => {
      const carInfo = [
        car.name,
        car.brand,
        car.year,
        car.category,
        car.power,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch = carInfo.includes(searchValue);
      const matchesBrand = brand === "All" || car.brand === brand;
      const matchesCategory =
        categoryFilter === "All" || car.category === categoryFilter;

      return matchesSearch && matchesBrand && matchesCategory;
    })
    .sort((a, b) => {
      switch (catalogSort) {
        case "price-low":
          return a.price - b.price;
        case "price-high":
          return b.price - a.price;
        case "power":
          return parseMetric(b.power) - parseMetric(a.power);
        case "accel": {
          const accA = parseMetric(a.speed) || 99;
          const accB = parseMetric(b.speed) || 99;
          return accA - accB;
        }
        case "speed":
          return parseMetric(b.maxSpeed) - parseMetric(a.maxSpeed);
        default:
          return 0;
      }
    });

  const hasActiveCatalogFilters =
    search.trim() !== "" ||
    brand !== "All" ||
    categoryFilter !== "All" ||
    catalogSort !== "featured";

  const resetCatalogFilters = () => {
    setSearch("");
    setBrand("All");
    setCategoryFilter("All");
    setCatalogSort("featured");
  };

  const favoriteCars = normalizedCars.filter((car) =>
    favorites.includes(car.id)
  );

  const garageCars = normalizedCars.filter((car) =>
    garage.some((garageCar) => garageCar.id === car.id)
  );

  const garageBrands = [
    "All",
    ...new Set(garageCars.map((car) => car.brand).filter(Boolean)),
  ];

  const garagePower = garageCars.reduce((total, car) => {
    const power = Number.parseInt(car.power, 10);
    return total + (Number.isNaN(power) ? 0 : power);
  }, 0);

  const garageSpeed = garageCars.reduce((total, car) => {
    const speed = Number.parseInt(car.maxSpeed, 10);
    return total + (Number.isNaN(speed) ? 0 : speed);
  }, 0);

  const garageValue = garageCars.reduce(
    (total, car) => total + Number(car.price || 0),
    0
  );

  const garageFilteredCars = garageCars
    .filter((car) => {
      const value = `${car.name} ${car.brand} ${car.year}`.toLowerCase();
      const matchesSearch = value.includes(garageSearch.toLowerCase());
      const matchesBrand =
        garageBrand === "All" || car.brand === garageBrand;
      const matchesFavorite =
        !garageFavoritesOnly || favorites.includes(car.id);

      return matchesSearch && matchesBrand && matchesFavorite;
    })
    .sort((a, b) => {
      switch (garageSort) {
        case "price-high":
          return b.price - a.price;
        case "price-low":
          return a.price - b.price;
        case "power":
          return (
            Number.parseInt(b.power, 10) -
            Number.parseInt(a.power, 10)
          );
        case "speed":
          return (
            Number.parseInt(b.maxSpeed, 10) -
            Number.parseInt(a.maxSpeed, 10)
          );
        case "year":
          return Number(b.year) - Number(a.year);
        default:
          return (
            garage.findIndex((item) => item.id === b.id) -
            garage.findIndex((item) => item.id === a.id)
          );
      }
    });

  const saveFavorites = (updated) => {
    localStorage.setItem("autoverse-favorites", JSON.stringify(updated));
  };

  const saveGarage = (updated) => {
    localStorage.setItem("autoverse-garage", JSON.stringify(updated));
  };

  const toggleFavorite = (id) => {
    const targetCar = normalizedCars.find((item) => item.id === id);
    const carLabel = targetCar?.name || "Vehicle";
    const exists = favorites.includes(id);

    const updated = exists
      ? favorites.filter((item) => item !== id)
      : [...favorites, id];

    setFavorites(updated);
    saveFavorites(updated);
    notify(
      exists
        ? `Removed ${carLabel} from favorites`
        : `Saved ${carLabel} to favorites`,
      exists ? "muted" : "accent"
    );
  };

  const addCar = (event) => {
    event.preventDefault();

    const car = {
      ...newCar,
      id: Date.now(),
      year: Number(newCar.year),
      price: Number(newCar.price),
      category: newCar.category || "My car",
    };

    const updatedGarage = [...garage, car];

    setGarage(updatedGarage);
    saveGarage(updatedGarage);
    notify(`${car.name} added to your garage`);

    setNewCar({ ...emptyCar });
    setShowForm(false);
    setActivePage("garage");
  };

  const deleteCar = (id) => {
    const targetCar = garage.find((car) => car.id === id);
    const updatedGarage = garage.filter((car) => car.id !== id);

    setGarage(updatedGarage);
    saveGarage(updatedGarage);
    notify(
      `${targetCar?.name || "Vehicle"} removed from garage`,
      "muted"
    );

    setFavorites((prev) => {
      const updated = prev.filter((item) => item !== id);
      saveFavorites(updated);
      return updated;
    });

    if (selectedCar?.id === id) {
      setSelectedCar(null);
    }
  };

  const handleExportGarage = () => {
    const payload = {
      app: "AutoVerse",
      exportedAt: new Date().toISOString(),
      garage,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `autoverse-garage-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    notify(`Exported ${garage.length} vehicle(s) to JSON`);
  };

  const handleImportGarage = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target.result);
        const importedCars = Array.isArray(parsed)
          ? parsed
          : Array.isArray(parsed?.garage)
            ? parsed.garage
            : null;

        if (!importedCars) {
          notify("Invalid AutoVerse garage JSON file", "muted");
          return;
        }

        const existingIds = new Set(garage.map((c) => c.id));
        const prepared = importedCars
          .filter((c) => c && (c.name || c.brand))
          .map((c, idx) => ({
            ...emptyCar,
            ...c,
            id: existingIds.has(c.id) ? Date.now() + idx : c.id || Date.now() + idx,
          }));

        const merged = [...garage, ...prepared];
        setGarage(merged);
        saveGarage(merged);
        notify(`Imported ${prepared.length} vehicle(s) into garage`);
      } catch {
        notify("Could not read JSON file", "muted");
      } finally {
        event.target.value = "";
      }
    };
    reader.readAsText(file);
  };

  const downloadCarPoster = (car) => {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext("2d");

    const bgGrad = ctx.createLinearGradient(0, 0, 1080, 1350);
    bgGrad.addColorStop(0, "#171717");
    bgGrad.addColorStop(1, "#090909");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1080, 1350);

    const glow = ctx.createRadialGradient(540, 420, 40, 540, 420, 480);
    glow.addColorStop(0, "rgba(230, 57, 57, 0.25)");
    glow.addColorStop(1, "rgba(230, 57, 57, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 1080, 1350);

    ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
    ctx.lineWidth = 2;
    ctx.strokeRect(48, 48, 984, 1254);

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 36px sans-serif";
    ctx.fillText("AUTOVERSE", 90, 120);
    ctx.fillStyle = "#e63939";
    ctx.fillText(".", 312, 120);

    ctx.fillStyle = "#777777";
    ctx.font = "700 18px sans-serif";
    ctx.fillText("SPECIFICATION CARD // 2026", 690, 118);

    ctx.fillStyle = "#e63939";
    ctx.font = "700 24px sans-serif";
    ctx.fillText(`${(car.brand || "AUTOVERSE").toUpperCase()}  /  ${car.year || "2026"}`, 90, 740);

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 68px sans-serif";
    ctx.fillText(car.name.slice(0, 24), 90, 825);

    ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
    ctx.beginPath();
    ctx.moveTo(90, 880);
    ctx.lineTo(990, 880);
    ctx.stroke();

    const specs = [
      ["POWER", car.power || "—"],
      ["0–100 KM/H", car.speed || "—"],
      ["TOP SPEED", car.maxSpeed || "—"],
    ];

    specs.forEach(([label, val], idx) => {
      const x = 90 + idx * 310;
      ctx.fillStyle = "#777777";
      ctx.font = "700 18px sans-serif";
      ctx.fillText(label, x, 945);

      ctx.fillStyle = "#ffffff";
      ctx.font = "800 38px sans-serif";
      ctx.fillText(String(val), x, 1000);
    });

    ctx.fillStyle = "#777777";
    ctx.font = "700 18px sans-serif";
    ctx.fillText("ESTIMATED VALUE", 90, 1130);

    ctx.fillStyle = "#e63939";
    ctx.font = "800 54px sans-serif";
    ctx.fillText(`$${Number(car.price || 0).toLocaleString("en-US")}`, 90, 1195);

    ctx.fillStyle = "#888888";
    ctx.font = "700 20px sans-serif";
    ctx.fillText((car.category || "SUPERCAR").toUpperCase(), 790, 1190);

    const triggerDownload = () => {
      const link = document.createElement("a");
      link.download = `${car.name.toLowerCase().replace(/\s+/g, "-")}-spec-card.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
      notify(`Downloaded ${car.name} Spec Card`);
    };

    if (car.image) {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        const boxW = 860;
        const boxH = 440;
        const scale = Math.min(boxW / img.width, boxH / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.drawImage(img, (1080 - w) / 2, 200 + (boxH - h) / 2, w, h);
        triggerDownload();
      };
      img.onerror = triggerDownload;
      img.src = car.image;
    } else {
      triggerDownload();
    }
  };

  const updateNewCar = (field, value) => {
    setNewCar((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const openCar = (car) => {
    setSelectedCar(car);
  };

  const handleCardKeyDown = (event, car) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openCar(car);
    }
  };

  const renderCars = (list) => (
    <div className="cars-grid">
      {list.filter(Boolean).map((car) => (
        <article
          className="car-card"
          key={car.id}
          onClick={() => openCar(car)}
          onKeyDown={(event) => handleCardKeyDown(event, car)}
          role="button"
          tabIndex={0}
        >
          <div className="car-photo">
            <CarImage src={car.image} alt={car.name} />

            <button
              className={`favorite-button ${favorites.includes(car.id) ? "active" : ""
                }`}
              onClick={(event) => {
                event.stopPropagation();
                toggleFavorite(car.id);
              }}
              aria-label={
                favorites.includes(car.id)
                  ? "Remove from favorites"
                  : "Add to favorites"
              }
            >
              {favorites.includes(car.id) ? "♥" : "♡"}
            </button>

            <span className="car-category">
              {car.category || "Car"}
            </span>
          </div>

          <div className="car-info">
            <div className="car-brand">
              {car.brand} / {car.year}
            </div>

            <h3>{car.name}</h3>

            <div className="car-specs">
              <span>{car.power || "—"}</span>
              <span>{car.speed || "—"}</span>
              <span>{car.maxSpeed || "—"}</span>
            </div>

            <div className="car-bottom">
              <strong>
                ${Number(car.price || 0).toLocaleString("en-US")}
              </strong>

              <span className="card-open">
                EXPLORE <span>↗</span>
              </span>
            </div>
          </div>
        </article>
      ))}
    </div>
  );

  return (
    <div className="app">
      <header className={`header ${scrolled ? "scrolled" : ""}`}>
        <div ref={progressRef} className="header-progress" />

        <button
          type="button"
          className={`logo ${logoTapCount > 0 ? "is-charging" : ""}`}
          onClick={() => {
            handleSecretLogoTap();
            if (activePage !== "home") {
              navigateTo("home");
            }
          }}
          title="AutoVerse (Tap 5x for Track HUD)"
        >
          <span className="logo-mark" />
          <span className="logo-text">
            AUTO<span>VERSE</span>
            <small>THE WORLD OF CARS</small>
          </span>

          {logoTapCount > 0 && (
            <span
              className="logo-secret-bar"
              style={{ transform: `scaleX(${logoTapCount / 5})` }}
            />
          )}
        </button>

        <nav className="desktop-nav" aria-label="Main navigation">
          {[
            { id: "home", label: "Home" },
            { id: "cars", label: "Cars" },
            { id: "drag", label: "Drag Race" },
            { id: "garage", label: "Garage", count: garage.length },
            { id: "favorites", label: "Favorites", count: favorites.length },
            { id: "about", label: "About" },
          ].map(({ id, label, count }) => (
            <button
              key={id}
              className={activePage === id ? "active-link" : ""}
              onClick={() => navigateTo(id)}
            >
              <span>{label}</span>
              {typeof count === "number" && count > 0 && (
                <em className="nav-badge">
                  {String(count).padStart(2, "0")}
                </em>
              )}
            </button>
          ))}
        </nav>

        <div className="header-actions">
          <button
            type="button"
            className={`track-mode-trigger ${trackMode ? "is-active" : ""}`}
            onClick={() => setTrackMode((prev) => !prev)}
            title="Toggle Track Telemetry HUD (Shortcut: T)"
          >
            <span className="track-dot" />
            TRACK HUD
          </button>

          <button
            className="header-button header-add-button"
            onClick={() => setShowForm(true)}
            title="Add a vehicle to your personal garage"
          >
            <span className="header-plus">+</span>
            <span className="header-add-label">Add car</span>
          </button>

          <button
            className={`burger-button ${menuOpen ? "open" : ""}`}
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </header>

      {/* MOBILE DRAWER MENU */}
      <div
        className={`mobile-drawer-overlay ${menuOpen ? "open" : ""}`}
        onClick={() => setMenuOpen(false)}
      >
        <aside
          className="mobile-drawer"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="mobile-drawer-head">
            <span className="eyebrow">COMMAND MENU</span>
            <button
              className="mobile-drawer-close"
              onClick={() => setMenuOpen(false)}
              aria-label="Close navigation"
            />
          </div>

          <nav className="mobile-drawer-nav">
            {[
              ["home", "01", "Home"],
              ["cars", "02", "Cars Catalog"],
              ["drag", "03", "Drag Race 402M"],
              ["garage", "04", `My Garage${garage.length ? ` (${garage.length})` : ""}`],
              ["favorites", "05", `Favorites (${favorites.length})`],
              ["about", "06", "About Platform"],
            ].map(([page, num, label]) => (
              <button
                key={page}
                className={activePage === page ? "active" : ""}
                onClick={() => navigateTo(page)}
              >
                <span className="drawer-num">{num}</span>
                <span className="drawer-label">{label}</span>
                <span className="drawer-arrow">↗</span>
              </button>
            ))}
          </nav>

          <div className="mobile-drawer-footer">
            <button
              className="primary-button mobile-drawer-add"
              onClick={() => {
                setMenuOpen(false);
                setShowForm(true);
              }}
            >
              + Add Vehicle to Garage
            </button>
            <div className="mobile-drawer-status">
              <i />
              <span>GARAGE SYNC · {garage.length} CARS</span>
            </div>
          </div>
        </aside>
      </div>

      <main>
        {activePage === "home" && (
          <>
            <section className="hero cinematic-hero" id="home">
              <div
                className="hero-content"
                style={{
                  transform: `translateY(${Math.min(scrollY * 0.16, 90)}px)`,
                  opacity: Math.max(1 - scrollY / 650, 0),
                }}
              >
                <p className="eyebrow">
                  AUTOVERSE / THE ART OF PERFORMANCE
                </p>

                <div className="hero-edition">
                  <span className="hero-edition-line" />
                  <span>EXCLUSIVE AUTOMOTIVE COLLECTION</span>
                </div>

                <h1>
                  BEYOND
                  <br />
                  <span>THE LIMIT.</span>
                </h1>

                <p className="hero-description">
                  Discover the world's most extraordinary machines.
                  Experience legendary performance, iconic design
                  and the passion behind every automobile.
                </p>

                <div className="hero-actions">
                  <button
                    className="primary-button"
                    onClick={() => setActivePage("cars")}
                  >
                    Explore collection <span>↗</span>
                  </button>

                  <button
                    className="hero-secondary-button"
                    onClick={() =>
                      document.getElementById("featured-cars")?.scrollIntoView({
                        behavior: "smooth",
                      })
                    }
                  >
                    <span className="hero-play-icon">↓</span>
                    Discover more
                  </button>
                </div>

                <div className="hero-stats">
                  <div>
                    <strong>{allCars.length.toString().padStart(2, "0")}+</strong>
                    <span>Cars</span>
                  </div>

                  <div>
                    <strong>{brands.length - 1}</strong>
                    <span>Brands</span>
                  </div>

                  <div>
                    <strong>{favorites.length.toString().padStart(2, "0")}</strong>
                    <span>Favorites</span>
                  </div>
                </div>
              </div>

              <div
                className="hero-image cinematic-hero-image"
                style={{
                  transform: `translateY(${Math.min(scrollY * -0.12, 0)}px)`,
                }}
              >
                <div
                  className="hero-car-parallax"
                  style={{
                    transform: `translateY(${Math.min(scrollY * 0.09, 55)}px) scale(${1 + Math.min(scrollY / 5000, 0.06)})`,
                  }}
                >
                  <CarImage
                    src={"https://images.unsplash.com/photo-1583121274602-3e2820c69888?auto=format&fit=crop&w=1600&q=85"}
                    alt={cars[0].name}
                    loading="eager"
                  />
                </div>
              </div>

              <div className="hero-scroll-indicator">
                <span>SCROLL TO EXPLORE</span>
                <div />
              </div>

              <div className="hero-background-number">01</div>
            </section>

            <section className="brand-marquee" aria-label="Featured manufacturers">
              <div className="brand-marquee-track">
                {[0, 1].map((copyIndex) => (
                  <div
                    className="brand-marquee-group"
                    key={copyIndex}
                    aria-hidden={copyIndex === 1}
                  >
                    {[
                      { label: "FERRARI", filter: "Ferrari", tag: "MARANELLO" },
                      { label: "PORSCHE", filter: "Porsche", tag: "STUTTGART" },
                      { label: "LAMBORGHINI", filter: "Lamborghini", tag: "SANT'AGATA" },
                      { label: "MCLAREN", filter: "McLaren", tag: "WOKING" },
                      { label: "BMW M", filter: "BMW", tag: "MUNICH" },
                      { label: "MERCEDES-AMG", filter: "Mercedes", tag: "AFFALTERBACH" },
                      { label: "AUDI SPORT", filter: "Audi", tag: "NECKARSULM" },
                      { label: "NISSAN NISMO", filter: "Nissan", tag: "YOKOHAMA" },
                    ].map((item) => (
                      <button
                        type="button"
                        key={`${copyIndex}-${item.label}`}
                        className="brand-marquee-item"
                        onClick={() => handleSelectBrandFromMarquee(item.filter)}
                      >
                        <span className="brand-marquee-dot" />
                        <span className="brand-marquee-name">{item.label}</span>
                        <span className="brand-marquee-tag">{item.tag}</span>
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            </section>

            <section className="section" id="featured-cars">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">HANDPICKED FOR YOU</p>
                  <h2>
                    Featured <span>cars.</span>
                  </h2>
                </div>

                <button
                  className="text-button"
                  onClick={() => setActivePage("cars")}
                >
                  View all cars ↗
                </button>
              </div>

              {renderCars(normalizedCars.slice(0, 3))}
            </section>

            <WheelRevealSection
              onExploreClick={() => {
                setCatalogSort("power");
                navigateTo("cars");
              }}
            />

            <section className="hero-showroom">
              <div className="hero-grid-bg" aria-hidden="true" />

              <div className="hero-content">
                <div className="hero-badge">
                  <i />
                  <span>DIGITAL AUTOMOTIVE ARCHIVE · 2026</span>
                </div>

                <h1 className="hero-title">
                  Every car has
                  <span>a story.</span>
                </h1>

                <p className="hero-subtitle">
                  Find your favorite, build your personal garage and create your own
                  automotive collection with live engine telemetry and curated specs.
                </p>

                <div className="hero-cta">
                  <button
                    className="primary-button hero-primary-btn"
                    onClick={() => navigateTo("cars")}
                  >
                    <span>Explore Catalog</span>
                    <span className="btn-arrow">→</span>
                  </button>

                  <button
                    className="hero-secondary-btn"
                    onClick={() => setShowForm(true)}
                  >
                    <span>+ Add to Garage</span>
                  </button>
                </div>

                <div className="hero-metrics">
                  <div className="hero-metric">
                    <strong>{String(cars.length).padStart(2, "0")}</strong>
                    <span>CURATED MODELS</span>
                  </div>
                  <div className="hero-metric-divider" />
                  <div className="hero-metric">
                    <strong>{String(garage.length).padStart(2, "0")}</strong>
                    <span>IN YOUR GARAGE</span>
                  </div>
                  <div className="hero-metric-divider" />
                  <div className="hero-metric">
                    <strong>V8–V12</strong>
                    <span>SOUND TELEMETRY</span>
                  </div>
                </div>
              </div>

              {spotlightCar && (
                <div className="hero-showcase">
                  <div className="showcase-card">
                    <div className="showcase-top">
                      <span className="showcase-tag">FEATURED MACHINE</span>
                      <button
                        type="button"
                        className="showcase-next"
                        onClick={() => setSpotlightIndex((prev) => prev + 1)}
                        title="Switch featured car"
                      >
                        Next ↻
                      </button>
                    </div>

                    <div
                      className="showcase-media"
                      onClick={() => setSelectedCar(spotlightCar)}
                    >
                      <img
                        src={spotlightCar.image}
                        alt={spotlightCar.name}
                        loading="eager"
                      />
                      <div className="showcase-media-fade" />
                      {spotlightCar.year && (
                        <span className="showcase-year">{spotlightCar.year}</span>
                      )}
                    </div>

                    <div className="showcase-body">
                      <div>
                        <span className="showcase-brand">
                          {spotlightCar.brand || spotlightCar.category || "SUPERCAR"}
                        </span>
                        <h3 className="showcase-name">{spotlightCar.name}</h3>
                      </div>

                      <div className="showcase-specs">
                        {spotlightCar.horsepower && (
                          <div>
                            <small>POWER</small>
                            <b>{spotlightCar.horsepower} HP</b>
                          </div>
                        )}
                        {spotlightCar.acceleration && (
                          <div>
                            <small>0–100 KM/H</small>
                            <b>{spotlightCar.acceleration}</b>
                          </div>
                        )}
                        {spotlightCar.topSpeed && (
                          <div>
                            <small>TOP SPEED</small>
                            <b>{spotlightCar.topSpeed}</b>
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        className="showcase-inspect"
                        onClick={() => setSelectedCar(spotlightCar)}
                      >
                        Inspect Full Telemetry ↗
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </section>

            <section className="racing-section">
              <div className="racing-top">
                <p className="eyebrow">AUTOVERSE / MOTORSPORT</p>
                <span>EST. 2026 — 001</span>
              </div>

              <div className="racing-content">
                <div className="racing-title">
                  <span className="racing-number">01 / THE EXPERIENCE</span>

                  <h2>
                    BUILT FOR
                    <br />
                    <span>THE LIMIT.</span>
                    <br />
                    BORN TO RUN.
                  </h2>

                  <p>
                    Speed is not just a number. It's a feeling.
                    Discover the machines that turn every road
                    into a racing experience.
                  </p>

                  <button
                    className="racing-discover-button"
                    onClick={() => navigateTo("drag")}
                  >
                    ENTER 402M DRAG ARENA
                    <span>⚡</span>
                  </button>
                </div>

                <div className="racing-visual">
                  <div className="racing-image-glow" />
                  <div className="racing-light racing-light-one" />
                  <div className="racing-light racing-light-two" />
                  <div className="racing-light racing-light-three" />

                  <div className="racing-track">
                    <div className="track-glow" />
                    <div className="track-line track-line-top" />
                    <div className="track-line track-line-bottom" />
                    <div className="track-label track-label-left">AERO TUNNEL // 312 KM/H</div>
                    <div className="track-label track-label-right">DOWNFORCE ● 860 KG</div>

                    <div className="track-road">
                      <div className="road-markings" />
                    </div>

                    <div className="track-car-rig">
                      <img
                        src={`${import.meta.env.BASE_URL}car-side.png`}
                        alt="Sports car racing on the track"
                        className="track-car-image"
                      />
                      <span className="car-wheel wheel-rear" aria-hidden="true" />
                      <span className="car-wheel wheel-front" aria-hidden="true" />
                    </div>
                  </div>

                  <div className="racing-image-caption">
                    <span>FULL THROTTLE</span>
                    <span>NO LIMITS / NO COMPROMISES</span>
                  </div>
                </div>
              </div>

              <div className="racing-bottom">
                <div className="racing-stat">
                  <strong>300<span>+</span></strong>
                  <small>KM/H</small>
                </div>

                <div className="racing-stat">
                  <strong>100<span>%</span></strong>
                  <small>ADRENALINE</small>
                </div>

                <div className="racing-stat">
                  <strong>01</strong>
                  <small>MISSION</small>
                </div>

                <div className="racing-bottom-label">
                  <span>01 — SPEED</span>
                  <span>02 — PASSION</span>
                  <span>03 — PERFORMANCE</span>
                </div>
              </div>
            </section>
          </>
        )}

        {activePage === "cars" && (
          <section className="section page-section">
            <div className="section-heading">
              <div>
                <p className="eyebrow">EXPLORE OUR COLLECTION</p>
                <h2>
                  All <span>cars.</span>
                </h2>
              </div>

              <p className="catalog-count">
                {filteredCars.length} OF {normalizedCars.length} VEHICLES
              </p>
            </div>

            <div className="catalog-toolbar">
              <div className="catalog-toolbar-main">
                <div className="catalog-search-box">
                  <span className="catalog-search-icon">⌕</span>
                  <input
                    type="text"
                    placeholder="Search model, brand, horsepower..."
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                  />
                  {search && (
                    <button
                      type="button"
                      className="filter-clear-btn"
                      onClick={() => setSearch("")}
                      aria-label="Clear search"
                    >
                      ×
                    </button>
                  )}
                </div>

                <div className="catalog-selects">
                  <div className="catalog-select-wrap">
                    <span className="catalog-select-label">BRAND</span>
                    <select
                      value={brand}
                      onChange={(event) => setBrand(event.target.value)}
                      aria-label="Filter by brand"
                    >
                      {brands.map((item) => (
                        <option key={item} value={item}>
                          {item === "All" ? "All brands" : item}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="catalog-select-wrap">
                    <span className="catalog-select-label">SORT BY</span>
                    <select
                      value={catalogSort}
                      onChange={(event) => setCatalogSort(event.target.value)}
                      aria-label="Sort vehicles"
                    >
                      <option value="featured">Featured</option>
                      <option value="power">Most powerful (HP)</option>
                      <option value="accel">Fastest 0–100 km/h</option>
                      <option value="speed">Highest top speed</option>
                      <option value="price-low">Price: low to high</option>
                      <option value="price-high">Price: high to low</option>
                    </select>
                  </div>

                  {hasActiveCatalogFilters && (
                    <button
                      type="button"
                      className="filter-reset-btn"
                      onClick={resetCatalogFilters}
                      title="Reset all filters"
                    >
                      Reset ↺
                    </button>
                  )}
                </div>
              </div>

              <div className="catalog-category-pills">
                {categories.map((item) => (
                  <button
                    key={item}
                    type="button"
                    className={`category-pill ${categoryFilter === item ? "active" : ""
                      }`}
                    onClick={() => setCategoryFilter(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            {filteredCars.length > 0 ? (
              renderCars(filteredCars)
            ) : (
              <div className="empty-message">
                <p>No cars match your current filters.</p>
                {hasActiveCatalogFilters && (
                  <button
                    type="button"
                    className="text-button"
                    style={{ marginTop: "14px" }}
                    onClick={resetCatalogFilters}
                  >
                    Reset all filters ↗
                  </button>
                )}
              </div>
            )}
          </section>
        )}

        {activePage === "drag" && (
          <section className="section page-section">
            <DragRace
              cars={normalizedCars}
              initialCarAId={dragChallengerId}
              onNotify={notify}
            />
          </section>
        )}

        {activePage === "garage" && (
          <section className="section page-section garage-page">
            <div className="garage-hero">
              <div className="garage-hero-content">
                <p className="eyebrow">AUTOVERSE PRIVATE COLLECTION</p>

                <h2>
                  YOUR <span>GARAGE.</span>
                </h2>

                <p>
                  Your cars. Your rules. Your collection.
                  Build your own dream automotive universe.
                </p>

                <div className="garage-hero-actions">
                  <button
                    className="primary-button"
                    onClick={() => setShowForm(true)}
                  >
                    + Add a new car <span>↗</span>
                  </button>

                  <button
                    type="button"
                    className="garage-filter-button"
                    onClick={() =>
                      openDragRaceWithCar(garageCars[0]?.id ?? null)
                    }
                  >
                    ⚡ Drag Race 402M
                  </button>

                  <button
                    type="button"
                    className="garage-filter-button"
                    onClick={() => importInputRef.current?.click()}
                  >
                    ↑ Import JSON
                  </button>

                  {garage.length > 0 && (
                    <button
                      type="button"
                      className="garage-filter-button"
                      onClick={handleExportGarage}
                    >
                      ↓ Export JSON
                    </button>
                  )}

                  <input
                    ref={importInputRef}
                    type="file"
                    accept="application/json"
                    style={{ display: "none" }}
                    onChange={handleImportGarage}
                  />
                </div>
              </div>

              <div className="garage-hero-visual">
                <div className="garage-hero-circle" />
                <span className="garage-hero-number">01</span>
                <span className="garage-hero-label">PRIVATE MOTOR CLUB</span>
                {garageCars[0]?.image ? (
                  <CarImage
                    src={garageCars[0].image}
                    alt={garageCars[0].name}
                  />
                ) : (
                  <div className="garage-hero-placeholder">AV</div>
                )}
              </div>

              <div className="garage-hero-bottom">
                <span>EST. 2026</span>
                <span>THE ART OF AUTOMOTIVE</span>
                <span>COLLECTION / 001</span>
              </div>
            </div>

            <div className="garage-stats">
              <div className="garage-stat">
                <span className="garage-stat-icon">◈</span>
                <div>
                  <span className="garage-stat-label">TOTAL VEHICLES</span>
                  <strong>{garageCars.length.toString().padStart(2, "0")}</strong>
                  <small>IN YOUR COLLECTION</small>
                </div>
              </div>

              <div className="garage-stat">
                <span className="garage-stat-icon">↗</span>
                <div>
                  <span className="garage-stat-label">TOTAL POWER</span>
                  <strong>{garagePower.toLocaleString("en-US")} <small>HP</small></strong>
                  <small>COMBINED HORSEPOWER</small>
                </div>
              </div>

              <div className="garage-stat">
                <span className="garage-stat-icon">⌁</span>
                <div>
                  <span className="garage-stat-label">AVERAGE TOP SPEED</span>
                  <strong>
                    {garageCars.length
                      ? Math.round(garageSpeed / garageCars.length)
                      : 0}
                    <small> KM/H</small>
                  </strong>
                  <small>ACROSS YOUR GARAGE</small>
                </div>
              </div>

              <div className="garage-stat">
                <span className="garage-stat-icon">$</span>
                <div>
                  <span className="garage-stat-label">COLLECTION VALUE</span>
                  <strong>
                    ${garageValue.toLocaleString("en-US")}
                  </strong>
                  <small>ESTIMATED TOTAL VALUE</small>
                </div>
              </div>
            </div>

            <div className="garage-collection-heading">
              <div>
                <p className="eyebrow">YOUR PRIVATE MOTOR CLUB</p>
                <h2>
                  The <span>collection.</span>
                </h2>
              </div>

              <span className="garage-collection-count">
                {garageFilteredCars.length} / {garageCars.length} VEHICLES
              </span>
            </div>

            {garageCars.length > 0 ? (
              <>
                <div className="garage-toolbar">
                  <div className="garage-search">
                    <span>⌕</span>
                    <input
                      type="text"
                      placeholder="Search your collection..."
                      value={garageSearch}
                      onChange={(event) => setGarageSearch(event.target.value)}
                    />
                    {garageSearch && (
                      <button onClick={() => setGarageSearch("")}>×</button>
                    )}
                  </div>

                  <select
                    value={garageBrand}
                    onChange={(event) => setGarageBrand(event.target.value)}
                  >
                    {garageBrands.map((item) => (
                      <option key={item} value={item}>
                        {item === "All" ? "All brands" : item}
                      </option>
                    ))}
                  </select>

                  <select
                    value={garageSort}
                    onChange={(event) => setGarageSort(event.target.value)}
                  >
                    <option value="newest">Recently added</option>
                    <option value="price-high">Price: high to low</option>
                    <option value="price-low">Price: low to high</option>
                    <option value="power">Most powerful</option>
                    <option value="speed">Highest top speed</option>
                    <option value="year">Newest year</option>
                  </select>

                  <button
                    className={`garage-filter-button ${garageFavoritesOnly ? "active" : ""
                      }`}
                    onClick={() => setGarageFavoritesOnly((prev) => !prev)}
                  >
                    ♥ Favorites
                  </button>

                  <div className="garage-view-switch">
                    <button
                      className={garageView === "grid" ? "active" : ""}
                      onClick={() => setGarageView("grid")}
                      aria-label="Grid view"
                    >
                      ▦
                    </button>
                    <button
                      className={garageView === "list" ? "active" : ""}
                      onClick={() => setGarageView("list")}
                      aria-label="List view"
                    >
                      ☰
                    </button>
                  </div>
                </div>

                {garageFilteredCars.length > 0 ? (
                  <div className={`garage-cars ${garageView}`}>
                    {garageFilteredCars.map((car, index) => (
                      <article
                        className="garage-car-card"
                        key={car.id}
                        onClick={() => openCar(car)}
                      >
                        <div className="garage-car-image">
                          <CarImage src={car.image} alt={car.name} />

                          <span className="garage-car-index">
                            NO. {String(index + 1).padStart(2, "0")}
                          </span>

                          <span className="garage-car-badge">
                            PRIVATE COLLECTION
                          </span>

                          <button
                            className={`garage-favorite ${favorites.includes(car.id) ? "active" : ""
                              }`}
                            onClick={(event) => {
                              event.stopPropagation();
                              toggleFavorite(car.id);
                            }}
                            aria-label="Toggle favorite"
                          >
                            {favorites.includes(car.id) ? "♥" : "♡"}
                          </button>

                          <button
                            className="garage-open-button"
                            onClick={(event) => {
                              event.stopPropagation();
                              openCar(car);
                            }}
                          >
                            VIEW CAR ↗
                          </button>
                        </div>

                        <div className="garage-car-content">
                          <div className="garage-car-meta">
                            <span>{car.brand || "AUTOVERSE"}</span>
                            <span>{car.year}</span>
                          </div>

                          <h3>{car.name}</h3>

                          <div className="garage-car-specs">
                            <div>
                              <span>POWER</span>
                              <strong>{car.power || "—"}</strong>
                            </div>
                            <div>
                              <span>0–100 KM/H</span>
                              <strong>{car.speed || "—"}</strong>
                            </div>
                            <div>
                              <span>TOP SPEED</span>
                              <strong>{car.maxSpeed || "—"}</strong>
                            </div>
                          </div>

                          <div className="garage-car-footer">
                            <div>
                              <span>ESTIMATED VALUE</span>
                              <strong>
                                ${Number(car.price || 0).toLocaleString("en-US")}
                              </strong>
                            </div>

                            <button
                              className="garage-delete-button"
                              onClick={(event) => {
                                event.stopPropagation();
                                deleteCar(car.id);
                              }}
                              aria-label={`Delete ${car.name}`}
                              title="Remove from garage"
                            >
                              <span>×</span>
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="garage-no-results">
                    <span>⌕</span>
                    <h3>No cars found.</h3>
                    <p>Try changing your search or filters.</p>
                    <button
                      className="text-button"
                      onClick={() => {
                        setGarageSearch("");
                        setGarageBrand("All");
                        setGarageFavoritesOnly(false);
                      }}
                    >
                      Reset filters ↗
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="garage-empty-state">
                <div className="garage-empty-art">
                  <span>AV</span>
                  <div className="garage-empty-line" />
                </div>

                <p className="eyebrow">YOUR STORY STARTS HERE</p>
                <h3>
                  An empty garage.
                  <br />
                  <span>Infinite possibilities.</span>
                </h3>
                <p>
                  Every great collection starts with one car.
                  Add your first vehicle and build a garage
                  that represents your passion.
                </p>

                <button
                  className="primary-button"
                  onClick={() => setShowForm(true)}
                >
                  Add your first car ↗
                </button>
              </div>
            )}
          </section>
        )}

        {activePage === "favorites" && (
          <section className="section page-section">
            <div className="section-heading">
              <div>
                <p className="eyebrow">YOUR PERSONAL LIST</p>
                <h2>
                  My <span>favorites.</span>
                </h2>
              </div>
            </div>

            {favoriteCars.length > 0 ? (
              renderCars(favoriteCars)
            ) : (
              <div className="empty-garage">
                <span>♡</span>
                <h3>No favorites yet.</h3>
                <p>Save cars you like and find them here.</p>

                <button
                  className="primary-button"
                  onClick={() => setActivePage("cars")}
                >
                  Discover cars ↗
                </button>
              </div>
            )}
          </section>
        )}

        {activePage === "about" && (
          <section className="section page-section about-page">
            <div className="about-hero">
              <div className="about-hero-content">
                <p className="eyebrow">MORE THAN JUST CARS // EST. 2026</p>

                <h2>
                  Welcome to <span>AutoVerse.</span>
                </h2>

                <p className="about-main-text">
                  AutoVerse is a digital showroom and private motor club built
                  for enthusiasts who appreciate pure engineering, iconic design
                  and visceral sound. Explore legendary machines, test their
                  engines and curate your own dream garage.
                </p>

                <div className="about-hero-actions">
                  <button
                    className="primary-button"
                    onClick={() => setActivePage("cars")}
                  >
                    Explore catalog <span>↗</span>
                  </button>

                  <button
                    className="garage-filter-button"
                    onClick={() => setActivePage("garage")}
                  >
                    Open my garage ↗
                  </button>
                </div>
              </div>

              <div className="about-telemetry-card">
                <div className="about-telemetry-top">
                  <span>SYSTEM TELEMETRY</span>
                  <span className="about-telemetry-live">
                    <i /> ONLINE
                  </span>
                </div>

                <div className="about-telemetry-grid">
                  <div>
                    <span>CATALOG MODELS</span>
                    <strong>{normalizedCars.length.toString().padStart(2, "0")}</strong>
                  </div>
                  <div>
                    <span>MANUFACTURERS</span>
                    <strong>{(brands.length - 1).toString().padStart(2, "0")}</strong>
                  </div>
                  <div>
                    <span>PRIVATE GARAGE</span>
                    <strong>{garageCars.length.toString().padStart(2, "0")}</strong>
                  </div>
                  <div>
                    <span>SAVED FAVORITES</span>
                    <strong>{favorites.length.toString().padStart(2, "0")}</strong>
                  </div>
                </div>

                <div className="about-telemetry-footer">
                  <span>AUTOVERSE ENGINE v2.6</span>
                  <span>01 / PERFORMANCE CLUB</span>
                </div>
              </div>
            </div>

            <div className="about-grid">
              <div
                className="about-pillar-card"
                onClick={() => setActivePage("cars")}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === "Enter" && setActivePage("cars")}
              >
                <div className="about-pillar-top">
                  <span>01</span>
                  <small>CATALOG</small>
                </div>
                <h3>Discover</h3>
                <p>
                  Explore world-class supercars, hypercars and track icons.
                  Filter by brand, category, power and 0–100 km/h sprint times.
                </p>
                <span className="about-pillar-link">BROWSE CARS ↗</span>
              </div>

              <div
                className="about-pillar-card"
                onClick={() => setActivePage("favorites")}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === "Enter" && setActivePage("favorites")}
              >
                <div className="about-pillar-top">
                  <span>02</span>
                  <small>SHORTLIST</small>
                </div>
                <h3>Collect</h3>
                <p>
                  Bookmark the machines that inspire you most, export high-res
                  PNG specification cards and keep your dream lineup ready.
                </p>
                <span className="about-pillar-link">VIEW FAVORITES ↗</span>
              </div>

              <div
                className="about-pillar-card"
                onClick={() => setActivePage("garage")}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === "Enter" && setActivePage("garage")}
              >
                <div className="about-pillar-top">
                  <span>03</span>
                  <small>CLUB</small>
                </div>
                <h3>Personalize</h3>
                <p>
                  Build your private automotive collection, track combined
                  horsepower and valuation, and back up your garage via JSON.
                </p>
                <span className="about-pillar-link">ENTER GARAGE ↗</span>
              </div>
            </div>

            <div className="about-features-strip">
              <div className="about-feature-item">
                <span>◈ 3D SHOWROOM</span>
                <p>Interactive 360° models for flagship cars</p>
              </div>
              <div className="about-feature-item">
                <span>⌁ ENGINE SIMULATOR</span>
                <p>Synthesized V8, V10 & V12 throttle acoustics</p>
              </div>
              <div className="about-feature-item">
                <span>↓ SPEC CARDS</span>
                <p>One-click 1080×1350 PNG poster export</p>
              </div>
              <div className="about-feature-item">
                <span>⇄ JSON SYNC</span>
                <p>Instant backup & restore for your garage</p>
              </div>
            </div>

            <div className="about-bottom">
              <div>
                <p className="eyebrow">READY TO DRIVE?</p>
                <h3>
                  Built for true <span>car enthusiasts.</span>
                </h3>
                <p>
                  Whether you admire naturally aspirated track weapons or
                  hybrid hypercars, AutoVerse puts the entire showroom at your
                  fingertips.
                </p>
              </div>

              <button
                className="primary-button"
                onClick={() => setActivePage("cars")}
              >
                Start exploring <span>↗</span>
              </button>
            </div>
          </section>
        )}
      </main>

      <footer className="footer">
        <div className="footer-top">
          <div className="footer-brand">
            <button
              className="logo"
              onClick={() => {
                setActivePage("home");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            >
              AUTO<span>VERSE</span>
              <small>THE WORLD OF CARS</small>
            </button>
            <p className="footer-bio">
              Digital automotive showroom, interactive V8–V12 telemetry simulator,
              and personal collector garage.
            </p>
            <div className="footer-status">
              <i />
              <span>
                SYSTEM ONLINE · {garage.length} IN GARAGE · {favorites.length} SAVED
              </span>
            </div>
          </div>

          <div className="footer-col">
            <span className="footer-col-title">NAVIGATION</span>
            {[
              ["home", "Home"],
              ["cars", "Cars Catalog"],
              ["drag", "Drag Race 402M"],
              ["garage", "My Garage"],
              ["favorites", "Favorites"],
              ["about", "About Platform"],
            ].map(([page, label]) => (
              <button
                key={page}
                className={activePage === page ? "active" : ""}
                onClick={() => {
                  setActivePage(page);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="footer-col">
            <span className="footer-col-title">QUICK ACTIONS</span>
            <button onClick={() => setShowForm(true)}>+ Add Vehicle</button>
            <button
              onClick={() => {
                if (cars.length) {
                  const randomCar = cars[Math.floor(Math.random() * cars.length)];
                  setSelectedCar(randomCar);
                }
              }}
            >
              Random Supercar ↗
            </button>
            <button
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            >
              Back to Top ↑
            </button>
          </div>
        </div>

        <div className="footer-bottom">
          <p>© {new Date().getFullYear()} AUTOVERSE PERFORMANCE ARCHIVE</p>
          <span className="footer-tag">DESIGNED FOR AUTOMOTIVE ENTHUSIASTS</span>
        </div>
      </footer>

      {/* TOAST NOTIFICATIONS */}
      {toasts.length > 0 && (
        <div className="av-toast-stack" role="status" aria-live="polite">
          {toasts.map((toast) => (
            <div key={toast.id} className={`av-toast ${toast.tone}`}>
              <span className="av-toast-dot" />
              <span>{toast.message}</span>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div
          className="modal-overlay add-car-overlay"
          onClick={() => setShowForm(false)}
        >
          <form
            className="car-modal add-car-modal"
            onSubmit={addCar}
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="add-car-close"
              onClick={() => setShowForm(false)}
              aria-label="Close"
            >
              ×
            </button>

            <div className="add-car-form-side">
              <div className="add-car-heading">
                <p className="eyebrow">AUTOVERSE / PRIVATE GARAGE</p>
                <h2>
                  Add your <span>machine.</span>
                </h2>
                <p>
                  Create a new entry in your personal automotive collection.
                </p>
              </div>

              <div className="add-car-section-title">
                <span>01</span>
                <div>
                  <strong>GENERAL INFORMATION</strong>
                  <small>Tell us about your vehicle</small>
                </div>
              </div>

              <div className="add-car-fields">
                <div className="add-car-field full">
                  <label>VEHICLE NAME</label>
                  <input
                    required
                    placeholder="e.g. Porsche 911 GT3 RS"
                    value={newCar.name}
                    onChange={(event) =>
                      updateNewCar("name", event.target.value)
                    }
                  />
                </div>

                <div className="add-car-field">
                  <label>BRAND</label>
                  <input
                    required
                    placeholder="Porsche"
                    value={newCar.brand}
                    onChange={(event) =>
                      updateNewCar("brand", event.target.value)
                    }
                  />
                </div>

                <div className="add-car-field">
                  <label>MODEL YEAR</label>
                  <input
                    required
                    type="number"
                    min="1886"
                    max="2100"
                    placeholder="2024"
                    value={newCar.year}
                    onChange={(event) =>
                      updateNewCar("year", event.target.value)
                    }
                  />
                </div>

                <div className="add-car-field">
                  <label>CATEGORY</label>
                  <select
                    value={newCar.category}
                    onChange={(event) =>
                      updateNewCar("category", event.target.value)
                    }
                  >
                    <option value="Supercar">Supercar</option>
                    <option value="Hypercar">Hypercar</option>
                    <option value="Sports Car">Sports Car</option>
                    <option value="Luxury">Luxury</option>
                    <option value="Coupe">Coupe</option>
                    <option value="SUV">SUV</option>
                    <option value="Sedan">Sedan</option>
                    <option value="Classic">Classic</option>
                  </select>
                </div>

                <div className="add-car-field">
                  <label>PRICE / USD</label>
                  <input
                    required
                    type="number"
                    min="0"
                    placeholder="150000"
                    value={newCar.price}
                    onChange={(event) =>
                      updateNewCar("price", event.target.value)
                    }
                  />
                </div>
              </div>

              <div className="add-car-section-title add-car-performance-title">
                <span>02</span>
                <div>
                  <strong>PERFORMANCE</strong>
                  <small>Engine and speed specifications</small>
                </div>
              </div>

              <div className="add-car-fields">
                <div className="add-car-field">
                  <label>ENGINE POWER</label>
                  <input
                    placeholder="500 HP"
                    value={newCar.power}
                    onChange={(event) =>
                      updateNewCar("power", event.target.value)
                    }
                  />
                </div>

                <div className="add-car-field">
                  <label>0–100 KM/H</label>
                  <input
                    placeholder="3.2 sec"
                    value={newCar.speed}
                    onChange={(event) =>
                      updateNewCar("speed", event.target.value)
                    }
                  />
                </div>

                <div className="add-car-field full">
                  <label>TOP SPEED</label>
                  <input
                    placeholder="320 km/h"
                    value={newCar.maxSpeed}
                    onChange={(event) =>
                      updateNewCar("maxSpeed", event.target.value)
                    }
                  />
                </div>
              </div>

              <div className="add-car-section-title add-car-performance-title">
                <span>03</span>
                <div>
                  <strong>EXTRA DETAILS</strong>
                  <small>Give your car its identity</small>
                </div>
              </div>

              <div className="add-car-fields">
                <div className="add-car-field full">
                  <label>IMAGE URL</label>
                  <input
                    type="url"
                    placeholder="https://example.com/car.jpg"
                    value={newCar.image}
                    onChange={(event) =>
                      updateNewCar("image", event.target.value)
                    }
                  />
                </div>

                <div className="add-car-field full">
                  <label>DESCRIPTION</label>
                  <textarea
                    placeholder="Describe your vehicle..."
                    value={newCar.description}
                    onChange={(event) =>
                      updateNewCar("description", event.target.value)
                    }
                  />
                </div>
              </div>

              <div className="add-car-actions">
                <button
                  type="button"
                  className="add-car-cancel"
                  onClick={() => setShowForm(false)}
                >
                  CANCEL
                </button>

                <button type="submit" className="add-car-submit">
                  ADD TO GARAGE <span>↗</span>
                </button>
              </div>

              <p className="add-car-footnote">
                AUTOVERSE PRIVATE COLLECTION · 2026
              </p>
            </div>

            <aside className="add-car-preview">
              <div className="add-car-preview-top">
                <span>LIVE PREVIEW</span>
                <span className="add-car-live">
                  <i /> LIVE
                </span>
              </div>

              <div className="add-car-preview-visual">
                {newCar.image ? (
                  <img src={newCar.image} alt="Vehicle preview" />
                ) : (
                  <div className="add-car-preview-placeholder">
                    <span>AV</span>
                    <small>YOUR CAR WILL APPEAR HERE</small>
                  </div>
                )}

                <span className="add-car-preview-number">001</span>
                <span className="add-car-preview-category">
                  {newCar.category || "YOUR CATEGORY"}
                </span>
              </div>

              <div className="add-car-preview-info">
                <span className="add-car-preview-brand">
                  {newCar.brand || "YOUR BRAND"} / {newCar.year || "YEAR"}
                </span>

                <h3>{newCar.name || "Your dream car."}</h3>

                <div className="add-car-preview-specs">
                  <div>
                    <span>POWER</span>
                    <strong>{newCar.power || "—"}</strong>
                  </div>
                  <div>
                    <span>0–100 KM/H</span>
                    <strong>{newCar.speed || "—"}</strong>
                  </div>
                  <div>
                    <span>TOP SPEED</span>
                    <strong>{newCar.maxSpeed || "—"}</strong>
                  </div>
                </div>

                <div className="add-car-preview-price">
                  <span>ESTIMATED VALUE</span>
                  <strong>
                    ${Number(newCar.price || 0).toLocaleString("en-US")}
                  </strong>
                </div>
              </div>

              <div className="add-car-preview-bottom">
                <span>AUTOVERSE</span>
                <span>PRIVATE MOTOR CLUB</span>
              </div>
            </aside>
          </form>
        </div>
      )}

      {selectedCar && (
        <div
          className="modal-overlay car-details-overlay"
          onClick={() => setSelectedCar(null)}
        >
          <div
            className="car-modal car-details-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="modal-close"
              onClick={() => setSelectedCar(null)}
              aria-label="Close modal"
            >
              ×
            </button>

            <div className="modal-car-visual ferrari-gallery">
              <span className="modal-number">AUTOVERSE / 001</span>

              {carModels[selectedCar.id] ? (
                <>
                  <div className="ferrari-gallery-content" key={galleryIndex}>
                    {galleryIndex === 0 && (
                      <CarImage
                        src={selectedCar.image}
                        alt={`${selectedCar.name} front view`}
                      />
                    )}

                    {galleryIndex === 1 && (
                      <img
                        className="ferrari-gallery-image"
                        src={
                          selectedCar.galleryImage || selectedCar.image
                        }
                        alt={`${selectedCar.name} second view`}
                      />
                    )}

                    {galleryIndex === 2 && (
                      <Car3D model={carModels[selectedCar.id]} />
                    )}
                  </div>

                  <button
                    className="gallery-arrow gallery-arrow-left"
                    onClick={() =>
                      setGalleryIndex((prev) => (prev === 0 ? 2 : prev - 1))
                    }
                    aria-label="Previous slide"
                  >
                    ‹
                  </button>

                  <button
                    className="gallery-arrow gallery-arrow-right"
                    onClick={() =>
                      setGalleryIndex((prev) => (prev === 2 ? 0 : prev + 1))
                    }
                    aria-label="Next slide"
                  >
                    ›
                  </button>

                  <div className="gallery-dots">
                    {[0, 1, 2].map((dot) => (
                      <button
                        key={dot}
                        className={`gallery-dot ${galleryIndex === dot ? "active" : ""
                          }`}
                        onClick={() => setGalleryIndex(dot)}
                        aria-label={`Show gallery slide ${dot + 1}`}
                      />
                    ))}
                  </div>
                </>
              ) : (
                <CarImage
                  src={selectedCar.image}
                  alt={selectedCar.name}
                />
              )}

              <span className="modal-image-label">
                {selectedCar.category || "SPORT COLLECTION"}
              </span>
            </div>

            <div className="modal-car-content">
              <p className="eyebrow">
                {selectedCar.brand} / {selectedCar.year}
              </p>

              <h2>{selectedCar.name}</h2>

              <p className="modal-description">
                {selectedCar.description ||
                  "Discover this automobile and its unique characteristics."}
              </p>

              <div className="modal-specs">
                <div>
                  <span>POWER</span>
                  <strong>{selectedCar.power || "—"}</strong>
                </div>

                <div>
                  <span>0-100 KM/H</span>
                  <strong>{selectedCar.speed || "—"}</strong>
                </div>

                <div>
                  <span>TOP SPEED</span>
                  <strong>{selectedCar.maxSpeed || "—"}</strong>
                </div>
              </div>

              <EngineSimulator car={selectedCar} />

              <div className="modal-bottom">
                <div>
                  <span>ESTIMATED PRICE</span>
                  <strong className="modal-price">
                    ${Number(selectedCar.price || 0).toLocaleString("en-US")}
                  </strong>
                </div>

                <div className="modal-bottom-actions">
                  <button
                    type="button"
                    className="garage-filter-button modal-poster-btn"
                    onClick={() => openDragRaceWithCar(selectedCar.id)}
                    title="Challenge another car in 402m Drag Race"
                  >
                    ⚡ Race
                  </button>

                  <button
                    type="button"
                    className="garage-filter-button modal-poster-btn"
                    onClick={() => downloadCarPoster(selectedCar)}
                    title="Download PNG spec card"
                  >
                    ↓ Spec Card
                  </button>

                  <button
                    className="primary-button modal-favorite"
                    onClick={() => toggleFavorite(selectedCar.id)}
                  >
                    {favorites.includes(selectedCar.id)
                      ? "♥ Saved"
                      : "♡ Add to favorites"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      <TrackHudOverlay
        active={trackMode}
        onToggle={() => setTrackMode((prev) => !prev)}
      />
    </div>
  );
}