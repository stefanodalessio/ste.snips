
mgraphics.init();
mgraphics.relative_coords = 0;
mgraphics.autofill = 0;

inlets = 1;
outlets = 1;

// ============================================================
// STATE
// ============================================================

let pts = [
    {x:0.25, y:0.25, curved:false, independent:false, inX:0, inY:0, outX:0, outY:0},
    {x:0.75, y:0.25, curved:false, independent:false, inX:0, inY:0, outX:0, outY:0},
    {x:0.75, y:0.75, curved:false, independent:false, inX:0, inY:0, outX:0, outY:0},
    {x:0.25, y:0.75, curved:false, independent:false, inX:0, inY:0, outX:0, outY:0}
];

let sel = -1;

let rasterDim = [1280, 720];
let matName = "polymask";
let rasterTempMatrix = null;

const R = 9;
const CENTER_R = 10;
const HANDLE_R = 7;

let draggingShape = false;
let draggingHandle = null;
let lastMouse = [0, 0];
let ignoreNextDrag = false;
let dragChanged = false;

// Raster resources
let rasterGraphics = null;
let rasterMatrix = null;
let rasterImage = null;
let rasterCacheKey = "";




const clamp01 = v => Math.min(1, Math.max(0, v));

// ============================================================
// POLYGON CENTER
// ============================================================

function getCenter() {
    const [w, h] = mgraphics.size;

    if (!pts.length) return [0, 0];

    let x = 0;
    let y = 0;

    for (let i = 0; i < pts.length; i++) {
        x += pts[i].x * w;
        y += pts[i].y * h;
    }

    return [x / pts.length, y / pts.length];
}

function hitCenter(x, y) {
    if (pts.length < 3) return false;

    const c = getCenter();

    const dx = x - c[0];
    const dy = y - c[1];

    return dx * dx + dy * dy <= CENTER_R * CENTER_R;
}

// ============================================================
// BÉZIER CONTROL POINTS
// ============================================================

function getHandlePosition(i, type) {
    const [w, h] = mgraphics.size;
    const p = pts[i];

    if (type === "in") {
        return [
            (p.x + p.inX) * w,
            (p.y + p.inY) * h
        ];
    }

    return [
        (p.x + p.outX) * w,
        (p.y + p.outY) * h
    ];
}

// Automatically generate smooth symmetrical handles
function makeSmooth(i) {
    const n = pts.length;
    if (n < 3) return;

    const [w, h] = mgraphics.size;

    const p = pts[i];
    const prev = pts[(i - 1 + n) % n];
    const next = pts[(i + 1) % n];

    const px = p.x * w;
    const py = p.y * h;

    const ax = prev.x * w;
    const ay = prev.y * h;

    const bx = next.x * w;
    const by = next.y * h;

    let tx = bx - ax;
    let ty = by - ay;

    const len = Math.sqrt(tx * tx + ty * ty);

    if (len < 0.0001) return;

    tx /= len;
    ty /= len;

    const d1 = Math.hypot(px - ax, py - ay);
    const d2 = Math.hypot(bx - px, by - py);

    const handleLength = Math.min(d1, d2) * 0.35;

    const hx = tx * handleLength;
    const hy = ty * handleLength;

    p.outX = hx / w;
    p.outY = hy / h;

    p.inX = -hx / w;
    p.inY = -hy / h;

    p.curved = true;
    p.independent = false;
}

function toggleCurve(i) {
    const p = pts[i];

    if (p.curved) {
        p.curved = false;
        p.independent = false;

        p.inX = 0;
        p.inY = 0;
        p.outX = 0;
        p.outY = 0;
    } else {
        makeSmooth(i);
    }

    sel = i;

    changed();
    mgraphics.redraw();
}

// Toggle whether the two handles are linked
function toggleIndependent(i, type) {
    var p = pts[i];

    if (!p.curved) return;

    if (p.independent) {
        // Switch back to linked mode:
        // immediately mirror the handle that was clicked.
        p.independent = false;

        if (type === "in") {
            p.outX = -p.inX;
            p.outY = -p.inY;
        } else {
            p.inX = -p.outX;
            p.inY = -p.outY;
        }
    } else {
        // Switch to independent mode.
        p.independent = true;
    }
}

// ============================================================
// HANDLE HIT TEST
// ============================================================

function hitHandle(x, y) {
    for (let i = 0; i < pts.length; i++) {
        if (!pts[i].curved) continue;

        const handles = ["in", "out"];

        for (let j = 0; j < 2; j++) {
            const type = handles[j];
            const hp = getHandlePosition(i, type);

            const dx = hp[0] - x;
            const dy = hp[1] - y;

            if (dx * dx + dy * dy <= HANDLE_R * HANDLE_R) {
                return {
                    index: i,
                    type: type
                };
            }
        }
    }

    return null;
}

// ============================================================
// VERTEX HIT TEST
// ============================================================

function hitTest(x, y) {
    const [w, h] = mgraphics.size;

    for (let i = pts.length - 1; i >= 0; i--) {
        const dx = pts[i].x * w - x;
        const dy = pts[i].y * h - y;

        if (dx * dx + dy * dy <= R * R)
            return i;
    }

    return -1;
}

// ============================================================
// INSERT POINT AFTER NEAREST EDGE
// ============================================================

function insertIndex(x, y) {
    const n = pts.length;

    if (n < 3) return n;

    const [w, h] = mgraphics.size;

    let best = n;
    let bestD = Infinity;

    for (let i = 0; i < n; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % n];

        const ax = a.x * w;
        const ay = a.y * h;
        const bx = b.x * w;
        const by = b.y * h;

        const vx = bx - ax;
        const vy = by - ay;

        const len2 = vx * vx + vy * vy;

        let t = len2
            ? ((x - ax) * vx + (y - ay) * vy) / len2
            : 0;

        t = Math.min(1, Math.max(0, t));

        const dx = x - (ax + t * vx);
        const dy = y - (ay + t * vy);

        const d = dx * dx + dy * dy;

        if (d < bestD) {
            bestD = d;
            best = i + 1;
        }
    }

    return best;
}

// ============================================================
// DRAW POLYGON PATH
// ============================================================

function drawPolygon(mg, w, h) {
    const n = pts.length;
    if (n < 2) return;

    mg.move_to(
        pts[0].x * w,
        pts[0].y * h
    );

    for (let i = 0; i < n; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % n];

        const cp1x = (a.x + a.outX) * w;
        const cp1y = (a.y + a.outY) * h;

        const cp2x = (b.x + b.inX) * w;
        const cp2y = (b.y + b.inY) * h;

        mg.curve_to(
            cp1x, cp1y,
            cp2x, cp2y,
            b.x * w, b.y * h
        );
    }

    mg.close_path();
}

// ============================================================
// EDITOR DRAWING
// ============================================================

function paint() {
    const [w, h] = mgraphics.size;

    // Background
    mgraphics.set_source_rgba(0.0, 0., 0., 0.);
    mgraphics.rectangle(0, 0, w, h);
    mgraphics.fill();

    // Polygon
    if (pts.length >= 2) {
        drawPolygon(mgraphics, w, h);

        if (pts.length >= 3) {
            mgraphics.set_source_rgba(1, 1, 1, 0.);
            mgraphics.fill_preserve();
        }

        mgraphics.set_source_rgba(1, 1, 1, 1);
        mgraphics.set_line_width(1);
        mgraphics.stroke();
    }

    // Bézier handles
    for (let i = 0; i < pts.length; i++) {
        const p = pts[i];

        if (!p.curved) continue;

        const anchorX = p.x * w;
        const anchorY = p.y * h;

        const hin = getHandlePosition(i, "in");
        const hout = getHandlePosition(i, "out");

        // Handle connecting lines
        mgraphics.set_source_rgba(0.1, 0.8, 1, 0.65);
        mgraphics.set_line_width(1);

        mgraphics.move_to(hin[0], hin[1]);
        mgraphics.line_to(anchorX, anchorY);
        mgraphics.line_to(hout[0], hout[1]);
        mgraphics.stroke();

        // Handle control points
        const handles = [hin, hout];

        for (let j = 0; j < 2; j++) {
            const hp = handles[j];

            if (p.independent) {
                // Independent handles: purple
                mgraphics.set_source_rgba(0.75, 0.35, 1, 1);
            } else {
                // Linked handles: cyan
                mgraphics.set_source_rgba(0.1, 0.8, 1, 1);
            }

            mgraphics.ellipse(
                hp[0] - 4,
                hp[1] - 4,
                8,
                8
            );

            mgraphics.fill();
        }
    }

    // Vertex handles
    for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const r = (i === sel) ? 6 : 4;

        mgraphics.set_source_rgba(1, 0.4, 0.1, 1);

        mgraphics.ellipse(
            p.x * w - r,
            p.y * h - r,
            r * 2,
            r * 2
        );

        mgraphics.fill();
    }

    // Center move handle
    if (pts.length >= 3) {
        const c = getCenter();

        mgraphics.set_source_rgba(0.1, 0.8, 1, 1);

        mgraphics.ellipse(
            c[0] - CENTER_R,
            c[1] - CENTER_R,
            CENTER_R * 2,
            CENTER_R * 2
        );

        mgraphics.fill();

        mgraphics.set_source_rgba(0, 0, 0, 1);
        mgraphics.set_line_width(1.5);

        mgraphics.move_to(c[0] - 4, c[1]);
        mgraphics.line_to(c[0] + 4, c[1]);

        mgraphics.move_to(c[0], c[1] - 4);
        mgraphics.line_to(c[0], c[1] + 4);

        mgraphics.stroke();
    }
}

// ============================================================
// MOUSE INTERACTION
// ============================================================
function onclick(x, y, button, cmd, shift, capslock, option, ctrl) {
    const [w, h] = mgraphics.size;

    dragChanged = false;

    // Center handle: move entire polygon
    if (hitCenter(x, y)) {
        draggingShape = true;
        lastMouse = [x, y];
        sel = -1;

        mgraphics.redraw();
        return;
    }

    draggingShape = false;

    // Bézier handles
    const hh = hitHandle(x, y);

    if (hh) {
        sel = hh.index;

        if (option) {
            toggleIndependent(hh.index, hh.type);
            dragChanged = true;
        }

        draggingHandle = hh;

        mgraphics.redraw();
        return;
    }

    // Vertex
    const hit = hitTest(x, y);

    if (hit >= 0) {
        if (shift) {
            // Shift-click deletes vertex
            pts.splice(hit, 1);
            sel = -1;
            changed();
        }
        else if (option) {
            // Option-click toggles Bézier mode
            toggleCurve(hit);
        }
        else {
            // Select vertex
            sel = hit;
        }

    } else {
        // Insert new vertex
        const at = insertIndex(x, y);

        pts.splice(at, 0, {
            x: clamp01(x / w),
            y: clamp01(y / h),
            curved: false,
            independent: false,
            inX: 0,
            inY: 0,
            outX: 0,
            outY: 0
        });

        sel = at;
        changed();
    }

    mgraphics.redraw();
}


// ============================================================
// MOUSE DRAG
// ============================================================


function ondrag(x, y, button) {
    const [w, h] = mgraphics.size;

    // Mouse release
    if (button === 0) {
        draggingShape = false;
        draggingHandle = null;
        sel = -1;

        // Output matrix only if something actually changed
        if (dragChanged) {
            changed();
        }

        dragChanged = false;
        mgraphics.redraw();
        return;
    }

    // Move entire polygon
    if (draggingShape) {
        const dx = (x - lastMouse[0]) / w;
        const dy = (y - lastMouse[1]) / h;

        let minX = 1, maxX = 0;
        let minY = 1, maxY = 0;

        for (let i = 0; i < pts.length; i++) {
            const p = pts[i];

            if (p.x < minX) minX = p.x;
            if (p.x > maxX) maxX = p.x;

            if (p.y < minY) minY = p.y;
            if (p.y > maxY) maxY = p.y;
        }

        const moveX = Math.max(-minX, Math.min(1 - maxX, dx));
        const moveY = Math.max(-minY, Math.min(1 - maxY, dy));

        for (let i = 0; i < pts.length; i++) {
            pts[i].x += moveX;
            pts[i].y += moveY;
        }

        lastMouse = [x, y];

        dragChanged = true;
        mgraphics.redraw();
        return;
    }

    // Move Bézier handle
    if (draggingHandle) {
        const i = draggingHandle.index;
        const p = pts[i];

        const hx = x / w - p.x;
        const hy = y / h - p.y;

        if (draggingHandle.type === "in") {
            p.inX = hx;
            p.inY = hy;

            if (!p.independent) {
                p.outX = -hx;
                p.outY = -hy;
            }
        } else {
            p.outX = hx;
            p.outY = hy;

            if (!p.independent) {
                p.inX = -hx;
                p.inY = -hy;
            }
        }

        p.curved = true;

        dragChanged = true;
        mgraphics.redraw();
        return;
    }

    // Move individual vertex
    if (sel < 0) return;

    pts[sel].x = clamp01(x / w);
    pts[sel].y = clamp01(y / h);

    dragChanged = true;
    mgraphics.redraw();
}


// ============================================================
// RASTERING — UPDATED MATRIX OUTPUT
// ============================================================
function render() {
    const w = rasterDim[0];
    const h = rasterDim[1];

    const key = matName + "_" + w + "_" + h;

    if (key !== rasterCacheKey) {
        rasterGraphics = new MGraphics(w, h);
        rasterGraphics.relative_coords = 0;

        rasterTempMatrix = new JitterMatrix(matName + "_rgba", 4, "char", w, h);
        rasterMatrix = new JitterMatrix(matName, 1, "char", w, h);

        rasterCacheKey = key;
    }

    const mg = rasterGraphics;

    // Black background
    mg.set_source_rgba(0, 0, 0, 1);
    mg.rectangle(0, 0, w, h);
    mg.fill();

    // White polygon
    if (pts.length >= 3) {
        mg.set_source_rgba(1, 1, 1, 1);
        drawPolygon(mg, w, h);
        mg.fill();
    }

    // Render to temporary matrix
    rasterImage = new Image(mg);
    rasterImage.tonamedmatrix(rasterTempMatrix.name);

    // Copy red channel to one-plane output
    rasterMatrix.planemap = 1;
    rasterMatrix.frommatrix(rasterTempMatrix.name);


    outlet(0, "jit_matrix", rasterMatrix.name);
}


// ============================================================
// OUTPUT
// ============================================================

function changed() {
    render();
    notifyclients();
}

// ============================================================
// MESSAGES
// ============================================================

function bang() {
    changed();
    mgraphics.redraw();
}

function reset() {
    pts = [];
    sel = -1;

    draggingShape = false;
    draggingHandle = null;

    changed();
    mgraphics.redraw();
}

// Legacy setpoints: x y x y ...
function setpoints() {
    const v = arrayfromargs(arguments);

    pts = [];

    for (let i = 0; i + 1 < v.length; i += 2) {
        pts.push({
            x: clamp01(v[i]),
            y: clamp01(v[i + 1]),
            curved: false,
            independent: false,
            inX: 0,
            inY: 0,
            outX: 0,
            outY: 0
        });
    }

    sel = -1;
    draggingShape = false;
    draggingHandle = null;

    changed();
    mgraphics.redraw();
}

// Legacy point data:
// x y curved inX inY outX outY ...
function setdata() {
    const v = arrayfromargs(arguments);

    pts = [];

    for (let i = 0; i + 6 < v.length; i += 7) {
        pts.push({
            x: clamp01(v[i]),
            y: clamp01(v[i + 1]),
            curved: !!v[i + 2],
            independent: false,
            inX: v[i + 3],
            inY: v[i + 4],
            outX: v[i + 5],
            outY: v[i + 6]
        });
    }

    sel = -1;
    draggingShape = false;
    draggingHandle = null;

    changed();
    mgraphics.redraw();
}

// Current point data:
// x y curved independent inX inY outX outY ...
function setdata2() {
    const v = arrayfromargs(arguments);

    pts = [];

    for (let i = 0; i + 7 < v.length; i += 8) {
        pts.push({
            x: clamp01(v[i]),
            y: clamp01(v[i + 1]),
            curved: !!v[i + 2],
            independent: !!v[i + 3],
            inX: v[i + 4],
            inY: v[i + 5],
            outX: v[i + 6],
            outY: v[i + 7]
        });
    }

    sel = -1;
    draggingShape = false;
    draggingHandle = null;

    changed();
    mgraphics.redraw();
}

function rasterdim(w, h) {
    rasterDim = [
        Math.max(1, w | 0),
        Math.max(1, h | 0)
    ];

    rasterCacheKey = "";

    

    changed();

    
}

function matname(n) {
    matName = String(n);
    rasterCacheKey = "";
    changed();
}

// ============================================================
// PATTR SUPPORT
// ============================================================

function getvalueof() {
    const result = [];

    for (let i = 0; i < pts.length; i++) {
        const p = pts[i];

        result.push(
            p.x,
            p.y,
            p.curved ? 1 : 0,
            p.independent ? 1 : 0,
            p.inX,
            p.inY,
            p.outX,
            p.outY
        );
    }

    return result;
}

function setvalueof() {
    let v = arrayfromargs(arguments);

    // Handle the case where Max passes one array
    if (v.length === 1 && Array.isArray(v[0])) {
        v = v[0];
    }

    setdata2.apply(this, v);
}

function save() {
    const data = getvalueof();
    embedmessage("setdata2", ...data);
}
