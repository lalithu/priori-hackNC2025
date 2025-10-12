// ui.js — PRI0RI Interface Module
export function createUI(settings) {
  let nextFuncId = 1;
  // ══════════════════════════════════════════════════════
  // DOM REFERENCES
  // ══════════════════════════════════════════════════════
  const inputPanel = document.getElementById('input-panel');
  const aiPanel = document.getElementById('ai-output');
  const footer = document.getElementById('status-line');

  // ══════════════════════════════════════════════════════
  // FUNCTION INPUT AREA
  // ══════════════════════════════════════════════════════
  const funcContainer = document.createElement('div');
  Object.assign(funcContainer.style, {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  });
  inputPanel.appendChild(funcContainer);

  const addFunctionInput = (placeholderText = 'Enter F(x, y) = 0', afterRow = null) => {
    // Row wrapper so we can attach a delete button per input
    const row = document.createElement('div');
    Object.assign(row.style, {
      display: 'flex',
      gap: '8px',
      alignItems: 'flex-start',
    });

    const funcBox = document.createElement('textarea');
    const id = `f${nextFuncId++}`;
    funcBox.dataset.id = id;
    Object.assign(funcBox.style, {
      background: '#000',
      color: '#00ffb3',
      border: '1px solid rgba(0,255,179,0.3)',
      fontFamily: "'Share Tech Mono', monospace",
      fontSize: '13px',
      padding: '6px',
      resize: 'none',
      height: '60px',
      flex: '1 1 auto',
    });
    funcBox.placeholder = placeholderText;

    const delBtn = document.createElement('button');
    delBtn.innerText = '✕';
    Object.assign(delBtn.style, {
      background: 'transparent',
      border: '1px solid rgba(255,80,80,0.2)',
      color: '#ff8080',
      cursor: 'pointer',
      height: '32px',
      width: '32px',
      padding: '0',
    });
    delBtn.title = 'Remove this function';
    delBtn.onclick = () => {
      // remove the DOM row immediately
      row.remove();
      // notify the rest of the app so any associated plot can be removed
      document.dispatchEvent(new CustomEvent('function-removed', { detail: { id } }));
    };

    // Keyboard shortcuts: Enter to create a new box after this one; Backspace on empty to delete and focus previous
    funcBox.addEventListener('keydown', (e) => {
      // Enter => create new input after current
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        const newBox = addFunctionInput('Enter F(x, y) = 0', row);
        newBox.focus();
        return;
      }

      // Backspace on empty => remove this box and focus previous
      if (e.key === 'Backspace' && funcBox.value.trim() === '') {
        const prev = row.previousElementSibling;
        if (prev && prev.querySelector && prev.querySelector('textarea')) {
          e.preventDefault();
          row.remove();
          document.dispatchEvent(new CustomEvent('function-removed', { detail: { id } }));
          const prevBox = prev.querySelector('textarea');
          prevBox.focus();
        } else {
          // If there's no previous box, just prevent default to avoid navigating away
          e.preventDefault();
        }
      }
    });

    row.appendChild(funcBox);
    row.appendChild(delBtn);
    if (afterRow && afterRow.parentNode === funcContainer) {
      funcContainer.insertBefore(row, afterRow.nextSibling);
    } else {
      funcContainer.appendChild(row);
    }
    return funcBox;
  };

  // Default function input
  const funcInput = addFunctionInput();

  // + Add Function button
  const addBtn = document.createElement('button');
  addBtn.innerText = '+ Add Function';
  Object.assign(addBtn.style, {
    background: 'transparent',
    border: '1px solid var(--green)',
    color: 'var(--green)',
    cursor: 'pointer',
  });
  addBtn.onmouseenter = () =>
    (addBtn.style.background = 'rgba(0,255,179,0.15)');
  addBtn.onmouseleave = () =>
    (addBtn.style.background = 'transparent');
  addBtn.onclick = () => {
    const n = addFunctionInput();
    n.focus();
  };
  inputPanel.appendChild(addBtn);

  // ══════════════════════════════════════════════════════
  // AI HELPER
  // ══════════════════════════════════════════════════════
  const aiLabel = document.createElement('h3');
  aiLabel.innerText = 'AI HELPER';
  Object.assign(aiLabel.style, {
    marginTop: '15px',
    marginBottom: '3px',
    color: '#ff7e1d',
  });
  inputPanel.appendChild(aiLabel);

  const aiInput = document.createElement('textarea');
  Object.assign(aiInput.style, {
    background: '#000',
    color: '#ff7e1d',
    border: '1px solid rgba(255,126,29,0.4)',
    fontFamily: "'Share Tech Mono', monospace",
    fontSize: '13px',
    padding: '6px',
    resize: 'none',
    height: '70px',
  });
  aiInput.placeholder = 'Describe or ask Priori (e.g. “plot a torus”)';
  inputPanel.appendChild(aiInput);

  // ══════════════════════════════════════════════════════
  // EXECUTE PLOT BUTTON — GEMINI INTEGRATED
  // ══════════════════════════════════════════════════════
  const plotBtn = document.createElement('button');
  plotBtn.innerText = 'EXECUTE PLOT ▷';
  Object.assign(plotBtn.style, {
    marginTop: '10px',
    background: 'transparent',
    border: '1px solid var(--green)',
    color: '#00ffb3',
    fontWeight: 'bold',
    cursor: 'pointer',
  });
  plotBtn.onmouseenter = () =>
    (plotBtn.style.background = 'rgba(0,255,179,0.15)');
  plotBtn.onmouseleave = () =>
    (plotBtn.style.background = 'transparent');

  // ─────────────────────────────────────────────
  // When pressed → send prompt to Gemini API
  // ─────────────────────────────────────────────
  plotBtn.onclick = async () => {
    const prompt = aiInput.value.trim();
    if (!prompt) {
      aiPanel.innerHTML =
        `<p style="color:#ff7e1d;">⚠️ Enter a natural-language prompt first.</p>`;
      return;
    }

    aiPanel.innerHTML =
      `<p style="color:#00ffb3;">🛰️ Transmitting to Gemini...</p>`;
    footer.textContent = 'Processing query via Priori AI core...';

    try {
      const response = await fetch('/api/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
      });

      const data = await response.json();

      if (data.output) {
        aiPanel.innerHTML =
          `<pre style="white-space:pre-wrap; color:#00ffb3;">${data.output}</pre>`;
        footer.textContent = 'Response received ▷ Gemini 2.5 Flash';
      } else {
        aiPanel.innerHTML =
          `<p style="color:#ff7e1d;">⚠️ No output received from Gemini.</p>`;
        footer.textContent = 'Error ▷ Empty response';
      }
    } catch (err) {
      console.error(err);
      aiPanel.innerHTML =
        `<p style="color:#ff7e1d;">❌ Connection error: ${err.message}</p>`;
      footer.textContent = 'System fault ▷ Retry';
    }
  };

  inputPanel.appendChild(plotBtn);

  // ══════════════════════════════════════════════════════
  // INITIAL OUTPUT + FOOTER
  // ══════════════════════════════════════════════════════
  aiPanel.innerHTML = `<p>Awaiting data stream...</p>`;
  footer.textContent =
    '© Joshua Gunn & Lalith Uriti | Chapel Hill, NC | HackNC 2025';

  // Return UI handles for main.js use
  return { funcInput, funcContainer, aiInput, aiPanel, plotBtn, settings };
}
