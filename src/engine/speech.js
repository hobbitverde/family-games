// Says spelling words out loud with the phone's own voice (English or Spanish).
export function createSpeech(win = globalThis, isMuted = () => false) {
  const synth = win && win.speechSynthesis, Utter = win && win.SpeechSynthesisUtterance;
  if (!synth || !Utter) return { available: false, can: () => false, say() {}, unlock() {} };
  let voices = []; const unlocked = new Set();
  const load = () => { try { voices = synth.getVoices() || []; } catch { voices = []; } };
  load();
  try { if (synth.addEventListener) synth.addEventListener('voiceschanged', load); else synth.onvoiceschanged = load; } catch { /* ignore */ }
  // Spanish: a Mexican voice first, if the phone has one.
  const code = (v) => (v.lang || '').toLowerCase().replace('_', '-');
  const pick = (lang) => (lang === 'es' && voices.find((v) => code(v).startsWith('es-mx'))) || voices.find((v) => code(v).startsWith(lang));
  return {
    get available() { return !!(pick('en') || pick('es')); },
    can: (lang) => !isMuted() && !!pick(lang),
    // iPhones only allow speech after it is first used inside a tap. Which end of the tap counts varies, so both are used once.
    unlock(when = 'down') {
      if (unlocked.has(when)) return; unlocked.add(when);
      try { const u = new Utter(''); u.volume = 0; synth.speak(u); } catch { /* ignore */ }
    },
    say(word, lang) {
      if (isMuted()) return;
      const v = pick(lang); if (!v) return;
      try { synth.cancel(); const u = new Utter(word); u.voice = v; u.lang = v.lang; u.rate = 0.8; synth.speak(u); } catch { /* ignore */ }
    },
  };
}
