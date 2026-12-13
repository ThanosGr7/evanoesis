/* EVANOESIS: isolated mobile card taps and DRACON slide gestures. */
(() => {
    'use strict';

    const interactive = 'a, button, input, select, textarea, label, [role="button"], [contenteditable="true"]';

    // Reuse the existing Explore action, without changing its routing.
    if (document.querySelector('.mp-main')) {
        document.addEventListener('click', event => {
            if (document.body.dataset.page !== 'projects' || event.defaultPrevented || event.button !== 0) return;
            const target = event.target;
            if (!(target instanceof Element)) return;
            const card = target.closest('.mp-main .dp-card');
            if (!card || target.closest(interactive)) return;
            if (window.getSelection()?.toString()) return;
            const actions = card.querySelectorAll('.dp-explore[data-evanoesis-detail]');
            if (actions.length !== 1) return;
            const action = actions[0];
            if (!['code-evryma', 'dracon-rei'].includes(action.dataset.evanoesisDetail)) return;
            action.click();
        });
    }

    const page = document.querySelector('.dracon-page');
    const welcome = document.getElementById('dracon-welcome');
    const info = document.getElementById('dracon-info');
    if (!page || !welcome || !info) return;
    const canvas = info.querySelector('.dracon-v7-canvas');
    const back = info.querySelector('.dracon-to-top');
    // Do not guess at navigation URLs or invoke unknown controls.
    const controls = [...page.querySelectorAll('button, a, [role="button"]')];
    const more = controls.filter(el => !info.contains(el) && (
        /^more$/i.test(el.textContent.trim()) ||
        /^(more|more information|more details|learn more|show (?:more|details|information|project details)|(?:scroll|go) (?:down|to (?:the )?details))\b/i.test(el.getAttribute('aria-label') || '')
    ));
    if (!canvas || !back || more.length !== 1) {
        console.warn('DRACON gestures not enabled: expected controls not uniquely identified.');
        return;
    }
    const next = more[0];
    const onInfo = () => page.classList.contains('is-on-info');
    let lastSwitch = -Infinity;
    let touch = null;
    let wheel = null;
    let lastWheel = -Infinity;
    const dialogOpen = () => !!document.querySelector('dialog[open], #dracon-development-dialog[aria-hidden="false"]');

    function start(target) {
        if (!(target instanceof Element) || dialogOpen() || !page.contains(target) ||
            target.closest(interactive + ', .dracon-dev-dialog, #dracon-development-dialog')) return null;
        return {
            info: onInfo(),
            // A gesture begun while reading details must remain ordinary scrolling.
            atTop: !canvas.contains(target) || canvas.scrollTop <= 2,
            used: false
        };
    }

    function navigate(gesture, direction) {
        if (!gesture || gesture.used || gesture.info !== onInfo() || dialogOpen() ||
            performance.now() - lastSwitch < 1000) return false;
        const action = !gesture.info && direction > 0 ? next :
            gesture.info && gesture.atTop && direction < 0 && canvas.scrollTop <= 2 ? back : null;
        if (!action || action.disabled || action.getAttribute('aria-disabled') === 'true') return false;
        gesture.used = true;
        lastSwitch = performance.now();
        action.click();
        return true;
    }

    // One vertical swipe = one slide change. Horizontal and multi-touch gestures are ignored.
    document.addEventListener('touchstart', event => {
        touch = null;
        if (event.touches.length !== 1) return;
        const finger = event.touches[0];
        const gesture = start(event.target);
        if (gesture) touch = {...gesture, id: finger.identifier, x: finger.clientX, y: finger.clientY};
    }, {capture: true, passive: true});

    function handleTouch(event, fingers) {
        if (!touch || touch.used) return;
        const finger = [...fingers].find(t => t.identifier === touch.id);
        if (!finger) return;
        const dx = finger.clientX - touch.x;
        const dy = touch.y - finger.clientY;
        if (Math.abs(dx) > 24 && Math.abs(dx) > Math.abs(dy)) {
            touch.used = true;
            return;
        }
        if (Math.abs(dy) >= 55 && Math.abs(dy) > Math.abs(dx) * 1.5 && navigate(touch, dy)) {
            if (event.cancelable) event.preventDefault();
        }
    }

    document.addEventListener('touchmove', event => {
        if (event.touches.length !== 1) { touch = null; return; }
        handleTouch(event, event.touches);
        if (touch?.used && event.cancelable && touch.info !== onInfo()) event.preventDefault();
    }, {capture: true, passive: false});
    document.addEventListener('touchend', event => {
        handleTouch(event, event.changedTouches);
        touch = null;
    }, {capture: true, passive: false});
    document.addEventListener('touchcancel', () => { touch = null; }, {capture: true, passive: true});

    // Mouse wheel / trackpad support in mobile preview; ignore momentum from a prior gesture.
    document.addEventListener('wheel', event => {
        if (event.ctrlKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
        const now = performance.now();
        if (now - lastWheel > 260) {
            const gesture = start(event.target);
            wheel = gesture ? {...gesture, delta: 0} : null;
        }
        lastWheel = now;
        if (!wheel || wheel.used) return;
        const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1;
        wheel.delta += event.deltaY * scale;
        if (Math.abs(wheel.delta) >= 55 && navigate(wheel, wheel.delta)) {
            if (event.cancelable) event.preventDefault();
        }
    }, {capture: true, passive: false});
})();
