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
    const cardPizza = document.getElementById('card-pizza');
    const cardZombie = document.getElementById('card-zombie');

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

    // Botones táctiles de Pista (F1)
    const lanesSteerPad = document.getElementById('lanes-steer-pad');
    const btnLaneLeft = document.getElementById('btn-lane-left');
    const btnLaneRight = document.getElementById('btn-lane-right');
    const btnLaneBrake = document.getElementById('btn-lane-brake');
    const btnLaneNitro = document.getElementById('btn-lane-nitro');
    const btnLaneGas = document.getElementById('btn-lane-gas');

    let currentScreen = 'menu'; // 'menu', 'setup', 'hills', 'lanes'
    let pendingRaceGame = null; // 'hills' | 'lanes'
    let hillsGame = null;
    let lanesGame = null;
    let lastTime = performance.now();
    let perfSlowFrames = 0;

    // Detección inteligente de equipo:
    // - iPhone/iPad (incl. iPhone 17 Pro Max), Mac/PC y Android gama alta: calidad HD/Retina completa
    // - Android gama baja (Galaxy A04, A20, etc.) y Smart TV: modo liviano 60 FPS (DPR=1)
    const ua = navigator.userAgent || '';
    const isIOS = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && (navigator.maxTouchPoints || 0) > 1);
    const isAndroid = /Android/i.test(ua);
    const isSmartTV = /Web0S|webOS|NetCast|SMART-TV|Tizen|BRAVIA|AppleTV|Roku/i.test(ua);
    const cores = navigator.hardwareConcurrency || 0;
    const mem = navigator.deviceMemory || 0;
    const rawDpr = window.devicePixelRatio || 1;
    const isBudgetAndroidModel = /SM-A0[1-6]|SM-A1[0-5]|SM-A20|SM-A21|SM-M0|SM-J|Moto E|Redmi [789A]|Redmi Go|C[123]0/i.test(ua);
    const isBudgetAndroid = isAndroid && (
        isBudgetAndroidModel ||
        (mem > 0 && mem <= 3) ||
        (mem > 0 && mem <= 4 && cores > 0 && cores <= 4) ||
        (mem === 0 && cores > 0 && cores <= 4 && rawDpr <= 2)
    );
    window.GAME_PERF_LOW = isSmartTV || isBudgetAndroid;

    // 1. Ajuste Dinámico del Canvas (Retina 3x nítido en iPhone Pro Max, DPR=1 liviano en gama baja)
    function resizeCanvas() {
        const rect = canvas.getBoundingClientRect();
        const maxDpr = isIOS ? 3 : 2;
        const dpr = window.GAME_PERF_LOW ? 1 : Math.min(window.devicePixelRatio || 1, maxDpr);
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
    if (cardPizza) {
        cardPizza.addEventListener('click', () => {
            if (window.soundController) {
                window.soundController.stopBgMusic();
            }
            window.location.href = './pizza-plaza/';
        });
    }
    if (cardZombie) {
        cardZombie.addEventListener('click', () => {
            if (window.soundController) {
                window.soundController.stopBgMusic();
            }
            window.location.href = './zombie-plaza/';
        });
    }

    if (btnSetupBack) {
        btnSetupBack.addEventListener('click', () => showScreen('menu'));
    }
    if (btnStartRace) {
        btnStartRace.addEventListener('click', () => {
            if (pendingRaceGame === 'lanes') {
                saveRacePrefs();
                if (window.soundController) {
                    window.soundController.stopBgMusic();
                }
                const trackIdx = GAME_CONFIG.selectedTrackIndex || 0;
                const team = encodeURIComponent(GAME_CONFIG.selectedTeam || 'ferrari');
                const rider = encodeURIComponent(GAME_CONFIG.selectedRider || 'joaquin');
                window.location.href = `./f1-chile-3d/?track=${trackIdx}&team=${team}&rider=${rider}`;
                return;
            }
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

    // Exponer estado activo para depuración y verificación limpia
    window.__JIFA_GAMES__ = {
        get hills() { return hillsGame; },
        get lanes() { return lanesGame; },
        get screen() { return currentScreen; }
    };

    // 6. Controles Táctiles y de Ratón (Juego 1: Colinas y Juego 2: Gran Premio F1)
    const setupHoldButton = (btn, onStart, onEnd) => {
        if (!btn) return;
        const start = (e) => {
            e.preventDefault();
            btn.classList.add('pressed');
            onStart();
        };
        const end = (e) => {
            e.preventDefault();
            btn.classList.remove('pressed');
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

    // Controles Táctiles F1: Volante deslizable [⬅️ ➡️] + Pedales manuales [🛑 Frenar] [⚡ NITRO] [🟢 Acelerar]
    const applySteerButtons = (leftActive, rightActive) => {
        if (btnLaneLeft) btnLaneLeft.classList.toggle('pressed', leftActive);
        if (btnLaneRight) btnLaneRight.classList.toggle('pressed', rightActive);
        if (lanesGame) {
            lanesGame.setSteerLeft(leftActive);
            lanesGame.setSteerRight(rightActive);
        }
    };

    if (lanesSteerPad && btnLaneLeft && btnLaneRight) {
        const updateTouchSteer = (e) => {
            e.preventDefault();
            const padRect = lanesSteerPad.getBoundingClientRect();
            let leftOn = false;
            let rightOn = false;
            for (let i = 0; i < e.touches.length; i++) {
                const t = e.touches[i];
                if (t.clientX <= padRect.right + 72 && t.clientY >= padRect.top - 72) {
                    const midX = (padRect.left + padRect.right) / 2;
                    if (t.clientX < midX - 4) leftOn = true;
                    else if (t.clientX > midX + 4) rightOn = true;
                }
            }
            applySteerButtons(leftOn, rightOn);
        };

        lanesSteerPad.addEventListener('touchstart', updateTouchSteer, { passive: false });
        lanesSteerPad.addEventListener('touchmove', updateTouchSteer, { passive: false });
        lanesSteerPad.addEventListener('touchend', updateTouchSteer, { passive: false });
        lanesSteerPad.addEventListener('touchcancel', () => applySteerButtons(false, false), { passive: false });

        btnLaneLeft.addEventListener('mousedown', (e) => { e.preventDefault(); applySteerButtons(true, false); });
        btnLaneRight.addEventListener('mousedown', (e) => { e.preventDefault(); applySteerButtons(false, true); });
        const clearMouseSteer = () => applySteerButtons(false, false);
        btnLaneLeft.addEventListener('mouseup', clearMouseSteer);
        btnLaneLeft.addEventListener('mouseleave', clearMouseSteer);
        btnLaneRight.addEventListener('mouseup', clearMouseSteer);
        btnLaneRight.addEventListener('mouseleave', clearMouseSteer);
    }

    setupHoldButton(btnLaneGas,
        () => { if (lanesGame) lanesGame.setGas(true); },
        () => { if (lanesGame) lanesGame.setGas(false); }
    );

    setupHoldButton(btnLaneBrake,
        () => { if (lanesGame) lanesGame.setBrake(true); },
        () => { if (lanesGame) lanesGame.setBrake(false); }
    );

    if (btnLaneNitro) {
        const fireNitro = (e) => {
            e.preventDefault();
            if (lanesGame) lanesGame.triggerNitroButton();
        };
        btnLaneNitro.addEventListener('touchstart', fireNitro, { passive: false });
        btnLaneNitro.addEventListener('mousedown', fireNitro);
    }

    // 7. Controles de Teclado Independientes (PC / Laptop / Control TV)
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

        if ((currentScreen === 'hills' || currentScreen === 'lanes') && e.code === 'Escape') {
            e.preventDefault();
            showScreen('menu');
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
            if (lanesGame.won && (e.code === 'Enter' || e.code === 'Space')) {
                e.preventDefault();
                lanesGame.triggerEndAction();
                return;
            }
            if (e.code === 'ArrowUp' || e.code === 'KeyW') {
                e.preventDefault();
                lanesGame.setGas(true);
                if (btnLaneGas) btnLaneGas.classList.add('pressed');
            }
            if (e.code === 'ArrowDown' || e.code === 'KeyS') {
                e.preventDefault();
                lanesGame.setBrake(true);
                if (btnLaneBrake) btnLaneBrake.classList.add('pressed');
            }
            if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
                e.preventDefault();
                lanesGame.setSteerLeft(true);
                if (btnLaneLeft) btnLaneLeft.classList.add('pressed');
            }
            if (e.code === 'ArrowRight' || e.code === 'KeyD') {
                e.preventDefault();
                lanesGame.setSteerRight(true);
                if (btnLaneRight) btnLaneRight.classList.add('pressed');
            }
            if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyN' || e.code === 'KeyE') {
                e.preventDefault();
                if (!e.repeat) lanesGame.triggerNitroButton();
            }
        }
    });

    window.addEventListener('keyup', (e) => {
        if (currentScreen === 'hills' && hillsGame) {
            if (e.code === 'ArrowRight' || e.code === 'KeyD') hillsGame.keys.gas = false;
            if (e.code === 'ArrowLeft' || e.code === 'KeyA') hillsGame.keys.brake = false;
        } else if (currentScreen === 'lanes' && lanesGame) {
            if (e.code === 'ArrowUp' || e.code === 'KeyW') {
                lanesGame.setGas(false);
                if (btnLaneGas) btnLaneGas.classList.remove('pressed');
            }
            if (e.code === 'ArrowDown' || e.code === 'KeyS') {
                lanesGame.setBrake(false);
                if (btnLaneBrake) btnLaneBrake.classList.remove('pressed');
            }
            if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
                lanesGame.setSteerLeft(false);
                if (btnLaneLeft) btnLaneLeft.classList.remove('pressed');
            }
            if (e.code === 'ArrowRight' || e.code === 'KeyD') {
                lanesGame.setSteerRight(false);
                if (btnLaneRight) btnLaneRight.classList.remove('pressed');
            }
        }
    });

    window.addEventListener('blur', () => {
        if (hillsGame) {
            hillsGame.keys.gas = false;
            hillsGame.keys.brake = false;
        }
        if (lanesGame) {
            lanesGame.setGas(false);
            lanesGame.setBrake(false);
            lanesGame.stopSteer();
            lanesGame.setAnalogSteer(0);
        }
        [btnLaneLeft, btnLaneRight, btnLaneGas, btnLaneBrake, btnGas, btnBrake].forEach((b) => {
            if (b) b.classList.remove('pressed');
        });
    });

    // 7.5 Soporte para Control Bluetooth / Gamepad Estándar (Smart TV, Android y PC)
    let gpWasDriving = false;
    let gpPrevNitro = false;
    let gpPrevAction = false;
    let gpPrevJump = false;
    let gpPrevHorn = false;

    function pollGamepad() {
        if (!navigator.getGamepads) return;
        let pads;
        try {
            pads = navigator.getGamepads();
        } catch {
            return;
        }
        if (!pads) return;
        let gp = null;
        for (let i = 0; i < pads.length; i++) {
            if (pads[i] && pads[i].connected) {
                gp = pads[i];
                break;
            }
        }
        if (!gp) return;

        const btnPressed = (idx, thresh = 0.2) => {
            const b = gp.buttons && gp.buttons[idx];
            if (!b) return false;
            return Boolean(b.pressed || (typeof b.value === 'number' && b.value > thresh));
        };
        const axisX = (gp.axes && typeof gp.axes[0] === 'number') ? gp.axes[0] : 0;

        if (currentScreen === 'lanes' && lanesGame) {
            const gasOn = btnPressed(7, 0.15) || btnPressed(0) || btnPressed(12);
            const brakeOn = btnPressed(6, 0.15) || btnPressed(1) || btnPressed(13);
            const dLeft = btnPressed(14);
            const dRight = btnPressed(15);
            const nitroOn = btnPressed(2) || btnPressed(3) || btnPressed(5) || btnPressed(4);
            const confirmOn = btnPressed(0) || btnPressed(9);
            const stickSteer = Math.abs(axisX) > 0.16 ? axisX : 0;
            const anyActive = gasOn || brakeOn || dLeft || dRight || nitroOn || stickSteer !== 0;

            if (lanesGame.won) {
                if (confirmOn && !gpPrevAction) {
                    lanesGame.triggerEndAction();
                }
                gpPrevAction = confirmOn;
                return;
            }
            gpPrevAction = confirmOn;

            if (anyActive || gpWasDriving) {
                lanesGame.setGas(gasOn);
                lanesGame.setBrake(brakeOn);
                if (stickSteer !== 0) {
                    lanesGame.setAnalogSteer(stickSteer);
                    lanesGame.setSteerLeft(false);
                    lanesGame.setSteerRight(false);
                } else {
                    lanesGame.setAnalogSteer(0);
                    lanesGame.setSteerLeft(dLeft);
                    lanesGame.setSteerRight(dRight);
                }
                if (nitroOn && !gpPrevNitro) {
                    lanesGame.triggerNitroButton();
                }
                gpWasDriving = anyActive;
            }
            gpPrevNitro = nitroOn;
        } else if (currentScreen === 'hills' && hillsGame) {
            const gasOn = btnPressed(7, 0.15) || btnPressed(0) || btnPressed(15) || axisX > 0.35;
            const brakeOn = btnPressed(6, 0.15) || btnPressed(1) || btnPressed(14) || axisX < -0.35;
            const jumpOn = btnPressed(2) || btnPressed(3) || btnPressed(5) || btnPressed(12);
            const hornOn = btnPressed(4);
            const anyActive = gasOn || brakeOn || jumpOn || hornOn;

            if (anyActive || gpWasDriving) {
                hillsGame.keys.gas = gasOn;
                hillsGame.keys.brake = brakeOn;
                if (jumpOn && !gpPrevJump) hillsGame.boostJump();
                if (hornOn && !gpPrevHorn && window.soundController) window.soundController.playHorn();
                gpWasDriving = anyActive;
            }
            gpPrevJump = jumpOn;
            gpPrevHorn = hornOn;
        }
    }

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

        pollGamepad();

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
