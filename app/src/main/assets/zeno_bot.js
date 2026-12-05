(function () {
    if (window.__zultiZenoBotRunning) return;
    window.__zultiZenoBotRunning = true;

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
                        playBtn.click();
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

    function tick() {
        try {
            if (!window.__zultiEnabled) return;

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
                    status.button.click();
                    return;
                }

                const plusBtn = findPlusButton(wager.element);
                if (plusBtn) {
                    const clicksNeeded = Math.ceil((100 - wager.value) / 10);
                    for (let i = 0; i < clicksNeeded; i++) {
                        plusBtn.click();
                    }
                }
                return;
            }

            if (wager.value >= 100 && status) {
                if (status.state === "OFF") {
                    status.button.click();
                }
            }
        } catch (err) {
            console.error("[ZultiBot] Error:", err);
        }
    }

    setInterval(tick, 3000);
})();
