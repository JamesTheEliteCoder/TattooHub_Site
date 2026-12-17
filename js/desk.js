// Private pilot. No cookies, network, browser storage or real appointments.
const tickets = new Map(), desk = $('#desk');
let current = null, seq = 0;
function node(tag, text, cls) {
    const elem = document.createElement(tag);
    if (text)
        elem.textContent = text;
    if (cls)
        elem.className = cls;
    return elem;
}
function refreshDesk() {
    $('#deskCount').textContent = tickets.size;
    const list = $('#deskList'), card = $('#ticket');
    list.replaceChildren();
    card.replaceChildren();
    if (!tickets.size) {
        list.append(node('h3', 'No requests yet'));
        card.append(node('p', 'Prepare a quote, then choose “Try the studio desk demo” to see it here.'));
        const add = node('button', 'Start a quote', 'primary');
        add.onclick = () => { desk.close(); quote('Tattoo'); };
        card.append(add);
        return;
    }
    for (let [id, ticket] of [...tickets].reverse()) {
        const b = node('button', '', id === current ? 'on' : '');
        b.setAttribute('aria-pressed', id === current);
        b.append(node('strong', '#' + id + ' · ' + ticket.service), node('span', ticket.status));
        b.onclick = () => { current = id; refreshDesk(); list.querySelector('.on').focus({ preventScroll: true }); };
        list.append(b);
    }
    const activeTicket = tickets.get(current);
    const row = node('div', '', 'row');
    const status = node('select');
    status.setAttribute('aria-label', 'Request status');
    for (const stage of ['New', 'In review', 'Quoted', 'Closed']) {
        status.add(new Option(stage, stage, false, activeTicket.status === stage));
    }
    status.onchange = () => { activeTicket.status = status.value; list.querySelector('.on span').textContent = status.value; };
    row.append(node('h3', activeTicket.service + ' #' + current), status);
    card.append(row, node('p', activeTicket.text, 'briefText'));
    if (activeTicket.url) {
        const img = node('img');
        img.src = activeTicket.url;
        img.alt = 'Saved placement for request ' + current;
        const link = node('a', 'Download placement ↓', 'small');
        link.href = activeTicket.url;
        link.download = 'Tattoo-Hub-' + current + '.png';
        card.append(img, link);
    }
    const remove = node('button', 'Remove from demo', 'textbtn');
    remove.onclick = () => {
        if (activeTicket.url)
            URL.revokeObjectURL(activeTicket.url);
        tickets.delete(current);
        if (current === acceptedId)
            acceptedId = null;
        current = Array.from(tickets.keys()).pop();
        refreshDesk();
    };
    card.append(remove);
}
$('#openDesk').onclick = () => { refreshDesk(); desk.showModal(); desk.scrollTop = 0; };
$('#sendDemo').onclick = async () => {
    const text = $('#message').value.trim();
    if (!text)
        return;
    const img = using3d ? await reviewImage : null;
    if (!dialog.open)
        return;
    if (!acceptedId)
        acceptedId = String(++seq).padStart(3, '0');
    const prev = tickets.get(acceptedId);
    if (prev?.url)
        URL.revokeObjectURL(prev.url);
    tickets.set(acceptedId, { text, service: reason, url: img ? URL.createObjectURL(img) : null, status: prev?.status || 'New' });
    current = acceptedId;
    updateReview();
    $('#openDesk').click();
};
