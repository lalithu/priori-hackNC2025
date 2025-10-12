onmessage = (e) => {
  // Support old string-only messages and new { id, expr } objects
  const payload = typeof e.data === 'string' ? { id: null, expr: e.data } : e.data;
  const id = payload.id || null;
  const expr = (payload.expr || '').replace(/\s+/g, "");
  const points = [];
  const step = 0.05;

  // Line or linear form: y=mx+b or y-mx-b=0
const lineExplicit = expr.match(/^([xyz])=([+-]?[0-9.]*)([xyz])?([+-]?[0-9.]*)?$/);  // y=2x+1, z=-x+3, etc.
const lineImplicit = expr.match(/^([+-]?[0-9.]*)([xyz])([+-]?[0-9.]*)([xyz])([+-]?[0-9.]*)=0$/); // 2x+y-3=0, etc.
const lineVertical = expr.match(/^([xyz])=([+-]?[0-9.]*)$/); // x=2, y=-1, etc.

if (lineExplicit || lineImplicit || lineVertical) {
  const points = [];
  const min = -10, max = 10;
  const step = 0.1;

  // --- Explicit form: y = 2x + 1, z = 3y - 4, etc.
  if (lineExplicit) {
    const lhs = lineExplicit[1];      // dependent variable
    const coeff = parseFloat(lineExplicit[2]) || 1;
    const var2 = lineExplicit[3];     // independent variable
    const offset = parseFloat(lineExplicit[4]) || 0;

    for (let i = min; i <= max; i += step) {
      const p = { x: 0, y: 0, z: 0 };
      if (lhs === "y" && var2 === "x") { p.x = i; p.y = coeff * i + offset; }
      if (lhs === "x" && var2 === "y") { p.y = i; p.x = coeff * i + offset; }
      if (lhs === "z" && var2 === "x") { p.x = i; p.z = coeff * i + offset; }
      if (lhs === "z" && var2 === "y") { p.y = i; p.z = coeff * i + offset; }
      if (lhs === "y" && var2 === "z") { p.z = i; p.y = coeff * i + offset; }
      points.push([p.x, p.y, p.z]);
    }
  }

  // --- Implicit form: 2x + y - 3 = 0, y - z = 0, etc.
  else if (lineImplicit) {
    const A = parseFloat(lineImplicit[1]) || 1;
    const var1 = lineImplicit[2];
    const B = parseFloat(lineImplicit[3]) || 1;
    const var2 = lineImplicit[4];
    const C = parseFloat(lineImplicit[5]) || 0;

    for (let i = min; i <= max; i += step) {
      const p = { x: 0, y: 0, z: 0 };
      if (var1 === "x" && var2 === "y") { p.x = i; p.y = (-A * i - C) / B; }
      if (var1 === "y" && var2 === "x") { p.y = i; p.x = (-A * i - C) / B; }
      if (var1 === "x" && var2 === "z") { p.x = i; p.z = (-A * i - C) / B; }
      if (var1 === "y" && var2 === "z") { p.y = i; p.z = (-A * i - C) / B; }
      if (var1 === "z" && var2 === "y") { p.z = i; p.y = (-A * i - C) / B; }
      if (var1 === "z" && var2 === "x") { p.z = i; p.x = (-A * i - C) / B; }
      points.push([p.x, p.y, p.z]);
    }
  }

  // --- Vertical / constant lines: x=2, y=-1, z=3
  else if (lineVertical) {
    const axis = lineVertical[1];
    const val = parseFloat(lineVertical[2]) || 0;
    for (let i = min; i <= max; i += step) {
      const p = { x: 0, y: 0, z: 0 };
      if (axis === "x") { p.x = val; p.y = i; }
      if (axis === "y") { p.y = val; p.x = i; }
      if (axis === "z") { p.z = val; p.x = i; }
      points.push([p.x, p.y, p.z]);
    }
  }

  postMessage({ type: "line", points, id });
  return;
}


// Periodic forms
const periodicMatch =
  expr.match(/^([xyz])=([0-9.]*)?(sin|cos)\((?:([xyz])([+-]?[0-9.]*)?)\)$/) ||
  expr.match(/^([xyz])([+-]?[0-9.]*)?(sin|cos)\((?:([xyz])([+-]?[0-9.]*)?)\)=0$/);

if (periodicMatch) {
  const lhs = periodicMatch[1];           // dependent variable
  const scale = parseFloat(periodicMatch[2]) || 1;
  const func = periodicMatch[3];          // sin or cos
  const var2 = periodicMatch[4];          // independent variable
  const offset = parseFloat(periodicMatch[5]) || 0;

  const f = Math[func];                   // Math.sin or Math.cos
  const points = [];
  const min = -Math.PI * 2;
  const max = Math.PI * 2;
  const step = 0.05;

  for (let i = min; i <= max; i += step) {
    const p = { x: 0, y: 0, z: 0 };
    const val = scale * f(i + offset);
    if (lhs === "y" && var2 === "x") { p.x = i; p.y = val; }
    if (lhs === "x" && var2 === "y") { p.y = i; p.x = val; }
    if (lhs === "z" && var2 === "x") { p.x = i; p.z = val; }
    if (lhs === "z" && var2 === "y") { p.y = i; p.z = val; }
    if (lhs === "y" && var2 === "z") { p.z = i; p.y = val; }
    points.push([p.x, p.y, p.z]);
  }

  postMessage({ type: "periodic", points, id });
  return;
}

const periodicImplicit = expr.match(
  /^([xyz])([+-]?[0-9.]*)?([+\-])?(sin|cos)\((?:([xyz])([+-]?[0-9.]*)?)\)=0$/
);

if (periodicImplicit) {
  const lhs = periodicImplicit[1];       // dependent variable
  const sign = periodicImplicit[3] === "-" ? -1 : 1;
  const func = periodicImplicit[4];      // sin or cos
  const var2 = periodicImplicit[5];      // independent variable
  const offset = parseFloat(periodicImplicit[6]) || 0;

  const f = Math[func];
  const points = [];
  const min = -Math.PI * 2;
  const max = Math.PI * 2;
  const step = 0.05;

  for (let i = min; i <= max; i += step) {
    const p = { x: 0, y: 0, z: 0 };
    const val = sign * f(i + offset);
    if (lhs === "y" && var2 === "x") { p.x = i; p.y = val; }
    if (lhs === "x" && var2 === "y") { p.y = i; p.x = val; }
    if (lhs === "z" && var2 === "x") { p.x = i; p.z = val; }
    if (lhs === "z" && var2 === "y") { p.y = i; p.z = val; }
    if (lhs === "y" && var2 === "z") { p.z = i; p.y = val; }
    points.push([p.x, p.y, p.z]);
  }

  postMessage({ type: "periodic", points, id });
  return;
}

// === PARABOLAS ===
const parabolaMatch = expr.match(/^([xyz])=([+-]?[0-9.]*)?\(?([xyz])([+-]?[0-9.]*)?\)?\^2([+-]?[0-9.]*)?$/);
const scaledParabola = expr.match(/^([xyz])=([+-]?[0-9.]*)?\(?([xyz])([+-]?[0-9.]*)?\)?\^2([+-]?[0-9.]*)?$/);
const generalQuad = expr.match(/^([xyz])=([+-]?[0-9.]*)?([xyz])\^2([+-]?[0-9.]*)?([xyz])?([+-]?[0-9.]*)?$/);

// ✅ New support for weighted translation: y = a(bx + c)^2 + d
const weightedParabola = expr.match(/^([xyz])=([+-]?[0-9.]*)?\(?([+-]?[0-9.]*)?([xyz])([+-]?[0-9.]*)?\)?\^2([+-]?[0-9.]*)?$/);

if (parabolaMatch || generalQuad || weightedParabola) {
  const points = [];
  const step = 0.05;
  const range = 5;

  let dep, indep, a = 1, b = 1, h = 0, k = 0, B = 0, C = 0;

  if (weightedParabola) {
    // y = a(bx + c)^2 + d
    dep = weightedParabola[1];
    a = parseFloat(weightedParabola[2]) || 1;
    b = parseFloat(weightedParabola[3]) || 1;
    indep = weightedParabola[4];
    h = -parseFloat(weightedParabola[5]) || 0;
    k = parseFloat(weightedParabola[6]) || 0;
  } else if (parabolaMatch) {
    dep = parabolaMatch[1];
    a = parseFloat(parabolaMatch[2]) || 1;
    indep = parabolaMatch[3];
    h = -parseFloat(parabolaMatch[4]) || 0;
    k = parseFloat(parabolaMatch[5]) || 0;
  } else if (generalQuad) {
    dep = generalQuad[1];
    a = parseFloat(generalQuad[2]) || 1;
    indep = generalQuad[3];
    B = parseFloat(generalQuad[4]) || 0;
    C = parseFloat(generalQuad[6]) || 0;
  }

  for (let t = -range; t <= range; t += step) {
    const p = { x: 0, y: 0, z: 0 };
    let value = 0;

    if (weightedParabola) value = a * Math.pow(b * (t - h), 2) + k;
    else if (parabolaMatch) value = a * Math.pow(t - h, 2) + k;
    else value = a * t * t + B * t + C;

    if (dep === "y" && indep === "x") { p.x = t; p.y = value; }
    if (dep === "x" && indep === "y") { p.y = t; p.x = value; }
    if (dep === "z" && indep === "x") { p.x = t; p.z = value; }
    if (dep === "z" && indep === "y") { p.y = t; p.z = value; }
    if (dep === "y" && indep === "z") { p.z = t; p.y = value; }

    points.push([p.x, p.y, p.z]);
  }

  postMessage({ type: "parabola", points, id });
  return;
}

  // Full translation symmetry and scaling support across all principal planes for a(x - h)^2 + b(y - k)^2 = r^2.

  const tMatch = expr.match(/^([0-9.]*)\((x|y|z)([+-][0-9.]*)\)\^2\+([0-9.]*)\((x|y|z)([+-][0-9.]*)\)\^2=([0-9.]+)$/);
  if (tMatch) {
    const a = parseFloat(tMatch[1]) || 1;
    const var1 = tMatch[2];
    const h1 = -parseFloat(tMatch[3]);
    const b = parseFloat(tMatch[4]) || 1;
    const var2 = tMatch[5];
    const h2 = -parseFloat(tMatch[6]);
    const rhs = parseFloat(tMatch[7]);
    const r1 = Math.sqrt(rhs / a);
    const r2 = Math.sqrt(rhs / b);

    for (let t = 0; t <= Math.PI * 2; t += step) {
      const p = { x: 0, y: 0, z: 0 };
      if (var1 === "x") p.x = h1 + r1 * Math.cos(t);
      if (var1 === "y") p.y = h1 + r1 * Math.cos(t);
      if (var1 === "z") p.z = h1 + r1 * Math.cos(t);
      if (var2 === "x") p.x = h2 + r2 * Math.sin(t);
      if (var2 === "y") p.y = h2 + r2 * Math.sin(t);
      if (var2 === "z") p.z = h2 + r2 * Math.sin(t);
      points.push([p.x, p.y, p.z]);
    }
    postMessage({ type: "ellipse", points, id });
    return;
  }

  const cMatch = expr.match(/^([0-9.]*)(x|y|z)\^2\+([0-9.]*)(x|y|z)\^2=([0-9.]+)$/);
  if (cMatch) {
    const a = parseFloat(cMatch[1]) || 1;
    const var1 = cMatch[2];
    const b = parseFloat(cMatch[3]) || 1;
    const var2 = cMatch[4];
    const rhs = parseFloat(cMatch[5]);
    const r1 = Math.sqrt(rhs / a);
    const r2 = Math.sqrt(rhs / b);

    for (let t = 0; t <= Math.PI * 2; t += step) {
      const p = { x: 0, y: 0, z: 0 };
      if (var1 === "x") p.x = r1 * Math.cos(t);
      if (var1 === "y") p.y = r1 * Math.cos(t);
      if (var1 === "z") p.z = r1 * Math.cos(t);
      if (var2 === "x") p.x = r2 * Math.sin(t);
      if (var2 === "y") p.y = r2 * Math.sin(t);
      if (var2 === "z") p.z = r2 * Math.sin(t);
      points.push([p.x, p.y, p.z]);
    }
    postMessage({ type: "ellipse", points, id });
    return;
  }
  postMessage({ type: "unknown", msg: `expression not recognized: ${payload.expr}`, id });
};

