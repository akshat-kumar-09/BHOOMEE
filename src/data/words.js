/* ════════════════════════════════════════════════════════════════
   WORDS for what happens between you and another being.

   Real words from many languages, because English runs out. `pull` says
   which feelings a word answers to, strongest first; `forms` are the
   sides of Mother (data/zoo.js) it sits closest to.
═══════════════════════════════════════════════════════════════════ */

export const PULLS = [
  { id: "soft", say: "It softened me" },
  { id: "quiet", say: "It made me quiet" },
  { id: "smile", say: "It made me smile" },
  { id: "small", say: "It was bigger than me" },
  { id: "held", say: "I felt less alone" },
  { id: "awake", say: "It woke me up" },
  { id: "ache", say: "It hurt a little" },
  { id: "seen", say: "They saw me" },
];

const w = (word, lang, means, pull, forms = "") => ({
  id: word.toLowerCase().normalize("NFD").replace(/[^a-z]/g, ""), word, lang, means, pull: pull.split(" "), forms: forms.split(" ").filter(Boolean),
});

export const WORDS = [
  w("Anukampā", "Sanskrit", "your heart trembling along with someone else's", "soft ache", "daya shraddha"),
  w("Karuṇā", "Sanskrit", "sorrow for another that wants to help", "ache soft", "daya kshudha"),
  w("Maitrī", "Sanskrit", "friendship offered to every living thing", "held smile", "jati shanti"),
  w("Muditā", "Sanskrit", "being happy because they are happy", "smile", "vritti tushti"),
  w("Upekṣā", "Sanskrit", "a calm that nothing needs to disturb", "quiet", "kshanti shanti"),
  w("Vismaya", "Sanskrit", "astonishment that such a thing exists at all", "small awake", "vishnumaya kanti"),
  w("Sneha", "Sanskrit", "affection that clings gently, like oil", "soft held", "jati"),
  w("Vātsalya", "Sanskrit", "the tenderness a cow has for her calf", "soft", "matri nidra"),
  w("Darśana", "Sanskrit", "seeing the sacred, and being seen by it", "seen quiet", "chetana chhaya"),
  w("Praṇāma", "Sanskrit", "bowing before you have decided to", "small quiet", "shakti shraddha"),
  w("Ekatva", "Sanskrit", "oneness; the line between you going missing", "held seen quiet", "chetana jati"),
  w("Viraha", "Sanskrit", "love, felt through distance", "ache", "trishna smriti"),
  w("Mauna", "Sanskrit", "a silence you choose to stay in", "quiet", "chhaya lajja"),
  w("Spanda", "Sanskrit", "the tiny pulse of life under everything", "awake", "chetana shakti"),
  w("Līlā", "Sanskrit", "the universe playing, for no reason", "smile awake", "vritti bhranti"),
  w("Abhaya", "Sanskrit", "nothing left to be afraid of", "held awake", "shakti"),
  w("Sahṛdaya", "Sanskrit", "one who shares the same heart", "seen held", "buddhi jati"),
  w("Ahiṃsā", "Sanskrit", "no wish left to hurt anything", "soft quiet", "shanti lajja"),
  w("Apnāpan", "Hindi", "the feeling that someone is your own", "held seen", "buddhi jati daya"),
  w("Mamtā", "Hindi", "a mother's love, wherever it turns up", "soft held", "matri"),
  w("Sukūn", "Urdu", "everything in you finally settling", "quiet held", "nidra shanti tushti"),
  w("Ḥanān", "Arabic", "a tenderness that leans towards someone", "soft", "daya matri"),
  w("Uns", "Arabic", "ease in the company of one you trust", "held quiet", "shanti"),
  w("Mono no aware", "Japanese", "a gentle ache, because this will pass", "ache quiet", "shraddha kanti"),
  w("Yūgen", "Japanese", "a depth you can feel but not explain", "small quiet", "vishnumaya chhaya"),
  w("Natsukashii", "Japanese", "the warmth of something you had forgotten", "smile ache held", "smriti"),
  w("Hiraeth", "Welsh", "longing for a home you can't return to", "ache", "smriti trishna"),
  w("Cwtch", "Welsh", "a hug that is also a safe place", "held soft", "matri nidra"),
  w("Dùthchas", "Scottish Gaelic", "belonging to the land, and it to you", "held", "lakshmi jati"),
  w("Coorie", "Scots", "to nestle in close, out of the cold", "soft smile", "nidra"),
  w("Saudade", "Portuguese", "missing something, and loving the missing", "ache", "trishna"),
  w("Ehrfurcht", "German", "awe with a little fear in it", "small", "shakti chhaya"),
  w("Geborgenheit", "German", "being completely sheltered", "held", "matri"),
  w("Gigil", "Tagalog", "so lovely you want to squeeze it", "smile", "bhranti vritti"),
  w("Ubuntu", "Zulu", "I am, because we are", "held", "jati daya"),
  w("Hineni", "Hebrew", "here I am, all of me", "awake seen", "chetana"),
  w("Storgē", "Greek", "the love that runs in a family", "soft seen", "buddhi matri"),
  w("Thauma", "Greek", "the wonder that makes you start asking", "awake small", "vishnumaya bhranti buddhi"),
  w("Recognition", "English", "oh. It's you.", "seen", "buddhi chetana"),
  w("Kinship", "English", "different bodies, same blood", "seen held", "buddhi jati"),
  w("Hush", "English", "the noise in you stopping by itself", "quiet", "kshanti nidra"),
  w("Reverence", "English", "wanting to lower your voice", "small quiet", "shakti kanti"),
  w("Delight", "English", "joy that got in before you could stop it", "smile", "vritti kanti"),
  w("Humility", "English", "being small, and not minding", "small", "kshanti lakshmi"),
  w("Aliveness", "English", "remembering you are an animal too", "awake", "shakti kshudha vritti"),
  w("Unease", "English", "something in you knows they should have more sky", "ache awake", "shakti chhaya trishna"),
  w("Shyness", "English", "being looked at by someone who wants nothing", "seen soft", "lajja"),
  w("Gratitude", "English", "knowing something was given to you", "held soft", "lakshmi tushti"),
];

// Every word, closest first. A word you've already given away today steps
// back, so each being gets their own.
export function wordsFor(pull, form, used = []) {
  const score = (x) => {
    const at = x.pull.indexOf(pull);
    return (at < 0 ? 0 : 6 - at * 1.5) + (x.forms.includes(form) ? 2.5 - x.forms.indexOf(form) * 0.3 : 0) - (used.includes(x.id) ? 5 : 0);
  };
  return [...WORDS].sort((a, b) => score(b) - score(a));
}
