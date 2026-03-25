let violationCount = 0;
const codeEditor = document.querySelector("#code-editor");
const runBtn = document.querySelector("#run-btn");
const outputBox = document.querySelector("#output-box");
const languageSelect = document.querySelector("#language");
const mainContent = document.querySelector("main");

let violationLocked = false;

function registerViolation(message) {
  if (violationLocked) return;

  violationLocked = true;

  violationCount++;

  if (violationCount >= 3) {
    showTerminateTest();
  } else {
    showViolationWarning(violationCount, message);
  }

  setTimeout(() => {
    violationLocked = false;
  }, 800);
}

document.querySelectorAll(".dismiss-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelector(".violations-box").style.display = "none";
    document.querySelector(".warning-box").style.display = "none";
    mainContent.style.filter = "none";
  });
});

codeEditor.addEventListener("paste", (event) => {
  event.preventDefault();
  registerViolation("Pasting is not allowed. Please type your answer.");
});

function showViolationWarning(violationCount, violationMessageString) {
  const violationMessage = document.querySelector("#violation-message");
  violationMessage.textContent = violationMessageString;
  document.querySelector(".violations-box").style.display = "flex";

  document.querySelector("#attemptleft-count").textContent =
    `${3 - violationCount}`;
  mainContent.style.filter = "blur(5px)";
}

function showTerminateTest() {
  runBtn.disabled = true;
  codeEditor.disabled = true;
  document.querySelector(".terminate-test").style.display = "flex";
  mainContent.style.filter = "blur(5px)";
}

function showWarning(message) {
  const warningMessage = document.querySelector("#warning-message");
  warningMessage.textContent = message;
  document.querySelector(".warning-box").style.display = "flex";
  mainContent.style.filter = "blur(5px)";
}

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") {
    registerViolation("Switching tabs is not allowed.");
  }
});

window.addEventListener("blur", () => {
  registerViolation("Leaving the test page is not allowed.");
});

async function runCode() {
  outputBox.textContent = "⏳ Running...";

  const response = await fetch("https://judge029.p.rapidapi.com/submissions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-RapidAPI-Key": API_KEY,
      "X-RapidAPI-Host": "judge029.p.rapidapi.com",
    },
    body: JSON.stringify({
      language_id: Number(languageSelect.value),
      source_code: codeEditor.value,
      stdin: "", // optional input
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    console.error(err);
    throw new Error("Submission failed");
  }

  const data = await response.json();

  console.log("POST response:", data);

  return data.token; // check if token exists
}

async function getResult(token) {
  if (!token) throw new Error("Invalid token");

  let result;

  while (true) {
    const res = await fetch(
      `https://judge029.p.rapidapi.com/submissions/${token}`,
      {
        headers: {
          "X-RapidAPI-Key": API_KEY,
          "X-RapidAPI-Host": "judge029.p.rapidapi.com",
        },
      },
    );

    result = await res.json();

    console.log("GET result:", result); //  IMPORTANT

    if (!result.status) {
      throw new Error("Invalid response");
    }

    if (result.status.id <= 2) {
      await new Promise((r) => setTimeout(r, 1000));
    } else {
      break;
    }
  }

  return result;
}

runBtn.addEventListener("click", async () => {
  if (violationCount >= 3) return;

  if (!codeEditor.value.trim()) {
    outputBox.textContent = "Please write some code.";
    return;
  }

  runBtn.disabled = true;
  outputBox.textContent = "⏳ Running...";

  try {
    const token = await runCode();
    const result = await getResult(token);

    if (result.stdout) {
      outputBox.textContent = result.stdout;
    } else if (result.stderr) {
      outputBox.textContent = "Error:\n" + result.stderr;
    } else if (result.compile_output) {
      outputBox.textContent = "Compilation Error:\n" + result.compile_output;
    } else if (result.output) {
      outputBox.textContent = result.output;
    } else if (result.message) {
      outputBox.textContent = result.message;
    } else {
      outputBox.textContent = JSON.stringify(result, null, 2);
    }
  } catch (err) {
    console.error(err);
    outputBox.textContent = "Error running code";
  } finally {
    runBtn.disabled = false;
  }
});

const API_KEY = "511dca73d2msh22e29a7d1e19235p163f0ajsn9680ad606b50";
