// =========================================================================
// 1. STATE & DEFAULT DATA (Sesuai file PIPA SOAL LAMA 15 & SIMPUL SOAL LAMA 13)
// =========================================================================
const DEFAULT_NODES = [
  { name: 'A', qExt: 100 },
  { name: 'B', qExt: -20 },
  { name: 'C', qExt: -30 },
  { name: 'D', qExt: -50 }
];

const DEFAULT_PIPES = [
  { name: 'AB', k: 2, loops: [1, 0] },
  { name: 'BC', k: 1, loops: [1, -1] },
  { name: 'AC', k: 4, loops: [-1, 0] },
  { name: 'BD', k: 5, loops: [0, 1] },
  { name: 'CD', k: 1, loops: [0, -1] }
];

let appState = {
  nodes: JSON.parse(JSON.stringify(DEFAULT_NODES)),
  pipes: JSON.parse(JSON.stringify(DEFAULT_PIPES)),
  loopCount: 2,
  precisionMethod: 'B',
  tolerance: 0.001,
  exponentN: 2.0,
  maxIter: 100,
  chartView: 'HC_CONV',   // 'HC_CONV' | 'NR_CONV' | 'COMPARE'
  diagramMethod: 'HC',    // 'HC' | 'NR'
  logMethod: 'HC',        // 'HC' | 'NR'
  isLight: false,
  lastResult: null
};

let mainChartInstance = null;

// Color palette for multi-pipe line series
const SERIES_COLORS = [
  '#22d3ee', '#34d399', '#fbbf24', '#f472b6', '#a78bfa',
  '#38bdf8', '#fb7185', '#4ade80', '#facc15', '#818cf8'
];

// =========================================================================
// 2. UI THEME & TOAST NOTIFICATIONS
// =========================================================================
function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  const colors = {
    success: 'bg-emerald-950/95 border-emerald-500/50 text-emerald-200',
    error: 'bg-rose-950/95 border-rose-500/50 text-rose-200',
    warning: 'bg-amber-950/95 border-amber-500/50 text-amber-200',
    info: 'bg-slate-900/95 border-brand-500/50 text-slate-100'
  };
  const icons = {
    success: 'check-circle',
    error: 'alert-circle',
    warning: 'alert-triangle',
    info: 'info'
  };

  const toast = document.createElement('div');
  toast.className = `pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-xl border shadow-2xl backdrop-blur-md text-xs font-medium transition-all duration-300 transform translate-y-2 opacity-0 ${colors[type] || colors.info}`;
  toast.innerHTML = `
    <i data-lucide="${icons[type] || 'info'}" class="w-4 h-4 shrink-0"></i>
    <span class="flex-1">${message}</span>
  `;
  container.appendChild(toast);
  lucide.createIcons({ nodes: [toast] });

  requestAnimationFrame(() => {
    toast.classList.remove('translate-y-2', 'opacity-0');
  });

  setTimeout(() => {
    toast.classList.add('opacity-0', 'translate-y-2');
    setTimeout(() => toast.remove(), 300);
  }, 3600);
}

function setColorTheme(themeName) {
  document.body.setAttribute('data-theme', themeName);
  document.querySelectorAll('.theme-dot').forEach(btn => {
    const isSelected = btn.getAttribute('data-tbtn') === themeName;
    if (isSelected) {
      btn.classList.add('ring-2', 'ring-white', 'scale-110');
      btn.classList.remove('opacity-75');
    } else {
      btn.classList.remove('ring-2', 'ring-white', 'scale-110');
      btn.classList.add('opacity-75');
    }
  });
  if (appState.lastResult) {
    renderChart();
    renderNetworkDiagram();
  }
}

function toggleSurfaceMode() {
  appState.isLight = !appState.isLight;
  const body = document.body;
  const header = document.getElementById('mainHeader');
  const icon = document.getElementById('surfaceIcon');
  const title = document.getElementById('appTitle');

  if (appState.isLight) {
    body.classList.add('light-mode');
    header.classList.remove('bg-slate-900/80', 'border-slate-800/80');
    header.classList.add('bg-white/85', 'border-slate-200');
    title.classList.remove('from-white', 'via-slate-100');
    title.classList.add('from-slate-900', 'via-slate-800');
    icon.setAttribute('data-lucide', 'moon');
    document.querySelectorAll('.panel-card').forEach(el => {
      el.classList.remove('bg-slate-900/75', 'border-slate-800/90');
      el.classList.add('bg-white/90', 'border-slate-200/90');
    });
    document.querySelectorAll('.panel-title').forEach(el => {
      el.classList.remove('text-slate-100', 'text-slate-200', 'text-white');
      el.classList.add('text-slate-900');
    });
  } else {
    body.classList.remove('light-mode');
    header.classList.add('bg-slate-900/80', 'border-slate-800/80');
    header.classList.remove('bg-white/85', 'border-slate-200');
    title.classList.add('from-white', 'via-slate-100');
    title.classList.remove('from-slate-900', 'via-slate-800');
    icon.setAttribute('data-lucide', 'sun');
    document.querySelectorAll('.panel-card').forEach(el => {
      el.classList.add('bg-slate-900/75', 'border-slate-800/90');
      el.classList.remove('bg-white/90', 'border-slate-200/90');
    });
    document.querySelectorAll('.panel-title').forEach(el => {
      el.classList.add('text-slate-100');
      el.classList.remove('text-slate-900');
    });
  }
  lucide.createIcons();
  if (appState.lastResult) renderChart();
}

function selectPrecision(code, tolValue) {
  appState.precisionMethod = code;
  document.querySelectorAll('.prec-btn').forEach(btn => {
    const active = btn.getAttribute('data-prec') === code;
    if (active) {
      btn.classList.remove('border-slate-700', 'bg-slate-950/60');
      btn.classList.add('border-brand-500', 'bg-brand-500/15');
      btn.querySelector('div:first-child').classList.add('text-brand-400');
    } else {
      btn.classList.add('border-slate-700', 'bg-slate-950/60');
      btn.classList.remove('border-brand-500', 'bg-brand-500/15');
      btn.querySelector('div:first-child').classList.remove('text-brand-400');
    }
  });

  if (tolValue !== null) {
    appState.tolerance = tolValue;
    document.getElementById('inputTolerance').value = tolValue;
  }
  runSimulation();
}

function onCustomTolInput() {
  selectPrecision('CUSTOM', null);
}

// =========================================================================
// 3. INTERACTIVE TABLE EDITORS (SIMPUL & PIPA)
// =========================================================================
function renderEditors() {
  renderNodeTable();
  renderPipeTable();
  updateContinuityIndicator();
}

function renderNodeTable() {
  const tbody = document.getElementById('nodeTableBody');
  tbody.innerHTML = '';

  appState.nodes.forEach((node, idx) => {
    const tr = document.createElement('tr');
    tr.className = 'hover:bg-slate-800/40 transition-colors';
    tr.innerHTML = `
      <td class="py-1.5 px-3">
        <input type="text" value="${node.name}" maxlength="6"
          onchange="updateNodeName(${idx}, this.value)"
          class="w-16 px-2 py-1 rounded bg-slate-950/80 border border-slate-700 text-amber-300 font-bold uppercase focus:outline-none focus:border-brand-500" />
      </td>
      <td class="py-1.5 px-3">
        <input type="number" step="any" value="${node.qExt}"
          onchange="updateNodeQ(${idx}, this.value)"
          class="w-full px-2 py-1 rounded bg-slate-950/80 border border-slate-700 text-slate-100 focus:outline-none focus:border-brand-500" />
      </td>
      <td class="py-1.5 px-2 text-center">
        <button onclick="removeNodeRow(${idx})" title="Hapus Simpul"
          class="p-1 rounded hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 transition cursor-pointer">
          <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
        </button>
      </td>
    `;
    tbody.appendChild(tr);
  });
  lucide.createIcons({ nodes: [tbody] });
}

function renderPipeTable() {
  const thead = document.getElementById('pipeTableHead');
  const tbody = document.getElementById('pipeTableBody');

  let loopHeaders = '';
  for (let l = 0; l < appState.loopCount; l++) {
    loopHeaders += `<th class="py-2.5 px-2 border-b border-slate-800 text-center">Loop ${l + 1}</th>`;
  }

  thead.innerHTML = `
    <tr>
      <th class="py-2.5 px-3 border-b border-slate-800">Pipa</th>
      <th class="py-2.5 px-3 border-b border-slate-800">K (Resistansi)</th>
      ${loopHeaders}
      <th class="py-2.5 px-2 border-b border-slate-800 text-center w-10">Aksi</th>
    </tr>
  `;

  tbody.innerHTML = '';
  appState.pipes.forEach((pipe, idx) => {
    while (pipe.loops.length < appState.loopCount) pipe.loops.push(0);
    if (pipe.loops.length > appState.loopCount) pipe.loops = pipe.loops.slice(0, appState.loopCount);

    let loopCells = '';
    for (let l = 0; l < appState.loopCount; l++) {
      const val = pipe.loops[l];
      const badgeColor = val === 1 ? 'text-emerald-400 border-emerald-500/40' : (val === -1 ? 'text-rose-400 border-rose-500/40' : 'text-slate-400 border-slate-700');
      loopCells += `
        <td class="py-1.5 px-2 text-center">
          <select onchange="updatePipeLoop(${idx}, ${l}, this.value)"
            class="px-2 py-1 rounded bg-slate-950/80 border ${badgeColor} font-bold focus:outline-none focus:border-brand-500 cursor-pointer">
            <option value="1" ${val === 1 ? 'selected' : ''}>1</option>
            <option value="0" ${val === 0 ? 'selected' : ''}>0</option>
            <option value="-1" ${val === -1 ? 'selected' : ''}>-1</option>
          </select>
        </td>
      `;
    }

    const tr = document.createElement('tr');
    tr.className = 'hover:bg-slate-800/40 transition-colors';
    tr.innerHTML = `
      <td class="py-1.5 px-3">
        <input type="text" value="${pipe.name}" maxlength="10"
          onchange="updatePipeName(${idx}, this.value)"
          class="w-20 px-2 py-1 rounded bg-slate-950/80 border border-slate-700 text-brand-300 font-bold uppercase focus:outline-none focus:border-brand-500" />
      </td>
      <td class="py-1.5 px-3">
        <input type="number" step="any" min="0.000001" value="${pipe.k}"
          onchange="updatePipeK(${idx}, this.value)"
          class="w-24 px-2 py-1 rounded bg-slate-950/80 border border-slate-700 text-slate-100 focus:outline-none focus:border-brand-500" />
      </td>
      ${loopCells}
      <td class="py-1.5 px-2 text-center">
        <button onclick="removePipeRow(${idx})" title="Hapus Pipa"
          class="p-1 rounded hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 transition cursor-pointer">
          <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
        </button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  document.getElementById('networkSummaryText').textContent =
    `${appState.pipes.length} Pipa • ${appState.nodes.length} Simpul • ${appState.loopCount} Loop`;
  lucide.createIcons({ nodes: [tbody] });
}

function updateNodeName(idx, val) {
  const clean = val.trim().toUpperCase();
  if (clean) appState.nodes[idx].name = clean;
  renderEditors();
}

function updateNodeQ(idx, val) {
  appState.nodes[idx].qExt = parseFloat(val) || 0;
  updateContinuityIndicator();
}

function addNodeRow() {
  const nextChar = String.fromCharCode(65 + (appState.nodes.length % 26));
  const candidate = appState.nodes.some(n => n.name === nextChar) ? `N${appState.nodes.length + 1}` : nextChar;
  appState.nodes.push({ name: candidate, qExt: 0 });
  renderEditors();
}

function removeNodeRow(idx) {
  if (appState.nodes.length <= 2) {
    showToast('Minimal harus terdapat 2 simpul dalam jaringan.', 'warning');
    return;
  }
  appState.nodes.splice(idx, 1);
  renderEditors();
}

function updatePipeName(idx, val) {
  const clean = val.trim().toUpperCase();
  if (clean) appState.pipes[idx].name = clean;
  renderEditors();
}

function updatePipeK(idx, val) {
  const num = parseFloat(val);
  appState.pipes[idx].k = (!isNaN(num) && num > 0) ? num : 1.0;
  renderEditors();
}

function updatePipeLoop(pipeIdx, loopIdx, val) {
  appState.pipes[pipeIdx].loops[loopIdx] = parseInt(val, 10) || 0;
  renderPipeTable();
}

function addPipeRow() {
  const n1 = appState.nodes[0]?.name || 'A';
  const n2 = appState.nodes[appState.nodes.length - 1]?.name || 'B';
  appState.pipes.push({
    name: `${n1}${n2}`,
    k: 1,
    loops: new Array(appState.loopCount).fill(0)
  });
  renderEditors();
}

function removePipeRow(idx) {
  if (appState.pipes.length <= 1) {
    showToast('Minimal harus terdapat 1 pipa.', 'warning');
    return;
  }
  appState.pipes.splice(idx, 1);
  renderEditors();
}

function addLoopColumn() {
  appState.loopCount += 1;
  appState.pipes.forEach(p => p.loops.push(0));
  renderEditors();
}

function removeLoopColumn() {
  if (appState.loopCount <= 1) {
    showToast('Minimal harus terdapat 1 loop.', 'warning');
    return;
  }
  appState.loopCount -= 1;
  appState.pipes.forEach(p => p.loops.pop());
  renderEditors();
}

function updateContinuityIndicator() {
  const sumQ = appState.nodes.reduce((acc, n) => acc + (Number(n.qExt) || 0), 0);
  const badge = document.getElementById('continuityBadge');
  const valEl = document.getElementById('totalNetQ');
  valEl.textContent = sumQ.toFixed(4);

  if (Math.abs(sumQ) <= 1e-6) {
    badge.className = 'mt-3 px-3 py-2 rounded-xl text-xs flex items-center justify-between bg-emerald-500/10 border border-emerald-500/25 text-emerald-300';
  } else {
    badge.className = 'mt-3 px-3 py-2 rounded-xl text-xs flex items-center justify-between bg-amber-500/15 border border-amber-500/35 text-amber-300';
  }
}

function loadDefaultExample() {
  appState.nodes = JSON.parse(JSON.stringify(DEFAULT_NODES));
  appState.pipes = JSON.parse(JSON.stringify(DEFAULT_PIPES));
  appState.loopCount = 2;
  document.getElementById('pipaFileName').textContent = 'Default: PIPA SOAL LAMA 15';
  document.getElementById('simpulFileName').textContent = 'Default: SIMPUL SOAL LAMA 13';
  document.getElementById('excelFileName').textContent = '';
  renderEditors();
  runSimulation();
  showToast('Data contoh soal default berhasil dimuat ulang.', 'info');
}

// =========================================================================
// 4. FILE PARSERS (.TXT & EXCEL .XLSX / .XLS / .CSV)
// =========================================================================
function parsePipeLines(lines) {
  const parsedPipes = [];
  let detectedLoops = 0;

  for (const rawLine of lines) {
    const line = String(rawLine || '').trim();
    if (!line) continue;
    const upper = line.toUpperCase();
    if (upper === '[PIPA]' || upper.startsWith('PIPA')) continue;

    // Split by tab, comma, semicolon, or whitespace
    const tokens = line.split(/[	,;]+|\s+/).map(t => t.trim()).filter(Boolean);
    if (tokens.length < 3) continue;

    const name = tokens[0].toUpperCase();
    const k = parseFloat(tokens[1].replace(',', '.'));
    if (isNaN(k)) continue;

    const loops = [];
    for (let i = 2; i < tokens.length; i++) {
      const dir = parseInt(tokens[i], 10);
      loops.push(isNaN(dir) ? 0 : dir);
    }
    detectedLoops = Math.max(detectedLoops, loops.length);
    parsedPipes.push({ name, k, loops });
  }

  if (parsedPipes.length === 0) {
    throw new Error('Tidak ditemukan baris data pipa yang valid.');
  }

  parsedPipes.forEach(p => {
    while (p.loops.length < detectedLoops) p.loops.push(0);
  });

  return { pipes: parsedPipes, loopCount: Math.max(1, detectedLoops) };
}

function parseNodeLines(lines) {
  const parsedNodes = [];
  for (const rawLine of lines) {
    const line = String(rawLine || '').trim();
    if (!line) continue;
    const upper = line.toUpperCase();
    if (upper === '[SIMPUL]' || upper.startsWith('SIMPUL')) continue;

    const tokens = line.split(/[	,;]+|\s+/).map(t => t.trim()).filter(Boolean);
    if (tokens.length < 2) continue;

    const name = tokens[0].toUpperCase();
    const qExt = parseFloat(tokens[1].replace(',', '.'));
    if (!isNaN(qExt)) {
      parsedNodes.push({ name, qExt });
    }
  }

  if (parsedNodes.length === 0) {
    throw new Error('Tidak ditemukan baris data simpul yang valid.');
  }
  return parsedNodes;
}

function handlePipaTxtUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const text = e.target.result;
      // Check if single TXT contains both [PIPA] and [SIMPUL]
      if (text.toUpperCase().includes('[SIMPUL]') && text.toUpperCase().includes('[PIPA]')) {
        parseCombinedTxt(text, file.name);
        return;
      }
      const lines = text.split(/?
/);
      const { pipes, loopCount } = parsePipeLines(lines);
      appState.pipes = pipes;
      appState.loopCount = loopCount;
      ensureNodesFromPipes();
      document.getElementById('pipaFileName').textContent = file.name;
      renderEditors();
      runSimulation();
      showToast(`File pipa "${file.name}" berhasil dimuat (${pipes.length} pipa).`, 'success');
    } catch (err) {
      showToast(`Gagal membaca file pipa: ${err.message}`, 'error');
    }
  };
  reader.readAsText(file);
  event.target.value = '';
}

function handleSimpulTxtUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const text = e.target.result;
      if (text.toUpperCase().includes('[SIMPUL]') && text.toUpperCase().includes('[PIPA]')) {
        parseCombinedTxt(text, file.name);
        return;
      }
      const lines = text.split(/?
/);
      const nodes = parseNodeLines(lines);
      appState.nodes = nodes;
      document.getElementById('simpulFileName').textContent = file.name;
      renderEditors();
      runSimulation();
      showToast(`File simpul "${file.name}" berhasil dimuat (${nodes.length} simpul).`, 'success');
    } catch (err) {
      showToast(`Gagal membaca file simpul: ${err.message}`, 'error');
    }
  };
  reader.readAsText(file);
  event.target.value = '';
}

function parseCombinedTxt(text, filename) {
  const lines = text.split(/?
/);
  let section = '';
  const pipeLines = [];
  const nodeLines = [];

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (line.toUpperCase() === '[PIPA]') { section = 'PIPA'; continue; }
    if (line.toUpperCase() === '[SIMPUL]') { section = 'SIMPUL'; continue; }
    if (section === 'PIPA') pipeLines.push(line);
    else if (section === 'SIMPUL') nodeLines.push(line);
  }

  const { pipes, loopCount } = parsePipeLines(pipeLines);
  const nodes = parseNodeLines(nodeLines);
  appState.pipes = pipes;
  appState.loopCount = loopCount;
  appState.nodes = nodes;
  document.getElementById('pipaFileName').textContent = filename;
  document.getElementById('simpulFileName').textContent = filename;
  renderEditors();
  runSimulation();
  showToast(`File gabungan "${filename}" berhasil dimuat!`, 'success');
}

function handleExcelUpload(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = new Uint8Array(e.target.result);
      const workbook = XLSX.read(data, { type: 'array' });
      const sheetNames = workbook.SheetNames;

      // Find PIPA sheet and SIMPUL sheet
      const pipaSheetName = sheetNames.find(s => s.toUpperCase().includes('PIPA')) || sheetNames[0];
      const simpulSheetName = sheetNames.find(s => s.toUpperCase().includes('SIMPUL')) || (sheetNames.length > 1 ? sheetNames[1] : null);

      const pipaRows = XLSX.utils.sheet_to_json(workbook.Sheets[pipaSheetName], { header: 1 });
      const pipaLines = pipaRows.map(r => r.join('	'));
      const { pipes, loopCount } = parsePipeLines(pipaLines);
      appState.pipes = pipes;
      appState.loopCount = loopCount;

      if (simpulSheetName) {
        const simpulRows = XLSX.utils.sheet_to_json(workbook.Sheets[simpulSheetName], { header: 1 });
        const simpulLines = simpulRows.map(r => r.join('	'));
        appState.nodes = parseNodeLines(simpulLines);
      } else {
        ensureNodesFromPipes();
      }

      document.getElementById('excelFileName').textContent = file.name;
      renderEditors();
      runSimulation();
      showToast(`Excel "${file.name}" berhasil diproses (${pipes.length} pipa, ${appState.nodes.length} simpul).`, 'success');
    } catch (err) {
      showToast(`Error membaca Excel: ${err.message}`, 'error');
    }
  };
  reader.readAsArrayBuffer(file);
  event.target.value = '';
}

function ensureNodesFromPipes() {
  const existing = new Map(appState.nodes.map(n => [n.name, n.qExt]));
  appState.pipes.forEach(p => {
    if (p.name.length >= 2) {
      const u = p.name[0];
      const v = p.name[1];
      if (!existing.has(u)) existing.set(u, 0);
      if (!existing.has(v)) existing.set(v, 0);
    }
  });
  appState.nodes = Array.from(existing.entries()).map(([name, qExt]) => ({ name, qExt }));
}

// =========================================================================
// 5. CORE MATHEMATICAL SOLVER (PORTED DIRECTLY FROM USER PYTHON SCRIPT)
// =========================================================================
function solvePipeNetwork() {
  const tol = parseFloat(document.getElementById('inputTolerance').value) || 0.001;
  const nExp = parseFloat(document.getElementById('inputExponent').value) || 2.0;
  const maxIter = parseInt(document.getElementById('inputMaxIter').value, 10) || 100;

  appState.tolerance = tol;
  appState.exponentN = nExp;
  appState.maxIter = maxIter;

  // Map debit_simpul & daftar_urutan_pipa
  const debitSimpul = {};
  appState.nodes.forEach(node => {
    debitSimpul[node.name] = Number(node.qExt) || 0.0;
  });

  const daftarUrutanPipa = [];
  const dataPipa = {};
  const loopKolom = Array.from({ length: appState.loopCount }, () => ({}));

  appState.pipes.forEach(p => {
    const nama = p.name.trim().toUpperCase();
    if (!nama) return;
    daftarUrutanPipa.push(nama);
    dataPipa[nama] = { Q: 0.0, K: Number(p.k) || 1.0 };

    for (let idxLoop = 0; idxLoop < appState.loopCount; idxLoop++) {
      const arah = Number(p.loops[idxLoop]) || 0;
      if (arah !== 0) {
        loopKolom[idxLoop][nama] = arah;
      }
    }

    if (nama.length >= 2) {
      const u = nama[0];
      const v = nama[1];
      if (!(u in debitSimpul)) debitSimpul[u] = 0.0;
      if (!(v in debitSimpul)) debitSimpul[v] = 0.0;
    }
  });

  const strukturJaringan = loopKolom.filter(loop => Object.keys(loop).length > 0);
  const mLoop = strukturJaringan.length;
  const totalNetSimpul = Object.values(debitSimpul).reduce((a, b) => a + b, 0);

  // -----------------------------------------------------------------------
  // STEP 3 (Python): TENTUKAN Q AWAL OTOMATIS DARI SIMPUL (SPANNING TREE)
  // -----------------------------------------------------------------------
  const adj = {};
  Object.keys(debitSimpul).forEach(s => { adj[s] = []; });

  daftarUrutanPipa.forEach(nama => {
    if (nama.length >= 2) {
      const u = nama[0];
      const v = nama[1];
      adj[u].push({ tetangga: v, namaP: nama, tanda: 1.0 });
      adj[v].push({ tetangga: u, namaP: nama, tanda: -1.0 });
    }
  });

  const simpulKeys = Object.keys(debitSimpul);
  const simpulStart = simpulKeys.reduce((best, s) =>
    debitSimpul[s] > debitSimpul[best] ? s : best, simpulKeys[0]);

  const dikunjungi = new Set();
  const pipaPohon = new Set();

  function hitungBebanSubtree(node) {
    dikunjungi.add(node);
    let kebutuhan = -debitSimpul[node];
    for (const edge of (adj[node] || [])) {
      if (!dikunjungi.has(edge.tetangga)) {
        pipaPohon.add(edge.namaP);
        kebutuhan += hitungBebanSubtree(edge.tetangga);
      }
    }
    return kebutuhan;
  }

  if (simpulStart) {
    hitungBebanSubtree(simpulStart);
  }

  const dikunjungiAlur = new Set();
  function alirkanPohon(node, pasokanMasuk) {
    dikunjungiAlur.add(node);
    const sisaAliran = pasokanMasuk + debitSimpul[node];
    const cabangAnak = (adj[node] || []).filter(
      edge => !dikunjungiAlur.has(edge.tetangga) && pipaPohon.has(edge.namaP)
    );
    if (cabangAnak.length === 0) return;
    const porsi = sisaAliran / cabangAnak.length;
    for (const edge of cabangAnak) {
      dataPipa[edge.namaP].Q = porsi * edge.tanda;
      alirkanPohon(edge.tetangga, porsi);
    }
  }

  if (simpulStart) {
    alirkanPohon(simpulStart, 0.0);
  }

  daftarUrutanPipa.forEach(nama => {
    if (!pipaPohon.has(nama) && dataPipa[nama].Q === 0.0) {
      dataPipa[nama].Q = 1.0;
    }
  });

  const qAwal = {};
  daftarUrutanPipa.forEach(nama => { qAwal[nama] = dataPipa[nama].Q; });

  // -----------------------------------------------------------------------
  // STEP 4 (Python): JALANKAN METODE HARDY CROSS
  // -----------------------------------------------------------------------
  const qHC = { ...qAwal };
  const iterasiHCList = [0];
  const historyHC = {};
  const rawHistoryHC = {};

  daftarUrutanPipa.forEach(nama => {
    let arahPatokan = 1;
    for (const loop of strukturJaringan) {
      if (nama in loop) {
        arahPatokan = loop[nama];
        break;
      }
    }
    historyHC[nama] = [qHC[nama] * arahPatokan];
    rawHistoryHC[nama] = [qHC[nama]];
  });

  let iterasiHC = 0;
  if (mLoop > 0) {
    while (true) {
      iterasiHC += 1;
      let belumAkurat = 0;

      for (const ruteLoop of strukturJaringan) {
        let sumH = 0.0;
        let sumD = 0.0;

        for (const [namaPipa, arah] of Object.entries(ruteLoop)) {
          const qLoop = qHC[namaPipa] * arah;
          const K = dataPipa[namaPipa].K;
          sumH += K * qLoop * Math.pow(Math.abs(qLoop), nExp - 1);
          sumD += nExp * K * Math.pow(Math.abs(qLoop), nExp - 1);
        }

        if (sumD === 0) continue;

        const deltaQ = -sumH / sumD;
        if (Math.abs(deltaQ) > tol) {
          belumAkurat += 1;
        }

        for (const [namaPipa, arah] of Object.entries(ruteLoop)) {
          qHC[namaPipa] += deltaQ * arah;
        }
      }

      iterasiHCList.push(iterasiHC);
      daftarUrutanPipa.forEach(nama => {
        let arahPatokan = 1;
        for (const loop of strukturJaringan) {
          if (nama in loop) {
            arahPatokan = loop[nama];
            break;
          }
        }
        historyHC[nama].push(qHC[nama] * arahPatokan);
        rawHistoryHC[nama].push(qHC[nama]);
      });

      if (belumAkurat === 0 || iterasiHC >= maxIter) break;
    }
  }

  // -----------------------------------------------------------------------
  // STEP 5 (Python): JALANKAN METODE NEWTON-RAPHSON (MATRIKS JACOBIAN m x m)
  // -----------------------------------------------------------------------
  const qNR = { ...qAwal };
  const iterasiNRList = [0];
  const historyNR = {};
  const rawHistoryNR = {};

  daftarUrutanPipa.forEach(nama => {
    let arahPatokan = 1;
    for (const loop of strukturJaringan) {
      if (nama in loop) {
        arahPatokan = loop[nama];
        break;
      }
    }
    historyNR[nama] = [qNR[nama] * arahPatokan];
    rawHistoryNR[nama] = [qNR[nama]];
  });

  let iterasiNR = 0;
  if (mLoop > 0) {
    while (true) {
      iterasiNR += 1;
      const F = new Array(mLoop).fill(0.0);
      const J = Array.from({ length: mLoop }, () => new Array(mLoop).fill(0.0));

      for (let i = 0; i < mLoop; i++) {
        const loopI = strukturJaringan[i];
        for (const [namaPipa, arahI] of Object.entries(loopI)) {
          const qP = qNR[namaPipa];
          const kP = dataPipa[namaPipa].K;

          const qLoopI = qP * arahI;
          F[i] += kP * qLoopI * Math.pow(Math.abs(qLoopI), nExp - 1);

          const dhf_dQp = arahI * nExp * kP * Math.pow(Math.abs(qP), nExp - 1);
          for (let j = 0; j < mLoop; j++) {
            const loopJ = strukturJaringan[j];
            if (namaPipa in loopJ) {
              const arahJ = loopJ[namaPipa];
              J[i][j] += dhf_dQp * arahJ;
            }
          }
        }
      }

      const negF = F.map(v => -v);
      const deltaQLoop = solveLinearSystem(J, negF);

      const perubahanPipa = {};
      daftarUrutanPipa.forEach(nama => { perubahanPipa[nama] = 0.0; });

      for (let idxL = 0; idxL < mLoop; idxL++) {
        const loopL = strukturJaringan[idxL];
        for (const [namaPipa, arahL] of Object.entries(loopL)) {
          perubahanPipa[namaPipa] += arahL * deltaQLoop[idxL];
        }
      }

      for (const [namaPipa, dQ] of Object.entries(perubahanPipa)) {
        qNR[namaPipa] += dQ;
      }

      iterasiNRList.push(iterasiNR);
      daftarUrutanPipa.forEach(nama => {
        let arahPatokan = 1;
        for (const loop of strukturJaringan) {
          if (nama in loop) {
            arahPatokan = loop[nama];
            break;
          }
        }
        historyNR[nama].push(qNR[nama] * arahPatokan);
        rawHistoryNR[nama].push(qNR[nama]);
      });

      const maxLoopDelta = Math.max(...deltaQLoop.map(v => Math.abs(v)));
      const maxPipeDelta = Math.max(...Object.values(perubahanPipa).map(v => Math.abs(v)));
      const maxKoreksi = Math.max(maxLoopDelta, maxPipeDelta);

      if (maxKoreksi <= tol || iterasiNR >= maxIter) break;
    }
  }

  // -----------------------------------------------------------------------
  // STEP 6 & 7: RESIDUAL HEADLOSS & VALIDASI KECOCOKAN
  // -----------------------------------------------------------------------
  function hitungResidualLoop(qDict) {
    return strukturJaringan.map(loop => {
      let sH = 0.0;
      for (const [namaP, arah] of Object.entries(loop)) {
        const qL = qDict[namaP] * arah;
        const kP = dataPipa[namaP].K;
        sH += kP * qL * Math.pow(Math.abs(qL), nExp - 1);
      }
      return sH;
    });
  }

  const resHC = hitungResidualLoop(qHC);
  const resNR = hitungResidualLoop(qNR);

  let maxSelisih = 0.0;
  daftarUrutanPipa.forEach(nama => {
    const diff = Math.abs(qHC[nama] - qNR[nama]);
    if (diff > maxSelisih) maxSelisih = diff;
  });

  const residualValid = resHC.every(r => Math.abs(r) <= tol) && resNR.every(r => Math.abs(r) <= tol);
  const semuaCocok = (maxSelisih <= tol) && residualValid;

  return {
    daftarUrutanPipa,
    dataPipa,
    debitSimpul,
    strukturJaringan,
    totalNetSimpul,
    qAwal,
    qHC,
    qNR,
    iterasiHC,
    iterasiNR,
    iterasiHCList,
    iterasiNRList,
    historyHC,
    historyNR,
    rawHistoryHC,
    rawHistoryNR,
    resHC,
    resNR,
    maxSelisih,
    semuaCocok,
    tol,
    nExp
  };
}

// Gaussian Elimination with Partial Pivoting + Regularization Fallback
function solveLinearSystem(A, b) {
  const n = b.length;
  if (n === 0) return [];
  const M = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    let maxRow = col;
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(M[row][col]) > Math.abs(M[maxRow][col])) {
        maxRow = row;
      }
    }
    [M[col], M[maxRow]] = [M[maxRow], M[col]];

    if (Math.abs(M[col][col]) < 1e-14) {
      M[col][col] = M[col][col] >= 0 ? 1e-12 : -1e-12;
    }

    for (let row = col + 1; row < n; row++) {
      const factor = M[row][col] / M[col][col];
      for (let j = col; j <= n; j++) {
        M[row][j] -= factor * M[col][j];
      }
    }
  }

  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let sum = M[i][n];
    for (let j = i + 1; j < n; j++) {
      sum -= M[i][j] * x[j];
    }
    x[i] = sum / M[i][i];
  }
  return x;
}

// =========================================================================
// 6. RUN SIMULATION & RENDER ALL OUTPUTS
// =========================================================================
function runSimulation() {
  try {
    const res = solvePipeNetwork();
    appState.lastResult = res;

    updateKpiCards(res);
    renderComparisonTable(res);
    renderLoopResiduals(res);
    renderIterationLog(res);
    renderChart();
    renderNetworkDiagram();
  } catch (err) {
    console.error(err);
    showToast(`Terjadi kesalahan perhitungan: ${err.message}`, 'error');
  }
}

function updateKpiCards(res) {
  document.getElementById('kpiIterHC').textContent = res.iterasiHC;
  const maxResHC = res.resHC.length ? Math.max(...res.resHC.map(Math.abs)) : 0;
  document.getElementById('kpiResHC').textContent = `Residual maks: ${maxResHC.toExponential(2)}`;

  document.getElementById('kpiIterNR').textContent = res.iterasiNR;
  const maxResNR = res.resNR.length ? Math.max(...res.resNR.map(Math.abs)) : 0;
  document.getElementById('kpiResNR').textContent = `Residual maks: ${maxResNR.toExponential(2)}`;

  document.getElementById('kpiMaxDiff').textContent = res.maxSelisih.toExponential(3);
  document.getElementById('kpiTolInfo').textContent = `Batas toleransi: ${res.tol}`;

  const card = document.getElementById('kpiStatusCard');
  const title = document.getElementById('kpiStatusTitle');
  const desc = document.getElementById('kpiStatusDesc');
  const iconBox = document.getElementById('kpiStatusIconBox');

  if (res.semuaCocok) {
    card.className = 'panel-card rounded-2xl bg-slate-900/75 border border-emerald-500/45 p-4 shadow-lg relative overflow-hidden';
    title.className = 'text-xl font-extrabold text-emerald-400';
    title.textContent = '✓ COCOK (VALID)';
    desc.textContent = `Selisih maks ${res.maxSelisih.toExponential(2)} ≤ tol ${res.tol}.`;
    iconBox.className = 'w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center';
    iconBox.innerHTML = '<i data-lucide="check-circle-2" class="w-4 h-4"></i>';
  } else {
    card.className = 'panel-card rounded-2xl bg-slate-900/75 border border-amber-500/45 p-4 shadow-lg relative overflow-hidden';
    title.className = 'text-xl font-extrabold text-amber-400';
    title.textContent = '✗ BELUM COCOK';
    desc.textContent = `Periksa toleransi / tambah maks iterasi (selisih ${res.maxSelisih.toExponential(2)}).`;
    iconBox.className = 'w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center';
    iconBox.innerHTML = '<i data-lucide="alert-triangle" class="w-4 h-4"></i>';
  }
  lucide.createIcons({ nodes: [iconBox] });
}

function renderComparisonTable(res) {
  const tbody = document.getElementById('resultTableBody');
  tbody.innerHTML = '';

  res.daftarUrutanPipa.forEach(nama => {
    const k = res.dataPipa[nama].K;
    const qa = res.qAwal[nama];
    const qh = res.qHC[nama];
    const qn = res.qNR[nama];
    const diff = Math.abs(qh - qn);
    const ok = diff <= res.tol;

    const tr = document.createElement('tr');
    tr.className = 'hover:bg-slate-800/40 transition-colors';
    tr.innerHTML = `
      <td class="py-3 px-4 font-bold text-slate-100 panel-title">${nama}</td>
      <td class="py-3 px-4 text-right text-slate-400">${k.toFixed(2)}</td>
      <td class="py-3 px-4 text-right text-slate-300">${qa.toFixed(4)}</td>
      <td class="py-3 px-4 text-right font-semibold text-brand-400">${qh.toFixed(6)}</td>
      <td class="py-3 px-4 text-right font-semibold text-accent-400">${qn.toFixed(6)}</td>
      <td class="py-3 px-4 text-right text-slate-300">${diff.toExponential(2)}</td>
      <td class="py-3 px-4 text-center">
        ${ok
          ? '<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">✓ Cocok</span>'
          : '<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-500/15 text-rose-400 border border-rose-500/30">✗ Selisih > Tol</span>'
        }
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function renderLoopResiduals(res) {
  const tbody = document.getElementById('loopResidualBody');
  tbody.innerHTML = '';

  res.resHC.forEach((rH, idx) => {
    const rN = res.resNR[idx] ?? 0;
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="py-2 px-2 font-bold text-slate-200">Loop ${idx + 1}</td>
      <td class="py-2 px-2 text-right text-brand-400">${rH.toFixed(8)}</td>
      <td class="py-2 px-2 text-right text-accent-400">${rN.toFixed(8)}</td>
    `;
    tbody.appendChild(tr);
  });

  const box = document.getElementById('conclusionBox');
  if (res.semuaCocok) {
    box.className = 'mt-3 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-300 leading-relaxed';
    box.innerHTML = `<strong>Kesimpulan:</strong> Metode Hardy Cross <strong>COCOK</strong> digunakan dan selaras dengan Newton-Raphson (selisih maks <code class="font-mono">${res.maxSelisih.toExponential(2)}</code> ≤ tol <code class="font-mono">${res.tol}</code>).`;
  } else {
    box.className = 'mt-3 p-3 rounded-lg bg-amber-500/10 border border-amber-500/25 text-xs text-amber-300 leading-relaxed';
    box.innerHTML = `<strong>Kesimpulan:</strong> Metode Hardy Cross <strong>BELUM</strong> sepenuhnya konvergen terhadap Newton-Raphson pada batas iterasi saat ini. Coba naikkan Maks Iterasi.`;
  }
}

function switchLogMethod(method) {
  appState.logMethod = method;
  document.getElementById('btnLogHC').className = method === 'HC'
    ? 'px-2 py-0.5 rounded bg-brand-500 text-white font-semibold cursor-pointer'
    : 'px-2 py-0.5 rounded bg-slate-800 text-slate-400 hover:text-white font-semibold cursor-pointer';
  document.getElementById('btnLogNR').className = method === 'NR'
    ? 'px-2 py-0.5 rounded bg-accent-500 text-white font-semibold cursor-pointer'
    : 'px-2 py-0.5 rounded bg-slate-800 text-slate-400 hover:text-white font-semibold cursor-pointer';
  if (appState.lastResult) renderIterationLog(appState.lastResult);
}

function renderIterationLog(res) {
  const head = document.getElementById('iterLogHead');
  const body = document.getElementById('iterLogBody');
  const isHC = appState.logMethod === 'HC';
  const iters = isHC ? res.iterasiHCList : res.iterasiNRList;
  const hist = isHC ? res.rawHistoryHC : res.rawHistoryNR;

  let thCols = '<th class="py-2 px-3 border-b border-slate-800">Iter</th>';
  res.daftarUrutanPipa.forEach(p => {
    thCols += `<th class="py-2 px-3 border-b border-slate-800 text-right">Q_${p}</th>`;
  });
  head.innerHTML = `<tr>${thCols}</tr>`;

  body.innerHTML = '';
  iters.forEach((iterNum, rowIdx) => {
    let cells = `<td class="py-1.5 px-3 font-bold text-slate-300">${iterNum}</td>`;
    res.daftarUrutanPipa.forEach(p => {
      const val = hist[p][rowIdx];
      cells += `<td class="py-1.5 px-3 text-right text-slate-300">${val.toFixed(5)}</td>`;
    });
    const tr = document.createElement('tr');
    tr.className = 'hover:bg-slate-800/40';
    tr.innerHTML = cells;
    body.appendChild(tr);
  });
}

// =========================================================================
// 7. INTERACTIVE CHARTS (CHART.JS)
// =========================================================================
function switchChartView(view) {
  appState.chartView = view;
  const tabs = {
    HC_CONV: document.getElementById('tabChartHC'),
    NR_CONV: document.getElementById('tabChartNR'),
    COMPARE: document.getElementById('tabChartCmp')
  };
  Object.entries(tabs).forEach(([k, el]) => {
    if (k === view) {
      el.className = 'px-2.5 py-1 rounded-lg bg-brand-500 text-white font-semibold cursor-pointer';
    } else {
      el.className = 'px-2.5 py-1 rounded-lg text-slate-400 hover:text-white font-semibold cursor-pointer';
    }
  });
  renderChart();
}

function renderChart() {
  const res = appState.lastResult;
  if (!res) return;

  const ctx = document.getElementById('mainChartCanvas').getContext('2d');
  if (mainChartInstance) {
    mainChartInstance.destroy();
  }

  const textColor = appState.isLight ? '#334155' : '#94a3b8';
  const gridColor = appState.isLight ? 'rgba(148, 163, 184, 0.25)' : 'rgba(51, 65, 85, 0.45)';

  if (appState.chartView === 'COMPARE') {
    document.getElementById('chartMainTitle').textContent = 'Perbandingan Debit Akhir: Hardy Cross vs Newton-Raphson';
    document.getElementById('chartMainSubtitle').textContent = 'Validasi keselarasan debit akhir tiap pipa antar kedua metode';

    mainChartInstance = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: res.daftarUrutanPipa.map(p => `Pipa ${p}`),
        datasets: [
          {
            label: 'Q Hardy Cross',
            data: res.daftarUrutanPipa.map(p => res.qHC[p]),
            backgroundColor: 'rgba(6, 182, 212, 0.8)',
            borderColor: '#22d3ee',
            borderWidth: 1.5,
            borderRadius: 6
          },
          {
            label: 'Q Newton-Raphson',
            data: res.daftarUrutanPipa.map(p => res.qNR[p]),
            backgroundColor: 'rgba(16, 185, 129, 0.8)',
            borderColor: '#34d399',
            borderWidth: 1.5,
            borderRadius: 6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: textColor, font: { family: 'Inter', size: 12 } } }
        },
        scales: {
          x: { ticks: { color: textColor }, grid: { color: gridColor } },
          y: {
            title: { display: true, text: 'Debit Akhir (Q)', color: textColor },
            ticks: { color: textColor },
            grid: { color: gridColor }
          }
        }
      }
    });
    return;
  }

  const isHC = appState.chartView === 'HC_CONV';
  document.getElementById('chartMainTitle').textContent = isHC
    ? `Grafik Perubahan Debit - Hardy Cross (Tol ${res.tol})`
    : `Grafik Perubahan Debit - Newton-Raphson (Tol ${res.tol})`;
  document.getElementById('chartMainSubtitle').textContent =
    'Plot nilai Q patokan loop setiap pipa terhadap iterasi ke-i (identik dengan plot Python)';

  const labels = isHC ? res.iterasiHCList : res.iterasiNRList;
  const historyData = isHC ? res.historyHC : res.historyNR;

  const datasets = res.daftarUrutanPipa.map((namaPipa, idx) => {
    const color = SERIES_COLORS[idx % SERIES_COLORS.length];
    return {
      label: `Q_${namaPipa}`,
      data: historyData[namaPipa],
      borderColor: color,
      backgroundColor: color,
      borderWidth: 2.2,
      borderDash: idx % 2 === 1 ? [6, 4] : [],
      pointRadius: labels.length > 25 ? 2 : 4,
      pointHoverRadius: 6,
      pointStyle: idx % 2 === 1 ? 'rect' : 'circle',
      tension: 0.15
    };
  });

  mainChartInstance = new Chart(ctx, {
    type: 'line',
    data: { labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: {
          position: 'right',
          labels: {
            color: textColor,
            usePointStyle: true,
            font: { family: 'JetBrains Mono', size: 11 }
          }
        }
      },
      scales: {
        x: {
          title: { display: true, text: 'Iterasi ke-', color: textColor },
          ticks: { color: textColor },
          grid: { color: gridColor }
        },
        y: {
          title: { display: true, text: 'Debit (Q)', color: textColor },
          ticks: { color: textColor },
          grid: { color: gridColor }
        }
      }
    }
  });
}

// =========================================================================
// 8. INTERACTIVE SVG NETWORK TOPOLOGY VISUALIZER
// =========================================================================
function switchDiagramMethod(method) {
  appState.diagramMethod = method;
  document.getElementById('btnDiagHC').className = method === 'HC'
    ? 'px-2 py-1 rounded-md bg-brand-500 text-white font-semibold cursor-pointer'
    : 'px-2 py-1 rounded-md text-slate-400 hover:text-white font-semibold cursor-pointer';
  document.getElementById('btnDiagNR').className = method === 'NR'
    ? 'px-2 py-1 rounded-md bg-accent-500 text-white font-semibold cursor-pointer'
    : 'px-2 py-1 rounded-md text-slate-400 hover:text-white font-semibold cursor-pointer';
  renderNetworkDiagram();
}

function renderNetworkDiagram() {
  const res = appState.lastResult;
  const svg = document.getElementById('networkSvg');
  if (!res || !svg) return;

  const qMap = appState.diagramMethod === 'HC' ? res.qHC : res.qNR;
  const nodeNames = Object.keys(res.debitSimpul);
  const count = nodeNames.length;

  // Smart automatic node coordinates (preset diamond/grid for 4 nodes A,B,C,D, circular layout otherwise)
  const coords = {};
  const preset4 = {
    A: { x: 130, y: 75 },
    B: { x: 370, y: 75 },
    C: { x: 130, y: 245 },
    D: { x: 370, y: 245 }
  };

  const isClassic4 = count === 4 && ['A', 'B', 'C', 'D'].every(k => k in res.debitSimpul);
  if (isClassic4) {
    Object.assign(coords, preset4);
  } else {
    const cx = 250, cy = 160, rx = 155, ry = 100;
    nodeNames.forEach((name, idx) => {
      const angle = (-Math.PI / 2) + (2 * Math.PI * idx) / count;
      coords[name] = {
        x: cx + rx * Math.cos(angle),
        y: cy + ry * Math.sin(angle)
      };
    });
  }

  let svgContent = `
    <defs>
      <marker id="arrowFlow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#22d3ee" />
      </marker>
    </defs>
  `;

  // Draw Pipes
  res.daftarUrutanPipa.forEach(nama => {
    if (nama.length < 2) return;
    const u = nama[0];
    const v = nama[1];
    if (!coords[u] || !coords[v]) return;

    const qVal = qMap[nama] ?? 0;
    const start = qVal >= 0 ? coords[u] : coords[v];
    const end = qVal >= 0 ? coords[v] : coords[u];

    // Shorten line endpoints slightly so arrow sits cleanly outside node circle
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const len = Math.hypot(dx, dy) || 1;
    const pad = 24;
    const x1 = start.x + (dx / len) * pad;
    const y1 = start.y + (dy / len) * pad;
    const x2 = end.x - (dx / len) * (pad + 4);
    const y2 = end.y - (dy / len) * (pad + 4);

    const midX = (start.x + end.x) / 2;
    const midY = (start.y + end.y) / 2;
    // Normal offset for label readability
    const nx = -dy / len;
    const ny = dx / len;
    const labelX = midX + nx * 14;
    const labelY = midY + ny * 14;

    svgContent += `
      <g>
        <line x1="${start.x}" y1="${start.y}" x2="${end.x}" y2="${end.y}"
          stroke="rgba(56, 189, 248, 0.25)" stroke-width="5" stroke-linecap="round" />
        <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"
          stroke="#22d3ee" stroke-width="2.4" class="pipe-flow-anim" marker-end="url(#arrowFlow)" />
        <rect x="${labelX - 34}" y="${labelY - 10}" width="68" height="20" rx="6"
          fill="#0f172a" stroke="#334155" stroke-width="1" />
        <text x="${labelX}" y="${labelY + 3.5}" text-anchor="middle"
          fill="#f8fafc" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="600">
          ${nama}: ${Math.abs(qVal).toFixed(2)}
        </text>
      </g>
    `;
  });

  // Draw Nodes
  nodeNames.forEach(name => {
    const pt = coords[name];
    const qExt = res.debitSimpul[name] ?? 0;
    const fill = qExt > 0 ? '#10b981' : (qExt < 0 ? '#f43f5e' : '#64748b');
    const ring = qExt > 0 ? 'rgba(16, 185, 129, 0.28)' : (qExt < 0 ? 'rgba(244, 63, 94, 0.28)' : 'rgba(148, 163, 184, 0.2)');

    svgContent += `
      <g>
        <circle cx="${pt.x}" cy="${pt.y}" r="22" fill="${ring}" />
        <circle cx="${pt.x}" cy="${pt.y}" r="15" fill="#0f172a" stroke="${fill}" stroke-width="2.5" />
        <text x="${pt.x}" y="${pt.y + 4}" text-anchor="middle" fill="#ffffff"
          font-family="Inter, sans-serif" font-size="12" font-weight="800">${name}</text>
        <text x="${pt.x}" y="${pt.y - 25}" text-anchor="middle" fill="${fill}"
          font-family="JetBrains Mono, monospace" font-size="10" font-weight="700">
          ${qExt > 0 ? '+' + qExt : qExt}
        </text>
      </g>
    `;
  });

  svg.innerHTML = svgContent;
}

// =========================================================================
// 9. EXPORT & TEMPLATE DOWNLOADS (EXCEL & TXT)
// =========================================================================
function downloadTemplateExcel() {
  const wb = XLSX.utils.book_new();

  const pipaData = [
    ['Pipa', 'K (Resistansi)', 'Arah Loop 1', 'Arah Loop 2'],
    ['AB', 2, 1, 0],
    ['BC', 1, 1, -1],
    ['AC', 4, -1, 0],
    ['BD', 5, 0, 1],
    ['CD', 1, 0, -1]
  ];
  const simpulData = [
    ['Simpul', 'Debit Luar'],
    ['A', 100],
    ['B', -20],
    ['C', -30],
    ['D', -50]
  ];

  const wsPipa = XLSX.utils.aoa_to_sheet(pipaData);
  const wsSimpul = XLSX.utils.aoa_to_sheet(simpulData);

  XLSX.utils.book_append_sheet(wb, wsPipa, 'PIPA');
  XLSX.utils.book_append_sheet(wb, wsSimpul, 'SIMPUL');
  XLSX.writeFile(wb, 'Template_Jaringan_Pipa_HC_NR.xlsx');
  showToast('Template Excel berhasil diunduh.', 'success');
}

function downloadTemplateTxt() {
  const content = `[PIPA]
Pipa\tK (Resistansi)\tArah Loop 1\tArah Loop 2
AB\t2\t1\t0
BC\t1\t1\t-1
AC\t4\t-1\t0
BD\t5\t0\t1
CD\t1\t0\t-1

[SIMPUL]
Simpul\tDebit Luar
A\t100
B\t-20
C\t-30
D\t-50
`;
  triggerTextDownload(content, 'Template_Input_Pipa_Simpul.txt');
  showToast('Template TXT berhasil diunduh.', 'success');
}

function exportResultsExcel() {
  const res = appState.lastResult;
  if (!res) return;

  const wb = XLSX.utils.book_new();

  // Sheet 1: Perbandingan Hasil
  const compRows = [
    ['Pipa', 'K', 'Q Awal', 'Q Hardy Cross', 'Q Newton-Raphson', 'Selisih |HC-NR|', 'Status']
  ];
  res.daftarUrutanPipa.forEach(p => {
    const diff = Math.abs(res.qHC[p] - res.qNR[p]);
    compRows.push([
      p,
      res.dataPipa[p].K,
      res.qAwal[p],
      res.qHC[p],
      res.qNR[p],
      diff,
      diff <= res.tol ? 'COCOK' : 'BELUM COCOK'
    ]);
  });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(compRows), 'Hasil_Perbandingan');

  // Sheet 2: Residual Loop
  const loopRows = [['Loop', 'Residual Hardy Cross', 'Residual Newton-Raphson']];
  res.resHC.forEach((r, i) => {
    loopRows.push([`Loop ${i + 1}`, r, res.resNR[i]]);
  });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(loopRows), 'Residual_Loop');

  // Sheet 3: Iterasi Hardy Cross
  const hcHeader = ['Iterasi', ...res.daftarUrutanPipa.map(p => `Q_${p}`)];
  const hcRows = [hcHeader];
  res.iterasiHCList.forEach((it, idx) => {
    hcRows.push([it, ...res.daftarUrutanPipa.map(p => res.rawHistoryHC[p][idx])]);
  });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(hcRows), 'Iterasi_HardyCross');

  XLSX.writeFile(wb, 'Hasil_Analisis_HardyCross_NewtonRaphson.xlsx');
  showToast('Laporan hasil Excel (.xlsx) berhasil diunduh.', 'success');
}

function exportResultsTxt() {
  const res = appState.lastResult;
  if (!res) return;

  let out = `=== HASIL PEMBUKTIAN: HARDY CROSS VS NEWTON-RAPHSON ===\n`;
  out += `Toleransi   : ${res.tol} | Eksponen n: ${res.nExp}\n`;
  out += `Iterasi HC  : ${res.iterasiHC} | Iterasi NR: ${res.iterasiNR}\n\n`;
  out += `Pipa   | Q Awal       | Q Hardy Cross   | Q Newton-Raphson | Selisih |HC-NR|\n`;
  out += `-`.repeat(76) + `\n`;

  res.daftarUrutanPipa.forEach(p => {
    const diff = Math.abs(res.qHC[p] - res.qNR[p]);
    out += `${p.padEnd(6)} | ${res.qAwal[p].toFixed(4).padStart(12)} | ${res.qHC[p].toFixed(8).padStart(15)} | ${res.qNR[p].toFixed(8).padStart(16)} | ${diff.toExponential(2).padStart(15)}\n`;
  });

  out += `\nSelisih maksimum antar metode: ${res.maxSelisih.toExponential(2)}\n`;
  out += `Residual headloss loop (HC): ${JSON.stringify(res.resHC.map(x => Number(x.toFixed(8))))}\n`;
  out += `Residual headloss loop (NR): ${JSON.stringify(res.resNR.map(x => Number(x.toFixed(8))))}\n`;
  out += `Status Kecocokan           : ${res.semuaCocok ? 'COCOK (VALID)' : 'BELUM COCOK'}\n`;

  triggerTextDownload(out, 'Laporan_HardyCross_NewtonRaphson.txt');
  showToast('Laporan TXT berhasil diunduh.', 'success');
}

function triggerTextDownload(text, filename) {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// =========================================================================
// 10. INITIALIZATION ON WINDOW LOAD
// =========================================================================
window.onload = function () {
  lucide.createIcons();
  renderEditors();
  runSimulation();
};
