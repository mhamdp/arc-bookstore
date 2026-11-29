// Deterministic seed generator for ARC (fictional titles/authors only)
let seed = 20261129;
const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const pick = (a) => a[Math.floor(rnd() * a.length)];
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const q = (s) => s == null ? 'null' : "'" + String(s).replace(/'/g, "''") + "'";

const first = ['Laila','Karim','Nadine','Tarek','Salma','Omar','Hana','Youssef','Dalia','Adam','Mariam','Ziad','Rania','Sami','Farah','Idris','Nour','Haitham','Lina','Amir','Selma','Rayan','Mona','Fadi','Yara','Khaled','Dina','Bassem','Aya','Walid','Elena','Marcus','Iris','Theo','Clara','Julian','Mira','Oskar','Vera','Felix','Nora','Silas','Ada','Leon','Petra','Jonas','Ines','Hugo','Sofia','Rafael'];
const last = ['Marzouk','Halabi','Fenwick','Okonjo','Ravenscroft','Abdelaal','Voss','Kasparian','Linden','Mostafa','Delacroix','Hartwell','Zahran','Whitlock','Serag','Montclair','Barakat','Ellery','Nassar','Quill','Sorensen','Fawzy','Thornbury','Castellan','Wexler','Mahran','Larkspur','Ibrahim','Brandt','Sabbagh','Aldridge','Navarro','Pemberton','Shalaby','Roux','Havelock','Karam','Ostrander','Yacoub','Ashdown'];

const cats = [
  { name: 'Literary Fiction', adj: ['Quiet','Borrowed','Last','Unfinished','Hollow','Golden','Distant','Second','Paper','Salt'], noun: ['Summer','Letters','House','Orchard','Harbor','Winter','Promise','Window','Inheritance','Garden','Ferry','Season'], place: ['Alexandria','the Marsh','Cedar Lane','the Old Quarter','Willowmere','Port Selene'], blurb: ['A tender, slow-burning novel about a family that learns to say what it has never said aloud.','Spanning three decades, this story follows one house and the people who keep returning to it.','An intimate portrait of ordinary lives, written with patience and quiet humor.'] },
  { name: 'Mystery & Thriller', adj: ['Silent','Crimson','Midnight','Broken','Vanishing','Cold','Dead','Hidden','Glass','Burning'], noun: ['Witness','Alibi','Cipher','Ledger','Hour','Verdict','Trail','Motive','Echo','Lantern','Key','Suspect'], place: ['Harrow Street','the Docklands','Blackwater','Room 14','the Night Train','Grey Pier'], blurb: ['A detective with one week left on the case finds the clue that was in plain sight all along.','Every character lies. The question is which lie matters, and who it protects.','A fast, tightly plotted thriller where a routine inquiry turns into a race against the clock.'] },
  { name: 'Science Fiction & Fantasy', adj: ['Starlit','Forgotten','Iron','Ember','Wandering','Hollow','Silver','Ashen','Eternal','Drifting'], noun: ['Kingdom','Signal','Throne','Orbit','Archive','Compass','Empire','Moon','Fleet','Oath','Engine','Prophecy'], place: ['Kepler Reach','the Verdant Realm','Station Nine','the Glass Desert','Aldoria','the Outer Rim'], blurb: ['A reluctant navigator, a broken ship and a map that rewrites itself: the first book of a sweeping saga.','In a world where memories can be traded, one archivist decides to keep hers.','Epic worldbuilding, sharp dialogue and a mystery that unfolds across two moons.'] },
  { name: 'Romance', adj: ['Unexpected','Tender','Late','Sweet','Wild','Gentle','Lucky','Stolen','Summer','Endless'], noun: ['Letters','Dance','Coffee','Rain','Promise','Chapter','Melody','Match','Whisper','Detour','Kiss','Return'], place: ['Paris','the Seaside Café','Rosewood','the Last Train','Maple Street','Cairo Nights'], blurb: ['Two rivals, one small bookshop, and a deadline neither of them can afford to lose.','A warm, funny love story about second chances and the people worth waiting for.','Slow-burn romance with sharp banter, big feelings and a happy ending you will earn.'] },
  { name: 'History & Biography', adj: ['Lost','Great','Hidden','Ancient','Turbulent','Forgotten','Unseen','Crowned','Long','Fallen'], noun: ['Empires','Voyage','Archive','Revolution','Frontier','Dynasty','Chronicle','Roads','Century','Reign','Cities','Lives'], place: ['the Nile','the Silk Road','Carthage','the Mediterranean','the Steppe','Old Cairo'], blurb: ['A vivid narrative history that reads like a novel and cites like a textbook.','Drawing on letters, ledgers and diaries, the author rebuilds a world through the people who lived in it.','The biography of an overlooked figure who quietly changed the course of her era.'] },
  { name: 'Science & Technology', adj: ['Curious','Invisible','Quantum','Living','Digital','Deep','Everyday','Hidden','Brilliant','Tiny'], noun: ['Universe','Machines','Code','Cells','Atlas','Patterns','Algorithms','Planet','Mind','Networks','Energy','Numbers'], place: ['the Cosmos','the Lab','Silicon Valley','the Deep Sea','the Next Decade','Mars'], blurb: ['Clear explanations, memorable examples and zero jargon: a guide for the endlessly curious.','How a handful of simple ideas shape everything from your phone to the weather.','A practical, readable tour of the science behind the technology you use every day.'] },
  { name: 'Self-Growth & Business', adj: ['Focused','Daily','Bold','Quiet','Compound','Deliberate','Resilient','Small','Practical','Clear'], noun: ['Habits','Leadership','Mindset','Strategy','Momentum','Discipline','Courage','Craft','Decisions','Focus','Systems','Growth'], place: ['Work and Life','the First Year','Every Morning','Hard Times','a Startup','the Long Game'], blurb: ['Short chapters, honest stories and one idea per page that you can try today.','A field guide to doing meaningful work without burning out.','What the best teams do differently, and how to start doing it on Monday.'] },
  { name: "Children's Stories", adj: ['Little','Brave','Sleepy','Giggly','Magic','Tiny','Curious','Friendly','Silly','Sparkling'], noun: ['Dragon','Robot','Fox','Cloud','Penguin','Treehouse','Moon Bear','Balloon','Puppy','Wizard','Star','Turtle'], place: ['Bedtime','the Big Forest','Cloud Town','the Zoo','Birthday Land','the Rainbow Bridge'], blurb: ['A bright, rhyming picture book about kindness, courage and one very big adventure.','Read-aloud fun with gentle lessons and pages made for pointing and giggling.','A bedtime story with soft illustrations and a calm, happy ending.'] },
  { name: 'Poetry & Essays', adj: ['Small','Open','Salt','Evening','Slow','Bare','Soft','Wandering','Plain','Winter'], noun: ['Verses','Notes','Meditations','Lanterns','Fragments','Hours','Rooms','Songs','Margins','Thoughts','Sketches','Weather'], place: ['an Ordinary Day','the Margins','Late Afternoon','Home','the Shoreline','Distance'], blurb: ['Spare, luminous poems on memory, distance and the weather inside us.','A collection of short essays that notice what everyone else walks past.','Verses to read slowly, one at a time, preferably with tea.'] },
  { name: 'Arts & Design', adj: ['Bold','Visual','Modern','Handmade','Minimal','Vivid','Timeless','Creative','Honest','Fresh'], noun: ['Typography','Color','Sketchbook','Composition','Architecture','Craft','Lines','Studio','Pattern','Form','Light','Layouts'], place: ['the City','Everyday Objects','the Gallery','Paper and Ink','the Digital Age','Small Spaces'], blurb: ['A beautifully organised guide to seeing, making and thinking like a designer.','Hundreds of examples, exercises and sketches to push your visual vocabulary.','From first line to finished piece: how great work gets made, step by step.'] },
];

const patterns = [
  (c) => `The ${pick(c.adj)} ${pick(c.noun)}`,
  (c) => `${pick(c.noun)} of ${pick(c.place)}`,
  (c) => `${pick(c.adj)} ${pick(c.noun)}`,
  (c) => { const n = pick(c.noun); return `${/^[AEIOU]/.test(n) ? 'An' : 'A'} ${n} in ${pick(c.place)}`; },
  (c) => `The ${pick(c.noun)} Before ${pick(c.place)}`,
  (c) => `${pick(c.adj)} ${pick(c.noun)}: Notes from ${pick(c.place)}`,
];
const PER = 14;
const books = [];
const usedTitles = new Set();
const authorPool = shuffle(first.flatMap(f => shuffle(last).slice(0, 4).map(l => `${f} ${l}`)));
let ai = 0;
cats.forEach((c, ci) => {
  let n = 0;
  while (n < PER) {
    let t = patterns[Math.floor(rnd() * patterns.length)](c);
    if (c.name === "Children's Stories") t = rnd() < 0.5 ? `${pick(c.adj)} ${pick(c.noun)} and the ${pick(c.noun)}` : t;
    if (usedTitles.has(t) || t.length > 52) continue;
    usedTitles.add(t);
    const author = authorPool[ai++ % authorPool.length];
    const price = Math.round((90 + rnd() * 460) / 5) * 5 - 0.01 + 0.01;
    let stock = Math.floor(rnd() * 60) + 8;
    const r = rnd();
    if (r < 0.06) stock = 0; else if (r < 0.16) stock = 1 + Math.floor(rnd() * 5);
    const y = 1998 + Math.floor(rnd() * 28), m = 1 + Math.floor(rnd() * 12), d = 1 + Math.floor(rnd() * 27);
    const pub = rnd() < 0.9 ? `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}` : null;
    const isbn = rnd() < 0.88 ? `978-1-${String(10000 + Math.floor(rnd() * 89999))}-${String(100 + Math.floor(rnd() * 899))}-${Math.floor(rnd() * 10)}` : null;
    let desc = rnd() < 0.95 ? pick(c.blurb) : null;
    if (desc) desc += ' ' + pick([
      `${author} writes with warmth and precision, and it shows on every page.`,
      `Readers describe it as hard to put down and even harder to forget.`,
      `A new edition with a refreshed cover and a short reading guide at the back.`,
      `Perfect for a long weekend, a train ride or a quiet evening at home.`,
      `Praised for its clear voice and its generous, unhurried pacing.`,
      `${t} has become a quiet favourite in reading groups.`,
      `The kind of book you will want to lend, then ask for back.`]);
    const seedNo = 1000 + books.length * 7 + ci;
    books.push({ title: t, author, desc, cat: c.name, price, stock, isbn, pub, cover: `gen:${seedNo}`, archived: false });
    n++;
  }
});
// a few archived books to demonstrate archive/restore
shuffle(books.map((_, i) => i)).slice(0, 4).forEach(i => books[i].archived = true);

let out = '';
out += 'insert into public.categories(name) values\n' + cats.map(c => `  (${q(c.name)})`).join(',\n') + ';\n';
out += 'insert into public.books(title,author,description,cover_image,category_id,price,stock_quantity,isbn,publication_date,is_archived) values\n' +
  books.map(b => `  (${q(b.title)},${q(b.author)},${q(b.desc)},${q(b.cover)},(select id from public.categories where name=${q(b.cat)}),${b.price.toFixed(2)},${b.stock},${q(b.isbn)},${b.pub ? q(b.pub) + '::date' : 'null'},${b.archived})`).join(',\n') + ';\n';
console.log(out);
console.error('books', books.length);
