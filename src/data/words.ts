export type Entry = {
  word: string;
  say: string; // simple respelling, stressed syllable in capitals
  pos: string;
  senses: string[];
  example?: string;
  origin?: string;
};

// A small curated lexicon of words with stories. Kept alphabetical.
export const WORDS: Entry[] = [
  { word: 'aplomb', say: 'uh-PLOM', pos: 'n.', senses: ['Self-assurance and composure, especially under strain.'], example: 'She handled the hecklers with aplomb.', origin: 'Fr. à plomb, "upright as a plumb line".' },
  { word: 'apricity', say: 'uh-PRISS-ih-tee', pos: 'n.', senses: ['The warmth of the sun on a winter\'s day.'], example: 'They sat on the steps, drinking in the apricity.', origin: 'L. apricus, "sunny". A 17th-century word, long out of use.' },
  { word: 'bellwether', say: 'BEL-weh-thur', pos: 'n.', senses: ['One that leads or signals a trend.'], example: 'The bakery was a bellwether for the whole street.', origin: 'ME belwether, the belled ram that led the flock.' },
  { word: 'blithe', say: 'BLYTHE', pos: 'adj.', senses: ['Happy and carefree.', 'Casually indifferent to what ought to concern one.'], example: 'A blithe disregard for the rules.', origin: 'OE blīþe, "joyous, kind".' },
  { word: 'candid', say: 'KAN-did', pos: 'adj.', senses: ['Truthful and straightforward; frank.'], example: 'A candid letter to an old friend.', origin: 'L. candidus, "white, bright"; hence pure, sincere.' },
  { word: 'clue', say: 'KLOO', pos: 'n.', senses: ['A fact or object that helps solve a mystery.'], example: 'The muddy boot was the only clue.', origin: 'From clew, a ball of thread, like the one that led Theseus out of the labyrinth.' },
  { word: 'disaster', say: 'dih-ZAS-tur', pos: 'n.', senses: ['A sudden event causing great damage or loss.'], example: 'The picnic was a disaster.', origin: 'It. disastro, "ill-starred", from dis- + astro, "star".' },
  { word: 'dulcet', say: 'DUL-sit', pos: 'adj.', senses: ['Sweet and soothing, especially of sound.'], example: 'The dulcet tones of a cello.', origin: 'OF doucet, from L. dulcis, "sweet".' },
  { word: 'eclectic', say: 'ih-KLEK-tik', pos: 'adj.', senses: ['Drawing on a wide and diverse range of sources.'], example: 'An eclectic shelf of records.', origin: 'Gk. eklektikos, from eklegein, "to pick out".' },
  { word: 'ephemeral', say: 'ih-FEM-er-ul', pos: 'adj.', senses: ['Lasting for a very short time.'], example: 'The ephemeral bloom of the night cactus.', origin: 'Gk. ephēmeros, "lasting a day", from epi + hēmera, "day".' },
  { word: 'fathom', say: 'FATH-um', pos: 'v. & n.', senses: ['To understand after much thought.', 'A unit of depth, six feet.'], example: 'I cannot fathom why he left.', origin: 'OE fæðm, "outstretched arms", the span used to measure rope.' },
  { word: 'forlorn', say: 'for-LORN', pos: 'adj.', senses: ['Pitifully sad and abandoned.'], example: 'A forlorn umbrella on the platform.', origin: 'OE forloren, "lost", past participle of forlēosan.' },
  { word: 'gossamer', say: 'GOSS-uh-mur', pos: 'n. & adj.', senses: ['Fine, filmy cobwebs on grass.', 'Something light, thin, and delicate.'], example: 'A gossamer veil.', origin: 'ME gossomer, probably "goose summer", the mild autumn when geese were eaten.' },
  { word: 'gregarious', say: 'grih-GAIR-ee-us', pos: 'adj.', senses: ['Fond of company; sociable.'], example: 'A gregarious host.', origin: 'L. gregarius, from grex, "flock".' },
  { word: 'halcyon', say: 'HAL-see-un', pos: 'adj.', senses: ['Denoting a past time that was idyllically happy and calm.'], example: 'The halcyon days of summer.', origin: 'Gk. alkyōn, the kingfisher, fabled to calm the sea while it nested.' },
  { word: 'hapless', say: 'HAP-lis', pos: 'adj.', senses: ['Unfortunate; unlucky.'], example: 'The hapless tourist missed every train.', origin: 'hap, "luck" (ON happ) + -less.' },
  { word: 'insouciant', say: 'in-SOO-see-unt', pos: 'adj.', senses: ['Showing a casual lack of concern.'], example: 'An insouciant shrug.', origin: 'Fr. in- + soucier, "to care", from L. sollicitare.' },
  { word: 'inveigle', say: 'in-VAY-gul', pos: 'v.', senses: ['To persuade by deception or flattery.'], example: 'He inveigled his way into the party.', origin: 'AF enveogler, OF aveugler, "to blind".' },
  { word: 'jovial', say: 'JOH-vee-ul', pos: 'adj.', senses: ['Cheerful and friendly.'], example: 'A jovial innkeeper.', origin: 'L. Jovialis, "of Jupiter", the planet astrologers held to bring good cheer.' },
  { word: 'juggernaut', say: 'JUG-er-nawt', pos: 'n.', senses: ['A huge, powerful, overwhelming force.'], example: 'The campaign became a juggernaut.', origin: 'Hindi Jagannāth, "lord of the world", whose great temple car is drawn in procession.' },
  { word: 'kindle', say: 'KIN-dul', pos: 'v.', senses: ['To light a flame.', 'To arouse a feeling.'], example: 'The book kindled a love of the sea.', origin: 'ON kynda, "to light" + -le.' },
  { word: 'kudos', say: 'KOO-dohz', pos: 'n.', senses: ['Praise and honour for an achievement.'], example: 'Kudos to the kitchen staff.', origin: 'Gk. kydos, "glory, renown". Singular, despite the -s.' },
  { word: 'lethargy', say: 'LETH-er-jee', pos: 'n.', senses: ['A lack of energy and enthusiasm.'], example: 'The lethargy of a Sunday afternoon.', origin: 'Gk. lēthargia, from lēthē, "forgetfulness".' },
  { word: 'luminous', say: 'LOO-mih-nus', pos: 'adj.', senses: ['Full of or giving off light.'], example: 'A luminous full moon.', origin: 'L. luminosus, from lumen, "light".' },
  { word: 'melancholy', say: 'MEL-un-kol-ee', pos: 'n. & adj.', senses: ['A deep, pensive, long-lasting sadness.'], example: 'A melancholy tune drifted from the window.', origin: 'Gk. melankholia, "black bile", once thought to cause gloom.' },
  { word: 'mercurial', say: 'mur-KYOOR-ee-ul', pos: 'adj.', senses: ['Subject to sudden changes of mood.'], example: 'A mercurial genius.', origin: 'L. mercurialis, "of Mercury", the swift messenger god.' },
  { word: 'nefarious', say: 'nih-FAIR-ee-us', pos: 'adj.', senses: ['Wicked or criminal.'], example: 'A nefarious scheme.', origin: 'L. nefarius, from nefas, "a wrong", ne- + fas, "divine law".' },
  { word: 'nostalgia', say: 'nos-TAL-juh', pos: 'n.', senses: ['A sentimental longing for the past.'], example: 'The smell of rain brought a wave of nostalgia.', origin: 'Gk. nostos, "homecoming" + algos, "pain". Coined in 1688 for homesick soldiers.' },
  { word: 'oblivion', say: 'uh-BLIV-ee-un', pos: 'n.', senses: ['The state of being forgotten or unaware.'], example: 'The song faded into oblivion.', origin: 'L. oblivio, from oblivisci, "to forget".' },
  { word: 'ominous', say: 'OM-ih-nus', pos: 'adj.', senses: ['Giving the impression that something bad will happen.'], example: 'An ominous silence.', origin: 'L. ominosus, from omen.' },
  { word: 'panic', say: 'PAN-ik', pos: 'n.', senses: ['Sudden uncontrollable fear.'], example: 'Panic swept through the crowd.', origin: 'Gk. panikos, "of Pan", the god whose cry spread terror in lonely places.' },
  { word: 'petrichor', say: 'PET-rih-kor', pos: 'n.', senses: ['The pleasant earthy smell after rain falls on dry ground.'], example: 'The petrichor rose from the warm stones.', origin: 'Gk. petra, "stone" + ichōr, the fluid in the veins of the gods. Coined in 1964.' },
  { word: 'quarantine', say: 'KWOR-un-teen', pos: 'n.', senses: ['A period of isolation to prevent the spread of disease.'], example: 'The ship was held in quarantine.', origin: 'It. quaranta giorni, "forty days", the wait imposed on ships at Venice.' },
  { word: 'quixotic', say: 'kwik-SOT-ik', pos: 'adj.', senses: ['Exceedingly idealistic; unrealistic and impractical.'], example: 'A quixotic quest to read every book.', origin: 'From Don Quixote, the dreaming knight of Cervantes.' },
  { word: 'reverie', say: 'REV-uh-ree', pos: 'n.', senses: ['A state of being pleasantly lost in one\'s thoughts.'], example: 'The bell broke her reverie.', origin: 'Fr. rêverie, from rêver, "to dream".' },
  { word: 'robot', say: 'ROH-bot', pos: 'n.', senses: ['A machine able to carry out a series of actions automatically.'], example: 'A robot swept the floor.', origin: 'Czech robota, "forced labour". From Karel Čapek\'s 1920 play R.U.R.' },
  { word: 'serendipity', say: 'ser-un-DIP-ih-tee', pos: 'n.', senses: ['The finding of happy things by chance.'], example: 'By pure serendipity, they met again in Lisbon.', origin: 'Coined in 1754 by Horace Walpole, after the tale "The Three Princes of Serendip".' },
  { word: 'sincere', say: 'sin-SEER', pos: 'adj.', senses: ['Free from pretence; genuine.'], example: 'A sincere apology.', origin: 'L. sincerus, "clean, pure". The tale of sine cera, "without wax", is a charming myth.' },
  { word: 'tantalize', say: 'TAN-tuh-lyze', pos: 'v.', senses: ['To torment with the sight of something out of reach.'], example: 'The smell of bread tantalized them.', origin: 'Gk. Tantalos, doomed to stand beneath fruit and in water forever beyond his grasp.' },
  { word: 'tryst', say: 'TRIST', pos: 'n.', senses: ['A private, romantic meeting.'], example: 'A tryst beneath the old oak.', origin: 'OF triste, a waiting place appointed in a hunt.' },
  { word: 'ubiquitous', say: 'yoo-BIK-wih-tus', pos: 'adj.', senses: ['Present or found everywhere.'], example: 'The ubiquitous pigeons of the square.', origin: 'L. ubique, "everywhere".' },
  { word: 'umbrage', say: 'UM-brij', pos: 'n.', senses: ['Offence or annoyance.'], example: 'He took umbrage at the remark.', origin: 'L. umbra, "shade". To feel overshadowed.' },
  { word: 'vagabond', say: 'VAG-uh-bond', pos: 'n.', senses: ['A wanderer with no settled home.'], example: 'A vagabond with a fiddle.', origin: 'L. vagabundus, from vagari, "to wander".' },
  { word: 'vertigo', say: 'VUR-tih-goh', pos: 'n.', senses: ['A sensation of whirling and loss of balance.'], example: 'Vertigo struck at the top of the tower.', origin: 'L. vertigo, "a whirling", from vertere, "to turn".' },
  { word: 'wanderlust', say: 'WON-der-lust', pos: 'n.', senses: ['A strong desire to travel.'], example: 'Every spring her wanderlust returned.', origin: 'Ger. wandern, "to hike" + Lust, "desire".' },
  { word: 'wistful', say: 'WIST-ful', pos: 'adj.', senses: ['Having a feeling of vague or regretful longing.'], example: 'A wistful glance at the sea.', origin: 'Perhaps from obsolete wistly, "intently", blended with wishful.' },
  { word: 'xenial', say: 'ZEE-nee-ul', pos: 'adj.', senses: ['Relating to hospitality between host and guest.'], example: 'A xenial welcome at the farmhouse.', origin: 'Gk. xenia, "hospitality", from xenos, "stranger, guest".' },
  { word: 'yearn', say: 'YURN', pos: 'v.', senses: ['To have an intense longing for something.'], example: 'She yearned for the mountains.', origin: 'OE giernan, "to strive, desire".' },
  { word: 'zenith', say: 'ZEE-nith', pos: 'n.', senses: ['The point in the sky directly overhead.', 'The highest point reached.'], example: 'His career was at its zenith.', origin: 'Ar. samt ar-ra\'s, "path over the head", miscopied by medieval scribes.' },
  { word: 'zephyr', say: 'ZEF-er', pos: 'n.', senses: ['A soft, gentle breeze.'], example: 'A zephyr stirred the curtains.', origin: 'Gk. Zephyros, god of the west wind.' },
];
