(function () {
	const SELECTOR = ".eb-cd-wrapper > .eb-cd-inner";

	// Countdowns already ticking. Kept by element identity, not a DOM attribute:
	// markup copied after init (slider loop clones, popups that copy innerHTML)
	// would carry an attribute over and the copy would never start.
	const started = new WeakSet();

	const initCountdown = (element) => {
		// Each countdown starts once, even if init runs again over the same markup.
		if (started.has(element)) return;
		started.add(element);

		// Stop ticking once the countdown leaves the page (AJAX swap, closed popup),
		// and let it start again if the same element is put back.
		const detached = (id) => {
			if (element.isConnected) return false;
			clearInterval(id);
			started.delete(element);
			return true;
		};

		const fakeElement = { textContent: "3e" };

		const daySpan =
			element.querySelector(".cd-box-day > .eb-cd-digit") || fakeElement;
		const hourSpan =
			element.querySelector(".cd-box-hour > .eb-cd-digit") || fakeElement;
		const minuteSpan =
			element.querySelector(".cd-box-minute > .eb-cd-digit") || fakeElement;
		const secondSpan =
			element.querySelector(".cd-box-second > .eb-cd-digit") || fakeElement;

		const hasDays = daySpan !== fakeElement;
		const hasHours = hourSpan !== fakeElement;
		const hasMinutes = minuteSpan !== fakeElement;

		const MINUTE_IN_SECONDS = 60;
		const HOUR_IN_SECONDS = 60 * MINUTE_IN_SECONDS;
		const DAY_IN_SECONDS = 24 * HOUR_IN_SECONDS;
		const WEEK_IN_SECONDS = 7 * DAY_IN_SECONDS;
		const MONTH_IN_SECONDS = 30 * DAY_IN_SECONDS;
		const YEAR_IN_SECONDS = 365 * DAY_IN_SECONDS;
		const HOUR_IN_MILISECONDS = 60 * 60 * 1000;

		// Blocks saved by 1.5.3 and earlier use the non-standard blockId attribute.
		const blockId =
			element.getAttribute("data-block-id") || element.getAttribute("blockId");
		const evergreenTimer = element.getAttribute("data-is-evergreen-time");
		const evergreenTimerHours = element.getAttribute(
			"data-evergreen-time-hours"
		);

		const evergreenTimerMinutes = element.getAttribute(
			"data-evergreen-time-minutes"
		);
		const evergreenTimerRecurring = element.getAttribute(
			"data-evergreen-recurring"
		);
		const evergreenTimerRestartTime = element.getAttribute(
			"data-evergreen-restart-time"
		);
		const evergreenTimerDeadlineTime = element.getAttribute(
			"data-evergreen-deadline-time"
		);

		const timeLeft = (deadlineTimeStamp, intervalId = null) => {
			const now = Date.now();

			const secondsLeft = Math.round((deadlineTimeStamp - now) / 1000);

			// Fill units from the largest shown one down, so time from a hidden unit
			// carries into the next shown one (Days off: 3 days → 72 hours).
			let rest = secondsLeft;
			const days = hasDays ? Math.floor(rest / DAY_IN_SECONDS) : 0;
			rest -= days * DAY_IN_SECONDS;
			const hours = hasHours ? Math.floor(rest / HOUR_IN_SECONDS) : 0;
			rest -= hours * HOUR_IN_SECONDS;
			const minutes = hasMinutes ? Math.floor(rest / MINUTE_IN_SECONDS) : 0;
			rest -= minutes * MINUTE_IN_SECONDS;
			const seconds = rest;

			if (secondsLeft < 0) {
				clearInterval(intervalId);
				daySpan.textContent = "00";
				hourSpan.textContent = "00";
				minuteSpan.textContent = "00";
				secondSpan.textContent = "00";
				return;
			}

			daySpan.textContent = days < 10 ? `0${days}` : `${days}`;
			hourSpan.textContent = hours < 10 ? `0${hours}` : `${hours}`;
			minuteSpan.textContent = minutes < 10 ? `0${minutes}` : `${minutes}`;
			secondSpan.textContent = seconds < 10 ? `0${seconds}` : `${seconds}`;
		};

		if ("true" === evergreenTimer) {
			let evergreenInterval = blockId + "_evergreen_interval",
				evergreenTimeKey = blockId + "_evergreen_time",
				interval = localStorage.getItem(evergreenInterval),
				date = localStorage.getItem(evergreenTimeKey),
				hours = parseInt(evergreenTimerHours || 0) * HOUR_IN_SECONDS,
				minutes = parseInt(evergreenTimerMinutes || 0) * MINUTE_IN_SECONDS,
				evergreenTime = parseInt(hours + minutes);

			if (date === null || interval === null || interval != evergreenTime) {
				date = Date.now() + parseInt(evergreenTime) * 1000;
				localStorage.setItem(evergreenInterval, evergreenTime);
				localStorage.setItem(evergreenTimeKey, date);
			}

			date = parseInt(date) || 0;

			const isRecurring = "false" !== evergreenTimerRecurring;
			const recurringAfter =
				(parseFloat(evergreenTimerRestartTime) || 0) * HOUR_IN_MILISECONDS;
			// 0 means no end date: keep recurring.
			const recurringEnd = parseInt(evergreenTimerDeadlineTime) || 0;

			// Runs on every tick, so the countdown restarts once the restart delay
			// has passed instead of waiting for a page reload.
			const evergreenTarget = () => {
				if (!isRecurring) {
					return date;
				}
				const now = Date.now();
				const ended = recurringEnd && now >= recurringEnd;
				if (!ended && date + recurringAfter < now) {
					date = now + evergreenTime * 1000;
					localStorage.setItem(evergreenTimeKey, date);
				}
				return recurringEnd && recurringEnd < date ? recurringEnd : date;
			};

			// A recurring timer keeps ticking at zero until it restarts, and stops
			// only once its end date has passed.
			const canStop = () =>
				!isRecurring || (recurringEnd && Date.now() >= recurringEnd);

			timeLeft(evergreenTarget());
			const intervalIdEver = setInterval(() => {
				if (detached(intervalIdEver)) return;
				timeLeft(evergreenTarget(), canStop() ? intervalIdEver : null);
			}, 1000);
		}
		if (null == evergreenTimer || "false" == evergreenTimer) {
			let deadlineTimeStamp = parseInt(
				element.getAttribute("data-deadline-time")
			);
			timeLeft(deadlineTimeStamp || 0);

			const intervalId = setInterval(() => {
				if (detached(intervalId)) return;
				timeLeft(deadlineTimeStamp || 0, intervalId);
			}, 1000);
		}
	};

	const initAll = (root = document) => {
		if (root.matches && root.matches(SELECTOR)) {
			initCountdown(root);
		}
		root.querySelectorAll(SELECTOR).forEach(initCountdown);
	};

	// Lets themes and plugins start countdowns they insert later (AJAX, popups).
	window.ebCountdownInit = initAll;

	const start = () => {
		initAll();

		// Also pick up countdowns added to the page after load.
		if ("MutationObserver" in window) {
			new MutationObserver((mutations) => {
				mutations.forEach((mutation) => {
					mutation.addedNodes.forEach((node) => {
						if (node.nodeType === 1) {
							initAll(node);
						}
					});
				});
			}).observe(document.body, { childList: true, subtree: true });
		}
	};

	if (document.readyState === "loading") {
		document.addEventListener("DOMContentLoaded", start);
	} else {
		start();
	}
})();
