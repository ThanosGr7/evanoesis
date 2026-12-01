(() => {
    'use strict';
    const get = id => document.getElementById(id);
    const dialog = get('project-access-dialog');
    const opener = get('project-access-trigger');
    const close = get('project-access-close');
    const form = get('project-access-form');
    const age = get('project-access-age');
    const submit = get('project-access-submit');
    const feedback = get('project-access-feedback');
    if (![dialog, opener, close, form, age, submit, feedback].every(Boolean) ||
        typeof dialog.showModal !== 'function') return;
    const initial = feedback.textContent;
    const subject = 'CODE EVRYMA - Early Access Request';
    const body = [
        'I would like to request early access to the Android pilot programme.',
        'I confirm that I am 18 years of age or older.',
        '',
        'Google Play account email (if different from sender): '
    ].join('\r\n');
    const mail = 'mailto:contact@evanoesis.com?subject=' + encodeURIComponent(subject) +
        '&body=' + encodeURIComponent(body);
    function reset() {
        form.reset();
        submit.disabled = true;
        feedback.textContent = initial;
    }
    opener.addEventListener('click', () => {
        reset();
        dialog.showModal();
        document.documentElement.classList.add('project-access-open');
        close.focus({preventScroll:true});
    });
    age.addEventListener('change', () => { submit.disabled = !age.checked; });
    form.addEventListener('submit', event => {
        event.preventDefault();
        if (!age.checked) return;
        feedback.textContent = 'If your email app opens, review and send the draft. If it does not, use the contact address below. No request has been sent by this website.';
        window.location.href = mail;
    });
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
        if (event.target !== dialog) return;
        const r = dialog.getBoundingClientRect();
        if (event.clientX < r.left || event.clientX > r.right ||
            event.clientY < r.top || event.clientY > r.bottom) dialog.close();
    });
    dialog.addEventListener('close', () => {
        reset();
        document.documentElement.classList.remove('project-access-open');
        opener.focus({preventScroll:true});
    });
    opener.hidden = false;
})();
