// js/game-hills.js - Juego de Colinas y Saltos en Moto para Niños

class HillsGame {
    constructor(canvas, onBackToMenu) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.onBackToMenu = onBackToMenu;

        this.level = 1;
        this.maxLevel = 3;
        this.levelLength = 3600; // Distancia a la meta
        
        this.resetGame();

        this.particles = [];
        this.confetti = [];
        this.clouds = [
            { x: 100, y: 70, size: 1.2 },
            { x: 450, y: 110, size: 0.9 },
            { x: 800, y: 60, size: 1.4 },
            { x: 1200, y: 90, size: 1.0 },
            { x: 1600, y: 75, size: 1.3 }
        ];

        this.keys = {
            gas: false,
            brake: false,
            tiltLeft: false,
            tiltRight: false
        };
    }

    resetGame() {
        this.levelLength = 3800 + (this.level - 1) * 700; // L1: 3800, L2: 4500, L3: 5200
        this.lives = 3;
        this.maxLives = 3;
        this.gameOver = false;
        this.safeX = 200;
        this.airRotation = 0;
        this.popups = [];

        // Definir huecos / precipicios saltables según el nivel
        this.gaps = [];
        if (this.level === 1) {
            this.gaps = [
                { start: 1080, end: 1235 },
                { start: 2380, end: 2555 }
            ];
        } else if (this.level === 2) {
            this.gaps = [
                { start: 980, end: 1165 },
                { start: 2150, end: 2350 },
                { start: 3320, end: 3530 }
            ];
        } else {
            this.gaps = [
                { start: 920, end: 1125 },
                { start: 1960, end: 2180 },
                { start: 3020, end: 3255 },
                { start: 4050, end: 4290 }
            ];
        }

        // Obstáculos sobre la pista (rocas / troncos) que obligan a saltar
        this.obstacles = [];
        const obsSpots = this.level === 1
            ? [680, 1740, 2980]
            : (this.level === 2
                ? [680, 1450, 2730, 3990]
                : [630, 1490, 2650, 3490, 4670]);
        obsSpots.forEach((ox, idx) => {
            this.obstacles.push({
                x: ox,
                w: 36,
                h: this.level === 1 ? 28 : (this.level === 2 ? 32 : 35),
                type: idx % 2 === 0 ? 'rock' : 'log'
            });
        });

        const startY = this.getGroundHeight(200) - 22;
        this.bike = {
            x: 200,
            y: startY,
            vx: 0,
            vy: 0,
            angle: 0,
            angularVel: 0,
            wheelAngle: 0,
            isGrounded: false,
            crashed: false,
            crashTimer: 0,
            invulnTimer: 0
        };

        this.starsCollected = 0;
        this.won = false;
        this.winTimer = 0;
        this.cameraX = 0;
        this.cameraY = 0;

        // Generar estrellas en arcos sobre colinas, obstáculos y huecos
        this.stars = [];
        for (let x = 360; x < this.levelLength - 220; x += 200) {
            const overGap = this.isOverGap(x);
            const groundY = overGap ? this.getBaseHeight() : this.getGroundHeight(x);
            const isHigh = overGap || Math.sin(x * 0.015) > 0.25;
            const starY = isHigh ? groundY - 115 - Math.random() * 35 : groundY - 45;
            this.stars.push({
                x: x,
                y: starY,
                collected: false,
                sparkle: Math.random() * Math.PI
            });
        }
    }

    getBaseHeight() {
        const ch = this.canvas ? this.getH() : 0;
        if (!ch) return 340;
        // Mantener la pista siempre por encima de los botones táctiles en móvil, tablet y TV
        return Math.round(ch * 0.56);
    }

    isOverGap(x) {
        if (!this.gaps) return false;
        return this.gaps.some((g) => x >= g.start && x <= g.end);
    }

    getW() {
        return this.canvas.logicalWidth || this.canvas.width;
    }

    getH() {
        return this.canvas.logicalHeight || this.canvas.height;
    }

    setLevel(lvl) {
        this.level = lvl;
        this.resetGame();
    }

    // Curva del terreno suave y ondulada (con transición suave al inicio/meta y rampas antes de huecos)
    getGroundHeight(x) {
        const baseH = this.getBaseHeight();
        if (x < 220) return baseH; // Zona plana de inicio

        const ch = this.canvas ? this.getH() : 0;
        const waveScale = ch && ch < 450 ? 0.65 : 1;

        let wave = 0;
        if (this.level === 1) {
            wave = (Math.sin(x * 0.0042) * 75 + Math.sin(x * 0.012) * 32) * waveScale;
        } else if (this.level === 2) {
            wave = (Math.sin(x * 0.0052) * 95 + Math.cos(x * 0.015) * 44) * waveScale;
        } else {
            wave = (Math.sin(x * 0.0045) * 110 + Math.sin(x * 0.011) * 52) * waveScale;
        }

        // Suavizado al salir de la zona plana inicial y al entrar a la meta plana
        let blend = 1;
        if (x < 440) {
            const t = (x - 220) / 220;
            blend = t * t * (3 - 2 * t);
        } else if (x > this.levelLength - 420) {
            const t = Math.max(0, Math.min(1, (this.levelLength - 220 - x) / 200));
            blend = t * t * (3 - 2 * t);
        }

        let h = baseH + wave * blend;

        // Pequeña rampa de despegue justo antes de cada hueco
        if (this.gaps) {
            this.gaps.forEach((g) => {
                if (x >= g.start - 150 && x <= g.start) {
                    const t = (x - (g.start - 150)) / 150;
                    h -= Math.sin(t * Math.PI * 0.5) * 38 * waveScale;
                }
            });
        }

        return h;
    }

    // Obtener la pendiente (inclinación) del terreno
    getGroundSlope(x) {
        const delta = 6;
        const y1 = this.getGroundHeight(x - delta);
        const y2 = this.getGroundHeight(x + delta);
        return Math.atan2(y2 - y1, delta * 2);
    }

    // Salto impulsado (esencial para saltar huecos y obstáculos incluso en subida)
    boostJump() {
        if (this.bike.isGrounded && !this.bike.crashed && !this.gameOver && !this.won) {
            const vxNext = Math.min(12.2, Math.max(5.5, this.bike.vx + 2.6));
            const slopeVy = Math.tan(this.getGroundSlope(this.bike.x)) * vxNext;
            this.bike.vy = Math.max(-16.5, Math.min(-12.2, slopeVy - 12.6));
            this.bike.vx = vxNext;
            this.bike.isGrounded = false;
            this.airRotation = 0;
            if (window.soundController) {
                window.soundController.playJump();
            }
            // Partículas de tierra al saltar
            for (let i = 0; i < 8; i++) {
                this.particles.push({
                    x: this.bike.x,
                    y: this.bike.y + 20,
                    vx: (Math.random() - 0.5) * 4,
                    vy: Math.random() * -3,
                    color: '#8B5A2B',
                    life: 25
                });
            }
        }
    }

    update(dt) {
        const dtFactor = Math.min((dt || 1 / 60) * 60, 2.2);
        const b = this.bike;

        if (this.gameOver) {
            for (let i = this.particles.length - 1; i >= 0; i--) {
                const p = this.particles[i];
                p.x += p.vx * dtFactor;
                p.y += p.vy * dtFactor;
                p.life -= dtFactor;
                if (p.life <= 0) this.particles.splice(i, 1);
            }
            return;
        }

        // FÍSICA DE LA MOTO (Calibrada a 60 FPS independiente de 60/120Hz)
        if (!b.crashed && !this.won) {
            if (b.invulnTimer > 0) b.invulnTimer -= dtFactor;

            // Gravedad
            b.vy += 0.44 * dtFactor;

            // Entrada de controles
            if (this.keys.gas) {
                b.vx += 0.34 * dtFactor;
                b.wheelAngle += 0.35 * dtFactor;
                // Caballito / rotación atrás en el aire
                b.angularVel -= (b.isGrounded ? 0.0022 : 0.0052) * dtFactor;
                if (Math.random() < 0.35) {
                    this.particles.push({
                        x: b.x - Math.cos(b.angle) * 40,
                        y: b.y + 10 - Math.sin(b.angle) * 20,
                        vx: -b.vx * 0.3 + (Math.random() - 0.5) * 1.5,
                        vy: -1 - Math.random() * 1.5,
                        size: 4 + Math.random() * 4,
                        color: 'rgba(230,230,230,0.8)',
                        life: 20
                    });
                }
            } else if (this.keys.brake) {
                if (b.isGrounded) {
                    b.vx *= Math.pow(0.92, dtFactor);
                    if (b.vx < -1.5) b.vx = -1.5;
                } else {
                    // En el aire permite nivelar la nariz hacia abajo
                    b.angularVel += 0.0062 * dtFactor;
                }
            } else {
                b.vx *= Math.pow(0.985, dtFactor);
            }

            if (this.keys.tiltLeft) b.angularVel -= 0.0065 * dtFactor;
            if (this.keys.tiltRight) b.angularVel += 0.0065 * dtFactor;

            // Amortiguación angular
            b.angularVel *= Math.pow(0.92, dtFactor);
            b.angle += b.angularVel * dtFactor;
            if (!b.isGrounded) {
                this.airRotation += b.angularVel * dtFactor;
            }

            // Límites de velocidad
            b.vx = Math.max(-2, Math.min(b.vx, 12.2));

            // Mover moto
            b.x += b.vx * dtFactor;
            if (b.x < 60) { b.x = 60; b.vx = 0; }
            b.y += b.vy * dtFactor;

            // COMPROBACIÓN CON EL SUELO Y HUECOS
            const overGap = this.isOverGap(b.x);
            const groundY = this.getGroundHeight(b.x);
            const slope = this.getGroundSlope(b.x);
            const wheelRadius = 20;
            const abyssY = this.getBaseHeight() + 140;

            if (overGap) {
                b.isGrounded = false;
                b.wheelAngle += b.vx * 0.05 * dtFactor;
                if (b.y > abyssY) {
                    this.triggerCrash('¡AL AGUA! 💦');
                }
            } else if (b.y + wheelRadius >= groundY) {
                const wasAirborne = !b.isGrounded;
                b.y = groundY - wheelRadius;
                b.vy = 0;
                b.isGrounded = true;

                let angleDiff = slope - b.angle;
                while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
                while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;

                // Si aterriza demasiado inclinado (> ~68°), se cae de la moto
                if (Math.abs(angleDiff) > 1.18 && (wasAirborne || Math.abs(b.vx) > 2.5)) {
                    this.triggerCrash('¡CAÍDA! 🙃');
                } else {
                    // Aterrizaje limpio: premiar si hizo una vuelta completa en el aire
                    if (wasAirborne && Math.abs(this.airRotation) >= Math.PI * 1.65) {
                        this.starsCollected += 3;
                        b.vx = Math.min(12.5, b.vx + 2.5);
                        if (window.soundController) window.soundController.playTurbo();
                        this.popups.push({ text: '🔥 ¡ACROBACIA +3 ⭐!', x: b.x, y: b.y - 60, life: 50, color: '#FFD700' });
                    }
                    this.airRotation = 0;
                    b.angle += angleDiff * 0.14 * dtFactor;

                    // Guardar checkpoint seguro lejos de huecos y obstáculos
                    const nearGap = this.gaps.some((g) => b.x >= g.start - 170 && b.x <= g.end + 90);
                    const nearObs = this.obstacles.some((o) => Math.abs(b.x - o.x) < 120);
                    if (!nearGap && !nearObs) {
                        this.safeX = b.x;
                    }
                }
            } else {
                b.isGrounded = false;
                b.wheelAngle += b.vx * 0.05 * dtFactor;
            }

            // COLISIÓN CON OBSTÁCULOS EN PISTA (Rocas / Troncos)
            if (!b.crashed && b.invulnTimer <= 0 && this.obstacles) {
                for (let i = 0; i < this.obstacles.length; i++) {
                    const obs = this.obstacles[i];
                    const obsY = this.getGroundHeight(obs.x);
                    if (Math.abs(b.x - obs.x) < 20 && (b.y + wheelRadius) > (obsY - obs.h + 10)) {
                        this.triggerCrash(obs.type === 'rock' ? '🪨 ¡ROCA!' : '🪵 ¡TRONCO!');
                        break;
                    }
                }
            }

            // Actualizar sonido de motor
            if (window.soundController) {
                window.soundController.updateEngine(Math.abs(b.vx) / 10, this.keys.gas);
            }
        } else if (b.crashed) {
            // Animación de caída y respawn en checkpoint (o Game Over si perdió las 3 vidas)
            b.crashTimer += dtFactor;
            b.vx *= Math.pow(0.90, dtFactor);
            b.x += b.vx * dtFactor;
            b.angle += 0.08 * dtFactor;

            if (!this.isOverGap(b.x)) {
                const groundY = this.getGroundHeight(b.x);
                if (b.y < groundY - 20) {
                    b.vy += 0.35 * dtFactor;
                    b.y += b.vy * dtFactor;
                } else {
                    b.y = groundY - 20;
                }
            } else {
                b.vy += 0.35 * dtFactor;
                b.y += b.vy * dtFactor;
            }

            if (b.crashTimer > 55) {
                b.crashed = false;
                b.crashTimer = 0;
                if (this.lives <= 0) {
                    this.gameOver = true;
                    if (window.soundController) {
                        window.soundController.stopEngine();
                    }
                } else {
                    // Reaparecer en el último punto seguro antes del peligro
                    b.x = Math.max(120, this.safeX - 40);
                    b.y = this.getGroundHeight(b.x) - 22;
                    b.vx = 0;
                    b.vy = 0;
                    b.angle = this.getGroundSlope(b.x);
                    b.angularVel = 0;
                    b.invulnTimer = 50;
                    this.airRotation = 0;
                    if (window.soundController) {
                        window.soundController.playJump();
                    }
                }
            }
        }

        // RECOLECCIÓN DE ESTRELLAS
        this.stars.forEach((star) => {
            if (!star.collected) {
                const dist = Math.hypot(b.x - star.x, b.y - star.y);
                if (dist < 48) {
                    star.collected = true;
                    this.starsCollected++;
                    if (window.soundController) {
                        window.soundController.playStar();
                    }
                    // Chispas de colores
                    for (let i = 0; i < 7; i++) {
                        this.particles.push({
                            x: star.x,
                            y: star.y,
                            vx: (Math.random() - 0.5) * 6,
                            vy: (Math.random() - 0.5) * 6,
                            color: '#FFD700',
                            size: 4 + Math.random() * 3,
                            life: 20
                        });
                    }
                }
            }
        });

        // VERIFICAR META
        if (b.x >= this.levelLength && !this.won) {
            this.won = true;
            b.vx = 2; // Desacelera despacio
            if (window.soundController) {
                window.soundController.playWin();
            }
            // Lanzar confeti
            for (let i = 0; i < 70; i++) {
                this.confetti.push({
                    x: b.x + (Math.random() - 0.5) * 300,
                    y: b.y - 200 - Math.random() * 100,
                    vx: (Math.random() - 0.5) * 4,
                    vy: 1 + Math.random() * 3,
                    color: ['#FF3B30', '#007AFF', '#34C759', '#FFCC00', '#FF2D55', '#AF52DE'][Math.floor(Math.random() * 6)],
                    size: 7 + Math.random() * 6,
                    rotation: Math.random() * Math.PI
                });
            }
        }

        // Actualizar confeti
        this.confetti.forEach((c) => {
            c.y += c.vy;
            c.x += c.vx;
            c.rotation += 0.05;
        });

        // Actualizar partículas
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.life--;
            if (p.life <= 0) {
                this.particles.splice(i, 1);
            }
        }

        // Actualizar popups flotantes
        for (let i = this.popups.length - 1; i >= 0; i--) {
            this.popups[i].y -= 0.8 * dtFactor;
            this.popups[i].life -= dtFactor;
            if (this.popups[i].life <= 0) this.popups.splice(i, 1);
        }

        // Suave seguimiento de cámara (horizontal + vertical para no perder la moto abajo)
        const h = this.getH() || 540;
        const targetCamX = b.x - this.getW() * 0.35;
        this.cameraX += (targetCamX - this.cameraX) * 0.1;

        const targetCamY = b.y - h * 0.56;
        const minCamY = -180;
        const maxCamY = this.getBaseHeight() + 140 - h * 0.62;
        const clampedCamY = Math.max(minCamY, Math.min(maxCamY, targetCamY));
        this.cameraY = (this.cameraY || 0) + (clampedCamY - (this.cameraY || 0)) * 0.12;
    }

    triggerCrash(msg = '💥 ¡CAÍDA!') {
        if (this.bike.crashed || this.won || this.gameOver) return;
        this.bike.crashed = true;
        this.bike.crashTimer = 0;
        this.bike.vy = -5.5;
        this.bike.vx = -Math.max(2, this.bike.vx * 0.35);
        this.lives = Math.max(0, this.lives - 1);
        this.popups.push({ text: msg, x: this.bike.x, y: this.bike.y - 50, life: 48, color: '#FF3B30' });
        if (window.soundController) {
            if (msg.indexOf('AGUA') !== -1) window.soundController.playSplash();
            else window.soundController.playOops();
        }
    }

    draw() {
        const ctx = this.ctx;
        const w = this.getW();
        const h = this.getH();
        if (!w || !h) return;

        ctx.clearRect(0, 0, w, h);

        // 1. Cielo con degradado alegre
        const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
        if (this.level === 1) {
            skyGrad.addColorStop(0, '#5AC8FA'); // Azul cielo brillante
            skyGrad.addColorStop(0.7, '#D4F0FF');
            skyGrad.addColorStop(1, '#E8F8FF');
        } else if (this.level === 2) {
            skyGrad.addColorStop(0, '#FF9500'); // Atardecer cálido
            skyGrad.addColorStop(0.6, '#FFCC00');
            skyGrad.addColorStop(1, '#FFF5C2');
        } else {
            skyGrad.addColorStop(0, '#4A90E2'); // Nieve mágica
            skyGrad.addColorStop(0.6, '#99C7FB');
            skyGrad.addColorStop(1, '#FFFFFF');
        }
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, w, h);

        // Sol sonriente (despejado de la píldora NIVEL)
        const sunX = w < 780 ? Math.max(w * 0.72, w - 210) : w - 265;
        const sunY = h < 450 ? 112 : 128;
        this.drawSmilingSun(ctx, sunX, sunY);

        // Nubes esponjosas (parallax)
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        this.clouds.forEach((cloud) => {
            const screenX = cloud.x - this.cameraX * 0.2;
            // Repetir nubes si se salen
            const cx = ((screenX % (w + 400)) + w + 400) % (w + 400) - 100;
            this.drawCloud(ctx, cx, cloud.y, cloud.size);
        });

        const camY = this.cameraY || 0;

        // 2. Colinas de fondo (segundo plano con parallax)
        ctx.save();
        ctx.translate(-this.cameraX * 0.4, -camY * 0.25);
        this.drawBackgroundHills(ctx, w, h);
        ctx.restore();

        // 3. Terreno principal en primer plano
        ctx.save();
        ctx.translate(-this.cameraX, -camY);

        this.drawGround(ctx, w, h);

        // Decoraciones: Flores, árboles o muñecos de nieve
        this.drawScenery(ctx);

        // Obstáculos sobre la pista (rocas / troncos)
        this.drawObstacles(ctx);

        // Estrellas coleccionables
        this.stars.forEach((star) => {
            if (!star.collected) {
                this.drawStar(ctx, star.x, star.y, star.sparkle);
                star.sparkle += 0.05;
            }
        });

        // Línea de Meta (Banderines y Arco de Globos)
        this.drawFinishLine(ctx, this.levelLength);

        // Partículas
        this.particles.forEach((p) => {
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size || 3, 0, Math.PI * 2);
            ctx.fill();
        });

        // Moto y Piloto (parpadea suavemente sin desaparecer al reaparecer)
        const b = this.bike;
        ctx.save();
        if (b.invulnTimer > 0 && Math.floor(b.invulnTimer / 5) % 2 !== 0) {
            ctx.globalAlpha = 0.45;
        }
        drawSideMotorcycle(ctx, b.x, b.y, b.angle, b.wheelAngle, 0, this.keys.gas);
        ctx.restore();

        // Popups de acrobacias / choques
        if (this.popups) {
            this.popups.forEach((pop) => {
                ctx.save();
                ctx.font = 'italic 900 22px "Exo 2", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillStyle = pop.color || '#FF3B30';
                ctx.strokeStyle = '#FFFFFF';
                ctx.lineWidth = 4;
                ctx.strokeText(pop.text, pop.x, pop.y);
                ctx.fillText(pop.text, pop.x, pop.y);
                ctx.restore();
            });
        }

        // Confeti de victoria
        if (this.won) {
            this.confetti.forEach((c) => {
                ctx.save();
                ctx.translate(c.x, c.y);
                ctx.rotate(c.rotation);
                ctx.fillStyle = c.color;
                ctx.fillRect(-c.size / 2, -c.size / 2, c.size, c.size * 1.3);
                ctx.restore();
            });
        }

        ctx.restore();

        // 4. Interfaz Superior (HUD amigable para niños)
        this.drawHUD(ctx, w);

        // Cartel de victoria o Game Over
        if (this.won) {
            this.drawWinBanner(ctx, w, h);
        } else if (this.gameOver) {
            this.drawGameOverBanner(ctx, w, h);
        }
    }

    drawSmilingSun(ctx, x, y) {
        ctx.save();
        // Rayos
        ctx.strokeStyle = '#FFE066';
        ctx.lineWidth = 4;
        for (let i = 0; i < 8; i++) {
            const a = (i * Math.PI) / 4;
            ctx.beginPath();
            ctx.moveTo(x + Math.cos(a) * 38, y + Math.sin(a) * 38);
            ctx.lineTo(x + Math.cos(a) * 52, y + Math.sin(a) * 52);
            ctx.stroke();
        }

        // Cuerpo del sol
        ctx.fillStyle = '#FFCC00';
        ctx.beginPath();
        ctx.arc(x, y, 35, 0, Math.PI * 2);
        ctx.fill();

        // Mejillas rosadas
        ctx.fillStyle = 'rgba(255, 105, 180, 0.5)';
        ctx.beginPath();
        ctx.arc(x - 14, y + 8, 6, 0, Math.PI * 2);
        ctx.arc(x + 14, y + 8, 6, 0, Math.PI * 2);
        ctx.fill();

        // Ojos felices
        ctx.fillStyle = '#333';
        ctx.beginPath();
        ctx.arc(x - 12, y - 4, 3.5, 0, Math.PI * 2);
        ctx.arc(x + 12, y - 4, 3.5, 0, Math.PI * 2);
        ctx.fill();

        // Sonrisa grande
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x, y + 4, 14, 0.2, Math.PI - 0.2);
        ctx.stroke();

        ctx.restore();
    }

    drawCloud(ctx, x, y, scale) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(scale, scale);
        ctx.beginPath();
        ctx.arc(0, 0, 24, 0, Math.PI * 2);
        ctx.arc(22, -10, 28, 0, Math.PI * 2);
        ctx.arc(50, -4, 22, 0, Math.PI * 2);
        ctx.arc(32, 10, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    drawBackgroundHills(ctx, w, h) {
        const baseH = this.getBaseHeight();
        const bottomY = Math.max(h + 260, baseH + h + 260);
        ctx.fillStyle = this.level === 1 ? '#A8E6CF' : (this.level === 2 ? '#FFD3B6' : '#D0E6FF');
        ctx.beginPath();
        ctx.moveTo(-400, bottomY);
        for (let x = -400; x < this.levelLength + 1000; x += 100) {
            const y = baseH - 22 + Math.sin(x * 0.002) * 52;
            ctx.lineTo(x, y);
        }
        ctx.lineTo(this.levelLength + 1000, bottomY);
        ctx.closePath();
        ctx.fill();
    }

    drawGround(ctx, w, h) {
        const camY = this.cameraY || 0;
        const startX = this.cameraX - 100;
        const endX = this.cameraX + w + 100;
        const bottomY = Math.max(h + 260, camY + h + 380);
        const step = 15;
        const dirtCol = this.level === 1 ? '#8B5A2B' : (this.level === 2 ? '#C68B59' : '#C7D9EC');
        const topCol = this.level === 1 ? '#4CD964' : (this.level === 2 ? '#FFAA33' : '#FFFFFF');

        // Construir tramos sólidos excluyendo los huecos (gaps)
        const spans = [];
        let curStart = startX;
        (this.gaps || []).forEach((g) => {
            if (g.end > curStart && g.start < endX) {
                if (g.start > curStart) {
                    spans.push([curStart, Math.min(endX, g.start)]);
                }
                curStart = Math.max(curStart, g.end);
            }
        });
        if (curStart < endX) {
            spans.push([curStart, endX]);
        }

        // Fondo de agua/precipicio dentro de cada hueco visible
        const waterY = this.getBaseHeight() + (h < 450 ? 54 : 70);
        (this.gaps || []).forEach((g) => {
            if (g.end >= startX && g.start <= endX) {
                ctx.fillStyle = this.level === 2 ? '#5D4037' : '#0288D1';
                ctx.fillRect(g.start - 12, waterY, (g.end - g.start) + 24, bottomY - waterY);
                ctx.fillStyle = this.level === 2 ? '#8D6E63' : '#4FC3F7';
                ctx.fillRect(g.start - 12, waterY, (g.end - g.start) + 24, 10);

                // Señal amarilla de rampa de salto antes del hueco
                const lipY = this.getGroundHeight(g.start - 16);
                ctx.fillStyle = '#FF3B30';
                ctx.fillRect(g.start - 18, lipY - 34, 5, 34);
                ctx.fillStyle = '#FFCC00';
                ctx.beginPath();
                ctx.moveTo(g.start - 26, lipY - 46);
                ctx.lineTo(g.start - 6, lipY - 34);
                ctx.lineTo(g.start - 26, lipY - 22);
                ctx.closePath();
                ctx.fill();
            }
        });

        spans.forEach(([sx, ex]) => {
            ctx.fillStyle = dirtCol;
            ctx.beginPath();
            ctx.moveTo(sx, bottomY);
            for (let x = sx; x <= ex; x += step) {
                ctx.lineTo(x, this.getGroundHeight(x));
            }
            ctx.lineTo(ex, this.getGroundHeight(ex));
            ctx.lineTo(ex, bottomY);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = topCol;
            ctx.beginPath();
            ctx.moveTo(sx, this.getGroundHeight(sx));
            for (let x = sx; x <= ex; x += step) {
                ctx.lineTo(x, this.getGroundHeight(x));
            }
            ctx.lineTo(ex, this.getGroundHeight(ex));
            ctx.lineTo(ex, this.getGroundHeight(ex) + 22);
            for (let x = ex; x >= sx; x -= step) {
                ctx.lineTo(x, this.getGroundHeight(x) + 22);
            }
            ctx.closePath();
            ctx.fill();
        });
    }

    drawObstacles(ctx) {
        if (!this.obstacles) return;
        const startX = Math.max(0, this.cameraX - 80);
        const endX = this.cameraX + this.getW() + 80;
        this.obstacles.forEach((obs) => {
            if (obs.x < startX || obs.x > endX) return;
            const y = this.getGroundHeight(obs.x);
            if (obs.type === 'rock') {
                ctx.fillStyle = this.level === 3 ? '#90CAF9' : '#6D7A86';
                ctx.beginPath();
                ctx.moveTo(obs.x - 20, y + 2);
                ctx.lineTo(obs.x - 10, y - obs.h);
                ctx.lineTo(obs.x + 8, y - obs.h + 4);
                ctx.lineTo(obs.x + 20, y + 2);
                ctx.closePath();
                ctx.fill();
                ctx.strokeStyle = '#37474F';
                ctx.lineWidth = 2.5;
                ctx.stroke();
            } else {
                // Tronco / barril de madera
                ctx.fillStyle = '#795548';
                ctx.beginPath();
                ctx.roundRect(obs.x - 17, y - obs.h, 34, obs.h + 2, 7);
                ctx.fill();
                ctx.strokeStyle = '#4E342E';
                ctx.lineWidth = 2.5;
                ctx.stroke();
                ctx.fillStyle = '#FFD54F';
                ctx.fillRect(obs.x - 14, y - obs.h * 0.6, 28, 5);
            }
        });
    }

    drawScenery(ctx) {
        const startX = this.cameraX - 160;
        const endX = this.cameraX + this.getW() + 120;

        for (let x = Math.floor(startX / 160) * 160; x <= endX; x += 160) {
            if (this.isOverGap(x) || this.isOverGap(x + 60)) continue;
            const y = this.getGroundHeight(x);
            if (this.level === 1) {
                // Margaritas y flores
                this.drawFlower(ctx, x, y - 6);
                if (x % 320 === 0) {
                    this.drawCartoonTree(ctx, x + 60, y);
                }
            } else if (this.level === 2) {
                // Cactus tierno
                if (x % 280 === 0) {
                    this.drawCactus(ctx, x, y);
                }
            } else {
                // Muñequito de nieve
                if (x % 320 === 0) {
                    this.drawSnowman(ctx, x, y);
                }
            }
        }
    }

    drawFlower(ctx, x, y) {
        ctx.fillStyle = '#FF2D55';
        for (let i = 0; i < 5; i++) {
            const a = (i * Math.PI * 2) / 5;
            ctx.beginPath();
            ctx.arc(x + Math.cos(a) * 6, y + Math.sin(a) * 6, 4, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.fillStyle = '#FFCC00';
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
    }

    drawCartoonTree(ctx, x, y) {
        ctx.fillStyle = '#654321';
        ctx.fillRect(x - 8, y - 50, 16, 50);

        ctx.fillStyle = '#34C759';
        ctx.beginPath();
        ctx.arc(x, y - 65, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x - 18, y - 50, 20, 0, Math.PI * 2);
        ctx.arc(x + 18, y - 50, 20, 0, Math.PI * 2);
        ctx.fill();
    }

    drawCactus(ctx, x, y) {
        ctx.fillStyle = '#34C759';
        ctx.beginPath();
        ctx.roundRect(x - 8, y - 55, 16, 55, 8);
        // Brazo izquierdo
        ctx.roundRect(x - 22, y - 42, 16, 8, 4);
        ctx.roundRect(x - 22, y - 52, 8, 14, 4);
        // Brazo derecho
        ctx.roundRect(x + 6, y - 35, 16, 8, 4);
        ctx.roundRect(x + 14, y - 48, 8, 16, 4);
        ctx.fill();
    }

    drawSnowman(ctx, x, y) {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(x, y - 18, 18, 0, Math.PI * 2);
        ctx.arc(x, y - 44, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#D0E6FF';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Nariz de zanahoria
        ctx.fillStyle = '#FF9500';
        ctx.beginPath();
        ctx.moveTo(x, y - 44);
        ctx.lineTo(x + 10, y - 42);
        ctx.lineTo(x, y - 40);
        ctx.fill();

        // Ojos
        ctx.fillStyle = '#222';
        ctx.beginPath();
        ctx.arc(x + 2, y - 47, 2, 0, Math.PI * 2);
        ctx.fill();
    }

    drawStar(ctx, x, y, sparkle) {
        ctx.save();
        ctx.translate(x, y);
        const scale = 1 + Math.sin(sparkle) * 0.15;
        ctx.scale(scale, scale);

        ctx.fillStyle = '#FFD700';
        ctx.strokeStyle = '#FFA500';
        ctx.lineWidth = 3;

        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
            ctx.lineTo(Math.cos((18 + i * 72) * Math.PI / 180) * 16, -Math.sin((18 + i * 72) * Math.PI / 180) * 16);
            ctx.lineTo(Math.cos((54 + i * 72) * Math.PI / 180) * 8, -Math.sin((54 + i * 72) * Math.PI / 180) * 8);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Brillo blanco en la punta
        ctx.fillStyle = '#FFF';
        ctx.beginPath();
        ctx.arc(-2, -5, 2.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    drawFinishLine(ctx, x) {
        const y = this.getGroundHeight(x);

        // Postes del arco
        ctx.fillStyle = '#FF3B30';
        ctx.fillRect(x - 6, y - 150, 12, 150);

        // Cartel de llegada
        ctx.fillStyle = '#FFCC00';
        ctx.strokeStyle = '#FF9500';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(x - 50, y - 180, 100, 36, 10);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#222';
        ctx.font = 'italic 900 18px "Exo 2", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('¡META! 🏁', x, y - 156);

        // Globos flotando
        const balloonColors = ['#FF2D55', '#007AFF', '#FFCC00', '#34C759'];
        balloonColors.forEach((color, i) => {
            const bx = x - 40 + i * 26;
            const by = y - 205 + Math.sin(Date.now() * 0.003 + i) * 8;
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.ellipse(bx, by, 10, 13, 0, 0, Math.PI * 2);
            ctx.fill();

            // Cuerda
            ctx.strokeStyle = '#888';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(bx, by + 13);
            ctx.lineTo(x, y - 180);
            ctx.stroke();
        });
    }

    drawHUD(ctx, w) {
        const h = this.getH() || 540;
        const isMobile = w < 640;
        const isShort = h < 460;
        const compact = isMobile || isShort;

        // Barra de progreso de la pista
        const barW = isMobile ? Math.max(180, w - 56) : Math.min(280, w - 340);
        const barX = (w - barW) / 2;
        const barY = isMobile ? 64 : (isShort ? 18 : 26);

        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        ctx.beginPath();
        ctx.roundRect(barX, barY, barW, 14, 7);
        ctx.fill();

        const progress = Math.min(1, Math.max(0, this.bike.x / this.levelLength));
        ctx.fillStyle = '#34C759';
        ctx.beginPath();
        ctx.roundRect(barX, barY, barW * progress, 14, 7);
        ctx.fill();

        // Mini motito en la barra de progreso
        ctx.font = '15px sans-serif';
        ctx.fillText('🛵', barX + barW * progress, barY + 11);
        ctx.fillText('🏁', barX + barW + 12, barY + 11);

        // Contador de Estrellas (debajo de botón Menú para nunca taparse)
        const pillY = isMobile ? 92 : (isShort ? 50 : 66);
        const starW = compact ? 104 : 145;
        const pillH = compact ? 36 : 48;

        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.strokeStyle = '#FFCC00';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(12, pillY, starW, pillH, pillH / 2);
        ctx.fill();
        ctx.stroke();

        // Estrella dorada grande en el HUD
        this.drawStar(ctx, compact ? 32 : 38, pillY + pillH / 2, 0);

        ctx.fillStyle = '#333';
        ctx.font = compact ? '900 17px "Orbitron", sans-serif' : '900 22px "Orbitron", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`×${this.starsCollected}`, compact ? 54 : 66, pillY + pillH / 2 + 6);

        // Vidas / Corazones en el centro
        const heartsW = compact ? 96 : 124;
        const heartsX = (w - heartsW) / 2;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.strokeStyle = '#FF3B30';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(heartsX, pillY, heartsW, pillH, pillH / 2);
        ctx.fill();
        ctx.stroke();

        ctx.font = compact ? '16px sans-serif' : '21px sans-serif';
        ctx.textAlign = 'center';
        let heartsStr = '';
        for (let i = 0; i < this.maxLives; i++) {
            heartsStr += i < this.lives ? '❤️' : '🖤';
        }
        ctx.fillText(heartsStr, w / 2, pillY + pillH / 2 + 6);

        // Nivel Actual
        const lvlW = compact ? 108 : 150;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.strokeStyle = '#007AFF';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(w - lvlW - 12, pillY, lvlW, pillH, pillH / 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#007AFF';
        ctx.font = compact ? 'italic 900 13.5px "Exo 2", sans-serif' : 'italic 900 18px "Exo 2", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`NIVEL ${this.level}/${this.maxLevel}`, w - lvlW / 2 - 12, pillY + pillH / 2 + 5);
    }

    drawGameOverBanner(ctx, w, h) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
        ctx.fillRect(0, 0, w, h);

        const bannerW = Math.min(500, w - 32);
        const bannerH = 265;
        const bx = (w - bannerW) / 2;
        const by = (h - bannerH) / 2;
        const maxTxtW = bannerW - 36;

        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#FF3B30';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.roundRect(bx, by, bannerW, bannerH, 28);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FF3B30';
        ctx.font = 'italic 900 28px "Exo 2", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('💥 ¡SE ACABARON LAS VIDAS!', w / 2, by + 65, maxTxtW);

        ctx.fillStyle = '#444';
        ctx.font = '700 19px "Titillium Web", sans-serif';
        ctx.fillText('¡Salta los huecos y rocas para llegar a la meta!', w / 2, by + 114, maxTxtW);

        this.retryBtnRect = { x: bx + 36, y: by + 155, w: bannerW - 72, h: 62 };
        ctx.fillStyle = '#007AFF';
        ctx.beginPath();
        ctx.roundRect(this.retryBtnRect.x, this.retryBtnRect.y, this.retryBtnRect.w, this.retryBtnRect.h, 31);
        ctx.fill();
        ctx.strokeStyle = '#0056B3';
        ctx.lineWidth = 4;
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'italic 900 21px "Exo 2", sans-serif';
        ctx.fillText('🔄 ¡INTENTAR DE NUEVO!', w / 2, by + 194, this.retryBtnRect.w - 20);
    }

    drawWinBanner(ctx, w, h) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        ctx.fillRect(0, 0, w, h);

        const bannerW = Math.min(520, w - 32);
        const bannerH = 280;
        const bx = (w - bannerW) / 2;
        const by = (h - bannerH) / 2;
        const maxTxtW = bannerW - 36;

        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#FFCC00';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.roundRect(bx, by, bannerW, bannerH, 28);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#E10600';
        ctx.font = 'italic 900 30px "Exo 2", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🎉 ¡GENIAL! ¡GANASTE! 🎉', w / 2, by + 65, maxTxtW);

        ctx.fillStyle = '#333';
        ctx.font = '700 21px "Titillium Web", sans-serif';
        ctx.fillText(`Juntaste ${this.starsCollected} estrellas ⭐`, w / 2, by + 120, maxTxtW);

        // Botón Siguiente Nivel o Jugar de Nuevo
        const btnNextText = this.level < this.maxLevel ? '🚀 ¡SIGUIENTE NIVEL!' : '⭐ ¡VOLVER A JUGAR!';
        this.nextLevelBtnRect = { x: bx + 36, y: by + 160, w: bannerW - 72, h: 65 };

        ctx.fillStyle = '#34C759';
        ctx.beginPath();
        ctx.roundRect(this.nextLevelBtnRect.x, this.nextLevelBtnRect.y, this.nextLevelBtnRect.w, this.nextLevelBtnRect.h, 30);
        ctx.fill();
        ctx.strokeStyle = '#28A745';
        ctx.lineWidth = 4;
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'italic 900 21px "Exo 2", sans-serif';
        ctx.fillText(btnNextText, w / 2, by + 202, this.nextLevelBtnRect.w - 20);
    }

    handleClick(x, y) {
        if (this.won && this.nextLevelBtnRect) {
            const r = this.nextLevelBtnRect;
            if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
                if (this.level < this.maxLevel) {
                    this.setLevel(this.level + 1);
                } else {
                    this.setLevel(1);
                }
                return true;
            }
        }
        if (this.gameOver && this.retryBtnRect) {
            const r = this.retryBtnRect;
            if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
                this.resetGame();
                if (window.soundController) {
                    window.soundController.startEngine();
                }
                return true;
            }
        }
        return false;
    }
}

window.HillsGame = HillsGame;
