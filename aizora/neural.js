const neuralNotes = [
  {
    id: "rag",
    type: "Blog",
    title: "RAG Without the Mystery",
    shortTitle: "RAG",
    url: "rag.html",
    date: "2026-07-14",
    readTime: "18 min",
    x: 22,
    y: 24,
    summary: "Retrieval, chunking, reranking, grounding, and the failure modes that decide whether a RAG system is actually useful.",
    tags: ["LLM", "RAG", "Systems"]
  },
  {
    id: "selection",
    type: "Blog",
    title: "Algorithm-based Dataset Selection",
    shortTitle: "Dataset selection",
    url: "algorithm.html",
    date: "2024-09-20",
    readTime: "12 min",
    x: 52,
    y: 18,
    summary: "A practical tour of subset selection, bilevel coresets, CRAIG, and stochastic greedy methods for large training sets.",
    tags: ["Data Selection", "Optimization"]
  },
  {
    id: "loss",
    type: "Blog",
    title: "Loss Functions",
    shortTitle: "Loss functions",
    url: "loss_functions.html",
    date: "2024-09-15",
    readTime: "16 min",
    x: 78,
    y: 32,
    summary: "A mathematical and intuitive reference for regression, classification, reconstruction, and robust training objectives.",
    tags: ["Deep Learning", "Mathematics"]
  },
  {
    id: "shapley",
    type: "Blog",
    title: "Shapley Value",
    shortTitle: "Shapley value",
    url: "shapley.html",
    date: "2024-08-15",
    readTime: "10 min",
    x: 24,
    y: 66,
    summary: "Game-theoretic feature attribution explained through hand-worked intuition, contribution paths, and code.",
    tags: ["Explainability", "Interpretability", "Game Theory"]
  },
  {
    id: "sae",
    type: "Paper",
    title: "E2E SAE",
    shortTitle: "E2E SAE",
    url: "paper-3.html",
    date: "2024-04-10",
    readTime: "7 min",
    x: 47,
    y: 79,
    summary: "End-to-end sparse autoencoder training for interpretable representations that preserve model behavior.",
    tags: ["Interpretability", "Explainability", "Autoencoders"]
  },
  {
    id: "selectit",
    type: "Paper",
    title: "SelectIT: Selective Instruction Tuning",
    shortTitle: "SelectIT",
    url: "paper-2.html",
    date: "2024-03-15",
    readTime: "9 min",
    x: 77,
    y: 70,
    summary: "Uncertainty-aware self-reflection for finding the most useful instruction-tuning examples for language models.",
    tags: ["LLM", "Data Selection", "Instruction Tuning"]
  },
  {
    id: "distillation",
    type: "Paper",
    title: "Self-Distillation Bridges the Distribution Gap",
    shortTitle: "Self-distillation",
    url: "paper-1.html",
    date: "2024-02-20",
    readTime: "8 min",
    x: 55,
    y: 48,
    summary: "A self-distillation approach for reducing the mismatch between language models and task-specific fine-tuning data.",
    tags: ["LLM", "Fine-tuning", "Distillation"]
  }
];

const stage = document.querySelector(".brain-stage");
const canvas = document.getElementById("synapseCanvas");
const nodeLayer = document.getElementById("nodeLayer");
const thoughtPanel = document.getElementById("thoughtPanel");
const searchInput = document.getElementById("neuralSearch");
const filterButtons = [...document.querySelectorAll("[data-network-filter]")];
const randomButton = document.getElementById("randomThought");
const signalCopy = document.getElementById("signalCopy");

if (stage && canvas && nodeLayer && thoughtPanel) {
  const context = canvas.getContext("2d");
  const state = {
    selected: null,
    filter: "All",
    query: "",
    width: 0,
    height: 0,
    pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
    pointerX: 0,
    pointerY: 0,
    targetPointerX: 0,
    targetPointerY: 0,
    time: 0,
    visibleIds: new Set(neuralNotes.map(note => note.id))
  };

  function relationTags(first, second) {
    return first.tags.filter(tag => second.tags.includes(tag));
  }

  function relatedNotes(note) {
    return neuralNotes
      .filter(candidate => candidate.id !== note.id)
      .map(candidate => ({ note: candidate, tags: relationTags(note, candidate) }))
      .filter(item => item.tags.length)
      .sort((a, b) => b.tags.length - a.tags.length);
  }

  function renderNodes() {
    nodeLayer.innerHTML = neuralNotes.map((note, index) => `
      <button
        class="thought-node thought-node--${note.type.toLowerCase()}"
        type="button"
        data-note-id="${note.id}"
        style="--node-x:${note.x}; --node-y:${note.y}; --delay:${index * 90}ms"
        aria-label="Focus ${note.title}"
      >
        <span class="node-star" aria-hidden="true"></span>
        <span class="node-copy">
          <span class="node-type">${note.type}</span>
          <strong>${note.shortTitle}</strong>
        </span>
      </button>
    `).join("");

    nodeLayer.querySelectorAll(".thought-node").forEach(node => {
      node.addEventListener("click", () => selectNote(node.dataset.noteId));
      node.addEventListener("mouseenter", () => {
        if (!state.selected) node.classList.add("is-previewing");
      });
      node.addEventListener("mouseleave", () => node.classList.remove("is-previewing"));
    });
  }

  function renderEmptyPanel() {
    thoughtPanel.innerHTML = `
      <div class="panel-empty">
        <span class="panel-index">Neural index / ${neuralNotes.length.toString().padStart(2, "0")}</span>
        <h2>Touch a thought.</h2>
        <p>Select any firing point to reveal the blogs and paper notes that share its ideas.</p>
        <div class="signal-key" aria-label="Node legend">
          <span><i class="key-dot key-dot--blog"></i>Blog</span>
          <span><i class="key-dot key-dot--paper"></i>Paper note</span>
        </div>
      </div>
    `;
  }

  function renderSelectedPanel(note) {
    const related = relatedNotes(note);
    const relatedMarkup = related.length
      ? related.map(item => `
          <button class="related-thought" type="button" data-related-id="${item.note.id}">
            <span>${item.note.shortTitle}</span>
            <small>${item.tags.join(" + ")}</small>
          </button>
        `).join("")
      : `<p class="no-related">This thought is currently forming a new branch.</p>`;

    thoughtPanel.innerHTML = `
      <div class="panel-selected">
        <div class="panel-meta">
          <span>${note.type} / ${note.date}</span>
          <span>${note.readTime}</span>
        </div>
        <h2>${note.title}</h2>
        <p>${note.summary}</p>
        <div class="panel-tags">
          ${note.tags.map(tag => `<button type="button" data-tag-filter="${tag}">${tag}</button>`).join("")}
        </div>
        <div class="related-head">
          <span>Firing nearby</span>
          <small>${related.length} connection${related.length === 1 ? "" : "s"}</small>
        </div>
        <div class="related-list">${relatedMarkup}</div>
        <a class="open-thought" href="${note.url}">
          <span>Open note</span>
          <span aria-hidden="true">↗</span>
        </a>
      </div>
    `;

    thoughtPanel.querySelectorAll("[data-related-id]").forEach(button => {
      button.addEventListener("click", () => selectNote(button.dataset.relatedId));
    });

    thoughtPanel.querySelectorAll("[data-tag-filter]").forEach(button => {
      button.addEventListener("click", () => {
        state.query = button.dataset.tagFilter.toLowerCase();
        if (searchInput) searchInput.value = button.dataset.tagFilter;
        applyVisibility();
      });
    });
  }

  function selectNote(id) {
    const note = neuralNotes.find(item => item.id === id);
    if (!note) return;

    state.selected = id;
    const relatedIds = new Set(relatedNotes(note).map(item => item.note.id));

    nodeLayer.querySelectorAll(".thought-node").forEach(node => {
      const nodeId = node.dataset.noteId;
      node.classList.toggle("is-selected", nodeId === id);
      node.classList.toggle("is-related", relatedIds.has(nodeId));
      node.classList.toggle("is-muted", nodeId !== id && !relatedIds.has(nodeId));
    });

    renderSelectedPanel(note);
    if (signalCopy) signalCopy.textContent = `${relatedIds.size + 1} thoughts firing`;

    if (window.innerWidth < 760) {
      thoughtPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }

  function clearSelection() {
    state.selected = null;
    nodeLayer.querySelectorAll(".thought-node").forEach(node => {
      node.classList.remove("is-selected", "is-related", "is-muted");
    });
    renderEmptyPanel();
    if (signalCopy) signalCopy.textContent = "Network awake";
  }

  function applyVisibility() {
    const query = state.query.trim().toLowerCase();
    state.visibleIds.clear();

    neuralNotes.forEach(note => {
      const matchesFilter = state.filter === "All" || note.type === state.filter;
      const haystack = [note.title, note.summary, note.type, ...note.tags].join(" ").toLowerCase();
      const matchesQuery = !query || haystack.includes(query);
      const visible = matchesFilter && matchesQuery;
      const node = nodeLayer.querySelector(`[data-note-id="${note.id}"]`);
      if (node) {
        node.hidden = !visible;
        node.classList.toggle("is-search-match", Boolean(query && visible));
      }
      if (visible) state.visibleIds.add(note.id);
    });

    if (state.selected && !state.visibleIds.has(state.selected)) clearSelection();
    if (signalCopy) {
      signalCopy.textContent = `${state.visibleIds.size} visible thought${state.visibleIds.size === 1 ? "" : "s"}`;
    }
  }

  function resizeCanvas() {
    const bounds = stage.getBoundingClientRect();
    state.width = bounds.width;
    state.height = bounds.height;
    canvas.width = Math.floor(bounds.width * state.pixelRatio);
    canvas.height = Math.floor(bounds.height * state.pixelRatio);
    canvas.style.width = `${bounds.width}px`;
    canvas.style.height = `${bounds.height}px`;
    context.setTransform(state.pixelRatio, 0, 0, state.pixelRatio, 0, 0);
  }

  function notePoint(note) {
    const horizontalInset = state.width < 760 ? 34 : 62;
    const verticalInset = state.width < 760 ? 44 : 62;
    return {
      x: horizontalInset + (state.width - horizontalInset * 2) * (note.x / 100),
      y: verticalInset + (state.height - verticalInset * 2) * (note.y / 100)
    };
  }

  function drawBrainOutline() {
    const w = state.width;
    const h = state.height;
    const padX = w < 760 ? 14 : 34;
    const padY = w < 760 ? 18 : 28;

    context.save();
    context.translate(state.pointerX * 5, state.pointerY * 4);
    context.strokeStyle = "rgba(52, 47, 39, 0.11)";
    context.lineWidth = 1;
    context.setLineDash([3, 8]);
    context.beginPath();
    context.moveTo(w * 0.49, padY);
    context.bezierCurveTo(w * 0.24, padY - 8, padX, h * 0.2, padX + 2, h * 0.48);
    context.bezierCurveTo(padX - 6, h * 0.72, w * 0.2, h - padY, w * 0.45, h - padY + 2);
    context.bezierCurveTo(w * 0.5, h - padY + 14, w * 0.55, h - padY + 12, w * 0.6, h - padY);
    context.bezierCurveTo(w * 0.82, h - padY, w - padX, h * 0.74, w - padX, h * 0.48);
    context.bezierCurveTo(w - padX, h * 0.22, w * 0.76, padY - 9, w * 0.51, padY);
    context.stroke();
    context.setLineDash([]);

    context.strokeStyle = "rgba(52, 47, 39, 0.07)";
    [
      [0.17, 0.34, 0.35, 0.22, 0.42, 0.41],
      [0.15, 0.56, 0.31, 0.46, 0.4, 0.62],
      [0.37, 0.17, 0.49, 0.31, 0.43, 0.48],
      [0.57, 0.18, 0.69, 0.31, 0.6, 0.45],
      [0.63, 0.52, 0.83, 0.44, 0.84, 0.64],
      [0.44, 0.69, 0.56, 0.58, 0.65, 0.76]
    ].forEach(curve => {
      context.beginPath();
      context.moveTo(w * curve[0], h * curve[1]);
      context.quadraticCurveTo(w * curve[2], h * curve[3], w * curve[4], h * curve[5]);
      context.stroke();
    });
    context.restore();
  }

  function drawConnection(first, second, active, weight) {
    const start = notePoint(first);
    const end = notePoint(second);
    const bend = (end.x - start.x) * 0.16;
    const pulse = (Math.sin(state.time * 0.0025 + start.x * 0.02) + 1) / 2;

    context.save();
    context.beginPath();
    context.moveTo(start.x, start.y);
    context.bezierCurveTo(
      start.x + bend,
      start.y - Math.abs(end.y - start.y) * 0.18,
      end.x - bend,
      end.y + Math.abs(end.y - start.y) * 0.18,
      end.x,
      end.y
    );
    context.strokeStyle = active
      ? `rgba(210, 75, 62, ${0.48 + pulse * 0.28})`
      : "rgba(51, 70, 66, 0.115)";
    context.lineWidth = active ? 1.7 + weight * 0.55 : 0.75;
    context.shadowBlur = active ? 13 : 0;
    context.shadowColor = active ? "rgba(232, 95, 70, 0.8)" : "transparent";
    context.stroke();

    if (active) {
      const progress = (state.time * 0.00018 + first.x * 0.01 + second.y * 0.01) % 1;
      const inverse = 1 - progress;
      const x =
        inverse * inverse * inverse * start.x +
        3 * inverse * inverse * progress * (start.x + bend) +
        3 * inverse * progress * progress * (end.x - bend) +
        progress * progress * progress * end.x;
      const y =
        inverse * inverse * inverse * start.y +
        3 * inverse * inverse * progress * (start.y - Math.abs(end.y - start.y) * 0.18) +
        3 * inverse * progress * progress * (end.y + Math.abs(end.y - start.y) * 0.18) +
        progress * progress * progress * end.y;

      context.beginPath();
      context.arc(x, y, 2.3, 0, Math.PI * 2);
      context.fillStyle = "#fff3ca";
      context.shadowBlur = 14;
      context.shadowColor = "#e85f46";
      context.fill();
    }
    context.restore();
  }

  function drawAmbientSignals() {
    neuralNotes.forEach((note, index) => {
      if (!state.visibleIds.has(note.id)) return;
      const point = notePoint(note);
      const phase = state.time * 0.001 + index * 1.37;
      const radius = 12 + ((Math.sin(phase) + 1) / 2) * 9;
      context.beginPath();
      context.arc(point.x, point.y, radius, 0, Math.PI * 2);
      context.strokeStyle = note.type === "Paper"
        ? "rgba(28, 126, 115, 0.08)"
        : "rgba(210, 75, 62, 0.075)";
      context.lineWidth = 1;
      context.stroke();
    });
  }

  function animate(time) {
    state.time = time;
    state.pointerX += (state.targetPointerX - state.pointerX) * 0.035;
    state.pointerY += (state.targetPointerY - state.pointerY) * 0.035;
    context.clearRect(0, 0, state.width, state.height);
    drawBrainOutline();

    for (let firstIndex = 0; firstIndex < neuralNotes.length; firstIndex += 1) {
      for (let secondIndex = firstIndex + 1; secondIndex < neuralNotes.length; secondIndex += 1) {
        const first = neuralNotes[firstIndex];
        const second = neuralNotes[secondIndex];
        if (!state.visibleIds.has(first.id) || !state.visibleIds.has(second.id)) continue;
        const shared = relationTags(first, second);
        if (!shared.length) continue;
        const active = Boolean(
          state.selected &&
          (first.id === state.selected || second.id === state.selected)
        );
        drawConnection(first, second, active, shared.length);
      }
    }

    drawAmbientSignals();
    nodeLayer.style.transform = `translate3d(${state.pointerX * -5}px, ${state.pointerY * -4}px, 0)`;
    requestAnimationFrame(animate);
  }

  renderNodes();
  renderEmptyPanel();
  resizeCanvas();
  applyVisibility();
  requestAnimationFrame(animate);

  filterButtons.forEach(button => {
    button.addEventListener("click", () => {
      state.filter = button.dataset.networkFilter;
      filterButtons.forEach(item => item.classList.toggle("active", item === button));
      applyVisibility();
    });
  });

  if (searchInput) {
    searchInput.addEventListener("input", event => {
      state.query = event.target.value;
      applyVisibility();
    });
  }

  if (randomButton) {
    randomButton.addEventListener("click", () => {
      const candidates = neuralNotes.filter(note => state.visibleIds.has(note.id));
      const selected = candidates[Math.floor(Math.random() * candidates.length)];
      if (selected) selectNote(selected.id);
    });
  }

  stage.addEventListener("pointermove", event => {
    const bounds = stage.getBoundingClientRect();
    state.targetPointerX = (event.clientX - bounds.left) / bounds.width - 0.5;
    state.targetPointerY = (event.clientY - bounds.top) / bounds.height - 0.5;
  });

  stage.addEventListener("pointerleave", () => {
    state.targetPointerX = 0;
    state.targetPointerY = 0;
  });

  window.addEventListener("resize", resizeCanvas);

  const requestedFocus = new URLSearchParams(window.location.search).get("focus");
  if (requestedFocus) selectNote(requestedFocus);
}
