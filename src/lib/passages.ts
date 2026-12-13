import type { GameMode, ExerciseLanguage } from '../types';

/**
 * A varied passage bank used by races and timed sessions.
 * Paragraphs are intentionally substantial so longer modes do not run out of
 * text before the timer ends. The same library is available in all supported
 * exercise languages.
 */
const passages: Record<ExerciseLanguage, string[]> = {
  en: [
    'Speed is nothing without control. Keep your eyes on the road, trust your rhythm, and let every accurate keystroke move you closer to the finish line. A calm driver makes fewer mistakes, chooses the right moment to accelerate, and keeps a steady pace even when the competition gets intense.',
    'A great driver knows when to accelerate and when to stay steady. Build your focus one character at a time, and turn small improvements into lasting speed. Good typing works the same way: relaxed hands, clear attention, and consistent practice create results that last longer than a single fast sprint.',
    'The city lights blur along the highway as the engine responds to every letter. Precision creates momentum, and consistency is what wins the race. Look at the words ahead instead of searching for each key, and let your fingers learn the route through repetition.',
    'Every new skill begins with a simple decision to practice. Start slowly, keep your shoulders relaxed, and press each key with care. When your accuracy becomes reliable, increase your pace a little. Progress is easier to maintain when confidence grows together with speed.',
    'On a quiet mountain road, the best racers prepare before the starting signal. They understand the track, study each turn, and avoid unnecessary movement. A skilled typist follows the same principle by learning finger placement and building a natural rhythm across the keyboard.',
    'A personal record is not the only measure of success. A cleaner run, fewer corrections, or a longer streak of accurate words can be just as meaningful. Compare your latest session with your own previous results and celebrate improvements that come from deliberate practice.',
    'The final stretch is approaching, but there is no need to rush. Read the next word, find the correct keys, and keep your breathing calm. A steady rhythm helps you stay accurate under pressure and gives every correct character a chance to move you forward.',
  ],
  fr: [
    'La vitesse ne sert à rien sans précision. Garde le rythme, regarde la route et transforme chaque frappe correcte en une nouvelle accélération. Un bon pilote reste calme, observe le parcours et choisit le bon moment pour avancer sans perdre le contrôle.',
    'Un bon pilote sait quand accélérer et quand rester concentré. Progresse caractère après caractère et construis une vitesse durable. Pour taper plus vite, garde les épaules détendues, place correctement tes doigts et entraîne-toi régulièrement avec des textes variés.',
    'Les lumières de la ville défilent sur la route. La précision crée l’élan et la régularité fait gagner la course. Regarde les mots à venir au lieu de chercher chaque touche, puis laisse tes doigts mémoriser les mouvements grâce à la répétition.',
    'Chaque nouvelle compétence commence par une décision simple : prendre le temps de pratiquer. Commence lentement, appuie sur chaque touche avec attention et augmente progressivement ton rythme. Une bonne technique permet de gagner en vitesse sans sacrifier la précision.',
    'Sur une route de montagne, les meilleurs pilotes observent les virages avant le départ. Ils connaissent le parcours et évitent les mouvements inutiles. La frappe au clavier repose sur la même méthode : apprendre la position des doigts et développer un rythme naturel.',
    'Un record personnel n’est pas le seul signe de réussite. Une session plus régulière, moins de fautes ou une meilleure précision représentent aussi de vrais progrès. Compare tes résultats et continue à travailler les gestes qui demandent encore de l’attention.',
    'La ligne d’arrivée approche, mais il ne faut pas se précipiter. Lis le prochain mot, trouve les bonnes touches et garde un rythme calme. La concentration aide à rester précis sous pression et transforme chaque frappe correcte en progrès.',
  ],
  ar: [
    'السرعة لا قيمة لها دون الدقة. حافظ على تركيزك واكتب بثبات، فكل ضغطة صحيحة تقربك من خط النهاية. السائق الجيد يبقى هادئا، يراقب الطريق ويختار اللحظة المناسبة للتسارع دون أن يفقد السيطرة.',
    'السائق المحترف يعرف متى يسرع ومتى يحافظ على التوازن. طور مهاراتك حرفا بعد حرف واجعل الدقة عادة يومية. اكتب بيدين مرتاحتين، وحافظ على وضعية صحيحة للأصابع، وتدرب باستمرار حتى تصبح الحركة طبيعية.',
    'أضواء المدينة تلمع على الطريق، وكل حرف صحيح يمنح سيارتك دفعة جديدة نحو الفوز. انظر إلى الكلمات القادمة بدلا من البحث عن كل زر، واترك أصابعك تتعلم المسار من خلال التكرار والممارسة.',
    'كل مهارة جديدة تبدأ بقرار بسيط وهو تخصيص وقت للتدرب. ابدأ ببطء واضغط على كل مفتاح بعناية، ثم ارفع سرعتك تدريجيا. التقدم الحقيقي يأتي عندما تتحسن السرعة والدقة معا دون توتر أو استعجال.',
    'على طريق جبلي هادئ، يستعد السائقون قبل انطلاق السباق. يدرسون المنعطفات ويتجنبون الحركات غير الضرورية. تعلم الكتابة يعتمد على المبدأ نفسه: معرفة أماكن الأصابع وبناء إيقاع مريح فوق لوحة المفاتيح.',
    'الرقم القياسي الشخصي ليس المقياس الوحيد للنجاح. تقليل الأخطاء أو الحفاظ على سلسلة طويلة من الكلمات الصحيحة دليل مهم على التطور. قارن نتائجك السابقة واحتفل بكل تحسن تحقق بفضل التدريب المنتظم.',
    'أصبح خط النهاية قريبا، لكن لا داعي للتسرع. اقرأ الكلمة التالية، وحدد الأزرار الصحيحة، وحافظ على هدوئك. يساعدك الإيقاع المنتظم على الكتابة بدقة حتى عندما يزداد التحدي وتشتد المنافسة.',
  ],
};

function wordCount(value: string): number {
  return value.trim().split(/\s+/u).filter(Boolean).length;
}

/** Repeat the varied paragraph bank until a mode has enough usable text. */
function buildPassage(language: ExerciseLanguage, seed: number, minimumWords: number): string {
  const source = passages[language];
  const start = ((seed % source.length) + source.length) % source.length;
  const ordered = [...source.slice(start), ...source.slice(0, start)];
  const chunks: string[] = [];
  let index = 0;

  while (wordCount(chunks.join(' ')) < minimumWords) {
    chunks.push(ordered[index % ordered.length]);
    index += 1;
  }

  return chunks.join(' ');
}

export function getPassage(mode: GameMode, language: ExerciseLanguage, seed = 0): string {
  if (mode === 'daily') {
    const dailySeed = new Date().getDate() + 1;
    return buildPassage(language, dailySeed, 90);
  }

  if (mode === 'time') {
    // More than 700 words gives 30–120 second sessions enough runway.
    return buildPassage(language, seed, 760);
  }

  if (mode === 'endless') {
    // Longer than Time Attack so the passage does not end during a long run.
    return buildPassage(language, seed, 950);
  }

  if (mode === 'accuracy') {
    return buildPassage(language, seed + 1, 110);
  }

  if (mode === 'quick') {
    return buildPassage(language, seed, 85);
  }

  // Ghost, boss, and standard practice races get a substantial fixed passage.
  return buildPassage(language, seed, 120);
}

export const LESSONS = [
  { id: 'home-row', title: 'Home row control', category: 'Beginner', detail: 'Build muscle memory with the ASDF and JKL; keys.', text: 'asdf jkl; asdf jkl; fall salad flask ask dad all fall' },
  { id: 'left-hand', title: 'Left-hand rhythm', category: 'Beginner', detail: 'Strengthen your left-hand reach and rhythm.', text: 'red tea was a rare treat; we are ready to rest' },
  { id: 'right-hand', title: 'Right-hand rhythm', category: 'Beginner', detail: 'Improve accuracy across the right side of the keyboard.', text: 'you know your own rhythm; join the next journey' },
  { id: 'home-row-lines', title: 'Home row sequences', category: 'Beginner', detail: 'Practice short home-row patterns on separate lines.', text: `asdf jkl;
fdsa ;lkj
aaaa ssss dddd ffff
jjjj kkkk llll ;;;;'` },
  { id: 'upper-row', title: 'Upper row reach', category: 'Beginner', detail: 'Reach the top row while keeping your hands relaxed.', text: 'type quiet power write your route we try our best' },
  { id: 'lower-row', title: 'Lower row reach', category: 'Beginner', detail: 'Build confidence with the lower row keys.', text: `z x c v b n m
move beyond the zone; become more precise` },
  { id: 'word-bursts', title: 'Everyday word bursts', category: 'Beginner', detail: 'Practice common short words without looking down.', text: 'the quick brown fox can jump over a small box and run back home' },
  { id: 'punctuation', title: 'Punctuation flow', category: 'Intermediate', detail: 'Practice commas, apostrophes, capitals, and sentence flow.', text: 'Practice makes progress; precision, not panic, wins. Keep going!' },
  { id: 'numbers', title: 'Numbers & symbols', category: 'Intermediate', detail: 'Build confidence with numbers and common symbols.', text: '2026 is your year: 25% focus, 75% consistency = progress.' },
  { id: 'capitals', title: 'Capital letters', category: 'Intermediate', detail: 'Combine the Shift key with accurate letter placement.', text: 'Monday Morning Starts Strong. Keep Your Eyes On The Text.' },
  { id: 'quotes', title: 'Quotes and dialogue', category: 'Intermediate', detail: 'Practice quotation marks, questions, and dialogue punctuation.', text: 'She asked, "Are you ready?" He replied, "Yes, let us begin!"' },
  { id: 'french', title: 'French accents', category: 'Intermediate', detail: 'Practice accents and French sentence patterns.', text: 'Écrire régulièrement améliore la précision, la confiance et la vitesse. Répétez chaque phrase avec attention.' },
  { id: 'long-form', title: 'Long-form endurance', category: 'Advanced', detail: 'Hold a steady pace across a longer paragraph.', text: 'The best way to become a faster typist is to practice with intention. Relax your shoulders, keep your eyes on the text, and allow accuracy to lead your speed. Small, repeatable improvements will compound over time.' },
  { id: 'code', title: 'Developer vocabulary', category: 'Advanced', detail: 'Train on the words and symbols developers use every day.', text: 'const result = await fetch("/api/typing"); if (!result.ok) throw new Error("Request failed"); return result.json();' },
  { id: 'mixed-symbols', title: 'Developer symbols', category: 'Advanced', detail: 'Practice brackets, operators, slashes, and code punctuation.', text: `const total = (speed * accuracy) / 100;
if (total >= 50) { return true; }
items.map((item) => item.name);` },
  { id: 'arabic', title: 'Arabic typing flow', category: 'Intermediate', detail: 'Practice connected Arabic text and punctuation.', text: 'التدريب المنتظم يساعدك على تحسين السرعة والدقة. اكتب بهدوء وركز على الكلمة التالية.' },
  { id: 'endurance', title: 'Professional endurance', category: 'Advanced', detail: 'Maintain a consistent rhythm over several connected sentences.', text: 'Professional typing is built through patience, posture, and repetition. Read ahead, keep your fingers close to the home row, and avoid unnecessary tension. A consistent rhythm helps you complete longer passages with fewer errors and more confidence.' },
];
