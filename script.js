const exprEl = document.getElementById("expression");
const resultEl = document.getElementById("result");
const buttonsWrap = document.querySelector(".buttons");

const OPS = ["+", "−", "×", "÷"];

let parts = ["0"];
let evaluated = false;
let prevExpr = "";
let errorMsg = "";

function formatNum(num) {
  if (!Number.isFinite(num)) {
    throw new Error("Error");
  }
  const clean = num === 0 ? 0 : Number(num.toPrecision(12));
  return String(clean);
}

// Evaluate × and ÷ first, then + and −
function calculate(rawParts) {
  const list = rawParts.slice();
  if (OPS.includes(list[list.length - 1])) {
    list.pop();
  }
  if (!list.length) return null;

  const firstPass = [Number(list[0])];
  for (let i = 1; i < list.length; i += 2) {
    const op = list[i];
    const next = Number(list[i + 1]);

    if (op === "×") {
      firstPass[firstPass.length - 1] *= next;
    } else if (op === "÷") {
      if (next === 0) throw new Error("Cannot divide by 0");
      firstPass[firstPass.length - 1] /= next;
    } else {
      firstPass.push(op, next);
    }
  }

  let total = firstPass[0];
  for (let i = 1; i < firstPass.length; i += 2) {
    const op = firstPass[i];
    const next = firstPass[i + 1];
    total = op === "+" ? total + next : total - next;
  }

  return formatNum(total);
}

function formatText(list) {
  return list
    .map((p) => {
      if (OPS.includes(p)) return ` ${p} `;
      return p.startsWith("-") ? `−${p.slice(1)}` : p;
    })
    .join("");
}

function updateScreen() {
  if (errorMsg) {
    exprEl.textContent = errorMsg;
    exprEl.className = "expression error";
    resultEl.textContent = "Press C to reset";
    resultEl.className = "result error";
    return;
  }

  const text = formatText(parts);
  exprEl.textContent = text;
  exprEl.className = text.length > 12 ? "expression small" : "expression";
  exprEl.scrollLeft = exprEl.scrollWidth;

  if (evaluated && prevExpr) {
    resultEl.textContent = `${prevExpr} =`;
    resultEl.className = "result muted";
    return;
  }

  resultEl.className = "result";

  const hasOp = parts.some((p) => OPS.includes(p));
  if (!hasOp) {
    resultEl.textContent = "";
    return;
  }

  try {
    const live = calculate(parts);
    resultEl.textContent = live !== null ? `= ${live}` : "";
  } catch (err) {
    resultEl.textContent = err.message;
    resultEl.className = "result error";
  }
}

function clearAll() {
  parts = ["0"];
  evaluated = false;
  prevExpr = "";
  errorMsg = "";
  updateScreen();
}

function addDigit(digit) {
  if (errorMsg) clearAll();

  if (evaluated) {
    parts = [digit];
    evaluated = false;
    prevExpr = "";
    updateScreen();
    return;
  }

  const last = parts[parts.length - 1];
  if (OPS.includes(last)) {
    parts.push(digit);
  } else if (last === "0") {
    parts[parts.length - 1] = digit;
  } else if (last.length < 16) {
    parts[parts.length - 1] = last + digit;
  }

  updateScreen();
}

function addDot() {
  if (errorMsg) clearAll();

  if (evaluated) {
    parts = ["0."];
    evaluated = false;
    prevExpr = "";
    updateScreen();
    return;
  }

  const last = parts[parts.length - 1];
  if (OPS.includes(last)) {
    parts.push("0.");
  } else if (!last.includes(".")) {
    parts[parts.length - 1] = last + ".";
  }

  updateScreen();
}

function addOperator(op) {
  if (errorMsg) clearAll();

  evaluated = false;
  prevExpr = "";

  const last = parts[parts.length - 1];
  if (OPS.includes(last)) {
    parts[parts.length - 1] = op;
  } else {
    if (last.endsWith(".")) {
      parts[parts.length - 1] = last.slice(0, -1);
    }
    parts.push(op);
  }

  updateScreen();
}

function toggleSign() {
  if (errorMsg) return;

  evaluated = false;
  prevExpr = "";

  const last = parts[parts.length - 1];
  if (OPS.includes(last) || last === "0" || last === "0.") return;

  parts[parts.length - 1] = last.startsWith("-") ? last.slice(1) : "-" + last;
  updateScreen();
}

function backspace() {
  if (errorMsg) {
    clearAll();
    return;
  }

  if (evaluated) {
    evaluated = false;
    prevExpr = "";
  }

  const last = parts[parts.length - 1];
  if (OPS.includes(last)) {
    parts.pop();
  } else if (last.length > 1 && !(last.startsWith("-") && last.length === 2)) {
    parts[parts.length - 1] = last.slice(0, -1);
  } else if (parts.length > 1) {
    parts.pop();
  } else {
    parts[0] = "0";
  }

  updateScreen();
}

function solve() {
  if (errorMsg) return;

  const clean = parts.slice();
  if (OPS.includes(clean[clean.length - 1])) {
    clean.pop();
  }
  if (!clean.length) return;

  try {
    const answer = calculate(clean);
    if (answer === null) return;

    const hadOp = clean.some((p) => OPS.includes(p));
    prevExpr = hadOp ? formatText(clean) : "";
    evaluated = hadOp;
    parts = [answer];
  } catch (err) {
    errorMsg = err.message;
    evaluated = false;
    prevExpr = "";
  }

  updateScreen();
}

buttonsWrap.addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;

  const val = btn.dataset.val;
  const action = btn.dataset.action;

  if (val !== undefined) {
    if (OPS.includes(val)) addOperator(val);
    else addDigit(val);
  } else if (action === "clear") {
    clearAll();
  } else if (action === "back") {
    backspace();
  } else if (action === "sign") {
    toggleSign();
  } else if (action === "dot") {
    addDot();
  } else if (action === "equals") {
    solve();
  }
});

function pressBtnEffect(selector) {
  const btn = buttonsWrap.querySelector(selector);
  if (!btn) return;
  btn.classList.add("pressed");
  setTimeout(() => btn.classList.remove("pressed"), 100);
}

document.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;

  const k = e.key;

  if (k >= "0" && k <= "9") {
    pressBtnEffect(`[data-val="${k}"]`);
    addDigit(k);
  } else if (k === "+") {
    pressBtnEffect('[data-val="+"]');
    addOperator("+");
  } else if (k === "-") {
    pressBtnEffect('[data-val="−"]');
    addOperator("−");
  } else if (k === "*" || k === "x" || k === "X") {
    pressBtnEffect('[data-val="×"]');
    addOperator("×");
  } else if (k === "/") {
    e.preventDefault();
    pressBtnEffect('[data-val="÷"]');
    addOperator("÷");
  } else if (k === "." || k === ",") {
    pressBtnEffect('[data-action="dot"]');
    addDot();
  } else if (k === "Enter" || k === "=") {
    e.preventDefault();
    pressBtnEffect('[data-action="equals"]');
    solve();
  } else if (k === "Backspace") {
    pressBtnEffect('[data-action="back"]');
    backspace();
  } else if (k === "Escape" || k === "Delete" || k.toLowerCase() === "c") {
    pressBtnEffect('[data-action="clear"]');
    clearAll();
  }
});

updateScreen();
