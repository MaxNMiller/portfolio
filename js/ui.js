/*
 * Site chrome: panels, nav, info popup, contact form.
 *
 * Deliberately a classic script, not a module. js/work.js reads window.Portfolio
 * on `load` for #work/<id> deep links, and the background simulation is an ES
 * module behind a CDN importmap — if that CDN is blocked the module never runs.
 * Keeping the panel API here means a dead CDN costs you the fish, not the site.
 *
 * Talks to the simulation through a document event bus in one direction and a
 * null-checked window.PortfolioSim in the other, so a missing module is a no-op
 * rather than a TypeError.
 */
(function () {
    'use strict';

    var els = null;

    function E() {
        if (!els) {
            els = {
                canvas: document.getElementById('fishCanvas'),
                projects: document.getElementById('projectsPanel'),
                about: document.getElementById('aboutPanel'),
                contact: document.getElementById('contactPanel')
            };
        }
        return els;
    }

    // --- simulation pause contract -----------------------------------------
    // The canvas fades over 0.8s (css/style.css). Stop simulating once it is
    // fully hidden: rendering behind an open panel starves the main thread and
    // makes the panel transition stutter.
    var pauseTimer = null;

    function simSetPaused(paused) {
        document.dispatchEvent(new CustomEvent('portfolio:sim', {
            detail: { paused: paused }
        }));
    }

    // --- panels -------------------------------------------------------------
    function showPanel(panel) {
        // Clears the canvas fade, so it has to happen before we set it below or
        // switching panels flashes the fish back.
        hideAllPanels();

        E().canvas.classList.add('fadeout');

        setTimeout(function () { panel.classList.add('active'); }, 300);

        document.body.classList.add('panel-open');

        clearTimeout(pauseTimer);
        pauseTimer = setTimeout(function () { simSetPaused(true); }, 900);
    }

    function hideAllPanels() {
        var e = E();
        e.projects.classList.remove('active');
        e.about.classList.remove('active');
        e.contact.classList.remove('active');

        e.canvas.classList.remove('fadeout');
        document.body.classList.remove('panel-open');

        clearTimeout(pauseTimer);
        simSetPaused(false);
    }

    // Assigned at parse time, not inside DOMContentLoaded: js/work.js reads this
    // on `load`, and resolving elements lazily means there is no ordering question.
    window.Portfolio = {
        showWork: function () { showPanel(E().projects); },
        hidePanels: hideAllPanels
    };

    // --- wiring -------------------------------------------------------------
    function wire() {
        document.querySelectorAll('.nav-button').forEach(function (button, index) {
            button.addEventListener('click', function () {
                // The resume button is an anchor, not a panel trigger.
                if (button.classList.contains('resume-button')) return;

                if (index === 0) showPanel(E().projects);
                else if (index === 1) showPanel(E().about);
                else if (index === 2) showPanel(E().contact);
            });
        });

        document.querySelectorAll('.close-panel').forEach(function (button) {
            button.addEventListener('click', hideAllPanels);
        });

        wireInfoPopup();

        // Escape closes an open panel. A case study, if one is open, is closed
        // first by js/work.js, which stops the event before it reaches here.
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') hideAllPanels();
        });

        wireContactForm();
    }

    // --- info popup ---------------------------------------------------------
    function wireInfoPopup() {
        var infoButton = document.getElementById('infoButton');
        var infoPopup = document.getElementById('infoPopup');
        var infoCloseButton = document.getElementById('infoCloseButton');
        var readout = document.getElementById('simReadout');
        var readoutTimer = null;

        if (!infoButton || !infoPopup) return;

        // 2Hz, not per frame — a per-frame textContent write forces layout and
        // would cost the simulation a quality tier all by itself.
        function startReadout() {
            if (!readout || !window.PortfolioSim) return;
            stopReadout();
            tickReadout();
            readoutTimer = setInterval(tickReadout, 500);
        }

        function tickReadout() {
            var s = window.PortfolioSim.stats();
            readout.textContent = s.boids.toLocaleString() + ' boids · ' +
                s.schools + ' schools · ' +
                Math.round(s.fps) + ' fps · Q' + s.tier;
        }

        function stopReadout() {
            if (readoutTimer) { clearInterval(readoutTimer); readoutTimer = null; }
        }

        function open() { infoPopup.classList.add('active'); startReadout(); }
        function close() { infoPopup.classList.remove('active'); stopReadout(); }

        infoButton.addEventListener('click', open);

        if (infoCloseButton) infoCloseButton.addEventListener('click', close);

        document.addEventListener('click', function (event) {
            if (infoPopup.classList.contains('active') &&
                !infoPopup.contains(event.target) &&
                event.target !== infoButton &&
                !infoButton.contains(event.target)) {
                close();
            }
        });

        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape' && infoPopup.classList.contains('active')) close();
        });
    }

    // --- contact form -------------------------------------------------------
    function wireContactForm() {
        var contactForm = document.getElementById('contactForm');
        if (!contactForm) return;

        contactForm.addEventListener('submit', function (e) {
            e.preventDefault();

            var name = document.getElementById('name').value;
            var email = document.getElementById('email').value;
            var message = document.getElementById('message').value;

            // Here you would normally send the data to a server.
            console.log('Form submitted:', { name: name, email: email, message: message });

            alert('Thank you for your message! I will get back to you soon.');

            contactForm.reset();
            hideAllPanels();
        });
    }

    document.addEventListener('DOMContentLoaded', wire);
})();
