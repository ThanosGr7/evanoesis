/* EVANOESIS language presentation layer. No existing layout or interaction code is changed. */
(() => {
    'use strict';
    const dictionaries = window.EVANOESIS_TRANSLATIONS || {};
    const languageNames = Object.freeze({ en: 'English', el: 'Ελληνικά', de: 'Deutsch', fr: 'Français', it: 'Italiano' });
    const preferenceKey = 'evanoesis.locale.v1';
    const attributes = ['aria-label', 'title', 'alt', 'placeholder'];
    const skipSelector = 'script,style,noscript,svg,textarea,select,option,[contenteditable], [lang="grc"], [data-ev-language-picker]';
    const textState = new WeakMap();
    const attributeState = new WeakMap();
    const root = document.documentElement;
    let current = 'en', observer = null, picker = null;
    const valid = value => value === 'en' || (Object.hasOwn(languageNames, value) && Object.hasOwn(dictionaries, value));
    function preferred() {
        try {
            const value = localStorage.getItem(preferenceKey);
            return valid(value) ? value : 'en';
        } catch (_) { return 'en'; }
    }
    const normalized = value => value.replace(/\s+/gu, ' ').trim();
    function lookup(value, element) {
        const key = normalized(value);
        // Keep the names of the app's own sections exactly as they appear in CODE EVRYMA.
        if (key === 'HOME' && element.closest('#ev-overview-dialog')) return value;
        const dict = dictionaries[current];
        if (!dict || !key || !Object.hasOwn(dict, key)) {
            // Generated accessibility labels for screenshots contain a changing number.
            if (current !== 'en' && element.closest('#ev-overview-dialog')) {
                const screenshot = key.match(/^(HOME|ACTION|MARKETPLACE|PEERING|CONTROL) — application screenshot (\d+)$/u);
                const screenshotLabel = ({el:'στιγμιότυπο εφαρμογής',de:'App-Screenshot',fr:'capture de l’application',it:'schermata dell’app'})[current];
                if (screenshot && screenshotLabel) return screenshot[1] + ' — ' + screenshotLabel + ' ' + screenshot[2];
            }
            return value;
        }
        // Preserve the whitespace at inline markup boundaries.
        return (value.match(/^\s*/u) || [''])[0] + dict[key] + (value.match(/\s*$/u) || [''])[0];
    }
    function updateText(node) {
        const element = node.parentElement;
        if (!element || element.closest(skipSelector)) return;
        const previous = textState.get(node);
        const value = node.nodeValue;
        const original = previous && value === previous.applied ? previous.original : value;
        const next = current === 'en' ? original : lookup(original, element);
        if (next !== original) textState.set(node, {original, applied: next});
        else textState.delete(node);
        if (next !== value) node.nodeValue = next;
    }
    function updateAttribute(element, attr) {
        if (element.closest(skipSelector) || !element.hasAttribute(attr)) return;
        const value = element.getAttribute(attr);
        let states = attributeState.get(element);
        const previous = states && states.get(attr);
        const original = previous && value === previous.applied ? previous.original : value;
        const next = current === 'en' ? original : lookup(original, element);
        if (next !== original) {
            if (!states) { states = new Map(); attributeState.set(element, states); }
            states.set(attr, {original, applied: next});
        } else if (states) states.delete(attr);
        if (next !== value) element.setAttribute(attr, next);
    }
    const attrSelector = attributes.map(a => '[' + a + ']').join(',');
    function updateSubtree(node) {
        if (node.nodeType === Node.TEXT_NODE) { updateText(node); return; }
        if (node.nodeType !== Node.ELEMENT_NODE || node.closest(skipSelector)) return;
        const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
        let text;
        while ((text = walker.nextNode())) updateText(text);
        if (node.matches(attrSelector)) attributes.forEach(a => updateAttribute(node, a));
        node.querySelectorAll(attrSelector).forEach(el => attributes.forEach(a => updateAttribute(el, a)));
    }
    function apply(value, save = false) {
        if (!valid(value)) return;
        if (observer) { observer.disconnect(); observer = null; }
        const was = current;
        current = value;
        if (save) {
            try { localStorage.setItem(preferenceKey, current); } catch (_) {}
        }
        if (picker) picker.render(current);
        // Default English never rewrites the body or any existing attribute.
        if (current !== 'en' || was !== 'en') {
            root.lang = current;
            updateSubtree(document.body);
        }
        if (current === 'en') return;
        // Only observe changed text and accessible labels. Never observe layout, style,
        // media state, scroll, or class changes. Original code owns all interactions.
        observer = new MutationObserver(records => {
            for (const record of records) {
                if (record.type === 'characterData') updateText(record.target);
                else if (record.type === 'attributes') updateAttribute(record.target, record.attributeName);
                else for (const node of record.addedNodes) updateSubtree(node);
            }
        });
        observer.observe(document.body, {
            subtree: true, childList: true, characterData: true,
            attributes: true, attributeFilter: attributes
        });
    }
    // Compact selector isolated from the existing website's styles and button handlers.
    function mountLanguagePicker(host, available, onChange, attribute) {
        const languages = {
            en: {code: 'EN', name: 'English', flag: 'data:image/png;base64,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'},
            el: {code: 'EL', name: 'Ελληνικά', flag: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADYAAAAkCAIAAABNOV4aAAABw0lEQVR42u1XO07DQBB9E++u8jMhcVquwAnSpKHgENT0lEAFlJyFBlHQpMkJOEd+5K91nKFwMMYJieTImxUw2sIare2nt/PmzZJ78YRYEMFfcN1Vb49nx0UJYDD1T69eOyMtBTHDfIh9XiayHqK/YKshEsFzFdkJMaxXr6zad81KUTJne+Ii8XWi1dqSDJ9zOdTKys2LzFlM1FPIUCIZZUJFr/YEhuQt6q5KQgzYK6s4Z56rQJAOfUEMuFZS/YkOAuaMpU39iU7mGEQ4Ksjwx8wYznxm4BMHMwgYzv3zh3ZvoiPoWbEY9uft4qhs2uM41J/obvYtPQfrQwymfuqDrpYUA1kfNJ1cPm+US/u+WSlIAO8zv3HT6o71ulxerhtHeZm1XERnpNebDhgRMczojnR8jFjtAaolI31RClqfDBJJKShcEUQA0iFDtbheRhyjMJ7h79Qul+iNdbDkzA0wxTvMEA4N537jtmVijEjh0VH0xtrEQafwaNMjbQqPNhxpPNo0RP6BmXiaDgRuh6IPC2uXR1sWSY+2cdLpGultv31e9MrK9lrc0Bdtg8gHcYw/cHf574v73l1shJi4ptgI0XpB4wP36f0OGTONwgAAAABJRU5ErkJggg=='},
            de: {code: 'DE', name: 'Deutsch', flag: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADYAAAAkCAIAAABNOV4aAAAAR0lEQVR4nO3QQQ0AIAzAwA3/0mYBLSBhnyaDpKegaYQkSXpR7umC1poO6JlIMJFgIsFEgomEPDWd0PngookEEwkmEkwkmEi4YGwC13DoejwAAAAASUVORK5CYII='},
            fr: {code: 'FR', name: 'Français', flag: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADYAAAAkCAIAAABNOV4aAAAAVUlEQVR4nO3OwQ0AEBTAUKziZgQj2cd2ZrACM/hpnPruTZpTnendWSNQ7dYDVQk0n7lIcJHgIsFFgosEFwkuElwkuEhwkeAiwUWCiwQXCS4SXCS4SLgHywSXE4ELWgAAAABJRU5ErkJggg=='},
            it: {code: 'IT', name: 'Italiano', flag: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADYAAAAkCAIAAABNOV4aAAAAVklEQVR4nO3OQREAEBQAUeQRQAJtlNFGCpHI4M+O0777zmxOs6d3Z6xAtWsLVCXQfOYiwUWCiwQXCS4SXCS4SHCR4CLBRYKLBBcJLhJcJLhIcJHgIuECVP8EeCh6z6kAAAAASUVORK5CYII='}
        };
        host.setAttribute(attribute, '');
        host.setAttribute('translate', 'no');
        const shadow = host.attachShadow({mode: 'open'});
        const style = document.createElement('style');
        style.textContent = `
            :host {display:block;--lp-ink:#26261f;--lp-gold:#a67b17;--lp-over:#f4f0e2;
                font:600 11px/1.1 Arial,sans-serif;letter-spacing:.035em;text-align:left;isolation:isolate;}
            :host-context(body.is-about),:host-context(body.is-contact),
            :host-context(body[data-page="about"]),:host-context(body[data-page="contact"]),
            :host([data-ev-dark-picker]) {--lp-ink:#f2efe5;--lp-gold:#d4ad50;}
            *,*::before,*::after {box-sizing:border-box;}
            button {margin:0;appearance:none;-webkit-appearance:none;border:0;color:var(--lp-ink);
                font:inherit;letter-spacing:inherit;background:transparent;cursor:pointer;text-align:left;
                -webkit-tap-highlight-color:transparent;}
            button:focus-visible {outline:2px solid #ac9253;outline-offset:2px;}
            .trigger {display:flex;align-items:center;justify-content:center;gap:6px;min-height:27px;
                padding:2px 3px;background:transparent;border:0;border-radius:0;font-size:11px;font-weight:700;letter-spacing:.035em;}
            .trigger::before {content:"";display:block;width:1.5px;height:7px;background:var(--lp-gold);
                transform:skewX(-25deg);border-radius:1px;flex:none;margin-right:2px;}
            .code {display:block;white-space:nowrap;}
            .caret {width:6px;height:6px;border-right:1.5px solid currentColor;border-bottom:1.5px solid currentColor;
                transform:rotate(45deg);margin:0 2px 3px 1px;flex:none;border-radius:0 0 1px 0;}
            .trigger[aria-expanded="true"] .caret {transform:rotate(225deg);margin-top:4px;}
            .menu {position:absolute;top:calc(100% + 6px);right:0;width:166px;max-width:calc(100vw - 24px);
                margin:0;padding:6px;background:#fff;color:#202020;border:1px solid #0000000c;border-radius:12px;
                box-shadow:0 8px 24px #0003;z-index:1;max-height:min(65vh,420px);overflow-y:auto;}
            .menu[hidden] {display:none!important;}
            .option {display:flex;align-items:center;width:100%;gap:10px;padding:8px 9px;
                min-height:36px;color:#202020;font-size:12px;font-weight:500;letter-spacing:0;
                white-space:nowrap;border-radius:7px;}
            .flag {display:block;width:23px;height:18px;object-fit:fill;border-radius:7px;flex:none;}
            .option .code {flex:1;min-width:0;}
            .option::after {content:"";width:11px;height:6px;border-left:2px solid #a67b17;border-bottom:2px solid #a67b17;
                transform:rotate(-45deg);visibility:hidden;flex:none;margin:0 1px 3px 0;border-radius:0 0 0 1px;}
            .option[aria-checked="true"] {background:var(--lp-over);}
            .option[aria-checked="true"]::after {visibility:visible;}
            @media (hover:hover) {.option:hover {background:#f4f0e2;}.trigger:hover .code {text-decoration:underline;text-underline-offset:3px;}}
            @media (pointer:coarse) {.option {min-height:42px;}.trigger {min-height:32px;}}
        `;
        shadow.append(style);
        const trigger = document.createElement('button');
        trigger.type = 'button';
        trigger.className = 'trigger';
        trigger.setAttribute('aria-haspopup','menu');
        trigger.setAttribute('aria-expanded','false');
        trigger.setAttribute('aria-controls','ev-language-menu');
        const code = document.createElement('span');
        code.className = 'code';
        const caret = document.createElement('span');
        caret.className = 'caret'; caret.setAttribute('aria-hidden','true');
        trigger.append(code,caret);
        const menu = document.createElement('div');
        menu.className = 'menu'; menu.id = 'ev-language-menu'; menu.setAttribute('role','menu'); menu.hidden = true;
        const options = [];
        let selected = 'en';
        const setOpen = (open, focus = false) => {
            menu.hidden = !open; trigger.setAttribute('aria-expanded',String(open));
            if (focus) {
                if (open) (options.find(b => b.dataset.locale === selected) || options[0])?.focus();
                else trigger.focus();
            }
        };
        for (const locale of available) {
            const item = languages[locale];
            if (!item) continue;
            const button = document.createElement('button');
            button.type = 'button'; button.className = 'option'; button.dataset.locale = locale;
            button.setAttribute('role','menuitemradio'); button.setAttribute('aria-checked','false');
            button.setAttribute('aria-label',item.name); button.lang = locale; button.tabIndex = -1;
            const icon = document.createElement('img'); icon.className = 'flag'; icon.alt = '';
            icon.draggable = false; icon.src = item.flag;
            const label = document.createElement('span'); label.className = 'code'; label.textContent = item.name;
            button.append(icon,label); menu.append(button); options.push(button);
            button.addEventListener('click', event => {
                event.stopPropagation();
                setOpen(false,true);
                onChange(locale);
            });
        }
        shadow.append(trigger,menu);
        trigger.addEventListener('click', event => {
            event.stopPropagation();
            setOpen(menu.hidden,menu.hidden && event.detail === 0);
        });
        shadow.addEventListener('keydown', event => {
            const key = event.key, active = shadow.activeElement;
            if (key === 'Escape' && !menu.hidden) {event.preventDefault();event.stopPropagation();setOpen(false,true);return;}
            if (key === 'Tab' && !menu.hidden) {setOpen(false,true);return;}
            if (!['ArrowDown','ArrowUp','Home','End'].includes(key) || (active !== trigger && !options.includes(active))) return;
            if (menu.hidden && key !== 'ArrowDown' && key !== 'ArrowUp') return;
            event.preventDefault(); event.stopPropagation();
            if (menu.hidden) {setOpen(true,true);return;}
            const i = options.indexOf(active);
            const next = key === 'Home' ? 0 : key === 'End' ? options.length-1 :
                key === 'ArrowDown' ? (i+1)%options.length : (i<=0 ? options.length-1 : i-1);
            options[next]?.focus();
        });
        shadow.addEventListener('focusout', event => {
            if (!menu.hidden && !shadow.contains(event.relatedTarget)) setOpen(false);
        });
        document.addEventListener('pointerdown',event => {
            if (!menu.hidden && !event.composedPath().includes(host)) setOpen(false);
        },{capture:true,passive:true});
        function render(locale) {
            selected = languages[locale] ? locale : 'en';
            const item = languages[selected];
            const title = ({en:'Website language',el:'Γλώσσα ιστοτόπου',de:'Sprache der Website',fr:'Langue du site',it:'Lingua del sito'})[selected] || 'Website language';
            code.textContent = item.code;
            trigger.lang = selected; trigger.setAttribute('aria-label',title + ': ' + item.name);
            trigger.title = title; menu.setAttribute('aria-label',title);
            for (const option of options) option.setAttribute('aria-checked',String(option.dataset.locale === selected));
            host.dataset.locale = selected;
        }
        render('en');
        return {render};
    }
    function addPicker() {
        // Keep existing placement on the main header and avoid project/player overlays.
        const mobileHeader = document.querySelector('.mp-header');
        const host = mobileHeader || document.querySelector('body > .top-menu');
        if (!host) return;
        const control = document.createElement('div');
        Object.assign(control.style, {
            position: mobileHeader ? 'absolute' : 'relative',
            right: mobileHeader ? 'max(5vw, calc((100vw - 850px)/2 + 5vw))' : 'auto',
            top: mobileHeader ? '15px' : 'auto',
            zIndex: '61', margin: '0', padding: '0', width: 'max-content',
            flex: '0 0 auto', alignSelf: 'center',
            marginLeft: mobileHeader ? '0' : 'calc(-1.65 * var(--ev-u, 10px))'
        });
        host.append(control);
        picker = mountLanguagePicker(control,Object.keys(languageNames).filter(valid),
            locale => apply(locale,true),'data-ev-language-picker');
    }
    function initialize() {
        if (root.classList.contains('gp-unsupported')) return;
        addPicker();
        const localeStyle = document.createElement('style');
        localeStyle.id = 'ev-greek-layout-v3';
        localeStyle.textContent = `
            /* Greek words should wrap at word boundaries, not across the circular buttons. */
            html[lang="el"] .gp-skip, html[lang="el"] .gpm-skip {
                font-size: 10px !important; letter-spacing: 0 !important;
                text-transform: none !important;
                width: 58px !important; height: 58px !important; padding: 0 !important;
            }
            html[lang="el"] .ev-audience-mobile {width: 43% !important;}
            @media (min-width: 981px) and (orientation: landscape) {
                html[lang="el"]:not(.ev-tablet-landscape) #dracon-info .dv7-vision h2 span {
                    letter-spacing: .12em;
                }
                html[lang="el"]:not(.ev-tablet-landscape) #dracon-info .dv7-disclaimer {
                    pointer-events: none;
                }
                html[lang="el"]:not(.layout-mobile) body.is-projects.dp-preview #dp-title {
                    font-size: calc(3.30 * var(--dp-u));
                }
            }
        `;
        document.head.append(localeStyle);
        const localeLabels = document.createElement('style');
        localeLabels.textContent = `
            html[lang="de"] body:is(.is-about, :has(> .top-menu button[data-content="about"].is-active)) > .top-menu button[data-content="contact"]::before { content: "KONTAKT"; }
            html[lang="it"] body:is(.is-about, :has(> .top-menu button[data-content="about"].is-active)) > .top-menu button[data-content="contact"]::before { content: "CONTATTI"; }
        `;
        document.head.append(localeLabels);
        apply(preferred());
        // Restore the preference when the browser returns to a cached project page.
        window.addEventListener('pageshow', () => {
            const value = preferred();
            if (value !== current) apply(value);
        });
        window.addEventListener('storage', event => {
            if (event.key === preferenceKey && preferred() !== current) apply(preferred());
        });
    }
    // Register last, after existing deferred and inline scripts have installed their handlers.
    if (document.readyState === 'complete') initialize();
    else document.addEventListener('DOMContentLoaded', initialize, {once: true});
})();
