// js/main.js - Coordinador Principal de la Aplicación y Juegos

document.addEventListener('DOMContentLoaded', () => {
    // Precargar fuentes de Fórmula 1 para el Canvas
    if (document.fonts && document.fonts.load) {
        document.fonts.load('900 24px "Orbitron"').catch(() => {});
        document.fonts.load('italic 900 24px "Exo 2"').catch(() => {});
        document.fonts.load('700 20px "Titillium Web"').catch(() => {});
    }

    const canvas = document.getElementById('game-canvas');
    const menuScreen = document.getElementById('menu-screen');
    const controlsHills = document.getElementById('controls-hills');
    const controlsLanes = document.getElementById('controls-lanes');
    
    const btnHome = document.getElementById('btn-home');
    const btnSound = document.getElementById('btn-sound');
    const soundIcon = document.getElementById('sound-icon');
    const btnFullscreen = document.getElementById('btn-fullscreen');
    const btnQr = document.getElementById('btn-qr');
    const qrModal = document.getElementById('qr-modal');
    const btnCloseQr = document.getElementById('btn-close-qr');

    const cardHills = document.getElementById('card-hills');
    const cardLanes = document.getElementById('card-lanes');
    const cardFarm = document.getElementById('card-farm');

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

    let currentScreen = 'menu'; // 'menu', 'hills', 'lanes'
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

    // 2. Inicializar Juegos
    hillsGame = new HillsGame(canvas, () => showScreen('menu'));
    lanesGame = new LanesGame(canvas, () => showScreen('menu'));

    // 3. Cambio de Pantalla
    function showScreen(screen) {
        currentScreen = screen;
        resizeCanvas();
        if (screen === 'menu') {
            document.body.classList.add('on-menu');
            document.body.classList.remove('in-game');
            menuScreen.style.display = 'flex';
            controlsHills.style.display = 'none';
            controlsLanes.style.display = 'none';
            if (window.soundController) {
                window.soundController.stopEngine();
                window.soundController.stopRaceMusic16Bit();
                window.soundController.startBgMusic();
            }
        } else if (screen === 'hills') {
            document.body.classList.remove('on-menu');
            document.body.classList.add('in-game');
            menuScreen.style.display = 'none';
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
            document.body.classList.remove('on-menu');
            document.body.classList.add('in-game');
            menuScreen.style.display = 'none';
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

    // 4. Selección de Personajes y Colores
    try {
        const savedRider = localStorage.getItem('jifa_selected_rider');
        if (savedRider === 'joaquin' || savedRider === 'ignacio') {
            GAME_CONFIG.selectedRider = savedRider;
            document.querySelectorAll('.rider-btn').forEach(b => {
                b.classList.toggle('active', b.dataset.rider === savedRider);
            });
        }
    } catch (_) {}

    ridersContainer.addEventListener('click', (e) => {
        const btn = e.target.closest('.rider-btn');
        if (!btn) return;
        document.querySelectorAll('.rider-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        GAME_CONFIG.selectedRider = btn.dataset.rider;
        try {
            localStorage.setItem('jifa_selected_rider', GAME_CONFIG.selectedRider);
        } catch (_) {}

        if (window.soundController) {
            window.soundController.playJump();
        }
    });

    colorsContainer.addEventListener('click', (e) => {
        const btn = e.target.closest('.team-btn, .color-btn');
        if (!btn) return;
        document.querySelectorAll('.team-btn, .color-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        GAME_CONFIG.selectedColor = btn.dataset.color;
        if (btn.dataset.team) {
            GAME_CONFIG.selectedTeam = btn.dataset.team;
        }

        if (window.soundController) {
            window.soundController.playStar();
        }
    });

    if (tracksContainer) {
        tracksContainer.addEventListener('click', (e) => {
            const btn = e.target.closest('.track-btn');
            if (!btn) return;
            document.querySelectorAll('.track-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            GAME_CONFIG.selectedTrackIndex = parseInt(btn.dataset.track, 10) || 0;
            if (window.soundController) {
                window.soundController.playJump();
            }
        });
    }

    // 5. Botones de Menú y Acciones
    cardHills.addEventListener('click', () => showScreen('hills'));
    cardLanes.addEventListener('click', () => showScreen('lanes'));
    if (cardFarm) {
        cardFarm.addEventListener('click', () => {
            if (window.soundController) {
                window.soundController.stopBgMusic();
            }
            const rider = encodeURIComponent(GAME_CONFIG.selectedRider || 'joaquin');
            window.location.href = `./granja/?player=${rider}`;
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

    if (btnQr && qrModal) {
        btnQr.addEventListener('click', () => {
            qrModal.style.display = 'flex';
        });
        if (btnCloseQr) {
            btnCloseQr.addEventListener('click', () => {
                qrModal.style.display = 'none';
            });
        }
        qrModal.addEventListener('click', (e) => {
            if (e.target === qrModal) qrModal.style.display = 'none';
        });
    }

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

        if (!window.GAME_PERF_LOW && currentScreen !== 'menu') {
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
