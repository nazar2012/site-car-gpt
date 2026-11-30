import { useState, useEffect, useRef } from "react";
import { cars } from "./data/cars";
import CarImage from "./components/CarImage";
import EngineSimulator from "./components/EngineSimulator";
import Car3D from "./components/Car3D";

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

export default function App() {
  const [activePage, setActivePage] = useState("home");
  const [search, setSearch] = useState("");
  const [brand, setBrand] = useState("All");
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

  const importInputRef = useRef(null);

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

  // 1. Закрытие модалок по клавише Esc
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        if (selectedCar) setSelectedCar(null);
        if (showForm) setShowForm(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedCar, showForm]);

  // 2. Блокировка скролла страницы при открытой модалке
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
    ...new Set(allCars.map((car) => car.brand).filter(Boolean)),
  ];

  const searchValue = search.trim().toLowerCase();

  const filteredCars = normalizedCars.filter((car) => {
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

    return matchesSearch && matchesBrand;
  });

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
    setFavorites((prev) => {
      const updated = prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id];

      saveFavorites(updated);
      return updated;
    });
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

    setNewCar({ ...emptyCar });
    setShowForm(false);
  };

  const deleteCar = (id) => {
    const updatedGarage = garage.filter((car) => car.id !== id);

    setGarage(updatedGarage);
    saveGarage(updatedGarage);

    setFavorites((prev) => {
      const updated = prev.filter((item) => item !== id);
      saveFavorites(updated);
      return updated;
    });

    if (selectedCar?.id === id) {
      setSelectedCar(null);
    }
  };

  // 3. Экспорт гаража в JSON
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
  };

  // 4. Импорт гаража из JSON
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
          alert("Invalid AutoVerse garage JSON file.");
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
      } catch {
        alert("Could not read JSON file.");
      } finally {
        event.target.value = "";
      }
    };
    reader.readAsText(file);
  };

  // 5. Генерация и скачивание постера-карточки авто (PNG)
  const downloadCarPoster = (car) => {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext("2d");

    // Фон
    const bgGrad = ctx.createLinearGradient(0, 0, 1080, 1350);
    bgGrad.addColorStop(0, "#171717");
    bgGrad.addColorStop(1, "#090909");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1080, 1350);

    // Красное свечение сверху
    const glow = ctx.createRadialGradient(540, 420, 40, 540, 420, 480);
    glow.addColorStop(0, "rgba(230, 57, 57, 0.25)");
    glow.addColorStop(1, "rgba(230, 57, 57, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 1080, 1350);

    // Рамка
    ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
    ctx.lineWidth = 2;
    ctx.strokeRect(48, 48, 984, 1254);

    // Логотип
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 36px sans-serif";
    ctx.fillText("AUTOVERSE", 90, 120);
    ctx.fillStyle = "#e63939";
    ctx.fillText(".", 312, 120);

    ctx.fillStyle = "#777777";
    ctx.font = "700 18px sans-serif";
    ctx.fillText("SPECIFICATION CARD // 2026", 690, 118);

    // Бренд и год
    ctx.fillStyle = "#e63939";
    ctx.font = "700 24px sans-serif";
    ctx.fillText(`${(car.brand || "AUTOVERSE").toUpperCase()}  /  ${car.year || "2026"}`, 90, 740);

    // Название авто
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 68px sans-serif";
    ctx.fillText(car.name.slice(0, 24), 90, 825);

    // Разделитель
    ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
    ctx.beginPath();
    ctx.moveTo(90, 880);
    ctx.lineTo(990, 880);
    ctx.stroke();

    // 3 колонки характеристик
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

    // Цена и категория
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
      <header className="header">
        <button className="logo" onClick={() => setActivePage("home")}>
          AUTO<span>VERSE</span>
          <small>THE WORLD OF CARS</small>
        </button>

        <nav>
          {[
            ["home", "Home"],
            ["cars", "Cars"],
            ["garage", "Garage"],
            ["favorites", `Favorites (${favorites.length})`],
            ["about", "About"],
          ].map(([page, label]) => (
            <button
              key={page}
              className={activePage === page ? "active-link" : ""}
              onClick={() => setActivePage(page)}
            >
              {label}
            </button>
          ))}
        </nav>

        <button
          className="header-button"
          onClick={() => setActivePage("cars")}
        >
          Explore cars ↗
        </button>
      </header>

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
                {cars[0] && (
                  <div
                    className="hero-car-parallax"
                    style={{
                      transform: `translateY(${Math.min(scrollY * 0.09, 55)}px) scale(${1 + Math.min(scrollY / 5000, 0.06)})`,
                    }}
                  >
                    <CarImage
                      src={cars[0].image}
                      alt={cars[0].name}
                      loading="eager"
                    />
                  </div>
                )}

                <div className="hero-image-label">
                  <span>01 / FEATURED MACHINE</span>
                  <strong>{cars[0]?.name || "AUTOVERSE"}</strong>
                </div>

                <div className="hero-car-specs">
                  <div>
                    <span>POWER</span>
                    <strong>{cars[0]?.hp ? `${cars[0].hp} HP` : "—"}</strong>
                  </div>

                  <div>
                    <span>TOP SPEED</span>
                    <strong>
                      {cars[0]?.speed ? `${cars[0].speed} KM/H` : "—"}
                    </strong>
                  </div>

                  <div>
                    <span>YEAR</span>
                    <strong>{cars[0]?.year || "—"}</strong>
                  </div>
                </div>

                <span className="hero-vertical-label">
                  PERFORMANCE / DESIGN / PASSION
                </span>
              </div>

              <div className="hero-scroll-indicator">
                <span>SCROLL TO EXPLORE</span>
                <div />
              </div>

              <div className="hero-background-number">01</div>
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

            <section className="home-banner">
              <p className="eyebrow">YOUR AUTOMOTIVE WORLD</p>

              <h2>
                Every car has
                <br />
                a <span>story.</span>
              </h2>

              <p>
                Find your favorite, build your personal garage
                and create your own automotive collection.
              </p>

              <button
                className="primary-button"
                onClick={() => setActivePage("garage")}
              >
                Create your garage ↗
              </button>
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
                    onClick={() => setActivePage("cars")}
                  >
                    DISCOVER THE WORLD OF SPEED
                    <span>↗</span>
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
                {filteredCars.length} VEHICLES AVAILABLE
              </p>
            </div>

            <div className="filters">
              <input
                type="text"
                placeholder="Search your dream car..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />

              <select
                value={brand}
                onChange={(event) => setBrand(event.target.value)}
              >
                {brands.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            {filteredCars.length > 0 ? (
              renderCars(filteredCars)
            ) : (
              <p className="empty-message">
                No cars found. Try another search.
              </p>
            )}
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
            <p className="eyebrow">MORE THAN JUST CARS</p>

            <h2>
              Welcome to <span>AutoVerse.</span>
            </h2>

            <p className="about-main-text">
              AutoVerse is a digital space created for everyone
              who loves automobiles. It brings together some of
              the world's most exciting cars in one place.
            </p>

            <div className="about-grid">
              <div>
                <span>01</span>
                <h3>Discover</h3>
                <p>
                  Explore different car brands, models and
                  categories. Find detailed information about
                  performance, speed and design.
                </p>
              </div>

              <div>
                <span>02</span>
                <h3>Collect</h3>
                <p>
                  Save the cars you love in your favorites.
                  Keep all your most interesting models together.
                </p>
              </div>

              <div>
                <span>03</span>
                <h3>Personalize</h3>
                <p>
                  Build your own garage by adding cars and
                  creating a personal automotive collection.
                </p>
              </div>
            </div>

            <div className="about-bottom">
              <h3>Built for car enthusiasts.</h3>
              <p>
                Whether you love sports cars, supercars or
                luxury vehicles, AutoVerse helps you explore
                the automotive world.
              </p>
            </div>
          </section>
        )}
      </main>

      <footer className="footer">
        <button className="logo" onClick={() => setActivePage("home")}>
          AUTO<span>VERSE</span>
          <small>THE WORLD OF CARS</small>
        </button>

        <p>© 2026 AUTOVERSE. ALL RIGHTS RESERVED.</p>

        <span className="footer-tag">BUILT FOR CAR ENTHUSIASTS</span>
      </footer>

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
    </div>
  );
}