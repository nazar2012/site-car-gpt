import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const SPECTRUMS = [
    { id: "lime", label: "LIME" },
    { id: "cyan", label: "CYAN" },
    { id: "amber", label: "GT3" },
];

export function TrackHudOverlay({ active, onToggle }) {
    const [hudTheme, setHudTheme] = useState("lime");
    const dotRef = useRef(null);
    const gValRef = useRef(null);
    const peakGRef = useRef(null);
    const lapRef = useRef(null);
    const rpmBarRef = useRef(null);
    const rpmTextRef = useRef(null);

    // Применяем выбранный спектр ко всему сайту
    useEffect(() => {
        const root = document.documentElement;
        if (active) {
            root.dataset.trackMode = hudTheme;
        } else {
            delete root.dataset.trackMode;
        }
        return () => {
            delete root.dataset.trackMode;
        };
    }, [active, hudTheme]);

    // Горячая клавиша "T"
    useEffect(() => {
        const onKeyDown = (e) => {
            const tag = e.target?.tagName;
            if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
            if (e.key === "t" || e.key === "T" || e.key === "е" || e.key === "Е") {
                onToggle();
            }
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [onToggle]);

    // GPU-телеметрия: G-Force + Peak G + Scroll RPM + Lap Timer
    useEffect(() => {
        if (!active) return;

        let rafId = null;
        const startTime = performance.now();
        let lastX = window.innerWidth / 2;
        let lastY = window.innerHeight / 2;
        let lastScrollY = window.scrollY;
        let targetGx = 0;
        let targetGy = 0;
        let gx = 0;
        let gy = 0;
        let peakG = 0;
        let rpmBoost = 0;

        const onMouseMove = (e) => {
            const dx = e.clientX - lastX;
            const dy = e.clientY - lastY;
            lastX = e.clientX;
            lastY = e.clientY;
            targetGx = Math.max(-1, Math.min(1, dx / 36));
            targetGy = Math.max(-1, Math.min(1, dy / 36));
        };

        const onDeviceOrientation = (e) => {
            if (e.gamma == null || e.beta == null) return;
            targetGx = Math.max(-1, Math.min(1, e.gamma / 32));
            targetGy = Math.max(-1, Math.min(1, (e.beta - 45) / 32));
        };

        const onScroll = () => {
            const currentY = window.scrollY;
            const delta = Math.abs(currentY - lastScrollY);
            lastScrollY = currentY;
            rpmBoost = Math.min(1, rpmBoost + delta / 260);
        };

        const tick = (now) => {
            gx += (targetGx - gx) * 0.16;
            gy += (targetGy - gy) * 0.16;
            targetGx *= 0.92;
            targetGy *= 0.92;
            rpmBoost *= 0.93;

            if (dotRef.current) {
                dotRef.current.style.transform = `translate3d(${(gx * 21).toFixed(1)}px, ${(
                    gy * 21
                ).toFixed(1)}px, 0)`;
            }

            const totalG = Math.min(Math.hypot(gx, gy) * 2.45, 2.65);
            if (totalG > peakG) {
                peakG = totalG;
                if (peakGRef.current) {
                    peakGRef.current.textContent = `PEAK ${peakG.toFixed(2)}G`;
                }
            }

            if (gValRef.current) {
                gValRef.current.textContent = `${totalG.toFixed(2)} G`;
            }

            // Обороты двигателя (холостые 1,150 RPM -> отсечка 9,200 RPM при скролле/G)
            const load = Math.min(1, Math.max(rpmBoost, totalG / 2.2));
            const rpm = Math.round(1150 + load * 8050);
            if (rpmBarRef.current) {
                rpmBarRef.current.style.transform = `scaleX(${(0.12 + load * 0.88).toFixed(3)})`;
            }
            if (rpmTextRef.current) {
                rpmTextRef.current.textContent = `${rpm} RPM`;
            }

            // Таймер круга MM:SS.ms
            if (lapRef.current) {
                const elapsed = now - startTime;
                const mins = String(Math.floor(elapsed / 60000)).padStart(2, "0");
                const secs = String(Math.floor((elapsed % 60000) / 1000)).padStart(2, "0");
                const ms = String(Math.floor((elapsed % 1000) / 10)).padStart(2, "0");
                lapRef.current.textContent = `${mins}:${secs}.${ms}`;
            }

            rafId = requestAnimationFrame(tick);
        };

        window.addEventListener("mousemove", onMouseMove, { passive: true });
        window.addEventListener("deviceorientation", onDeviceOrientation, { passive: true });
        window.addEventListener("scroll", onScroll, { passive: true });
        rafId = requestAnimationFrame(tick);

        return () => {
            window.removeEventListener("mousemove", onMouseMove);
            window.removeEventListener("deviceorientation", onDeviceOrientation);
            window.removeEventListener("scroll", onScroll);
            if (rafId) cancelAnimationFrame(rafId);
        };
    }, [active]);

    if (!active) return null;

    const cycleSpectrum = () => {
        const idx = SPECTRUMS.findIndex((s) => s.id === hudTheme);
        const next = SPECTRUMS[(idx + 1) % SPECTRUMS.length];
        setHudTheme(next.id);
    };

    return createPortal(
        <div className="track-hud-layer" aria-hidden="true">
            {/* Лазерный скан при активации */}
            <div className="hud-boot-scanline" />

            {/* Угловые визиры кокпита с координатами */}
            <div className="hud-corner hud-tl">
                <span>SYS // ACTIVE</span>
            </div>
            <div className="hud-corner hud-tr">
                <span>AERO // DRS OPEN</span>
            </div>
            <span className="hud-corner hud-bl" />
            <span className="hud-corner hud-br" />

            {/* Нижний боевой док кокпита */}
            <div className="track-hud-dock">
                {/* Верхняя полоса тахометра Shift-Lights */}
                <div className="hud-rpm-strip">
                    <i ref={rpmBarRef} />
                </div>

                {/* G-Force радар */}
                <div className="hud-g-meter">
                    <div className="hud-g-circle">
                        <i className="hud-g-ring-inner" />
                        <i className="hud-g-cross-x" />
                        <i className="hud-g-cross-y" />
                        <span ref={dotRef} className="hud-g-dot" />
                    </div>
                    <div>
                        <span className="hud-label">LATERAL G</span>
                        <strong ref={gValRef} className="hud-value">
                            0.00 G
                        </strong>
                        <span ref={peakGRef} className="hud-sub-value">
                            PEAK 0.00G
                        </span>
                    </div>
                </div>

                {/* Обороты */}
                <div className="hud-stat hud-hide-mobile">
                    <span className="hud-label">ENGINE TELEMETRY</span>
                    <strong ref={rpmTextRef} className="hud-value">
                        1150 RPM
                    </strong>
                    <span className="hud-sub-value">GEAR // AUTO-SEQ</span>
                </div>

                {/* Таймер круга */}
                <div className="hud-stat">
                    <span className="hud-label">SESSION LAP</span>
                    <strong ref={lapRef} className="hud-value">
                        00:00.00
                    </strong>
                    <span className="hud-sub-value">SECTOR 01</span>
                </div>

                {/* Кнопки управления спектром и выходом */}
                <div className="hud-actions">
                    <button
                        type="button"
                        className="hud-chip-btn"
                        onClick={cycleSpectrum}
                        title="Switch Telemetry Spectrum"
                    >
                        {SPECTRUMS.find((s) => s.id === hudTheme)?.label}
                    </button>
                    <button
                        type="button"
                        className="hud-chip-btn hud-exit-btn"
                        onClick={onToggle}
                        title="Exit Track Mode (T)"
                    >
                        EXIT
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}