# ProctorCode — Proctored Coding Environment

🔗 **Live Demo:** [proctoring-environment.vercel.app](https://proctoring-environment.vercel.app/index.html)

A secure, browser-based coding assessment platform with real-time proctoring. Built with **HTML**, **CSS**, and **vanilla JavaScript** — no frameworks, no dependencies.

## Features

- **Timed Assessments** — 5-minute countdown timer with automatic test submission
- **Code Execution** — Run code directly in the browser via Judge0 API
- **Multi-Language Support** — Python, C++, Java, JavaScript
- **Anti-Cheating Measures**:
  - Tab switch detection
  - Copy-paste prevention
  - 3-strike violation system with automatic test termination

## Pages

| Page | File | Description |
|------|------|-------------|
| Landing | `index.html` | Overview of rules, start test button |
| IDE | `test.html` | Split-pane editor with problem + code area |
| Result | `result.html` | Test completion confirmation |

## Tech Stack

- HTML5 + CSS3 (Flexbox/Grid)
- Vanilla JavaScript (DOM manipulation only)
- Judge0 API (code execution via RapidAPI)
- Google Fonts (Inter, Fira Code)

## How to Run

1. Clone the repo:
   ```bash
   git clone https://github.com/VKS0104/ProctoringEnvironment.git
   ```
2. Open `index.html` in your browser (or use Live Server in VS Code).
3. Click **Start Test** to begin.

No build step required — it's all static files.

## Challenge: Double Violation on Tab Switch

### The Problem

While implementing the proctoring logic, I ran into a tricky bug — **every single tab switch was registering as 2 violations** instead of 1. This meant users were getting terminated after just 2 tab switches instead of 3.

The root cause was that I was listening to **two separate browser events** to detect tab switches:

```js
document.addEventListener("visibilitychange", () => { ... });
window.addEventListener("blur", () => { ... });
```

Both `visibilitychange` and `blur` fire when you switch tabs, but they're **Web APIs that fire asynchronously and independently** — so both event handlers would call `registerViolation()` almost simultaneously, incrementing the violation count twice for what the user perceives as a single action.

### The Solution

I solved this by introducing a **lock mechanism** using `violationLocked` — a simple boolean flag with a timeout:

```js
let violationLocked = false;

function registerViolation(message) {
  if (violationLocked) return;  // block duplicate calls
  violationLocked = true;

  violationCount++;
  // ... handle violation ...

  setTimeout(() => {
    violationLocked = false;   // unlock after 800ms
  }, 800);
}
```

When the first event fires (`visibilitychange`), it sets `violationLocked = true` and processes the violation. When the second event fires (`blur`) milliseconds later, it sees the lock is active and **returns early without counting a duplicate**. The lock resets after 800ms, which is long enough to debounce the duplicate but short enough to catch genuinely separate violations.

This is essentially a **debounce pattern** applied to asynchronous browser event handling — a common challenge when dealing with the non-deterministic firing order of Web APIs.

