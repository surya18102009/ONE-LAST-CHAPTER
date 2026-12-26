/* ============================================================
   ONE LAST CHAPTER | CLASS OF 2027 — SHARED INTERACTIVE ENGINE
   ============================================================ */

(function () {
    "use strict";

    const STORAGE_KEY = "olc_2027_state_v1";

    /* ---------------- CHAPTERS ---------------- */

    const CHAPTERS = [
        { key: "index", num: "I", title: "Threshold", url: "index.html" },
        { key: "scanner", num: "II", title: "The Gate", url: "scanner.html" },
        { key: "surprise", num: "III", title: "The Letter", url: "surprise.html" },
        { key: "memories", num: "IV", title: "Memories", url: "memories.html" },
        { key: "finalvalley", num: "V", title: "Final Valley", url: "finalvalley.html" },
        { key: "chat", num: "VI", title: "Be In Touch", url: "chat.html" }
    ];

    const ALL_SPARKS = [
        { id: "threshold_aura", chapter: "I", name: "Golden Pulse", hint: "Tap 'CLASS OF 2027' or awaken the crest on Page I" },
        { id: "gate_ping", chapter: "II", name: "Sonar Echo", hint: "Tap the glowing scanner reticle on Page II" },
        { id: "letter_seat", chapter: "III", name: "Starlight Name", hint: "Open the letter & star a classmate on Page III" },
        { id: "memory_flash", chapter: "IV", name: "Polaroid Keepsake", hint: "Flip a photo or snap the throwback camera on Page IV" },
        { id: "valley_lantern", chapter: "V", name: "Sky Lantern", hint: "Light & release a wish lantern in The Final Valley" },
        { id: "chat_connect", chapter: "VI", name: "Be In Touch", hint: "Send a message or add your socials in Chapter VI" }
    ];

    function defaultState() {
        return {
            unlocked: ["index"],
            sparks: [],
            soundOn: true,
            selectedName: "",
            starredNames: [],
            photoReactions: {},
            photoNotes: {},
            lanterns: [],
            resonatedParagraphs: [],
            contacts: [],
            chatMessages: []
        };
    }

    function loadState() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return defaultState();

            const parsed = JSON.parse(raw);
            return Object.assign(defaultState(), parsed || {});
        } catch (e) {
            return defaultState();
        }
    }

    function saveState(state) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch (e) {}
    }

    let state = loadState();

    /* ---------------- WEB AUDIO SYNTHESIZER ---------------- */

    const Sound = {
        ctx: null,

        ensureCtx() {
            if (!state.soundOn) return null;

            if (!this.ctx) {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (!AudioCtx) return null;
                this.ctx = new AudioCtx();
            }

            if (this.ctx.state === "suspended") {
                this.ctx.resume().catch(() => {});
            }

            return this.ctx;
        },

        playTone(freq, duration = 0.35, type = "sine", volume = 0.07, delay = 0) {
            const ctx = this.ensureCtx();
            if (!ctx) return;

            const now = ctx.currentTime + delay;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = type;
            osc.frequency.setValueAtTime(freq, now);

            gain.gain.setValueAtTime(0.0001, now);
            gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

            osc.connect(gain);
            gain.connect(ctx.destination);

            osc.start(now);
            osc.stop(now + duration + 0.03);
        },

        play(kind) {
            if (!state.soundOn) return;

            const pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

            switch (kind) {
                case "hover":
                    this.playTone(pentatonic[Math.floor(Math.random() * pentatonic.length)], 0.14, "sine", 0.025);
                    break;

                case "chime": {
                    const note = pentatonic[Math.floor(Math.random() * pentatonic.length)];
                    this.playTone(note, 0.55, "triangle", 0.06);
                    this.playTone(note * 1.5, 0.45, "sine", 0.03, 0.06);
                    break;
                }

                case "spark":
                    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
                        this.playTone(f, 0.45, "triangle", 0.065, i * 0.06);
                    });
                    break;

                case "unlock":
                    [392.0, 493.88, 587.33, 783.99, 987.77].forEach((f, i) => {
                        this.playTone(f, 0.65, "triangle", 0.075, i * 0.075);
                    });
                    break;

                case "paper":
                    this.playTone(329.63, 0.4, "sine", 0.045);
                    this.playTone(440.0, 0.55, "triangle", 0.05, 0.09);
                    this.playTone(659.25, 0.65, "sine", 0.04, 0.18);
                    break;

                case "sonar":
                    this.playTone(880, 0.35, "sine", 0.055);
                    this.playTone(1318.5, 0.5, "sine", 0.03, 0.08);
                    break;

                case "lantern":
                    this.playTone(440, 0.7, "sine", 0.05);
                    this.playTone(554.37, 0.8, "triangle", 0.045, 0.09);
                    this.playTone(659.25, 1.0, "sine", 0.04, 0.18);
                    break;

                case "shutter": {
                    const ctx = this.ensureCtx();
                    if (!ctx) return;

                    const bufferSize = ctx.sampleRate * 0.06;
                    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
                    const data = buffer.getChannelData(0);

                    for (let i = 0; i < bufferSize; i++) {
                        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.25));
                    }

                    const noise = ctx.createBufferSource();
                    noise.buffer = buffer;

                    const gain = ctx.createGain();
                    gain.gain.value = 0.12;

                    noise.connect(gain);
                    gain.connect(ctx.destination);
                    noise.start();

                    this.playTone(1200, 0.08, "square", 0.03, 0.02);
                    break;
                }

                case "error":
                    this.playTone(220, 0.2, "sawtooth", 0.04);
                    this.playTone(185, 0.25, "sawtooth", 0.035, 0.1);
                    break;

                default:
                    this.playTone(659.25, 0.25, "sine", 0.045);
            }
        },

        toggle() {
            state.soundOn = !state.soundOn;
            saveState(state);

            const btn = document.getElementById("hud-sound-btn");

            if (btn) {
                btn.classList.toggle("playing", state.soundOn);

                const label = btn.querySelector(".sound-label");
                if (label) label.textContent = state.soundOn ? "SOUND ON" : "MUTED";
            }

            if (state.soundOn) {
                this.play("chime");
                showToast("♪ Nostalgia chimes enabled", "emerald");
            } else {
                showToast("Sound muted");
            }
        }
    };

    /* ---------------- TOAST & FLOATING EMOTES ---------------- */

    function showToast(message, variant = "gold") {
        let container = document.getElementById("journey-toast-container");

        if (!container) {
            container = document.createElement("div");
            container.id = "journey-toast-container";
            document.body.appendChild(container);
        }

        const toast = document.createElement("div");
        toast.className = "journey-toast" + (variant === "emerald" ? " emerald" : "");
        toast.textContent = message;
        container.appendChild(toast);

        setTimeout(() => {
            toast.classList.add("out");
            setTimeout(() => toast.remove(), 380);
        }, 2600);
    }

    function floatText(x, y, text, color = "#d4af37") {
        const el = document.createElement("div");
        el.className = "float-emote";
        el.style.left = x + "px";
        el.style.top = y + "px";
        el.style.color = color;
        el.textContent = text;
        document.body.appendChild(el);
        setTimeout(() => el.remove(), 1200);
    }

    /* ---------------- CANVAS PARTICLE ENGINE ---------------- */

    const CanvasFX = {
        canvas: null,
        ctx: null,
        mode: "constellation",
        particles: [],
        bursts: [],
        lanterns: [],
        pointer: { x: -9999, y: -9999, active: false },
        rafId: null,

        init(mode) {
            this.mode = mode || "constellation";
            this.canvas = document.getElementById("journey-canvas");

            if (!this.canvas) {
                this.canvas = document.createElement("canvas");
                this.canvas.id = "journey-canvas";
                document.body.prepend(this.canvas);
            }

            this.ctx = this.canvas.getContext("2d");
            this.resize();
            this.seedParticles();

            window.addEventListener("resize", () => {
                this.resize();
                this.seedParticles();
            });

            window.addEventListener("pointermove", (e) => {
                this.pointer.x = e.clientX;
                this.pointer.y = e.clientY;
                this.pointer.active = true;
            });

            window.addEventListener("pointerleave", () => {
                this.pointer.active = false;
            });

            if (this.mode === "lanterns") {
                this.seedAmbientLanterns();
            }

            const reduceMotion = window.matchMedia &&
                window.matchMedia("(prefers-reduced-motion: reduce)").matches;

            if (!reduceMotion) {
                this.loop();
            }
        },

        resize() {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);

            this.w = window.innerWidth;
            this.h = window.innerHeight;

            this.canvas.width = this.w * dpr;
            this.canvas.height = this.h * dpr;

            this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        },

        seedParticles() {
            const count = Math.min(
                68,
                Math.max(26, Math.floor((this.w * this.h) / 22000))
            );

            this.particles = [];

            for (let i = 0; i < count; i++) {
                const isEmerald = Math.random() < 0.28;

                this.particles.push({
                    x: Math.random() * this.w,
                    y: Math.random() * this.h,
                    vx: (Math.random() - 0.5) * 0.45,
                    vy: this.mode === "embers" || this.mode === "lanterns"
                        ? -(0.25 + Math.random() * 0.6)
                        : (Math.random() - 0.5) * 0.45,
                    r: 1.1 + Math.random() * 2.1,
                    alpha: 0.25 + Math.random() * 0.6,
                    twinkle: Math.random() * Math.PI * 2,
                    color: isEmerald ? "0, 255, 136" : "212, 175, 55"
                });
            }
        },

        seedAmbientLanterns() {
            const saved = state.lanterns || [];

            for (let i = 0; i < 7; i++) {
                const text = saved[i] ? saved[i].text : "";

                this.lanterns.push(
                    this.createLantern(
                        Math.random() * this.w,
                        this.h * (0.25 + Math.random() * 0.85),
                        text,
                        false
                    )
                );
            }
        },

        createLantern(x, y, text = "", highlight = true) {
            return {
                x,
                y,
                vx: (Math.random() - 0.5) * 0.28,
                vy: -(0.45 + Math.random() * 0.45),
                wobble: Math.random() * Math.PI * 2,
                size: highlight ? 15 : 10 + Math.random() * 4,
                text,
                highlight,
                alpha: highlight ? 1 : 0.72
            };
        },

        launchLantern(text = "", x = null) {
            const lx = x !== null
                ? x
                : (this.w * (0.18 + Math.random() * 0.64));

            const ly = this.h - 40;

            this.lanterns.push(this.createLantern(lx, ly, text, true));
            this.burst(lx, ly, 16, "gold");
        },

        syncLanterns(items) {
            if (!Array.isArray(items) || items.length === 0) return;

            const capped = items.slice(0, 14);

            for (let i = 0; i < capped.length; i++) {
                const label = capped[i].author
                    ? `${capped[i].text} — ${capped[i].author}`
                    : capped[i].text;

                if (this.lanterns[i]) {
                    this.lanterns[i].text = label;
                } else {
                    this.lanterns.push(
                        this.createLantern(
                            this.w * (0.12 + Math.random() * 0.76),
                            this.h * (0.15 + Math.random() * 0.8),
                            label,
                            false
                        )
                    );
                }
            }
        },

        burst(x, y, count = 14, palette = "mixed") {
            for (let i = 0; i < count; i++) {
                const angle = (Math.PI * 2 * i) / count +
                    (Math.random() - 0.5) * 0.4;

                const speed = 1.4 + Math.random() * 3.8;

                const isEmerald = palette === "emerald" ||
                    (palette === "mixed" && Math.random() < 0.35);

                this.bursts.push({
                    x,
                    y,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed,
                    r: 1.5 + Math.random() * 2.5,
                    life: 1,
                    decay: 0.018 + Math.random() * 0.02,
                    color: isEmerald ? "0, 255, 136" : "244, 211, 110"
                });
            }
        },

        loop() {
            const ctx = this.ctx;
            ctx.clearRect(0, 0, this.w, this.h);

            for (let i = 0; i < this.particles.length; i++) {
                const p = this.particles[i];
                p.twinkle += 0.03;

                if (this.pointer.active) {
                    const dx = this.pointer.x - p.x;
                    const dy = this.pointer.y - p.y;
                    const dist = Math.hypot(dx, dy);

                    if (dist < 140 && dist > 4) {
                        const pull = (1 - dist / 140) * 0.03;
                        p.vx += (dx / dist) * pull;
                        p.vy += (dy / dist) * pull;
                    }
                }

                p.vx *= 0.992;

                if (this.mode === "embers" || this.mode === "lanterns") {
                    p.vy = p.vy * 0.99 - 0.004;
                } else {
                    p.vy *= 0.992;
                }

                p.x += p.vx;
                p.y += p.vy;

                if (p.x < -10) p.x = this.w + 10;
                if (p.x > this.w + 10) p.x = -10;
                if (p.y < -10) p.y = this.h + 10;
                if (p.y > this.h + 10) p.y = -10;

                const a = p.alpha * (0.65 + 0.35 * Math.sin(p.twinkle));

                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(${p.color}, ${a.toFixed(2)})`;
                ctx.fill();

                if (this.mode === "constellation" || this.mode === "memories") {
                    for (let j = i + 1; j < this.particles.length; j++) {
                        const q = this.particles[j];
                        const d = Math.hypot(p.x - q.x, p.y - q.y);

                        if (d < 95) {
                            ctx.beginPath();
                            ctx.moveTo(p.x, p.y);
                            ctx.lineTo(q.x, q.y);

                            ctx.strokeStyle =
                                `rgba(212, 175, 55, ${(0.11 * (1 - d / 95)).toFixed(3)})`;

                            ctx.lineWidth = 0.6;
                            ctx.stroke();
                        }
                    }

                    if (this.pointer.active) {
                        const dp = Math.hypot(
                            p.x - this.pointer.x,
                            p.y - this.pointer.y
                        );

                        if (dp < 130) {
                            ctx.beginPath();
                            ctx.moveTo(p.x, p.y);
                            ctx.lineTo(this.pointer.x, this.pointer.y);

                            ctx.strokeStyle =
                                `rgba(0, 255, 136, ${(0.18 * (1 - dp / 130)).toFixed(3)})`;

                            ctx.lineWidth = 0.7;
                            ctx.stroke();
                        }
                    }
                }
            }

            for (let i = this.lanterns.length - 1; i >= 0; i--) {
                const l = this.lanterns[i];

                l.wobble += 0.025;
                l.x += l.vx + Math.sin(l.wobble) * 0.25;
                l.y += l.vy;

                if (l.y < -60) {
                    if (l.highlight) {
                        l.y = this.h + 40;
                        l.x = this.w * (0.15 + Math.random() * 0.7);
                    } else {
                        l.y = this.h + 30;
                        l.x = Math.random() * this.w;
                    }
                }

                const grad = ctx.createRadialGradient(
                    l.x, l.y, 1,
                    l.x, l.y, l.size * 2.6
                );

                grad.addColorStop(0, `rgba(255, 220, 120, ${0.42 * l.alpha})`);
                grad.addColorStop(0.5, `rgba(212, 175, 55, ${0.14 * l.alpha})`);
                grad.addColorStop(1, "rgba(212, 175, 55, 0)");

                ctx.fillStyle = grad;
                ctx.beginPath();
                ctx.arc(l.x, l.y, l.size * 2.6, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = l.highlight
                    ? "rgba(244, 211, 110, 0.85)"
                    : "rgba(212, 175, 55, 0.65)";

                ctx.beginPath();

                if (typeof ctx.roundRect === "function") {
                    ctx.roundRect(
                        l.x - l.size * 0.45,
                        l.y - l.size * 0.65,
                        l.size * 0.9,
                        l.size * 1.15,
                        3
                    );
                } else {
                    ctx.rect(
                        l.x - l.size * 0.45,
                        l.y - l.size * 0.65,
                        l.size * 0.9,
                        l.size * 1.15
                    );
                }

                ctx.fill();

                ctx.fillStyle = "#fff6cc";
                ctx.beginPath();
                ctx.arc(l.x, l.y + l.size * 0.25, l.size * 0.16, 0, Math.PI * 2);
                ctx.fill();

                if (l.text) {
                    ctx.font = "11px Georgia, serif";
                    ctx.fillStyle = "rgba(0, 255, 136, 0.78)";
                    ctx.textAlign = "center";
                    ctx.fillText(l.text, l.x, l.y + l.size * 1.35);
                }
            }

            for (let i = this.bursts.length - 1; i >= 0; i--) {
                const b = this.bursts[i];

                b.x += b.vx;
                b.y += b.vy;
                b.vx *= 0.96;
                b.vy *= 0.96;
                b.life -= b.decay;

                if (b.life <= 0) {
                    this.bursts.splice(i, 1);
                    continue;
                }

                ctx.beginPath();
                ctx.arc(b.x, b.y, b.r * b.life, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(${b.color}, ${b.life.toFixed(2)})`;
                ctx.fill();
            }

            this.rafId = requestAnimationFrame(() => this.loop());
        }
    };

    /* ---------------- SPARKS SYSTEM ---------------- */

    const Sparks = {
        collect(id, label) {
            if (!state.sparks.includes(id)) {
                state.sparks.push(id);
                saveState(state);
                Sound.play("spark");

                showToast(
                    `✦ Memory Spark Unlocked: ${label} (${state.sparks.length}/${ALL_SPARKS.length})`,
                    "emerald"
                );

                this.updateBadge();
                return true;
            }

            return false;
        },

        updateBadge() {
            const countEl = document.getElementById("hud-sparks-count");

            if (countEl) {
                countEl.textContent =
                    `${state.sparks.length}/${ALL_SPARKS.length}`;
            }
        },

        openModal() {
            Sound.play("chime");

            let modal = document.getElementById("sparks-modal");

            if (!modal) {
                modal = document.createElement("div");
                modal.id = "sparks-modal";

                modal.addEventListener("click", (e) => {
                    if (e.target === modal) {
                        modal.classList.remove("open");
                    }
                });

                document.body.appendChild(modal);
            }

            const itemsHtml = ALL_SPARKS.map((sp) => {
                const found = state.sparks.includes(sp.id);

                return `
                    <div class="spark-item ${found ? "found" : ""}">
                        <div>
                            <div style="font-weight:bold; color:${found ? "#00ff88" : "#ccc"}; margin-bottom:2px;">
                                ${found ? "✦" : "✧"} Chapter ${sp.chapter}: ${sp.name}
                            </div>
                            <div style="font-size:11px; color:${found ? "#a8e6c5" : "#777"};">
                                ${found ? "Discovered & saved to your 2027 keepsake" : sp.hint}
                            </div>
                        </div>
                        <span class="spark-badge">${found ? "FOUND" : "LOCKED"}</span>
                    </div>
                `;
            }).join("");

            const nameLine = state.selectedName
                ? `Traveler: <span style="color:#d4af37;">${state.selectedName}</span> • `
                : "";

            modal.innerHTML = `
                <div class="sparks-card">
                    <h3>MEMORY SPARKS</h3>
                    <div class="sparks-sub">${nameLine}${state.sparks.length} OF ${ALL_SPARKS.length} COLLECTED</div>
                    <div class="sparks-list">${itemsHtml}</div>
                    <button class="sparks-close" id="sparks-close-btn">CLOSE</button>
                </div>
            `;

            modal.classList.add("open");

            document.getElementById("sparks-close-btn").onclick = () => {
                modal.classList.remove("open");
            };
        }
    };

    /* ---------------- HUD & TRANSITION CURTAIN ---------------- */

    function injectCurtain(crestText = "ONE LAST CHAPTER • 2027") {
        if (document.getElementById("journey-curtain")) return;

        const curtain = document.createElement("div");
        curtain.id = "journey-curtain";
        curtain.innerHTML = `<div class="curtain-crest">${crestText}</div>`;

        document.body.appendChild(curtain);

        requestAnimationFrame(() => {
            setTimeout(() => curtain.classList.add("revealed"), 40);
        });
    }

    function injectHUD(currentPage) {
        if (document.querySelector(".journey-hud")) return;

        if (!state.unlocked.includes(currentPage)) {
            state.unlocked.push(currentPage);
            saveState(state);
        }

        const hud = document.createElement("div");
        hud.className = "journey-hud";

        const stepsHtml = CHAPTERS.map((ch) => {
            const isCurrent = ch.key === currentPage;
            const isUnlocked = state.unlocked.includes(ch.key);

            const cls = isCurrent
                ? "current"
                : (isUnlocked ? "unlocked" : "locked");

            const href = isUnlocked && !isCurrent ? ch.url : "#";

            const clickAttr = isUnlocked && !isCurrent
                ? `onclick="event.preventDefault(); Journey.navigate('${ch.url}')"`
                : `onclick="event.preventDefault()"`;

            return `
                <a class="chapter-step ${cls}"
                   href="${href}"
                   title="Chapter ${ch.num}: ${ch.title}"
                   ${clickAttr}>${ch.num}</a>
            `;
        }).join("");

        hud.innerHTML = `
            <div class="hud-group">
                <div class="chapter-trail" aria-label="Journey chapters">
                    ${stepsHtml}
                </div>
                ${state.selectedName
                    ? `<span id="hud-name-badge" class="hud-pill" title="Your selected Class of 2027 name">✦ ${state.selectedName.toUpperCase()}</span>`
                    : ""}
            </div>

            <div class="hud-group">
                <button type="button" class="hud-pill emerald" id="hud-sparks-btn" title="View collected Memory Sparks">
                    <span class="hud-dot"></span>
                    <span>SPARKS <strong id="hud-sparks-count">${state.sparks.length}/${ALL_SPARKS.length}</strong></span>
                </button>

                <button type="button" class="hud-pill ${state.soundOn ? "playing" : ""}" id="hud-sound-btn" title="Toggle interactive chimes">
                    <span class="sound-bars"><span></span><span></span><span></span></span>
                    <span class="sound-label">${state.soundOn ? "SOUND ON" : "MUTED"}</span>
                </button>
            </div>
        `;

        document.body.appendChild(hud);

        document.getElementById("hud-sound-btn").addEventListener("click", (e) => {
            e.stopPropagation();
            Sound.toggle();
        });

        document.getElementById("hud-sparks-btn").addEventListener("click", (e) => {
            e.stopPropagation();
            Sparks.openModal();
        });
    }

    function setupPointerEffects() {
        const halo = document.createElement("div");
        halo.id = "cursor-halo";
        document.body.appendChild(halo);

        window.addEventListener("pointermove", (e) => {
            if (e.pointerType === "mouse") {
                halo.style.left = e.clientX + "px";
                halo.style.top = e.clientY + "px";
                halo.classList.add("active");

                const target = e.target.closest(
                    "button, a, .interactive-card"
                );

                halo.classList.toggle("hovering", !!target);
            }
        });

        document.addEventListener("pointerdown", (e) => {
            if (e.target.closest(".journey-hud, #sparks-modal")) return;

            const ripple = document.createElement("div");
            ripple.className = "click-ripple";
            ripple.style.left = e.clientX + "px";
            ripple.style.top = e.clientY + "px";

            document.body.appendChild(ripple);
            setTimeout(() => ripple.remove(), 720);
        });

        document.querySelectorAll(".magnetic-btn").forEach((btn) => {
            btn.addEventListener("mousemove", (e) => {
                const rect = btn.getBoundingClientRect();

                const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.22;
                const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.22;

                btn.style.transform =
                    `translate(${dx}px, ${dy}px) scale(1.04)`;
            });

            btn.addEventListener("mouseleave", () => {
                btn.style.transform = "";
            });
        });
    }

    function navigate(url, delayMs = 380, loaderText = null) {
        const curtain = document.getElementById("journey-curtain");

        Sound.play("chime");

        if (curtain) {
            const crest = curtain.querySelector(".curtain-crest");

            if (crest) {
                crest.textContent = loaderText ||
                    (url.includes("chat.html")
                        ? "BE IN TOUCH • 2027"
                        : "ONE LAST CHAPTER • 2027");
            }

            curtain.classList.remove("revealed");
            curtain.classList.add("leaving");
        }

        setTimeout(() => {
            window.location.href = url;
        }, delayMs);
    }

    /* ---------------- FIREBASE DB BRIDGE ---------------- */

    const DB = {
        ready: false,
        failed: false,
        failReason: "",
        mod: null,
        queue: [],

        init() {
            if (this.ready || this.failed || this.loading) return;

            this.loading = true;

            import("./firebase-db.js?v=202703")
                .then((mod) => {
                    this.mod = mod;
                    this.ready = true;
                    this.loading = false;

                    this.queue.forEach((fn) => {
                        try {
                            fn(mod);
                        } catch (e) {
                            console.error("[DB] Queued operation failed:", e);
                        }
                    });

                    this.queue = [];
                })
                .catch((err) => {
                    this.failed = true;
                    this.loading = false;
                    this.failReason = err && err.message
                        ? err.message
                        : "offline";

                    console.info(
                        "[Journey] Running in local/socket mode:",
                        this.failReason
                    );

                    this.queue.forEach((fn) => {
                        try {
                            fn(null, this.failReason);
                        } catch (e) {}
                    });

                    this.queue = [];
                });
        },

        onReady(fn) {
            if (this.ready && this.mod) {
                fn(this.mod, null);
            } else if (this.failed) {
                fn(null, this.failReason);
            } else {
                this.queue.push(fn);
                this.init();
            }
        },

        /* -------- EMAIL / PASSWORD AUTHENTICATION -------- */

        loginWithEmail(email, password) {
            return new Promise((resolve) => {
                this.onReady((mod, err) => {
                    if (!mod || typeof mod.loginWithEmail !== "function") {
                        resolve({
                            ok: false,
                            error: err || "login-function-not-found"
                        });
                        return;
                    }

                    mod.loginWithEmail(email, password)
                        .then(resolve)
                        .catch((e) => {
                            resolve({
                                ok: false,
                                error: e.code || e.message || "login-failed"
                            });
                        });
                });
            });
        },

        logoutUser() {
            return new Promise((resolve) => {
                this.onReady((mod, err) => {
                    if (!mod || typeof mod.logoutUser !== "function") {
                        resolve({
                            ok: false,
                            error: err || "logout-function-not-found"
                        });
                        return;
                    }

                    mod.logoutUser()
                        .then(resolve)
                        .catch((e) => {
                            resolve({
                                ok: false,
                                error: e.code || e.message || "logout-failed"
                            });
                        });
                });
            });
        },

        getCurrentUser() {
            return new Promise((resolve) => {
                this.onReady((mod) => {
                    if (!mod || typeof mod.getCurrentUser !== "function") {
                        resolve(null);
                        return;
                    }

                    mod.getCurrentUser()
                        .then(resolve)
                        .catch(() => resolve(null));
                });
            });
        },

        /* -------- STATISTICS -------- */

        subscribeStats(cb) {
            this.onReady((mod) => {
                if (mod) mod.subscribeStats(cb);
            });
        },

        incrementStar(name) {
            this.onReady((mod) => {
                if (mod) {
                    mod.incrementStar(name).catch((e) => console.warn("[DB]", e));
                }
            });
        },

        incrementReaction(photoIdx) {
            this.onReady((mod) => {
                if (mod) {
                    mod.incrementReaction(photoIdx).catch((e) => console.warn("[DB]", e));
                }
            });
        },

        incrementResonance(paragraphIdx) {
            this.onReady((mod) => {
                if (mod) {
                    mod.incrementResonance(paragraphIdx).catch((e) => console.warn("[DB]", e));
                }
            });
        },

        /* -------- LANTERNS -------- */

        subscribeLanterns(cb) {
            this.onReady((mod) => {
                if (mod) mod.subscribeLanterns(cb);
            });
        },

        addLantern(text, author) {
            this.onReady((mod) => {
                if (mod) {
                    mod.addLantern(text, author).catch((e) => console.warn("[DB]", e));
                }
            });
        },

        /* -------- POLAROID NOTES -------- */

        subscribePolaroidNotes(cb) {
            this.onReady((mod) => {
                if (mod) mod.subscribePolaroidNotes(cb);
            });
        },

        addPolaroidNote(photoIdx, text, author) {
            return new Promise((resolve) => {
                this.onReady((mod, err) => {
                    if (!mod || typeof mod.addPolaroidNote !== "function") {
                        resolve({
                            ok: false,
                            error: err || "addPolaroidNote-not-found"
                        });
                        return;
                    }

                    mod.addPolaroidNote(photoIdx, text, author)
                        .then((result) => {
                            resolve(result || {
                                ok: false,
                                error: "empty-result"
                            });
                        })
                        .catch((e) => {
                            console.error("[DB] Note save failed:", e);

                            resolve({
                                ok: false,
                                error: e.code || e.message || "save-failed"
                            });
                        });
                });
            });
        },

        deletePolaroidNote(noteId) {
            return new Promise((resolve) => {
                this.onReady((mod, err) => {
                    if (!mod || typeof mod.deletePolaroidNote !== "function") {
                        resolve({
                            ok: false,
                            error: err || "deletePolaroidNote-not-found"
                        });
                        return;
                    }

                    mod.deletePolaroidNote(noteId)
                        .then((result) => {
                            resolve(result || {
                                ok: false,
                                error: "empty-result"
                            });
                        })
                        .catch((e) => {
                            console.error("[DB] Note delete failed:", e);

                            resolve({
                                ok: false,
                                error: e.code || e.message || "delete-failed"
                            });
                        });
                });
            });
        },

        /* -------- CHAT -------- */

        subscribeChat(cb, onErr) {
            this.onReady((mod, err) => {
                if (!mod) {
                    if (typeof onErr === "function") {
                        onErr(err || "unavailable");
                    }
                    return;
                }

                mod.subscribeChat(cb, onErr);
            });
        },

        sendChatMessage(text, author, clientMsgId) {
            return new Promise((resolve) => {
                this.onReady((mod, err) => {
                    if (!mod) {
                        resolve({
                            ok: false,
                            error: err || "unavailable"
                        });
                        return;
                    }

                    mod.sendChatMessage(text, author, clientMsgId)
                        .then((result) => {
                            console.log("[DB] Chat save result:", result);

                            resolve(result || {
                                ok: false,
                                error: "empty-result"
                            });
                        })
                        .catch((e) => {
                            console.error("[DB] Chat save failed:", e);

                            resolve({
                                ok: false,
                                error: e.code || e.message || "write-failed"
                            });
                        });
                });
            });
        },

        /* -------- CHAT OWNER ID / FIREBASE UID -------- */

        getChatOwnerId() {
            return new Promise((resolve) => {
                this.onReady((mod, err) => {
                    if (!mod || typeof mod.getChatOwnerId !== "function") {
                        resolve({
                            ok: false,
                            error: err || "getChatOwnerId-not-found"
                        });
                        return;
                    }

                    mod.getChatOwnerId()
                        .then((ownerId) => {
                            resolve({
                                ok: true,
                                ownerId
                            });
                        })
                        .catch((e) => {
                            resolve({
                                ok: false,
                                error: e.code || e.message || "auth-failed"
                            });
                        });
                });
            });
        },

        /* -------- EDIT CHAT MESSAGE -------- */

        editChatMessage(messageId, newText) {
            return new Promise((resolve) => {
                this.onReady((mod, err) => {
                    if (!mod || typeof mod.editChatMessage !== "function") {
                        resolve({
                            ok: false,
                            error: err || "editChatMessage-not-found"
                        });
                        return;
                    }

                    mod.editChatMessage(messageId, newText)
                        .then((result) => {
                            resolve(result || { ok: true });
                        })
                        .catch((e) => {
                            resolve({
                                ok: false,
                                error: e.code || e.message || "edit-failed"
                            });
                        });
                });
            });
        },

        /* -------- DELETE CHAT MESSAGE -------- */

        deleteChatMessage(messageId) {
            return new Promise((resolve) => {
                this.onReady((mod, err) => {
                    if (!mod || typeof mod.deleteChatMessage !== "function") {
                        resolve({
                            ok: false,
                            error: err || "deleteChatMessage-not-found"
                        });
                        return;
                    }

                    mod.deleteChatMessage(messageId)
                        .then((result) => {
                            resolve(result || { ok: true });
                        })
                        .catch((e) => {
                            resolve({
                                ok: false,
                                error: e.code || e.message || "delete-failed"
                            });
                        });
                });
            });
        },

        /* -------- PRESENCE -------- */

        heartbeatPresence(clientId, name) {
            this.onReady((mod) => {
                if (mod) {
                    mod.heartbeatPresence(clientId, name).catch(() => {});
                }
            });
        },

        subscribePresence(cb, onErr) {
            this.onReady((mod, err) => {
                if (!mod) {
                    if (typeof onErr === "function") {
                        onErr(err || "unavailable");
                    }
                    return;
                }

                mod.subscribePresence(cb, onErr);
            });
        },

        /* -------- CONTACTS -------- */

        subscribeContacts(cb, onErr) {
            this.onReady((mod, err) => {
                if (!mod) {
                    if (typeof onErr === "function") {
                        onErr(err || "unavailable");
                    }
                    return;
                }

                mod.subscribeContacts(cb, onErr);
            });
        },

        saveContact(contact) {
            return new Promise((resolve) => {
                this.onReady((mod, err) => {
                    if (!mod) {
                        resolve({
                            ok: false,
                            error: err || "unavailable"
                        });
                        return;
                    }

                    mod.saveContact(contact)
                        .then((r) => resolve(r || { ok: true }))
                        .catch((e) => {
                            const code = e && (e.code || e.message)
                                ? (e.code || e.message)
                                : "write-failed";

                            console.warn("[DB]", code);

                            resolve({
                                ok: false,
                                error: code
                            });
                        });
                });
            });
        },

        deleteContact(idOrName) {
            return new Promise((resolve) => {
                this.onReady((mod, err) => {
                    if (!mod) {
                        resolve({
                            ok: false,
                            error: err || "unavailable"
                        });
                        return;
                    }

                    mod.deleteContact(idOrName)
                        .then((r) => resolve(r || { ok: true }))
                        .catch((e) => {
                            const code = e && (e.code || e.message)
                                ? (e.code || e.message)
                                : "delete-failed";

                            console.warn("[DB]", code);

                            resolve({
                                ok: false,
                                error: code
                            });
                        });
                });
            });
        }
    };

    /* ---------------- LIVE ROOM SOCKET + BROADCAST ---------------- */

    const RoomSocket = {
        ws: null,
        bc: null,
        connected: false,
        listeners: [],
        reconnectTimer: null,
        attempts: 0,

        connect() {
            if (!this.bc && typeof BroadcastChannel !== "undefined") {
                try {
                    this.bc = new BroadcastChannel("olc_2027_room");

                    this.bc.onmessage = (e) => {
                        if (e && e.data) this.emit(e.data);
                    };
                } catch (e) {}
            }

            if (
                window.location.protocol !== "http:" &&
                window.location.protocol !== "https:"
            ) {
                return;
            }

            const host = window.location.hostname || "";
            const isLocal = host === "localhost" || host === "127.0.0.1";

            if (!window.CHAT_SOCKET_URL && !isLocal) {
                return;
            }

            if (
                this.ws &&
                (
                    this.ws.readyState === WebSocket.OPEN ||
                    this.ws.readyState === WebSocket.CONNECTING
                )
            ) {
                return;
            }

            const proto = window.location.protocol === "https:"
                ? "wss:"
                : "ws:";

            const targetUrl = window.CHAT_SOCKET_URL ||
                `${proto}//${window.location.host}/ws`;

            try {
                const ws = new WebSocket(targetUrl);
                this.ws = ws;

                ws.onopen = () => {
                    this.connected = true;
                    this.attempts = 0;

                    this.emit({
                        type: "socket_status",
                        connected: true
                    });

                    const me = state.selectedName || "Classmate";

                    this.send({
                        type: "hello",
                        name: me
                    });
                };

                ws.onmessage = (event) => {
                    try {
                        const data = JSON.parse(event.data);
                        this.emit(data);
                    } catch (e) {}
                };

                ws.onclose = () => {
                    const wasConnected = this.connected;
                    this.connected = false;

                    if (wasConnected) {
                        this.emit({
                            type: "socket_status",
                            connected: false
                        });
                    }

                    if (wasConnected || this.attempts < 1) {
                        this.attempts++;
                        clearTimeout(this.reconnectTimer);

                        this.reconnectTimer = setTimeout(
                            () => this.connect(),
                            4000
                        );
                    }
                };

                ws.onerror = () => {};
            } catch (e) {}
        },

        onMessage(fn) {
            this.listeners.push(fn);
        },

        emit(payload) {
            this.listeners.forEach((fn) => {
                try {
                    fn(payload);
                } catch (e) {}
            });
        },

        send(payload) {
            if (
                this.bc &&
                (
                    payload.type === "chat" ||
                    payload.type === "contact" ||
                    payload.type === "contact_delete"
                )
            ) {
                try {
                    this.bc.postMessage(payload);
                } catch (e) {}
            }

            if (this.ws && this.ws.readyState === WebSocket.OPEN) {
                try {
                    this.ws.send(JSON.stringify(payload));
                    return true;
                } catch (e) {}
            }

            return false;
        }
    };

    /* ---------------- PUBLIC API ---------------- */

    window.Journey = {
        init(options = {}) {
            const page = options.page || "index";
            const canvasMode = options.canvasMode || "constellation";

            injectCurtain(
                options.loaderText ||
                (page === "chat"
                    ? "BE IN TOUCH • 2027"
                    : "ONE LAST CHAPTER • 2027")
            );

            CanvasFX.init(canvasMode);
            injectHUD(page);
            setupPointerEffects();
            DB.init();

            this.refreshHUDName();
        },

        refreshHUDName() {
            const group = document.querySelector(
                ".journey-hud .hud-group"
            );

            if (!group) return;

            let badge = document.getElementById("hud-name-badge");

            if (state.selectedName) {
                if (!badge) {
                    badge = document.createElement("span");
                    badge.id = "hud-name-badge";
                    badge.className = "hud-pill";
                    group.appendChild(badge);
                }

                badge.textContent = `✦ ${state.selectedName.toUpperCase()}`;
            } else if (badge) {
                badge.remove();
            }
        },

        sound: Sound,
        sparks: Sparks,
        db: DB,
        socket: RoomSocket,

        /* -------- PUBLIC LOGIN FUNCTIONS -------- */

        loginWithEmail(email, password) {
            return DB.loginWithEmail(email, password);
        },

        logoutUser() {
            return DB.logoutUser();
        },

        getCurrentUser() {
            return DB.getCurrentUser();
        },

        fx: {
            burst: (x, y, count, palette) =>
                CanvasFX.burst(x, y, count, palette),

            floatText,

            launchLantern: (text, x) =>
                CanvasFX.launchLantern(text, x),

            syncLanterns: (items) =>
                CanvasFX.syncLanterns(items)
        },

        toast: showToast,
        navigate,

        /* Firebase UID replaces the old temporary localStorage ID */
        getPolaroidOwnerId() {
            return this.db.getChatOwnerId().then((result) => {
                if (!result || !result.ok) return "";
                return result.ownerId || "";
            });
        },

        getState() {
            return state;
        },

        updateState(patch) {
            state = Object.assign({}, state, patch);
            saveState(state);
            this.refreshHUDName();
            return state;
        }
    };
})();