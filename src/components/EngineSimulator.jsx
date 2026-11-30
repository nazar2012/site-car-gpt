import { useEffect, useRef, useState } from "react";

// Плавное смешивание записей Porsche по RPM
function getRpmWeights(rpm, voices) {
    const weights = new Array(voices.length).fill(0);

    if (!voices.length) return weights;

    if (rpm <= voices[0].loop.rpm) {
        weights[0] = 1;
        return weights;
    }

    const last = voices.length - 1;

    if (rpm >= voices[last].loop.rpm) {
        weights[last] = 1;
        return weights;
    }

    for (let i = 0; i < last; i++) {
        const low = voices[i].loop.rpm;
        const high = voices[i + 1].loop.rpm;

        if (rpm >= low && rpm <= high) {
            const t = (rpm - low) / (high - low);

            weights[i] = Math.cos((t * Math.PI) / 2);
            weights[i + 1] = Math.sin((t * Math.PI) / 2);
            break;
        }
    }

    return weights;
}

// Porsche — оригинальная система сэмплирования
async function createPorscheSound(audio) {
    const base = `${import.meta.env.BASE_URL}sounds/porsche/`;
    const response = await fetch(`${base}manifest.json`);

    if (!response.ok) {
        throw new Error("Porsche sound manifest not found");
    }

    const manifest = await response.json();

    const loaded = await Promise.all(
        manifest.loops.map(async (loop) => {
            const fileResponse = await fetch(`${base}${loop.file}`);

            if (!fileResponse.ok) {
                throw new Error(`Cannot load ${loop.file}`);
            }

            const buffer = await audio.decodeAudioData(
                await fileResponse.arrayBuffer()
            );

            return { loop, buffer };
        })
    );

    const master = audio.createGain();
    master.gain.value = 0.28;
    master.connect(audio.destination);

    const voices = loaded.map(({ loop, buffer }) => {
        const source = audio.createBufferSource();
        const gain = audio.createGain();

        source.buffer = buffer;
        source.loop = true;
        source.loopStart = loop.loopStart || 0;
        source.loopEnd = loop.loopEnd
            ? Math.min(loop.loopEnd, buffer.duration)
            : buffer.duration;

        gain.gain.value = 0;
        source.connect(gain);
        gain.connect(master);
        source.start();

        return {
            loop,
            source,
            gain,
        };
    });

    const onVoices = voices
        .filter((voice) => voice.loop.layer === "on")
        .sort((a, b) => a.loop.rpm - b.loop.rpm);

    const offVoices = voices
        .filter((voice) => voice.loop.layer === "off")
        .sort((a, b) => a.loop.rpm - b.loop.rpm);

    return {
        update(rpm, isPressed, muted) {
            const now = audio.currentTime;
            master.gain.setTargetAtTime(muted ? 0 : 0.28, now, 0.05);

            const load = isPressed ? 1 : 0.12;
            const onGain = Math.sin((load * Math.PI) / 2);
            const offGain = Math.cos((load * Math.PI) / 2);

            const onWeights = getRpmWeights(rpm, onVoices);
            const offWeights = getRpmWeights(rpm, offVoices);

            voices.forEach((voice) => {
                let weight = 0;

                if (voice.loop.layer === "on") {
                    weight = onWeights[onVoices.indexOf(voice)] * onGain;
                } else {
                    weight = offWeights[offVoices.indexOf(voice)] * offGain;
                }

                const targetGain = weight * (voice.loop.gain ?? 1);
                const targetRate = Math.max(
                    0.25,
                    Math.min(4, rpm / voice.loop.rpm)
                );

                voice.source.playbackRate.setTargetAtTime(targetRate, now, 0.04);
                voice.gain.gain.setTargetAtTime(targetGain, now, 0.04);
            });
        },

        dispose() {
            voices.forEach((voice) => {
                try {
                    voice.source.stop();
                } catch {
                    // Уже остановлен
                }
                voice.source.disconnect();
                voice.gain.disconnect();
            });
            master.disconnect();
        },
    };
}

// Профили двигателей
const ENGINE_PROFILES = {
    mercedes: {
        cylinders: 8,
        baseFrequency: 36,
        harmonics: [1, 2, 3, 4, 5],
        harmonicVolumes: [1, 0.48, 0.3, 0.16, 0.08],
        idleFrequency: 34,
        maxFrequency: 125,
        filterBase: 180,
        filterRange: 1700,
        volume: 0.2,
        pulse: 0.045,
        turbo: 0.08,
    },
    audi: {
        cylinders: 10,
        baseFrequency: 52,
        harmonics: [1, 2, 3, 4, 5, 6],
        harmonicVolumes: [1, 0.52, 0.38, 0.24, 0.13, 0.07],
        idleFrequency: 48,
        maxFrequency: 190,
        filterBase: 400,
        filterRange: 2900,
        volume: 0.17,
        pulse: 0.035,
        turbo: 0,
    },
    nissan: {
        cylinders: 6,
        baseFrequency: 38,
        harmonics: [1, 2, 3, 4, 5],
        harmonicVolumes: [1, 0.42, 0.28, 0.17, 0.09],
        idleFrequency: 35,
        maxFrequency: 135,
        filterBase: 220,
        filterRange: 1900,
        volume: 0.17,
        pulse: 0.055,
        turbo: 0.18,
    },
    ferrari: {
        cylinders: 6,
        baseFrequency: 58,
        harmonics: [1, 2, 3, 4, 5, 6],
        harmonicVolumes: [1, 0.6, 0.4, 0.25, 0.14, 0.08],
        idleFrequency: 48,
        maxFrequency: 205,
        filterBase: 420,
        filterRange: 3200,
        volume: 0.16,
        pulse: 0.04,
        turbo: 0.04,
    },
};

function getEngineProfile(car) {
    const id = `${car.id} ${car.brand} ${car.model}`.toLowerCase();

    if (id.includes("mercedes") || id.includes("amg")) return ENGINE_PROFILES.mercedes;
    if (id.includes("audi") || id.includes("r8") || id.includes("lamborghini")) return ENGINE_PROFILES.audi;
    if (id.includes("nissan") || id.includes("gtr") || id.includes("supra")) return ENGINE_PROFILES.nissan;
    if (id.includes("ferrari") || id.includes("296") || id.includes("mclaren")) return ENGINE_PROFILES.ferrari;

    return {
        cylinders: 8,
        baseFrequency: 38,
        harmonics: [1, 2, 3, 4],
        harmonicVolumes: [1, 0.4, 0.2, 0.1],
        idleFrequency: 35,
        maxFrequency: 150,
        filterBase: 220,
        filterRange: 1800,
        volume: 0.15,
        pulse: 0.04,
        turbo: 0.03,
    };
}

// Создание многослойного синтетического двигателя
function createRealisticEngine(audio, profile) {
    const master = audio.createGain();
    const compressor = audio.createDynamicsCompressor();
    const engineFilter = audio.createBiquadFilter();
    const lowFilter = audio.createBiquadFilter();

    const oscillators = [];
    const gains = [];

    const pulseOscillator = audio.createOscillator();
    const pulseGain = audio.createGain();

    const turboOscillator = audio.createOscillator();
    const turboGain = audio.createGain();

    const waves = profile.harmonics.map((harmonic, index) => {
        const oscillator = audio.createOscillator();
        const gain = audio.createGain();

        oscillator.type = index === 0 ? "sawtooth" : "triangle";
        oscillator.frequency.value = profile.idleFrequency * harmonic;
        gain.gain.value = profile.harmonicVolumes[index] || 0.05;

        oscillator.connect(gain);
        gain.connect(engineFilter);
        oscillator.start();

        oscillators.push(oscillator);
        gains.push(gain);

        return oscillator;
    });

    engineFilter.type = "lowpass";
    engineFilter.frequency.value = profile.filterBase;
    engineFilter.Q.value = 0.8;

    lowFilter.type = "lowpass";
    lowFilter.frequency.value = 160;
    lowFilter.Q.value = 0.7;

    pulseOscillator.type = "square";
    pulseOscillator.frequency.value = profile.idleFrequency * 0.5;
    pulseGain.gain.value = profile.pulse;

    pulseOscillator.connect(pulseGain);
    pulseGain.connect(lowFilter);

    turboOscillator.type = "sine";
    turboOscillator.frequency.value = 110;
    turboGain.gain.value = 0;

    turboOscillator.connect(turboGain);
    turboGain.connect(engineFilter);

    engineFilter.connect(master);
    lowFilter.connect(master);

    compressor.threshold.value = -22;
    compressor.knee.value = 18;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.015;
    compressor.release.value = 0.15;

    master.connect(compressor);
    compressor.connect(audio.destination);
    master.gain.value = 0;

    return {
        update(rpm, maxRpm, isPressed, muted) {
            const now = audio.currentTime;

            if (muted) {
                master.gain.setTargetAtTime(0, now, 0.05);
                return;
            }

            const normalized = Math.min(rpm / maxRpm, 1);
            const fundamental =
                profile.idleFrequency +
                normalized * (profile.maxFrequency - profile.idleFrequency);

            waves.forEach((oscillator, index) => {
                const harmonic = profile.harmonics[index];
                oscillator.frequency.setTargetAtTime(
                    fundamental * harmonic,
                    now,
                    0.055
                );
            });

            pulseOscillator.frequency.setTargetAtTime(fundamental * 0.5, now, 0.06);

            engineFilter.frequency.setTargetAtTime(
                profile.filterBase + normalized * profile.filterRange,
                now,
                0.07
            );

            turboOscillator.frequency.setTargetAtTime(100 + normalized * 900, now, 0.05);
            turboGain.gain.setTargetAtTime(
                profile.turbo * (isPressed ? 1 : 0.15) * normalized,
                now,
                0.08
            );

            const load = isPressed ? 1 : 0.25;
            const targetVolume = profile.volume * (0.2 + normalized * 0.8) * load;

            master.gain.setTargetAtTime(
                targetVolume,
                now,
                isPressed ? 0.045 : 0.14
            );

            engineFilter.Q.setTargetAtTime(0.7 + normalized * 1.2, now, 0.08);
            lowFilter.frequency.setTargetAtTime(100 + normalized * 100, now, 0.08);
        },

        dispose() {
            [...oscillators, pulseOscillator, turboOscillator].forEach((osc) => {
                try {
                    osc.stop();
                } catch {
                    // Уже остановлен
                }
                osc.disconnect();
            });

            [...gains, pulseGain, turboGain].forEach((gain) => gain.disconnect());

            engineFilter.disconnect();
            lowFilter.disconnect();
            master.disconnect();
            compressor.disconnect();
        },
    };
}

// Звук прострела выхлопа (Exhaust Backfire Pop) через Web Audio API
function triggerBackfireSound(audio) {
    if (!audio) return;
    if (audio.state === "suspended") {
        audio.resume().catch(() => { });
    }

    const now = audio.currentTime;

    // 1. Басовый удар (хлопок)
    const osc = audio.createOscillator();
    const oscGain = audio.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.16);

    oscGain.gain.setValueAtTime(0.32, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(oscGain);
    oscGain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + 0.19);

    // 2. Треск искр (отфильтрованный шум)
    const bufferSize = Math.floor(audio.sampleRate * 0.14);
    const noiseBuffer = audio.createBuffer(1, bufferSize, audio.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
    }

    const noise = audio.createBufferSource();
    noise.buffer = noiseBuffer;

    const filter = audio.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(950, now);
    filter.Q.value = 1.4;

    const noiseGain = audio.createGain();
    noiseGain.gain.setValueAtTime(0.24, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(audio.destination);
    noise.start(now);
}

export default function EngineSimulator({ car }) {
    const maxRpm = Number(car.maxRpm) || 8000;

    const maxSpeed =
        Number(
            String(car.maxSpeed || car.speed || car.topSpeed || 320).replace(
                /[^\d.]/g,
                ""
            )
        ) || 320;

    const isPorsche = car.id === "porsche-911-gt3";

    const isBMW =
        `${car.id} ${car.brand} ${car.model}`.toLowerCase().includes("bmw") &&
        `${car.id} ${car.brand} ${car.model}`.toLowerCase().includes("m4");

    const profile = getEngineProfile(car);

    const [rpm, setRpm] = useState(900);
    const [speed, setSpeed] = useState(0);
    const [gear, setGear] = useState(1);
    const [isPressed, setIsPressed] = useState(false);
    const [muted, setMuted] = useState(false);
    const [transmission, setTransmission] = useState("auto"); // "auto" | "manual"
    const [backfire, setBackfire] = useState(false);

    const audioRef = useRef(null);
    const bmwAudioRef = useRef(null);
    const soundRef = useRef(null);
    const sampleRef = useRef(null);
    const sampleLoadingRef = useRef(null);
    const backfireTimerRef = useRef(null);

    const rpmRef = useRef(900);
    const speedRef = useRef(0);
    const gearRef = useRef(1);
    const lastShiftTimeRef = useRef(0);
    const isPressedRef = useRef(false);
    const mutedRef = useRef(false);
    const transmissionRef = useRef("auto");

    useEffect(() => {
        mutedRef.current = muted;
        if (bmwAudioRef.current) {
            bmwAudioRef.current.muted = muted;
        }
    }, [muted]);

    useEffect(() => {
        transmissionRef.current = transmission;
    }, [transmission]);

    const fireExhaust = () => {
        setBackfire(true);
        if (!mutedRef.current && audioRef.current) {
            triggerBackfireSound(audioRef.current);
            if (Math.random() > 0.45) {
                setTimeout(() => {
                    if (!mutedRef.current && audioRef.current) {
                        triggerBackfireSound(audioRef.current);
                    }
                }, 95);
            }
        }

        clearTimeout(backfireTimerRef.current);
        backfireTimerRef.current = setTimeout(() => {
            setBackfire(false);
        }, 320);
    };

    const shiftUp = () => {
        if (gearRef.current < 6) {
            if (rpmRef.current >= maxRpm * 0.72) {
                fireExhaust();
            }
            const nextGear = gearRef.current + 1;
            gearRef.current = nextGear;
            rpmRef.current = Math.max(1500, rpmRef.current * 0.72);
            setGear(nextGear);
            setRpm(rpmRef.current);
        }
    };

    const shiftDown = () => {
        if (gearRef.current > 1) {
            const nextGear = gearRef.current - 1;
            gearRef.current = nextGear;
            rpmRef.current = Math.min(maxRpm * 0.94, rpmRef.current * 1.32);
            setGear(nextGear);
            setRpm(rpmRef.current);
        }
    };

    const startSound = async () => {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;

        if (!audioRef.current) {
            audioRef.current = new AudioContext();
        }

        const audio = audioRef.current;
        await audio.resume();

        if (isPorsche) {
            if (!sampleRef.current && !sampleLoadingRef.current) {
                sampleLoadingRef.current = createPorscheSound(audio)
                    .then((engine) => {
                        sampleRef.current = engine;
                        engine.update(
                            rpmRef.current,
                            isPressedRef.current,
                            mutedRef.current
                        );
                    })
                    .catch((error) => {
                        console.error("Porsche audio error:", error);
                    })
                    .finally(() => {
                        sampleLoadingRef.current = null;
                    });
            }

            if (sampleLoadingRef.current) {
                await sampleLoadingRef.current;
            }
            return;
        }

        if (isBMW) {
            if (!bmwAudioRef.current) {
                bmwAudioRef.current = new Audio(
                    `${import.meta.env.BASE_URL}sounds/bmw.mp3`
                );
                bmwAudioRef.current.loop = true;
                bmwAudioRef.current.volume = 0.75;
                bmwAudioRef.current.muted = mutedRef.current;
            }

            try {
                await bmwAudioRef.current.play();
            } catch (error) {
                console.error("BMW audio error:", error);
            }
            return;
        }

        if (!soundRef.current) {
            soundRef.current = createRealisticEngine(audio, profile);
        }
    };

    const pressGas = () => {
        isPressedRef.current = true;
        setIsPressed(true);
        startSound();
    };

    const releaseGas = () => {
        if (isPressedRef.current && rpmRef.current >= maxRpm * 0.74) {
            fireExhaust();
        }
        isPressedRef.current = false;
        setIsPressed(false);

        if (bmwAudioRef.current) {
            bmwAudioRef.current.pause();
        }
    };

    useEffect(() => {
        const handleKeyDown = (event) => {
            const target = event.target;
            const tag = target?.tagName?.toLowerCase();

            if (
                tag === "input" ||
                tag === "textarea" ||
                tag === "select" ||
                target?.isContentEditable
            ) {
                return;
            }

            if (event.code === "Space" && !event.repeat) {
                event.preventDefault();
                pressGas();
            }

            if (transmissionRef.current === "manual" && !event.repeat) {
                if (event.code === "ArrowUp") {
                    event.preventDefault();
                    shiftUp();
                } else if (event.code === "ArrowDown") {
                    event.preventDefault();
                    shiftDown();
                }
            }
        };

        const handleKeyUp = (event) => {
            if (event.code === "Space") {
                event.preventDefault();
                releaseGas();
            }
        };

        const handleBlur = () => releaseGas();

        window.addEventListener("keydown", handleKeyDown);
        window.addEventListener("keyup", handleKeyUp);
        window.addEventListener("blur", handleBlur);

        return () => {
            window.removeEventListener("keydown", handleKeyDown);
            window.removeEventListener("keyup", handleKeyUp);
            window.removeEventListener("blur", handleBlur);
        };
    }, [maxRpm]);

    useEffect(() => {
        if (!isBMW || !bmwAudioRef.current) return;

        const normalized = rpm / maxRpm;
        bmwAudioRef.current.playbackRate = Math.max(
            0.8,
            Math.min(1.5, 0.8 + normalized * 0.55)
        );
    }, [rpm, maxRpm, isBMW]);

    // Анимация оборотов, передач и скорости
    useEffect(() => {
        let frame;
        let previousTime = 0;

        const animate = (time) => {
            if (!previousTime) previousTime = time;

            const delta = Math.min((time - previousTime) / 1000, 0.05);
            previousTime = time;

            let currentRpm = rpmRef.current;
            let currentSpeed = speedRef.current;
            let currentGear = gearRef.current;

            if (isPressedRef.current) {
                if (transmissionRef.current === "auto") {
                    const shiftPoint = maxRpm * 0.84;
                    const canShift = time - lastShiftTimeRef.current > 450;

                    if (currentRpm >= shiftPoint && currentGear < 6 && canShift) {
                        lastShiftTimeRef.current = time;
                        fireExhaust();
                        currentGear += 1;
                        currentRpm = maxRpm * 0.54;

                        gearRef.current = currentGear;
                        setGear(currentGear);
                    } else {
                        const gearRatio = 1 + (currentGear - 1) * 0.14;
                        const targetCap = currentGear === 6 ? maxRpm : shiftPoint;
                        currentRpm = Math.min(
                            currentRpm + (1450 / gearRatio) * delta,
                            targetCap
                        );
                    }
                } else {
                    // Ручной режим с отсечкой на redline
                    currentRpm += (1650 / (1 + currentGear * 0.15)) * delta;
                    if (currentRpm >= maxRpm) {
                        currentRpm = maxRpm - Math.random() * 240;
                    }
                }

                const gearCap = maxSpeed * (currentGear / 6);
                const rpmRatio = Math.min(currentRpm / maxRpm, 1);
                const targetSpeed = gearCap * (0.35 + 0.65 * rpmRatio);

                currentSpeed = Math.min(
                    currentSpeed + (28 / Math.sqrt(currentGear)) * delta,
                    targetSpeed
                );
            } else {
                currentRpm = Math.max(900, currentRpm - 2200 * delta);
                currentSpeed = Math.max(0, currentSpeed - 18 * delta);

                if (transmissionRef.current === "auto" && currentSpeed < 5) {
                    currentGear = 1;
                    gearRef.current = 1;
                    setGear(1);
                }
            }

            rpmRef.current = currentRpm;
            speedRef.current = currentSpeed;

            setRpm(currentRpm);
            setSpeed(currentSpeed);

            if (sampleRef.current) {
                sampleRef.current.update(
                    currentRpm,
                    isPressedRef.current,
                    mutedRef.current
                );
            }

            if (soundRef.current && !isPorsche && !isBMW) {
                soundRef.current.update(
                    currentRpm,
                    maxRpm,
                    isPressedRef.current,
                    mutedRef.current
                );
            }

            frame = requestAnimationFrame(animate);
        };

        frame = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(frame);
    }, [maxRpm, maxSpeed, isPorsche, isBMW]);

    useEffect(() => {
        return () => {
            clearTimeout(backfireTimerRef.current);

            if (sampleRef.current) {
                sampleRef.current.dispose();
                sampleRef.current = null;
            }

            if (bmwAudioRef.current) {
                bmwAudioRef.current.pause();
                bmwAudioRef.current.src = "";
                bmwAudioRef.current = null;
            }

            if (soundRef.current) {
                soundRef.current.dispose();
                soundRef.current = null;
            }

            if (audioRef.current) {
                audioRef.current.close();
                audioRef.current = null;
            }

            sampleLoadingRef.current = null;
        };
    }, [car.id]);

    const progress = Math.min(rpm / maxRpm, 1);
    const speedProgress = Math.min(speed / maxSpeed, 1);
    const needleAngle = -130 + progress * 260;
    const rpmDeg = Math.round(progress * 260);
    const isRedline = progress >= 0.85;
    const isShiftPoint = progress >= 0.78;
    const oilTemp = Math.round(86 + progress * 28 + (speed / maxSpeed) * 10);
    const boostBar = (isPressed ? 0.35 + progress * 1.15 : 0.05).toFixed(2);

    return (
        <section className={`engine-simulator ${backfire ? "backfire-active" : ""}`}>
            <div className="engine-heading">
                <div className="engine-title-group">
                    <p className="eyebrow">TELEMETRY</p>
                    <h3>
                        ENGINE <span>SIMULATOR</span>
                    </h3>
                </div>

                <div className="engine-toolbar-inline">
                    <button
                        type="button"
                        className={`sim-chip ${transmission === "manual" ? "active" : ""}`}
                        onClick={() =>
                            setTransmission((prev) =>
                                prev === "auto" ? "manual" : "auto"
                            )
                        }
                    >
                        <i className="sim-chip-dot" />
                        <span>{transmission === "auto" ? "AUTO" : "MANUAL"}</span>
                    </button>

                    <button
                        type="button"
                        className={`sim-chip ${!muted ? "active" : ""}`}
                        onClick={() => setMuted((prev) => !prev)}
                    >
                        <i className="sim-chip-dot" />
                        <span>{muted ? "MUTED" : "SOUND"}</span>
                    </button>

                    <span className={`engine-status ${isPressed ? "running" : ""}`}>
                        {isPressed ? "LIVE" : "READY"}
                    </span>
                </div>
            </div>

            <div className="engine-dashboard">
                <div className="tachometer">
                    <div className={`shift-lights ${isShiftPoint ? "flash" : ""}`}>
                        {Array.from({ length: 10 }).map((_, idx) => {
                            const threshold = (idx + 1) / 10;
                            const isLit = progress >= threshold * 0.92;
                            const colorClass =
                                idx < 4 ? "green" : idx < 7 ? "amber" : "red";
                            return (
                                <span
                                    key={idx}
                                    className={`shift-led ${colorClass} ${isLit ? "on" : ""
                                        }`}
                                />
                            );
                        })}
                    </div>

                    <div
                        className={`tachometer-ring ${isRedline ? "redline" : ""}`}
                        style={{ "--rpm-deg": `${rpmDeg}deg` }}
                    >
                        <div className="tachometer-ticks">
                            {Array.from({ length: 9 }).map((_, idx) => {
                                const angle = -130 + (idx / 8) * 260;
                                return (
                                    <span
                                        key={idx}
                                        className={`tachometer-tick ${idx >= 7 ? "danger" : ""
                                            }`}
                                        style={{
                                            transform: `translateX(-50%) rotate(${angle}deg)`,
                                        }}
                                    />
                                );
                            })}
                        </div>

                        <div className="tachometer-inner">
                            <span className="tachometer-label">RPM ×1000</span>

                            <div
                                className="tachometer-needle"
                                style={{
                                    transform: `translateX(-50%) rotate(${needleAngle}deg)`,
                                }}
                            />

                            <div className="tachometer-center" />

                            <div className="tachometer-readout">
                                <strong className="rpm-value">
                                    {Math.round(rpm).toLocaleString("en-US")}
                                </strong>
                                <span className="rpm-caption">REV / MIN</span>
                            </div>
                        </div>
                    </div>

                    <div className="tachometer-telemetry">
                        <span>OIL {oilTemp}°C</span>
                        <i>•</i>
                        <span>BOOST {boostBar} BAR</span>
                    </div>
                </div>

                <div className="engine-controls">
                    <div className="engine-info">
                        <div>
                            <span>ENGINE</span>
                            <strong>{car.engine || "V8 / Twin-Turbo"}</strong>
                        </div>

                        <div>
                            <span>POWER</span>
                            <strong>{car.power || car.hp || "—"}</strong>
                        </div>

                        <div>
                            <span>GEAR</span>
                            <div className="gear-control-row">
                                {transmission === "manual" && (
                                    <button
                                        type="button"
                                        className="gear-paddle-btn"
                                        onClick={shiftDown}
                                        disabled={gear <= 1}
                                        aria-label="Shift down"
                                    >
                                        −
                                    </button>
                                )}
                                <strong>
                                    {gear} <small>/ 6</small>
                                </strong>
                                {transmission === "manual" && (
                                    <button
                                        type="button"
                                        className="gear-paddle-btn"
                                        onClick={shiftUp}
                                        disabled={gear >= 6}
                                        aria-label="Shift up"
                                    >
                                        +
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="speed-info">
                            <span>SPEED</span>
                            <strong>
                                {Math.round(speed)} <small>KM/H</small>
                            </strong>
                        </div>
                    </div>

                    <div className="dual-progress-row">
                        <div className="rpm-progress">
                            <div className="rpm-progress-label">
                                <span>LOAD</span>
                                <strong>{Math.round(progress * 100)}%</strong>
                            </div>
                            <div className="rpm-progress-track">
                                <div
                                    className="rpm-progress-fill"
                                    style={{ width: `${progress * 100}%` }}
                                />
                            </div>
                        </div>

                        <div className="rpm-progress">
                            <div className="rpm-progress-label">
                                <span>SPEED</span>
                                <strong>{Math.round(speedProgress * 100)}%</strong>
                            </div>
                            <div className="rpm-progress-track">
                                <div
                                    className="rpm-progress-fill"
                                    style={{ width: `${speedProgress * 100}%` }}
                                />
                            </div>
                        </div>
                    </div>

                    <button
                        type="button"
                        className={`gas-button ${isPressed ? "gas-active" : ""}`}
                        onPointerDown={pressGas}
                        onPointerUp={releaseGas}
                        onPointerLeave={releaseGas}
                        onPointerCancel={releaseGas}
                        onContextMenu={(event) => event.preventDefault()}
                    >
                        <div className="gas-button-inline">
                            <span className="gas-icon">⌁</span>
                            <strong>
                                {isPressed ? "FULL THROTTLE" : "HOLD TO REV"}
                            </strong>
                            <small>
                                {transmission === "manual"
                                    ? "SPACE · ↑/↓"
                                    : "SPACE / CLICK"}
                            </small>
                        </div>
                    </button>
                </div>
            </div>

            <div className={`exhaust-flame-bar ${backfire ? "active" : ""}`}>
                <span className="exhaust-flame-core" />
                <span className="exhaust-flame-tag">
                    {backfire ? "EXHAUST BACKFIRE // POP" : "TITANIUM EXHAUST"}
                </span>
            </div>
        </section>
    );
}