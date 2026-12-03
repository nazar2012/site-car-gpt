import React, { useState, useEffect, useRef, useMemo } from "react";

// Парсер числовых характеристик из любых форматов строк ("789 HP", "2.9 s", "1,470 kg")
const parseSpecNumber = (val, fallback) => {
    if (typeof val === "number" && !Number.isNaN(val)) return val;
    if (!val) return fallback;
    const cleaned = String(val).replace(/,/g, "");
    const match = cleaned.match(/[\d.]+/);
    return match ? parseFloat(match[0]) : fallback;
};

// Расчёт кривой заезда на 402 метра (1/4 мили) на основе 0-100 км/ч, HP и массы
function buildQuarterMileProfile(car) {
    const hp = parseSpecNumber(car?.hp ?? car?.power ?? car?.horsepower, 650);
    const zeroTo100 = Math.max(
        1.8,
        parseSpecNumber(car?.acceleration ?? car?.zeroTo100 ?? car?.zeroToSixty, 3.2)
    );
    const weight = parseSpecNumber(car?.weight, 1520);

    // Базовое время квотера с учётом 0-100 и энерговооружённости (HP / тонну)
    const powerToWeight = hp / (weight / 1000);
    const rawEt = 6.35 + zeroTo100 * 1.18 + 260 / Math.max(powerToWeight, 180);
    const quarterTime = Number(Math.min(13.8, Math.max(8.4, rawEt)).toFixed(3));

    // Скорость на финише (Trap Speed, км/ч)
    const trapSpeed = Math.round(
        Math.min(315, Math.max(185, 138 + Math.pow(powerToWeight, 0.72) * 1.15))
    );

    // Разгон до 60 футов (18.3м) — зависит от зацепа и 0-100
    const sixtyFt = Number((1.35 + (zeroTo100 - 2.0) * 0.22).toFixed(2));

    return { hp, zeroTo100, weight, quarterTime, trapSpeed, sixtyFt };
}

export default function DragRace({ cars = [], onClose }) {
    const availableCars = useMemo(() => (cars.length >= 2 ? cars : []), [cars]);

    const [carAId, setCarAId] = useState(availableCars[0]?.id ?? "");
    const [carBId, setCarBId] = useState(availableCars[1]?.id ?? availableCars[0]?.id ?? "");

    // Статусы: "idle" | "countdown" | "racing" | "finished"
    const [status, setStatus] = useState("idle");
    const [countdownStep, setCountdownStep] = useState(0); // 3, 2, 1, 0 (GO)
    const [progressA, setProgressA] = useState(0); // 0..100%
    const [progressB, setProgressB] = useState(0); // 0..100%
    const [liveTime, setLiveTime] = useState(0);
    const [results, setResults] = useState(null);

    const rafRef = useRef(null);
    const timerRef = useRef(null);

    const carA = useMemo(
        () => availableCars.find((c) => String(c.id) === String(carAId)) || availableCars[0],
        [availableCars, carAId]
    );
    const carB = useMemo(
        () => availableCars.find((c) => String(c.id) === String(carBId)) || availableCars[1],
        [availableCars, carBId]
    );

    const profileA = useMemo(() => buildQuarterMileProfile(carA), [carA]);
    const profileB = useMemo(() => buildQuarterMileProfile(carB), [carB]);

    const cleanup = () => {
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        if (timerRef.current) clearInterval(timerRef.current);
    };

    useEffect(() => cleanup, []);

    const resetRace = () => {
        cleanup();
        setStatus("idle");
        setCountdownStep(0);
        setProgressA(0);
        setProgressB(0);
        setLiveTime(0);
        setResults(null);
    };

    const startLaunchControl = () => {
        if (!carA || !carB) return;
        resetRace();
        setStatus("countdown");
        setCountdownStep(3);

        let step = 3;
        timerRef.current = setInterval(() => {
            step -= 1;
            if (step > 0) {
                setCountdownStep(step);
            } else {
                clearInterval(timerRef.current);
                setCountdownStep(0); // GO!
                beginRun();
            }
        }, 700);
    };

    const beginRun = () => {
        setStatus("racing");
        const startTs = performance.now();

        // Коэффициент кривой ускорения (более резвый старт у машин с быстрым 0-100)
        const expA = 1.48 - Math.min(0.25, (4.0 - profileA.zeroTo100) * 0.08);
        const expB = 1.48 - Math.min(0.25, (4.0 - profileB.zeroTo100) * 0.08);

        const tick = (now) => {
            const elapsedSec = (now - startTs) / 1000;
            setLiveTime(elapsedSec);

            const normA = Math.min(1, Math.pow(elapsedSec / profileA.quarterTime, expA));
            const normB = Math.min(1, Math.pow(elapsedSec / profileB.quarterTime, expB));

            setProgressA(normA * 100);
            setProgressB(normB * 100);

            if (normA >= 1 && normB >= 1) {
                setStatus("finished");

                const winner =
                    profileA.quarterTime <= profileB.quarterTime ? "A" : "B";
                const timeDiff = Math.abs(profileA.quarterTime - profileB.quarterTime);

                // Расчёт отрыва в метрах и корпусах авто (средняя длина суперкара ~ 4.6 м)
                const loserSpeedMs =
                    ((winner === "A" ? profileB.trapSpeed : profileA.trapSpeed) * 1000) /
                    3600;
                const gapMeters = timeDiff * loserSpeedMs * 0.85;
                const carLengths = Math.max(0.1, gapMeters / 4.6);

                setResults({
                    winner,
                    timeDiff: timeDiff.toFixed(3),
                    gapMeters: gapMeters.toFixed(1),
                    carLengths: carLengths.toFixed(1),
                    a: profileA,
                    b: profileB,
                });
                return;
            }

            rafRef.current = requestAnimationFrame(tick);
        };

        rafRef.current = requestAnimationFrame(tick);
    };

    if (availableCars.length < 2) {
        return (
            <div className="drag-race-empty">
                <p>Добавьте минимум 2 автомобиля в гараж или каталог для запуска Drag Race.</p>
            </div>
        );
    }

    return (
        <section className="drag-race-panel">
            {/* Шапка секции */}
            <div className="drag-header">
                <div>
                    <span className="eyebrow">QUARTER MILE TELEMETRY // 402M</span>
                    <h2>
                        DRAG <span>ARENA</span>
                    </h2>
                </div>

                <div className="drag-header-right">
                    <div className="drag-live-clock">
                        <span>ELAPSED</span>
                        <strong>{liveTime.toFixed(2)}s</strong>
                    </div>
                    {onClose && (
                        <button
                            type="button"
                            className="modal-close"
                            onClick={onClose}
                            aria-label="Close Drag Race"
                        />
                    )}
                </div>
            </div>

            {/* Выбор 2 соперников */}
            <div className="drag-selectors">
                <div className="drag-car-picker">
                    <label>LANE 01 // CHALLENGER A</label>
                    <select
                        value={carA?.id}
                        disabled={status === "countdown" || status === "racing"}
                        onChange={(e) => {
                            setCarAId(e.target.value);
                            resetRace();
                        }}
                    >
                        {availableCars.map((c) => (
                            <option key={c.id} value={c.id}>
                                {c.brand} {c.name} ({c.hp || c.power || "650 HP"})
                            </option>
                        ))}
                    </select>
                    <div className="drag-mini-specs">
                        <span>{profileA.hp} HP</span>
                        <span>0–100: {profileA.zeroTo100}s</span>
                        <span>{profileA.weight} KG</span>
                    </div>
                </div>

                <div className="drag-vs-badge">VS</div>

                <div className="drag-car-picker">
                    <label>LANE 02 // CHALLENGER B</label>
                    <select
                        value={carB?.id}
                        disabled={status === "countdown" || status === "racing"}
                        onChange={(e) => {
                            setCarBId(e.target.value);
                            resetRace();
                        }}
                    >
                        {availableCars.map((c) => (
                            <option key={c.id} value={c.id}>
                                {c.brand} {c.name} ({c.hp || c.power || "650 HP"})
                            </option>
                        ))}
                    </select>
                    <div className="drag-mini-specs">
                        <span>{profileB.hp} HP</span>
                        <span>0–100: {profileB.zeroTo100}s</span>
                        <span>{profileB.weight} KG</span>
                    </div>
                </div>
            </div>

            {/* Стартовый светофор (Christmas Tree) */}
            <div className="drag-christmas-tree">
                <div className={`tree-bulb amber ${status === "countdown" && countdownStep === 3 ? "on" : ""}`}>
                    3
                </div>
                <div className={`tree-bulb amber ${status === "countdown" && countdownStep === 2 ? "on" : ""}`}>
                    2
                </div>
                <div className={`tree-bulb amber ${status === "countdown" && countdownStep === 1 ? "on" : ""}`}>
                    1
                </div>
                <div
                    className={`tree-bulb go ${(status === "countdown" && countdownStep === 0) || status === "racing"
                            ? "on"
                            : ""
                        }`}
                >
                    GO
                </div>
            </div>

            {/* Гоночный трек 402 метра */}
            <div className="drag-strip">
                <div className="drag-distance-markers">
                    <span>START</span>
                    <span>100M</span>
                    <span>200M</span>
                    <span>300M</span>
                    <span className="finish-flag">402M FINISH</span>
                </div>

                {/* Полоса 1 */}
                <div className="drag-lane">
                    <div className="drag-lane-info">
                        <span>01</span>
                        <strong>{carA?.name}</strong>
                    </div>

                    <div className="drag-track-surface">
                        <div
                            className="drag-tire-skid"
                            style={{ width: `${Math.min(progressA, 100)}%` }}
                        />
                        <div
                            className={`drag-racer ${status === "racing" ? "is-moving" : ""} ${status === "countdown" ? "is-revving" : ""
                                }`}
                            style={{ left: `calc(${progressA}% - ${progressA * 0.9}px)` }}
                        >
                            {(status === "racing" && progressA < 45) || status === "countdown" ? (
                                <span className="drag-tire-smoke" />
                            ) : null}
                            {carA?.image ? (
                                <img src={carA.image} alt={carA.name} />
                            ) : (
                                <div className="drag-car-pill">{carA?.brand}</div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Полоса 2 */}
                <div className="drag-lane">
                    <div className="drag-lane-info">
                        <span>02</span>
                        <strong>{carB?.name}</strong>
                    </div>

                    <div className="drag-track-surface">
                        <div
                            className="drag-tire-skid"
                            style={{ width: `${Math.min(progressB, 100)}%` }}
                        />
                        <div
                            className={`drag-racer ${status === "racing" ? "is-moving" : ""} ${status === "countdown" ? "is-revving" : ""
                                }`}
                            style={{ left: `calc(${progressB}% - ${progressB * 0.9}px)` }}
                        >
                            {(status === "racing" && progressB < 45) || status === "countdown" ? (
                                <span className="drag-tire-smoke" />
                            ) : null}
                            {carB?.image ? (
                                <img src={carB.image} alt={carB.name} />
                            ) : (
                                <div className="drag-car-pill">{carB?.brand}</div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Кнопка Launch Control */}
            <div className="drag-controls">
                <button
                    type="button"
                    className="primary-button drag-launch-btn"
                    disabled={status === "countdown" || status === "racing"}
                    onClick={startLaunchControl}
                >
                    {status === "countdown"
                        ? "BUILDING BOOST..."
                        : status === "racing"
                            ? "FULL THROTTLE..."
                            : status === "finished"
                                ? "REMATCH // LAUNCH CONTROL"
                                : "LAUNCH CONTROL"}
                    <span>⚡</span>
                </button>

                {status === "finished" && (
                    <button type="button" className="hero-secondary-btn" onClick={resetRace}>
                        RESET STRIP
                    </button>
                )}
            </div>

            {/* Телеметрия после финиша */}
            {results && (
                <div className="drag-telemetry-results">
                    <div className="drag-winner-banner">
                        <span className="eyebrow">OFFICIAL TIMING SLIP</span>
                        <h3>
                            WINNER:{" "}
                            <span>{results.winner === "A" ? carA?.name : carB?.name}</span>
                        </h3>
                        <p>
                            Отрыв на финише: <strong>+{results.timeDiff} сек</strong> (
                            <strong>{results.carLengths} корпуса</strong> / {results.gapMeters} м)
                        </p>
                    </div>

                    <div className="drag-results-grid">
                        <div className={`drag-result-card ${results.winner === "A" ? "is-winner" : ""}`}>
                            <div className="drag-result-head">
                                <span>LANE 01 {results.winner === "A" ? "• P1" : "• P2"}</span>
                                <strong>{carA?.name}</strong>
                            </div>
                            <div className="drag-result-metrics">
                                <div>
                                    <small>1/4 MILE (402M)</small>
                                    <b>{results.a.quarterTime}s</b>
                                </div>
                                <div>
                                    <small>TRAP SPEED</small>
                                    <b>{results.a.trapSpeed} KM/H</b>
                                </div>
                                <div>
                                    <small>60 FT</small>
                                    <b>{results.a.sixtyFt}s</b>
                                </div>
                            </div>
                        </div>

                        <div className={`drag-result-card ${results.winner === "B" ? "is-winner" : ""}`}>
                            <div className="drag-result-head">
                                <span>LANE 02 {results.winner === "B" ? "• P1" : "• P2"}</span>
                                <strong>{carB?.name}</strong>
                            </div>
                            <div className="drag-result-metrics">
                                <div>
                                    <small>1/4 MILE (402M)</small>
                                    <b>{results.b.quarterTime}s</b>
                                </div>
                                <div>
                                    <small>TRAP SPEED</small>
                                    <b>{results.b.trapSpeed} KM/H</b>
                                </div>
                                <div>
                                    <small>60 FT</small>
                                    <b>{results.b.sixtyFt}s</b>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </section>
    );
}