import { useState, useEffect } from "react";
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

export default function App() {
  const [activePage, setActivePage] = useState("home");
  const [search, setSearch] = useState("");
  const [brand, setBrand] = useState("All");

  const [favorites, setFavorites] = useState(() => {
    return JSON.parse(localStorage.getItem("autoverse-favorites")) || [];
  });

  const [garage, setGarage] = useState(() => {
    return JSON.parse(localStorage.getItem("autoverse-garage")) || [];
  });

  const [selectedCar, setSelectedCar] = useState(null);
  const [galleryIndex, setGalleryIndex] = useState(0);

  useEffect(() => {
    setGalleryIndex(0);
  }, [selectedCar?.id]);
  const [showForm, setShowForm] = useState(false);

  const [newCar, setNewCar] = useState({
    name: "",
    brand: "",
    year: "2024",
    price: "",
    power: "",
    speed: "",
    maxSpeed: "",
    image: "",
    description: "",
  });

  const allCars = [...cars, ...garage].filter(Boolean);

  const normalizedCars = allCars.map((car) => ({
    ...car,
    name: car.name || `${car.brand} ${car.model || ""}`.trim(),
    power: car.power || `${car.hp || "—"} HP`,
    speed: car.speed || car.acceleration || "—",
    maxSpeed: car.maxSpeed || (car.speed && typeof car.speed === "number"
      ? `${car.speed} km/h`
      : "—"),
    category: car.category || car.type || "Car",
    price: Number(
      String(car.price || 0).replace(/[$,]/g, "")
    ) || 0,
  }));

  const brands = [
    "All",
    ...new Set(allCars.map((car) => car.brand).filter(Boolean)),
  ];

  const filteredCars = normalizedCars.filter((car) => {
    const searchValue = search.trim().toLowerCase();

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

    const matchesBrand =
      brand === "All" || car.brand === brand;

    return matchesSearch && matchesBrand;
  });

  const favoriteCars = normalizedCars.filter(
    (car) => car && favorites.includes(car.id)
  );

  const toggleFavorite = (id) => {
    setFavorites((prev) => {
      const updated = prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id];

      localStorage.setItem(
        "autoverse-favorites",
        JSON.stringify(updated)
      );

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
      category: "My car",
    };

    const updatedGarage = [...garage, car];

    setGarage(updatedGarage);

    localStorage.setItem(
      "autoverse-garage",
      JSON.stringify(updatedGarage)
    );

    setNewCar({
      name: "",
      brand: "",
      year: "2024",
      price: "",
      power: "",
      speed: "",
      maxSpeed: "",
      image: "",
      description: "",
    });

    setShowForm(false);
  };

  const deleteCar = (id) => {
    const updatedGarage = garage.filter((car) => car.id !== id);

    setGarage(updatedGarage);

    localStorage.setItem(
      "autoverse-garage",
      JSON.stringify(updatedGarage)
    );

    setFavorites((prev) => {
      const updatedFavorites = prev.filter((item) => item !== id);

      localStorage.setItem(
        "autoverse-favorites",
        JSON.stringify(updatedFavorites)
      );

      return updatedFavorites;
    });
  };

  const renderCars = (list) => (
    <div className="cars-grid">
      {list.filter(Boolean).map((car) => (
        <article
          className="car-card"
          key={car.id}
          onClick={() => setSelectedCar(car)}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              setSelectedCar(car);
            }
          }}
          role="button"
          tabIndex={0}>
          <div className="car-photo">
            <CarImage
              src={car.image}
              alt={car.name}
            />
            <button
              className={`favorite-button ${favorites.includes(car.id) ? "active" : ""}`}
              onClick={(event) => {
                event.stopPropagation();
                toggleFavorite(car.id);
              }}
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
        <button
          className="logo"
          onClick={() => setActivePage("home")}
        >
          AUTO<span>VERSE</span>
          <small>THE WORLD OF CARS</small>
        </button>

        <nav>
          <button
            className={activePage === "home" ? "active-link" : ""}
            onClick={() => setActivePage("home")}
          >
            Home
          </button>

          <button
            className={activePage === "cars" ? "active-link" : ""}
            onClick={() => setActivePage("cars")}
          >
            Cars
          </button>

          <button
            className={activePage === "garage" ? "active-link" : ""}
            onClick={() => setActivePage("garage")}
          >
            Garage
          </button>

          <button
            className={activePage === "favorites" ? "active-link" : ""}
            onClick={() => setActivePage("favorites")}
          >
            Favorites ({favorites.length})
          </button>

          <button
            className={activePage === "about" ? "active-link" : ""}
            onClick={() => setActivePage("about")}
          >
            About
          </button>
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
            <section className="hero" id="home">
              <div className="hero-content">
                <p className="eyebrow">
                  DISCOVER YOUR DREAM CAR
                </p>

                <h1>
                  DRIVE YOUR
                  <br />
                  <span>DREAM.</span>
                </h1>

                <p className="hero-description">
                  Welcome to AutoVerse — your personal destination
                  for discovering the world's most exciting cars.
                  Explore legendary brands, powerful engines and
                  incredible automotive design.
                </p>

                <button
                  className="primary-button"
                  onClick={() => setActivePage("cars")}
                >
                  Explore collection <span>↗</span>
                </button>

                <div className="hero-stats">
                  <div>
                    <strong>{allCars.length}+</strong>
                    <span>Cars</span>
                  </div>

                  <div>
                    <strong>{brands.length - 1}</strong>
                    <span>Brands</span>
                  </div>

                  <div>
                    <strong>{favorites.length}</strong>
                    <span>Favorites</span>
                  </div>
                </div>
              </div>

              <div className="hero-image">
                {cars[0] && (
                  <CarImage
                    src={cars[0].image}
                    alt={cars[0].name}
                    loading="eager"
                  />
                )}

                <div className="hero-image-label">
                  <span>01 / FEATURED</span>
                  <strong>{cars[0]?.name || "AUTOVERSE"}</strong>
                </div>
              </div>
            </section>

            <section className="section">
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
              <div className="racing-heading">
                <p className="eyebrow">FEEL THE SPEED</p>
                <h2>
                  THE ROAD NEVER <span>ENDS.</span>
                </h2>
                <p>Every legend has a road to conquer.</p>
              </div>

              <div className="racing-track">
                <div className="track-glow" />

                <div className="track-line track-line-top" />
                <div className="track-line track-line-bottom" />

                <div className="track-road">
                  <div className="road-markings" />

                  <img
                    src={`${import.meta.env.BASE_URL}car-side.png`}
                    alt="Sports car"
                    className="track-car-image"
                  />
                </div>

                <div className="track-label track-label-left">
                  AUTOVERSE CIRCUIT
                </div>

                <div className="track-label track-label-right">
                  FULL THROTTLE
                </div>
              </div>

              <div className="racing-footer">
                <span>01 — SPEED</span>
                <span>02 — PASSION</span>
                <span>03 — PERFORMANCE</span>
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
          <section className="section page-section">
            <div className="section-heading">
              <div>
                <p className="eyebrow">YOUR PERSONAL COLLECTION</p>
                <h2>
                  My <span>garage.</span>
                </h2>
                <p className="page-description">
                  Add your own cars and create a collection
                  of your favorite automobiles.
                </p>
              </div>

              <button
                className="primary-button"
                onClick={() => setShowForm(true)}
              >
                + Add a car
              </button>
            </div>

            {garage.length > 0 ? (
              <div className="cars-grid">
                {garage.map((car) => (
                  <article
                    className="car-card"
                    key={car.id}
                    onClick={() => setSelectedCar(car)}
                  >
                    <div className="car-photo">
                      <CarImage src={car.image} alt={car.name} />

                      <span className="car-category">
                        MY GARAGE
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
                        <button onClick={() => setSelectedCar(car)}>
                          Details ↗
                        </button>
                        <button
                          className="delete-button"
                          onClick={(event) => {
                            event.stopPropagation();
                            deleteCar(car.id);
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="empty-garage">
                <span>01</span>
                <h3>Your garage is empty.</h3>
                <p>
                  Start building your collection by adding
                  your first car.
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
                <p>
                  Save cars you like and find them here.
                </p>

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
        <button
          className="logo"
          onClick={() => setActivePage("home")}
        >
          AUTO<span>VERSE</span>
          <small>THE WORLD OF CARS</small>
        </button>

        <p>© 2026 AUTOVERSE. ALL RIGHTS RESERVED.</p>

        <span className="footer-tag">
          BUILT FOR CAR ENTHUSIASTS
        </span>
      </footer>

      {showForm && (
        <div
          className="modal-overlay"
          onClick={() => setShowForm(false)}
        >
          <form
            className="car-modal add-car-modal"
            onSubmit={addCar}
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="modal-close"
              onClick={() => setShowForm(false)}
            >
              ×
            </button>

            <p className="eyebrow">YOUR COLLECTION</p>
            <h2>Add a new car</h2>

            <label>Car name</label>
            <input
              required
              placeholder="Porsche 911"
              value={newCar.name}
              onChange={(event) =>
                setNewCar({ ...newCar, name: event.target.value })
              }
            />

            <label>Brand</label>
            <input
              required
              placeholder="Porsche"
              value={newCar.brand}
              onChange={(event) =>
                setNewCar({ ...newCar, brand: event.target.value })
              }
            />

            <label>Year</label>
            <input
              required
              type="number"
              value={newCar.year}
              onChange={(event) =>
                setNewCar({ ...newCar, year: event.target.value })
              }
            />

            <label>Price in dollars</label>
            <input
              required
              type="number"
              min="0"
              placeholder="100000"
              value={newCar.price}
              onChange={(event) =>
                setNewCar({ ...newCar, price: event.target.value })
              }
            />

            <label>Power</label>
            <input
              placeholder="500 HP"
              value={newCar.power}
              onChange={(event) =>
                setNewCar({ ...newCar, power: event.target.value })
              }
            />

            <label>Acceleration</label>
            <input
              placeholder="3.5 sec"
              value={newCar.speed}
              onChange={(event) =>
                setNewCar({ ...newCar, speed: event.target.value })
              }
            />

            <label>Top speed</label>
            <input
              placeholder="300 km/h"
              value={newCar.maxSpeed}
              onChange={(event) =>
                setNewCar({ ...newCar, maxSpeed: event.target.value })
              }
            />

            <label>Photo URL</label>
            <input
              placeholder="https://example.com/car.jpg"
              value={newCar.image}
              onChange={(event) =>
                setNewCar({ ...newCar, image: event.target.value })
              }
            />

            <label>Description</label>
            <textarea
              placeholder="Tell us about this car..."
              value={newCar.description}
              onChange={(event) =>
                setNewCar({
                  ...newCar,
                  description: event.target.value,
                })
              }
            />

            <button type="submit" className="primary-button">
              Add to my garage ↗
            </button>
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
                        src={selectedCar.galleryImage || selectedCar.image}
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
                        className={`gallery-dot ${galleryIndex === dot ? "active" : ""}`}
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
      )}
    </div>
  );
}