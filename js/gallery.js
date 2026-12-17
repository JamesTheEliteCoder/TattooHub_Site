const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const icon = name => '<svg class="ic" aria-hidden="true"><use href="#' + name + '"/></svg>';
$$('[data-ic]').forEach(i => i.outerHTML = icon(i.dataset.ic));
$('#marquee').innerHTML = ('<div class="ticker">' + ['Fine line', 'Blackwork', 'Piercings', 'Lettering', 'Realism', 'Custom designs', 'Ornamental', 'Flash tattoos'].join(icon('star')) + icon('star') + '</div>').repeat(2);
const works = [
    ['assets/work/healedTiger.png', 'Healed tiger', 'Black & grey', 'Upper arm', 'l:upper arm', 'Blackwork', 'This shot shows the tiger after healing. Try the upper arm with a sample design or upload your own reference.'],
    ['assets/work/script.png', 'Floral script', 'Fine line', 'Forearm', 'l:forearm', 'Lettering', 'A flowing name paired with fine botanical detail. Use the forearm as your starting point.'],
    ['assets/work/lotus.png', 'Lotus', 'Ornamental', 'Thigh', 'r:thigh', 'Ornamental', 'A symmetrical lotus with hanging ornamental details. Try it on the thigh with the lotus sample.'],
    ['assets/work/geometry.png', 'Geometric', 'Black & grey', 'Forearm', 'r:forearm', 'Geometric', 'Bold geometric bands follow the curve of the arm. The artist will need to fit a wraparound piece in person.'],
    ['assets/work/linework.png', 'In bloom', 'Fine line', 'Forearm', 'l:forearm', 'Fine line', 'A single figure and a bouquet in fine lines. Explore the placement with a botanical sample.'],
    ['assets/work/matching.png', 'Matching 444', 'Fine line', 'Forearm', 'r:forearm', 'Lettering', 'Matching number pieces on two forearms. Mention both people in your request for a matching pair.']
];
works.push(['assets/work/cat.png', 'From sketch to skin', 'Fine line', 'Forearm', 'l:forearm', 'Fine line', 'A drawing alongside its outline on skin. Try a cat sketch on your forearm or upload a drawing of your own.'], ['assets/work/lilies.png', 'Lilies', 'Fine line', 'Upper arm', 'r:upper arm', 'Fine line', 'Fine lines and soft shading carry the petals along the arm. Try a botanical sketch in this area.'], ['assets/work/eye.png', 'Watchful eye', 'Black & grey', 'Wrist', 'r:wrist', 'Realism', 'Soft shading around a single eye. Explore a wrist placement with a sample or your own image.'], ['assets/work/flowers.png', 'Flower stem', 'Fine line', 'Forearm', 'r:forearm', 'Fine line', 'A flowering stem follows the length of the arm. Try the botanical sketch to compare different sizes.']);
const samplesForPiece = [0, 3, 1, 2, 3, 5, 6, 3, 4, 3];
let galIndex = 0, visible = works, lightbox = $('#lightbox');
function gallery(filter, expand = false) {
    const all = filter === 'All', more = $('#morePhotos');
    more.hidden = !all;
    more.setAttribute('aria-expanded', String(expand));
    more.innerHTML = (expand ? 'Show fewer pieces' : 'View all ' + works.length + ' pieces') + icon('chev');
    more.onclick = () => gallery('All', !expand);
    visible = works.filter(w => filter === 'All' || filter === w[2]);
    const entries = visible.map((w, i) => '<button class="tile" data-tile="' + i + '"><img loading="lazy" alt="' + w[1] + ' tattoo" src="' + w[0] + '"><strong>' + w[1] + '</strong>' + icon('arrow') + '</button>');
    $('#gallery').innerHTML = entries.slice(0, 6).join('');
    $('.moreGrid').hidden = !expand;
    $('.moreGrid').innerHTML = expand ? entries.slice(6).join('') : '';
    $$('.tile').forEach((b, i) => b.onclick = () => showPiece(i));
    $$('#filters button').forEach(b => { const selected = filter === b.textContent; b.classList.toggle('on', selected); b.setAttribute('aria-pressed', selected); });
}
function showPiece(i) {
    galIndex = (i + visible.length) % visible.length;
    $$('.navgal button').forEach(b => b.hidden = visible.length <= 1);
    let w = visible[galIndex];
    let pic = $('#lightbox img');
    pic.src = w[0];
    pic.alt = w[1] + ' tattoo';
    $('.ldetail h3').textContent = w[1];
    $('.ldetail p').textContent = w[6];
    $('.ldetail .eyebrow').textContent = w[2] + ' / ' + w[3];
    if (!lightbox.open)
        lightbox.showModal();
}
['All', 'Fine line', 'Black & grey', 'Ornamental'].forEach(f => { let b = document.createElement('button'); b.textContent = f; b.onclick = () => gallery(f); $('#filters').append(b); });
gallery('All');
$$('.navgal button').forEach((b, i) => b.onclick = () => showPiece(galIndex + (i ? 1 : -1)));
lightbox.onkeydown = e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
    showPiece(galIndex + (e.key === 'ArrowRight' ? 1 : -1)); };
let prefill = null, startArt = -1;
$('.ldetail .primary').onclick = () => { prefill = visible[galIndex]; lightbox.close(); };
$('#galleryQuote').onclick = () => { let w = visible[galIndex]; lightbox.close(); quote('Tattoo', false, w); };
$$('dialog').forEach(d => { d.querySelector('.close').onclick = () => d.close(); d.onclick = e => { let r = d.getBoundingClientRect(); if (e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom))
    d.close(); }; });
$('#menu').onclick = () => $('#menu').setAttribute('aria-expanded', $('#links').classList.toggle('show'));
function closeNav() { $('#links').classList.remove('show'); $('#menu').setAttribute('aria-expanded', 'false'); }
$$('nav a').forEach(a => a.onclick = closeNav);
document.addEventListener('keydown', e => { if (e.key === 'Escape') {
    closeNav();
    if (!document.querySelector('dialog[open]') && !$('#studio').hidden)
        $('#exit').click();
} });
const piercings = ['Lobe', 'Helix', 'Conch', 'Tragus', 'Nostril', 'Septum', 'Other'];
let piercing = 'Lobe';
function selectPiercing(place) {
    piercing = place;
    $$('[data-spot]').forEach(b => {
        const selected = b.dataset.spot === place;
        b.classList.toggle('on', selected);
        b.setAttribute('aria-pressed', selected);
    });
    $('#spotStatus').textContent = piercings.indexOf(place) < 4 ? place + ' selected' : place === 'Other' ? 'Describe your placement' : place + ' selected';
}
for (const kind of piercings) {
    let b = document.createElement('button');
    b.textContent = kind;
    b.dataset.spot = kind;
    $('#pierceTypes').append(b);
}
$$('[data-spot]').forEach(b => b.onclick = () => selectPiercing(b.dataset.spot));
selectPiercing(piercing);
document.addEventListener('click', event => { if (!event.target.closest('header'))
    closeNav(); });
