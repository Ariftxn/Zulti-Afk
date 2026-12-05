(function () {
    if (window.__zultiZenoBotRunning) return;
    window.__zultiZenoBotRunning = true;

    let isBoostingWager = false;

    function triggerFastClick(el) {
        if (!el) return;
        const opts = { bubbles: true, cancelable: true, view: window };
        el.dispatchEvent(new PointerEvent("pointerdown", opts));
        el.dispatchEvent(new MouseEvent("mousedown", opts));
        el.dispatchEvent(new PointerEvent("pointerup", opts));
        el.dispatchEvent(new MouseEvent("mouseup", opts));
        el.click();
    }

    function findButtonByText(text, root = document) {
        const target = text.trim().toLowerCase();
        const elements = root.querySelectorAll("button, a, div[role='button']");
        for (const el of elements) {
            if (el.offsetParent === null) continue;
            const t = (el.innerText || el.textContent || "").trim().toLowerCase();
            if (t === target) return el;
        }
        return null;
    }

    function clickZenoPlayNow() {
        const headings = document.querySelectorAll("h1, h2, h3, h4, div, span, p");
        for (const h of headings) {
            const txt = (h.innerText || "").trim();
            if (txt === "Zeno") {
                let container = h.parentElement;
                for (let i = 0; i < 5 && container; i++) {
                    const playBtn = findButtonByText("Play Now", container);
                    if (playBtn) {
                        triggerFastClick(playBtn);
                        return true;
                    }
                    container = container.parentElement;
                }
            }
        }
        return false;
    }

    function getCurrentWager() {
        const candidates = document.querySelectorAll("div, span, input");
        for (const el of candidates) {
            if (el.children.length > 1) continue;
            const text = (el.value || el.innerText || "").trim().toLowerCase();
            const match = text.match(/^(\d+)\s*ge/);
            if (match) {
                return {
                    value: parseInt(match[1], 10),
                    element: el
                };
            }
        }
        return null;
    }

    function findPlusButton(wagerEl) {
        let container = wagerEl.parentElement;
        for (let i = 0; i < 4 && container; i++) {
            const buttons = container.querySelectorAll("button, div[role='button']");
            for (const btn of buttons) {
                const t = (btn.innerText || "").trim();
                if (t === "+") return btn;
            }
            container = container.parentElement;
        }
        return null;
    }

    function findPrimaryAutoOrStopButton() {
        const buttons = Array.from(document.querySelectorAll("button, div[role='button']")).filter(
            (el) => el.offsetParent !== null
        );

        for (const btn of buttons) {
            const t = (btn.innerText || "").trim().toLowerCase();
            if (t === "stop") {
                return { state: "ON", button: btn };
            }
        }

        const autoButtons = buttons.filter(
            (btn) => (btn.innerText || "").trim().toLowerCase() === "auto"
        );

        for (const btn of autoButtons) {
            const style = window.getComputedStyle(btn);
            const isDisabled = btn.disabled || btn.getAttribute("aria-disabled") === "true";
            if (!isDisabled && style.pointerEvents !== "none") {
                return { state: "OFF", button: btn };
            }
        }

        return null;
    }

    async function boostToHundredAndStart() {
        if (isBoostingWager) return;
        isBoostingWager = true;
        try {
            for (let attempt = 0; attempt < 15; attempt++) {
                if (!window.__zultiEnabled) break;
                const wager = getCurrentWager();
                if (!wager || wager.value >= 100) break;

                const plusBtn = findPlusButton(wager.element);
                if (!plusBtn) break;

                triggerFastClick(plusBtn);
                await new Promise((r) => setTimeout(r, 45));
            }

            // Begitu menyentuh 100 gem, langsung tekan tombol Auto tanpa menunggu siklus berikutnya
            await new Promise((r) => setTimeout(r, 60));
            const finalWager = getCurrentWager();
            const status = findPrimaryAutoOrStopButton();
            if (finalWager && finalWager.value >= 100 && status && status.state === "OFF") {
                triggerFastClick(status.button);
            }
        } finally {
            isBoostingWager = false;
        }
    }

    function tick() {
        try {
            if (!window.__zultiEnabled || isBoostingWager) return;

            const isZenoPage =
                window.location.href.toLowerCase().includes("zeno") ||
                document.body.innerText.includes("Wager amount");

            if (!isZenoPage) {
                clickZenoPlayNow();
                return;
            }

            const status = findPrimaryAutoOrStopButton();
            const wager = getCurrentWager();

            if (!wager) return;

            if (wager.value < 100) {
                if (status && status.state === "ON") {
                    triggerFastClick(status.button);
                    return;
                }
                boostToHundredAndStart();
                return;
            }

            if (wager.value >= 100 && status && status.state === "OFF") {
                triggerFastClick(status.button);
            }
        } catch (err) {
            console.error("[ZultiBot] Error:", err);
        }
    }

    // Loop utama setiap 300ms (~3.3x per detik)
    setInterval(tick, 300);
})();
