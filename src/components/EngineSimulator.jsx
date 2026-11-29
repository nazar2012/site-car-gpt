
import { useEffect, useRef, useState } from "react";

// Плавное смешивание двух ближайших записей по оборотам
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

            weights[i] = Math.cos(t * Math.PI / 2);
            weights[i + 1] = Math.sin(t * Math.PI / 2);

            break;
        }
    }

    return weights;
}

// Загрузка настоящих записей Porsche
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
            lastGain: 0,
            lastRate: 1,
        };
    });

    const onVoices = voices
        .filter((voice) => voice.loop.layer === "on")
        .sort((a, b) => a.loop.rpm - b.loop.rpm);

    const offVoices = voices
        .filter((voice) => voice.loop.layer === "off")
        .sort((a, b) => a.loop.rpm - b.loop.rpm);

    return {
        update(rpm, isPressed) {
            const now = audio.currentTime;

            // Смешивание звука при нажатом и отпущенном газе
            const load = isPressed ? 1 : 0.12;

            const onGain = Math.sin(load * Math.PI / 2);
            const offGain = Math.cos(load * Math.PI / 2);

            const onWeights = getRpmWeights(rpm, onVoices);
            const offWeights = getRpmWeights(rpm, offVoices);

            voices.forEach((voice) => {
                let weight = 0;

                if (voice.loop.layer === "on") {
                    const index = onVoices.indexOf(voice);
                    weight = onWeights[index] * onGain;
                } else {
                    const index = offVoices.indexOf(voice);
                    weight = offWeights[index] * offGain;
                }

                const targetGain = weight * (voice.loop.gain ?? 1);

                // Подстройка скорости записи под текущие обороты
                const targetRate = Math.max(
                    0.25,
                    Math.min(4, rpm / voice.loop.rpm)
                );

                if (Math.abs(targetRate - voice.lastRate) > 0.002) {
                    voice.source.playbackRate.setTargetAtTime(
                        targetRate,
                        now,
                        0.04
                    );

                    voice.lastRate = targetRate;
                }

                if (Math.abs(targetGain - voice.lastGain) > 0.001) {
                    voice.gain.gain.setTargetAtTime(
                        targetGain,
                        now,
                        0.04
                    );

                    voice.lastGain = targetGain;
                }
            });
        },

        dispose() {
            voices.forEach((voice) => {
                try {
                    voice.source.stop();
                } catch {
                    // Источник уже остановлен
                }

                voice.source.disconnect();
                voice.gain.disconnect();
            });

            master.disconnect();
        },
    };
}

// Старая синтетическая система для остальных автомобилей
function createSyntheticSound(audio, profile) {
    const oscillator = audio.createOscillator();
    const secondOscillator = audio.createOscillator();

    const filter = audio.createBiquadFilter();

    const masterGain = audio.createGain();
    const secondGain = audio.createGain();

    oscillator.type = profile.waveform;
    secondOscillator.type = "sine";

    oscillator.frequency.value = profile.baseFrequency;

    secondOscillator.frequency.value =
        profile.baseFrequency * profile.secondFrequency;

    filter.type = "lowpass";
    filter.frequency.value = profile.filterBase;

    masterGain.gain.value = 0;
    secondGain.gain.value = profile.secondVolume;

    oscillator.connect(filter);

    secondOscillator.connect(secondGain);
    secondGain.connect(filter);

    filter.connect(masterGain);
    masterGain.connect(audio.destination);

    oscillator.start();
    secondOscillator.start();

    return {
        oscillator,
        secondOscillator,
        filter,
        masterGain,
        secondGain,
    };
}

export default function EngineSimulator({ car }) {
    const maxRpm = Number(car.maxRpm) || 8000;

    const maxSpeed =
        Number(
            String(car.speed || car.maxSpeed || car.topSpeed || 320)
                .replace(/[^\d.]/g, "")
        ) || 320;

    const isPorsche = car.id === "porsche-911-gt3";
    const isBMW = `${car.id} ${car.brand} ${car.model}`
        .toLowerCase()
        .includes("bmw") && `${car.id} ${car.brand} ${car.model}`
            .toLowerCase()
            .includes("m4");

    const soundProfile = car.soundProfile || {
        waveform: "sawtooth",
        baseFrequency: 35,
        frequencyRange: 150,
        filterBase: 180,
        filterRange: 1400,
        volume: 0.12,
        secondFrequency: 2,
        secondVolume: 0.3,
    };

    const [rpm, setRpm] = useState(900);
    const [speed, setSpeed] = useState(0);
    const [gear, setGear] = useState(1);
    const [isPressed, setIsPressed] = useState(false);

    const audioRef = useRef(null);
    const bmwAudioRef = useRef(null);
    const soundRef = useRef(null);

    const sampleRef = useRef(null);
    const sampleLoadingRef = useRef(null);

    const rpmRef = useRef(900);
    const speedRef = useRef(0);
    const gearRef = useRef(1);
    const isPressedRef = useRef(false);

    // Запуск аудио
    const startSound = async () => {
        const AudioContext =
            window.AudioContext || window.webkitAudioContext;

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
                            isPressedRef.current
                        );
                    })
                    .catch((error) => {
                        console.error("Porsche audio error:", error);

                        // Запасной звук, если записи не загрузились
                        if (!soundRef.current) {
                            soundRef.current = createSyntheticSound(
                                audio,
                                soundProfile
                            );
                        }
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
            }

            try {
                await bmwAudioRef.current.play();
            } catch (error) {
                console.error("BMW audio error:", error);
            }

            return;
        }

        if (!soundRef.current) {
            soundRef.current = createSyntheticSound(
                audio,
                soundProfile
            );
        }
    };

    const pressGas = () => {
        isPressedRef.current = true;
        setIsPressed(true);

        startSound();
    };

    const releaseGas = () => {
        isPressedRef.current = false;
        setIsPressed(false);

        if (bmwAudioRef.current) {
            bmwAudioRef.current.pause();
        }
    };

    // Управление пробелом
    useEffect(() => {
        const handleKeyDown = (event) => {
            if (event.code !== "Space" || event.repeat) return;

            const target = event.target;
            const tag = target?.tagName?.toLowerCase();

            if (
                tag === "input" ||
                tag === "textarea" ||
                tag === "select" ||
                target?.isContentEditable
            ) return;

            event.preventDefault();
            pressGas();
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
    }, [pressGas, releaseGas]);

    useEffect(() => {
        if (!isBMW || !bmwAudioRef.current) return;

        const normalized = rpm / maxRpm;

        bmwAudioRef.current.playbackRate = Math.max(
            0.8,
            Math.min(1.5, 0.8 + normalized * 0.55)
        );
    }, [rpm, maxRpm, isBMW]);

    // Обороты, скорость и переключение передач
    useEffect(() => {
        let frame;
        let previousTime = 0;

        const animate = (time) => {
            if (!previousTime) previousTime = time;

            const delta = Math.min(
                (time - previousTime) / 1000,
                0.05
            );

            previousTime = time;

            let currentRpm = rpmRef.current;
            let currentSpeed = speedRef.current;
            let currentGear = gearRef.current;

            if (isPressed) {
                const shiftPoint = maxRpm * 0.82;

                if (currentRpm >= shiftPoint && currentGear < 6) {
                    currentGear += 1;
                    currentRpm = maxRpm * 0.62;

                    gearRef.current = currentGear;
                    setGear(currentGear);
                } else {
                    currentRpm = Math.min(
                        currentRpm + 1250 * delta,
                        maxRpm * 0.84
                    );
                }

                if (currentGear === 6) {
                    currentRpm = Math.min(
                        currentRpm + 700 * delta,
                        maxRpm
                    );
                }

                const targetSpeed = maxSpeed * (currentGear / 6);

                currentSpeed = Math.min(
                    currentSpeed + 13 * delta,
                    targetSpeed
                );
            } else {
                currentRpm = Math.max(
                    900,
                    currentRpm - 2200 * delta
                );

                currentSpeed = Math.max(
                    0,
                    currentSpeed - 18 * delta
                );

                if (currentSpeed < 5) {
                    currentGear = 1;
                    gearRef.current = 1;
                    setGear(1);
                }
            }

            rpmRef.current = currentRpm;
            speedRef.current = currentSpeed;

            setRpm(currentRpm);
            setSpeed(currentSpeed);

            // Настоящие записи Porsche
            if (sampleRef.current) {
                sampleRef.current.update(
                    currentRpm,
                    isPressed
                );
            }

            frame = requestAnimationFrame(animate);
        };

        frame = requestAnimationFrame(animate);

        return () => cancelAnimationFrame(frame);
    }, [isPressed, maxRpm, maxSpeed]);

    // Обновление старого синтетического звука
    useEffect(() => {
        const sound = soundRef.current;

        if (!sound || !audioRef.current) return;

        const audio = audioRef.current;
        const normalized = rpm / maxRpm;

        sound.oscillator.type = soundProfile.waveform;

        sound.oscillator.frequency.setTargetAtTime(
            soundProfile.baseFrequency +
            normalized * soundProfile.frequencyRange,
            audio.currentTime,
            0.04
        );

        sound.secondOscillator.frequency.setTargetAtTime(
            soundProfile.baseFrequency *
            soundProfile.secondFrequency +
            normalized *
            soundProfile.frequencyRange *
            soundProfile.secondFrequency,
            audio.currentTime,
            0.04
        );

        sound.filter.frequency.setTargetAtTime(
            soundProfile.filterBase +
            normalized * soundProfile.filterRange,
            audio.currentTime,
            0.05
        );

        sound.secondGain.gain.setTargetAtTime(
            soundProfile.secondVolume,
            audio.currentTime,
            0.05
        );

        sound.masterGain.gain.setTargetAtTime(
            isPressed ? soundProfile.volume : 0,
            audio.currentTime,
            0.08
        );
    }, [rpm, isPressed, maxRpm, soundProfile]);

    // Очистка при закрытии машины или переключении автомобиля
    useEffect(() => {
        return () => {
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
                try {
                    soundRef.current.oscillator.stop();
                    soundRef.current.secondOscillator.stop();
                } catch {
                    // Источники уже остановлены
                }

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

    return (
        <section className="engine-simulator">
            <div className="engine-heading">
                <div>
                    <p className="eyebrow">INTERACTIVE EXPERIENCE</p>
                    <h3>
                        ENGINE <span>SIMULATOR</span>
                    </h3>
                </div>

                <span className={`engine-status ${isPressed ? "running" : ""}`}>
                    {isPressed ? "ENGINE RUNNING" : "ENGINE READY"}
                </span>
            </div>

            <div className="engine-dashboard">
                <div className="tachometer">
                    <div className="tachometer-ring">
                        <div className="tachometer-inner">
                            <span className="tachometer-label">RPM x1000</span>

                            <div
                                className="tachometer-needle"
                                style={{
                                    transform: `translateX(-50%) rotate(${needleAngle}deg)`,
                                }}
                            />

                            <div className="tachometer-center" />

                            <strong className="rpm-value">
                                {Math.round(rpm).toLocaleString("en-US")}
                            </strong>

                            <span className="rpm-caption">REV / MIN</span>
                        </div>
                    </div>
                </div>

                <div className="engine-controls">
                    <div className="engine-info">
                        <div>
                            <span>ENGINE</span>
                            <strong>{car.engine || "Not specified"}</strong>
                        </div>

                        <div>
                            <span>POWER</span>
                            <strong>{car.power || car.hp || "—"}</strong>
                        </div>

                        <div>
                            <span>GEAR</span>
                            <strong>{gear} <small>/ 6</small></strong>
                        </div>

                        <div className="speed-info">
                            <span>SPEED</span>
                            <strong>
                                {Math.round(speed)} <small>KM/H</small>
                            </strong>
                        </div>
                    </div>

                    <div className="rpm-progress">
                        <div className="rpm-progress-label">
                            <span>ENGINE LOAD</span>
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
                            <span>VEHICLE SPEED</span>
                            <strong>{Math.round(speedProgress * 100)}%</strong>
                        </div>

                        <div className="rpm-progress-track">
                            <div
                                className="rpm-progress-fill"
                                style={{ width: `${speedProgress * 100}%` }}
                            />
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
                        <span className="gas-icon">⌁</span>

                        <strong>
                            {isPressed ? "ACCELERATING..." : "HOLD TO REV"}
                        </strong>

                        <small>HOLD SPACE OR PRESS</small>
                    </button>
                </div>
            </div>

            <p className="engine-note">
                Hold SPACE or the gas pedal to accelerate and shift gears.
            </p>
        </section>
    );
}
