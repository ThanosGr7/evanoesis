/* EVANOESIS language presentation layer. No existing layout or interaction code is changed. */
(() => {
    'use strict';
    const dictionaries = window.EVANOESIS_TRANSLATIONS || {};
    const languageNames = Object.freeze({ en: 'English', el: 'Ελληνικά', de: 'Deutsch', fr: 'Français', it: 'Italiano', es: 'Español', pt: 'Português' });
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
                const screenshotLabel = ({el:'στιγμιότυπο εφαρμογής',de:'App-Screenshot',fr:'capture de l’application',it:'schermata dell’app',es:'captura de pantalla de la aplicación',pt:'captura de ecrã da aplicação'})[current];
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
            it: {code: 'IT', name: 'Italiano', flag: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADYAAAAkCAIAAABNOV4aAAAAVklEQVR4nO3OQREAEBQAUeQRQAJtlNFGCpHI4M+O0777zmxOs6d3Z6xAtWsLVCXQfOYiwUWCiwQXCS4SXCS4SHCR4CLBRYKLBBcJLhJcJLhIcJHgIuECVP8EeCh6z6kAAAAASUVORK5CYII='},
            es: {code: 'ES', name: 'Español', flag: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADYAAAAkCAYAAADCW8lNAAALvElEQVR4nJWZ248cx3XGf6equmd2Zi/cJbm7FElJpE3BsiyHkgMhsmFHcuIXBwgcBwmQwEkMJI9+yH9gvSXIQ54CBMlLAgcwEOQCCNZLHF8DXSLFluPEpi6kRYkKKS65Fy53Z2d6puucPFT3TM9ydyU10Jjq7qpT5/vOparOyNfBPcWvuqf5YUnjepLu8h8tnv1ILw7PDbU8f8K3VueQJaA7wjKAIBTBKHrY9oYO1/uq7y2Iv96S7L0fDG/f+maxfQvY5ZBLAAX3DLin9n37AfAIGMDPU9ep6xlQAW2++8OZpdOPxuy3O2JfHQ84BZ0/Xbj/ySXan28jn8nFX/Bi93VwBBEEw4/lC2CoKWaGAhEjYqgZe6b0Nd5piWwqsr5hxdWuuF9Es3dfHw3eOpmFaxuw/pe7790FhocBf7/rCZbmn8703ErIn8yUL+TIZ7oiK5ghf7bw0ceWjd+fc9mXOi58dE48HhABMcODJmCYM2sAA8MwFAVUVSIJpIIzMyKglkhVjMIiPVNKjL7qZkG82RG/VsLN21rcEPxaO8aNxSzcvatlv0RHAAHv20Z3S3WpL5yaF/dAF3lwqPpQR+T0rAgtgxzYsqh9QP516ZG4KJkLAh6sLRIznJjgxBICxcAMGwObgIJEAFOQwaoBWrXVzKIpQ8SX6NhTolWWrtpajRiaUVbzChAEHIIzw0EiXyPeOdpQBkQyxL2jI9m2SMhwbmRanvSZA+cMC2oKlhzcLAlvAqphpRfjFtRQU38xECrlPODF0QLAm1qSjohpRUAUQ0XADBVEzQQigpiAIRDSjwiC804AZ0ZIoZCCzoAQwZxIAEfEwCbxaDoVmxg6BWjqW1L08OealETEJFgrOZ4EvmnzFA9hSpaJUJFCHM+TZKdklN4HGUtqgKrdLlEzASSGGNwLIJnHmmP3UWL73HW6j028g4mitTcIE9mTua2pxuSqdA4pu0XMQpIgBloJL4VYGqaCNZKrjcFVdz1ODByIF8RXzzUhVLzZRPVpcg5+lsnLCWhrSBAwMUzAIsSBUJoQlBJxHhxoIWhfkiKtiF8c0FqM+GMF2VKJ70Z8W3F5Eq4DQQtH2RPKbU/cyYi7QrnrKLcDWiRCLFZMekWCIQ5wgNOJ8pbi1qZMNLG2uNqu1bdkdrSEOBRUIWspcxdGLD7eJxCFcs+jAbL7enQ/sUvnE7t0LwzIVobkiwrtSlDztn23AiPQvlDuOOJ2YLThGdwMFO/lFGueYi0wuh0odx1xz6F9N209EcRZY57aRZLiqiSiKlcVD2EhMvdwycLFASc+3edGe8SdIQSZKTn2uS3O/cYuM4/0CMct5dIRUFZ3PwlveqA0UsBoCM4JPjNcy8hnIpyKzHiYd5WSI2CQgA+3PKP1wGg9UNxyFBue0WZgtOWJfUEHoEPQMiVVyQzJDN82wqySLY+YOR3pPDike39JayUm8g3sdRjugLz6N96WH4qcPg30gFJSLNSLWHMz0whWxbETc6I6Lt9cJA8jHl7dIouKd7HO8iTnr+TVLugbd4MsSmAIVoGyWAHzyTouM2hVMupxReUpJYiHN67Bxl0I+XJEe4LtUC8riJ8GMQVIocTzs0sLDK97bBjZLoxsznjt7VnyM46VhV2Od4cJjDTiola+bICus0mdngUkA583Ekq9OClYryEreW/6dZM2BsGGQF4FZ7wXSDO74sDlkHulWB9x5VmPPwbaHWJDeG8YaPUcN35zgV/7wjquPCAlS+OnCbp5KdPzNnSRZow3CWuuAgrhwI+HgOrvOL77feGxXzKe+PUdbL7gR1fayF0jjz20lTGbDbn4qEEJZSmEYAcTddTzQevTYXrtl109hw8y2CqmCoWbfoFBu8eb38hZf7nFTGHk2wssffVrjFZ2eODsO3SOX+HKpdd4/sfG734JZjuJRTlI/kHKHvbuqF+b6KpWhaEd1KnxTkSghGMncj72ub9lfukc/WuRN6Nj6+N3mZvLmX/405zc/GXWLn+Ndwe/RfdMh5mPP0Fjv3u0Z+yf96B3B33b16/e0IT9u5R72IJEQYDL3wlsv/stLncLdt5ss3thnuvzJznVu8vcxk260dG1Hr3NPvnt+zi1/Md05l6FWKZtbFPoYXMdZpUmqKO+k7zD1aY70m+rlDXst5ALT+HyDt1P7nLy7YJzPxrx3PnH+Obz/02x5LAzq4z2cm6+1ufOS9/np8+GlNbNjmb7/ax0UEI5yBU1TRXsAMT72/XOuTPfp/fif/Kxp3e4PRc53t/m1N4tXvWPs762Qe/f/hw7c55TD16D2Q7RLrKw/K1KyIe0WPP5g8Zdo5+7Z8ABbUEggmSek3/wFU58ahGJEWYFPRv4snuOP7FvIyeuw43voZd+zv2fzbD1dQYbMW1U7UOCOshKh937+lmsgb3PRGYGCqsX+6zf+AvW167jJFDsgfWGyLyju1Di+4bqMdQcs8czlr/8Kyydj1BW5Bzm8ocljoMAcfS46oy8D1jzXNkk2FLd4D8uX+S5S6t85/JFHv6kcvbRAls9w+aFr/DGyu9QbK1i/SH3fcrxwqU+z7/yV2SrIe0Yaot9EEAHJYb9eh3SzyoLhrEZjald+/ggbdVqX8Jnz/2MJ+6/Qu77dNrK5784oD/c4Hb/e/TjHDO9wKK/y9zJyCs/XWazOM/L/7fGFx96DbNU6bpH4aMy8oeJrcpSpuAykJ/8A3ZsFh48lTaSzgNZdddAS2DAeMdvClEd4gyfWeqbkzaodf8MiNW4spo43msFaTY+CLiGd9XWIVUQoAOvXYGrr3vC2DIdcAL0oHg3sHc1o38to/9uzuiWY7TjKPeEWMhYGM5wLZBWOlL4+Uj7REl+IpIvGfnxkpnlSHasxM8Y0iHtdaoaHbFx67SXHAqOyoPytJuvj1jlumPrxRb/++2Mq/8DIcwm5Hs/brP+fJvtn7QZvNNidMdNNsVi4Gxcd0p5IK1LWruBThNqGC4YoWv4jtI+qbSWR7RXIq3lkplTSmspEuaUMKsJeM69h9mmpSoybE8objn6tzzblwOblzLuvBEY3PKsMSQ6Jdx8do74X13W3+5S9A0fQHLFd3S8+zatDuVWzzWhcDr7pNrDuK1CHEDc8wzWPKrZeLwIuNzwc5Fs1vAzRj6vqd1R3Mx0JosDR7krFFuO/h3HcEsotgWtdBJn5O2IN0v70r+TszbnhQdmPOpSfSEVXSoVpuqGyRJTz43y14FXbd3aCjVBZumoHxnXRZJRplfayVNDvliqnfhJLzXwBpet5A5G8F1FEMwcWjbEmbHftaZc/n0Ajfvvi5P9REkAGZf3Jofq2hVrOVPru6WiT3L/Cexmn5Q8GnEjTAOqtWq6vdhEWMMI41+9l+MDao3VezXsgAOnNcY0yWUfgKn+1Xc1s5Aq2Iq5BEoqxau8YNGijRgnLjAVncZjLtk8VdRSjV2o6rgV6zKlgCUwxoSZsUDb5xkNUM04r3vVpbuqZqQxVctDMFNEBAc2MtXC1AZmQTFXAiPTehlCgWElsj7MBdJ2yVWkgBHEJZAYghAEy4wYRBAzcZLqOjQiL8mcjq2mlWBSSagNYMngWoDtYH4XczFVKy2A6dCMWzp0haofALsYe6bXHby55+ydbbWrM2I3l1zYvBttD9GyH03mvQ9ttLNhzA/FljBb6Rr35SKrBawEWG2JLAVFcgitRCDOwIkQKkIcqK/aHjEZkzRBWdfkI8gIowA3AinE/NCUHVMKs7dL+OcNif8Y2ohTjGtarhXYCyPs329ofOmFkbv6Cpt3OeqKR37Nf4/Z+TO5HN9VeWBVOO+Rsz3jI/Mi57xyYgiLQVhsIa6uytUVOtmXPDT9A1NX6BhgROxGVC4X8OIe+t3bsfPyP3F7F0D+ur3y6rbGv7/k9V++0d+8vo8o90zzaFNdR/2FCulvVDf+B+Dg6yTMPtFqLT8e85Whs9WeutMts9VZ507MGMdGWLuEXFHxMAxIvxDubJtdd2Jvtc299cNSf/ESvVtNuV+HcAns/wGtSXg4hOMuVQAAAABJRU5ErkJggg=='},
            pt: {code: 'PT', name: 'Português', flag: 'data:image/png;base64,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'}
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
            const title = ({en:'Website language',el:'Γλώσσα ιστοτόπου',de:'Sprache der Website',fr:'Langue du site',it:'Lingua del sito',es:'Idioma del sitio web',pt:'Idioma do site'})[selected] || 'Website language';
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
            html[lang="es"] body:is(.is-about, :has(> .top-menu button[data-content="about"].is-active)) > .top-menu button[data-content="contact"]::before { content: "CONTACTO"; }
            html[lang="pt"] body:is(.is-about, :has(> .top-menu button[data-content="about"].is-active)) > .top-menu button[data-content="contact"]::before { content: "CONTACTO"; }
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
