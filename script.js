function enterWebsite() {
    const msg = document.getElementById("message");
    if (msg) {
        msg.textContent = "Opening the Secret Gate...";
    }
    if (window.Journey) {
        Journey.fx.burst(window.innerWidth / 2, window.innerHeight / 2, 22, "mixed");
        Journey.navigate("scanner.html", 420);
    } else {
        window.location.href = "scanner.html";
    }
}

document.addEventListener("DOMContentLoaded", function () {
    if (!window.Journey) return;

    Journey.init({ page: "index", canvasMode: "constellation" });

    const card = document.getElementById("welcomeCard");
    const crest = document.getElementById("crestBtn");
    const msg = document.getElementById("message");
    const chips = document.querySelectorAll(".capsule-chip");

    const whispers = [
        "Entered as strangers. Left as family.",
        "Every bell, every laugh, every corridor — forever ours.",
        "21 stories woven into One Last Chapter.",
        "Time moves forward, memories stay golden."
    ];
    let whisperIdx = 0;

    // 3D subtle tilt on desktop pointer
    if (card) {
        window.addEventListener("pointermove", function (e) {
            if (e.pointerType !== "mouse") return;
            const nx = (e.clientX / window.innerWidth - 0.5) * 2;
            const ny = (e.clientY / window.innerHeight - 0.5) * 2;
            card.style.transform = `perspective(900px) rotateY(${nx * 3.5}deg) rotateX(${-ny * 3.5}deg)`;
        });
    }

    // Background click spawns stardust bursts
    document.addEventListener("pointerdown", function (e) {
        if (e.target.closest("button, h2, .journey-hud, #sparks-modal")) return;
        Journey.fx.burst(e.clientX, e.clientY, 10, "mixed");
        Journey.sound.play("hover");
    });

    // Interactive Crest: cycles memory whispers + unlocks Spark I
    if (crest) {
        crest.addEventListener("click", function (e) {
            const rect = crest.getBoundingClientRect();
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;

            Journey.fx.burst(cx, cy, 24, "mixed");
            Journey.fx.floatText(cx, cy - 16, "✦ 2027", "#f4d36e");
            Journey.sound.play("chime");

            card.classList.add("charged");
            setTimeout(() => card.classList.remove("charged"), 900);

            if (msg) {
                msg.textContent = whispers[whisperIdx % whispers.length];
                whisperIdx++;
            }

            Journey.sparks.collect("threshold_aura", "Golden Pulse");
        });
    }

    // Capsule lore chips
    chips.forEach((chip) => {
        chip.addEventListener("click", function () {
            chips.forEach((c) => c.classList.remove("lit"));
            chip.classList.add("lit");
            const rect = chip.getBoundingClientRect();
            Journey.fx.burst(rect.left + rect.width / 2, rect.top + rect.height / 2, 10, "emerald");
            Journey.sound.play("chime");
            if (msg) {
                msg.textContent = chip.getAttribute("data-lore");
            }
        });
    });
});
