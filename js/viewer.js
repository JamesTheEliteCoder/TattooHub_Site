/* Stand-alone body viewer. Core mesh & adult morphs adapted from MakeHuman hm08, CC0.
   https://github.com/makehumancommunity/makehuman/tree/master/makehuman/data
   Software 3D renderer with a depth buffer and a surface anchor in barycentric coordinates.
   Coordinates in centimetres, positive X is the wearer's left. No external runtime. */
function createViewer(canvas, packed, notify) {
    const $ = Math, { abs, sin, cos, min, max, sqrt, exp, hypot, PI } = Math;
    const clamp = (n, a, b) => min(b, max(a, n)), smooth = (a, b, v) => { let x = clamp((v - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => a.map((x, i) => x - b[i]), plus = (a, b) => a.map((x, i) => x + b[i]), times = (a, s) => a.map(x => x * s), unit = a => times(a, 1 / (hypot(...a) || 1)), cross = ([a, b, c], [x, y, z]) => [b * z - c * y, c * x - a * z, a * y - b * x];
    function rotate(a, b) { let v = cross(unit(a), unit(b)), k = 1 / (1 + dot(unit(a), unit(b))); return p => plus(plus(p, cross(v, p)), times(cross(v, cross(v, p)), k)); }
    const bytes = Uint8Array.from(atob(packed), c => c.charCodeAt(0)), idx = new Uint16Array(bytes.buffer), len = idx[0] * 3, T = idx.subarray(2, 2 + 3 * idx[1]), data = new Int16Array(bytes.buffer, (T.length + 2) * 2);
    const pos = new Float32Array(len), nor = new Float32Array(len), cam = new Float32Array(len), light = new Float32Array(len / 3), fabric = new Uint8Array(len / 3), zones = [], pickVec = i => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
    const ctx = canvas.getContext('2d', { alpha: true }), noMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let state, art = null, anchor = null, draft = null, w = 0, h = 0, buf, zbuf, idbuf, scale, base, frame = 0, quality, anim = 0, view = { a: 0, b: 0, k: 1, x: 0, y: 0 }, front = [0, 0, 1], right = [1, 0, 0], up = [0, 1, 0], auto = false, dirty = true;
    const axis = ([x, y, z]) => [dot([x, y, z], right), dot([x, y, z], up), dot([x, y, z], front)];
    // Garments are drawn in the neutral mesh coordinates, so the cut follows
    // the body as it changes. The same test guards taps, drags and presets.
    // 0 = skin, 1 = fabric, 2 = binding, 3 = piping.
    function garment(x, y, z, feminine) {
        if (!feminine) {
            if (y <= 71.5 || y >= 98.4 || x >= 25) return 0;
            return y > 96.8 || y < 72.1 ? 2 : 1;
        }
        if (y > 75 && y < 100 && x < 24) {
            const rear = clamp((5 - z) / 6, 0, 1);
            const top = 91.8 + 1.6 * rear + (6 - 1.6 * rear) * Math.min(1, x * x / 342);
            const leg = Math.min(top - 2.6, 78.4 + Math.max(0,x - 2.3) * (1.5 - .04 * rear));
            const edge = Math.min(top - y, y - leg);
            if (edge < 0) return 0;
            return edge < .2 ? 2 : edge > .51 && edge < .65 ? 3 : 1;
        }
        // Two separate, strapless cups leave the sternum and back open.
        if (y > 119 && y < 138 && x < 18 && z > 4) {
            const dx = (x - 9.6) / 7.35;
            const dy = (y - 128.35 - 1.45 * dx) / (y < 128.35 + 1.45 * dx ? 6.35 : 5.35);
            const edge = (1 - dx * dx - dy * dy - Math.max(0, 12 - z) ** 2 * .037) * 3;
            if (edge < 0) return 0;
            return edge < .3 ? 2 : edge > .5 && edge < .62 ? 3 : 1;
        }
        return 0;
    }
    function original(A) {
        const offset = state.form ? len * 5 : 0;
        const p = [0, 0, 0];
        for (let i = 0; i < 3; i++) {
            const at = offset + T[A.face + i] * 3;
            for (let k = 0; k < 3; k++) p[k] += data[at + k] * A.weights[i] * .01;
        }
        return p;
    }
    function covered(A = anchor) {
        if (!A) return false;
        const [x, y, z] = original(A);
        return Boolean(garment(abs(x), y, z, state.form));
    }
    function shape(s) {
        state = s;
        const alt = s.form === 1, off = alt ? len * 5 : 0;
        const muscle = (s.muscle - 50) / 50, fat = (s.fullness - 50) / 50;
        const mo = off + len * (muscle > 0 ? 2 : 1), fo = off + len * (fat > 0 ? 4 : 3);
        const frame = (s.frame - 50) * .0029, arm = (s.arms - 50) * .0043, waist = (s.waist - 50) * .0038, hip = (s.hips - 50) * .003, chest = (s.chest - 50) * .0032;
        const sh = alt ? [18.5, 138, 3] : [20, 139, 2], el = alt ? [34.3, 119, 4.5] : [36.7, 120, 3.9];
        const rot1 = rotate(sub(el, sh), [.30, -1, -.055]), rot2 = rotate(rot1([16, -19, 24]), [.24, -1, .20]);
        const sc = s.height / 176, wide = 1 + (sc - 1) * .37;
        const bell = (y, m, r) => exp(-((y - m) ** 2) / (r * r));
        for (let i = 0; i < len; i += 3) {
            let x = data[off + i] / 100, y = data[off + i + 1] / 100, z = data[off + i + 2] / 100, sign = x < 0 ? -1 : 1;
            x = abs(x);
            let ax = x, ay = y;
            // In the rest pose, the feminine pelvis overlaps the shoulder blend
            // horizontally. Start that blend above the waist. The lower arms
            // are farther out and still receive their full pose weight below.
            const shoulderBlend = alt ? smooth(116, 126, ay) : smooth(86, 113, ay);
            const limb = smooth(14.8, 23.8, ax + (130 - ay) * .13) * shoulderBlend;
            const limbWeight = x > 22 && y > 87 ? 1 : limb;
            const armZone = x > 21 && y > 90, lower = armZone && (x > 42 || z > 11 && y < 120);
            let species = armZone ? (x > 49 && z > 18 ? 'hand' : lower ? 'forearm' : y > 135 ? 'shoulder' : 'upper arm') : y > 150 ? (y > 155 ? 'head' : 'neck') : y > 135 && x > 15 ? 'shoulder' : y >= 119 ? 'chest' : y > 99 ? 'torso' : y > 77 ? 'hips' : y > 55 ? 'thigh' : y > 47 ? 'knee' : y > 14 ? 'calf' : y > 8 ? 'ankle' : 'foot';
            zones[i / 3] = species;
            fabric[i / 3] = garment(x, y, z, alt);
            for (let m = 0; m < 3; m++) {
                let v = (data[mo + i + m] * abs(muscle) * .87 + data[fo + i + m] * abs(fat) * .88) / 100;
                if (!m)
                    x += sign * v;
                else if (m === 1)
                    y += v;
                else
                    z += v;
            }
            if (limbWeight > 0) {
                let piv = plus(sh, rot1(sub(el, sh))), upper = plus(sh, rot1(sub([x, y, z], sh)));
                let result = plus(piv, rot2(sub(upper, piv)));
                let f = smooth(-5, 6, dot(sub([ax, ay, data[off + i + 2] / 100], el), unit([.65, -.72, .53])));
                let [xx, yy, zz] = plus(upper, times(sub(result, upper), f));
                let k = arm * (1 - smooth(44, 54, ax));
                let factor = (yy > piv[1] ? sh[0] + (sh[1] - yy) * .30 : piv[0] + (piv[1] - yy) * .24);
                xx += (xx - factor) * k;
                zz += (zz - (yy > piv[1] ? sh[2] - .055 * (sh[1] - yy) : piv[2] + .20 * (piv[1] - yy))) * k;
                x += (xx - x) * limbWeight;
                y += (yy - y) * limbWeight;
                z += (zz - z) * limbWeight;
            }
            let broad = 1 + frame * (1 - smooth(143, 160, ay)) + .85 * chest * bell(ay, 133, 14);
            let body = hip * bell(ay, 85, 15) + waist * bell(ay, 107, 15);
            x *= broad + (1 - limbWeight) * body;
            z += (z - 2) * (frame * .56 * (1 - smooth(145, 160, ay)) + (1 - limbWeight) * (body + chest * bell(ay, 131, 12)));
            if (ay < 78)
                x -= smooth(78, 5, ay) * 5;
            pos[i] = x * sign * wide;
            pos[i + 1] = (y - 88) * sc;
            pos[i + 2] = (z - 2) * wide;
        }
        nor.fill(0);
        for (let i = 0; i < T.length; i += 3) {
            let a = T[i] * 3, b = T[i + 1] * 3, c = T[i + 2] * 3;
            let x = pos[b] - pos[a], y = pos[b + 1] - pos[a + 1], z = pos[b + 2] - pos[a + 2], u = pos[c] - pos[a], v = pos[c + 1] - pos[a + 1], q = pos[c + 2] - pos[a + 2];
            let X = y * q - z * v, Y = z * u - x * q, Z = x * v - y * u;
            for (let j = i; j < i + 3; j++) {
                let m = T[j] * 3;
                nor[m] += X;
                nor[m + 1] += Y;
                nor[m + 2] += Z;
            }
        }
        for (let i = 0; i < len; i += 3) {
            let n = hypot(nor[i], nor[i + 1], nor[i + 2]) || 1;
            nor[i] /= n;
            nor[i + 1] /= n;
            nor[i + 2] /= n;
        }
        dirty = true;
    }
    function surface(A) {
        let p = [0, 0, 0], n = [0, 0, 0];
        for (let m = 0; m < 3; m++) {
            let b = T[A.face + m] * 3;
            for (let j = 0; j < 3; j++) {
                p[j] += pos[b + j] * A.weights[m];
                n[j] += nor[b + j] * A.weights[m];
            }
        }
        return { p, n: unit(n) };
    }
    // Placement targets are defined relative to the unmodified body. The last
    // two values describe the desired outward direction (lateral and forward).
    function landmarks(female) {
        return {
            'front neck': [0, 149, 8, 0, 1],
            'side neck': [female ? 5.5 : 6.5, 150, 2, 1, 0],
            'nape': [0, 151.4, -3, 0, -1],
            'neck base': [0, 146, -4, 0, -1],
            'above breast': [9.8, 137.3, 12, .18, .97],
            'sternum': [0, 128.5, 15, 0, 1],
            'upper ribs': [female ? 15 : 17, 125.3, female ? 4.4 : 4, 1, .22],
            'middle ribs': [female ? 14 : 16, 119.3, female ? 9 : 6, .94, .34],
            'lower ribs': [female ? 14 : 15, 113.2, female ? 10 : 7, .9, .42],
            'upper spine': [0, 138.5, -6, 0, -1],
            'spine': [0, 123, -5, 0, -1],
            'lower spine': [0, 106, -5, 0, -1],
            'hip': [18.4, 90, 7, .92, .36],
            'buttock': [12.1, 85.6, -8.3, .33, -.95]
        };
    }
    function namedSpot(area, side) {
        const label = {
            'front neck': 'Front of neck', 'side neck': 'side of neck',
            nape: 'Nape of neck', 'neck base': 'Base of neck',
            'above breast': 'upper chest', sternum: state.form ? 'Between breasts' : 'Sternum',
            'upper ribs': 'upper ribcage', 'middle ribs': 'mid ribcage', 'lower ribs': 'lower ribcage',
            'upper spine': 'Upper spine', spine: 'Mid spine', 'lower spine': 'Lower spine',
            hip: 'hip', buttock: 'buttock'
        }[area];
        const prefix = side === 'c' ? '' : side === 'l' ? 'Left ' : 'Right ';
        if (area === 'above breast') return {area, side, label: side === 'l' ? 'Above left breast' : 'Above right breast'};
        return {area, side, label: prefix + label};
    }
    function locationOf(A) {
        if (!A) return null;
        const [sx, y, z] = original(A), x = abs(sx), side = sx > 0 ? 'l' : 'r';
        const {n} = surface(A), region = zones[T[A.face]];
        const paired = area => namedSpot(area, side);
        const central = area => namedSpot(area, 'c');
        const mark = (area, name, middle = false) => ({
            area, side: middle ? 'c' : side,
            label: (middle ? 'Centre ' : sx > 0 ? 'Left ' : 'Right ') + name
        });
        if (A.landmark && !(A.landmark === 'above breast' && !state.form)) return namedSpot(A.landmark, A.side);
        if (y >= 144.7 && y <= 154 && x <= 7.5 && z < 11.6) {
            if (z < 0 && y < 147.5) return central('neck base');
            if (abs(n[0]) > .6 && x > 3) return paired('side neck');
            if (z < 2) return central('nape');
            if (y >= 146) return central('front neck');
        }
        if (region === 'torso' || region === 'chest') {
            const middle = x < 3;
            const back = z < (state.form ? 5 : 2) && n[2] < 0;
            if (!A.standard) {
                if (x > 10.5 && abs(n[0]) > .51 && y > 109 && y < 130.5 && z < 13)
                    return paired(y >= 122.5 ? 'upper ribs' : y >= 116.2 ? 'middle ribs' : 'lower ribs');
                if (back && x <= 2.2) return central(y > 131 ? 'upper spine' : y > 114 ? 'spine' : 'lower spine');
                if (!back && x < 2.6 && y >= 121 && y <= 135) return central('sternum');
                if (state.form && !back && y >= 132 && y <= 142 && x > 3) return paired('above breast');
            }
            if (back) return region === 'chest' ? mark('back', 'upper back', middle) : mark('lower back','lower back',middle);
            return region === 'chest' ? mark('chest','chest',middle) : mark('torso','abdomen',middle);
        }
        if (region === 'hips' && state.form) {
            if (z < 0 && y < 96 && abs(n[0]) < .85) return paired('buttock');
            return paired('hip');
        }
        if (region === 'head' || region === 'neck') {
            if (abs(n[2]) <= .5) return mark('', region);
            return {area: '', side: 'c', label: (n[2] < 0 ? 'Back of ' : 'Front of ') + region};
        }
        if (region === 'calf' && n[2] > .45) return mark('shin', 'shin');
        if (region === 'forearm') {
            if (surface(A).p[1] * 176 / state.height < 1) return mark('wrist','wrist');
            return mark('forearm', (n[2] > .36 ? 'inner ' : n[2] < -.36 ? 'outer ' : 'side of ') + 'forearm');
        }
        return mark(region,region);
    }
    function placement(A) { return locationOf(A)?.label || ''; }
    function render(quick = false) {
        const r = canvas.getBoundingClientRect();
        if (!r.width || !r.height)
            return;
        const dens = min(quick ? .95 : 2, (quick ? 540 : 1050) / max(r.width, r.height));
        let W = max(1, Math.round(r.width * dens)), H = max(1, Math.round(r.height * dens));
        if (W !== w || H !== h) {
            canvas.width = w = W;
            canvas.height = h = H;
            buf = ctx.createImageData(w, h);
            zbuf = new Float32Array(w * h);
            idbuf = new Int32Array(w * h);
        }
        const px = buf.data;
        px.fill(0);
        zbuf.fill(-999);
        idbuf.fill(-1);
        let { a, b, k } = view;
        right = [cos(a), 0, -sin(a)];
        front = [sin(a) * cos(b), sin(b), cos(a) * cos(b)];
        up = cross(front, right);
        base = min(w / 107, h / Math.max(198, state.height + 8));
        scale = k * base;
        let ox = w * (.5 + view.x), oy = h * (.5 + view.y);
        let color = state.tone.match(/[a-f\d]{2}/ig).map(t => parseInt(t, 16));
        let surf = anchor ? surface(anchor) : null;
        let U, V, N, S, cosa, sina, depth, maxD;
        if (surf && art) {
            let n = surf.n, t = unit(cross(abs(n[1]) > .93 ? [0, 0, -1] : [0, 1, 0], n)), u = cross(n, t);
            let angle = state.angle * PI / 180;
            cosa = cos(angle);
            sina = sin(angle);
            U = axis(plus(times(t, cosa), times(u, -sina)));
            V = axis(plus(times(u, cosa), times(t, sina)));
            N = axis(n);
            S = axis(surf.p);
            S[0] = ox + S[0] * scale;
            S[1] = oy - S[1] * scale;
            depth = clamp(max(state.w, state.h) * .33, 2.7, 5.5);
            maxD = scale * hypot(state.w, state.h) * .6 + 3;
        }
        let n2 = 0;
        for (let i = 0; i < len; i += 3) {
            let x = pos[i], y = pos[i + 1], z = pos[i + 2], nx = nor[i], ny = nor[i + 1], nz = nor[i + 2];
            cam[i] = ox + (x * right[0] + z * right[2]) * scale;
            cam[i + 1] = oy - (x * up[0] + y * up[1] + z * up[2]) * scale;
            cam[i + 2] = x * front[0] + y * front[1] + z * front[2];
            let lx = nx * right[0] + nz * right[2], ly = nx * up[0] + ny * up[1] + nz * up[2], lz = nx * front[0] + ny * front[1] + nz * front[2];
            let diff = max(0, -lx * .51 + ly * .64 + lz * .58), rim = max(0, lx * .74 + ly * .29 - lz * .54);
            light[n2++] = .42 + .2 * ly + .53 * diff + .29 * rim + .17 * (1 - abs(lz)) ** 4 + .19 * max(0, -lx * .25 + ly * .34 + lz * .906) ** 22;
        }
        for (let i = 0; i < T.length; i += 3) {
            let A = T[i], B = T[i + 1], C = T[i + 2], a = A * 3, b = B * 3, c = C * 3;
            let x = cam[a], y = cam[a + 1], z = cam[a + 2], x2 = cam[b], y2 = cam[b + 1], x3 = cam[c], y3 = cam[c + 1];
            let det = (x2 - x) * (y3 - y) - (y2 - y) * (x3 - x);
            if (det > -.00001)
                continue;
            let l = max(0, Math.ceil(min(x, x2, x3))), r = min(w - 1, Math.floor(max(x, x2, x3))), t = max(0, Math.ceil(min(y, y2, y3))), d = min(h - 1, Math.floor(max(y, y2, y3)));
            if (r < l || d < t)
                continue;
            let u1 = (y3 - y) / det, u2 = (x - x3) / det, v1 = (y - y2) / det, v2 = (x2 - x) / det;
            let m = light[A], dm = light[B] - m, em = light[C] - m, dz = cam[b + 2] - z, ez = cam[c + 2] - z;
            let ink = U && ((zones[A] === zones[T[anchor.face]]) || (!['forearm', 'upper arm', 'thigh', 'calf'].includes(zones[T[anchor.face]]))) && r >= S[0] - maxD && l <= S[0] + maxD && t <= S[1] + maxD && d >= S[1] - maxD && nor[a] * surf.n[0] + nor[a + 1] * surf.n[1] + nor[a + 2] * surf.n[2] > .08;
            let bi = state.form ? len * 5 : 0;
            let sy = data[bi + a + 1] * .01, du = data[bi + b + 1] * .01 - sy, dv = data[bi + c + 1] * .01 - sy;
            let sx = data[bi + a] * .01, dx1 = data[bi + b] * .01 - sx, dx2 = data[bi + c] * .01 - sx;
            let sz = data[bi + a + 2] * .01, dz1 = data[bi + b + 2] * .01 - sz, dz2 = data[bi + c + 2] * .01 - sz;
            for (let yy = t; yy <= d; yy++) {
                let p = yy * w + l, u = (l - x) * u1 + (yy - y) * u2, v = (l - x) * v1 + (yy - y) * v2;
                for (let xx = l; xx <= r; xx++, p++, u += u1, v += v1) {
                    if (u < -.00001 || v < -.00001 || u + v > 1.00001)
                        continue;
                    let zz = z + u * dz + v * ez;
                    if (zbuf[p] >= zz)
                        continue;
                    zbuf[p] = zz;
                    idbuf[p] = i;
                    let f = m + u * dm + v * em, alpha = 0, idx = 0;
                    let y0 = sy + u * du + v * dv, x0 = abs(sx + u * dx1 + v * dx2);
                    const cloth = garment(x0, y0, sz + dz1 * u + dz2 * v, state.form);
                    if (cloth && state.form && y0 > 119) {
                        // Smooth matte shading across each moulded cup.
                        const dx = (x0 - 9.6) / 7.35;
                        const dy = (y0 - 128.35 - 1.45 * dx) / 6;
                        f = .96 + .26 * dy - .24 * (dx*dx + dy*dy) + .13 * f;
                    }
                    const cv = cloth === 2 ? 59 : 36;
                    const cr = cloth === 3 ? 201 : cloth ? cv : color[0];
                    const cg = cloth === 3 ? 131 : cloth ? cv : color[1];
                    const cb = cloth === 3 ? 63 : cloth ? cv + 2 : color[2];
                    if (ink && !cloth) {
                        let dx = (xx - S[0]) / scale, dy = (S[1] - yy) / scale, dz = zz - S[2];
                        let off = dx * N[0] + dy * N[1] + dz * N[2];
                        if (abs(off) < depth) {
                            let lx = dx * U[0] + dy * U[1] + dz * U[2], ly = dx * V[0] + dy * V[1] + dz * V[2];
                            // Estimate local arc length on rounded limbs from the chord and depth.
                            let bend = 1 + Math.min(.53, .67 * off * off / (lx * lx + ly * ly + .06));
                            let tx = (lx * bend / state.w + .5) * art.width, ty = (.5 - ly * bend / state.h) * art.height;
                            if (tx >= 0 && tx < art.width && ty >= 0 && ty < art.height) {
                                idx = ((ty | 0) * art.width + (tx | 0)) * 4;
                                alpha = art.data[idx + 3] / 268;
                            }
                        }
                    }
                    let j = 4 * p, bounce = max(0, f - 1) * 55;
                    px[j] = (cr * f + bounce) * (1 - alpha) + (alpha ? alpha * art.data[idx] * f : 0);
                    px[j + 1] = (cg * f + bounce) * (1 - alpha) + (alpha ? alpha * art.data[idx + 1] * f : 0);
                    px[j + 2] = (cb * f + bounce) * (1 - alpha) + (alpha ? alpha * art.data[idx + 2] * f : 0);
                    px[j + 3] = 255;
                }
            }
        }
        ctx.putImageData(buf, 0, 0);
        dirty = false;
    }
    function draw() { if (!frame)
        frame = requestAnimationFrame(() => { frame = 0; render(true); }); clearTimeout(quality); quality = setTimeout(() => render(), 130); }
    function pick(x, y) {
        if (dirty)
            render(true);
        let px = clamp(Math.round(x * w), 0, w - 1), py = clamp(Math.round(y * h), 0, h - 1), i = idbuf[py * w + px];
        if (i < 0)
            return null;
        let a = T[i] * 3, b = T[i + 1] * 3, c = T[i + 2] * 3;
        let x0 = cam[a], y0 = cam[a + 1], ux = cam[b] - x0, uy = cam[b + 1] - y0, vx = cam[c] - x0, vy = cam[c + 1] - y0, D = ux * vy - uy * vx;
        let u = ((px - x0) * vy - (py - y0) * vx) / D, v = ((py - y0) * ux - (px - x0) * uy) / D;
        const hit = { face: i, weights: [1 - u - v, u, v] };
        return covered(hit) ? 'covered' : hit;
    }
    const pause = () => { cancelAnimationFrame(anim); auto = false; canvas.dispatchEvent(new Event('stopspin')); };
    function tween(goal, ms = 430) {
        pause();
        let from = { ...view }, start = performance.now();
        goal = { ...view, ...goal };
        goal.a = from.a + Math.atan2(sin(goal.a - from.a), cos(goal.a - from.a));
        function update(t) {
            let f = noMotion.matches ? 1 : 1 - (1 - clamp((t - start) / ms, 0, 1)) ** 3;
            for (let z in goal)
                view[z] = from[z] * (1 - f) + goal[z] * f;
            render(f < 1);
            if (f < 1)
                anim = requestAnimationFrame(update);
        }
        anim = requestAnimationFrame(update);
    }
    function focus(now = false) {
        if (!anchor)
            return;
        if (!w || !base)
            render();
        let { p, n } = surface(anchor), a = Math.atan2(n[0], n[2]), b = clamp(Math.asin(clamp(n[1], -1, 1)), -.8, .8);
        // A slight front angle keeps the near arm out of side placements.
        const area = locationOf(anchor).area;
        if (area.endsWith('ribs') || area === 'hip') {
            a = (p[0] > 0 ? 1 : -1) * (area === 'hip' ? .66 : area === 'upper ribs' ? 1.13 : 1.02);
            b = 0;
        }
        let r = [cos(a), 0, -sin(a)], u = cross([sin(a) * cos(b), sin(b), cos(a) * cos(b)], r);
        let k = clamp(min(w, h) / (base * max(19, max(state.w, state.h) * 2.2)), 1.15, 8);
        let end = { a, b, k, x: -dot(p, r) * base * k / w, y: dot(p, u) * base * k / h };
        if (now) {
            pause();
            view = end;
            draw();
        }
        else
            tween(end);
    }
    function choose(a, fly = true) {
        if (!a || a === 'covered' || covered(a)) {
            notify(null, a ? 'Choose an uncovered area' : 'Tap anywhere on the body');
            return;
        }
        draft = anchor;
        anchor = a;
        draw();
        notify(placement(a));
        if (fly)
            focus();
    }
    function preset(code, fly = true) {
        let [side, zone, aspect] = code.split(':'), sg = side === 'l' ? 1 : -1;
        const target = landmarks(state.form)[zone];
        if (target) {
            // Pick the closest visible face of the intended body surface.
            const [tx, ty, tz, lateral, forward] = target;
            const offset = state.form ? len * 5 : 0;
            let best = Infinity, face = -1;
            for (let i = 0; i < T.length; i += 3) {
                const j = T[i], at = offset + 3 * j;
                if (fabric[j]) continue;
                const x = data[at] * .01 * sg, y = data[at+1] * .01, z = data[at+2] * .01;
                if ((tx === 0 ? x !== 0 : x <= 0) || abs(y - ty) > 4.5 || abs(x - tx) > 4.5) continue;
                const facing = nor[3*j] * sg * lateral + nor[3*j+2] * forward;
                if (facing < .24) continue;
                const cost = (x-tx)**2 + ((y-ty)*1.6)**2 + ((z-tz)*.75)**2 + 18*(1-facing);
                if (cost < best) { best = cost; face = i; }
            }
            if (face < 0) return notify(null, 'Choose an uncovered spot on the model');
            choose({face, weights:[1,0,0], landmark:zone, side:tx === 0 ? 'c' : side}, fly);
            return;
        }
        let q = ({ forearm: [31, 99, 1], shoulder: [20, 141, 7], calf: [13, 32, -3], chest: [8, 132, 13], back: [7, 133, -10], thigh: [12, 65, 11], torso: [7, 110, 12], 'upper arm': [24, 128, 6], wrist: [32, 85, 7], shin: [13, 32, 5], 'lower back': [7, 110, -8] })[zone];
        const centre = side === 'c' && ['back', 'lower back', 'torso', 'chest'].includes(zone);
        const offset = state.form ? len * 5 : 0;
        if (centre) {
            q[0] = 0;
            if (state.form && zone === 'chest') q[1] = 139;
        }
        if (zone === 'chest' && state.form) q[1] = 139;
        let b = -Infinity, index = 0, flip = zone === 'calf' || zone === 'back' || zone === 'lower back' || aspect === 'outer' ? -1 : 1;
        for (let i = 0; i < T.length; i += 3) {
            let j = T[i], x = pos[j * 3] * sg, y = pos[j * 3 + 1] * 176 / state.height + 88, z = pos[j * 3 + 2], zn = zones[j];
            if (fabric[j] || (!centre && x < 0))
                continue;
            // Anchor directly on the mesh's symmetry seam, on the requested face.
            if (centre && (data[offset + j * 3] !== 0 || nor[j * 3 + 2] * flip <= 0))
                continue;
            let v = -((x - q[0]) ** 2);
            v -= ((y - q[1]) * 1.35) ** 2;
            v -= ((z - q[2]) * .64) ** 2;
            v += nor[j * 3 + 2] * flip * 86;
            let target = ({ back: 'chest', wrist: 'forearm', shin: 'calf', 'lower back': 'torso' })[zone] || zone;
            if (zn !== target)
                continue;
            if (zone === 'wrist' && y >= 89)
                continue;
            if (zone === 'forearm' && y <= 89)
                continue;
            if (state.form && zone === 'chest' && y < 136)
                continue;
            if (zone === 'forearm' || zone === 'wrist')
                v += 140 * flip * nor[j * 3 + 2];
            if (v > b) {
                b = v;
                index = i;
            }
        }
        if (!Number.isFinite(b)) {
            notify(null, 'Please tap the model to place here');
            return;
        }
        choose({ face: index, weights: [1, 0, 0], standard:zone }, fly);
    }
    const reset = () => tween({ x: 0, y: 0, k: 1, a: 0, b: 0 });
    function spin() { if (auto) {
        pause();
        render();
        return;
    } pause(); auto = true; let last = performance.now(); function step(t) { if (!auto)
        return; view.a += min(t - last, 60) * .00055; last = t; track(); render(true); anim = requestAnimationFrame(step); } anim = requestAnimationFrame(step); }
    function zoom(r, x = .5, y = .5) { pause(); let k = clamp(view.k * r, .65, 9); view.x = (view.x + .5 - x) * k / view.k + x - .5; view.y = (view.y + .5 - y) * k / view.k + y - .5; view.k = k; draw(); }
    function manual(v) { pause(); view.a += v; track(); draw(); }
    function track() { if (view.k > 1.5 && anchor) {
        let p = surface(anchor).p;
        view.x = -dot(p, [cos(view.a), 0, -sin(view.a)]) * scale / w;
        view.y = dot(p, [-sin(view.a) * sin(view.b), cos(view.b), -cos(view.a) * sin(view.b)]) * scale / h;
    } }
    // The camera stays put during a drag. Only the surface anchor changes.
    // Use the z-buffer to avoid grabbing a design on the far side of the body.
    function projected() {
        if (!anchor || !art || !w || !h || !zbuf) return null;
        const {p,n} = surface(anchor);
        if (dot(n,front) < .08) return null;
        const [u,v,z] = axis(p);
        const x = .5 + view.x + u * scale / w, y = .5 + view.y - v * scale / h;
        if (x < 0 || x >= 1 || y < 0 || y >= 1) return null;
        if (abs(zbuf[Math.round(y*(h-1))*w+Math.round(x*(w-1))] - z) > 1.8) return null;
        return [x,y];
    }
    function grip(q) {
        const center = projected();
        if (!center) return null;
        const dx = q[0]-center[0], dy = q[1]-center[1], angle=state.angle*PI/180;
        const x = dx*w*cos(angle)+dy*h*sin(angle), y=dy*h*cos(angle)-dx*w*sin(angle);
        const padding = w / Math.max(1,canvas.clientWidth) * 7;
        if (abs(x) > max(2*padding,state.w*scale*.5+padding) ||
            abs(y) > max(2*padding,state.h*scale*.5+padding)) return null;
        return {origin:anchor, dx, dy, changed:false, blocked:false};
    }
    function moveArt(grab, q) {
        const x = q[0]-grab.dx, y = q[1]-grab.dy;
        const hit = x>=0 && x<1 && y>=0 && y<1 ? pick(x,y) : null;
        // Reject a jump from a limb to a surface well behind or in front of it.
        if (!hit || hit==='covered' || abs(dot(sub(surface(hit).p,surface(anchor).p),front)) > 6) {
            grab.blocked = true;
            return;
        }
        grab.blocked = false;
        grab.changed = true;
        anchor = hit;
        draw();
    }
    function commit(grab) {
        if (!grab) return;
        if (grab.changed) {
            draft = grab.origin;
            notify(placement(anchor));
        }
        if (grab.blocked) notify(null,'Keep the tattoo on exposed skin');
    }
    function nudge(dx,dy) {
        pause();
        const center = projected();
        if (!center) { focus(); notify(null,'Centred on the tattoo · try again'); return; }
        const grab = {origin:anchor,dx:0,dy:0};
        moveArt(grab,[center[0]+dx*max(1.1,.3*scale)/w, center[1]+dy*max(1.1,.3*scale)/h]);
        commit(grab);
    }
    let pointers = new Map(), moved = false, beg, pan = false, grab = null, pinching = false;
    const xy = e => { let r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
    canvas.onpointerdown = e => {
        pause();
        canvas.setPointerCapture(e.pointerId);
        const q = xy(e);
        pointers.set(e.pointerId, q);
        if (pointers.size > 1) {
            if (grab) { anchor=grab.origin; grab=null; draw(); }
            moved = pinching = true;
            return;
        }
        moved = pinching = false;
        beg = q;
        pan = e.button !== 0 || e.shiftKey;
        grab = pan ? null : grip(q);
        canvas.style.cursor = grab ? 'move' : 'grabbing';
    };
    canvas.onpointermove = e => {
        if (!pointers.has(e.pointerId)) {
            if (!pointers.size && e.pointerType === 'mouse') canvas.style.cursor = grip(xy(e)) ? 'move' : 'grab';
            return;
        }
        let a = pointers.get(e.pointerId), b = xy(e), dx = b[0]-a[0], dy=b[1]-a[1];
        if (!moved && hypot((b[0]-beg[0])*canvas.clientWidth, (b[1]-beg[1])*canvas.clientHeight) < 3) return;
        moved = true;
        pointers.set(e.pointerId,b);
        if (pointers.size > 1) {
            const c = Array.from(pointers.entries()).find(k => k[0] !== e.pointerId)[1];
            const d0 = hypot(a[0]-c[0],a[1]-c[1]), d1=hypot(b[0]-c[0],b[1]-c[1]);
            if (d0>.01) zoom(d1/d0,(c[0]+a[0])/2,(c[1]+a[1])/2);
            view.x+=dx/2; view.y+=dy/2;
        } else if (pinching) return;
        else if (grab) { moveArt(grab,b); return; }
        else if (pan) { view.x+=dx; view.y+=dy; }
        else { view.b=clamp(view.b+dy*2.7,-1.25,1.25); manual(-dx*5); }
        draw();
    };
    canvas.oncontextmenu=e=>e.preventDefault();
    canvas.onpointerup=e=>{
        if (!pointers.delete(e.pointerId) || pointers.size) return;
        if (grab && moved) {
            moveArt(grab,xy(e));
            commit(grab);
        } else if (!moved && !pan && !pinching) {
            if (grab) focus(); else choose(pick(...xy(e)));
        }
        grab=null; pinching=false; canvas.style.cursor='grab'; draw();
    };
    canvas.onpointercancel=canvas.onlostpointercapture=e=>{
        if (!pointers.has(e.pointerId)) return;
        if (grab) anchor=grab.origin;
        pointers.clear(); moved=true; grab=null; pinching=false; canvas.style.cursor='grab'; draw();
    };
    canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(exp(-clamp(e.deltaY, -125, 125) * .0028), ...xy(e)); }, { passive: false });
    canvas.onkeydown = e => {
        const shift = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
        if (e.shiftKey && shift[e.key]) { e.preventDefault(); nudge(...shift[e.key]); return; }
        const f = { ArrowRight:()=>manual(.24), ArrowLeft:()=>manual(-.24), '+':()=>zoom(1.16), '-':()=>zoom(.86), Home:reset }[e.key];
        if (f) {e.preventDefault(); f()}
    };
    let resize = new ResizeObserver(() => { if (state) {
        render();
        if (view.k > 1.5 && anchor)
            focus(true);
    } });
    resize.observe(canvas);
    return {
        set(s) {
            shape(s);
            draw();
            if (view.k > 1.5 && anchor && !covered()) focus(true);
        },
        paint(img) { art = img; draw(); },
        focus, preset, reset, spin, pause, zoom, nudge, turn:manual,
        angle(a) { tween({x:0,y:0,k:1,a,b:0}); },
        place() { return placement(anchor); },
        location() { return locationOf(anchor); },
        covered: () => covered(),
        isSpinning() { return auto; },
        undo() {
            if (!draft) return;
            if (covered(draft)) { notify(null,'Covered area on this body form'); return; }
            [draft,anchor] = [anchor,draft];
            notify(placement(anchor)); focus();
        },
        snapshot() { pause(); render(); return canvas.toDataURL(); },
        intro() { if (!noMotion.matches) { view.a=.64; tween({a:0},1250); } }
    };
}
