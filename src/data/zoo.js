/* ════════════════════════════════════════════════════════════════
   THE ZOO MISSION — what Mother knows by heart.

   FORMS: Devi Mahatmya, chapter 5. The gods bow to the Goddess "who
   lives in all beings as…" and name 21 forms. Every animal you meet
   shows you one. Between them, the animals below carry all 21.

   ANIMALS: species Edinburgh Zoo lists or has reported on. Written in
   advance so the mission still works with no signal. Animals move, so
   the page never promises that one is on show today.

   TEXTS: the Sanskrit is quoted; the English is our own plain meaning,
   not a published translation.
═══════════════════════════════════════════════════════════════════ */

// id, word, Devanagari, meaning, colour (white text must read on it)
const form = (id, word, deva, meaning, color) => ({ id, word, deva, meaning, color });
export const FORMS = [
  form("vishnumaya", "viṣṇumāyā", "विष्णुमायेति शब्दिता", "mystery", "#4B3F72"),
  form("chetana", "cetanā", "चेतनेत्यभिधीयते", "consciousness", "#8A5A12"),
  form("buddhi", "buddhi", "बुद्धिरूपेण संस्थिता", "intelligence", "#2F5D8A"),
  form("nidra", "nidrā", "निद्रारूपेण संस्थिता", "sleep", "#3D4C7A"),
  form("kshudha", "kṣudhā", "क्षुधारूपेण संस्थिता", "hunger", "#8C4A2D"),
  form("chhaya", "chāyā", "छायारूपेण संस्थिता", "shadow", "#3B3A34"),
  form("shakti", "śakti", "शक्तिरूपेण संस्थिता", "strength", "#A23B22"),
  form("trishna", "tṛṣṇā", "तृष्णारूपेण संस्थिता", "thirst", "#9A5B14"),
  form("kshanti", "kṣānti", "क्षान्तिरूपेण संस्थिता", "patience", "#4C6B3A"),
  form("jati", "jāti", "जातिरूपेण संस्थिता", "belonging", "#1E5F8C"),
  form("lajja", "lajjā", "लज्जारूपेण संस्थिता", "modesty", "#7A5A68"),
  form("shanti", "śānti", "शान्तिरूपेण संस्थिता", "peace", "#3E6B6A"),
  form("shraddha", "śraddhā", "श्रद्धारूपेण संस्थिता", "faith", "#35618E"),
  form("kanti", "kānti", "कान्तिरूपेण संस्थिता", "radiance", "#B0405E"),
  form("lakshmi", "lakṣmī", "लक्ष्मीरूपेण संस्थिता", "abundance", "#2D6B22"),
  form("vritti", "vṛtti", "वृत्तिरूपेण संस्थिता", "activity", "#1F6F78"),
  form("smriti", "smṛti", "स्मृतिरूपेण संस्थिता", "memory", "#5B4A8A"),
  form("daya", "dayā", "दयारूपेण संस्थिता", "compassion", "#A3485A"),
  form("tushti", "tuṣṭi", "तुष्टिरूपेण संस्थिता", "contentment", "#7A6A1E"),
  form("matri", "mātṛ", "मातृरूपेण संस्थिता", "mother", "#9C4668"),
  form("bhranti", "bhrānti", "भ्रान्तिरूपेण संस्थिता", "illusion", "#A04A1C"),
];
export const formOf = (id) => FORMS.find((f) => f.id === id) || FORMS[1];

/* Roughly how long ago this animal and you last shared a mother, in
   millions of years. Rounded; published estimates differ. Kept here, not
   asked of the AI, so the number is never improvised. */
export const KIN = {
  ape: 6, monkey: 30, rodent: 90, hoofed: 95, carnivore: 95, xenarthran: 100, elephant: 100, bat: 95,
  marsupial: 160, monotreme: 180, bird: 320, reptile: 320, amphibian: 350, fish: 430, invertebrate: 600,
};

export const ELEMENTS = [
  { id: "earth", word: "Pṛthvī", name: "Earth", color: "#7A4B2A" },
  { id: "water", word: "Jala", name: "Water", color: "#1E5F8C" },
  { id: "fire", word: "Agni", name: "Fire", color: "#B5451F" },
  { id: "air", word: "Vāyu", name: "Air", color: "#3E6B6A" },
  { id: "space", word: "Ākāśa", name: "Space", color: "#4B3F72" },
];

export const TEXTS = {
  prithvi: { deva: "माता भूमिः पुत्रो अहं पृथिव्याः", roman: "mātā bhūmiḥ putro ahaṃ pṛthivyāḥ", meaning: "The Earth is my mother. I am her child.", source: "Atharva Veda 12.1.12" },
  isha: { deva: "यस्तु सर्वाणि भूतान्यात्मन्येवानुपश्यति", roman: "yas tu sarvāṇi bhūtāny ātmany evānupaśyati", meaning: "Whoever sees all beings in their own Self, and their Self in all beings, turns away from no one.", source: "Isha Upanishad 6" },
  gita: { deva: "सूत्रे मणिगणा इव", roman: "sūtre maṇi-gaṇā iva", meaning: "Everything is strung on me, like pearls on one thread.", source: "Bhagavad Gita 7.7" },
  tat: { deva: "तत्त्वमसि", roman: "tat tvam asi", meaning: "That is what you are.", source: "Chandogya Upanishad 6.8.7" },
  prajna: { deva: "प्रज्ञानं ब्रह्म", roman: "prajñānaṃ brahma", meaning: "All that breathes, all that walks and all that flies is guided by consciousness. Consciousness is Brahman.", source: "Aitareya Upanishad 3.3" },
  equal: { deva: "समं सर्वेषु भूतेषु तिष्ठन्तं परमेश्वरम्", roman: "samaṃ sarveṣu bhūteṣu tiṣṭhantaṃ parameśvaram", meaning: "The one who truly sees, sees the same presence living equally in every being.", source: "Bhagavad Gita 13.28" },
};

/* says    Mother, in her own voice, about why she made them
   made    how evolution got here: [when, what]
   from    the five elements, as this body really uses them
   teach   the side of her you can take home
   BOND    something to do with your own body, right there, that shows
           what the two of you share. This is the heart of a meeting.
   watch   what to look for in one quiet minute                          */
const BOND = {
  gentoo: "Open your hand. Imagine holding out one small stone, the best you could find. That is how a gentoo says: stay with me.",
  king: "Feel the weight on your feet. Now imagine something precious resting there, and not putting it down, because someone is coming back.",
  rockhopper: "Close your eyes and walk home in your mind, every turn. They can do that across an ocean.",
  koala: "Look at your fingertip. Those fine lines are on theirs too. You each found the same way to hold on.",
  sloth: "Let your shoulders drop. Breathe out for as long as you can. This is the speed they live at, all their life.",
  lion: "Unclench your jaw. Someone this strong still spends most of the day resting. So can you.",
  tiger: "Hold still and listen to what's behind you. They probably noticed you before you noticed them.",
  giraffe: "Touch the back of your neck. Seven bones. In all that height, they have seven too.",
  redpanda: "For one breath, don't be your name, or your job, or your story. They have never needed any of it.",
  sunbear: "Put a hand on your chest. They wear their sun there, on the outside. Yours is underneath.",
  capybara: "Soften your belly. Ask nothing of whoever is next to you. That's all they do, and everyone comes closer.",
  wallaby: "Put a hand on your belly. You began in the dark, inside someone, close to her heart. So did they.",
  meerkat: "Think of who stayed awake so that you could sleep. Somebody did. Somebody here is doing it now.",
  chimpanzee: "Hold up your hand. The thumb, the nails, the lines. Now look at theirs. That is your cousin.",
  pygmyhippo: "Think of one thing about you that nobody knows. You don't have to tell me. They never explain themselves either.",
  wartypig: "Breathe in slowly through your nose. Somewhere under the cold there is soil. They can read that smell like a letter.",
  anteater: "Think of something you love. Now imagine one taste, and walking away so that it can grow back.",
  pallas: "Look just beside them, not at them. You know what it is to want to be left alone.",
  gelada: "Look down. Find one blade of grass and really see it. They do this all day, and it is enough.",
  otter: "Close your eyes and rub your fingertips together. That is how they read the riverbed.",
  flamingo: "Look at your hand. It is built from everything you ever ate. So is their pink. You both became what you took in.",
  dove: "Put a hand on your heart. In the wild, there are none of them left. This one is alive because strangers cared.",
};
const A = (id, name, latin, group, form, text, says, made, from, teach, watch, wild) => ({
  id, name, latin, group, form, text, says, made, teach, watch, wild, bond: BOND[id],
  from: Object.fromEntries(ELEMENTS.map((e, i) => [e.id, from[i]])),
});

export const ANIMALS = [
  A("gentoo", "Gentoo penguin", "Pygoscelis papua", "bird", "jati", "gita",
    "I took the sky away from them and gave them each other.",
    [["320 million years ago", "Your family and theirs part ways. Theirs will become reptiles, then birds."], ["Over 60 million years ago", "A seabird stops flying through air and starts flying through water."], ["Slowly, in cold seas", "Wings stiffen into flippers. Light bones turn dense, so they can sink."], ["Now", "The fastest swimming penguin there is, with a white ribbon over the eyes."]],
    ["Heavy, solid bones, so the sea doesn't push them back up.", "They drink seawater. A gland above the eyes takes out the salt.", "Two parents take turns keeping one egg warm.", "Air held under the feathers is their winter coat.", "A nest is one pecking distance from the next. Close, never touching."],
    "Belonging is made of small gifts. A gentoo gives a pebble, and a home begins.", "Find two who belong together. How can you tell?", "Least concern overall, though some colonies are shrinking."),
  A("king", "King penguin", "Aptenodytes patagonicus", "bird", "shraddha", "prithvi",
    "I asked them to stand in the wind and believe. They did.",
    [["320 million years ago", "You and they still have the same mother."], ["Over 60 million years ago", "Their ancestors give up the sky for the sea."], ["As the south froze", "Bodies grow large and round, because big things lose heat slowly."], ["Now", "They raise a chick for over a year, straight through the winter."]],
    ["They build no nest. The egg rests on their own two feet.", "They dive hundreds of metres down for lanternfish.", "A warm fold of belly skin closes over the egg like a blanket.", "In the whole crowd, a chick knows its parent by voice.", "They stand for weeks, waiting for the other one to come home."],
    "Faith isn't loud. It is standing still because you know who is coming back.", "Look at the feet. Everything precious to them has rested there.", "Least concern, but warming seas are moving their food further away."),
  A("rockhopper", "Northern rockhopper penguin", "Eudyptes moseleyi", "bird", "smriti", "isha",
    "I made the whole ocean look the same, then gave them the way home.",
    [["320 million years ago", "One small egg-laying animal is ancestor to you both."], ["Over 60 million years ago", "Penguins leave the air."], ["On lonely volcanic islands", "Strong legs win. The best jumpers reach the safest ledges."], ["Now", "Yellow brows, red eyes, and a few remote islands to call home."]],
    ["Claws that grip wet rock, hop after hop.", "Months at sea without touching land.", "A temper far bigger than their body.", "Long yellow feathers, made to be shaken at someone you love.", "They cross open ocean and come back to the same colony."],
    "Memory is love that knows the way. You can go far and still return.", "Watch one decide to jump. See the pause before it.", "Endangered. Almost all live on Tristan da Cunha and Gough Island."),
  A("koala", "Queensland koala", "Phascolarctos cinereus", "marsupial", "nidra", "tat",
    "Everyone else was running, so I made one who rests.",
    [["160 million years ago", "Your line and the pouched animals part ways."], ["Over 20 million years ago", "Koala ancestors live in Australia's wet forests."], ["As the land dried", "Eucalyptus spreads. Its leaves are poisonous, and almost nobody wants them."], ["Now", "They eat what no one else will, and sleep while their body does the work."]],
    ["Fingerprints so like yours they are hard to tell apart.", "Nearly all their water comes from leaves.", "So little energy in a leaf that they rest up to 20 hours a day.", "They smell each leaf before they trust it.", "One tree fork is a whole bedroom."],
    "Rest is not laziness. It is how hard things get digested.", "Count the breaths of a sleeping koala. Let yours slow down too.", "Vulnerable. They lose trees to clearing, fire and drought."),
  A("sloth", "Linne's two-toed sloth", "Choloepus didactylus", "xenarthran", "kshanti", "prajna",
    "I was never in a hurry. Look, here is the proof.",
    [["100 million years ago", "Your family and theirs part ways."], ["While South America was an island", "Sloths thrive there. Some later grow as big as elephants and walk on the ground."], ["About 10,000 years ago", "The giants vanish. The slow ones in the trees stay."], ["Now", "They survive by being so still that hunters look straight past them."]],
    ["Hooked claws hold them up even while they sleep.", "In rainforest, their wet fur grows tiny green algae.", "They let their body cool and warm with the day.", "One slow breath, then a long nothing.", "They live upside down. Their sky is your ground."],
    "Patience is a way to survive. What doesn't rush is often left in peace.", "Wait for one movement. However long it takes.", "Least concern, as long as the forest stands."),
  A("lion", "Asiatic lion", "Panthera leo", "carnivore", "shakti", "equal",
    "I gave them strength, and then I taught them to lie down with it.",
    [["95 million years ago", "You and they share a small, furry mother."], ["Over 10 million years ago", "The big cats branch away from the other cats."], ["Until a few centuries ago", "Lions live from the Middle East across to India."], ["Now", "In the wild, Asiatic lions live only around Gir, in Gujarat."]],
    ["Muscle made from everything the grass fed first.", "They drink when it's there and get by when it isn't.", "A short burst, then hours of rest.", "A roar that travels for kilometres.", "A fold of skin along the belly, the mark of the Asiatic lion."],
    "Real strength mostly rests. It doesn't need to prove itself all day.", "Look at the paws while they're relaxed. All that power, put down.", "Nearly lost a century ago. Protected, they came back to several hundred."),
  A("tiger", "Sumatran tiger", "Panthera tigris sumatrae", "carnivore", "chhaya", "equal",
    "I painted the forest's shadows on them, so the forest could walk.",
    [["95 million years ago", "One mother, two futures: yours and theirs."], ["Millions of years ago in Asia", "Tigers become the largest of all cats."], ["As the seas rose", "Sumatra is cut off. Its tigers grow smaller and darker, with closer stripes."], ["Now", "The last island tiger. Java's and Bali's are gone."]],
    ["Soft pads, so the ground never gives them away.", "Partly webbed toes. They love to swim.", "Orange to you. To a deer, just more green.", "Whiskers that read the dark.", "Each needs a huge, quiet piece of forest."],
    "Shadow belongs to me too. Not everything true wants to be seen.", "Find where the stripes stop looking like stripes and start looking like grass.", "Critically endangered. Only a few hundred remain in the wild."),
  A("giraffe", "Nubian giraffe", "Giraffa camelopardalis camelopardalis", "hoofed", "chetana", "prajna",
    "I wanted to look out over my own land, so I grew eyes up there.",
    [["95 million years ago", "You share a mother no bigger than a shrew."], ["Over 15 million years ago", "Their ancestors look more like deer, with shorter necks."], ["Neck by neck", "The same seven neck bones you have, each one stretched longer."], ["Now", "The tallest animal alive, and among the lightest sleepers."]],
    ["Seven neck bones. You have seven too.", "They bend all the way down to drink, and special vessels protect the brain.", "A mighty heart pushes blood up that long neck.", "One long breath down a very long windpipe.", "They see further across the plain than anyone else."],
    "Be awake. To be conscious is to lift your head and really look.", "Meet their eyes for a moment. Someone is looking back.", "One of the most threatened giraffes. Few remain in the wild."),
  A("redpanda", "Red panda", "Ailurus fulgens", "carnivore", "bhranti", "tat",
    "I left no note. Let them guess what it is.",
    [["95 million years ago", "Their mother is your mother."], ["Over 25 million years ago", "Their own branch splits off, near raccoons and weasels."], ["Long after", "Relatives spread across Asia, Europe and America, then disappear."], ["Now", "The only one left in its family. Not a bear, not a raccoon, not a cat."]],
    ["A wrist bone that works like a thumb, for holding bamboo.", "They lick dew and snow from the leaves.", "Red as the moss on the trees where they hide.", "They can taste the air with the underside of the tongue.", "Their tail is a blanket they carry with them."],
    "Names are only our guesses. What you are is older than what you're called.", "Look at the tail. Count the rings, if they let you.", "Endangered. Mountain forests in the Himalayas are being cut up."),
  A("sunbear", "Malayan sun bear", "Helarctos malayanus", "carnivore", "trishna", "isha",
    "I hid sweetness inside hard wood and made someone who wouldn't give up.",
    [["95 million years ago", "You part from the same mother."], ["Around 20 million years ago", "The first true bears appear."], ["In the hot southern forests", "One bear stays small, with thin fur and a very long tongue."], ["Now", "The smallest bear, wearing a sunrise on its chest."]],
    ["Curved claws that open logs and termite nests.", "Forest fruit gives them much of their water.", "A golden patch on the chest, different on every one.", "They follow a smell through the trees to honey.", "Seeds they drop become trees somewhere new."],
    "Longing isn't wrong. Follow it gently and it will plant a forest behind you.", "Look for the sun on the chest. Everyone wears their own.", "Vulnerable. Forest loss and trapping are the danger."),
  A("capybara", "Capybara", "Hydrochoerus hydrochaeris", "rodent", "shanti", "isha",
    "I made one with no enemies in the heart, and everyone came to sit beside them.",
    [["90 million years ago", "Rodents are close family. You split quite late."], ["About 40 million years ago", "Small rodents somehow cross the sea to South America."], ["Beside the wetlands", "One line grows huge, living on grass and water."], ["Now", "The largest rodent on Earth, a giant cousin of the guinea pig."]],
    ["Teeth that never stop growing, because grass never stops wearing them down.", "They can stay under for minutes, and even doze in water.", "Warm days are spent in the shallows, keeping cool.", "Eyes, ears and nose sit high, so they breathe while hidden.", "Birds often ride on their backs. There's room."],
    "Peace is something you do with your whole body, and others can feel it.", "Who is sitting near whom? Notice how little they ask of each other.", "Least concern. They need healthy rivers and wetlands."),
  A("wallaby", "Swamp wallaby", "Wallabia bicolor", "marsupial", "matri", "prithvi",
    "I am a mother, so I put a small door in them that opens onto me.",
    [["160 million years ago", "Mothers go two ways: a long womb, or a pouch."], ["In ancient Australia", "Pouched animals fill a whole continent."], ["As the forests opened", "Hopping becomes the cheapest way to travel far."], ["Now", "A dark, quiet wallaby who can be feeding one young while growing the next."]],
    ["Long feet, pushing the ground away.", "A newborn the size of a bean climbs to the milk by itself.", "Tendons save the energy of one hop for the next.", "Each hop helps push the breath in and out.", "The pouch: a room inside a mother, with a view."],
    "To mother is to make space. Anyone can do it, for anyone.", "Look at the belly. Is somebody peeking out?", "Least concern in eastern Australia."),
  A("meerkat", "Meerkat", "Suricata suricatta", "carnivore", "daya", "gita",
    "I made them too small to live alone, so they learned to care.",
    [["95 million years ago", "You were one family."], ["Over 20 million years ago", "The mongooses set out on their own path."], ["In the dry Kalahari", "Alone, they get eaten. Together, somebody is always watching."], ["Now", "One stands guard while the rest eat. Then they swap."]],
    ["They dig for most of what they eat.", "Nearly all their water comes from food.", "Dark belly skin, turned to the morning sun to warm up.", "Different alarm calls for danger above and danger below.", "Dark eye patches cut the glare, so they can watch the sky."],
    "Compassion is taking your turn to stand up so that others can look down.", "Find the one on watch. Stay until they change over.", "Least concern."),
  A("chimpanzee", "Chimpanzee", "Pan troglodytes", "ape", "buddhi", "tat",
    "I told one story in two voices. You are the other voice.",
    [["Over 6 million years ago", "One mother has children who go two ways. One way leads to you."], ["In the forests", "Hands stay strong for climbing. Minds grow for friendship."], ["Across generations", "Mothers show the young how to use tools, and each group has its own ways."], ["Now", "Your closest living family, along with the bonobo."]],
    ["Hands like yours, with nails and lines on the palms.", "They chew leaves into sponges to drink from.", "Anger, grief and laughter all live in them.", "A hoot that begins softly and ends as a whole crowd.", "They can think about what someone else knows."],
    "Intelligence grew so that we could be with each other. Use it for that.", "Watch the hands. Then look at your own.", "Endangered. Forest loss, hunting and disease."),
  A("pygmyhippo", "Pygmy hippo", "Choeropsis liberiensis", "hoofed", "vishnumaya", "prajna",
    "Some of my children I simply don't mention.",
    [["95 million years ago", "The same mother holds you both."], ["Over 50 million years ago", "One family divides. Some go to sea and become whales."], ["In West African forest", "One stays small, quiet and alone by the streams."], ["Now", "So secret that very few people ever see one in the wild."]],
    ["They walk tunnels through the undergrowth.", "Their closest living relatives, after the big hippo, are whales.", "They mostly stir after the sun has gone.", "Ears and nostrils close when they go under.", "They live alone, and that is enough."],
    "You don't have to solve me. Leave some of the mystery where it is.", "Look at the skin. It makes its own oily shine, like a night forest after rain.", "Endangered. Perhaps 2,000 to 2,500 left in the wild."),
  A("wartypig", "Visayan warty pig", "Sus cebifrons", "hoofed", "lakshmi", "prithvi",
    "My gardener. Nobody thanks them, and everything grows.",
    [["95 million years ago", "You have one mother."], ["As pigs spread through Asia", "Some reach the islands of the Philippines."], ["When the seas rose", "Islands become separate worlds, each with its own pig."], ["Now", "Males grow a wild crest of hair, a proper punk mohawk."]],
    ["Their nose turns the soil so that seeds can wake up.", "Mud is sunscreen and a cool bath in one.", "Piglets sleep in a warm pile.", "They smell food through the earth itself.", "They clear small gaps where light can reach a seedling."],
    "Abundance comes from someone willing to get their nose dirty.", "Watch the snout. It's a hand, an eye and a spade.", "Critically endangered. Gone from most of their home islands."),
  A("anteater", "Giant anteater", "Myrmecophaga tridactyla", "xenarthran", "kshudha", "equal",
    "I gave them a great hunger, and the sense to leave before it's all gone.",
    [["100 million years ago", "You and they part ways."], ["While South America was an island", "Anteaters, sloths and armadillos grow up there together."], ["Ant by ant", "Teeth disappear. The tongue grows longer than your forearm."], ["Now", "They eat thousands and thousands of insects each day."]],
    ["Claws so precious they walk on their knuckles to keep them sharp.", "Much of their water comes from food.", "A low body temperature, to live on very small meals.", "A weak pair of eyes and a wonderful nose.", "They stay at each nest about a minute, then let it mend."],
    "Take what you need and leave the nest standing.", "Look at the tail. They sleep under it like a blanket.", "Vulnerable. Fire, roads and lost grassland."),
  A("pallas", "Pallas's cat", "Otocolobus manul", "carnivore", "lajja", "isha",
    "I made one who doesn't want to be looked at. Look kindly.",
    [["95 million years ago", "The same mother, before cats or people."], ["Millions of years ago", "Their line leaves the other small cats."], ["On the cold steppe", "Fur grows very thick. Ears slide low, so they don't show above a rock."], ["Now", "A cat no bigger than yours, in a coat that looks twice the size."]],
    ["They live in cracks between stones and in old burrows.", "Snow and prey give them water.", "Dense fur, longest underneath, where they lie on frozen ground.", "They wait for a small sound, then barely move.", "Round pupils, where most small cats have slits."],
    "Modesty is a kind of dignity. You don't owe everyone your face.", "If they're hiding, don't call. Just let them know you're gentle.", "Least concern overall, but rarely seen and easily disturbed."),
  A("gelada", "Gelada", "Theropithecus gelada", "monkey", "tushti", "gita",
    "I gave them grass and a cliff to sleep on. They said: perfect.",
    [["30 million years ago", "You share a monkey-like mother. This is close family."], ["Millions of years ago", "Their relatives graze across much of Africa."], ["As the others vanished", "One kind holds on, high in Ethiopia."], ["Now", "The only monkeys who live mainly on grass."]],
    ["They shuffle along sitting down, picking grass by hand.", "Highland dew and streams.", "A bare red patch on the chest, like a heart worn outside.", "They chatter as they groom, with a rhythm close to speech.", "They sleep on cliff edges, with the whole sky open."],
    "Contentment is looking down at ordinary grass and seeing a feast.", "Watch the fingers. See how delicately they choose.", "Least concern, but farms are climbing into their highlands."),
  A("otter", "Asian small-clawed otter", "Aonyx cinereus", "carnivore", "vritti", "gita",
    "I was happy that day and needed somewhere to put it.",
    [["95 million years ago", "One mother for you both."], ["Over 20 million years ago", "The weasel family spreads, and some follow the rivers."], ["In warm Asian streams", "Claws shrink. Fingertips grow sensitive, to feel for food under stones."], ["Now", "The smallest otter, living in big noisy families."]],
    ["Little hands that feel under mud and stones.", "Ears and nose close when they dive.", "They burn energy quickly, so they're always eating.", "Bubbles caught in the fur keep their skin dry.", "They juggle pebbles. Nobody is quite sure why."],
    "Movement is how joy thinks. Play is serious work.", "Watch for a pebble. Someone may be juggling.", "Vulnerable. Wetland loss, pollution and the pet trade."),
  A("flamingo", "Chilean flamingo", "Phoenicopterus chilensis", "bird", "kanti", "tat",
    "They are made of what they love. So are you.",
    [["320 million years ago", "You and they part ways."], ["Over 30 million years ago", "Long-legged relatives of the flamingo wade in shallow lakes."], ["In salty water", "The beak turns upside down and becomes a sieve."], ["Now", "They hatch grey. The pink comes slowly, from their food."]],
    ["Nests are small towers of mud.", "They live in water too salty for most.", "Colour from tiny algae and shrimps, glowing through the feathers.", "Despite those legs, they fly well, often at night.", "They rest on one leg with hardly any effort."],
    "Radiance is absorbed. You slowly become what you take in, so choose with love.", "That bend in the leg is the ankle, not the knee. Look again.", "Near threatened. Their lakes are drying and being mined."),
  A("dove", "Socorro dove", "Zenaida graysoni", "bird", "shraddha", "equal",
    "I almost lost this one. Strangers held it for me.",
    [["320 million years ago", "You part from one mother."], ["Across the Pacific", "Doves reach Socorro, one volcanic island off Mexico."], ["By the 1970s", "With cats and sheep on the island, they vanish from the wild."], ["Now", "They live only in human care, and people are working to take them home."]],
    ["A ground-walking dove from volcanic soil.", "They drink by sucking, without tipping the head back as most birds do.", "Both parents warm the egg.", "A soft call that hasn't been heard wild on their island for decades.", "There is an empty place on Socorro, kept for them."],
    "Faith is caring for something until its home is ready again.", "You're looking at someone the wild has lost. Say hello properly.", "Extinct in the wild."),
];
export const animalOf = (id) => ANIMALS.find((a) => a.id === id) || null;
