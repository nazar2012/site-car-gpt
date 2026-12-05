import { useEffect, useRef } from "react";

export function WheelRevealSection({ onExploreClick }) {
    const wrapperRef = useRef(null);
    const stickyRef = useRef(null);
    const tempRef = useRef(null);
    const telemetryRef = useRef(null);

    useEffect(() => {
        let rafId = null;
        let stopTimer = null;
        let lastP = null;
        let lastTime = performance.now();
        let currentSpeed = 0;
        let lastRenderedText = "";

        const updateTelemetryText = (pct, speed) => {
            const text = `ROLL TELEMETRY // ${pct}% • ${Math.round(speed)} KM/H`;
            if (text !== lastRenderedText && telemetryRef.current) {
                lastRenderedText = text;
                telemetryRef.current.textContent = text;
            }
        };

        const updateAnimation = (now = performance.now()) => {
            rafId = null;
            const wrapper = wrapperRef.current;
            const sticky = stickyRef.current;
            if (!wrapper || !sticky) return;

            const rect = wrapper.getBoundingClientRect();
            const scrollableDistance = rect.height - window.innerHeight;
            if (scrollableDistance <= 0) return;

            const scrolled = -rect.top;
            const p = Math.min(Math.max(scrolled / scrollableDistance, 0), 1);
            const isMobile = window.innerWidth <= 768;

            const dt = Math.max(now - lastTime, 8);
            if (lastP !== null) {
                const dp = Math.abs(p - lastP);
                const instantSpeed = Math.min((dp / dt) * 180000, 340);
                currentSpeed += (instantSpeed - currentSpeed) * 0.25;
            }
            lastP = p;
            lastTime = now;

            const wheelX = -24 + p * 148;
            // На телефоне старт строго выше экрана (-50vw), финиш строго ниже (100vh + 50vw)
            const mobileStartY = -window.innerWidth * 0.5;
            const mobileEndY = window.innerHeight + window.innerWidth * 0.5;
            const wheelY = isMobile
                ? `${(mobileStartY + (mobileEndY - mobileStartY) * p).toFixed(1)}px`
                : `${(-32 + p * 164).toFixed(2)}vh`;

            const wheelRot = p * (isMobile ? 1080 : 1260);
            const reveal = Math.min(Math.max((p - 0.08) / 0.74, 0), 1) * 100;
            const heat = Math.sin(p * Math.PI);
            const isWheelVisible = !isMobile || (p > 0.004 && p < 0.996);

            sticky.style.setProperty("--p", p.toFixed(4));
            sticky.style.setProperty("--wheel-x", `${wheelX.toFixed(2)}vw`);
            sticky.style.setProperty("--wheel-y", wheelY);
            sticky.style.setProperty("--wheel-vis", isWheelVisible ? "1" : "0");
            sticky.style.setProperty("--wheel-rot", `${wheelRot.toFixed(1)}deg`);
            sticky.style.setProperty("--reveal-right", `${(100 - reveal).toFixed(2)}%`);
            sticky.style.setProperty("--reveal-bottom", `${(100 - reveal).toFixed(2)}%`);
            sticky.style.setProperty("--heat", heat.toFixed(3));

            const pct = Math.round(p * 100);
            if (tempRef.current) {
                tempRef.current.textContent = `${Math.round(310 + heat * 670)} °C`;
            }
            updateTelemetryText(pct, currentSpeed);

            clearTimeout(stopTimer);
            stopTimer = setTimeout(() => {
                currentSpeed = 0;
                updateTelemetryText(pct, 0);
            }, 120);
        };

        const onScroll = () => {
            if (!rafId) {
                rafId = requestAnimationFrame(updateAnimation);
            }
        };

        updateAnimation();
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onScroll, { passive: true });

        return () => {
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("resize", onScroll);
            if (rafId) cancelAnimationFrame(rafId);
            clearTimeout(stopTimer);
        };
    }, []);

    return (
        <section ref={wrapperRef} className="wheel-reveal-wrapper">
            <div ref={stickyRef} className="wheel-reveal-sticky">
                <div className="wheel-reveal-ambient" />
                <div className="wheel-asphalt-line" />

                {/* СЛОЙ 1: Контент (изначально скрыт до проезда колеса) */}
                <div className="wheel-reveal-content">
                    <div className="wheel-content-inner">
                        <span className="eyebrow">04 // PRECISION ENGINEERING</span>
                        <h2>
                            BUILT FOR <span>PURE</span> APEX
                        </h2>
                        <p>
                            Carbon-ceramic braking systems, forged magnesium monoblock rims, and
                            aerodynamic downforce calibrated to the millimeter. Every revolution
                            transfers raw telemetry directly to the asphalt.
                        </p>

                        <div className="wheel-specs-row">
                            <div>
                                <span>BRAKING FORCE</span>
                                <strong>2.4 G</strong>
                            </div>
                            <div>
                                <span>RIM WEIGHT</span>
                                <strong>7.8 KG</strong>
                            </div>
                            <div>
                                <span>ROTOR TEMP</span>
                                <strong ref={tempRef}>310 °C</strong>
                            </div>
                        </div>

                        {onExploreClick && (
                            <button className="primary-button" onClick={onExploreClick}>
                                EXPLORE TRACK MACHINES <span>→</span>
                            </button>
                        )}
                    </div>
                </div>

                {/* СЛОЙ 2: Раскалённый след и искры */}
                <div className="wheel-tire-trail" />

                <div className="wheel-sparks-emitter" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                    <span />
                </div>

                {/* СЛОЙ 3: Колесо */}
                <div className="giant-wheel-rig" aria-hidden="true">
                    <div className="wheel-ground-shadow" />

                    <div className="wheel-caliper">
                        <div className="caliper-pistons">
                            <i />
                            <i />
                            <i />
                        </div>
                        <span className="caliper-brand">AUTOVERSE // CERAMIC</span>
                        <div className="caliper-bolts">
                            <b />
                            <b />
                        </div>
                    </div>

                    <div className="giant-wheel-spinner">
                        <div className="wheel-tire-outer">
                            <div className="wheel-tire-tread" />
                            <div className="wheel-tire-sidewall" />
                            <div className="wheel-redline-stripe" />

                            <span className="tire-marking tire-marking-top">
                                MICHELIN // PILOT SPORT CUP 2R
                            </span>
                            <span className="tire-marking tire-marking-bottom">
                                355/25 ZR21 • FORGED MONOBLOCK
                            </span>
                        </div>

                        <div className="wheel-rim">
                            <div className="wheel-valve-stem" />

                            <div className="wheel-brake-rotor">
                                <div className="rotor-heat-glow" />
                                <div className="rotor-bell" />
                            </div>

                            {[0, 72, 144, 216, 288].map((deg) => (
                                <div
                                    key={deg}
                                    className="wheel-y-spoke-pair"
                                    style={{ transform: `translate(-50%, -50%) rotate(${deg}deg)` }}
                                >
                                    <div className="wheel-spoke spoke-left" />
                                    <div className="wheel-spoke spoke-right" />
                                </div>
                            ))}

                            <div className="wheel-hub">
                                <div className="hub-pins">
                                    <i />
                                    <i />
                                    <i />
                                    <i />
                                    <i />
                                </div>
                                <div className="wheel-center-lock">
                                    <span>AV</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="wheel-static-specular" />
                </div>

                {/* Телеметрия скролла */}
                <div className="wheel-scroll-cue">
                    <span ref={telemetryRef}>ROLL TELEMETRY // 0% • 0 KM/H</span>
                    <div className="wheel-progress-bar">
                        <i />
                    </div>
                </div>
            </div>
        </section>
    );
}