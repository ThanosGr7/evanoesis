(() => {
    'use strict';
    const get = id => document.getElementById(id);
    const ov = get('ev-overview-dialog'), notes = get('ev-notes-dialog');
    const openOv = get('ev-overview-open'), openNotes = get('ev-notes-open');
    if (![ov, notes, openOv, openNotes].every(Boolean) || typeof ov.showModal !== 'function') return;
    const status = get('ev-overview-status'), content = get('ev-overview-content');
    const nav = get('ev-feature-nav'), image = get('ev-feature-image'), imageStatus = get('ev-image-status');
    const prev = get('ev-image-prev'), next = get('ev-image-next'), zoom = get('ev-image-zoom');
    let sections = [], current = 0, shot = 0, overviewPromise, notesPromise, imageToken = 0;
    const append = (parent, tag, text) => { const el = document.createElement(tag); el.textContent = text; parent.append(el); return el; };
    function blocks(parent, list) {
        parent.replaceChildren();
        list.forEach(b => append(parent, b.type === 'heading' ? 'h4' : 'p', b.text));
    }
    async function read(path) {
        const response = await fetch(path, { credentials: 'same-origin', cache: 'no-store' });
        if (!response.ok) throw Error('Unable to load information.');
        return response.json();
    }
    function imagePath(path) {
        const url = new URL(path, document.baseURI);
        const dir = new URL('static/images/code-evryma-overview/', document.baseURI);
        if (url.origin !== location.origin || !url.pathname.startsWith(dir.pathname) ||
            !/\.(png|jpe?g|webp|avif)$/i.test(url.pathname)) throw Error('Invalid image path');
        return url.href;
    }
    function clearImage() {
        ++imageToken; image.onload = image.onerror = null;
        image.hidden = true; image.removeAttribute('src');
        imageStatus.hidden = false; zoom.hidden = !ov.classList.contains('ev-image-large');
    }
    function showShot() {
        clearImage();
        const list = sections[current].images || [];
        const n = list.length;
        get('ev-image-count').textContent = n ? `${shot + 1} / ${n}` : '0 / 0';
        prev.disabled = next.disabled = n < 2;
        if (!n) { imageStatus.textContent = 'Screenshots coming soon.'; return; }
        const token = imageToken;
        imageStatus.textContent = 'Loading screenshot…';
        try {
            const src = imagePath(list[shot]);
            image.alt = `${sections[current].name} — application screenshot ${shot + 1}`;
            image.onload = () => { if (token !== imageToken) return; image.hidden = false; imageStatus.hidden = true; zoom.hidden = false; };
            image.onerror = () => { if (token !== imageToken) return; imageStatus.textContent = 'Screenshot unavailable.'; };
            image.src = src;
        } catch (_) { imageStatus.textContent = 'Screenshot unavailable.'; }
    }
    function select(i) {
        current = i; shot = 0;
        const item = sections[i];
        Array.from(nav.children).forEach((b,j) => b.setAttribute('aria-pressed', String(i === j)));
        get('ev-feature-area').textContent = item.name;
        get('ev-feature-title').textContent = item.title;
        get('ev-feature-subtitle').textContent = item.subtitle;
        blocks(get('ev-feature-description'), item.blocks.slice(0, 2));
        blocks(get('ev-feature-extra'), item.blocks.slice(2));
        get('ev-feature-more').open = false;
        get('ev-feature-inventory').open = false;
        const cap = get('ev-feature-capabilities'); cap.replaceChildren();
        item.capabilities.forEach(t => append(cap, 'li', t));
        const note = get('ev-feature-note'); note.textContent = item.note || ''; note.hidden = !item.note;
        showShot();
    }
    async function loadOverview() {
        const data = await read('static/data/code-evryma-overview.json?v=20261201152122');
        if (!Array.isArray(data.sections) || data.sections.map(s=>s.name).join('|') !== 'HOME|ACTION|MARKETPLACE|PEERING|CONTROL') throw Error('Unexpected sections.');
        sections = data.sections;
        const intro = get('ev-overview-intro'); intro.replaceChildren();
        data.intro.forEach(t => append(intro, 'p', t));
        const closing = get('ev-overview-closing'); closing.replaceChildren();
        append(closing,'h3',data.closing.title); append(closing,'p',data.closing.subtitle);
        data.closing.paragraphs.forEach(t=>append(closing,'p',t));
        nav.replaceChildren();
        sections.forEach((s,i)=>{ const b=append(nav,'button',s.name); b.type='button'; b.addEventListener('click',()=>select(i)); });
        status.hidden = true; content.hidden = false;
    }
    function move(delta) {
        const n = sections[current]?.images?.length || 0;
        if (n > 1) { shot = (shot + delta + n) % n; showShot(); }
    }
    prev.addEventListener('click',()=>move(-1)); next.addEventListener('click',()=>move(1));
    let overviewScroll = 0;

    function setImageLarge(large) {
        if (large) {
            overviewScroll = ov.scrollTop;
        }

        ov.classList.toggle('ev-image-large', large);

        zoom.textContent = large
            ? 'Return to overview'
            : 'View full size';

        ov.querySelector('.ev-info-close').setAttribute(
            'aria-label',
            large ? 'Close enlarged screenshot' : 'Close product overview'
        );

        if (ov.open) {
            ov.scrollTop = large ? 0 : overviewScroll;
        }
    }

    zoom.addEventListener('click', () => {
        setImageLarge(!ov.classList.contains('ev-image-large'));
    });
    async function loadNotes() {
        const data = await read('static/data/code-evryma-release-notes.json?v=20261201153241473');
        if (!Array.isArray(data.releases)) throw Error('Invalid release notes.');
        const dest = get('ev-notes-content'), msg = get('ev-notes-status');
        dest.replaceChildren();
        if (!data.releases.length) { msg.hidden = false; msg.textContent = 'Release notes will be added when published.'; return; }
        const versionParts = value => String(value || '').replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
        const sorted = data.releases.slice().sort((a,b) => {
            const av = versionParts(a.version), bv = versionParts(b.version);
            for (let i = 0; i < Math.max(av.length,bv.length); i++) {
                const delta = (bv[i] || 0) - (av[i] || 0);
                if (delta) return delta;
            }
            return 0;
        });
        function addList(parent, items) {
            if (!Array.isArray(items) || !items.length) return;
            const ul = document.createElement('ul'); parent.append(ul);
            items.forEach(t => append(ul, 'li', t));
        }
        sorted.forEach(r => {
            const article = document.createElement('article'); article.className = 'ev-release'; dest.append(article);
            append(article, 'h3', r.version ? 'Version ' + r.version : (r.title || 'Release'));
            if (r.title && r.version) append(article,'p',r.title).className = 'ev-release-title';
            if (r.platform) append(article,'p',r.platform).className = 'ev-release-platform';
            if (r.pilot) append(article,'p','Pilot Programme · ' + r.pilot).className = 'ev-release-pilot';
            if (r.status) {
                const statusLine = append(article, 'p', r.status);
                statusLine.className = 'ev-release-status';
                const approved = 'Approved for release';
                if (r.status === approved + ' \u00b7 Public rollout pending') {
                    statusLine.textContent = '';
                    append(statusLine, 'span', approved).className = 'ev-release-approved';
                    statusLine.append(document.createTextNode(r.status.slice(approved.length)));
                }
            }
            if (r.date) append(article,'time',r.date);
            if (Array.isArray(r.roadmap) && r.roadmap.length) {
                const roadmap = document.createElement('section'); roadmap.className = 'ev-release-roadmap'; article.append(roadmap);
                append(roadmap,'h4','Release Roadmap');
                r.roadmap.forEach(phase => {
                    const step = document.createElement('div'); step.className = 'ev-release-phase'; roadmap.append(step);
                    append(step,'h5',phase.title);
                    append(step,'p',phase.schedule).className = 'ev-release-schedule';
                    append(step,'p',phase.description);
                });
            }
            (r.sections || []).forEach(s => {
                const detail = document.createElement('details'); detail.className = 'ev-info-details ev-release-detail'; article.append(detail);
                append(detail,'summary',s.title);
                const inner = document.createElement('div'); detail.append(inner);
                (s.paragraphs || []).forEach(t => append(inner,'p',t));
                addList(inner,s.items);
            });
            addList(article,r.changes);
            if (r.closing) append(article,'p',r.closing).className = 'ev-release-closing';
        });
        const development = document.createElement('section');
        development.className = 'ev-continuous-development';
        dest.append(development);
        append(development, 'h3', 'CONTINUOUS DEVELOPMENT');
        append(development, 'p', 'CODE EVRYMA continues to evolve, with new capabilities and improvements planned for future releases.');
        if (data.footer) append(dest,'p',data.footer).className = 'ev-release-footer';
        msg.hidden = true;
    }
    function setup(dialog, opener, onOpen, onClose) {
        const close=dialog.querySelector('.ev-info-close');
        opener.addEventListener('click',()=>{ if(document.querySelector('dialog[open]')) return; dialog.showModal(); document.documentElement.classList.add('ev-info-open'); close.focus({preventScroll:true}); onOpen(); });
        close.addEventListener('click', () => {

            if (
                dialog === ov &&
                ov.classList.contains('ev-image-large')
            ) {
                setImageLarge(false);
                return;
            }

            dialog.close();
        });
        dialog.addEventListener('click',e=>{ if(e.target!==dialog) return; const r=dialog.getBoundingClientRect(); if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) dialog.close(); });
        dialog.addEventListener('close',()=>{ document.documentElement.classList.remove('ev-info-open'); if(onClose) onClose(); opener.focus({preventScroll:true}); });
        opener.hidden=false;
    }
    setup(ov,openOv,async()=>{
        try { overviewPromise ||= loadOverview(); await overviewPromise; if(ov.open) select(current); }
        catch (_) { overviewPromise=undefined; status.hidden=false; status.textContent='Product overview could not load. Close and reopen to retry.'; }
    },()=>{clearImage(); setImageLarge(false);});
    setup(notes,openNotes,async()=>{
        try { notesPromise ||= loadNotes(); await notesPromise; }
        catch (_) { notesPromise=undefined; get('ev-notes-status').hidden=false; get('ev-notes-status').textContent='Release notes could not load. Close and reopen to retry.'; }
    });
})();