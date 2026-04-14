const PRESETS = {
    anbn: {
        start: "q0", accept: "q2", input: "aabb",
        rows: [
            { s: "q0", i: "a", p: "Z", ns: "q0", push: "AZ" },
            { s: "q0", i: "a", p: "A", ns: "q0", push: "AA" },
            { s: "q0", i: "b", p: "A", ns: "q1", push: "" },
            { s: "q1", i: "b", p: "A", ns: "q1", push: "" },
            { s: "q1", i: "",  p: "Z", ns: "q2", push: "Z" },
            { s: "q0", i: "",  p: "Z", ns: "q2", push: "Z" }
        ]
    },
    wwr: {
        start: "q0", accept: "q2", input: "abba",
        rows: [
            { s: "q0", i: "a", p: "Z", ns: "q0", push: "aZ" },
            { s: "q0", i: "b", p: "Z", ns: "q0", push: "bZ" },
            { s: "q0", i: "a", p: "a", ns: "q0", push: "aa" },
            { s: "q0", i: "b", p: "a", ns: "q0", push: "ba" },
            { s: "q0", i: "a", p: "b", ns: "q0", push: "ab" },
            { s: "q0", i: "b", p: "b", ns: "q0", push: "bb" },
            { s: "q0", i: "",  p: "a", ns: "q1", push: "a" },
            { s: "q0", i: "",  p: "b", ns: "q1", push: "b" },
            { s: "q0", i: "",  p: "Z", ns: "q1", push: "Z" },
            { s: "q1", i: "a", p: "a", ns: "q1", push: "" },
            { s: "q1", i: "b", p: "b", ns: "q1", push: "" },
            { s: "q1", i: "",  p: "Z", ns: "q2", push: "Z" }
        ]
    },
    balanced: {
        start: "q0", accept: "q1", input: "(())",
        rows: [
            { s: "q0", i: "(", p: "Z", ns: "q0", push: "(Z" },
            { s: "q0", i: "(", p: "(", ns: "q0", push: "((" },
            { s: "q0", i: ")", p: "(", ns: "q0", push: "" },
            { s: "q0", i: "",  p: "Z", ns: "q1", push: "Z" }
        ]
    }
};

let config = { states: [], transitions: [], start: "", accept: [] };
let state = { current: "", stack: ["Z"], tapeIdx: 0, halted: false };
let runTimer = null;

// DOM Helpers
const table = document.getElementById('transitionTable');
const log = (msg) => {
    const div = document.createElement('div');
    div.className = 'log-entry';
    div.innerHTML = msg;
    const container = document.getElementById('logContainer');
    container.appendChild(div);
    container.scrollTop = container.scrollHeight;
};

function addRow(data = { s: "", i: "", p: "", ns: "", push: "" }) {
    const row = document.createElement('div');
    row.className = 'transition-row';
    row.innerHTML = `
        <input type="text" value="${data.s}" placeholder="q0">
        <input type="text" value="${data.i}" placeholder="a">
        <input type="text" value="${data.p}" placeholder="Z">
        <span class="arrow">→</span>
        <input type="text" value="${data.ns}" placeholder="q1">
        <input type="text" value="${data.push}" placeholder="AZ">
        <span class="remove-row">×</span>
    `;
    row.querySelector('.remove-row').onclick = () => row.remove();
    table.appendChild(row);
}

// Machine Logic
function reset() {
    clearInterval(runTimer);
    const rows = document.querySelectorAll('.transition-row');
    config.transitions = Array.from(rows).map(r => {
        const inps = r.querySelectorAll('input');
        return { s: inps[0].value, i: inps[1].value, p: inps[2].value, ns: inps[3].value, push: inps[4].value.split('') };
    });
    config.start = document.getElementById('startState').value;
    config.accept = document.getElementById('acceptStates').value.split(',').map(s => s.trim());
    config.states = [...new Set(config.transitions.flatMap(t => [t.s, t.ns]))];

    state = { current: config.start, stack: ["Z"], tapeIdx: 0, halted: false };
    document.getElementById('logContainer').innerHTML = "";
    log(`Initialized machine at <span class="hl">${state.current}</span>.`);
    render();
}

function step() {
    if (state.halted) return;
    const tape = document.getElementById('inputString').value;
    const char = state.tapeIdx < tape.length ? tape[state.tapeIdx] : "";
    const top = state.stack[state.stack.length - 1] || "";

    const trans = config.transitions.find(t => t.s === state.current && (t.i === char || t.i === "") && (t.p === top || t.p === ""));

    if (!trans) {
        state.halted = true;
        const accepted = state.tapeIdx >= tape.length && config.accept.includes(state.current);
        log(accepted ? `<span style="color:var(--success)">String Accepted!</span>` : `<span style="color:var(--accent)">String Rejected.</span>`);
        render();
        return;
    }

    let msg = `Step: δ(${state.current}, ${trans.i || 'ε'}, ${trans.p || 'ε'}) → (${trans.ns}, ${trans.push.join('') || 'ε'})<br>`;
    
    if (trans.i !== "") state.tapeIdx++;
    if (trans.p !== "") state.stack.pop();
    if (trans.push.length > 0) {
        for (let i = trans.push.length - 1; i >= 0; i--) state.stack.push(trans.push[i]);
    }
    state.current = trans.ns;
    
    log(msg + `New State: <span class="hl">${state.current}</span> | Stack Top: <span class="hl">${state.stack[state.stack.length-1] || 'Empty'}</span>`);
    render();
}

function render() {
    // States
    const sCont = document.getElementById('statesContainer');
    sCont.innerHTML = "";
    config.states.forEach(s => {
        const div = document.createElement('div');
        div.className = `state-node ${s === state.current ? 'active' : ''} ${config.accept.includes(s) ? 'accept' : ''}`;
        div.innerText = s;
        sCont.appendChild(div);
    });

    // Tape
    const tCont = document.getElementById('tapeContainer');
    const input = document.getElementById('inputString').value;
    tCont.innerHTML = "";
    [...input, ""].forEach((c, i) => {
        const div = document.createElement('div');
        div.className = `tape-cell ${i === state.tapeIdx ? 'active' : ''}`;
        div.innerText = c || "ε";
        tCont.appendChild(div);
    });

    // Stack
    const stCont = document.getElementById('stackContainer');
    stCont.innerHTML = "";
    state.stack.forEach((s, i) => {
        const div = document.createElement('div');
        div.className = `stack-block ${i === state.stack.length - 1 ? 'top' : ''}`;
        div.innerText = s;
        stCont.appendChild(div);
    });
}

// Events
document.getElementById('presetSelect').onchange = (e) => {
    const p = PRESETS[e.target.value];
    if (!p) return;
    document.getElementById('startState').value = p.start;
    document.getElementById('acceptStates').value = p.accept;
    document.getElementById('inputString').value = p.input;
    table.innerHTML = "";
    p.rows.forEach(r => addRow(r));
    reset();
};

document.getElementById('addRowBtn').onclick = () => addRow();
document.getElementById('resetBtn').onclick = reset;
document.getElementById('stepBtn').onclick = step;
document.getElementById('runBtn').onclick = () => {
    clearInterval(runTimer);
    runTimer = setInterval(step, 2000 - document.getElementById('speedSlider').value);
};
document.getElementById('pauseBtn').onclick = () => clearInterval(runTimer);

// Boot
document.getElementById('presetSelect').value = "anbn";
document.getElementById('presetSelect').dispatchEvent(new Event('change'));