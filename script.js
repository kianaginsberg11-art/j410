function toggleNav() {
  const navLinks = document.querySelector(".nav-links");
  const hamburger = document.querySelector(".hamburger");

  if (!navLinks || !hamburger) return;

  navLinks.classList.toggle("open");
  hamburger.setAttribute("aria-expanded", navLinks.classList.contains("open") ? "true" : "false");
}

function playAudio(audioId) {
  const selectedAudio = document.getElementById(audioId);
  if (!selectedAudio) return;

  document.querySelectorAll("audio").forEach(audio => {
    if (audio !== selectedAudio) {
      audio.pause();
      audio.currentTime = 0;
    }
  });

  if (selectedAudio.paused) {
    selectedAudio.play();
  } else {
    selectedAudio.pause();
  }
}

function showPage(id) {
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
  const target = document.getElementById("page-" + id);
  if (target) {
    target.classList.add("active");
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  // Pause any playing audio when leaving the audio page
  if (id !== "audio") {
    document.querySelectorAll("audio").forEach(a => { a.pause(); a.currentTime = 0; });
  }
  // Re-init kotel wall when navigating to it
  if (id === "kotel") {
    setTimeout(function () {
      reloadNotes && reloadNotes();
    }, 50);
  }
}

// Wire all data-page links (nav, logo, hero button)
document.addEventListener("click", function (e) {
  const el = e.target.closest("[data-page]");
  if (!el) return;
  e.preventDefault();
  const pageId = el.getAttribute("data-page");
  showPage(pageId);
  document.querySelector(".nav-links")?.classList.remove("open");
  document.querySelector(".hamburger")?.setAttribute("aria-expanded", "false");
});

document.addEventListener("play", function (e) {
  if (e.target.tagName !== "AUDIO") return;
  document.querySelectorAll("audio").forEach(audio => {
    if (audio !== e.target) audio.pause();
  });
}, true);

const backToTopBtn = document.getElementById("back-to-top");

window.addEventListener("scroll", () => {
  if (!backToTopBtn) return;
  backToTopBtn.style.display = window.scrollY > 300 ? "block" : "none";
});

backToTopBtn?.addEventListener("click", () => {
  showPage("home");
});

// ── Kotel Wall ──────────────────────────────────────────────
(function () {
  const NOTE_W    = 58;
  const NOTE_H    = 70;
  const PAD       = 20;
  const MAX_NOTES = 60;

  function getSavedNotes() {
    try { return JSON.parse(localStorage.getItem('kotelNotes') || '[]'); }
    catch { return []; }
  }

  function noteCoords(data, wall) {
    const W = wall.clientWidth;
    const H = wall.clientHeight;
    const x = Math.max(PAD, Math.min(
      Math.round(data.xFrac * (W - NOTE_W - PAD * 2)),
      W - NOTE_W - PAD
    ));
    const y = Math.max(PAD, Math.min(
      Math.round(data.yFrac * (H - NOTE_H - PAD * 2)),
      H - NOTE_H - PAD
    ));
    return { x, y };
  }

  function renderNote(data, animate) {
    const wall = document.getElementById('kotelWall');
    if (!wall) return;
    const { x, y } = noteCoords(data, wall);

    const note = document.createElement('div');
    note.className   = 'kotel-note';
    note.textContent = data.text;
    note.style.left  = x + 'px';
    note.style.top   = y + 'px';
    note.style.transform = `rotate(${data.rot}deg)`;

    if (animate) {
      note.style.opacity    = '0';
      note.style.transform  = `rotate(${data.rot}deg) scale(0.5)`;
      note.style.transition = 'opacity 0.35s ease, transform 0.35s ease';
      wall.appendChild(note);
      requestAnimationFrame(() => requestAnimationFrame(() => {
        note.style.opacity   = '1';
        note.style.transform = `rotate(${data.rot}deg) scale(1)`;
      }));
    } else {
      wall.appendChild(note);
    }
  }

  function reloadNotes() {
    const wall = document.getElementById('kotelWall');
    if (!wall) return;
    wall.querySelectorAll('.kotel-note').forEach(n => n.remove());
    getSavedNotes().forEach(n => renderNote(n, false));
  }
  window.reloadNotes = reloadNotes;

  function addNote() {
    const input = document.getElementById('kotelInput');
    const wall  = document.getElementById('kotelWall');
    if (!input || !wall) return;

    const text = input.value.trim();
    if (!text) return;

    const xFrac = 0.04 + Math.random() * 0.88;
    const yFrac = 0.68 + Math.random() * 0.24;
    const rot   = (Math.random() - 0.5) * 14;

    const data = { text, xFrac, yFrac, rot };
    renderNote(data, true);

    const saved = getSavedNotes();
    if (saved.length >= MAX_NOTES) saved.shift();
    saved.push(data);
    try { localStorage.setItem('kotelNotes', JSON.stringify(saved)); } catch {}

    input.value = '';
    const cc = document.getElementById('kotelCharCount');
    if (cc) cc.textContent = '0 / 120';
  }

  window.addEventListener('load', function () {
    reloadNotes();

    document.getElementById('kotelSubmit')
      ?.addEventListener('click', addNote);

    document.getElementById('kotelClear')
      ?.addEventListener('click', function () {
        if (!confirm('Remove all notes from the wall?')) return;
        try { localStorage.removeItem('kotelNotes'); } catch {}
        document.querySelectorAll('#kotelWall .kotel-note').forEach(n => n.remove());
      });

    const input = document.getElementById('kotelInput');
    if (input) {
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); addNote(); }
      });
      input.addEventListener('input', function () {
        const cc = document.getElementById('kotelCharCount');
        if (cc) cc.textContent = input.value.length + ' / 120';
      });
    }

    let resizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(reloadNotes, 200);
    });
  });
}());
