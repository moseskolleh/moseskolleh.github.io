// ===================================================================
// FIELD TERMINAL — press ` or the footer button
// ===================================================================
// A hidden feature costs nothing until it is found: the core listens for
// the backtick and the footer button, and fetches this on the first press.
//
// Loaded on demand by script.js (mks.load('terminal')), whose ON-DEMAND
// MODULES section says when, and why it declares nothing at the top level.
// ===================================================================
(() => {
    const mks = window.mks;
    const toggleBtn = document.getElementById('terminalToggle');
    let overlay = null, screen = null, input = null, lastFocus = null;
    const history = [];
    let histIdx = -1;

    const print = (text, cls) => {
        const line = document.createElement('div');
        line.className = 'ft-row' + (cls ? ' ' + cls : '');
        line.textContent = text;
        screen.appendChild(line);
        screen.scrollTop = screen.scrollHeight;
    };

    const COMMANDS = {
        help: () => {
            print('available commands:');
            [['journey', 'the route, Freetown to Pavia'],
             ['projects', 'list the six projects'],
             ['drill', 'spud in a borehole right here'],
             ['co2', 'how much this visit weighed'],
             ['whoami', 'who runs this place'],
             ['cv', 'download the CV (PDF)'],
             ['map', 'fly to the journey map'],
             ['eco', 'toggle low-energy mode'],
             ['theme', 'toggle light/dark'],
             ['kushe', 'a greeting from Freetown'],
             ['clear', 'wipe the screen'],
             ['exit', 'close the terminal']
            ].forEach(([c, d]) => print(`  ${c.padEnd(10)} ${d}`));
        },
        whoami: () => {
            print('Moses Kolleh Sesay — geologist by training, sustainability analyst by conviction.');
            print('currently: Pavia, IT (45.1847° N, 9.1582° E). previously: see \'journey\'.');
        },
        journey: () => {
            [['2013–2019', 'Freetown, SL', '8.4657° N, 13.2317° W', 'BSc Geology · 164 water points'],
             ['2019–2021', 'Changsha, CN', '28.2282° N, 112.9388° E', 'MSc Industrial Engineering'],
             ['2023', 'Bonn, DE', '50.7374° N, 7.0982° E', 'UNDRR · 54 hazard systems'],
             ['2021–2024', 'Wageningen, NL', '51.9692° N, 5.6654° E', 'MSc Env. Sciences · 10,226 sub-basins'],
             ['2025–2026', 'Amsterdam, NL', '52.3676° N, 4.9041° E', 'Sustainable AI research'],
             ['2026–now', 'Pavia, IT', '45.1847° N, 9.1582° E', 'PhD · urban flood risk']
            ].forEach(s => print(`  ${s[0].padEnd(10)} ${s[1].padEnd(16)} ${s[2].padEnd(24)} ${s[3]}`));
            print('run \'map\' to fly the route.');
        },
        projects: () => {
            ['Flood-Resilient Wuppertal — don\'t let the Schwebebahn become a boat',
             'UN Disaster Risk Reduction — Sendai Framework data, Bonn',
             'Coastal Water Pollution — drivers across 10,226 sub-basins (MARINA-Multi, WUR); storylines for Africa\'s coasts',
             'Soft Path Water Management — beyond cement, steel and pipes',
             'Groundwater Potential Mapping — survey-sited holes: 70% struck water',
             'Sustainable AI Framework — Digital Society School × Ministry of Finance (2025–2026)'
            ].forEach((p, i) => print(`  [${i + 1}] ${p}`));
            print('cards in section 01 — RESEARCH & PROJECTS. the whole of each: case-studies.html');
        },
        co2: () => {
            const badge = document.getElementById('carbonBadgeText');
            print(badge ? badge.textContent : 'the scale is still warming up — scroll to the footer.');
            print('methodology: Resource Timing API × Sustainable Web Design model v3.');
            print('it weighs the bytes transferred, with a model that allocates data-centre, network and device energy per byte.');
        },
        drill: (args, done) => {
            const steps = [
                'spudding in… (a made-up log)',
                '── 12 m  laterite, red-brown, moist',
                '── 26 m  saprolite, weathered gabbro',
                '── 38 m  fractured gabbro — conductivity rising',
                'STRIKE 💧 water at 38 m. static level −6 m, yield looks good.',
                '(in the field records, 7/10 of the holes sited from the resistivity curve struck water — try reading one on the groundwater case study.)'
            ];
            if (!mks.motionOK()) { steps.forEach(s => print(s)); return; }
            let i = 0;
            const tick = () => {
                print(steps[i]);
                i++;
                if (i < steps.length) setTimeout(tick, 420);
                else done();
            };
            tick();
            return true; // async
        },
        cv: () => {
            print('fetching Moses_Kolleh_Sesay_CV.pdf …');
            // A CV download like any CV link's (count.js adds cv-download for those).
            if (typeof mks.track === 'function') { mks.track('cv-download-terminal'); mks.track('cv-download'); }
            const a = document.createElement('a');
            a.href = 'assets/Moses_Kolleh_Sesay_CV.pdf';
            a.download = '';
            document.body.appendChild(a);
            a.click();
            a.remove();
        },
        map: () => {
            close();
            const j = document.getElementById('journey');
            if (j) j.scrollIntoView({ behavior: mks.scrollMotion() });
        },
        eco: () => {
            const b = document.getElementById('ecoModeToggle');
            if (b) b.click();
            print('low-energy mode: ' + (document.body.classList.contains('eco-mode') ? 'on' : 'off'));
        },
        theme: () => {
            const b = document.querySelector('.theme-toggle');
            if (b) b.click();
            print('theme: ' + (document.documentElement.classList.contains('light-mode') ? 'light' : 'dark'));
        },
        kushe: () => {
            print('Kushe! Aw di bodi?');
            print('(Krio — "hello, how are you?". greetings from Freetown.)');
        },
        clear: () => { screen.innerHTML = ''; },
        exit: () => close()
    };

    const runCommand = (raw) => {
        const cmd = raw.trim().toLowerCase();
        print('moses@field:~$ ' + raw, 'ft-echo');
        if (!cmd) return;
        history.push(raw);
        histIdx = history.length;
        const [name, ...args] = cmd.split(/\s+/);
        const fn = COMMANDS[name];
        if (!fn) { print(`command not found: ${name} — try 'help'`, 'ft-err'); return; }
        input.disabled = true;
        const done = () => { input.disabled = false; input.focus(); };
        if (fn(args, done) !== true) done();
    };

    const build = () => {
        overlay = document.createElement('div');
        overlay.className = 'field-terminal';
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');
        overlay.setAttribute('aria-label', 'Field terminal');
        overlay.innerHTML = `
            <div class="ft-panel">
                <div class="ft-bar">
                    <span class="mono-label">field terminal — moseskolleh.github.io</span>
                    <button class="ft-close" aria-label="Close terminal">×</button>
                </div>
                <div class="ft-screen" aria-live="polite"></div>
                <form class="ft-line">
                    <label class="ft-prompt" for="ftInput">moses@field:~$</label>
                    <input id="ftInput" class="ft-input" type="text" aria-label="Terminal command" autocomplete="off" spellcheck="false" autocapitalize="off">
                </form>
            </div>`;
        document.body.appendChild(overlay);
        screen = overlay.querySelector('.ft-screen');
        input = overlay.querySelector('.ft-input');
        overlay.querySelector('.ft-close').addEventListener('click', close);
        overlay.addEventListener('pointerdown', (e) => { if (e.target === overlay) close(); });
        // aria-modal promises focus stays inside — trap Tab between the
        // dialog's two focusable controls (close button and prompt input)
        overlay.addEventListener('keydown', (e) => {
            if (e.key !== 'Tab') return;
            const focusables = [overlay.querySelector('.ft-close'), input]
                .filter(el => el && !el.disabled);
            if (!focusables.length) return;
            const first = focusables[0];
            const last = focusables[focusables.length - 1];
            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        });
        overlay.querySelector('.ft-line').addEventListener('submit', (e) => {
            e.preventDefault();
            runCommand(input.value);
            input.value = '';
        });
        input.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowUp' && history.length) {
                histIdx = Math.max(0, histIdx - 1);
                input.value = history[histIdx] || '';
                e.preventDefault();
            } else if (e.key === 'ArrowDown' && history.length) {
                histIdx = Math.min(history.length, histIdx + 1);
                input.value = history[histIdx] || '';
                e.preventDefault();
            }
        });
        print('FIELD TERMINAL');
        print('from bedrock to cloud. type \'help\' to see what\'s down here.');
        print('');
    };

    const open = () => {
        // Already open: a double press while the module was loading called
        // this twice, and the second saved the terminal's own input as the
        // place to return focus to — so Escape dropped focus on <body>.
        if (overlay && overlay.classList.contains('open')) return;
        if (!overlay) build();
        lastFocus = document.activeElement;
        overlay.classList.add('open');
        input.focus();
    };
    function close() {
        if (!overlay) return;
        overlay.classList.remove('open');
        if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    const isOpen = () => overlay && overlay.classList.contains('open');

    if (toggleBtn) toggleBtn.addEventListener('click', () => (isOpen() ? close() : open()));
    // Through the core's one key listener: Escape closes this before what
    // lies beneath, as does a backtick at its prompt (no command uses one).
    mks.onKey(['Escape', '`'], (e) => {
        if (!isOpen()) return false;
        if (e.key === '`') {
            if (e.target !== input || e.ctrlKey || e.metaKey || e.altKey) return false;
            e.preventDefault();
        }
        close();
        return true;
    }, mks.keyRank.terminal);

    // The core's trigger hands over to this the moment it exists.
    mks.terminal = { open, close, isOpen };
})();

// Tells the loader in script.js that this module is in place.
window.mks.loaded.terminal = true;
