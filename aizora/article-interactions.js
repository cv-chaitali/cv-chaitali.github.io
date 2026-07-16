(function () {
  "use strict";

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const format = value => Number(value).toFixed(2);

  function setupReadingProgress() {
    const progress = document.querySelector(".reading-progress span");
    if (!progress) return;

    const update = () => {
      const root = document.documentElement;
      const max = root.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? window.scrollY / max : 0;
      progress.style.transform = `scaleX(${clamp(ratio, 0, 1)})`;
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
  }

  function setupHashNavigation() {
    if (!window.location.hash) return;

    const alignTarget = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      const target = document.getElementById(id);
      if (target) target.scrollIntoView({ block: "start" });
    };

    window.addEventListener("aizora:math-rendered", () => window.setTimeout(alignTarget, 40));
    window.addEventListener("load", () => window.setTimeout(alignTarget, 100));
  }

  function setupReveal() {
    const items = document.querySelectorAll(
      ".article-content > h2, .article-content > h3, .article-content > h4, .article-content > figure, .concept-lab"
    );
    if (!items.length || !("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });

    items.forEach(item => {
      item.classList.add("article-reveal");
      observer.observe(item);
    });
  }

  function setupProcessSteppers() {
    document.querySelectorAll("[data-process-lab]").forEach(lab => {
      const steps = [...lab.querySelectorAll("[data-process-step]")];
      const scenes = [...lab.querySelectorAll("[data-process-scene]")];
      const next = lab.querySelector("[data-process-next]");
      let current = 0;

      const activate = index => {
        current = (index + steps.length) % steps.length;
        steps.forEach((step, stepIndex) => {
          const active = stepIndex === current;
          step.classList.toggle("active", active);
          step.setAttribute("aria-pressed", String(active));
        });
        scenes.forEach((scene, sceneIndex) => scene.classList.toggle("active", sceneIndex === current));
        lab.style.setProperty("--process-progress", `${(current + 1) / steps.length}`);
      };

      steps.forEach((step, index) => step.addEventListener("click", () => activate(index)));
      if (next) next.addEventListener("click", () => activate(current + 1));
      activate(0);
    });
  }

  function setupSelectionLab() {
    const lab = document.querySelector("[data-selection-lab]");
    if (!lab) return;

    const svg = lab.querySelector("svg");
    const pointLayer = lab.querySelector("[data-selection-points]");
    const methodButtons = [...lab.querySelectorAll("[data-selection-method]")];
    const methodName = lab.querySelector("[data-selection-name]");
    const methodText = lab.querySelector("[data-selection-copy]");
    const coverage = lab.querySelector("[data-selection-coverage]");
    const diversity = lab.querySelector("[data-selection-diversity]");
    const points = [
      [85, 75, 0.92, 0], [125, 102, 0.66, 0], [155, 62, 0.78, 0], [188, 118, 0.55, 0],
      [258, 82, 0.88, 1], [298, 52, 0.72, 1], [328, 105, 0.61, 1], [365, 72, 0.81, 1],
      [108, 225, 0.58, 2], [158, 198, 0.76, 2], [194, 252, 0.69, 2], [232, 216, 0.83, 2],
      [315, 224, 0.64, 3], [358, 190, 0.95, 3], [402, 242, 0.74, 3], [445, 205, 0.57, 3]
    ];
    const methods = {
      craig: {
        name: "CRAIG / high influence",
        copy: "Selects examples with strong gradient magnitude. The chosen points are influential, but may cluster in one region.",
        selected: [0, 4, 7, 13],
        coverage: 72,
        diversity: 59
      },
      pbc: {
        name: "PBC / validation-aware",
        copy: "Weights examples by how useful their training signal is for held-out performance. The animation approximates those learned probabilities.",
        selected: [2, 5, 10, 13],
        coverage: 84,
        diversity: 78
      },
      greedy: {
        name: "Stochastic greedy / coverage",
        copy: "Adds the candidate with the largest uncovered similarity gain, spreading selections across the embedding space.",
        selected: [1, 6, 9, 14],
        coverage: 93,
        diversity: 91
      }
    };

    pointLayer.innerHTML = points.map((point, index) => `
      <g class="selection-point" data-point-index="${index}" transform="translate(${point[0]} ${point[1]})">
        <circle class="selection-halo" r="16"></circle>
        <circle class="selection-dot" r="${5 + point[2] * 3}"></circle>
        <text x="0" y="-13">${index + 1}</text>
      </g>
    `).join("");

    const setMethod = key => {
      const method = methods[key];
      lab.dataset.method = key;
      pointLayer.querySelectorAll(".selection-point").forEach((point, index) => {
        point.classList.toggle("selected", method.selected.includes(index));
      });
      methodButtons.forEach(button => button.classList.toggle("active", button.dataset.selectionMethod === key));
      methodName.textContent = method.name;
      methodText.textContent = method.copy;
      coverage.textContent = `${method.coverage}%`;
      diversity.textContent = `${method.diversity}%`;
      coverage.style.setProperty("--meter", `${method.coverage}%`);
      diversity.style.setProperty("--meter", `${method.diversity}%`);
      svg.classList.remove("is-firing");
      requestAnimationFrame(() => svg.classList.add("is-firing"));
    };

    methodButtons.forEach(button => button.addEventListener("click", () => setMethod(button.dataset.selectionMethod)));
    setMethod("greedy");
  }

  function lossValue(type, x, delta) {
    const absolute = Math.abs(x);
    if (type === "mae") return absolute;
    if (type === "mse") return x * x * 0.48;
    if (type === "huber") return absolute <= delta ? 0.5 * x * x : delta * (absolute - 0.5 * delta);
    return Math.log(Math.cosh(x));
  }

  function setupLossLab() {
    const lab = document.querySelector("[data-loss-lab]");
    if (!lab) return;

    const curve = lab.querySelector("[data-loss-curve]");
    const gradient = lab.querySelector("[data-loss-gradient]");
    const marker = lab.querySelector("[data-loss-marker]");
    const readout = lab.querySelector("[data-loss-readout]");
    const outlier = lab.querySelector("[data-loss-outlier]");
    const deltaInput = lab.querySelector("[data-loss-delta]");
    const buttons = [...lab.querySelectorAll("[data-loss-type]")];
    let type = "huber";

    const xToSvg = x => 250 + x * 42;
    const yToSvg = y => 250 - Math.min(y, 5.1) * 37;

    const update = () => {
      const delta = Number(deltaInput.value);
      const error = Number(outlier.value);
      const path = [];
      for (let step = 0; step <= 120; step += 1) {
        const x = -5 + (step / 120) * 10;
        const y = lossValue(type, x, delta);
        path.push(`${step === 0 ? "M" : "L"}${xToSvg(x).toFixed(1)} ${yToSvg(y).toFixed(1)}`);
      }
      curve.setAttribute("d", path.join(" "));

      const y = lossValue(type, error, delta);
      marker.setAttribute("cx", xToSvg(error));
      marker.setAttribute("cy", yToSvg(y));
      gradient.setAttribute("x1", xToSvg(error));
      gradient.setAttribute("x2", xToSvg(error));
      gradient.setAttribute("y1", yToSvg(y));
      gradient.setAttribute("y2", 250);
      readout.innerHTML = `<strong>${type.toUpperCase()}</strong><span>error ${error.toFixed(1)}</span><span>loss ${y.toFixed(2)}</span>`;
      lab.querySelector("[data-delta-value]").textContent = delta.toFixed(1);
      lab.querySelector("[data-error-value]").textContent = error.toFixed(1);
    };

    buttons.forEach(button => {
      button.addEventListener("click", () => {
        type = button.dataset.lossType;
        buttons.forEach(item => item.classList.toggle("active", item === button));
        deltaInput.disabled = type !== "huber";
        update();
      });
    });
    outlier.addEventListener("input", update);
    deltaInput.addEventListener("input", update);
    update();
  }

  function setupShapleyLab() {
    const lab = document.querySelector("[data-shapley-lab]");
    if (!lab) return;

    const values = {
      "": 0, A: 10, B: 15, C: 5,
      AB: 25, AC: 18, BC: 20, ABC: 30
    };
    const permutations = [
      ["A", "B", "C"], ["A", "C", "B"], ["B", "A", "C"],
      ["B", "C", "A"], ["C", "A", "B"], ["C", "B", "A"]
    ];
    const featureButtons = [...lab.querySelectorAll("[data-feature]")];
    const order = lab.querySelector("[data-shapley-order]");
    const before = lab.querySelector("[data-shapley-before]");
    const after = lab.querySelector("[data-shapley-after]");
    const marginal = lab.querySelector("[data-shapley-marginal]");
    const average = lab.querySelector("[data-shapley-average]");
    const next = lab.querySelector("[data-shapley-next]");
    let feature = "A";
    let permutationIndex = 0;

    const key = coalition => coalition.slice().sort().join("");
    const contribution = (permutation, target) => {
      const position = permutation.indexOf(target);
      const coalition = permutation.slice(0, position);
      return values[key([...coalition, target])] - values[key(coalition)];
    };

    const shapley = target => permutations.reduce((sum, permutation) => sum + contribution(permutation, target), 0) / permutations.length;

    const update = () => {
      const permutation = permutations[permutationIndex];
      const position = permutation.indexOf(feature);
      const coalition = permutation.slice(0, position);
      const beforeValue = values[key(coalition)];
      const afterValue = values[key([...coalition, feature])];
      order.innerHTML = permutation.map(item => `<span class="${item === feature ? "active" : ""}">${item}</span>`).join("<i>→</i>");
      before.textContent = beforeValue;
      after.textContent = afterValue;
      marginal.textContent = `+${afterValue - beforeValue}`;
      average.textContent = format(shapley(feature)).replace(".00", "");
      featureButtons.forEach(button => button.classList.toggle("active", button.dataset.feature === feature));
      lab.querySelectorAll("[data-shapley-bar]").forEach(bar => {
        const item = bar.dataset.shapleyBar;
        bar.style.setProperty("--bar", `${(shapley(item) / 15) * 100}%`);
        bar.classList.toggle("active", item === feature);
        bar.querySelector("strong").textContent = format(shapley(item)).replace(".00", "");
      });
    };

    featureButtons.forEach(button => button.addEventListener("click", () => {
      feature = button.dataset.feature;
      update();
    }));
    next.addEventListener("click", () => {
      permutationIndex = (permutationIndex + 1) % permutations.length;
      update();
    });
    update();
  }

  function setupSelectItLab() {
    const lab = document.querySelector("[data-selectit-lab]");
    if (!lab) return;

    const probabilityInputs = [...lab.querySelectorAll("[data-score-probability]")];
    const varianceInput = lab.querySelector("[data-score-variance]");
    const tokenScore = lab.querySelector("[data-token-score]");
    const sentenceScore = lab.querySelector("[data-sentence-score]");
    const modelScore = lab.querySelector("[data-model-score]");
    const bars = [...lab.querySelectorAll("[data-probability-bar]")];

    const update = () => {
      const raw = probabilityInputs.map(input => Number(input.value));
      const total = raw.reduce((sum, value) => sum + value, 0);
      const probabilities = raw.map(value => value / total);
      const maximum = Math.max(...probabilities);
      const base = probabilities.indexOf(maximum) + 1;
      const uncertainty = probabilities.reduce((sum, value) => sum + Math.abs(value - maximum), 0) / (probabilities.length - 1);
      const token = base * uncertainty;
      const variance = Number(varianceInput.value);
      const sentence = token / (1 + variance);
      const model = sentence * 0.58 + (sentence * 0.91) * 0.27 + (sentence * 1.08) * 0.15;

      bars.forEach((bar, index) => {
        bar.style.setProperty("--probability", `${probabilities[index] * 100}%`);
        bar.classList.toggle("winner", index + 1 === base);
        bar.querySelector("span").textContent = probabilities[index].toFixed(2);
      });
      tokenScore.textContent = token.toFixed(2);
      sentenceScore.textContent = sentence.toFixed(2);
      modelScore.textContent = model.toFixed(2);
      lab.querySelector("[data-variance-value]").textContent = variance.toFixed(2);
      lab.style.setProperty("--quality", `${clamp(model / 5, 0, 1)}`);
    };

    probabilityInputs.forEach(input => input.addEventListener("input", update));
    varianceInput.addEventListener("input", update);
    update();
  }

  function setupSaeLab() {
    const lab = document.querySelector("[data-sae-lab]");
    if (!lab) return;

    const buttons = [...lab.querySelectorAll("[data-sae-method]")];
    const sparsity = lab.querySelector("[data-sae-sparsity]");
    const fidelity = lab.querySelector("[data-sae-fidelity]");
    const reconstruction = lab.querySelector("[data-sae-reconstruction]");
    const featureCount = lab.querySelector("[data-sae-features]");
    const features = [...lab.querySelectorAll(".sae-feature")];
    let method = "e2e";

    const update = () => {
      const sparse = Number(sparsity.value);
      const settings = {
        local: { fidelity: 76, reconstruction: 95, multiplier: 1 },
        e2e: { fidelity: 94, reconstruction: 82, multiplier: 0.64 },
        downstream: { fidelity: 91, reconstruction: 91, multiplier: 0.76 }
      }[method];
      const activeCount = clamp(Math.round((10 - sparse) * settings.multiplier), 2, 9);
      features.forEach((feature, index) => {
        feature.classList.toggle("active", index < activeCount);
        feature.style.setProperty("--feature-delay", `${index * 55}ms`);
      });
      fidelity.textContent = `${clamp(settings.fidelity - Math.max(sparse - 7, 0) * 2, 0, 100)}%`;
      reconstruction.textContent = `${clamp(settings.reconstruction - Math.max(sparse - 6, 0) * 2, 0, 100)}%`;
      featureCount.textContent = activeCount;
      lab.querySelector("[data-sparsity-value]").textContent = sparse;
      lab.dataset.saeActive = method;
      buttons.forEach(button => button.classList.toggle("active", button.dataset.saeMethod === method));
    };

    buttons.forEach(button => button.addEventListener("click", () => {
      method = button.dataset.saeMethod;
      update();
    }));
    sparsity.addEventListener("input", update);
    update();
  }

  setupReadingProgress();
  setupHashNavigation();
  setupReveal();
  setupProcessSteppers();
  setupSelectionLab();
  setupLossLab();
  setupShapleyLab();
  setupSelectItLab();
  setupSaeLab();
})();
