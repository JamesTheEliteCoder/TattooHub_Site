const motifs = [
    ['Moth', 'Blackwork', '<path d="M50 40 Q20 10 5 24 Q1 48 32 53 Q7 69 27 86 Q42 80 50 57 Q58 80 73 86 Q93 69 68 53 Q99 48 95 24 Q80 10 50 40Z"/><path fill="currentColor" d="M50 34 Q42 44 50 73 Q58 44 50 34M43 49 Q10 25 12 31 Q15 47 43 49M57 49 Q90 25 88 31 Q85 47 57 49M42 55 Q22 58 26 77ZM58 55 Q78 58 74 77Z"/><path d="M50 38Q48 24 38 20M50 38Q52 24 62 20M10 42L36 51M90 42L64 51"/>'],
    ['Lotus', 'Ornamental', '<path d="M50 76Q17 56 50 13Q83 56 50 76ZM50 74Q8 72 14 25Q28 29 34 39M50 74Q92 72 86 25Q72 29 66 39M50 75Q12 82 3 52L19 56M50 75Q88 82 97 52L81 56M50 74Q33 52 50 30Q67 52 50 74Z"/><path fill="currentColor" d="M49 80L45 86L50 94L55 86L51 80M50 65Q42 52 50 43Q58 52 50 65"/>'],
    ['North star', 'Geometric', '<circle cx="50" cy="50" r="30"/><path d="M50 4L59 41L95 50L59 59L50 96L41 59L5 50L41 41Z M25 25L38 38M62 62L75 75M25 75L38 62M62 38L75 25"/><path fill="currentColor" d="M50 4V50L59 41ZM95 50H50L59 59ZM50 96V50L41 59ZM5 50H50L41 41Z"/>'],
    ['Botanical', 'Fine line', '<path d="M29 94Q46 62 47 42Q49 24 67 10M41 65Q33 32 15 37Q22 59 41 65ZM47 44Q29 31 36 14Q46 22 47 44M51 31Q73 4 80 6Q79 29 51 31ZM43 59Q59 28 82 38Q68 58 43 59M36 78Q56 59 73 67Q53 86 36 78M44 58L70 43M40 63L21 43M52 30L77 10"/>'],
    ['Sun', 'Ornamental', '<circle cx="50" cy="50" r="21"/><circle cx="50" cy="50" r="15"/>' + Array.from({ length: 16 }, (_, i) => '<path transform="rotate(' + i * 22.5 + ' 50 50)" d="M47 26L50 ' + (i % 2 ? 13 : 4) + 'L53 26Z" fill="currentColor"/>').join('')],
    ['444', 'Lettering', '<text x="50" y="63" font-family="Georgia,serif" text-anchor="middle" font-size="44" font-weight="bold" fill="currentColor" stroke="none">444</text><path d="M33 74H67M45 24L50 16L55 24L50 32Z"/>']
];
motifs.push(['Cat', 'Fine line', '<path d="M31 36L27 16L42 26Q51 23 57 26L71 14L68 37C66 58 37 58 31 36ZM38 37L43 39M61 37L56 39M48 43L50 45L52 43M36 42L19 40M36 45L20 48M64 42L81 40M64 45L80 48M38 50C4 89 51 97 61 76Q68 69 56 63M58 50Q69 55 70 71C71 90 37 95 22 77M44 87C94 100 89 68 81 66C72 65 80 76 75 81"/>'], ['Crescent', 'Blackwork', '<path fill="currentColor" d="M68 9Q10 51 72 91C-4 89-6 9 68 9Z"/><path d="M70 25L74 45L91 50L74 54L70 73L66 54L48 50L66 45Z"/><path d="M54 21V33M48 27H60M46 69V80M40 75H52"/>'], ['Peony', 'Ornamental', '<path d="M50 40Q29 16 50 7Q71 16 50 40ZM40 50Q16 29 7 50Q16 71 40 50ZM60 50Q84 29 93 50Q84 71 60 50ZM50 60Q29 84 50 93Q71 84 50 60ZM43 43Q42 12 18 18Q12 42 43 43ZM57 43Q58 12 82 18Q88 42 57 43ZM43 57Q42 88 18 82Q12 58 43 57ZM57 57Q58 88 82 82Q88 58 57 57Z"/><circle cx="50" cy="50" r="9"/><circle cx="50" cy="50" r="4" fill="currentColor"/>']);
const svgArt = i => '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100" fill="none" color="#121112" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' + motifs[i][2] + '</svg>';
const baseBody = { form: 0, height: 176, frame: 50, muscle: 62, fullness: 50, chest: 50, arms: 50, waist: 50, hips: 50, tone: '#B77B55' };
let s = { ...baseBody, w: 4.5, h: 3.5, angle: 0 }, step = 0, viewer, tipTimer, artIndex = 0, artName = 'Moth', uploadImg, ink = 'Black & grey', customName, textFace = '', rev = 0, sourcePiece = null, lastPos, historyY = 0, opened = false;
function feedback(t) { clearTimeout(tipTimer); $('#tip').textContent = t; tipTimer = setTimeout(() => $('#tip').textContent = '', 2600); }
function onPlace(label, msg) {
    if (!label)
        return feedback(msg);
    syncPlacement(label);
    $('#undo').disabled = !lastPos;
    lastPos = label;
    if (step === 2 || opened)
        feedback($('#where').textContent);
}
function syncPlacement(label) {
    $('#where').textContent = label[0].toUpperCase() + label.slice(1);
    const {area,side} = viewer.location();
    $('#area').value = area;
    if (!$('#area').value) $('#area').value = '';
    const forced = centralOnly.includes(area);
    $('#side').disabled = forced;
    centreOption.disabled = !canCentre(area) && side !== 'c';
    $('#side').value = side;
    if (side !== 'c') lastSide = side;
    $('#surface').hidden = area !== 'forearm';
    active('[data-surface]', 'surface', label.includes('inner') ? 'inner' : label.includes('outer') ? 'outer' : '');
}
function rebuild() {
    viewer.set(s);
    if (viewer.place()) syncPlacement(viewer.place());
}
function active(list, data, value) { $$(list).forEach(b => { let flag = b.dataset[data] === String(value); b.classList.toggle('on', flag); b.setAttribute('aria-pressed', flag); }); }
const types = [['height', 'Height', 145, 205, 'cm'], ['frame', 'Build', 0, 100, ''], ['muscle', 'Muscularity', 0, 100, ''], ['fullness', 'Body fullness', 0, 100, ''], ['arms', 'Arm size', 0, 100, ''], ['chest', 'Chest', 0, 100, ''], ['waist', 'Waist', 0, 100, ''], ['hips', 'Hips', 0, 100, ''], ['w', 'Width', 1, 28, 'cm'], ['h', 'Height', 1, 32, 'cm'], ['angle', 'Rotation', -180, 180, '°']];
types.forEach(([key, name, min, max, unit], i) => {
    let div = document.createElement('div'), st = i === 8 || i === 9 ? .5 : 1;
    div.className = 'range';
    div.innerHTML = '<div class="row"><label for="r-' + key + '">' + name + '</label><output for="r-' + key + '">' + (i > 7 ? '<input type="number" aria-label="Tattoo ' + name + '" min="' + min + '" max="' + max + '" step="' + st + '">' : '<span></span>') + ' ' + unit + '</output></div><input type="range" min="' + min + '" max="' + max + '" step="' + st + '" id="r-' + key + '">';
    $(i < 4 ? '#sliders' : i < 8 ? '#proportions' : '#artAdjust').append(div);
    let r = div.querySelector('input[type=range]'), n = div.querySelector('input[type=number]');
    r.oninput = () => { s[key] = Number(r.value); sync(); if (i < 8)
        rebuild();
    else
        viewer.paint(artPixels); };
    if (n)
        n.onchange = () => { if (n.value === '')
            n.value = s[key]; r.value = n.value; r.oninput(); };
});
const tones = ['#F0C9A6', '#DFA476', '#B77B55', '#925A3D', '#71422F', '#502D22'];
tones.forEach((t, i) => { let b = document.createElement('button'); b.style.background = t; b.dataset.tone = t; b.ariaLabel = 'Skin tone ' + (i + 1); b.onclick = () => { s.tone = t; sync(); rebuild(); }; $('#tones').append(b); });
const presets = { Lean: [32, 46, 22], Balanced: [50, 62, 50], Athletic: [66, 94, 32], Fuller: [61, 48, 88] };
for (let [name, vals] of Object.entries(presets)) {
    let b = document.createElement('button');
    b.textContent = name;
    b.dataset.body = name;
    b.onclick = () => { [s.frame, s.muscle, s.fullness] = vals; sync(); rebuild(); };
    $('#presets').append(b);
}
function sync() {
    types.forEach(([k]) => { let elem = $('#r-' + k), v = s[k]; elem.value = v; elem.style.setProperty('--pct', (v - elem.min) / (elem.max - elem.min) * 100 + '%'); let n = elem.parentElement.querySelector('output').firstElementChild; if (n.tagName === 'INPUT')
        n.value = v;
    else
        n.textContent = v; });
    active('[data-tone]', 'tone', s.tone);
    active('[data-form]', 'form', s.form);
    active('[data-body]', 'body', Object.keys(presets).find(k => presets[k].join() === [s.frame, s.muscle, s.fullness].join()));
}
function changeBody(form, reset = false) {
    const previous = viewer.location();
    if (reset) Object.assign(s,baseBody);
    s.form = form;
    buildAreaOptions();
    sync();
    viewer.set(s);
    // Keep the existing mark if it still fits. When switching to shorts, the
    // upper thigh is the nearest available preset for a now-covered hip.
    if (viewer.covered()) {
        const side = previous.side === 'c' ? lastSide : previous.side;
        if (form) {
            viewer.preset(side + ':above breast', false);
            feedback('Covered area · Moved above the cup');
        } else {
            viewer.preset(side + ':thigh', false);
            feedback('Covered by shorts · Moved to thigh');
        }
    } else syncPlacement(viewer.place());
    if (reset) viewer.reset();
}
$$('[data-form]').forEach(b => b.onclick = () => changeBody(+b.dataset.form));
$('#resetBody').onclick = () => changeBody(0,true);
$('#more').ontoggle = () => { if ($('#more').open)
    $('#panel').scrollTop = $('#panel').scrollHeight; };
let artPixels;
function paintArt(img, removeWhite) {
    let c = document.createElement('canvas'), k = 640 / Math.max(img.naturalWidth, img.naturalHeight);
    c.width = Math.max(1, Math.round(img.naturalWidth * k));
    c.height = Math.max(1, Math.round(img.naturalHeight * k));
    let a = c.getContext('2d');
    a.drawImage(img, 0, 0, c.width, c.height);
    artPixels = a.getImageData(0, 0, c.width, c.height);
    if (removeWhite) {
        let v = artPixels.data;
        for (let j = 0; j < v.length; j += 4) {
            v[j + 3] *= Math.max(0, Math.min(1, (248 - Math.min(v[j], v[j + 1], v[j + 2])) / 80));
        }
    }
    // Trim transparent margins so dimensions follow the artwork.
    let data = artPixels.data, left = c.width, top = c.height, right = -1, bottom = -1;
    for (let y = 0; y < c.height; y++)
        for (let x = 0; x < c.width; x++)
            if (data[(y * c.width + x) * 4 + 3] > 28) {
                left = Math.min(left, x);
                top = Math.min(top, y);
                right = Math.max(right, x);
                bottom = Math.max(bottom, y);
            }
    if (right >= left && bottom >= top) {
        a.putImageData(artPixels, 0, 0);
        artPixels = a.getImageData(left, top, right - left + 1, bottom - top + 1);
    }
    else {
        artPixels = a.getImageData(0, 0, c.width, c.height);
        feedback('Check your image background');
    }
    viewer.paint(artPixels);
}
function chooseDesign(i) {
    let version = ++rev;
    artIndex = i;
    artName = motifs[i][0];
    active('[data-flash]', 'flash', i);
    $('#style').value = motifs[i][1];
    $('#bgOption').hidden = $('#fileline').hidden = true;
    let img = new Image();
    img.onload = () => { if (rev === version)
        paintArt(img, false); };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgArt(i));
    if (uploadImg || s.w === 4.5 || s.w === 6 || s.w === 5 || customName) {
        s.w = i === 0 ? 4.5 : 5;
        s.h = [3.5, 4.5, 5, 7, 5, 3.5, 7, 5, 5][i];
        sync();
    }
    uploadImg = null;
    customName = '';
    $('#word').value = '';
    $('#upload').value = '';
}
motifs.forEach((m, i) => { let b = document.createElement('button'); b.dataset.flash = i; b.innerHTML = svgArt(i) + m[0]; b.onclick = () => { chooseDesign(i); viewer.focus(); }; $('#flash').append(b); });
$('#upLabel').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    $('#upload').click();
} };
$('#upload').onchange = async (e) => {
    let f = e.target.files[0];
    if (!f)
        return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(f.type) || f.size > 10485760) {
        feedback('Choose a PNG, JPG or WebP up to 10 MB');
        e.target.value = '';
        return;
    }
    let v = ++rev, url = URL.createObjectURL(f), image = new Image();
    try {
        image.src = url;
        await image.decode();
        if (v !== rev)
            return;
        uploadImg = image;
        customName = '';
        $('#word').value = '';
        sourcePiece = null;
        $('#style').value = 'Help me choose';
        artIndex = -1;
        artName = 'My reference';
        $('#fileline span').textContent = f.name;
        $('#fileline').hidden = $('#bgOption').hidden = false;
        active('[data-flash]', 'flash', -1);
        s.w = Math.max(1, Math.round(10 * Math.min(1, image.width / image.height)) / 2);
        s.h = Math.max(1, Math.round(10 * Math.min(1, image.height / image.width)) / 2);
        sync();
        paintArt(image, $('#bg').checked);
        viewer.focus();
        feedback('Reference added on this device');
    }
    catch {
        feedback('Unable to read this image. Try a different file.');
    }
    finally {
        URL.revokeObjectURL(url);
    }
};
$('#bg').onchange = e => { if (uploadImg)
    paintArt(uploadImg, e.target.checked); };
$('#remove').onclick = () => chooseDesign(0);
$$('[data-ink]').forEach(b => b.onclick = () => { ink = b.dataset.ink; active('[data-ink]', 'ink', ink); });
const centreOption = new Option('Centre', 'c');
$('#side').add(centreOption);
let lastSide = 'l';
const centralOnly = ['front neck','nape','neck base','sternum','upper spine','spine','lower spine'];
function buildAreaOptions() {
    const groups = [
        ['Arms', [['forearm','Forearm'],['wrist','Wrist'],['upper arm','Upper arm'],['shoulder','Shoulder']]],
        ['Neck', [['front neck','Front of neck'],['side neck','Side of neck'],['nape','Nape of neck'],['neck base','Base of neck']]],
        ['Chest & abdomen', [
            ['chest',s.form ? 'Upper chest' : 'Chest'],
            ...(s.form ? [['above breast','Above breast']] : []),
            ['sternum',s.form ? 'Between breasts' : 'Sternum'],['torso','Abdomen']
        ]],
        ['Ribcage', [['upper ribs','Upper ribcage'],['middle ribs','Mid ribcage'],['lower ribs','Lower ribcage']]],
        ['Back & spine', [['back','Upper back'],['lower back','Lower back'],['upper spine','Upper spine'],['spine','Mid spine'],['lower spine','Lower spine']]],
        ...(s.form ? [['Hips & glutes', [['hip','Hip'],['buttock','Buttock']]]] : []),
        ['Legs', [['thigh','Thigh'],['calf','Calf'],['shin','Shin']]]
    ];
    const custom = new Option('Custom spot','');
    custom.disabled = true;
    $('#area').replaceChildren(custom);
    for (const [group,entries] of groups) {
        const optgroup = document.createElement('optgroup');
        optgroup.label = group;
        for (const [id,name] of entries) optgroup.append(new Option(name,id));
        $('#area').append(optgroup);
    }
}
buildAreaOptions();
function canCentre(area) {
    return centralOnly.includes(area) || ['back','lower back','torso','chest'].includes(area);
}
function setPlace() {
    const area = $('#area').value || 'forearm';
    let side = $('#side').value;
    if (centralOnly.includes(area)) side = 'c';
    else if (side === 'c' && !canCentre(area)) side = lastSide;
    const outer = area === 'forearm' && $('#where').textContent.includes('outer');
    viewer.preset(side + ':' + area + ':' + (outer ? 'outer' : 'inner'));
}
$('#side').onchange = $('#area').onchange = setPlace;
$$('[data-nudge]').forEach(b => b.onclick=()=>viewer.nudge(...b.dataset.nudge.split(',').map(Number)));
function setStep(n) {
    step = n;
    active('[data-step]', 'step', step);
    $$('[data-screen]').forEach(el => el.hidden = +el.dataset.screen !== step);
    $('#next span').textContent = ['Choose a design', 'Adjust placement', 'Review quote'][n];
    $('#prev').hidden = !n;
    $('#panel').scrollTop = 0;
    $('#tip').textContent = '';
    if (n === 0)
        viewer.reset();
    else
        viewer.focus();
}
$$('[data-step]').forEach(b => b.onclick = () => setStep(+b.dataset.step));
$('#next').onclick = () => step === 2 ? quote('Tattoo', true) : setStep(step + 1);
$('#prev').onclick = () => setStep(step - 1);
$$('[data-face]').forEach(b => b.onclick = () => viewer.angle(+b.dataset.face));
$('#left').onclick = () => viewer.turn(.36);
$('#right').onclick = () => viewer.turn(-.36);
$('#undo').onclick = () => viewer.undo();
$('#viewAll').onclick = $('#resetCam').onclick = () => viewer.reset();
$('#goMark').onclick = $('#focus').onclick = () => viewer.focus();
$('#zin').onclick = () => viewer.zoom(1.27);
$('#zout').onclick = () => viewer.zoom(1 / 1.27);
$('#body').addEventListener('stopspin', () => { $('#play').classList.remove('on'); $('#play').setAttribute('aria-pressed', 'false'); });
$('#play').onclick = () => { if (viewer.isSpinning()) {
    viewer.pause();
}
else {
    viewer.spin();
    $('#play').classList.add('on');
    $('#play').setAttribute('aria-pressed', 'true');
} };
$('#clearAngle').onclick = () => { s.angle = 0; sync(); viewer.paint(artPixels); };
$$('[data-surface]').forEach(b => b.onclick = () => viewer.preset(($('#side').value || 'l') + ':forearm:' + b.dataset.surface));
[0, 1, 2, 3, 6, 7].forEach(i => {
    const a = document.createElement('a');
    a.href = '#designer';
    a.innerHTML = svgArt(i) + '<span>' + motifs[i][0] + '</span>';
    a.onclick = () => { startArt = i; };
    $('#samples').append(a);
});
$('#ownArt').onclick = () => { startArt = -2; };
$('#word').onkeydown = e => { if (e.key === 'Enter')
    $('#addText').click(); };
$('#word').oninput = e => e.target.setCustomValidity('');
$('#fontStyle').onchange = () => { if (customName && $('#word').value.trim())
    $('#addText').click(); };
$('#addText').onclick = () => {
    const word = $('#word').value.trim();
    if (!word) {
        $('#word').setCustomValidity('Enter some lettering first.');
        $('#word').reportValidity();
        return;
    }
    const face = { script: 'italic 128px "Segoe Script","Brush Script MT",Georgia,serif', serif: '128px Georgia,serif', block: '128px Anton,Impact,sans-serif' }[$('#fontStyle').value];
    const cv = document.createElement('canvas'), ctx = cv.getContext('2d');
    ctx.font = face;
    cv.width = Math.ceil(ctx.measureText(word).width) + 96;
    cv.height = 275;
    ctx.font = face;
    ctx.fillStyle = '#111';
    ctx.fillText(word, 42, 179);
    cv.naturalWidth = cv.width;
    cv.naturalHeight = cv.height;
    ++rev;
    uploadImg = null;
    customName = word;
    textFace = $('#fontStyle').selectedOptions[0].textContent.toLowerCase();
    artIndex = -2;
    artName = 'Lettering';
    $('#style').value = 'Lettering';
    $('#upload').value = '';
    $('#bgOption').hidden = $('#fileline').hidden = true;
    active('[data-flash]', 'flash', -2);
    paintArt(cv, false);
    s.w = Math.min(15, Math.max(4, Math.round(artPixels.width / artPixels.height * 2)));
    s.h = Math.max(1, Math.round(2 * s.w * artPixels.height / artPixels.width) / 2);
    sync();
    viewer.focus();
    feedback('Lettering applied');
};
let geometryTask;
function geometry() {
    if (window.TATTOO_MESH)
        return Promise.resolve(window.TATTOO_MESH);
    if (!geometryTask)
        geometryTask = new Promise((resolve, reject) => {
            let script = document.createElement('script');
            script.src = 'assets/body.js';
            script.onload = () => window.TATTOO_MESH ? resolve(window.TATTOO_MESH) : reject(Error('Missing mesh'));
            script.onerror = () => reject(Error('Unavailable model'));
            document.head.append(script);
        });
    return geometryTask;
}
async function route() {
    const going = location.hash === '#designer';
    if (going && !opened)
        historyY = window.scrollY;
    document.body.classList.toggle('inStudio', going);
    $('#studio').hidden = !going;
    $('#home').hidden = going;
    closeNav();
    if (going) {
        opened = true;
        window.scrollTo({ top: 0, behavior: 'instant' });
        if (!viewer) {
            try {
                const mesh = await geometry();
                if (!opened || viewer)
                    return;
                $('.workspace').hidden = false;
                $('#loading').hidden = true;
                viewer = createViewer($('#body'), mesh, onPlace);
                sync();
                rebuild();
                viewer.preset('l:forearm', false);
                chooseDesign(0);
                setStep(0);
                viewer.intro();
                feedback('Drag to rotate · Tap to place');
            }
            catch (error) {
                viewer = null;
                geometryTask = null;
                $('.workspace').hidden = true;
                $('#loading').hidden = false;
                $('#loading').innerHTML = '<h3>The model could not load.</h3><p>You can still describe your idea, placement and size.</p><button class="primary">Use quick quote</button> <button class="textbtn">Try again</button>';
                $('#loading .primary').onclick = () => quote('Tattoo', false, prefill);
                $('#loading .textbtn').onclick = route;
                return;
            }
        }
        if (prefill) {
            const w = prefill;
            sourcePiece = w[1];
            viewer.preset(w[4], false);
            chooseDesign(samplesForPiece[works.indexOf(w)]);
            $('#style').value = w[5];
            setStep(1);
            prefill = null;
        }
        if (startArt !== -1) {
            sourcePiece = null;
            if (startArt >= 0)
                chooseDesign(startArt);
            setStep(1);
            if (startArt === -2)
                $('#upLabel').scrollIntoView({ block: 'center' });
            startArt = -1;
        }
        $('#exit').focus({ preventScroll: true });
    }
    else if (opened) {
        opened = false;
        viewer?.pause();
        let target = ['#work', '#visit', '#piercings', '#top', '#flashbook'].includes(location.hash) ? $(location.hash) : null;
        if (target)
            target.scrollIntoView({ behavior: 'instant' });
        else
            window.scrollTo({ top: historyY, behavior: 'instant' });
    }
}
$('#exit').onclick = () => { history.replaceState(null, '', location.href.split('#')[0]); route(); };
window.addEventListener('hashchange', route);
route();
