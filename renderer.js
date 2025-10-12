import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

let scene, camera, renderer, controls;

// ─────────────────────────────────────────────
// DOM elements (for status + AI integration)
// ─────────────────────────────────────────────
let footer = null;
let aiPanel = null;
// map of function id -> THREE.Object3D so we can remove or replace specific plots
const plotMap = new Map();

// ─────────────────────────────────────────────
// Exported: Initialize full renderer environment
// ─────────────────────────────────────────────
export function initRenderer() {
  footer = document.getElementById("status-line");
  aiPanel = document.getElementById("ai-output");

  // Renderer
  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setClearColor(0x000000);
  document.body.appendChild(renderer.domElement);

  // Scene
  scene = new THREE.Scene();

  // Camera
  camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.set(8, 8, 8);

  // Controls
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;

  // Lighting
  scene.add(new THREE.AmbientLight(0xffffff, 0.8));
  const dirLight = new THREE.DirectionalLight(0xffffff, 0.6);
  dirLight.position.set(5, 10, 7);
  scene.add(dirLight);

  // Helpers
  const axes = new THREE.AxesHelper(5);
  scene.add(axes);

  const arrowLength = 6;
  const arrowHeadSize = 0.5;
  scene.add(new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 0), arrowLength, 0xff5555, arrowHeadSize));
  scene.add(new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 0), arrowLength, 0x55ff55, arrowHeadSize));
  scene.add(new THREE.ArrowHelper(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0, 0), arrowLength, 0x5599ff, arrowHeadSize));

  const gridXY = new THREE.GridHelper(20, 20, 0x444444, 0x222222);
  gridXY.rotation.x = -Math.PI / 2;
  scene.add(gridXY);

  const mat = new THREE.MeshBasicMaterial({
    color: 0x444444,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.2,
  });

  const planeXY = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), mat);
  planeXY.rotation.x = Math.PI / 2;
  scene.add(planeXY);

  const planeYZ = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), mat);
  planeYZ.rotation.y = Math.PI / 2;
  scene.add(planeYZ);

  const planeXZ = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), mat);
  scene.add(planeXZ);

  // Resize handler
  window.addEventListener("resize", onWindowResize);

  // Start render loop
  animate();

  // UI feedback
  if (footer) footer.textContent = "🎨 Renderer initialized ▷ Ready for plotting.";
}

// ══════════════════════════════════════════════════════
// ENGINE COMMUNICATION — patched for UI updates
// ══════════════════════════════════════════════════════
export function attachEngine(engine) {
  if (footer) footer.textContent = "🔗 Connected to analytical engine...";

  engine.onmessage = (e) => {
    const { type, points, id } = e.data;

    if (!points || !Array.isArray(points)) {
      console.warn("Invalid data from engine:", e.data);
      if (aiPanel)
        aiPanel.innerHTML = `<p style="color:#ff7e1d;">⚠️ Engine error: invalid data.</p>`;
      return;
    }

    // Shared geometry builder
    const vertices = new Float32Array(points.flat());
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(vertices, 3));

    const material = new THREE.LineBasicMaterial({
      color: Math.random() * 0xffffff,
      linewidth: 2,
    });

    // Decide shape type
    let line;
    if (type === "circle" || type === "ellipse") {
      line = new THREE.LineLoop(geometry, material);
    } else {
      line = new THREE.Line(geometry, material);
    }

    scene.add(line);

    // If an id was provided, store this line for later removal/replacement
    if (id) {
      plotMap.set(id, line);
    }

    // Visual + console feedback
    console.log(`Added ${type || "curve"} with ${points.length} points`);
    if (aiPanel)
      aiPanel.innerHTML = `<p style="color:#00ffb3;">✅ Rendered ${type || "curve"} with ${points.length} points.</p>`;
    if (footer)
      footer.textContent = `Plotted ${type || "curve"} ▷ Total points: ${points.length}`;
  };
}

// Remove a specific plotted object by its function id
export function removePlotById(id) {
  if (!id) return;
  const obj = plotMap.get(id);
  if (obj) {
    scene.remove(obj);
    plotMap.delete(id);
    if (aiPanel) aiPanel.innerHTML = `<p>Removed ${id} ✅</p>`;
    if (footer) footer.textContent = `Removed ${id} ▷ Updated.`;
  }
}

// ══════════════════════════════════════════════════════
// CLEAR SCENE (optional UI hook)
// ══════════════════════════════════════════════════════
export function clearPlots() {
  const keep = ["AmbientLight", "DirectionalLight", "AxesHelper", "ArrowHelper", "GridHelper", "Mesh"];
  const toRemove = [];
  scene.traverse(obj => {
    if (!keep.includes(obj.type)) toRemove.push(obj);
  });
  toRemove.forEach(obj => scene.remove(obj));
  if (aiPanel) aiPanel.innerHTML = `<p>Scene cleared 🧹</p>`;
  if (footer) footer.textContent = "Scene reset ▷ Ready.";
}

// ══════════════════════════════════════════════════════
// INTERNALS
// ══════════════════════════════════════════════════════
function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}
