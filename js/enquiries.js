const dialog = $('#enquire'), form = $('#qform');
let reason, using3d = false;
const fields = form.elements;
function localDate() {
    const parts = new Intl.DateTimeFormat('en-ZA', { timeZone: 'Africa/Johannesburg', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
    return ['year', 'month', 'day'].map(k => parts.find(p => p.type === k).value).join('-');
}
const displayDate = value => new Date(value + 'T12:00:00').toLocaleDateString('en-ZA', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
let buffers = {}, acceptedId = null, lastDraft = '', reviewImage;
function service(a) {
    if (reason)
        buffers[reason] = [fields.area.value, fields.idea.value];
    reason = a;
    active('[data-service]', 'service', a);
    let tattoo = a === 'Tattoo';
    $('#quickOptions').hidden = $('#sizeLabel').hidden = !tattoo;
    $('#jewellery').hidden = tattoo;
    [fields.area.value, fields.idea.value] = buffers[a] || ['', ''];
    fields.area.setCustomValidity('');
    fields.area.placeholder = tattoo ? 'e.g. Left inner forearm' : 'e.g. Right nostril, left ear';
    fields.idea.placeholder = tattoo ? 'Describe your design, colours or any changes.' : 'Tell us about jewellery, a special or your placement.';
    $('#ideas').textContent = tattoo ? 'Your idea' : 'Jewellery or questions';
}
fields.area.oninput = () => fields.area.setCustomValidity('');
fields.visitDate.oninput = () => fields.visitDate.setCustomValidity('');
function quote(a, model = false, work = null) {
    closeNav();
    form.reset();
    reason = null;
    buffers = {};
    using3d = model;
    service(a);
    acceptedId = null;
    lastDraft = '';
    reviewImage = null;
    fields.visitDate.setCustomValidity('');
    fields.visitDate.min = localDate();
    $('#booking').open = false;
    $('#compose').hidden = false;
    $('#review').hidden = true;
    $('#basic').hidden = $('#service').hidden = model;
    fields.area.required = !model;
    $('#summary').hidden = !model;
    $('#qtitle').innerHTML = (model ? 'YOUR DESIGN' : 'QUICK QUOTE') + '<span>.</span>';
    dialog.setAttribute('aria-labelledby', 'qtitle');
    if (work) {
        fields.area.value = work[3];
        fields.styleChoice.value = work[5];
        fields.idea.value = 'I like the ' + work[1] + ' piece in your portfolio. I would like something in a similar style.';
    }
    if (a === 'Piercing')
        fields.area.value = piercing === 'Other' ? '' : piercing;
    fields.period.value = 'Any time';
    if (model) {
        viewer.pause();
        $('#summary').textContent = (customName ? '“' + customName + '”' : artName) + ' · ' + $('#style').value + ' · ' + ink + '\n' + $('#where').textContent + ' · ' + ($('#unsure').checked ? 'Size to discuss' : s.w + ' × ' + s.h + ' cm') + ' · ' + s.angle + '°';
        fields.idea.placeholder = 'Any changes, cover-up details or personal requests?';
    }
    dialog.showModal();
    dialog.scrollTop = 0;
}
$$('[data-service]').forEach(b => b.onclick = () => service(b.dataset.service));
$$('[data-quote]').forEach(b => b.onclick = () => {
    quote(b.dataset.quote);
    if (b.hasAttribute('data-special')) {
        fields.area.value = 'To discuss';
        fields.idea.value = 'When is the next Piercing Friday? Which piercings qualify and is jewellery included?';
    }
    if (b.closest('#visit')) {
        $('#booking').open = true;
        fields.visitDate.focus();
    }
});
$('#skip').onclick = () => quote('Tattoo');
function updateReview() {
    $('#copy').innerHTML = 'Copy request ' + icon('forward');
    $('#feedback').textContent = '';
    $('#sendDemo').innerHTML = (acceptedId ? 'Update demo request' : 'Try the studio desk demo') + ' ' + icon('forward');
    const empty = !$('#message').value.trim();
    for (const id of ['copy', 'saveText', 'nativeShare', 'sendDemo'])
        $('#' + id).disabled = empty;
}
$('#message').oninput = updateReview;
form.addEventListener('invalid', e => { if (e.target.closest('#booking'))
    $('#booking').open = true; }, true);
form.onsubmit = e => {
    e.preventDefault();
    let d = Object.fromEntries(new FormData(form));
    let lines = ['Hi Tattoo Hub Braam! Could you quote me for a ' + reason.toLowerCase() + '?', ''];
    if (!using3d && !d.area.trim()) {
        fields.area.setCustomValidity('Tell us where you want it, or enter Unsure.');
        fields.area.reportValidity();
        return;
    }
    if (d.visitDate && d.visitDate < localDate()) {
        $('#booking').open = true;
        fields.visitDate.setCustomValidity('Please select today or a future date.');
        fields.visitDate.reportValidity();
        return;
    }
    if (using3d) {
        const name = customName ? '“' + customName + '” in ' + textFace + ' lettering' : artName;
        lines.push('Design: ' + name + ' (' + $('#style').value + ', ' + ink + ')', 'Placement: ' + $('#where').textContent, $('#unsure').checked ? 'Size: Please recommend a size.' : 'Approx. size: ' + s.w + ' cm wide × ' + s.h + ' cm high', 'Design rotation: ' + s.angle + '°');
        if (sourcePiece)
            lines.push('Studio inspiration: ' + sourcePiece);
    }
    else {
        lines.push('Placement: ' + d.area.trim());
        if (reason === 'Tattoo')
            lines.push('Style: ' + d.styleChoice, 'Ink: ' + d.inkChoice, 'Approx. size: ' + (d.size.trim() || 'Unsure'));
        else
            lines.push('Jewellery: ' + d.jewel);
    }
    if (d.idea.trim())
        lines.push('Notes: ' + d.idea.trim());
    if (d.artist.trim())
        lines.push('Artist preference: ' + d.artist.trim());
    if (d.visitDate)
        lines.push('Preferred date: ' + displayDate(d.visitDate) + ' · ' + d.period);
    if (d.date.trim())
        lines.push('Availability: ' + d.date.trim());
    lines.push('', d.visitDate ? 'Would that date work? Thank you!' : 'Please let me know the next available times. Thank you!');
    let next = lines.join('\n');
    if (lastDraft !== next)
        $('#message').value = next;
    lastDraft = next;
    $('#message').scrollTop = 0;
    $('#compose').hidden = true;
    $('#review').hidden = false;
    $('#download').hidden = !using3d;
    $('#demoNote').textContent = 'Add the message' + (using3d ? ' and placement image' : '') + ' to the demo inbox in this tab. Nothing will be sent.';
    $('#review .hint').textContent = 'Copy your message and paste it into a DM to @tattoohubbraam.' + (using3d ? ' Attach the saved placement image separately.' : '') + ' The studio confirms dates and prices.';
    $('#nativeShare').hidden = !navigator.share;
    updateReview();
    dialog.setAttribute('aria-labelledby', 'rtitle');
    $('#rtitle').focus({ preventScroll: true });
    dialog.scrollTop = 0;
    if (using3d && !reviewImage)
        reviewImage = placementImage().catch(() => null);
};
$('#edit').onclick = () => { $('#compose').hidden = false; $('#review').hidden = true; dialog.setAttribute('aria-labelledby', 'qtitle'); dialog.scrollTop = 0; };
$('#copy').onclick = async () => { let t = $('#message'); let ok = false; try {
    await navigator.clipboard.writeText(t.value);
    ok = true;
}
catch {
    t.select();
    try {
        ok = document.execCommand('copy');
    }
    catch { }
} $('#copy').textContent = ok ? 'Request copied ✓' : 'Text selected · Copy manually'; };
function saveFile(name, data) {
    const url = URL.createObjectURL(data), a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 15000);
}
$('#saveText').onclick = () => saveFile('Tattoo-Hub-Request.txt', new Blob([$('#message').value], { type: 'text/plain;charset=utf-8' }));
$('#nativeShare').onclick = async () => {
    try {
        await navigator.share({ title: 'Tattoo Hub Braam', text: $('#message').value });
    }
    catch (e) {
        if (e.name !== 'AbortError')
            $('#feedback').textContent = 'Please copy your request to share it.';
    }
};
async function placementImage() {
    viewer.focus(true);
    let img = new Image();
    img.src = viewer.snapshot();
    await img.decode();
    let c = document.createElement('canvas');
    c.width = 1080;
    c.height = 1250;
    let g = c.getContext('2d');
    g.fillStyle = '#171616';
    g.fillRect(0, 0, 1080, 1250);
    g.textAlign = 'center';
    let k = Math.min(1060 / img.width, 900 / img.height);
    g.drawImage(img, (c.width - img.width * k) / 2, 100 + (900 - img.height * k) / 2, img.width * k, img.height * k);
    g.fillStyle = '#ff9900';
    g.font = 'bold 28px Arial';
    g.fillText('TATTOO HUB    /    BRAAMFONTEIN', 540, 72);
    g.font = 'bold 42px Arial';
    g.fillStyle = 'white';
    g.fillText($('#where').textContent, 540, 1065);
    g.font = '30px Arial';
    g.fillText(artName + '   ·   ' + ($('#unsure').checked ? 'Size to confirm' : s.w + ' × ' + s.h + ' cm') + '   ·   ' + s.angle + '°', 540, 1125);
    g.fillStyle = '#bdbcbc';
    g.font = '24px Arial';
    g.fillText('Placement reference only. Final fit to be confirmed in studio.', 540, 1195);
    return new Promise(resolve => c.toBlob(resolve, 'image/png'));
}
$('#download').onclick = async () => {
    const img = await reviewImage;
    if (img)
        saveFile('Tattoo-Hub-Placement.png', img);
    else
        $('#feedback').textContent = 'Could not export this image. Please re-open the designer and try again.';
};
