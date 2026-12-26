const resultEl = document.getElementById("result");
const expressionEl = document.getElementById("expression");
const historyEl = document.getElementById("history");
const keysEl = document.getElementById("keys");

const OPERATOR_SYMBOL = {
  add: "+",
  subtract: "−",
  multiply: "×",
  divide: "÷",
};

const state = {
  display: "0",
  stored: null,
  operator: null,
  waiting: false,
  justEvaluated: false,
  expression: "",
};

function formatNumber(value) {
  if (!Number.isFinite(value)) return "Error";
  const rounded = Math.round(value * 1e10) / 1e10;
  const text = String(rounded);
  if (text.replace("-", "").replace(".", "").length <= 12) return text;
  return rounded.toExponential(6).replace(/\.?0+e/, "e");
}

function currentNumber() {
  return Number(state.display);
}

function setDisplay(value) {
  state.display = value;
  resultEl.textContent = value;
}

function renderExpression() {
  if (state.expression) {
    expressionEl.textContent = state.expression;
    return;
  }
  if (state.stored !== null && state.operator) {
    expressionEl.textContent = `${formatNumber(state.stored)} ${OPERATOR_SYMBOL[state.operator]}`;
    return;
  }
  expressionEl.textContent = state.justEvaluated ? "" : "0";
}

function paintOperator() {
  keysEl.querySelectorAll("[data-operator]").forEach((button) => {
    button.classList.toggle("is-selected", button.dataset.operator === state.operator && state.waiting);
  });
}

function render() {
  resultEl.textContent = state.display;
  renderExpression();
  paintOperator();
}

function calculate(left, operator, right) {
  switch (operator) {
    case "add":
      return left + right;
    case "subtract":
      return left - right;
    case "multiply":
      return left * right;
    case "divide":
      return right === 0 ? Infinity : left / right;
    default:
      return right;
  }
}

function commitPending() {
  if (state.stored === null || !state.operator || state.waiting) return currentNumber();
  return calculate(state.stored, state.operator, currentNumber());
}

function inputDigit(digit) {
  if (state.display === "Error") clearAll();
  if (state.waiting || state.justEvaluated) {
    setDisplay(digit);
    state.waiting = false;
    state.justEvaluated = false;
    if (!state.operator) state.expression = "";
    render();
    return;
  }
  if (state.display === "0") setDisplay(digit);
  else if (state.display.replace("-", "").replace(".", "").length >= 12) return;
  else setDisplay(state.display + digit);
  render();
}

function inputDecimal() {
  if (state.display === "Error") clearAll();
  if (state.waiting || state.justEvaluated) {
    setDisplay("0.");
    state.waiting = false;
    state.justEvaluated = false;
    if (!state.operator) state.expression = "";
    render();
    return;
  }
  if (!state.display.includes(".")) setDisplay(state.display + ".");
  render();
}

function clearAll() {
  state.display = "0";
  state.stored = null;
  state.operator = null;
  state.waiting = false;
  state.justEvaluated = false;
  state.expression = "";
  render();
}

function toggleSign() {
  if (state.display === "Error" || state.display === "0") return;
  setDisplay(state.display.startsWith("-") ? state.display.slice(1) : `-${state.display}`);
  render();
}

function percent() {
  if (state.display === "Error") return;
  const value = currentNumber() / 100;
  setDisplay(formatNumber(value));
  state.justEvaluated = false;
  render();
}

function chooseOperator(operator) {
  if (state.display === "Error") return;
  const value = currentNumber();
  if (state.stored !== null && state.operator && !state.waiting) {
    const next = commitPending();
    if (!Number.isFinite(next)) {
      setDisplay("Error");
      state.stored = null;
      state.operator = null;
      state.waiting = false;
      state.expression = "Cannot divide by zero";
      render();
      return;
    }
    state.stored = next;
    setDisplay(formatNumber(next));
  } else {
    state.stored = value;
  }
  state.operator = operator;
  state.waiting = true;
  state.justEvaluated = false;
  state.expression = `${formatNumber(state.stored)} ${OPERATOR_SYMBOL[operator]}`;
  render();
}

function addHistory(line, value) {
  const empty = historyEl.querySelector(".empty");
  if (empty) empty.remove();
  const item = document.createElement("li");
  const lineEl = document.createElement("div");
  lineEl.className = "line";
  lineEl.textContent = line;
  const valueEl = document.createElement("div");
  valueEl.className = "value";
  valueEl.textContent = value;
  item.append(lineEl, valueEl);
  historyEl.prepend(item);
  while (historyEl.children.length > 12) {
    historyEl.lastElementChild.remove();
  }
}

function equals() {
  if (state.display === "Error") return;
  if (state.stored === null || !state.operator) return;
  const right = state.waiting ? state.stored : currentNumber();
  const result = calculate(state.stored, state.operator, right);
  const line = `${formatNumber(state.stored)} ${OPERATOR_SYMBOL[state.operator]} ${formatNumber(right)} =`;
  if (!Number.isFinite(result)) {
    setDisplay("Error");
    state.expression = "Cannot divide by zero";
    state.stored = null;
    state.operator = null;
    state.waiting = false;
    render();
    return;
  }
  const formatted = formatNumber(result);
  setDisplay(formatted);
  state.expression = line;
  state.stored = null;
  state.operator = null;
  state.waiting = false;
  state.justEvaluated = true;
  addHistory(line, formatted);
  render();
}

function backspace() {
  if (state.waiting || state.justEvaluated || state.display === "Error") return;
  if (state.display.length <= 1 || (state.display.length === 2 && state.display.startsWith("-"))) {
    setDisplay("0");
  } else {
    setDisplay(state.display.slice(0, -1));
  }
  render();
}

keysEl.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.dataset.digit) inputDigit(button.dataset.digit);
  else if (button.dataset.operator) chooseOperator(button.dataset.operator);
  else if (button.dataset.action === "decimal") inputDecimal();
  else if (button.dataset.action === "clear") clearAll();
  else if (button.dataset.action === "sign") toggleSign();
  else if (button.dataset.action === "percent") percent();
  else if (button.dataset.action === "equals") equals();
});

document.addEventListener("keydown", (event) => {
  const { key } = event;
  if (/^[0-9]$/.test(key)) {
    inputDigit(key);
    return;
  }
  const operatorKeys = { "+": "add", "-": "subtract", "*": "multiply", "/": "divide" };
  if (operatorKeys[key]) {
    event.preventDefault();
    chooseOperator(operatorKeys[key]);
    return;
  }
  if (key === "." || key === ",") {
    inputDecimal();
    return;
  }
  if (key === "Enter" || key === "=") {
    event.preventDefault();
    equals();
    return;
  }
  if (key === "Escape") clearAll();
  else if (key === "Backspace") backspace();
  else if (key === "%") percent();
});

render();
