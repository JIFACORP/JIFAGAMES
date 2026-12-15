// js/main.js - Coordinador Principal de la Aplicación y Juegos

const RACE_PREFS_STORAGE_KEY = 'jifagames_race_prefs_v1';

document.addEventListener('DOMContentLoaded', () => {
    // Precargar fuentes de Fórmula 1 para el Canvas
    if (document.fonts && document.fonts.load) {
        document.fonts.load('900 24px "Orbitron"').catch(() => {});
        document.fonts.load('italic 900 24px "Exo 2"').catch(() => {});
        document.fonts.load('700 20px "Titillium Web"').catch(() => {});
    }

    const canvas = document.getElementById('game-canvas');
    const menuScreen = document.getElementById('menu-screen');
    const raceSetupScreen = document.getElementById('race-setup-screen');
    const controlsHills = document.getElementById('controls-hills');
    const controlsLanes = document.getElementById('controls-lanes');

    const btnHome = document.getElementById('btn-home');
    const btnSound = document.getElementById('btn-sound');
    const soundIcon = document.getElementById('sound-icon');
    const btnFullscreen = document.getElementById('btn-fullscreen');

    const cardHills = document.getElementById('card-hills');
    const cardLanes = document.getElementById('card-lanes');
    const cardFarm = document.getElementById('card-farm');

    const btnSetupBack = document.getElementById('btn-setup-back');
    const btnStartRace = document.getElementById('btn-start-race');
    const setupIcon = document.getElementById('setup-icon');
    const setupTitle = document.getElementById('setup-title');
    const setupColorLabel = document.getElementById('setup-color-label');
    const setupTracksGroup = document.getElementById('setup-tracks-group');

    const ridersContainer = document.getElementById('riders-container');
    const colorsContainer = document.getElementById('colors-container');
    const tracksContainer = document.getElementById('tracks-container');

    // Botones táctiles de Colinas
    const btnGas = document.getElementById('btn-gas');
    const btnBrake = document.getElementById('btn-brake');
    const btnJump = document.getElementById('btn-jump');
    const btnHorn = document.getElementById('btn-horn');

    // Botones táctiles de Pista
    const btnLaneLeft = document.getElementById('btn-lane-left');
    const btnLaneRight = document.getElementById('btn-lane-right');
    const btnLaneNitro = document.getElementById('btn-lane-nitro');

    let currentScreen = 'menu'; // 'menu', 'setup', 'hills', 'lanes'
    let pendingRaceGame = null; // 'hills' | 'lanes'
    let hillsGame = null;
    let lanesGame = null;
    let lastTime = performance.now();
    let perfSlowFrames = 0;

    // Detección de dispositivos Android / Gama baja para mantener 60 FPS fluidos
    const isAndroid = /Android/i.test(navigator.userAgent || '');
    const lowCores = (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
    window.GAME_PERF_LOW = isAndroid || lowCores || (window.innerWidth < 640);

    // 1. Ajuste Dinámico del Canvas (Con soporte Retina HD y modo ligero automático en móviles básicos)
    function resizeCanvas() {
        const rect = canvas.getBoundingClientRect();
        const dpr = window.GAME_PERF_LOW ? 1 : Math.min(window.devicePixelRatio || 1, 2);
        const logicalW = rect.width || window.innerWidth;
        const logicalH = rect.height || window.innerHeight;
        canvas.logicalWidth = logicalW;
        canvas.logicalHeight = logicalH;
        canvas.dpr = dpr;
        canvas.width = Math.round(logicalW * dpr);
        canvas.height = Math.round(logicalH * dpr);
    }
    window.addEventListener('resize', resizeCanvas);
    if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', resizeCanvas);
    }
    resizeCanvas();

    // Activar audio con el primer toque o click
    window.addEventListener('pointerdown', () => {
        if (window.soundController) window.soundController.init();
    }, { once: true });

    // Persistencia de piloto, escudería y circuito en localStorage
    function syncSelectionButtons() {
        document.querySelectorAll('.rider-btn').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.rider === GAME_CONFIG.selectedRider);
        });
        document.querySelectorAll('.team-btn, .color-btn').forEach((btn) => {
            const matchesTeam = btn.dataset.team && btn.dataset.team === GAME_CONFIG.selectedTeam;
            const matchesColor = !btn.dataset.team && btn.dataset.color === GAME_CONFIG.selectedColor;
            btn.classList.toggle('active', Boolean(matchesTeam || matchesColor));
        });
        document.querySelectorAll('.track-btn').forEach((btn) => {
            btn.classList.toggle(
                'active',
                parseInt(btn.dataset.track, 10) === GAME_CONFIG.selectedTrackIndex
            );
        });
    }

    function saveRacePrefs() {
        try {
            window.localStorage.setItem(
                RACE_PREFS_STORAGE_KEY,
                JSON.stringify({
                    rider: GAME_CONFIG.selectedRider,
                    team: GAME_CONFIG.selectedTeam,
                    color: GAME_CONFIG.selectedColor,
                    trackIndex: GAME_CONFIG.selectedTrackIndex,
                })
            );
        } catch {
            // Ignorar si localStorage no está disponible
        }
    }

    function loadRacePrefs() {
        try {
            const raw = window.localStorage.getItem(RACE_PREFS_STORAGE_KEY);
            if (!raw) {
                syncSelectionButtons();
                return;
            }
            const prefs = JSON.parse(raw);
            if (prefs && (prefs.rider === 'joaquin' || prefs.rider === 'ignacio')) {
                GAME_CONFIG.selectedRider = prefs.rider;
            }
            if (prefs && prefs.team && GAME_CONFIG.teams && GAME_CONFIG.teams[prefs.team]) {
                GAME_CONFIG.selectedTeam = prefs.team;
                const matchingBtn = colorsContainer
                    ? colorsContainer.querySelector(`[data-team="${prefs.team}"]`)
                    : null;
                if (matchingBtn && matchingBtn.dataset.color) {
                    GAME_CONFIG.selectedColor = matchingBtn.dataset.color;
                } else if (typeof prefs.color === 'string') {
                    GAME_CONFIG.selectedColor = prefs.color;
                }
            } else if (prefs && typeof prefs.color === 'string') {
                GAME_CONFIG.selectedColor = prefs.color;
            }
            if (
                prefs &&
                Number.isInteger(prefs.trackIndex) &&
                prefs.trackIndex >= 0 &&
                prefs.trackIndex <= 4
            ) {
                GAME_CONFIG.selectedTrackIndex = prefs.trackIndex;
            }
        } catch {
            // Usar valores por defecto de GAME_CONFIG si hay datos corruptos
        }
        syncSelectionButtons();
    }

    loadRacePrefs();

    // 2. Inicializar Juegos
    hillsGame = new HillsGame(canvas, () => showScreen('menu'));
    lanesGame = new LanesGame(canvas, () => showScreen('menu'));

    // 3. Cambio de Pantalla
    function showScreen(screen) {
        currentScreen = screen;
        resizeCanvas();
        if (screen === 'menu') {
            document.body.classList.add('on-menu');
            document.body.classList.remove('on-setup', 'in-game');
            menuScreen.style.display = 'flex';
            if (raceSetupScreen) raceSetupScreen.style.display = 'none';
            controlsHills.style.display = 'none';
            controlsLanes.style.display = 'none';
            if (window.soundController) {
                window.soundController.stopEngine();
                window.soundController.stopRaceMusic16Bit();
                window.soundController.startBgMusic();
            }
        } else if (screen === 'setup') {
            document.body.classList.remove('on-menu', 'in-game');
            document.body.classList.add('on-setup');
            menuScreen.style.display = 'none';
            if (raceSetupScreen) raceSetupScreen.style.display = 'flex';
            controlsHills.style.display = 'none';
            controlsLanes.style.display = 'none';
        } else if (screen === 'hills') {
            document.body.classList.remove('on-menu', 'on-setup');
            document.body.classList.add('in-game');
            menuScreen.style.display = 'none';
            if (raceSetupScreen) raceSetupScreen.style.display = 'none';
            controlsHills.style.display = 'flex';
            controlsLanes.style.display = 'none';
            hillsGame.resetGame();
            if (window.soundController) {
                window.soundController.activeMusicMode = null;
                window.soundController.stopBgMusic();
                window.soundController.stopRaceMusic16Bit();
                window.soundController.startEngine();
            }
        } else if (screen === 'lanes') {
            document.body.classList.remove('on-menu', 'on-setup');
            document.body.classList.add('in-game');
            menuScreen.style.display = 'none';
            if (raceSetupScreen) raceSetupScreen.style.display = 'none';
            controlsHills.style.display = 'none';
            controlsLanes.style.display = 'flex';
            if (window.soundController) {
                window.soundController.stopBgMusic();
                window.soundController.startEngine();
                window.soundController.startRaceMusic16Bit();
            }
            if (typeof GAME_CONFIG.selectedTrackIndex === 'number') {
                lanesGame.currentTrackIndex = GAME_CONFIG.selectedTrackIndex;
            }
            lanesGame.initRoad();
        }
    }

    function openRaceSetup(gameType) {
        pendingRaceGame = gameType;
        const isLanes = gameType === 'lanes';

        if (raceSetupScreen) {
            raceSetupScreen.classList.toggle('lanes-setup', isLanes);
            raceSetupScreen.classList.toggle('hills-setup', !isLanes);
        }
        if (setupIcon) setupIcon.textContent = isLanes ? '🏎️🇨🇱' : '🏔️🛵';
        if (setupTitle) {
            setupTitle.textContent = isLanes ? 'Gran Premio de Chile' : 'Colinas y Saltos';
        }
        if (setupColorLabel) {
            setupColorLabel.textContent = isLanes ? 'Escudería' : 'Color de moto';
        }
        if (setupTracksGroup) {
            setupTracksGroup.style.display = isLanes ? 'flex' : 'none';
        }
        if (btnStartRace) {
            btnStartRace.textContent = isLanes ? 'Correr' : 'Jugar';
            btnStartRace.classList.toggle('lanes-mode', isLanes);
            btnStartRace.classList.toggle('hills-mode', !isLanes);
        }

        syncSelectionButtons();
        if (window.soundController) {
            window.soundController.playJump();
        }
        showScreen('setup');
    }

    // 4. Selección de Personajes, Colores y Circuito dentro de la pantalla previa
    if (ridersContainer) {
        ridersContainer.addEventListener('click', (e) => {
            const btn = e.target.closest('.rider-btn');
            if (!btn) return;
            GAME_CONFIG.selectedRider = btn.dataset.rider;
            syncSelectionButtons();
            saveRacePrefs();

            if (window.soundController) {
                window.soundController.playJump();
            }
        });
    }

    if (colorsContainer) {
        colorsContainer.addEventListener('click', (e) => {
            const btn = e.target.closest('.team-btn, .color-btn');
            if (!btn) return;
            GAME_CONFIG.selectedColor = btn.dataset.color;
            if (btn.dataset.team) {
                GAME_CONFIG.selectedTeam = btn.dataset.team;
            }
            syncSelectionButtons();
            saveRacePrefs();

            if (window.soundController) {
                window.soundController.playStar();
            }
        });
    }

    if (tracksContainer) {
        tracksContainer.addEventListener('click', (e) => {
            const btn = e.target.closest('.track-btn');
            if (!btn) return;
            GAME_CONFIG.selectedTrackIndex = parseInt(btn.dataset.track, 10) || 0;
            syncSelectionButtons();
            saveRacePrefs();

            if (window.soundController) {
                window.soundController.playJump();
            }
        });
    }

    // 5. Botones de Menú, Pantalla Previa y Acciones
    cardHills.addEventListener('click', () => openRaceSetup('hills'));
    cardLanes.addEventListener('click', () => openRaceSetup('lanes'));
    if (cardFarm) {
        cardFarm.addEventListener('click', () => {
            if (window.soundController) {
                window.soundController.stopBgMusic();
            }
            window.location.href = './granja/';
        });
    }

    if (btnSetupBack) {
        btnSetupBack.addEventListener('click', () => showScreen('menu'));
    }
    if (btnStartRace) {
        btnStartRace.addEventListener('click', () => {
            if (pendingRaceGame) {
                showScreen(pendingRaceGame);
            }
        });
    }

    btnHome.addEventListener('click', () => showScreen('menu'));

    btnSound.addEventListener('click', () => {
        if (window.soundController) {
            const isMuted = window.soundController.toggleMute();
            soundIcon.textContent = isMuted ? '🔇' : '🔊';
        }
    });

    btnFullscreen.addEventListener('click', () => {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(() => {});
        } else {
            document.exitFullscreen().catch(() => {});
        }
    });

    // 6. Controles Táctiles y de Ratón (Juego 1: Colinas)
    const setupHoldButton = (btn, onStart, onEnd) => {
        const start = (e) => {
            e.preventDefault();
            onStart();
        };
        const end = (e) => {
            e.preventDefault();
            onEnd();
        };
        btn.addEventListener('mousedown', start);
        btn.addEventListener('mouseup', end);
        btn.addEventListener('mouseleave', end);
        btn.addEventListener('touchstart', start, { passive: false });
        btn.addEventListener('touchend', end, { passive: false });
        btn.addEventListener('touchcancel', end, { passive: false });
    };

    setupHoldButton(btnGas,
        () => { if (hillsGame) hillsGame.keys.gas = true; },
        () => { if (hillsGame) hillsGame.keys.gas = false; }
    );

    setupHoldButton(btnBrake,
        () => { if (hillsGame) hillsGame.keys.brake = true; },
        () => { if (hillsGame) hillsGame.keys.brake = false; }
    );

    btnJump.addEventListener('click', (e) => {
        e.preventDefault();
        if (hillsGame) hillsGame.boostJump();
    });

    btnHorn.addEventListener('click', (e) => {
        e.preventDefault();
        if (window.soundController) window.soundController.playHorn();
    });

    // Controles Táctiles (Juego 2: Carrera F1) - Soporte para mantener presionado
    setupHoldButton(btnLaneLeft,
        () => { if (lanesGame) lanesGame.moveLeft(); },
        () => { if (lanesGame) lanesGame.stopSteer(); }
    );

    setupHoldButton(btnLaneRight,
        () => { if (lanesGame) lanesGame.moveRight(); },
        () => { if (lanesGame) lanesGame.stopSteer(); }
    );

    if (btnLaneNitro) {
        const fireNitro = (e) => {
            e.preventDefault();
            if (lanesGame) lanesGame.triggerNitroButton();
        };
        btnLaneNitro.addEventListener('touchstart', fireNitro, { passive: false });
        btnLaneNitro.addEventListener('mousedown', fireNitro);
    }

    // 7. Controles de Teclado (Ideal para PC / Laptop)
    window.addEventListener('keydown', (e) => {
        if (currentScreen === 'setup') {
            if (e.code === 'Escape') {
                e.preventDefault();
                showScreen('menu');
            } else if (e.code === 'Enter' && pendingRaceGame) {
                e.preventDefault();
                showScreen(pendingRaceGame);
            }
            return;
        }

        if (currentScreen === 'hills' && hillsGame) {
            if (e.code === 'ArrowRight' || e.code === 'KeyD') hillsGame.keys.gas = true;
            if (e.code === 'ArrowLeft' || e.code === 'KeyA') hillsGame.keys.brake = true;
            if (e.code === 'ArrowUp' || e.code === 'Space' || e.code === 'KeyW') hillsGame.boostJump();
            if (e.code === 'KeyH' || e.code === 'KeyB') {
                if (window.soundController) window.soundController.playHorn();
            }
        } else if (currentScreen === 'lanes' && lanesGame) {
            if (e.code === 'ArrowLeft' || e.code === 'KeyA') lanesGame.moveLeft();
            if (e.code === 'ArrowRight' || e.code === 'KeyD') lanesGame.moveRight();
            if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyN') {
                e.preventDefault();
                lanesGame.triggerNitroButton();
            }
        }
    });

    window.addEventListener('keyup', (e) => {
        if (currentScreen === 'hills' && hillsGame) {
            if (e.code === 'ArrowRight' || e.code === 'KeyD') hillsGame.keys.gas = false;
            if (e.code === 'ArrowLeft' || e.code === 'KeyA') hillsGame.keys.brake = false;
        } else if (currentScreen === 'lanes' && lanesGame) {
            if (e.code === 'ArrowLeft' || e.code === 'KeyA' || e.code === 'ArrowRight' || e.code === 'KeyD') {
                lanesGame.stopSteer();
            }
        }
    });

    // 8. Clicks en el Canvas (para botones de Victoria dentro del juego)
    canvas.addEventListener('click', (e) => {
        const rect = canvas.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const clickY = e.clientY - rect.top;

        if (currentScreen === 'hills' && hillsGame) {
            hillsGame.handleClick(clickX, clickY);
        } else if (currentScreen === 'lanes' && lanesGame) {
            lanesGame.handleClick(clickX, clickY);
        }
    });

    // 9. Bucle Principal de Render y Actualización (60 FPS)
    const ctx = canvas.getContext('2d', { alpha: false }) || canvas.getContext('2d');
    function gameLoop(timestamp) {
        const dt = Math.min((timestamp - lastTime) / 1000, 0.1);
        lastTime = timestamp;

        if (!window.GAME_PERF_LOW && currentScreen !== 'menu' && currentScreen !== 'setup') {
            if (dt > 0.032) {
                perfSlowFrames++;
                if (perfSlowFrames >= 35) {
                    window.GAME_PERF_LOW = true;
                    resizeCanvas();
                }
            } else {
                perfSlowFrames = 0;
            }
        }

        const dpr = canvas.dpr || 1;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        if (currentScreen === 'hills' && hillsGame) {
            hillsGame.update(dt);
            hillsGame.draw();
        } else if (currentScreen === 'lanes' && lanesGame) {
            lanesGame.update(dt);
            lanesGame.draw();
        }

        requestAnimationFrame(gameLoop);
    }

    requestAnimationFrame(gameLoop);

    // Comenzar con el menú principal
    showScreen('menu');
});
