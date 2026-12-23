// js/game-lanes.js - Gran Premio de F1 de Chile (Motor Pseudo-3D Arcade)

class LanesGame {
    constructor(canvas, onBackToMenu) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d', { alpha: false }) || canvas.getContext('2d');
        this.onBackToMenu = onBackToMenu;

        // PISTAS INSPIRADAS EN LA GEOGRAFÍA CHILENA 🇨🇱 (Incluye Circuito Urbano Real de Temuco)
        this.tracks = [
            {
                id: 1,
                name: "Desierto de Atacama",
                location: "Norte de Chile 🏜️",
                difficultyLabel: "Fácil",
                weather: "sunset",
                rivalSpeedScale: 0.95,
                rivalHeadStart: 0.95,
                curveAmp: 0.85,
                itemStep: 4800,
                barrierChance: 0.35,
                weaveAmp: 0.002,
                circuitControl: [[0.0,0.75],[0.85,0.75],[1.15,0.20],[0.85,-0.55],[0.15,-0.40],[-0.45,-0.70],[-1.10,-0.30],[-0.95,0.60]],
                skyTop: "#F57C00",
                skyBottom: "#FFE082",
                mountainColor: "#8D4925",
                mountainPeak: "#D7814A",
                groundColor1: "#E2903B",
                groundColor2: "#D8822B",
                asphaltColor1: "#2B2622",
                asphaltColor2: "#36302B",
                kerbColor1: "#D50000",
                kerbColor2: "#FFFFFF",
                decorations: ['cactus', 'flamingo', 'llama']
            },
            {
                id: 2,
                name: "Circuito Temuco Real",
                location: "Calles de Temuco · Araucanía 🏙️",
                difficultyLabel: "Media",
                weather: "city",
                rivalSpeedScale: 0.98,
                rivalHeadStart: 0.92,
                curveAmp: 1.0,
                itemStep: 4300,
                barrierChance: 0.44,
                weaveAmp: 0.004,
                // Coordenadas GPS reales de Temuco: Av. Alemania -> Prat (Plaza A. Pinto) -> Av. Los Poetas (Isla Cautín) -> Fco. Salazar (UFRO) -> Uruguay / Pablo Neruda (Estadio Becker) -> Av. Alemania
                circuitControl: [
                    [-0.771,-0.793], [-0.427,-0.634], [-0.250,-0.554], [0.321,-0.402],
                    [0.755,-0.404],  [1.018,-0.269],  [0.988,-0.115],  [0.927,0.190],
                    [0.895,0.344],   [0.764,0.295],   [0.500,0.338],   [0.307,0.490],
                    [0.232,0.783],   [-0.045,0.858],  [-0.069,0.585],  [-0.282,0.485],
                    [-0.493,0.683],  [-0.582,0.495],  [-0.471,0.089],  [-0.435,-0.064],
                    [-0.726,-0.119], [-0.901,-0.160], [-0.946,-0.872]
                ],
                streetSectors: [
                    { maxSeg: 27,  short: "AV. ALEMANIA",      sign: "AV. ALEMANIA" },
                    { maxSeg: 43,  short: "PLAZA A. PINTO",    sign: "PLAZA PINTO" },
                    { maxSeg: 65,  short: "AV. LOS POETAS",    sign: "ISLA CAUTÍN" },
                    { maxSeg: 83,  short: "FCO. SALAZAR · UFRO", sign: "SECTOR UFRO" },
                    { maxSeg: 103, short: "ESTADIO BECKER",    sign: "ESTADIO BECKER" },
                    { maxSeg: 120, short: "PABLO NERUDA",      sign: "PABLO NERUDA" }
                ],
                skyTop: "#1565C0",
                skyBottom: "#90CAF9",
                mountainColor: "#2E7D32",
                mountainPeak: "#81C784",
                groundColor1: "#455A64",
                groundColor2: "#37474F",
                asphaltColor1: "#20242C",
                asphaltColor2: "#292E38",
                kerbColor1: "#D50000",
                kerbColor2: "#FFFFFF",
                decorations: ['building', 'streetlamp', 'araucaria']
            },
            {
                id: 3,
                name: "Cordillera de los Andes",
                location: "Farellones / Santiago 🏔️",
                difficultyLabel: "Media",
                weather: "snow",
                rivalSpeedScale: 1.00,
                rivalHeadStart: 0.90,
                curveAmp: 1.1,
                itemStep: 4000,
                barrierChance: 0.50,
                weaveAmp: 0.004,
                circuitControl: [[0.0,0.78],[0.95,0.78],[1.15,0.10],[0.65,-0.65],[0.10,-0.15],[-0.45,-0.72],[-1.15,-0.25],[-0.85,0.65]],
                skyTop: "#1565C0",
                skyBottom: "#90CAF9",
                mountainColor: "#37474F",
                mountainPeak: "#FFFFFF",
                groundColor1: "#DCE7EF",
                groundColor2: "#C7D8E6",
                asphaltColor1: "#262C33",
                asphaltColor2: "#323A44",
                kerbColor1: "#FFD600",
                kerbColor2: "#1A1A1A",
                decorations: ['snowtree', 'condor', 'mountainrock']
            },
            {
                id: 4,
                name: "Lagos y Araucarias",
                location: "Sur de Chile 🌲",
                difficultyLabel: "Difícil",
                weather: "rain",
                rivalSpeedScale: 1.02,
                rivalHeadStart: 0.88,
                curveAmp: 1.3,
                itemStep: 3500,
                barrierChance: 0.60,
                weaveAmp: 0.006,
                circuitControl: [[0.0,0.80],[0.90,0.78],[1.18,0.25],[0.60,-0.10],[0.95,-0.68],[0.10,-0.75],[-0.25,-0.20],[-0.85,-0.65],[-1.18,0.10],[-0.80,0.72]],
                skyTop: "#0277BD",
                skyBottom: "#80DEEA",
                mountainColor: "#1B5E20",
                mountainPeak: "#E0F2F1",
                groundColor1: "#388E3C",
                groundColor2: "#2E7D32",
                asphaltColor1: "#1E2620",
                asphaltColor2: "#29332B",
                kerbColor1: "#D50000",
                kerbColor2: "#FFFFFF",
                decorations: ['araucaria', 'lake', 'pudu']
            },
            {
                id: 5,
                name: "Glaciares de la Patagonia",
                location: "Torres del Paine / Magallanes ❄️",
                difficultyLabel: "Experto",
                weather: "night",
                rivalSpeedScale: 1.04,
                rivalHeadStart: 0.85,
                curveAmp: 1.5,
                itemStep: 3000,
                barrierChance: 0.68,
                weaveAmp: 0.008,
                circuitControl: [[0.0,0.82],[1.00,0.78],[1.20,0.15],[0.75,-0.25],[1.05,-0.72],[0.20,-0.80],[-0.15,-0.10],[-0.75,-0.75],[-1.20,-0.20],[-0.70,0.25],[-1.05,0.75]],
                skyTop: "#0D47A1",
                skyBottom: "#81D4FA",
                mountainColor: "#263238",
                mountainPeak: "#B3E5FC",
                groundColor1: "#CFD8DC",
                groundColor2: "#B0BEC5",
                asphaltColor1: "#1A222C",
                asphaltColor2: "#242F3D",
                kerbColor1: "#00E5FF",
                kerbColor2: "#FFFFFF",
                decorations: ['iceberg', 'penguin', 'torrespaine']
            }
        ];

        this.currentTrackIndex = (typeof GAME_CONFIG !== 'undefined' && typeof GAME_CONFIG.selectedTrackIndex === 'number')
            ? Math.max(0, Math.min(this.tracks.length - 1, GAME_CONFIG.selectedTrackIndex))
            : 1;

        // Configuración del mundo 3D: 3 vueltas (~20s c/u = ~60s total, 120 segmentos/vuelta)
        this.totalLaps = 3;
        this.lapLength = 18000;
        this.trackLength = this.lapLength * this.totalLaps; // 54000
        this.segmentLength = 150;   // 18000 / 150 = 120 segmentos exactos por vuelta
        this.worldHalfW = 560;      // Pista amplia y clara estilo Mario Kart / Horizon Chase
        this.cameraY = 910;         // Cámara más alta y estable para anticipar bien cada curva

        this.tracks.forEach((t) => {
            t.circuit = this.buildTrackCircuit(t.circuitControl, 120, t.curveAmp || 1.0);
        });

        this.initRoad();
    }

    getW() {
        return this.canvas.logicalWidth || this.canvas.width;
    }

    getH() {
        return this.canvas.logicalHeight || this.canvas.height;
    }

    getCurrentTrack() {
        return this.tracks[this.currentTrackIndex];
    }

    getPilotStats() {
        const riderId = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.selectedRider) ? GAME_CONFIG.selectedRider : 'joaquin';
        if (riderId === 'ignacio') {
            return {
                id: 'ignacio',
                name: 'IGNACIO',
                startNitro: 3,
                maxNitro: 4,
                topSpeed: 288,
                turboSpeed: 358,
                offRoadSpeed: 122,
                offRoadTurboSpeed: 185,
                accelMult: 1.0,
                steerMult: 1.05
            };
        }
        return {
            id: 'joaquin',
            name: 'JOAQUÍN',
            startNitro: 4,
            maxNitro: 5,
            topSpeed: 276,
            turboSpeed: 348,
            offRoadSpeed: 112,
            offRoadTurboSpeed: 175,
            accelMult: 1.06,
            steerMult: 1.12
        };
    }

    initRoad() {
        const track = this.getCurrentTrack();
        const pilot = this.getPilotStats();

        this.playerX = 0;       // -1 (izquierda) a +1 (derecha)
        this.playerVx = 0;      // Velocidad lateral amortiguada (cero tirones)
        this.playerZ = 0;       // Distancia recorrida
        this.camX = 0;          // Cámara lateral suavizada (auto-centrado cómodo)
        this.camCurveLook = 0;  // Anticipación suave hacia la curva (look-ahead)
        this.speed = 0;         // Velocidad real en km/h (0 hasta 358, manual)
        this.targetSpeed = 0;
        this.turboTimer = 0;
        this.miniTurboTimer = 0;
        this.driftTimer = 0;
        this.driftDir = 0;
        this.driftSparkCooldown = 0;
        this.skidTimer = 0;
        this.offRoad = false;
        this.onKerb = false;
        this.offRoadTimer = 0;
        this.bumpTimer = 0;
        this.propHitCooldown = 0;
        this.brakeScreechCooldown = 0;
        this.steerInput = 0;
        this.steerAxis = 0;
        this.tilt = 0;
        this.slipstreamActive = false;
        this.revLevel = 0;
        this.launchBoostTimer = 0;
        this.idleHintTimer = 0;
        this.actionBtn = null;

        // Estado manual de pedales y volante (sin aceleración automática)
        this.keys = {
            left: false,
            right: false,
            gas: false,
            brake: false,
            analogSteer: 0
        };

        this.playerRank = 6;    // Largada desde el 6º cajón de la parrilla F1
        this.currentLap = 1;    // Vuelta actual (1 a 3)
        this.skyOffset = 0;     // Desplazamiento horizontal suave del horizonte al doblar
        this.nitroCharges = pilot.startNitro;
        this.maxNitro = pilot.maxNitro;
        this.currentGear = 1;   // Marcha automática (1ª a 6ª)
        this.won = false;
        this.startCountdown = 110; // ~1.8 segundos de semáforo de largada

        this.particles = [];
        this.sparks = [];
        this.confetti = [];
        this.overtakePopups = [];
        this.weatherDrops = [];
        for (let d = 0; d < 42; d++) {
            this.weatherDrops.push({
                x: Math.random(),
                y: Math.random(),
                speed: 0.7 + Math.random() * 0.6
            });
        }
        this.updateNitroUI();

        const spdScale = track.rivalSpeedScale || 1.0;

        // PARRILLA DE LARGADA F1 ESCALONADA: los 5 rivales arrancan visibles frente al jugador desde 0 km/h
        this.rivals = [
            {
                id: 5,
                name: 'Verde Turbo',
                color: '#006F62',
                number: 14,
                rider: 'leon',
                z: 270,
                x: -0.42,
                laneTarget: -0.38,
                baseSpeedUnits: 13.40 * spdScale,
                currentSpeedUnits: 0,
                isBraking: false,
                overtaken: false,
                wobble: 0
            },
            {
                id: 4,
                name: 'Papaya Naranja',
                color: '#FF8000',
                number: 4,
                rider: 'conejo',
                z: 490,
                x: 0.42,
                laneTarget: 0.38,
                baseSpeedUnits: 14.00 * spdScale,
                currentSpeedUnits: 0,
                isBraking: false,
                overtaken: false,
                wobble: 0
            },
            {
                id: 3,
                name: 'Flecha Turquesa',
                color: '#00D2BE',
                number: 44,
                rider: 'zorro',
                z: 710,
                x: -0.42,
                laneTarget: -0.32,
                baseSpeedUnits: 14.55 * spdScale,
                currentSpeedUnits: 0,
                isBraking: false,
                overtaken: false,
                wobble: 0
            },
            {
                id: 2,
                name: 'Toro Azul',
                color: '#0600EF',
                number: 33,
                rider: 'tigre',
                z: 930,
                x: 0.42,
                laneTarget: 0.32,
                baseSpeedUnits: 15.05 * spdScale,
                currentSpeedUnits: 0,
                isBraking: false,
                overtaken: false,
                wobble: 0
            },
            {
                id: 1,
                name: 'Rayo Rojo',
                color: '#FF1801',
                number: 16,
                rider: 'leon',
                z: 1150,
                x: -0.36,
                laneTarget: -0.15,
                baseSpeedUnits: 15.50 * spdScale,
                currentSpeedUnits: 0,
                isBraking: false,
                overtaken: false,
                wobble: 0
            }
        ];

        // ITEMS EN PISTA (Frecuencia y proporción de vallas escalan por etapa)
        this.items = [];
        const stepZ = track.itemStep || 4200;
        const barrierProb = track.barrierChance || 0.48;
        for (let z = 3200; z < this.trackLength - 2800; z += stepZ) {
            const laneX = (Math.random() - 0.5) * 1.25;
            const type = Math.random() < barrierProb ? 'oil' : 'speed';
            this.items.push({
                z: z,
                x: laneX,
                type: type,
                hit: false
            });
        }

        // DECORACIONES DE PAISAJE CHILENO + SEÑALES DE CURVA Y CARTELES ESTILO TOP GEAR 2
        this.props = [];
        const decTypes = track.decorations;
        for (let z = 600; z < this.trackLength + 3000; z += 850) {
            this.props.push({
                z: z,
                x: -1.45 - Math.random() * 0.6,
                type: decTypes[Math.floor(Math.random() * decTypes.length)]
            });
            this.props.push({
                z: z + 425,
                x: 1.45 + Math.random() * 0.6,
                type: decTypes[Math.floor(Math.random() * decTypes.length)]
            });
        }

        // Señales de curva luminosas (<<< / >>>) en el exterior de cada curva pronunciada
        const curves = track.circuit ? track.circuit.curves : [];
        for (let seg = 6; seg < this.trackLength / this.segmentLength; seg += 7) {
            const c = curves[seg % curves.length] || 0;
            if (Math.abs(c) >= 4.2) {
                const isRightTurn = c > 0;
                this.props.push({
                    z: seg * this.segmentLength,
                    x: isRightTurn ? -1.24 : 1.24, // En el hombro exterior de la curva
                    type: isRightTurn ? 'chevron_right' : 'chevron_left'
                });
            }
        }

        // Carteles retro de circuito (o letreros reales de calles de Temuco por sector)
        if (track.streetSectors && track.streetSectors.length) {
            for (let lap = 0; lap < this.totalLaps; lap++) {
                let prevMax = 0;
                track.streetSectors.forEach((sec, idx) => {
                    const signZ = (lap * this.lapLength) + (prevMax + 2) * this.segmentLength;
                    if (signZ < this.trackLength - 600) {
                        this.props.push({
                            z: signZ,
                            x: (idx % 2 === 0) ? -1.30 : 1.30,
                            type: 'billboard',
                            label: sec.sign
                        });
                    }
                    prevMax = sec.maxSeg;
                });
            }
        } else {
            for (let z = 2400; z < this.trackLength - 1800; z += 3600) {
                this.props.push({
                    z: z,
                    x: (z % 7200 === 2400) ? -1.32 : 1.32,
                    type: 'billboard',
                    label: (z % 7200 === 2400) ? 'CHILE F1' : 'TOP GEAR'
                });
            }
        }

        // Indexación espacial O(1) por segmento para evitar O(N×M) en cada cuadro
        this.propsBySeg = new Map();
        this.props.forEach((prop) => {
            const seg = Math.floor(prop.z / this.segmentLength);
            let bucket = this.propsBySeg.get(seg);
            if (!bucket) {
                bucket = [];
                this.propsBySeg.set(seg, bucket);
            }
            bucket.push(prop);
        });

        this.itemsBySeg = new Map();
        this.items.forEach((item) => {
            const seg = Math.floor(item.z / this.segmentLength);
            let bucket = this.itemsBySeg.get(seg);
            if (!bucket) {
                bucket = [];
                this.itemsBySeg.set(seg, bucket);
            }
            bucket.push(item);
        });

        if (window.soundController) {
            window.soundController.startEngine();
            window.soundController.startRaceMusic16Bit();
        }
    }

    // Genera la geometría cerrada real del circuito (Catmull-Rom + remuestreo uniforme)
    buildTrackCircuit(ctrl, N = 120, curveAmp = 1.0) {
        const raw = [];
        const m = ctrl.length;
        const steps = 24;
        for (let i = 0; i < m; i++) {
            const p0 = ctrl[(i - 1 + m) % m];
            const p1 = ctrl[i];
            const p2 = ctrl[(i + 1) % m];
            const p3 = ctrl[(i + 2) % m];
            for (let s = 0; s < steps; s++) {
                const t = s / steps;
                const t2 = t * t;
                const t3 = t2 * t;
                const x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
                const y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
                raw.push({ x, y });
            }
        }

        // Remuestreo por longitud de arco constante (velocidad uniforme en el minimapa)
        const dists = [0];
        for (let i = 0; i < raw.length; i++) {
            const a = raw[i];
            const b = raw[(i + 1) % raw.length];
            dists.push(dists[dists.length - 1] + Math.hypot(b.x - a.x, b.y - a.y));
        }
        const total = dists[dists.length - 1];
        const pts = [];
        let j = 0;
        for (let k = 0; k < N; k++) {
            const target = (k / N) * total;
            while (j < raw.length - 1 && dists[j + 1] < target) j++;
            const segLen = Math.max(1e-9, dists[j + 1] - dists[j]);
            const u = (target - dists[j]) / segLen;
            const a = raw[j];
            const b = raw[(j + 1) % raw.length];
            pts.push({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u });
        }

        // Normalizar coordenadas en [0, 1] manteniendo relación de aspecto dentro del minimapa
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        pts.forEach((p) => {
            if (p.x < minX) minX = p.x;
            if (p.x > maxX) maxX = p.x;
            if (p.y < minY) minY = p.y;
            if (p.y > maxY) maxY = p.y;
        });
        const span = Math.max(maxX - minX, maxY - minY, 1e-6);
        const offX = (span - (maxX - minX)) * 0.5;
        const offY = (span - (maxY - minY)) * 0.5;
        const normPts = pts.map((p) => ({
            nx: (p.x - minX + offX) / span,
            ny: (p.y - minY + offY) / span
        }));

        // Curvatura suavizada y acotada para la vista 3D (sin saltos ni tirones)
        const rawCurvs = [];
        for (let i = 0; i < N; i++) {
            const p0 = pts[(i - 1 + N) % N];
            const p1 = pts[i];
            const p2 = pts[(i + 1) % N];
            const a1 = Math.atan2(p1.y - p0.y, p1.x - p0.x);
            const a2 = Math.atan2(p2.y - p1.y, p2.x - p1.x);
            let da = ((a2 - a1 + Math.PI) % (Math.PI * 2));
            if (da < 0) da += Math.PI * 2;
            da -= Math.PI;
            rawCurvs.push(Math.max(-11.5, Math.min(11.5, da * 56 * curveAmp)));
        }
        const curves = rawCurvs.map((_, i) => {
            let sum = 0;
            for (let d = -2; d <= 2; d++) sum += rawCurvs[(i + d + N) % N];
            return sum / 5;
        });

        return { points: normPts, curves, length: N };
    }

    getSegmentCurveInterpolated(segFloat) {
        const circuit = this.getCurrentTrack().circuit;
        if (!circuit || !circuit.curves) return this.getSegmentCurve(segFloat);
        const N = circuit.length;
        const idx = ((segFloat % N) + N) % N;
        const i0 = Math.floor(idx) % N;
        const i1 = (i0 + 1) % N;
        const t = idx - Math.floor(idx);
        return circuit.curves[i0] + (circuit.curves[i1] - circuit.curves[i0]) * t;
    }

    getCircuitPoint(track, z) {
        const circuit = track && track.circuit;
        if (!circuit) return { nx: 0.5, ny: 0.5, tx: 1, ty: 0 };
        const N = circuit.length;
        const lapFrac = (((z % this.lapLength) + this.lapLength) % this.lapLength) / this.lapLength;
        const fIdx = lapFrac * N;
        const i0 = Math.floor(fIdx) % N;
        const i1 = (i0 + 1) % N;
        const t = fIdx - Math.floor(fIdx);
        const p0 = circuit.points[i0];
        const p1 = circuit.points[i1];
        const dx = p1.nx - p0.nx;
        const dy = p1.ny - p0.ny;
        const len = Math.hypot(dx, dy) || 1;
        return {
            nx: p0.nx + dx * t,
            ny: p0.ny + dy * t,
            tx: dx / len,
            ty: dy / len
        };
    }

    // Curva del segmento sincronizada con el circuito cerrado real
    getSegmentCurve(segIndex) {
        const circuit = this.getCurrentTrack().circuit;
        if (circuit && circuit.curves) {
            const N = circuit.length;
            const k = ((Math.floor(segIndex) % N) + N) % N;
            return circuit.curves[k];
        }
        const z = segIndex * this.segmentLength;
        const amp = this.getCurrentTrack().curveAmp || 1.0;
        return (Math.sin(z * 0.0005) * 6 + Math.cos(z * 0.00025) * 3.5) * amp;
    }

    // Elevación del segmento (colinas suaves)
    getRoadHill(z) {
        return Math.sin(z * 0.0008) * 180;
    }

    setSteerLeft(active) {
        if (!this.keys) return;
        this.keys.left = Boolean(active);
    }

    setSteerRight(active) {
        if (!this.keys) return;
        this.keys.right = Boolean(active);
    }

    setGas(active) {
        if (!this.keys) return;
        this.keys.gas = Boolean(active);
    }

    setBrake(active) {
        if (!this.keys) return;
        this.keys.brake = Boolean(active);
    }

    setAnalogSteer(val) {
        if (!this.keys) return;
        this.keys.analogSteer = Math.max(-1, Math.min(1, Number(val) || 0));
    }

    moveLeft() {
        this.steerInput = -1;
        this.setSteerLeft(true);
        this.setSteerRight(false);
    }

    moveRight() {
        this.steerInput = 1;
        this.setSteerRight(true);
        this.setSteerLeft(false);
    }

    stopSteer() {
        this.steerInput = 0;
        this.setSteerLeft(false);
        this.setSteerRight(false);
    }

    updateNitroUI() {
        if (typeof document === 'undefined' || !document.getElementById) return;
        const countEl = document.getElementById('nitro-count');
        const btnEl = document.getElementById('btn-lane-nitro');
        if (countEl) countEl.textContent = `${this.nitroCharges}`;
        if (btnEl) {
            if (this.nitroCharges <= 0) btnEl.classList.add('empty');
            else btnEl.classList.remove('empty');
        }
    }

    emitSparks(x, y, count = 10, color = '#FFD700') {
        for (let i = 0; i < count; i++) {
            this.sparks.push({
                x: x + (Math.random() - 0.5) * 26,
                y: y + (Math.random() - 0.5) * 14,
                vx: (Math.random() - 0.5) * 11,
                vy: -2 - Math.random() * 6,
                life: 16 + Math.random() * 10,
                color: Math.random() < 0.5 ? color : '#FF9500'
            });
        }
    }

    triggerNitroButton() {
        if (this.startCountdown > 0 || this.won || this.nitroCharges <= 0) return;
        this.nitroCharges--;
        this.updateNitroUI();
        this.turboTimer = 95; // ~1.6 segundos de Nitro explosivo Top Gear 2
        this.skidTimer = 0;
        if (window.soundController) {
            window.soundController.playNitro();
        }
        const vm = this.getViewportMetrics(this.getW(), this.getH());
        this.emitSparks(this.getW() / 2, vm.carY + 10, 14, '#00E5FF');
        this.overtakePopups.push({
            text: '🔥 ¡NITRO TOP GEAR! ⚡',
            color: '#00E5FF',
            y: this.getH() * 0.42,
            life: 48
        });
    }

    triggerSpeedBoost() {
        this.turboTimer = Math.max(this.turboTimer, 80); // ~1.3 segundos de super velocidad Red Bull
        this.skidTimer = 0;
        if (this.nitroCharges < this.maxNitro) {
            this.nitroCharges++;
            this.updateNitroUI();
        }
        if (window.soundController) {
            window.soundController.playTurbo();
        }
        this.overtakePopups.push({
            text: '⚡ ¡RED BULL TURBO +1 NITRO! ⚡',
            color: '#00E5FF',
            y: this.getH() * 0.45,
            life: 45
        });
    }

    triggerOilSkid() {
        this.skidTimer = 50; // ~0.85 segundos de impacto con la valla
        this.speed = Math.min(this.speed, 108);
        this.turboTimer = 0;
        if (window.soundController) {
            window.soundController.playOops();
        }
        const vm = this.getViewportMetrics(this.getW(), this.getH());
        this.emitSparks(this.getW() / 2, vm.carY, 12, '#FF6D00');
        this.overtakePopups.push({
            text: '🚧 ¡VALLA! 🚧',
            color: '#FF6D00',
            y: this.getH() * 0.45,
            life: 40
        });
    }

    update(dt) {
        const dtFactor = Math.min((dt || 1 / 60) * 60, 2.5);

        // 1. SEMÁFORO DE LARGADA (Permite revolucionar el motor antes de la luz verde)
        if (this.startCountdown > 0) {
            const holdingGas = Boolean(this.keys && this.keys.gas && !this.keys.brake);
            if (holdingGas) {
                this.revLevel = Math.min(1, this.revLevel + 0.045 * dtFactor);
            } else {
                this.revLevel = Math.max(0, this.revLevel - 0.035 * dtFactor);
            }
            if (window.soundController) {
                window.soundController.updateEngine(0.08 + this.revLevel * 0.65, holdingGas);
            }

            const prev = Math.ceil(this.startCountdown / 30);
            this.startCountdown -= dtFactor;
            const curr = Math.ceil(this.startCountdown / 30);

            if (curr !== prev && curr > 0) {
                if (window.soundController) window.soundController.playJump();
            }
            if (this.startCountdown <= 0) {
                this.startCountdown = 0;
                if (window.soundController) window.soundController.playTurbo();
                if (this.revLevel >= 0.35) {
                    this.speed = 82;
                    this.launchBoostTimer = 38;
                    const vmLaunch = this.getViewportMetrics(this.getW(), this.getH());
                    this.emitSparks(this.getW() / 2, vmLaunch.carY + 10, 10, '#00E676');
                    this.overtakePopups.push({
                        text: '🟢 ¡GRAN LARGADA!',
                        color: '#00E676',
                        y: this.getH() * 0.42,
                        life: 44
                    });
                }
            }
            return;
        }

        if (this.won) {
            this.speed *= Math.pow(0.95, dtFactor);
            this.playerZ += (this.speed * 0.06122) * dtFactor;
            const ch = this.getH();
            const cw = this.getW();
            this.confetti.forEach((c) => {
                c.y += c.vy * dtFactor;
                c.x += c.vx * dtFactor;
                c.rotation += 0.05 * dtFactor;
                if (c.y > ch + 20) {
                    c.y = -20;
                    c.x = (cw * 0.08) + Math.random() * (cw * 0.84);
                }
            });
            return;
        }

        // 2. FÍSICA MANUAL DE F1: ACELERADOR, FRENO, PIANOS, TRAMPA DE GRAVA Y CURVAS REALES
        if (this.bumpTimer > 0) this.bumpTimer -= dtFactor;
        if (this.propHitCooldown > 0) this.propHitCooldown -= dtFactor;
        if (this.brakeScreechCooldown > 0) this.brakeScreechCooldown -= dtFactor;
        if (this.launchBoostTimer > 0) this.launchBoostTimer -= dtFactor;

        const pilot = this.getPilotStats();
        const vm = this.getViewportMetrics(this.getW(), this.getH());
        const estCarZ = this.playerZ + vm.carZOffset;

        const absX = Math.abs(this.playerX);
        this.onKerb = absX >= 0.88 && absX <= 1.04;
        this.offRoad = absX > 1.04;

        if (this.offRoad && this.speed > 15) {
            const prevOffStep = Math.floor(this.offRoadTimer);
            this.offRoadTimer += dtFactor;
            const currOffStep = Math.floor(this.offRoadTimer);
            if (currOffStep > 16 && currOffStep !== prevOffStep && currOffStep % 44 === 0) {
                this.overtakePopups.push({
                    text: '🌿 ¡FUERA DE PISTA!',
                    color: '#FFD600',
                    y: this.getH() * 0.48,
                    life: 32
                });
            }
            if (Math.random() < 0.45) {
                this.particles.push({
                    x: this.getW() / 2 + (Math.random() - 0.5) * 48,
                    y: vm.carY + 14,
                    vx: (Math.random() - 0.5) * 4.5,
                    vy: -1 - Math.random() * 2.8,
                    size: 3.5 + Math.random() * 3.2,
                    color: '#8D6E63',
                    life: 16
                });
            }
        } else {
            this.offRoadTimer = 0;
        }

        // Rebufo F1 (Slipstream) detrás de un monoplaza rival cercano
        this.slipstreamActive = !this.offRoad && this.speed > 155 && this.rivals.some((r) => {
            const dz = r.z - estCarZ;
            return dz > 95 && dz < 920 && Math.abs(r.x - this.playerX) < 0.32;
        });

        const isBraking = Boolean(this.keys && this.keys.brake);
        const isAccelerating = Boolean(this.keys && this.keys.gas) && !isBraking;

        if (isBraking) {
            // Frenada progresiva F1: cancela turbo y ayuda a entrar suave a horquillas
            this.turboTimer = 0;
            this.miniTurboTimer = 0;
            if (this.speed > 195 && this.brakeScreechCooldown <= 0) {
                this.brakeScreechCooldown = 36;
                if (window.soundController && window.soundController.playSkid) {
                    window.soundController.playSkid();
                }
            }
            const brakeDecel = 3.8 + (this.speed / 150) * 1.45;
            this.speed = Math.max(0, this.speed - brakeDecel * dtFactor);
        } else if (this.skidTimer > 0) {
            this.skidTimer -= dtFactor;
            const skidCap = 122;
            if (this.speed > skidCap) {
                this.speed = Math.max(skidCap, this.speed - 3.6 * dtFactor);
            } else if (isAccelerating) {
                this.speed = Math.min(skidCap, this.speed + 1.8 * dtFactor);
            } else {
                this.speed = Math.max(0, this.speed - 1.1 * dtFactor);
            }
        } else if (this.turboTimer > 0 || this.miniTurboTimer > 0) {
            if (this.turboTimer > 0) this.turboTimer -= dtFactor;
            if (this.miniTurboTimer > 0) this.miniTurboTimer -= dtFactor;
            const isFullNitro = this.turboTimer > 0;
            const maxTurbo = this.offRoad
                ? (isFullNitro ? pilot.offRoadTurboSpeed : pilot.offRoadSpeed + 38)
                : (isFullNitro ? pilot.turboSpeed : pilot.topSpeed + 28);
            this.speed += (maxTurbo - this.speed) * (isFullNitro ? 0.13 : 0.10) * dtFactor;
        } else if (isAccelerating) {
            const maxSpd = this.offRoad
                ? pilot.offRoadSpeed
                : (pilot.topSpeed + (this.slipstreamActive ? 18 : 0) - (this.onKerb ? 3 : 0));

            if (this.offRoad && this.speed > maxSpd) {
                // La grava/pasto frena con suavidad (sin frenazo seco)
                this.speed = Math.max(maxSpd, this.speed - 2.15 * dtFactor);
            } else if (this.speed > maxSpd) {
                this.speed = Math.max(maxSpd, this.speed - 1.2 * dtFactor);
            } else {
                const ratio = this.speed / Math.max(1, pilot.topSpeed);
                const launchMult = this.launchBoostTimer > 0 ? 1.55 : 1.0;
                const slipMult = this.slipstreamActive ? 1.22 : 1.0;
                const surfaceMult = this.offRoad ? 0.62 : 1.0;
                const accelStep = Math.max(0.65, (3.45 - ratio * 2.0) * pilot.accelMult * launchMult * slipMult * surfaceMult);
                this.speed = Math.min(maxSpd, this.speed + accelStep * dtFactor);
            }
        } else {
            // Sin pisar acelerador: el auto NUNCA avanza solo, pierde velocidad suavemente hasta 0 km/h
            const coastDecel = this.offRoad ? 2.15 : (0.90 + (this.speed / 280) * 0.75);
            this.speed = Math.max(0, this.speed - coastDecel * dtFactor);
            if (this.speed < 0.25) this.speed = 0;
        }

        if (this.speed < 10 && !isAccelerating && this.turboTimer <= 0 && this.miniTurboTimer <= 0) {
            this.idleHintTimer += dtFactor;
        } else {
            this.idleHintTimer = 0;
        }

        // Avance longitudinal proporcional a la velocidad real
        const prevPlayerZ = this.playerZ;
        const unitsMoved = (this.speed * 0.06122) * dtFactor;
        this.playerZ += unitsMoved;

        const prevCarZ = prevPlayerZ + vm.carZOffset;
        const currCarZ = this.playerZ + vm.carZOffset;

        // Curvatura actual y adelantada (interpoladas para cero tirones)
        const curCurve = this.getSegmentCurveInterpolated(currCarZ / this.segmentLength);
        const aheadCurve = this.getSegmentCurveInterpolated((currCarZ + 950) / this.segmentLength);
        this.skyOffset = (this.skyOffset || 0) + curCurve * (unitsMoved / this.segmentLength) * 2.4;

        // 2.5 MANEJO SEDOSO ESTILO MARIO KART / HORIZON CHASE (velocidad lateral amortiguada + drift mini-turbo)
        let rawSteer = 0;
        if (this.keys && Math.abs(this.keys.analogSteer) > 0.08) {
            rawSteer = this.keys.analogSteer;
        } else if (this.keys && (this.keys.left || this.keys.right)) {
            rawSteer = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);
        } else {
            rawSteer = this.steerInput;
        }

        // Suavizado progresivo del volante (evita latigazos con botones digitales o flechas)
        const steerResp = rawSteer === 0 ? 0.20 : 0.16;
        this.steerAxis += (rawSteer - this.steerAxis) * Math.min(1, steerResp * dtFactor);
        if (Math.abs(this.steerAxis) < 0.01 && rawSteer === 0) this.steerAxis = 0;

        const moveAuthority = this.speed <= 2 ? 0 : Math.min(1.0, 0.35 + (this.speed / 135));
        const offRoadGrip = this.offRoad ? 0.85 : 1.0;

        // Detectar derrape suave al girar sostenidamente en una curva rápida (estilo Mario Kart)
        const turningIntoCurve = Math.abs(curCurve) >= 2.2 && Math.sign(this.steerAxis) === Math.sign(curCurve);
        const canDrift = !this.offRoad && this.speed > 140 && Math.abs(rawSteer) > 0.3 && (turningIntoCurve || Math.abs(curCurve) >= 3.2);

        if (canDrift) {
            this.driftDir = Math.sign(rawSteer);
            this.driftTimer += dtFactor * (isBraking ? 1.35 : 1.0);
            if (this.driftSparkCooldown > 0) this.driftSparkCooldown -= dtFactor;
            if (this.driftTimer > 18 && this.driftSparkCooldown <= 0) {
                this.driftSparkCooldown = 5;
                const sparkColor = this.driftTimer > 52 ? '#FFD700' : '#00E5FF';
                const vmDrift = this.getViewportMetrics(this.getW(), this.getH());
                const driftScreenX = this.getW() / 2 + (this.playerX - this.camX) * vmDrift.rwCar * 0.72;
                this.emitSparks(driftScreenX, vmDrift.carY + 12, 2, sparkColor);
            }
        } else {
            // Al soltar el giro después de cargar derrape: ¡Mini-Turbo!
            if (this.driftTimer >= 26 && !this.offRoad && this.speed > 105) {
                const isSuper = this.driftTimer >= 58;
                this.miniTurboTimer = isSuper ? 55 : 36;
                if (window.soundController) window.soundController.playTurbo();
                const vmBoost = this.getViewportMetrics(this.getW(), this.getH());
                this.emitSparks(this.getW() / 2, vmBoost.carY + 10, isSuper ? 12 : 7, isSuper ? '#FFD700' : '#00E5FF');
                this.overtakePopups.push({
                    text: isSuper ? '🔥 ¡SUPER DRIFT!' : '✨ ¡DRIFT TURBO!',
                    color: isSuper ? '#FFD700' : '#00E5FF',
                    y: this.getH() * 0.44,
                    life: 36
                });
            }
            this.driftTimer = 0;
            this.driftDir = 0;
        }

        // Fuerza de giro progresiva + leve empuje centrífugo (predecible, nunca te arroja de golpe)
        const targetVx = this.steerAxis * 0.036 * pilot.steerMult * moveAuthority * offRoadGrip * (isBraking ? 1.16 : 1.0);
        const speedNorm = this.speed / 285;
        const gentleCurvePull = (this.speed > 35 && Math.abs(curCurve) >= 1.2)
            ? -curCurve * (speedNorm * speedNorm) * (turningIntoCurve ? 0.0012 : 0.0022)
            : 0;

        // Auto-centrado muy suave al enderezar tras una curva para evitar rebotes laterales
        const desiredVx = targetVx + gentleCurvePull;
        const vxSmooth = rawSteer === 0 ? 0.16 : 0.14;
        this.playerVx += (desiredVx - this.playerVx) * Math.min(1, vxSmooth * dtFactor);
        this.playerX += this.playerVx * dtFactor;

        // Límite suave de pista (en vez de rebotar violentamente contra carteles)
        if (Math.abs(this.playerX) > 1.32) {
            this.playerX = Math.sign(this.playerX) * 1.32;
            this.playerVx *= 0.25;
        }

        // Inclinación visual suave del auto al doblar y derrapar
        const driftVisualBonus = this.driftTimer > 12 ? this.driftDir * 0.28 : 0;
        const targetTilt = this.steerAxis * moveAuthority + driftVisualBonus;
        this.tilt += (targetTilt - this.tilt) * Math.min(1, 0.16 * dtFactor);

        // Cámara chase suave con auto-centrado y anticipación hacia la curva (look-ahead)
        const targetCamX = this.playerX * 0.44;
        this.camX += (targetCamX - this.camX) * Math.min(1, 0.10 * dtFactor);
        const targetCurveLook = Math.max(-1, Math.min(1, aheadCurve / 9.5));
        this.camCurveLook += (targetCurveLook - this.camCurveLook) * Math.min(1, 0.055 * dtFactor);

        if (window.soundController) {
            window.soundController.updateEngine(this.speed / 280, isAccelerating || this.turboTimer > 0 || this.miniTurboTimer > 0);
        }

        // Marcha automática Top Gear 2 (1ª a 6ª según velocidad)
        const newGear = this.speed < 5 ? 1 : Math.max(1, Math.min(6, Math.floor(this.speed / 50) + 1));
        if (newGear > this.currentGear && this.speed > 65 && window.soundController) {
            window.soundController.playGearShift();
        }
        this.currentGear = newGear;

        // 3. COLISIÓN EXACTA CON ITEMS EN PISTA (Latas Red Bull / Vallas)
        const carHalfW = 42 * vm.carScale;
        this.items.forEach((item) => {
            if (!item.hit && item.z >= prevCarZ - 48 && item.z <= currCarZ + 48) {
                const itemHalfW = (item.type === 'speed' ? 26 * 1.35 : 34 * 1.48) * vm.objScaleFactor * vm.scaleCar;
                const hitThreshold = ((carHalfW + itemHalfW) / Math.max(40, vm.rwCar)) * (item.type === 'speed' ? 1.15 : 0.96);
                if (Math.abs(item.x - this.playerX) < hitThreshold) {
                    item.hit = true;
                    if (item.type === 'speed') {
                        this.triggerSpeedBoost();
                    } else {
                        this.triggerOilSkid();
                    }
                }
            }
        });

        // 4. ACTUALIZAR AUTOS RIVALES (Arrancan desde 0 en la parrilla, frenan en horquillas y compiten de verdad)
        const weaveAmp = this.getCurrentTrack().weaveAmp || 0.004;
        const rivalHalfW = 42 * 0.98 * vm.rivalScaleFactor * vm.scaleCar;
        const rivalHitThreshold = (carHalfW + rivalHalfW) / Math.max(40, vm.rwCar);

        this.rivals.forEach((rival) => {
            const rCurve = this.getSegmentCurveInterpolated((rival.z + 350) / this.segmentLength);
            const absRCurve = Math.abs(rCurve);
            const curveFactor = absRCurve > 8.2 ? 0.83 : (absRCurve > 5.5 ? 0.91 : 1.0);
            rival.isBraking = absRCurve > 6.8 && rival.currentSpeedUnits > 10;

            const gapAhead = rival.z - currCarZ;
            const rubberFactor = gapAhead > 4500 ? 0.93 : (gapAhead < -3200 ? 1.07 : 1.0);
            const targetUnits = rival.baseSpeedUnits * curveFactor * rubberFactor;

            rival.currentSpeedUnits += (targetUnits - rival.currentSpeedUnits) * Math.min(1, 0.05 * dtFactor);
            rival.z += rival.currentSpeedUnits * dtFactor;

            // Trazada lateral suave usando el propio avance del rival
            const desiredX = (rival.laneTarget || 0) + Math.sin(rival.z * 0.0009 + rival.id * 1.9) * 0.28;
            rival.x += (desiredX - rival.x) * Math.min(1, (0.025 + weaveAmp) * dtFactor);
            rival.x = Math.max(-0.74, Math.min(0.74, rival.x));

            if (rival.wobble > 0) rival.wobble -= dtFactor;

            // Si bajas el ritmo o te sales, el rival vuelve a superarte
            if (rival.overtaken && rival.z > currCarZ + 95) {
                rival.overtaken = false;
            }

            // Comprobar adelantamiento limpio al superar al rival
            if (!rival.overtaken && currCarZ > rival.z + 30 && this.speed > 40) {
                rival.overtaken = true;
                this.playerRank = Math.max(1, 1 + this.rivals.filter((r) => r.z > currCarZ).length);

                if (window.soundController) {
                    window.soundController.playTurbo();
                }

                this.overtakePopups.push({
                    text: this.playerRank === 1 ? '🏆 ¡1º LUGAR! ¡LÍDER! 🏆' : `¡${this.playerRank}º LUGAR!`,
                    color: this.playerRank === 1 ? '#FFD700' : '#00E5FF',
                    y: this.getH() * 0.35,
                    life: 60
                });

                for (let p = 0; p < 16; p++) {
                    this.particles.push({
                        x: (this.getW() / 2) + (Math.random() - 0.5) * 180,
                        y: this.getH() * 0.65,
                        vx: (Math.random() - 0.5) * 8,
                        vy: (Math.random() - 0.5) * 8,
                        size: 5 + Math.random() * 5,
                        color: ['#FFD700', '#00E5FF', '#FF3B30', '#FFFFFF'][Math.floor(Math.random() * 4)],
                        life: 24
                    });
                }
            }

            // Choque real rueda con rueda / alcance trasero (sin regalar velocidad si estabas detenido)
            if (Math.abs(rival.z - currCarZ) < 108 && Math.abs(rival.x - this.playerX) < rivalHitThreshold) {
                if (this.bumpTimer <= 0) {
                    if (currCarZ <= rival.z) {
                        const rivalKmh = rival.currentSpeedUnits / 0.06122;
                        this.speed = Math.max(0, Math.min(this.speed, rivalKmh * 0.88) - 22);
                    } else {
                        this.speed = Math.max(0, this.speed - 14);
                    }
                    this.turboTimer = 0;
                    this.bumpTimer = 24;
                    if (window.soundController) window.soundController.playOops();
                    this.overtakePopups.push({
                        text: '💥 ¡TOQUE!',
                        color: '#FF5252',
                        y: this.getH() * 0.44,
                        life: 36
                    });
                }
                if (rival.wobble <= 0) {
                    rival.wobble = 24;
                    this.emitSparks(this.getW() / 2 + (rival.x - this.playerX) * vm.rwCar * 0.5, vm.carY - 4, 8, '#FFD700');
                }
                const pushDir = this.playerX <= rival.x ? 1 : -1;
                rival.x = Math.max(-0.82, Math.min(0.82, rival.x + pushDir * 0.034 * dtFactor));
                this.playerX = Math.max(-1.42, Math.min(1.42, this.playerX - pushDir * 0.022 * dtFactor));
            }
        });

        // Actualizar posición real en tiempo real (coincide siempre con el mapa del circuito)
        this.playerRank = 1 + this.rivals.filter((r) => r.z > currCarZ).length;

        // 4.5 PROGRESO DE VUELTAS (3 Vueltas)
        const newLap = Math.min(this.totalLaps, Math.floor(this.playerZ / this.lapLength) + 1);
        if (newLap > this.currentLap && !this.won) {
            this.currentLap = newLap;
            if (window.soundController) {
                window.soundController.playStar();
            }
            this.overtakePopups.push({
                text: this.currentLap === this.totalLaps ? '🔥 ¡ÚLTIMA VUELTA! (3/3) 🏁' : `🏁 ¡VUELTA ${this.currentLap} / ${this.totalLaps}!`,
                color: this.currentLap === this.totalLaps ? '#FF3B30' : '#FFD700',
                y: this.getH() * 0.30,
                life: 70
            });
        }

        // 5. LLEGADA A LA META (Victoria y confeti solo si alcanza el podio 1º-3º)
        if (this.playerZ >= this.trackLength && !this.won) {
            this.won = true;
            const reachedPodium = this.playerRank <= 3;
            if (window.soundController) {
                window.soundController.stopEngine();
                window.soundController.stopRaceMusic16Bit();
                if (reachedPodium) window.soundController.playWin();
                else window.soundController.playOops();
            }
            if (reachedPodium) {
                const cw = this.getW();
                for (let i = 0; i < 90; i++) {
                    this.confetti.push({
                        x: (cw * 0.1) + Math.random() * (cw * 0.8),
                        y: -Math.random() * 200,
                        vx: (Math.random() - 0.5) * 5,
                        vy: 2 + Math.random() * 4,
                        size: 8 + Math.random() * 8,
                        color: ['#D52B1E', '#0039A6', '#FFFFFF', '#FFD700', '#00E5FF'][Math.floor(Math.random() * 5)],
                        rotation: Math.random() * Math.PI
                    });
                }
            } else {
                this.confetti = [];
            }
        }

        // Partículas, chispas, clima y popups
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx * dtFactor;
            p.y += p.vy * dtFactor;
            p.life -= dtFactor;
            if (p.life <= 0) this.particles.splice(i, 1);
        }

        for (let i = this.sparks.length - 1; i >= 0; i--) {
            const sp = this.sparks[i];
            sp.x += sp.vx * dtFactor;
            sp.y += sp.vy * dtFactor;
            sp.vy += 0.45 * dtFactor;
            sp.life -= dtFactor;
            if (sp.life <= 0) this.sparks.splice(i, 1);
        }

        if (this.weatherDrops) {
            this.weatherDrops.forEach((d) => {
                d.y += 0.022 * d.speed * dtFactor;
                d.x -= 0.004 * dtFactor;
                if (d.y > 1) { d.y = 0; d.x = Math.random(); }
                if (d.x < 0) d.x += 1;
            });
        }

        for (let i = this.overtakePopups.length - 1; i >= 0; i--) {
            const pop = this.overtakePopups[i];
            pop.y -= 0.7 * dtFactor;
            pop.life -= dtFactor;
            if (pop.life <= 0) this.overtakePopups.splice(i, 1);
        }
    }

    // Métricas unificadas de pantalla para que el tamaño visual y el hitbox coincidan en iPhone y Desktop
    getViewportMetrics(w, h) {
        const safeW = w || 800;
        const safeH = h || 600;
        const isMobile = safeW < 640;
        const horizonY = safeH * 0.36; // Horizonte más alto: se ven las curvas con mucha más anticipación
        const roadH = Math.max(100, safeH - horizonY);
        const widthFactor = safeW < 600 ? (safeW * 0.86) / 1000.0 : Math.min(safeW, 980) / 1000.0;
        const carY = safeH < 480 ? safeH - 80 : (isMobile ? safeH - 122 : safeH - 102);
        const carScale = isMobile ? Math.max(0.72, Math.min(0.88, (safeW * 0.84) / 450)) : 1.05;
        const objScaleFactor = Math.max(0.64, Math.min(1.0, widthFactor / 0.86));
        const rivalScaleFactor = Math.max(0.78, carScale / 1.05);

        const dzCar = (this.cameraY * 0.3 * roadH) / Math.max(40, carY - horizonY);
        const carZOffset = dzCar - 280.0;
        const scaleCar = 300.0 / dzCar;
        const rwCar = this.worldHalfW * scaleCar * widthFactor;

        return {
            isMobile,
            horizonY,
            roadH,
            widthFactor,
            carY,
            carScale,
            objScaleFactor,
            rivalScaleFactor,
            dzCar,
            carZOffset,
            scaleCar,
            rwCar
        };
    }

    // PROYECCIÓN 3D SEGURA Y CALIBRADA (Adaptada a Desktop y iPhone Portrait)
    project(worldX, worldY, worldZ, cameraX, cameraY, cameraZ, horizonY, w, h) {
        const dz = worldZ - cameraZ;
        if (dz <= 40) return null;

        const scale = 300.0 / dz;
        const roadH = h - horizonY;
        // Pista ancha y proporcional tanto en iPhone como en Desktop
        const widthFactor = w < 600 ? (w * 0.86) / 1000.0 : Math.min(w, 980) / 1000.0;

        const screenY = horizonY + (cameraY - worldY) * scale * (roadH / 1000.0);
        const screenX = (w / 2) + (worldX - cameraX) * scale * widthFactor;
        const halfRoadW = this.worldHalfW * scale * widthFactor;

        return { x: screenX, y: screenY, rw: halfRoadW, scale: scale, widthFactor: widthFactor };
    }

    draw() {
        const ctx = this.ctx;
        const w = this.getW();
        const h = this.getH();
        if (!w || !h) return;

        const track = this.getCurrentTrack();
        ctx.clearRect(0, 0, w, h);

        const horizonY = h * 0.36; // Cámara chase más alta estilo Mario Kart / Horizon Chase

        // 1. CIELO Y CORDILLERA CHILENA DE FONDO
        this.drawSkyAndMountains(ctx, w, h, horizonY, track);

        // Suelo base bajo el horizonte
        ctx.fillStyle = track.groundColor1;
        ctx.fillRect(0, horizonY, w, h - horizonY);

        // 2. CALCULAR SEGMENTOS DE CARRETERA 3D (Suavizados y con look-ahead hacia la curva)
        const cameraZ = this.playerZ - 280;
        const cameraY = this.cameraY + this.getRoadHill(this.playerZ);
        const camOffsetX = ((this.camX || 0) * this.worldHalfW) + ((this.camCurveLook || 0) * 44);

        const isLowPerf = (typeof window !== 'undefined' && window.GAME_PERF_LOW);
        const drawDistance = isLowPerf ? 60 : 82;
        const baseSeg = Math.floor(cameraZ / this.segmentLength);

        const projectedSegments = [];
        const firstAheadSeg = Math.floor(this.playerZ / this.segmentLength) + 1;
        const playerPercent = (this.playerZ % this.segmentLength) / this.segmentLength;
        const curveMult = 1.24; // Curvas más largas y fluidas (sin quiebres bruscos)
        const firstCurve = this.getSegmentCurveInterpolated(firstAheadSeg) * curveMult;

        let curveX = 0;
        let dx = -(firstCurve * playerPercent);
        let maxY = h;

        for (let n = 1; n <= drawDistance; n++) {
            const segIndex = baseSeg + n;
            const segZ = segIndex * this.segmentLength;
            const segY = this.getRoadHill(segZ);

            // Curvatura suavizada interpolada (cero saltos entre segmentos)
            if (segZ > this.playerZ) {
                dx += this.getSegmentCurveInterpolated(segIndex) * curveMult;
                curveX += dx;
            }

            const proj = this.project(curveX, segY, segZ, camOffsetX, cameraY, cameraZ, horizonY, w, h);
            if (!proj) continue;

            // Bandas amplias cada 2 segmentos (evita efecto estroboscópico/parpadeo en curvas)
            const isAlt = (Math.floor(segIndex / 2) % 2) === 0;
            const clipY = maxY;
            const visible = proj.y < maxY;
            if (visible) {
                maxY = Math.max(horizonY, proj.y);
            }

            projectedSegments.push({
                n: n,
                segIndex: segIndex,
                segZ: segZ,
                curveX: curveX,
                proj: proj,
                isAlt: isAlt,
                clipY: clipY,
                visible: visible
            });
        }

        // 3. DIBUJAR CARRETERA DE ATRÁS HACIA ADELANTE (Con recorte en el horizonte)
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, horizonY, w, h - horizonY);
        ctx.clip();

        for (let i = projectedSegments.length - 1; i >= 1; i--) {
            const s1 = projectedSegments[i - 1]; // Más cercano al jugador (abajo)
            const s2 = projectedSegments[i];     // Más lejano (arriba)

            if (!s2.visible && !s1.visible) continue;
            if (s2.proj.y >= s1.proj.y) continue;

            const p1 = s1.proj;
            const p2 = s2.proj;

            // Franja alternada de pasto/arena en el paisaje
            ctx.fillStyle = s1.isAlt ? track.groundColor1 : track.groundColor2;
            ctx.fillRect(0, p2.y, w, p1.y - p2.y + 1);

            // Pianos / Kerbs F1 a ambos lados
            const kerbW1 = p1.rw * 0.14;
            const kerbW2 = p2.rw * 0.14;
            ctx.fillStyle = s1.isAlt ? track.kerbColor1 : track.kerbColor2;

            // Kerb izquierdo
            this.drawTrapezoid(ctx, p1.x - p1.rw - kerbW1, p1.y, p1.x - p1.rw, p1.y, p2.x - p2.rw - kerbW2, p2.y, p2.x - p2.rw, p2.y);
            // Kerb derecho
            this.drawTrapezoid(ctx, p1.x + p1.rw, p1.y, p1.x + p1.rw + kerbW1, p1.y, p2.x + p2.rw, p2.y, p2.x + p2.rw + kerbW2, p2.y);

            // Asfalto de la pista
            ctx.fillStyle = s1.isAlt ? track.asphaltColor1 : track.asphaltColor2;
            this.drawTrapezoid(ctx, p1.x - p1.rw, p1.y, p1.x + p1.rw, p1.y, p2.x - p2.rw, p2.y, p2.x + p2.rw, p2.y);

            // Líneas blancas de los 3 carriles
            if (s1.isAlt) {
                ctx.fillStyle = '#FFFFFF';
                const lw1 = p1.rw * 0.03;
                const lw2 = p2.rw * 0.03;
                [-0.33, 0.33].forEach(lanePos => {
                    const lx1 = p1.x + p1.rw * lanePos;
                    const lx2 = p2.x + p2.rw * lanePos;
                    this.drawTrapezoid(ctx, lx1 - lw1, p1.y, lx1 + lw1, p1.y, lx2 - lw2, p2.y, lx2 + lw2, p2.y);
                });
            }

            // Línea de Largada / Vuelta / Meta Cuadriculada en 3D
            for (let lap = 0; lap <= this.totalLaps; lap++) {
                const lapZ = lap * this.lapLength;
                if (s1.segZ <= lapZ && s2.segZ >= lapZ) {
                    this.drawCheckeredFinish3D(ctx, p1.x, p1.y, p1.rw, p2.x, p2.y, p2.rw);
                }
            }
        }
        ctx.restore();

        // 4. DIBUJAR OBJETOS INTERPOLADOS CON FLUIDEZ 60/120 FPS (De atrás hacia adelante)
        const lerp = (a, b, t) => a + (b - a) * t;
        const behindRivals = [];
        const vm = this.getViewportMetrics(w, h);

        for (let i = projectedSegments.length - 2; i >= 0; i--) {
            const s1 = projectedSegments[i];
            const s2 = projectedSegments[i + 1];
            const segMinZ = s1.segZ;
            const segMaxZ = s2.segZ;
            const maxClipY = Math.max(s1.clipY, s2.clipY);

            const interpAtZ = (z) => {
                const t = Math.max(0, Math.min(1, (z - segMinZ) / this.segmentLength));
                return {
                    x: lerp(s1.proj.x, s2.proj.x, t),
                    y: lerp(s1.proj.y, s2.proj.y, t),
                    rw: lerp(s1.proj.rw, s2.proj.rw, t),
                    scale: lerp(s1.proj.scale, s2.proj.scale, t)
                };
            };

            // Paisaje chileno, señales de curva Top Gear 2 y carteles laterales (O(1) por segmento)
            const segProps = this.propsBySeg ? this.propsBySeg.get(s1.segIndex) : null;
            if (segProps) {
                for (let k = 0; k < segProps.length; k++) {
                    const prop = segProps[k];
                    const p = interpAtZ(prop.z);
                    if (p.scale >= 0.08 && p.y <= maxClipY + 20 && p.y >= horizonY) {
                        this.drawChileanProp(ctx, p.x + prop.x * p.rw, p.y, prop.type, p.scale * vm.objScaleFactor, prop.label);
                    }
                }
            }

            // Items en pista (Latas Red Bull / Vallas New Jersey) escalados proporcionalmente al ancho de pista
            const segItems = this.itemsBySeg ? this.itemsBySeg.get(s1.segIndex) : null;
            if (segItems) {
                for (let k = 0; k < segItems.length; k++) {
                    const item = segItems[k];
                    if (item.hit) continue;
                    const p = interpAtZ(item.z);
                    if (p.y <= maxClipY + 20 && p.y >= horizonY) {
                        const ix = p.x + item.x * p.rw;
                        const itemScale = p.scale * vm.objScaleFactor;
                        if (item.type === 'speed') {
                            this.drawSpeedPad3D(ctx, ix, p.y, itemScale);
                        } else {
                            this.drawOilPuddle3D(ctx, ix, p.y, itemScale);
                        }
                    }
                }
            }

            // Autos Rivales de F1 (Interpolados cuadro a cuadro, mismo porte que el jugador)
            const playerCarY = vm.carY;
            this.rivals.forEach((rival) => {
                if (rival.z >= segMinZ && rival.z < segMaxZ) {
                    const p = interpAtZ(rival.z);
                    const rx = p.x + rival.x * p.rw;
                    const ry = p.y;
                    const carScale = p.scale * 0.98 * vm.rivalScaleFactor;
                    const tilt = rival.wobble > 0 ? Math.sin(rival.wobble * 0.45) * 0.35 : 0;
                    const rivalGas = rival.currentSpeedUnits > 1 && !rival.isBraking;
                    const rivalBrake = Boolean(rival.isBraking);

                    if (ry >= playerCarY) {
                        if (ry <= h + 70 && ry >= horizonY) {
                            behindRivals.push({ rival, rx, ry, carScale, tilt, rivalGas, rivalBrake });
                        }
                    } else if (ry <= maxClipY + 20 && ry >= horizonY) {
                        drawF1CarRearView(
                            ctx,
                            rx,
                            ry - 12 * carScale,
                            carScale,
                            rival.color,
                            rival.number,
                            rival.rider,
                            tilt,
                            false,
                            false,
                            null,
                            rivalGas,
                            rivalBrake
                        );
                    }
                }
            });
        }

        // 5. AUTO DE F1 DEL JUGADOR EN PRIMER PLANO
        this.drawPlayerF1Car(ctx, w, h, horizonY);

        // Rivales que acaban de ser adelantados salen suavemente por detrás del jugador
        behindRivals.forEach((b) => {
            drawF1CarRearView(
                ctx,
                b.rx,
                b.ry - 12 * b.carScale,
                b.carScale,
                b.rival.color,
                b.rival.number,
                b.rival.rider,
                b.tilt,
                false,
                false,
                null,
                b.rivalGas,
                b.rivalBrake
            );
        });

        // 6. LÍNEAS DE VELOCIDAD DINÁMICAS (Sutiles en crucero F1, intensas en Red Bull Turbo)
        if (this.turboTimer > 0 || this.speed > 215) {
            this.drawSpeedLines(ctx, w, h, this.turboTimer > 0);
        }

        // 6.5 CLIMA TOP GEAR 2 (Agrupado en un único path para evitar múltiples draw calls)
        if (this.weatherDrops && !this.won) {
            if (track.weather === 'snow' && this.currentLap >= 2) {
                ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
                ctx.beginPath();
                for (let d = 0; d < this.weatherDrops.length; d++) {
                    const drop = this.weatherDrops[d];
                    const sx = drop.x * w;
                    const sy = drop.y * h;
                    ctx.moveTo(sx + 2.5, sy);
                    ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
                }
                ctx.fill();
            } else if (track.weather === 'rain' && this.currentLap >= 2) {
                ctx.strokeStyle = 'rgba(180, 235, 255, 0.42)';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                for (let d = 0; d < this.weatherDrops.length; d++) {
                    const drop = this.weatherDrops[d];
                    const rx = drop.x * w;
                    const ry = drop.y * h;
                    ctx.moveTo(rx, ry);
                    ctx.lineTo(rx - 5, ry + 14);
                }
                ctx.stroke();
            }
        }

        // 7. PARTÍCULAS, CHISPAS TOP GEAR 2 Y POPUPS
        this.particles.forEach((p) => {
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
        });

        this.sparks.forEach((sp) => {
            ctx.fillStyle = sp.color;
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, 3, 0, Math.PI * 2);
            ctx.fill();
        });

        this.overtakePopups.forEach((pop) => {
            ctx.save();
            ctx.font = 'italic 900 34px "Exo 2", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = pop.color;
            ctx.strokeStyle = '#000000';
            ctx.lineWidth = 5;
            ctx.strokeText(pop.text, w / 2, pop.y);
            ctx.fillText(pop.text, w / 2, pop.y);
            ctx.restore();
        });

        // 8. HUD (Barra de progreso, Posición, Velocímetro)
        this.drawHUD(ctx, w, h);

        // 9. SEMÁFORO DE LARGADA
        if (this.startCountdown > 0) {
            this.drawStartLights(ctx, w, h);
        }

        // 10. PANTALLA DE PODIO / VICTORIA
        if (this.won) {
            this.drawPodiumScreen(ctx, w, h);
        }
    }

    drawTrapezoid(ctx, x1, y1, x2, y1_b, x3, y2, x4, y2_b) {
        ctx.beginPath();
        ctx.moveTo(x1, y1 + 0.25);
        ctx.lineTo(x2, y1_b + 0.25);
        ctx.lineTo(x4, y2_b - 0.25);
        ctx.lineTo(x3, y2 - 0.25);
        ctx.closePath();
        ctx.fill();
    }

    drawCheckeredFinish3D(ctx, x1, y1, rw1, x2, y2, rw2) {
        const sq = 8;
        for (let i = 0; i < sq; i++) {
            const isBlack = (i % 2) === 0;
            ctx.fillStyle = isBlack ? '#111111' : '#FFFFFF';
            const f1 = (i / sq) * 2 - 1;
            const f2 = ((i + 1) / sq) * 2 - 1;
            this.drawTrapezoid(ctx, x1 + rw1 * f1, y1, x1 + rw1 * f2, y1, x2 + rw2 * f1, y2, x2 + rw2 * f2, y2);
        }
    }

    drawSkyAndMountains(ctx, w, h, horizonY, track) {
        // Cielo dinámico estilo Top Gear 2: Atardecer en Atacama/Temuco V3 y Noche estrellada en Patagonia
        let skyTop = track.skyTop;
        let skyBottom = track.skyBottom;
        const isNight = track.weather === 'night';
        const isSunset = (track.weather === 'sunset' || track.weather === 'city') && this.currentLap >= 3;
        if (isSunset) {
            skyTop = '#6A1B9A';
            skyBottom = '#FF8A65';
        } else if (isNight) {
            skyTop = '#071128';
            skyBottom = '#1C3B70';
        }

        if (!this._skyGradCache ||
            this._skyGradCache.w !== w ||
            this._skyGradCache.h !== horizonY ||
            this._skyGradCache.top !== skyTop ||
            this._skyGradCache.bot !== skyBottom) {
            const grad = ctx.createLinearGradient(0, 0, 0, horizonY);
            grad.addColorStop(0, skyTop);
            grad.addColorStop(1, skyBottom);
            this._skyGradCache = { w, h: horizonY, top: skyTop, bot: skyBottom, grad };
        }
        ctx.fillStyle = this._skyGradCache.grad;
        ctx.fillRect(0, 0, w, horizonY);

        const skyShift = this.skyOffset || 0;

        // Estrellas nocturnas fijas en Patagonia (Noche austral estilo Top Gear 2)
        if (isNight) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
            for (let s = 0; s < 26; s++) {
                const sx = ((((s * 97 + 40) - skyShift * 0.15) % w) + w) % w;
                const sy = ((s * 53) % Math.max(40, horizonY - 45)) + 12;
                ctx.fillRect(sx, sy, (s % 3 === 0) ? 2.5 : 1.5, (s % 3 === 0) ? 2.5 : 1.5);
            }
        }

        // Sol brillante (o Luna austral en Patagonia) desplazándose suavemente sin cortes
        const sunX = w * 0.76 - Math.sin(skyShift * 0.0018) * (w * 0.24);
        ctx.fillStyle = isNight ? '#E3F2FD' : (isSunset ? '#FFAB40' : '#FFF9A6');
        ctx.beginPath();
        ctx.arc(sunX, horizonY * 0.34, isNight ? 26 : 34, 0, Math.PI * 2);
        ctx.fill();

        // Nubes suaves rígidas en paralaje lento
        const cloudTileW = 720;
        const cloudShift = ((skyShift * 0.35) % cloudTileW + cloudTileW) % cloudTileW;
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, w, horizonY + 1);
        ctx.clip();
        ctx.translate(-cloudShift, 0);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.40)';
        const cloudCount = Math.ceil((w + cloudTileW) / cloudTileW) + 1;
        for (let rep = 0; rep < cloudCount; rep++) {
            const bx = rep * cloudTileW;
            [[110, 0.27, 30], [360, 0.19, 24], [590, 0.31, 28]].forEach(([cx, cyf, cr]) => {
                const cy = horizonY * cyf;
                ctx.beginPath();
                ctx.arc(bx + cx, cy, cr, 0, Math.PI * 2);
                ctx.arc(bx + cx + cr * 0.75, cy + 4, cr * 0.72, 0, Math.PI * 2);
                ctx.arc(bx + cx - cr * 0.75, cy + 5, cr * 0.68, 0, Math.PI * 2);
                ctx.fill();
            });
        }
        ctx.restore();

        // Cordillera chilena poligonal rígida (cimas fijas sin "baile" ni vértices flotantes)
        const tileW = 800;
        const shift = ((skyShift % tileW) + tileW) % tileW;
        const reps = Math.ceil((w + tileW) / tileW) + 1;
        // Perfil cerrado y continuo de 0 a 800 (misma altura 22 en x=0 y x=800)
        const profile = [
            [0, 22], [75, 72], [140, 34], [235, 96], [330, 28],
            [420, 68], [500, 32], [605, 88], [710, 42], [800, 22]
        ];
        const snowLineH = 54;

        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, w, horizonY + 1);
        ctx.clip();
        ctx.translate(-shift, 0);

        // Construir silueta rígida de todas las repeticiones de la cordillera
        ctx.beginPath();
        ctx.moveTo(0, horizonY);
        for (let rep = 0; rep < reps; rep++) {
            const ox = rep * tileW;
            profile.forEach(([px, py]) => {
                ctx.lineTo(ox + px, horizonY - py);
            });
        }
        ctx.lineTo(reps * tileW, horizonY);
        ctx.closePath();

        ctx.fillStyle = track.mountainColor;
        ctx.fill();

        // Recortar estrictamente DENTRO de la cordillera para dibujar nieve limpia solo en las cumbres
        ctx.clip();
        ctx.fillStyle = track.mountainPeak;
        ctx.fillRect(0, 0, reps * tileW, horizonY - snowLineH);

        ctx.restore();
    }

    // POTENCIADOR DE VELOCIDAD: LATA DE RED BULL FLOTANDO EN LA PISTA
    drawSpeedPad3D(ctx, x, y, scale) {
        ctx.save();
        ctx.translate(x, y);
        const canScale = scale * 1.35;
        ctx.scale(canScale, canScale);

        const bob = Math.sin(Date.now() * 0.008) * 5;

        // Sombra brillante energética en el asfalto
        ctx.fillStyle = 'rgba(0, 229, 255, 0.35)';
        ctx.beginPath();
        ctx.ellipse(0, 2, 24, 9, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.translate(0, -28 + bob);
        ctx.rotate(Math.sin(Date.now() * 0.004) * 0.08);

        // Cuerpo cilíndrico de la lata
        const canW = 28;
        const canH = 50;
        const halfW = canW / 2;
        const halfH = canH / 2;

        // Resplandor translúcido detrás de la lata (sin shadowBlur para móviles)
        ctx.fillStyle = 'rgba(0, 229, 255, 0.25)';
        ctx.beginPath();
        ctx.ellipse(0, 0, halfW + 5, halfH + 5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Cuadros icónicos Azul Rey (#0B3B8C) y Plata (#E6EAEE) de Red Bull
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(-halfW, -halfH, canW, canH, 5);
        ctx.clip();

        // Fondo Plata Metálico
        ctx.fillStyle = '#E6EAEE';
        ctx.fillRect(-halfW, -halfH, canW, canH);

        // Cuadrantes Azul Rey
        ctx.fillStyle = '#0B3B8C';
        ctx.fillRect(-halfW, -halfH, halfW, halfH);     // Arriba Izquierda
        ctx.fillRect(0, 0, halfW, halfH);               // Abajo Derecha

        // Brillo vertical ligero en la lata
        ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
        ctx.fillRect(-halfW + 3, -halfH, 7, canH);

        ctx.restore();

        // Borde metálico superior e inferior de la lata
        ctx.fillStyle = '#B0BEC5';
        ctx.beginPath();
        ctx.ellipse(0, -halfH + 1, halfW - 1, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#78909C';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = '#90A4AE';
        ctx.beginPath();
        ctx.ellipse(0, halfH - 1, halfW - 1, 3.5, 0, 0, Math.PI);
        ctx.fill();

        // Anilla superior de la lata
        ctx.strokeStyle = '#546E7A';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(2, -halfH + 1, 4, 1.5, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Sol amarillo central y los 2 Toros Rojos enfrentados
        ctx.fillStyle = '#FFD700';
        ctx.beginPath();
        ctx.arc(0, 1, 7.5, 0, Math.PI * 2);
        ctx.fill();

        // Toro Rojo Izquierdo y Derecho (silueta deportiva estilizada)
        ctx.fillStyle = '#E10600';
        // Toro Izq
        ctx.beginPath();
        ctx.moveTo(-11, 2);
        ctx.lineTo(-4, -2);
        ctx.lineTo(-1, 1);
        ctx.lineTo(-6, 5);
        ctx.closePath();
        ctx.fill();
        // Toro Der
        ctx.beginPath();
        ctx.moveTo(11, 2);
        ctx.lineTo(4, -2);
        ctx.lineTo(1, 1);
        ctx.lineTo(6, 5);
        ctx.closePath();
        ctx.fill();

        // Franja roja superior de texto "Red Bull"
        ctx.fillStyle = '#E10600';
        ctx.font = '900 6.5px "Exo 2", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('RED BULL', 0, -13);

        ctx.restore();
    }

    // VALLA DE SEGURIDAD VIAL NARANJA (Estilo New Jersey con flechas reflectantes)
    drawOilPuddle3D(ctx, x, y, scale) {
        ctx.save();
        ctx.translate(x, y);
        const s = scale * 1.48;
        ctx.scale(s, s);

        // Sombra en el asfalto
        ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
        ctx.beginPath();
        ctx.ellipse(3, 3, 42, 9, 0, 0, Math.PI * 2);
        ctx.fill();

        // Dos orejas / pestañas superiores de encastre (como en la foto)
        ctx.fillStyle = '#E64A00';
        ctx.beginPath();
        ctx.moveTo(-29, -40); ctx.lineTo(-27, -50); ctx.lineTo(-17, -50); ctx.lineTo(-13, -40);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(13, -40); ctx.lineTo(17, -50); ctx.lineTo(27, -50); ctx.lineTo(29, -40);
        ctx.closePath();
        ctx.fill();

        // Lateral 3D derecho para dar volumen
        ctx.fillStyle = '#CC4400';
        ctx.beginPath();
        ctx.moveTo(30, -40);
        ctx.lineTo(36, -37);
        ctx.lineTo(42, -2);
        ctx.lineTo(36, 2);
        ctx.closePath();
        ctx.fill();

        // Cuerpo principal trapezoidal de la valla naranja (sólido + reflejo ligero)
        ctx.fillStyle = '#FF5A00';
        ctx.beginPath();
        ctx.moveTo(-30, -40);
        ctx.lineTo(30, -40);
        ctx.lineTo(36, 0);
        // Patitas inferiores con huecos
        ctx.lineTo(20, 0); ctx.lineTo(18, -5); ctx.lineTo(6, -5); ctx.lineTo(4, 0);
        ctx.lineTo(-4, 0); ctx.lineTo(-6, -5); ctx.lineTo(-18, -5); ctx.lineTo(-20, 0);
        ctx.lineTo(-36, 0);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.beginPath();
        ctx.moveTo(-26, -38);
        ctx.lineTo(0, -38);
        ctx.lineTo(-4, -8);
        ctx.lineTo(-30, -8);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = '#B23800';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Franja reflectante blanca horizontal superior
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.roundRect(-27, -35, 54, 4.5, 1.5);
        ctx.fill();

        // Dos flechas reflectantes blancas (>>) en el frente de la valla
        ctx.fillStyle = '#FFFFFF';
        [-12, 8].forEach((cx) => {
            ctx.beginPath();
            ctx.moveTo(cx - 8, -26);
            ctx.lineTo(cx + 6, -15);
            ctx.lineTo(cx - 8, -5);
            ctx.lineTo(cx - 1, -15);
            ctx.closePath();
            ctx.fill();
        });

        ctx.restore();
    }

    drawChileanProp(ctx, x, y, type, scale, label = '') {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(scale * 1.65, scale * 1.65);

        if (type === 'chevron_right' || type === 'chevron_left') {
            // Señal de curva retro estilo Top Gear 2 (flecha amarilla/negra sobre poste)
            ctx.fillStyle = '#424242';
            ctx.fillRect(-3, -24, 6, 30);
            ctx.fillStyle = '#FFD600';
            ctx.strokeStyle = '#111111';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(-22, -52, 44, 30, 4);
            ctx.fill();
            ctx.stroke();

            const dir = type === 'chevron_right' ? 1 : -1;
            ctx.fillStyle = '#111111';
            [-9, 6].forEach((ox) => {
                ctx.beginPath();
                ctx.moveTo(ox - 5 * dir, -46);
                ctx.lineTo(ox + 6 * dir, -37);
                ctx.lineTo(ox - 5 * dir, -28);
                ctx.lineTo(ox - 1 * dir, -37);
                ctx.closePath();
                ctx.fill();
            });
        } else if (type === 'billboard') {
            // Cartel publicitario / calle real de Temuco al costado de la pista
            ctx.fillStyle = '#37474F';
            ctx.fillRect(-28, -22, 5, 28);
            ctx.fillRect(23, -22, 5, 28);
            ctx.fillStyle = '#111827';
            ctx.strokeStyle = '#00E5FF';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.roundRect(-40, -54, 80, 34, 4);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#FFD700';
            ctx.font = 'italic 900 8.5px "Exo 2", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(label || 'CHILE F1', 0, -34, 72);
        } else if (type === 'building') {
            // Edificio urbano del sur de Chile con ventanas iluminadas
            ctx.fillStyle = '#37474F';
            ctx.beginPath();
            ctx.roundRect(-22, -64, 44, 64, 3);
            ctx.fill();
            ctx.fillStyle = '#546E7A';
            ctx.fillRect(-24, -67, 48, 5);
            ctx.fillStyle = '#FFE082';
            for (let row = -56; row <= -16; row += 12) {
                for (let col = -15; col <= 9; col += 12) {
                    ctx.fillRect(col, row, 7, 7);
                }
            }
        } else if (type === 'streetlamp') {
            // Luminaria urbana brillante estilo circuito callejero
            ctx.fillStyle = '#78909C';
            ctx.fillRect(-2.5, -54, 5, 54);
            ctx.fillRect(-2.5, -54, 15, 4);
            ctx.fillStyle = '#FFF59D';
            ctx.beginPath();
            ctx.ellipse(10, -49, 6, 3.5, 0, 0, Math.PI * 2);
            ctx.fill();
        } else if (type === 'cactus') {
            ctx.fillStyle = '#2E7D32';
            ctx.beginPath();
            ctx.roundRect(-8, -50, 16, 50, 6);
            ctx.roundRect(-24, -32, 18, 8, 4);
            ctx.roundRect(-24, -44, 8, 16, 4);
            ctx.roundRect(6, -24, 18, 8, 4);
            ctx.roundRect(16, -38, 8, 18, 4);
            ctx.fill();
        } else if (type === 'llama') {
            ctx.fillStyle = '#FFF8E7';
            ctx.beginPath();
            ctx.roundRect(-16, -20, 32, 20, 8);
            ctx.roundRect(8, -42, 10, 24, 5);
            ctx.arc(14, -44, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#E0D6C3';
            ctx.fillRect(-12, 0, 5, 14);
            ctx.fillRect(8, 0, 5, 14);
            ctx.fillStyle = '#D50000';
            ctx.fillRect(9, -30, 9, 4);
        } else if (type === 'flamingo') {
            ctx.fillStyle = '#FF4081';
            ctx.beginPath();
            ctx.ellipse(0, -18, 14, 9, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#FF4081';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(8, -20);
            ctx.quadraticCurveTo(16, -34, 12, -44);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(12, -44, 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#FF80AB';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(-2, -9); ctx.lineTo(-2, 12);
            ctx.moveTo(4, -9); ctx.lineTo(4, 12);
            ctx.stroke();
        } else if (type === 'araucaria') {
            ctx.fillStyle = '#4E342E';
            ctx.fillRect(-6, -30, 12, 50);
            ctx.fillStyle = '#1B5E20';
            ctx.beginPath();
            ctx.arc(0, -42, 28, Math.PI, 0);
            ctx.lineTo(0, -26);
            ctx.closePath();
            ctx.fill();
        } else if (type === 'snowtree') {
            ctx.fillStyle = '#3E2723';
            ctx.fillRect(-4, -6, 8, 20);
            ctx.fillStyle = '#263238';
            ctx.beginPath();
            ctx.moveTo(0, -48); ctx.lineTo(24, 0); ctx.lineTo(-24, 0);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.moveTo(0, -48); ctx.lineTo(12, -24); ctx.lineTo(-12, -24);
            ctx.closePath();
            ctx.fill();
        } else if (type === 'penguin') {
            ctx.fillStyle = '#111';
            ctx.beginPath();
            ctx.ellipse(0, -12, 11, 18, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#FFF';
            ctx.beginPath();
            ctx.ellipse(2, -10, 6, 12, 0, 0, Math.PI * 2);
            ctx.fill();
            this.drawMiniFlag(ctx, 12, -24);
        } else if (type === 'iceberg') {
            ctx.fillStyle = '#81D4FA';
            ctx.beginPath();
            ctx.moveTo(-20, 10); ctx.lineTo(-8, -32); ctx.lineTo(8, -26); ctx.lineTo(20, 10);
            ctx.closePath();
            ctx.fill();
        } else {
            ctx.fillStyle = '#78909C';
            ctx.beginPath();
            ctx.moveTo(-18, 10); ctx.lineTo(0, -24); ctx.lineTo(18, 10);
            ctx.closePath();
            ctx.fill();
        }

        ctx.restore();
    }

    drawMiniFlag(ctx, x, y) {
        ctx.save();
        ctx.translate(x, y);
        ctx.strokeStyle = '#8D6E63';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 0); ctx.lineTo(0, 18);
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF'; ctx.fillRect(1, 0, 16, 5);
        ctx.fillStyle = '#D52B1E'; ctx.fillRect(1, 5, 16, 5);
        ctx.fillStyle = '#0039A6'; ctx.fillRect(1, 0, 6, 5);
        ctx.restore();
    }

    drawPlayerF1Car(ctx, w, h, horizonY) {
        const vm = this.getViewportMetrics(w, h);
        const cameraZ = this.playerZ - 280;
        const playerCarZ = this.playerZ + vm.carZOffset;
        const cameraY = this.cameraY + this.getRoadHill(this.playerZ);
        const camOffsetX = ((this.camX || 0) * this.worldHalfW) + ((this.camCurveLook || 0) * 44);
        const playerWorldX = this.playerX * this.worldHalfW;

        // Proyectar exactamente en la profundidad visual playerCarZ y mantener el auto visible entre los controles táctiles
        const proj = this.project(playerWorldX, this.getRoadHill(this.playerZ), playerCarZ, camOffsetX, cameraY, cameraZ, horizonY, w, h);
        const rawCarX = proj ? proj.x : w / 2;
        const safeMinX = w * 0.28;
        const safeMaxX = w * 0.72;
        const carX = Math.max(safeMinX, Math.min(safeMaxX, rawCarX));
        const rumbleY = (!this.won && this.speed > 15)
            ? (this.offRoad ? (Math.random() - 0.5) * 2.8 : (this.onKerb ? (Math.random() - 0.5) * 1.2 : 0))
            : 0;
        const carY = vm.carY + rumbleY;
        const carScale = vm.carScale;

        const hasTurbo = this.turboTimer > 0 || this.miniTurboTimer > 0;
        const isSkidding = this.skidTimer > 0;
        const isBraking = Boolean(this.keys && this.keys.brake) && !this.won;
        const isAccelerating = Boolean(this.keys && this.keys.gas) && !isBraking && !this.won;
        const teamId = GAME_CONFIG.selectedTeam || 'ferrari';
        const teamNum = GAME_CONFIG.teams && GAME_CONFIG.teams[teamId] ? GAME_CONFIG.teams[teamId].number : 1;
        const visualTilt = Math.max(-1.25, Math.min(1.25, this.tilt * 1.15));

        drawF1CarRearView(
            ctx,
            carX,
            carY,
            carScale,
            GAME_CONFIG.selectedColor,
            teamNum,
            GAME_CONFIG.selectedRider,
            visualTilt,
            hasTurbo,
            isSkidding,
            teamId,
            isAccelerating,
            isBraking
        );
    }

    drawSpeedLines(ctx, w, h, isTurbo = false) {
        // Ráfagas radiales agrupadas en un solo trazo (sin gradientes ni múltiples draw calls)
        const vx = w / 2;
        const vy = h * 0.40;
        const maxR = Math.hypot(w * 0.65, h * 0.65);
        const low = (typeof window !== 'undefined' && window.GAME_PERF_LOW);
        const count = isTurbo ? (low ? 10 : 16) : (low ? 4 : 6);

        ctx.save();
        ctx.lineCap = 'round';
        ctx.strokeStyle = isTurbo ? 'rgba(0, 229, 255, 0.45)' : 'rgba(255, 255, 255, 0.22)';
        ctx.lineWidth = isTurbo ? 2.6 : 1.5;
        ctx.beginPath();
        for (let i = 0; i < count; i++) {
            const isLeft = (i % 2) === 0;
            const spread = (Math.random() - 0.35) * 1.15;
            const angle = isLeft ? (Math.PI - spread) : spread;
            const rInner = Math.min(w, h) * (isTurbo ? 0.34 : 0.42) + Math.random() * (maxR * 0.28);
            const streakLen = isTurbo ? (55 + Math.random() * 80) : (28 + Math.random() * 42);
            const rOuter = rInner + streakLen;

            ctx.moveTo(vx + Math.cos(angle) * rInner, vy + Math.sin(angle) * rInner);
            ctx.lineTo(vx + Math.cos(angle) * rOuter, vy + Math.sin(angle) * rOuter);
        }
        ctx.stroke();
        ctx.restore();
    }

    drawStartLights(ctx, w, h) {
        const isCompact = h < 440;
        const sw = isCompact ? 236 : 276;
        const sh = isCompact ? 76 : 92;
        const sx = (w - sw) / 2;
        const sy = (w < 640 ? 148 : 124);

        ctx.fillStyle = 'rgba(16, 18, 24, 0.92)';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.roundRect(sx, sy, sw, sh, 18);
        ctx.fill();
        ctx.stroke();

        const lightsLit = this.startCountdown > 80 ? 1 : (this.startCountdown > 50 ? 2 : (this.startCountdown > 20 ? 3 : 0));
        const isGreen = this.startCountdown <= 20;
        const step = isCompact ? 72 : 86;
        const r = isCompact ? 19 : 23;

        for (let i = 0; i < 3; i++) {
            const lx = sx + (sw - step * 2) / 2 + i * step;
            const ly = sy + (isCompact ? 31 : 38);
            const active = isGreen || (i < lightsLit);

            if (active) {
                ctx.fillStyle = isGreen ? 'rgba(0, 230, 118, 0.30)' : 'rgba(255, 23, 68, 0.30)';
                ctx.beginPath();
                ctx.arc(lx, ly, r + 6, 0, Math.PI * 2);
                ctx.fill();
            }

            ctx.fillStyle = isGreen ? (active ? '#00E676' : '#1B5E20') : (active ? '#FF1744' : '#550000');
            ctx.beginPath();
            ctx.arc(lx, ly, r, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.fillStyle = isGreen ? '#00E676' : '#FFE082';
        ctx.font = isCompact ? 'italic 900 11.5px "Exo 2", sans-serif' : 'italic 900 13px "Exo 2", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(isGreen ? '🟢 ¡LARGADA! ¡ACELERA!' : '🟢 PREPARA EL ACELERADOR', w / 2, sy + sh - (isCompact ? 9 : 11));
    }

    drawHUD(ctx, w, h) {
        const track = this.getCurrentTrack();
        const isMobile = w < 640;
        const isPodium = this.playerRank <= 3;

        // BARRA DE PROGRESO (En móvil va debajo de los botones HTML del top bar; en desktop va centrada arriba)
        const barW = isMobile ? Math.max(180, w - 56) : Math.min(380, w - 340);
        const barX = (w - barW) / 2;
        const barY = isMobile ? 74 : 34;
        const barH = isMobile ? 18 : 22;

        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 4;
        ctx.font = isMobile ? 'italic 900 13px "Exo 2", sans-serif' : 'italic 900 16px "Exo 2", sans-serif';
        ctx.textAlign = 'center';
        const diffTag = track.difficultyLabel ? ` • ${track.difficultyLabel.toUpperCase()}` : '';
        ctx.strokeText(`🇨🇱 PISTA ${this.currentTrackIndex + 1}: ${track.name.toUpperCase()}${diffTag}`, w / 2, barY - 6, w - 30);
        ctx.fillText(`🇨🇱 PISTA ${this.currentTrackIndex + 1}: ${track.name.toUpperCase()}${diffTag}`, w / 2, barY - 6, w - 30);

        ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(barX, barY, barW, barH, barH / 2);
        ctx.fill();
        ctx.stroke();

        const progress = Math.min(1, Math.max(0, this.playerZ / this.trackLength));
        if (progress > 0.02) {
            if (!this._progGradCache ||
                this._progGradCache.x !== barX ||
                this._progGradCache.w !== barW) {
                const progGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
                progGrad.addColorStop(0, '#00E5FF');
                progGrad.addColorStop(0.7, '#FFD700');
                progGrad.addColorStop(1, '#00E676');
                this._progGradCache = { x: barX, w: barW, grad: progGrad };
            }

            ctx.fillStyle = this._progGradCache.grad;
            ctx.beginPath();
            ctx.roundRect(barX + 2, barY + 2, (barW - 4) * progress, barH - 4, (barH - 4) / 2);
            ctx.fill();
        }

        // Marcas divisorias de las 3 vueltas en la barra de progreso
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.lineWidth = 2;
        [1 / 3, 2 / 3].forEach((f) => {
            const lx = barX + barW * f;
            ctx.beginPath();
            ctx.moveTo(lx, barY + 2);
            ctx.lineTo(lx, barY + barH - 2);
            ctx.stroke();
        });

        const carProgressX = barX + (barW - 22) * progress;
        ctx.font = isMobile ? '15px sans-serif' : '18px sans-serif';
        ctx.fillText('🏎️', carProgressX, barY + barH - 3);
        ctx.fillText('🏁', barX + barW + 12, barY + barH - 3);

        // PLACA DE POSICIÓN + PILOTO ACTIVO (Debajo de barra en móvil, o debajo del botón Menú en desktop)
        const pilot = this.getPilotStats();
        const pillY = isMobile ? 102 : 70;
        const rankW = isMobile ? 132 : 186;
        const pillH = isMobile ? 40 : 48;

        ctx.fillStyle = 'rgba(20, 20, 20, 0.85)';
        ctx.strokeStyle = this.playerRank === 1 ? '#FFD700' : (isPodium ? '#00E5FF' : '#FF9500');
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(14, pillY, rankW, pillH, pillH / 2);
        ctx.fill();
        ctx.stroke();

        const avR = isMobile ? 14 : 18;
        const avCx = 14 + avR + 6;
        const avCy = pillY + pillH / 2;
        const hudAvatar = (typeof window !== 'undefined' && window.PILOT_AVATARS) ? window.PILOT_AVATARS[pilot.id] : null;
        if (hudAvatar && hudAvatar.complete && hudAvatar.naturalWidth > 0) {
            ctx.save();
            ctx.beginPath();
            ctx.arc(avCx, avCy, avR, 0, Math.PI * 2);
            ctx.fillStyle = '#FFFFFF';
            ctx.fill();
            ctx.clip();
            ctx.drawImage(hudAvatar, avCx - avR * 1.1, avCy - avR * 0.95, avR * 2.2, avR * 2.2);
            ctx.restore();
            ctx.strokeStyle = '#FFD700';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.arc(avCx, avCy, avR, 0, Math.PI * 2);
            ctx.stroke();
        } else {
            ctx.font = isMobile ? '17px sans-serif' : '22px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(this.playerRank === 1 ? '🏆' : (isPodium ? '🥇' : '🏎️'), avCx, avCy + 6);
        }

        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'left';
        ctx.font = isMobile ? 'italic 900 12.5px "Exo 2", sans-serif' : 'italic 900 16px "Exo 2", sans-serif';
        ctx.fillText(`${this.playerRank}º · ${pilot.name}`, avCx + avR + 6, pillY + pillH - (isMobile ? 14 : 16), rankW - (avR * 2 + 18));

        // PLACA CENTRAL DE VUELTA (3 LAPS)
        const lapW = isMobile ? 92 : 122;
        const lapX = (w - lapW) / 2;
        ctx.fillStyle = 'rgba(20, 20, 20, 0.85)';
        ctx.strokeStyle = this.currentLap === this.totalLaps ? '#FF3B30' : '#FFD700';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(lapX, pillY, lapW, pillH, pillH / 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = this.currentLap === this.totalLaps ? '#FF5252' : '#FFD700';
        ctx.font = isMobile ? 'italic 900 12.5px "Exo 2", sans-serif' : 'italic 900 16px "Exo 2", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`VUELTA ${this.currentLap}/${this.totalLaps}`, w / 2, pillY + pillH - 14);

        // VELOCÍMETRO F1 TELEMETRÍA + MARCHAS Y BARRA LED RPM ESTILO TOP GEAR 2
        const speedW = isMobile ? 120 : 158;
        const speedX = w - speedW - 14;
        const speedKmh = Math.floor(this.speed);
        const isBrakingHud = Boolean(this.keys && this.keys.brake) && !this.won;
        ctx.fillStyle = 'rgba(20, 20, 20, 0.88)';
        ctx.strokeStyle = isBrakingHud
            ? '#FF1744'
            : ((this.turboTimer > 0 || this.slipstreamActive) ? '#00E5FF' : ((this.skidTimer > 0 || this.offRoad) ? '#FF9500' : '#FFFFFF'));
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(speedX, pillY, speedW, pillH, pillH / 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isBrakingHud ? '#FF5252' : (this.turboTimer > 0 ? '#00E5FF' : '#FFFFFF');
        ctx.font = isMobile ? '900 16px "Orbitron", sans-serif' : '900 20px "Orbitron", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${speedKmh}`, speedX + speedW * 0.28, pillY + pillH - 16);

        ctx.fillStyle = '#B0BEC5';
        ctx.font = isMobile ? '700 8.5px "Titillium Web", sans-serif' : '700 10px "Titillium Web", sans-serif';
        ctx.fillText('KM/H', speedX + speedW * 0.56, pillY + pillH - 17);

        // Insignia de marcha (1ª - 6ª)
        ctx.fillStyle = '#FFD700';
        ctx.font = isMobile ? 'italic 900 13px "Orbitron", sans-serif' : 'italic 900 16px "Orbitron", sans-serif';
        ctx.fillText(`${this.currentGear || 1}ª`, speedX + speedW * 0.81, pillY + pillH - 16);

        // Barra LED RPM estilo Top Gear 2 (responde al acelerador en largada y queda apagada en 0 km/h)
        const ledCount = 10;
        let rpmRatio = 0;
        if (this.startCountdown > 0) {
            rpmRatio = this.revLevel || 0;
        } else if (this.speed >= 2) {
            rpmRatio = Math.min(1, Math.max(0.12, (this.speed % 54) / 48 + (this.turboTimer > 0 ? 0.35 : 0)));
        }
        const activeLeds = Math.round(rpmRatio * ledCount);
        const ledStartX = speedX + 18;
        const ledStep = (speedW - 36) / ledCount;
        for (let l = 0; l < ledCount; l++) {
            const on = l < activeLeds;
            ctx.fillStyle = !on ? 'rgba(255,255,255,0.15)' : (l >= 8 ? '#FF1744' : (l >= 5 ? '#FFD700' : '#00E676'));
            ctx.fillRect(ledStartX + l * ledStep, pillY + pillH - 9, ledStep - 2, 4);
        }

        // INDICADORES VISUALES DE CURVA CERRADA, REBUFO E INSTRUCCIÓN DE PEDAL
        this.drawDrivingAssistsHUD(ctx, w, h, isMobile, pillY, pillH);

        // MAPA DEL CIRCUITO EN VIVO CON TODOS LOS CORREDORES
        this.drawCircuitMinimap(ctx, w, h, track, isMobile, pillY, pillH);
    }

    drawDrivingAssistsHUD(ctx, w, h, isMobile, pillY, pillH) {
        if (this.won || this.startCountdown > 0) return;

        // 1. Aviso anticipado de curva cerrada / horquilla estilo Rally / F1
        if (this.speed > 105) {
            const cNear = this.getSegmentCurveInterpolated((this.playerZ + 1450) / this.segmentLength);
            const cFar = this.getSegmentCurveInterpolated((this.playerZ + 2250) / this.segmentLength);
            const aheadCurve = Math.abs(cNear) >= Math.abs(cFar) ? cNear : cFar;
            const absCurve = Math.abs(aheadCurve);

            if (absCurve >= 6.6) {
                const isRight = aheadCurve > 0;
                const isHairpinFast = absCurve >= 8.8 && this.speed > 240;
                const badgeW = isMobile ? 124 : 154;
                const badgeH = isMobile ? 28 : 34;
                const bx = (w - badgeW) / 2;
                const by = pillY + pillH + (isMobile ? 6 : 8);

                ctx.save();
                ctx.fillStyle = isHairpinFast ? 'rgba(213, 0, 0, 0.90)' : 'rgba(20, 24, 32, 0.88)';
                ctx.strokeStyle = isHairpinFast ? '#FFFFFF' : '#FFD600';
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.roundRect(bx, by, badgeW, badgeH, badgeH / 2);
                ctx.fill();
                ctx.stroke();

                ctx.fillStyle = isHairpinFast ? '#FFFFFF' : '#FFD600';
                ctx.font = isMobile ? 'italic 900 12px "Exo 2", sans-serif' : 'italic 900 14.5px "Exo 2", sans-serif';
                ctx.textAlign = 'center';
                const label = isHairpinFast
                    ? (isRight ? '🛑 ¡FRENA! ➡️' : '⬅️ ¡FRENA! 🛑')
                    : (isRight ? 'CURVA ➡️' : '⬅️ CURVA');
                ctx.fillText(label, w / 2, by + badgeH * 0.69);
                ctx.restore();
            }
        }

        // 2. Indicador de Rebufo F1 (Slipstream)
        if (this.slipstreamActive) {
            const vm = this.getViewportMetrics(w, h);
            const sw = isMobile ? 122 : 142;
            const sh = isMobile ? 24 : 28;
            const sx = (w - sw) / 2;
            const sy = Math.max(pillY + pillH + 44, vm.carY - Math.round(98 * vm.carScale));

            ctx.save();
            ctx.fillStyle = 'rgba(0, 38, 58, 0.86)';
            ctx.strokeStyle = '#00E5FF';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(sx, sy, sw, sh, sh / 2);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#00E5FF';
            ctx.font = isMobile ? 'italic 900 11px "Exo 2", sans-serif' : 'italic 900 12.5px "Exo 2", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('💨 REBUFO +KM/H', w / 2, sy + sh * 0.69);
            ctx.restore();
        }

        // 3. Guía visual amigable si el auto está detenido esperando el acelerador
        if (this.idleHintTimer > 32) {
            const vm = this.getViewportMetrics(w, h);
            const pulse = 1 + Math.sin(Date.now() * 0.009) * 0.04;
            const hw = Math.round((isMobile ? 196 : 238) * pulse);
            const hh = isMobile ? 32 : 38;
            const hx = (w - hw) / 2;
            const hy = Math.max(pillY + pillH + 16, vm.carY - Math.round(104 * vm.carScale));

            ctx.save();
            ctx.fillStyle = 'rgba(12, 28, 18, 0.92)';
            ctx.strokeStyle = '#00E676';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.roundRect(hx, hy, hw, hh, hh / 2);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#00E676';
            ctx.font = isMobile ? 'italic 900 12.5px "Exo 2", sans-serif' : 'italic 900 15px "Exo 2", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('🟢 ¡MANTÉN ACELERAR!', w / 2, hy + hh * 0.68);
            ctx.restore();
        }
    }

    getCurrentStreetLabel(track) {
        if (!track || !track.streetSectors || !track.streetSectors.length) return '';
        const lapSeg = Math.floor(((this.playerZ % this.lapLength) / this.lapLength) * 120);
        for (let i = 0; i < track.streetSectors.length; i++) {
            if (lapSeg <= track.streetSectors[i].maxSeg) return track.streetSectors[i].short;
        }
        return track.streetSectors[0].short;
    }

    drawCircuitMinimap(ctx, w, h, track, isMobile, pillY, pillH) {
        const circuit = track && track.circuit;
        if (!circuit) return;

        const streetLabel = this.getCurrentStreetLabel(track);
        const isShortLandscape = !isMobile && h < 500;
        const extraStreetH = streetLabel ? (isMobile ? 13 : 15) : 0;
        const mapW = isMobile ? 122 : (isShortLandscape ? 132 : 168);
        const mapH = (isMobile ? 86 : (isShortLandscape ? 88 : 118)) + extraStreetH;
        const mapX = w - mapW - (isMobile ? 12 : 14);
        const mapY = pillY + pillH + (isMobile ? 8 : 10);

        // Área interna donde se dibuja el trazado
        const padX = isMobile ? 14 : 18;
        const padTop = 20;
        const padBot = (isMobile ? 10 : 12) + extraStreetH;
        const innerW = mapW - padX * 2;
        const innerH = mapH - padTop - padBot;
        const boxSize = Math.min(innerW, innerH);
        const relOx = (mapW - boxSize) / 2;
        const relOy = padTop + (innerH - boxSize) / 2;
        const ox = mapX + relOx;
        const oy = mapY + relOy;

        const toMapXY = (nx, ny) => ({
            x: ox + nx * boxSize,
            y: oy + ny * boxSize
        });

        const cacheKey = `${track.id}_${mapW}_${mapH}`;
        const canOffscreen = (typeof document !== 'undefined' && typeof document.createElement === 'function');

        const drawStaticMinimap = (targetCtx, baseX, baseY) => {
            targetCtx.fillStyle = 'rgba(12, 16, 24, 0.80)';
            targetCtx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
            targetCtx.lineWidth = 2;
            targetCtx.beginPath();
            targetCtx.roundRect(baseX + 1, baseY + 1, mapW - 2, mapH - 2, 15);
            targetCtx.fill();
            targetCtx.stroke();

            const pts = circuit.points;
            const buildPath = () => {
                targetCtx.beginPath();
                for (let idx = 0; idx < pts.length; idx++) {
                    const p = pts[idx];
                    const mx = baseX + relOx + p.nx * boxSize;
                    const my = baseY + relOy + p.ny * boxSize;
                    if (idx === 0) targetCtx.moveTo(mx, my);
                    else targetCtx.lineTo(mx, my);
                }
                targetCtx.closePath();
            };

            targetCtx.lineJoin = 'round';
            targetCtx.lineCap = 'round';

            buildPath();
            targetCtx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
            targetCtx.lineWidth = isMobile ? 5.5 : 7;
            targetCtx.stroke();

            buildPath();
            targetCtx.strokeStyle = '#252B36';
            targetCtx.lineWidth = isMobile ? 3.5 : 4.5;
            targetCtx.stroke();

            // Línea de Meta / Largada perpendicular en el punto 0
            const start = this.getCircuitPoint(track, 0);
            const sx = baseX + relOx + start.nx * boxSize;
            const sy = baseY + relOy + start.ny * boxSize;
            const nx = -start.ty;
            const ny = start.tx;
            const tickLen = isMobile ? 5.5 : 7;
            targetCtx.strokeStyle = '#FF1744';
            targetCtx.lineWidth = 3;
            targetCtx.beginPath();
            targetCtx.moveTo(sx - nx * tickLen, sy - ny * tickLen);
            targetCtx.lineTo(sx + nx * tickLen, sy + ny * tickLen);
            targetCtx.stroke();
            targetCtx.strokeStyle = '#FFFFFF';
            targetCtx.lineWidth = 1.5;
            targetCtx.beginPath();
            targetCtx.moveTo(sx - nx * (tickLen * 0.5), sy - ny * (tickLen * 0.5));
            targetCtx.lineTo(sx + nx * (tickLen * 0.5), sy + ny * (tickLen * 0.5));
            targetCtx.stroke();
        };

        ctx.save();

        if (canOffscreen) {
            if (!this._minimapCache || this._minimapCache.key !== cacheKey) {
                const offCanvas = document.createElement('canvas');
                offCanvas.width = mapW;
                offCanvas.height = mapH;
                const offCtx = offCanvas.getContext('2d');
                if (offCtx) {
                    drawStaticMinimap(offCtx, 0, 0);
                    this._minimapCache = { key: cacheKey, canvas: offCanvas };
                }
            }
            if (this._minimapCache && this._minimapCache.key === cacheKey) {
                ctx.drawImage(this._minimapCache.canvas, mapX, mapY);
            } else {
                drawStaticMinimap(ctx, mapX, mapY);
            }
        } else {
            drawStaticMinimap(ctx, mapX, mapY);
        }

        // Encabezado compacto
        ctx.font = isMobile ? 'italic 900 9px "Exo 2", sans-serif' : 'italic 900 10.5px "Exo 2", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillStyle = '#90CAF9';
        ctx.fillText(streetLabel ? 'TEMUCO GP' : 'CIRCUITO', mapX + 10, mapY + 14);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#FFD700';
        ctx.fillText(`P${this.playerRank}/6`, mapX + mapW - 10, mapY + 14);

        // Nombre de calle real de Temuco en vivo debajo del mapa
        if (streetLabel) {
            ctx.textAlign = 'center';
            ctx.fillStyle = '#00E5FF';
            ctx.font = isMobile ? '700 8.5px "Titillium Web", sans-serif' : '700 10px "Titillium Web", sans-serif';
            ctx.fillText(`📍 ${streetLabel}`, mapX + mapW / 2, mapY + mapH - 5, mapW - 12);
        }

        // Corredores rivales en vivo sobre el circuito
        this.rivals.forEach((rival) => {
            const rp = this.getCircuitPoint(track, rival.z);
            const pos = toMapXY(rp.nx, rp.ny);
            const r = isMobile ? 3.8 : 4.6;

            ctx.fillStyle = rival.color;
            ctx.beginPath();
            ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 1.3;
            ctx.stroke();
        });

        // Corredor del jugador (destacado por encima de todos)
        const pp = this.getCircuitPoint(track, this.playerZ);
        const playerPos = toMapXY(pp.nx, pp.ny);
        const playerColor = GAME_CONFIG.selectedColor || '#DC0000';
        const pr = isMobile ? 5.4 : 6.6;

        // Halo pulsante de seguimiento para el jugador
        const pulse = 1 + Math.sin(Date.now() * 0.01) * 0.2;
        ctx.strokeStyle = this.turboTimer > 0 ? '#00E5FF' : '#FFD700';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(playerPos.x, playerPos.y, (pr + 3) * pulse, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = playerColor;
        ctx.beginPath();
        ctx.arc(playerPos.x, playerPos.y, pr, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(playerPos.x, playerPos.y, isMobile ? 1.6 : 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    drawPodiumScreen(ctx, w, h) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
        ctx.fillRect(0, 0, w, h);

        // Confeti festivo cayendo en toda la pantalla
        this.confetti.forEach((c) => {
            ctx.save();
            ctx.translate(c.x, c.y);
            ctx.rotate(c.rotation);
            ctx.fillStyle = c.color;
            ctx.fillRect(-c.size / 2, -c.size * 0.3, c.size, c.size * 0.6);
            ctx.restore();
        });

        const bannerW = Math.min(540, w - 24);
        const bannerH = Math.min(410, h - 28);
        const bx = (w - bannerW) / 2;
        const by = (h - bannerH) / 2;
        const maxTxtW = bannerW - 32;
        const uiScale = Math.min(1, bannerH / 410);

        const track = this.getCurrentTrack();
        const reachedPodium = this.playerRank <= 3;
        const riderId = GAME_CONFIG.selectedRider || 'joaquin';
        const pilotObj = (GAME_CONFIG.riders || []).find((r) => r.id === riderId);
        const pilotName = (pilotObj ? pilotObj.name : riderId).toUpperCase();

        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = reachedPodium ? '#FFD700' : '#FF9500';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.roundRect(bx, by, bannerW, bannerH, 26);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = 'center';

        if (reachedPodium) {
            ctx.fillStyle = '#E10600';
            ctx.font = `italic 900 ${Math.round(24 * uiScale)}px "Exo 2", sans-serif`;
            ctx.fillText(
                this.playerRank === 1 ? `🏆 ¡${pilotName} CAMPEÓN! 🏆` : `🇨🇱 ¡${pilotName} EN EL PODIO! 🇨🇱`,
                w / 2,
                by + Math.round(44 * uiScale),
                maxTxtW
            );

            ctx.fillStyle = '#222';
            ctx.font = `700 ${Math.round(17 * uiScale)}px "Titillium Web", sans-serif`;
            ctx.fillText(
                `¡${this.playerRank}º Lugar en ${track.name}!`,
                w / 2,
                by + Math.round(72 * uiScale),
                maxTxtW
            );

            // Podio con el piloto Funko Pop celebrando sobre su escalón ganado
            const podiumBaseY = by + bannerH - Math.round(102 * uiScale);
            this.drawPodiumSteps(ctx, w / 2, podiumBaseY, uiScale, this.playerRank, riderId);

            const isLastTrack = this.currentTrackIndex >= this.tracks.length - 1;
            const btnText = isLastTrack ? '🇨🇱 ¡CAMPEÓN! JUGAR DE NUEVO 🏆' : '🚀 ¡SIGUIENTE PISTA CHILENA! 🇨🇱';

            this.actionBtn = {
                x: bx + 24,
                y: by + bannerH - Math.round(74 * uiScale),
                w: bannerW - 48,
                h: Math.round(54 * uiScale),
                action: isLastTrack ? 'restart' : 'next'
            };

            ctx.fillStyle = '#00E676';
            ctx.beginPath();
            ctx.roundRect(this.actionBtn.x, this.actionBtn.y, this.actionBtn.w, this.actionBtn.h, this.actionBtn.h / 2);
            ctx.fill();
            ctx.strokeStyle = '#00C853';
            ctx.lineWidth = 4;
            ctx.stroke();

            ctx.fillStyle = '#004D40';
            ctx.font = `italic 900 ${Math.round(18 * uiScale)}px "Exo 2", sans-serif`;
            ctx.fillText(btnText, w / 2, this.actionBtn.y + this.actionBtn.h * 0.63, this.actionBtn.w - 24);
        } else {
            ctx.font = '48px sans-serif';
            ctx.fillText('🏎️', w / 2, by + 66);

            ctx.fillStyle = '#FF9500';
            ctx.font = 'italic 900 24px "Exo 2", sans-serif';
            ctx.fillText('¡CASI LLEGAS AL PODIO!', w / 2, by + 114, maxTxtW);

            ctx.fillStyle = '#444';
            ctx.font = '700 17px "Titillium Web", sans-serif';
            ctx.fillText(`Terminaste en ${this.playerRank}º Lugar.`, w / 2, by + 154, maxTxtW);
            ctx.fillText('¡Llega 1º, 2º o 3º para avanzar de pista!', w / 2, by + 184, maxTxtW);

            this.actionBtn = { x: bx + 30, y: by + bannerH - 84, w: bannerW - 60, h: 60, action: 'retry' };

            ctx.fillStyle = '#007AFF';
            ctx.beginPath();
            ctx.roundRect(this.actionBtn.x, this.actionBtn.y, this.actionBtn.w, this.actionBtn.h, 30);
            ctx.fill();
            ctx.strokeStyle = '#0056B3';
            ctx.lineWidth = 4;
            ctx.stroke();

            ctx.fillStyle = '#FFFFFF';
            ctx.font = 'italic 900 20px "Exo 2", sans-serif';
            ctx.fillText('🔄 ¡INTENTAR DE NUEVO!', w / 2, this.actionBtn.y + 37, this.actionBtn.w - 24);
        }
    }

    drawPodiumSteps(ctx, cx, baseY, uiScale = 1, playerRank = 1, riderId = 'joaquin') {
        ctx.save();
        ctx.translate(cx, baseY);
        ctx.scale(uiScale, uiScale);

        // Escalón 2º lugar (izquierda)
        ctx.fillStyle = '#90A4AE';
        ctx.beginPath();
        ctx.roundRect(-114, -44, 72, 44, [8, 8, 0, 0]);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '900 18px "Orbitron", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('2º', -78, -16);

        // Escalón 1º lugar (centro)
        ctx.fillStyle = '#FFD700';
        ctx.beginPath();
        ctx.roundRect(-40, -64, 80, 64, [10, 10, 0, 0]);
        ctx.fill();
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = '#222222';
        ctx.font = '900 20px "Orbitron", sans-serif';
        ctx.fillText('1º', 0, -24);

        // Escalón 3º lugar (derecha)
        ctx.fillStyle = '#CD7F32';
        ctx.beginPath();
        ctx.roundRect(42, -32, 72, 32, [8, 8, 0, 0]);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '900 18px "Orbitron", sans-serif';
        ctx.fillText('3º', 78, -10);

        // Posición del piloto celebrando sobre el escalón que ganó
        const stepPos = {
            1: { x: 0, y: -64 },
            2: { x: -78, y: -44 },
            3: { x: 78, y: -32 }
        }[playerRank] || { x: 0, y: -64 };

        this.drawCelebratingPilotOnPodium(ctx, stepPos.x, stepPos.y, riderId);

        ctx.restore();
    }

    drawCelebratingPilotOnPodium(ctx, px, stepTopY, riderId) {
        const now = Date.now();
        const hop = Math.abs(Math.sin(now * 0.006)) * 6;
        const wave = Math.sin(now * 0.011) * 5;
        const isJoaquin = riderId === 'joaquin';

        ctx.save();
        ctx.translate(px, stepTopY - hop);

        // Sombra sobre el escalón
        ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
        ctx.beginPath();
        ctx.ellipse(0, hop, 16, 4, 0, 0, Math.PI * 2);
        ctx.fill();

        // Piernas y zapatillas
        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.roundRect(-9, -14, 7, 14, 3);
        ctx.roundRect(2, -14, 7, 14, 3);
        ctx.fill();

        // Brazos levantados celebrando
        ctx.strokeStyle = isJoaquin ? '#D32F2F' : '#F5A623';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        // Brazo izquierdo sosteniendo copa dorada
        ctx.beginPath();
        ctx.moveTo(-11, -34);
        ctx.lineTo(-24, -52 - wave * 0.5);
        ctx.stroke();
        // Brazo derecho saludando arriba
        ctx.beginPath();
        ctx.moveTo(11, -34);
        ctx.lineTo(25, -54 + wave);
        ctx.stroke();

        // Copita/trofeo dorado en mano izquierda
        ctx.font = '20px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🏆', -26, -54 - wave * 0.5);

        // Torso con vestimenta del piloto (Joaquín: suéter rojo "Mi Pobre Angelito"; Ignacio: chaqueta amarilla)
        ctx.fillStyle = isJoaquin ? '#D32F2F' : '#F5A623';
        ctx.beginPath();
        ctx.roundRect(-13, -40, 26, 28, 7);
        ctx.fill();

        if (isJoaquin) {
            // Suéter rojo tejido + cuello de camisa blanca en V (sin pañuelo)
            ctx.fillStyle = '#B71C1C';
            ctx.fillRect(-12, -31, 24, 3);
            ctx.fillRect(-12, -22, 24, 3);
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.moveTo(-7, -40);
            ctx.lineTo(7, -40);
            ctx.lineTo(0, -32);
            ctx.closePath();
            ctx.fill();
        } else {
            // Cuello capucha oscura
            ctx.fillStyle = '#D98200';
            ctx.beginPath();
            ctx.roundRect(-10, -42, 20, 7, 3);
            ctx.fill();
        }

        // Cabeza Funko Pop celebrando (usa la imagen real generada)
        const headY = -66;
        const headR = 27;
        const avatar = window.PILOT_AVATARS && window.PILOT_AVATARS[riderId];

        ctx.save();
        ctx.beginPath();
        ctx.arc(0, headY, headR, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = '#FFD700';
        ctx.stroke();

        if (avatar && avatar.complete && avatar.naturalWidth > 0) {
            ctx.clip();
            // Recorte centrado en la gran cabeza estilo Funko Pop
            ctx.drawImage(avatar, -headR * 1.15, headY - headR * 0.95, headR * 2.3, headR * 2.3);
        } else {
            ctx.font = '26px sans-serif';
            ctx.fillText(isJoaquin ? '👦🏻' : '🧑🏻', 0, headY + 9);
        }
        ctx.restore();

        ctx.restore();
    }

    triggerEndAction() {
        if (!this.won || !this.actionBtn) return false;
        const act = this.actionBtn.action;
        if (act === 'next') {
            this.currentTrackIndex++;
            this.initRoad();
        } else if (act === 'restart') {
            this.currentTrackIndex = 0;
            this.initRoad();
        } else if (act === 'retry') {
            this.initRoad();
        }
        return true;
    }

    handleClick(x, y) {
        if (this.won && this.actionBtn) {
            const r = this.actionBtn;
            if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
                return this.triggerEndAction();
            }
        }
        return false;
    }
}

window.LanesGame = LanesGame;
