// data/reference.js — the handbook: everything a self-taught hobby guitarist needs outside the lessons.
// Schema: export default [ { id, title, category, html } ]. Validated by tests/data.test.js.
// The html uses only h3, p, ul, ol, li, table, strong and em — no links, media or scripts.

export default [
  // ================================================================================================
  // Getting started
  // ================================================================================================
  {
    id: 'buying-a-guitar',
    title: 'Buying your first acoustic guitar',
    category: 'Getting started',
    html: `
<p>You do not need an expensive guitar to learn. You need one that <strong>stays in tune</strong> and is <strong>easy to press</strong>. A badly set-up guitar makes every chord hurt and convinces beginners they have no talent, when the real problem is the instrument.</p>
<h3>What to buy</h3>
<ul>
<li><strong>Type:</strong> a steel-string acoustic (sometimes called a "folk" or "western" guitar). This course is written for it. A nylon-string classical guitar is gentler on the fingers but has a wider neck and a softer sound; it works for the first levels, but strummed pop and film songs sound more familiar on steel strings.</li>
<li><strong>Size:</strong> a full-size "dreadnought" is loud and deep but bulky. A slightly smaller "concert", "auditorium" or "000" body is more comfortable for most adults when sitting, and a cutaway (a scoop near the neck) only matters if you want to reach the highest frets.</li>
<li><strong>Top wood:</strong> a "solid top" (usually spruce or cedar) sounds richer and improves with age. An all-laminate guitar is cheaper and tougher in humid weather. Either is fine to learn on.</li>
<li><strong>Budget:</strong> avoid the very cheapest instruments — they are often toys shaped like guitars. A sensible entry-level guitar from an established maker, bought from a shop that will adjust it for you, is the sweet spot. Spend what you can afford without worrying; you can upgrade once you know what you like.</li>
</ul>
<h3>How to test a guitar in the shop</h3>
<ol>
<li><strong>Look along the neck</strong> from the headstock towards the body, like aiming a rifle. It should look almost straight, with no twist.</li>
<li><strong>Check the string height</strong> (the "action"). At the 12th fret the strings should sit roughly 2 to 2.5 mm above the fret wire — about the thickness of two stacked coins. If you could slide a pencil under them, walk away or ask for an adjustment.</li>
<li><strong>Press each string at the first fret.</strong> It should be easy. If the strings are high at the nut, the first-fret chords (F, C, B7) will be painful.</li>
<li><strong>Play every fret on every string</strong>, or ask someone in the shop to. Listen for buzzes and dead notes.</li>
<li><strong>Turn each tuning peg.</strong> They should turn smoothly without slipping or grinding.</li>
<li><strong>Tune it with this app's tuner</strong>, then play the note at the 12th fret of each string. It should read the same note name as the open string, close to the centre of the tuner. If it is far off, the guitar will never sound in tune higher up the neck.</li>
</ol>
<h3>Second-hand guitars</h3>
<p>A used guitar can be a bargain. Check for cracks in the top, a bridge that is lifting away from the body (slide a sheet of paper under its back edge — it should not go in), and a belly bulging behind the bridge. Worn frets and old strings are cheap to fix; a warped neck is not.</p>
<h3>Ask for a set-up</h3>
<p>Wherever you buy, ask the shop to "set it up with low action and light strings". Many shops do this free with a purchase. It is the single best thing you can do for your first year of playing. See <em>Setting up your guitar</em> for what that involves.</p>`,
  },
  {
    id: 'setting-up-your-guitar',
    title: 'Setting up your guitar so it is easy to play',
    category: 'Getting started',
    html: `
<p>A "set-up" is a tune-up for the guitar's playability. Factory guitars are usually shipped with the strings quite high, because that hides small flaws. A good set-up can turn a guitar that fights you into one that helps you.</p>
<h3>The four things a set-up adjusts</h3>
<ul>
<li><strong>Neck relief</strong> — the tiny forward bow in the neck, controlled by a metal rod inside it (the truss rod). Too much bow and the strings are high in the middle of the neck; too little and they buzz.</li>
<li><strong>Action at the saddle</strong> — the white strip in the bridge is lowered to bring the strings closer to the frets.</li>
<li><strong>Nut slots</strong> — the grooves at the top of the neck are deepened so that first-fret notes need less pressure. This matters most for beginners and is the most often neglected.</li>
<li><strong>Intonation and frets</strong> — making sure notes stay in tune up the neck and no fret sits higher than its neighbours.</li>
</ul>
<h3>Simple checks you can do yourself</h3>
<ul>
<li><strong>Action:</strong> measure the gap between the top of the 12th fret and the bottom of the thickest string. Around 2.0–2.5 mm is comfortable; the thinnest string can be 1.5–2.0 mm. Over 3 mm is hard work.</li>
<li><strong>Nut height:</strong> press a string at the 3rd fret and look at the gap between that string and the 1st fret. There should be the faintest sliver of daylight — the thickness of a sheet of paper. A big gap means high nut slots.</li>
<li><strong>Intonation:</strong> tune the open string exactly, then play it at the 12th fret. The tuner should show the same note, within a few cents.</li>
</ul>
<h3>Strings matter</h3>
<p>String thickness is called <strong>gauge</strong>. Sets are named after the thinnest string: "12s" (light, 12–53) are standard on acoustics; "11s" (custom light, 11–52) or "10s" (extra light, 10–47) are noticeably easier to press and are an excellent choice for your first months. You lose a little volume and gain a lot of comfort. Coated strings last longer in humid climates.</p>
<h3>Leave these to a technician</h3>
<p>Adjusting the truss rod, filing the nut and sanding the saddle are quick jobs for a repair person and easy to get wrong at home. A basic set-up is inexpensive, and worth repeating whenever the seasons change dramatically or you change string gauge.</p>
<h3>Signs your guitar needs attention</h3>
<ul>
<li>Barre chords are impossible even though your technique is fine on a friend's guitar.</li>
<li>Open chords are in tune but chords higher up sound sour.</li>
<li>New buzzing after the monsoon or after a winter of air-conditioning.</li>
<li>The strings look visibly high above the fretboard near the body.</li>
</ul>`,
  },
  {
    id: 'accessories',
    title: 'The few accessories worth having',
    category: 'Getting started',
    html: `
<p>Guitar shops sell hundreds of gadgets. You need very few of them.</p>
<h3>Essential</h3>
<ul>
<li><strong>Picks (plectrums).</strong> Buy a mixed handful. Thin picks (about 0.5 mm) bend easily and make strumming smooth and forgiving — ideal at first. Medium picks (about 0.7 mm) are the best all-rounders for strumming and single notes. Heavy picks (1 mm and up) give control for lead playing. They cost very little and you will lose them, so buy plenty.</li>
<li><strong>A tuner.</strong> You already have one: this app's Tuner. A clip-on tuner is a handy extra for noisy rooms because it senses vibration rather than sound.</li>
<li><strong>A spare set of strings.</strong> Strings break at the worst moments, usually the thin ones.</li>
</ul>
<h3>Very useful</h3>
<ul>
<li><strong>A capo.</strong> A spring-loaded "trigger" capo is the easiest to use. You will need one from Level 4, and it is the key to playing along with songs in awkward keys. See the <em>Capo guide</em>.</li>
<li><strong>A stand or wall hanger.</strong> A guitar you can see is a guitar you pick up. A guitar in its case under the bed is practised once a week. This is the cheapest way to double your practice time.</li>
<li><strong>A strap.</strong> Useful even when sitting, because it holds the guitar in the same position every time, and essential if you ever stand up to play.</li>
<li><strong>A string winder with a cutter.</strong> Makes changing strings a ten-minute job.</li>
<li><strong>A soft cloth.</strong> Wipe the strings after playing and they will last far longer.</li>
</ul>
<h3>Nice later on</h3>
<ul>
<li><strong>A padded gig bag or case</strong> if the guitar ever leaves the house.</li>
<li><strong>A footstool or a cushion support</strong> if you find your leg position uncomfortable.</li>
<li><strong>Headphones</strong> — wired ones work best with this app, so the microphone hears only your guitar and not the guide sound.</li>
<li><strong>A humidity pack</strong> for the case if you live somewhere very dry or very damp (see <em>Care, climate and humidity</em>).</li>
</ul>
<h3>Skip for now</h3>
<p>Finger-strengthening grips, fretboard stickers, fingertip protectors and "chord-pressing" devices. Calluses and strength come from playing the guitar, and stickers teach your eyes instead of your ears and hands.</p>`,
  },
  {
    id: 'string-names-and-tuning',
    title: 'String names and tuning (with the app and by ear)',
    category: 'Getting started',
    html: `
<p>An out-of-tune guitar makes even perfect playing sound wrong, so tuning is the first skill of every practice session. It takes a minute once you know how.</p>
<h3>The six strings</h3>
<table>
<thead><tr><th>String</th><th>Note</th><th>Description</th></tr></thead>
<tbody>
<tr><td>6</td><td>E (low)</td><td>Thickest, nearest your face</td></tr>
<tr><td>5</td><td>A</td><td></td></tr>
<tr><td>4</td><td>D</td><td></td></tr>
<tr><td>3</td><td>G</td><td></td></tr>
<tr><td>2</td><td>B</td><td></td></tr>
<tr><td>1</td><td>E (high)</td><td>Thinnest, nearest the floor</td></tr>
</tbody>
</table>
<p>Guitarists number strings from the thin one. "Top string" confusingly means the thin, high-sounding one. To remember the names from thick to thin: <strong>E</strong>ddie <strong>A</strong>te <strong>D</strong>ynamite, <strong>G</strong>ood <strong>B</strong>ye <strong>E</strong>ddie.</p>
<h3>Tuning with the app</h3>
<ol>
<li>Open the <strong>Tuner</strong> and allow the microphone.</li>
<li>Pluck one string and let it ring. The tuner shows the nearest note and how far off you are.</li>
<li>If the needle is to the left you are <strong>flat</strong> (too low): tighten the string. To the right you are <strong>sharp</strong> (too high): loosen it.</li>
<li>Turn the peg slowly while the string is ringing, and pluck again every couple of seconds.</li>
<li>Go through all six strings, then check them all once more — tightening one string slightly changes the others.</li>
</ol>
<h3>Tips that save broken strings</h3>
<ul>
<li><strong>Follow the string to its peg</strong> with your eyes before you turn anything. Turning the wrong peg is how strings snap.</li>
<li><strong>Check the note name, not just the needle.</strong> If the tuner says D sharp or F when you are tuning the E string, you are a whole note away. A string tuned far too high will break.</li>
<li><strong>Tune up to the note.</strong> If you are sharp, loosen until you are slightly flat, then tighten up to pitch. The string holds its tuning better.</li>
<li>New strings stretch and go flat for a day or two. That is normal; keep retuning.</li>
</ul>
<h3>Tuning by ear: the fifth-fret method</h3>
<p>If one string is right (use the tuner, or the reference tones in the Tuner), you can tune the rest to it:</p>
<ol>
<li>Press string 6 at fret 5. That note should match open string 5 (A).</li>
<li>Press string 5 at fret 5 — matches open string 4 (D).</li>
<li>Press string 4 at fret 5 — matches open string 3 (G).</li>
<li>Press string 3 at <strong>fret 4</strong> — matches open string 2 (B). This is the one exception.</li>
<li>Press string 2 at fret 5 — matches open string 1 (E).</li>
</ol>
<p>Play the two notes together and listen. When they are nearly the same you will hear a slow "wow-wow-wow" pulsing, called <strong>beats</strong>. As you approach the right pitch the pulsing slows down; when it disappears, the strings agree. Training your ear to hear this is one of the most valuable things you can do, so try it once a week even though the tuner is quicker.</p>
<h3>Why does my guitar go out of tune?</h3>
<ul>
<li>New strings that are still stretching.</li>
<li>Changes in temperature and humidity — a guitar carried from an air-conditioned room into monsoon air will drift.</li>
<li>Too few wraps (or messy wraps) around the tuning post.</li>
<li>A capo clamped too hard, or squeezing chords with far more force than needed.</li>
</ul>`,
  },

  // ================================================================================================
  // Practice
  // ================================================================================================
  {
    id: 'how-to-practise',
    title: 'How to practise (and how little is enough)',
    category: 'Practice',
    html: `
<p>The honest secret of learning guitar as a busy adult: <strong>ten focused minutes every day beats two hours on Sunday.</strong> Skills are built while you sleep, between sessions. Each short practice gives your brain something new to consolidate overnight; one long session gives it the same amount of material and six nights of nothing.</p>
<h3>How much is enough?</h3>
<ul>
<li><strong>10 minutes a day</strong> — real, steady progress. If this is all you have, it is enough.</li>
<li><strong>20 minutes a day</strong> — the sweet spot for a hobbyist. This is the app's default daily goal.</li>
<li><strong>30 minutes or more</strong> — faster progress, as long as you take a short break in the middle and stay relaxed.</li>
<li><strong>On a terrible day</strong> — pick the guitar up, tune it and play one chord change ten times. Two minutes keeps the habit alive, and the habit is everything.</li>
</ul>
<h3>The shape of a good session</h3>
<ol>
<li><strong>Tune</strong> (1 minute). Always.</li>
<li><strong>Warm up</strong> (2 minutes). Something easy you already know — an old song, a slow scale.</li>
<li><strong>Review a weak spot</strong> (3–5 minutes). The chord change that is still slow; yesterday's strumming pattern. The one-minute change trainer lives here.</li>
<li><strong>Learn something new</strong> (5–10 minutes). The next lesson, while your concentration is fresh.</li>
<li><strong>Play</strong> (5 minutes or more). A song, start to finish, without stopping for mistakes. This is the reward, and it is also practice.</li>
</ol>
<p>The Home screen builds exactly this plan for you each day in 10, 20 or 30-minute versions.</p>
<h3>Practise slowly — properly slowly</h3>
<p>Your hands learn whatever you repeat, including mistakes. If you play a passage fast and wrong five times, you have practised being wrong. Slow the speed in the player to 60 or 70 per cent, or use <em>Wait</em> mode, and play it correctly. Speed arrives by itself once the movement is right; it cannot be forced.</p>
<h3>Practise the hard bit, not the whole song</h3>
<p>If one chord change keeps tripping you, loop just those two chords for a minute. Repairing two bars does more good than playing a whole song around a hole.</p>
<h3>Practising versus playing</h3>
<p><strong>Practising</strong> is working on things you cannot do yet: slow, repetitive, a little uncomfortable. <strong>Playing</strong> is enjoying what you can already do. You need both. All practice and no play is why people quit; all play and no practice is why people stay stuck for years.</p>
<h3>When you feel stuck</h3>
<ul>
<li><strong>Plateaus are normal.</strong> Progress on an instrument comes in steps, not in a smooth slope. A flat week often comes just before a jump.</li>
<li><strong>Go back two lessons</strong> and replay something that used to be hard. Notice that it is now easy. You are improving.</li>
<li><strong>Change the material:</strong> if chords are frustrating you, spend two days on melodies or the ear trainer.</li>
<li><strong>Look at the Progress screen.</strong> Chord-change speeds and practice minutes do not lie, even when your mood does.</li>
</ul>
<h3>Small habits that make a big difference</h3>
<ul>
<li>Keep the guitar on a stand where you can see it.</li>
<li>Attach practice to something you already do: after morning chai, before dinner.</li>
<li>Stop while it is still fun. Ending on a small success makes you want to come back tomorrow.</li>
</ul>`,
  },
  {
    id: 'sore-fingers-and-calluses',
    title: 'Sore fingers and calluses',
    category: 'Practice',
    html: `
<p>Every guitarist who has ever lived had sore fingertips for the first few weeks. Steel strings press a thin line into soft skin, and it stings. This is not a sign that you are doing it wrong or that your hands are unsuited to the guitar. It passes — and faster than you expect.</p>
<h3>What to expect</h3>
<ul>
<li><strong>Days 1–7:</strong> tender fingertips after a few minutes of playing. You may see grooves in the skin. Normal.</li>
<li><strong>Weeks 2–3:</strong> the skin begins to toughen. Some peeling is common. The soreness arrives later in each session.</li>
<li><strong>Weeks 4–6:</strong> you have calluses — slightly hardened pads — and chords stop hurting. From here on you will barely think about it.</li>
</ul>
<h3>How to get through it</h3>
<ul>
<li><strong>Short and often.</strong> Three five-minute sessions in a day build calluses faster, and with far less pain, than one fifteen-minute session.</li>
<li><strong>Stop when it becomes sharp.</strong> A dull ache is fine. Stinging, burning pain means you are done for now. Never play through a blister.</li>
<li><strong>Press close to the fret.</strong> A finger placed just behind the fret wire needs about half the pressure of one placed in the middle of the gap.</li>
<li><strong>Press only as hard as you need.</strong> Try this: fret a note, pluck it repeatedly and slowly relax your finger until the note begins to buzz. Then add back just a touch of pressure. That is all the force a note requires — most beginners use two or three times as much.</li>
<li><strong>Keep your fretting-hand nails short.</strong> Long nails stop the fingertip from standing upright on the string.</li>
<li><strong>Check your guitar.</strong> High action and heavy strings multiply the pain. Lighter strings and a proper set-up help enormously.</li>
</ul>
<h3>Looking after your fingertips</h3>
<ul>
<li>Do not practise straight after a long bath, a swim or washing dishes — softened skin blisters and peels easily. Wait half an hour.</li>
<li>Do not pick or bite peeling skin. File rough edges smooth with a nail file so that they do not catch on the strings.</li>
<li>If you get a blister, rest that finger for a day or two. You can still practise strumming rhythms with muted strings, or use the ear trainer.</li>
<li>Avoid moisturiser on the fingertips just before playing.</li>
</ul>
<h3>Pain that is <em>not</em> normal</h3>
<p>Sore fingertips are expected. Pain in the wrist, thumb joint, forearm, elbow or shoulder is not — that is a sign of tension or awkward posture. Stop, shake your hands out and read <em>Posture, tension and healthy hands</em>.</p>`,
  },
  {
    id: 'posture-and-tension',
    title: 'Posture, tension and healthy hands',
    category: 'Practice',
    keywords: 'left-handed left handed lefty southpaw sitting wrist pain back ache',
    html: `
<p>Good posture on the guitar is not about looking correct. It is about making playing <strong>easy</strong> and keeping your hands, wrists and back comfortable for decades of enjoyment.</p>
<h3>Sitting</h3>
<ul>
<li>Use a chair without arms, and sit towards the front edge with your back upright but not stiff.</li>
<li>Rest the waist of the guitar on your right thigh (left thigh if you play left-handed). Both feet flat on the floor, or the guitar-side foot on a low footstool or a thick book.</li>
<li>The guitar's back rests lightly against your stomach and chest, tilted only slightly upwards. If you lean the guitar back to see the fretboard, your wrist has to bend sharply and everything becomes harder. Peek over the top instead.</li>
<li>Angle the neck upwards a little — headstock roughly level with your shoulder. A neck pointing at the floor forces the fretting wrist to bend.</li>
<li>Your strumming forearm rests on the upper edge of the body and holds the guitar steady, so your fretting hand never has to support the neck.</li>
</ul>
<h3>The fretting hand</h3>
<ul>
<li><strong>Thumb</strong> behind the neck, roughly opposite your first or second finger, relaxed — not clamped. For big open chords it may creep up over the top edge; that is fine.</li>
<li><strong>Wrist</strong> fairly straight. A deeply bent wrist is the commonest cause of aches.</li>
<li><strong>Fingers</strong> curved like a claw, landing on their tips, as though you were holding a small ball.</li>
<li><strong>Palm</strong> not touching the underside of the neck: leave a little air.</li>
<li><strong>Elbow</strong> hanging loosely by your side, free to swing in and out as chords change.</li>
</ul>
<h3>The strumming hand</h3>
<ul>
<li>Movement comes mostly from a loose rotation of the forearm and wrist, like shaking water off your hand or turning a doorknob. The elbow helps on big strums.</li>
<li>Hold the pick between the pad of the thumb and the <em>side</em> of the index finger, with only a few millimetres of the tip showing. Firm enough not to drop it; loose enough that it can flex.</li>
</ul>
<h3>The tension check</h3>
<p>Tension sneaks in whenever something is difficult. Every few minutes, stop and scan:</p>
<ul>
<li>Shoulders — have they risen towards your ears? Drop them.</li>
<li>Jaw — clenched? Tongue pressed to the roof of your mouth? Let go.</li>
<li>Fretting thumb — squeezing? Lighten it until the notes almost buzz.</li>
<li>Breath — are you holding it? Breathe out slowly.</li>
</ul>
<h3>Protecting your hands</h3>
<ul>
<li><strong>Warm up</strong> for a minute with something slow, especially in cold or air-conditioned rooms.</li>
<li><strong>Take a break</strong> of a minute or two every fifteen to twenty minutes. Shake your hands out and let your arms hang.</li>
<li><strong>Stop at pain.</strong> Tired muscles are fine; sharp, burning, tingling or numb sensations are not. Rest, and return with less force.</li>
<li>If pain in a joint or tendon persists for days even when you are not playing, rest completely and see a doctor or physiotherapist. It is rare, and it is far easier to deal with early.</li>
</ul>
<h3>Left-handed?</h3>
<p>Either way of playing works; plenty of left-handed people play right-handed guitars, since both hands have skilled jobs. If you are just starting and a normal guitar feels acceptable, staying right-handed gives you a wider choice of instruments. If it feels deeply wrong, get a left-handed guitar and switch on <strong>Left-handed guitar</strong> in Settings: every diagram and the game highway will be mirrored for you.</p>`,
  },

  // ================================================================================================
  // Troubleshooting
  // ================================================================================================
  {
    id: 'standing-with-a-strap',
    title: 'Playing standing up with a strap',
    category: 'Practice',
    keywords: 'strap standing stand up strap button strap pin stage perform lock',
    html: `
<p>Everything in the course is taught sitting down, because that is the easiest way to learn. Sooner or later you will want to stand: at a family gathering, around a fire, or just because a song feels better on your feet. A strap makes that possible, and five minutes of setting it up properly saves weeks of awkwardness.</p>
<h3>Fitting the strap</h3>
<ul>
<li><strong>The bottom end</strong> goes on the strap button at the very bottom of the body. Every steel-string acoustic has one.</li>
<li><strong>The top end</strong> depends on the guitar. If there is a second button where the neck joins the body, use it. If there is not (many acoustics have only one), tie the strap's lace around the headstock: under the strings, just behind the nut, with a firm knot. Straps for acoustic guitars are sold with this lace.</li>
<li>Push each strap hole fully over its button and give it a tug. A strap that slips off drops the guitar, so check it every time. Inexpensive rubber "strap locks" (or the rubber washer from a flip-top bottle) pushed on over the strap make it safe.</li>
</ul>
<h3>How high to wear it</h3>
<p>Set the length <strong>sitting down first</strong>: adjust the strap until it is just taut while the guitar rests on your leg in your normal playing position. Then stand up. The guitar will hang in almost exactly the place your hands already know.</p>
<ul>
<li>A good height puts the middle of the guitar body around your belt or a little above it, with the neck angled up at about the angle of a clock hand pointing to two o'clock.</li>
<li>Too low looks relaxed and makes barre chords and reaching round the neck much harder, because the fretting wrist has to bend sharply. If your wrist aches, shorten the strap.</li>
<li>Too high cramps the strumming arm. If your shoulder creeps up towards your ear, lengthen it a little.</li>
</ul>
<h3>What changes when you stand</h3>
<ul>
<li><strong>The guitar moves.</strong> Sitting, your leg holds it still. Standing, let the forearm of your strumming arm rest on the upper edge of the body to steady it. Do not grip the neck to hold the guitar up: the strap does that, and your fretting hand must stay free.</li>
<li><strong>You cannot see the fretboard as well.</strong> The guitar hangs flatter against you. Resist tilting it back to look; use the dots on the top edge of the neck, and trust your hands. This is good practice for looking at your audience instead of your fingers.</li>
<li><strong>Your strumming arm travels further.</strong> Strum from the elbow and wrist as before, but expect your first few patterns to feel clumsy. Play a song you know well, slowly.</li>
<li><strong>Stand evenly.</strong> Weight on both feet, knees soft, shoulders level. The strap should sit flat on the shoulder nearer the headstock. A wider strap (five centimetres or more) spreads the weight and is worth it for an acoustic.</li>
</ul>
<h3>A five-minute routine for the first week</h3>
<ol>
<li>Sitting with the strap on, play one song through.</li>
<li>Stand up without changing anything and play it again at 70% speed. Use <strong>Wait for me</strong> mode so nothing rushes you.</li>
<li>Play your one-minute chord changes standing. They will be slower for a few days, then catch up.</li>
<li>Finish with the song once more at full speed.</li>
</ol>
<p>Practise standing a little whenever you plan to perform standing. Hands learn positions, not just shapes: a song that is solid sitting down needs a few run-throughs on your feet before it is solid there too.</p>
<h3>Small things that help</h3>
<ul>
<li>Keep a pick tucked under the strap or in a pick holder on it; dropped picks vanish.</li>
<li>If the guitar is "neck-heavy" and the headstock sinks, a suede or cotton strap grips your shoulder better than a slippery nylon one.</li>
<li>Take the guitar off by lifting the strap over your head with one hand while the other holds the neck. Never let it hang from one button.</li>
</ul>`,
  },
  {
    id: 'buzzing-and-muted-strings',
    title: 'Buzzing and muted strings: a troubleshooting guide',
    category: 'Troubleshooting',
    html: `
<p>A chord that buzzes or has dead strings is the most common beginner frustration — and it is always fixable. There are only a handful of causes. Work through them like a detective: play the chord <strong>one string at a time</strong> and find exactly which string misbehaves. The app's <em>Check my chord</em> button in the chord library does the same job and tells you which strings sound quiet.</p>
<h3>The string buzzes (a rattling, fuzzy sound)</h3>
<ul>
<li><strong>Finger too far from the fret.</strong> By far the commonest cause. Slide the fingertip forwards until it sits just behind the metal fret wire — close, but not on top.</li>
<li><strong>Not quite enough pressure.</strong> Usually a result of the first problem. Fix the position first; only then add pressure.</li>
<li><strong>The finger is being pulled out of place</strong> by a stretch elsewhere in the chord. Bring your elbow in towards your body, or drop your wrist slightly, to give the fingers more reach.</li>
<li><strong>Strumming too hard.</strong> A string hit violently will rattle against the frets however well it is fretted. Ease off and it clears.</li>
</ul>
<h3>The string is dead (a dull "thunk", no note)</h3>
<ul>
<li><strong>A neighbouring finger is touching it.</strong> The classic case: the underside of a finger leaning on the string below. Curl your fingers more so that they come down onto the strings like little hammers, from above. Short fingernails are essential for this.</li>
<li><strong>The palm is touching the first string.</strong> If the thin E string is dead in chords such as C, D or F, the base of your index finger is probably brushing it. Push your wrist forwards a little, away from you, so that there is air under the neck.</li>
<li><strong>The finger is on top of the fret wire</strong> instead of behind it. Move back a few millimetres.</li>
<li><strong>The thumb is too high.</strong> A thumb hooked far over the neck flattens the fingers. Lower it to the middle of the back of the neck and the fingers will arch.</li>
</ul>
<h3>Usual suspects, chord by chord</h3>
<table>
<thead><tr><th>Chord</th><th>Typical problem</th><th>Fix</th></tr></thead>
<tbody>
<tr><td>C</td><td>Open G string or high E string dead</td><td>Arch finger 2 and finger 1 more; bring the wrist forwards</td></tr>
<tr><td>G</td><td>5th string muted</td><td>Stand the finger on string 6 more upright</td></tr>
<tr><td>D</td><td>High E string dead or buzzing</td><td>Curl finger 3 so it does not lean on string 1; keep finger 2 close to its fret</td></tr>
<tr><td>Am / E</td><td>Open first string dead</td><td>Finger 1 is lying flat — stand it on its tip</td></tr>
<tr><td>A</td><td>One of the three fretted strings buzzes</td><td>Three fingers share one fret: angle them so that each gets as close to the fret wire as possible</td></tr>
<tr><td>F / barre chords</td><td>Strings 2 or 3 dead under the barre</td><td>Roll finger 1 slightly onto its bony side; move it closer to the fret</td></tr>
</tbody>
</table>
<h3>Buzzes that are the guitar's fault</h3>
<ul>
<li><strong>An open string buzzes</strong> even though no finger is near it: the nut slot may be too low, or the neck needs adjusting.</li>
<li><strong>The same fret buzzes for every finger and every string:</strong> one fret may be higher than the others.</li>
<li><strong>Everything buzzes after a change in the weather:</strong> the neck has moved with the humidity. A quick truss-rod adjustment by a technician will cure it.</li>
<li><strong>A rattle that is not from the strings:</strong> check for a loose tuning-peg nut, a loose strap button, or the loose end of a string vibrating at the headstock.</li>
</ul>
<h3>Be patient with yourself</h3>
<p>A clean chord needs four things at once: fingertip position, finger arch, enough pressure and a relaxed hand. Nobody gets all four in the first week. If three or four strings out of six ring, that chord is good enough to use in songs today — it will clean itself up over the next few weeks of playing.</p>`,
  },
  {
    id: 'chord-change-troubleshooting',
    title: 'Chord changes: getting them fast and smooth',
    category: 'Troubleshooting',
    html: `
<p>Knowing a chord and <em>changing to it in time</em> are different skills. Every beginner goes through a stage where the strumming has to stop while the fingers find the next shape. Here is how to get past it.</p>
<h3>Rule one: the strumming hand never stops</h3>
<p>Music can survive a sloppy chord. It cannot survive a stopped beat. Keep your strumming hand moving in time and make your fretting hand catch up — even if the first strum of the new chord is half-formed or catches open strings. Listen closely to any recording: professionals often strum open strings on the last up-strum before a change. It is part of the sound.</p>
<h3>Rule two: move early</h3>
<p>Start leaving the old chord during the <strong>last strum of the bar</strong>, not after it. If you wait until the new bar begins, you are already late.</p>
<h3>Five techniques that speed up any change</h3>
<ol>
<li><strong>Anchor fingers.</strong> If a finger plays the same note in both chords, leave it down. For example, finger 1 stays on the B string at fret 1 between C and Am; finger 3 can stay on the B string at fret 3 between D and Dsus4 or Cadd9.</li>
<li><strong>Guide fingers.</strong> If a finger stays on the same string but changes fret, slide it without lifting. Finger 1 slides one fret along the G string between D and E; finger 3 slides one fret along the B string between D (fret 3) and A (fret 2).</li>
<li><strong>Move the shape, not the fingers.</strong> Em to Am, or E to Am: the fingers keep the same formation and shift across one string as a block.</li>
<li><strong>Lead with the hardest finger.</strong> Decide which finger lands first — usually the one on the lowest string, since you strum that string first — and let the others follow.</li>
<li><strong>Stay close.</strong> Lift your fingers only a few millimetres off the strings. Fingers that fly away have a long journey back.</li>
</ol>
<h3>The one-minute change drill</h3>
<p>This is the most effective chord exercise ever invented, and the app has a trainer for it (Tools → One-minute changes):</p>
<ol>
<li>Pick two chords.</li>
<li>Set one minute on the timer.</li>
<li>Change back and forth, one strum per chord, counting every change.</li>
<li>Write down the score (the app saves it for you).</li>
</ol>
<p>Do not worry about perfectly clean chords during the drill; worry about getting the fingers down together. <strong>30 changes a minute</strong> is enough to play slow songs. <strong>60 a minute</strong> means the change will never bother you again. Do two or three pairs a day and watch the numbers climb in the Progress screen.</p>
<h3>Train the fingers to land together</h3>
<p>Beginners place fingers one at a time. To break the habit:</p>
<ul>
<li><strong>Air changes:</strong> form the chord, lift all the fingers one centimetre off the strings while holding the shape, and put them back. Repeat ten times.</li>
<li><strong>Look away:</strong> once a change is reasonable, practise it without looking at your hand. Your fingers know more than you think.</li>
<li><strong>Squeeze and release:</strong> hold the chord, relax the pressure without moving, squeeze again. It teaches the hand the shape without tension.</li>
</ul>
<h3>Common sticking points</h3>
<ul>
<li><strong>G to C:</strong> every finger moves. Lead with finger 3 to the 5th string, fret 3.</li>
<li><strong>C to G:</strong> lead with the finger that goes to the 6th string.</li>
<li><strong>Anything to D:</strong> aim finger 3 at the B string, fret 3; the triangle forms around it.</li>
<li><strong>Anything to F or a barre chord:</strong> land the barre finger first, then drop the rest as a block. See <em>Barre chord survival guide</em>.</li>
</ul>
<h3>Simplify in the meantime</h3>
<p>If a song's changes are still too fast, strum just once per chord and let it ring, or slow the player to 60 per cent. Playing a simple version in time is better practice than struggling through the full version out of time.</p>`,
  },
  {
    id: 'strumming-troubleshooting',
    title: 'Strumming: fixing the common problems',
    category: 'Troubleshooting',
    html: `
<p>Good strumming sounds relaxed and even. It comes from one idea: <strong>your hand swings like a pendulum, down and up, all the time, in strict time — and the pattern is only a decision about which swings touch the strings.</strong></p>
<h3>The pendulum</h3>
<p>Count "1 &amp; 2 &amp; 3 &amp; 4 &amp;". Your hand moves <strong>down on every number</strong> and <strong>up on every "&amp;"</strong>, whether or not you hit the strings. A "missed" strum is still a movement; it just passes a centimetre in front of the strings. If you learn this, every strumming pattern in the world becomes easy. If you stop your hand to wait for the next strum, every pattern becomes hard.</p>
<h3>Problem: my strumming sounds stiff and choppy</h3>
<ul>
<li>You are probably holding the pick too tightly. Hold it just firmly enough not to drop it, and let it tilt slightly as it crosses the strings.</li>
<li>Strum from a loose wrist and rotating forearm, as if shaking water from your fingers. A locked wrist moved from the elbow sounds like chopping wood.</li>
<li>Try a thinner pick (around 0.5 mm) for a while. It forgives everything.</li>
</ul>
<h3>Problem: the pick catches in the strings or flies out of my hand</h3>
<ul>
<li>Too much pick is showing. Only two or three millimetres of the tip should stick out beyond your thumb.</li>
<li>You are digging in too deep. The pick should skim the surface of the strings, not plough through them.</li>
<li>Angle the pick slightly: tilted a little downwards on down-strums and upwards on up-strums, so it glides.</li>
</ul>
<h3>Problem: my up-strums sound harsh or clumsy</h3>
<ul>
<li>Up-strums should be <strong>lighter</strong> than down-strums and need only catch the top two to four strings. Do not try to hit all six on the way up.</li>
<li>Let the wrist turn so the pick leans the other way on the way up.</li>
</ul>
<h3>Problem: I lose the beat or speed up</h3>
<ul>
<li>Turn the metronome on and tap your foot on every click. The foot is the conductor.</li>
<li>Count aloud. It feels awkward, and it works within days.</li>
<li>Mute the strings with your fretting hand and practise the pattern as pure rhythm — no chords to think about.</li>
<li>Slow down. The app judges timing and shows whether you tend to be early or late; most beginners rush.</li>
</ul>
<h3>Problem: I cannot strum and change chords at the same time</h3>
<p>Learn each separately first. Play the pattern on one chord until you can do it while talking. Then add the change, moving your fretting hand during the last up-strum of the bar. See <em>Chord changes</em>.</p>
<h3>Problem: I keep hitting strings I should not</h3>
<ul>
<li>For D-family chords, start the strum from the 4th string; for A and C families, from the 5th. Aim, and accept that you will sometimes miss.</li>
<li>Let spare fretting fingers or your thumb lightly touch a string you want silent — for example, the thumb can reach over to mute the 6th string under a D or C chord.</li>
</ul>
<h3>Problem: it all sounds the same</h3>
<p>Add <strong>accents</strong>. Play beats 2 and 4 a little louder and everything suddenly grooves. Play the verse softly near the neck and the chorus harder near the bridge. Dynamics — louder and softer — are what make strumming sound like music.</p>
<h3>Playing without a pick</h3>
<p>You can strum with the nail of your index finger on the way down and the nail of your thumb on the way up, or with the thumb alone for a soft, warm sound. Many ballads sound better this way. The app hears either.</p>
<h3>A note on what the app can hear</h3>
<p>The microphone cannot tell a down-strum from an up-strum. The app judges <em>when</em> you strum and whether the chord sounds right, not the direction. The arrows are there to teach your hand the pendulum.</p>`,
  },
  {
    id: 'barre-chord-survival',
    title: 'Barre chord survival guide (including the dreaded F)',
    category: 'Troubleshooting',
    html: `
<p>A barre chord uses one finger laid flat across several strings, like a movable nut. F major is usually the first, and it has ended more guitar journeys than anything else — needlessly. Barre chords take <strong>weeks</strong>, not days, and there is a gentle path up to them.</p>
<h3>The F ladder: four steps</h3>
<ol>
<li><strong>Fmaj7</strong> — three fingers, no barre, open first string. Sounds lovely and works in place of F in most songs.</li>
<li><strong>Small F</strong> — finger 1 flattens to cover strings 1 and 2 at fret 1; strum only the top four strings. This is the F used through Level 4.</li>
<li><strong>Full F barre</strong> — finger 1 across all six strings at fret 1, with an E-major shape made by fingers 2, 3 and 4 in front of it.</li>
<li><strong>Moving it</strong> — slide the same shape up two frets and it is G; two more and it is A. One shape, every major chord.</li>
</ol>
<p>Spend as long as you need on each step. Songs do not mind which F you use.</p>
<h3>Technique: it is leverage, not strength</h3>
<ul>
<li><strong>Roll the barre finger</strong> slightly onto its outer, bony edge (the side nearest the thumb). The soft underside of the finger has creases that swallow strings.</li>
<li><strong>Get close to the fret.</strong> The barre should lie right behind the fret wire, almost touching it.</li>
<li><strong>Thumb low,</strong> behind the neck, roughly opposite the barre finger or the second finger, pointing upwards.</li>
<li><strong>Pull back with your arm.</strong> Instead of squeezing thumb against finger, let the weight of your arm pull the fingers gently into the fretboard, with the guitar's body held steady by your strumming forearm. This is the real secret.</li>
<li><strong>Elbow in.</strong> Tuck the fretting elbow towards your ribs; it rotates the hand into a stronger position.</li>
<li><strong>Adjust up and down.</strong> If one string is dead, it may be lying in a finger crease. Shift the barre finger a couple of millimetres higher or lower across the neck.</li>
</ul>
<h3>How to practise them</h3>
<ul>
<li><strong>Start higher up the neck.</strong> A barre at the 5th or 7th fret is much easier than at the 1st, because the strings are slacker there. Make the shape at fret 5, get it ringing, then work downwards one fret at a time.</li>
<li><strong>Use a capo.</strong> Put a capo on fret 1 or 2 and practise the F shape just above it. The capo lowers the strings and removes most of the struggle.</li>
<li><strong>Thirty seconds at a time.</strong> Squeeze, pick through the strings one by one, release, shake out. Three or four attempts a day is plenty. Long barre sessions only strain the thumb.</li>
<li><strong>Relax between strums.</strong> In a real song you can release the pressure (without lifting off) between chords and even between strums. Nobody clamps continuously.</li>
</ul>
<h3>The two shapes that unlock the neck</h3>
<table>
<thead><tr><th>Shape</th><th>Root on</th><th>Barre at 1</th><th>Barre at 2</th><th>Barre at 3</th><th>Barre at 5</th></tr></thead>
<tbody>
<tr><td>E shape (like F)</td><td>String 6</td><td>F</td><td>F#</td><td>G</td><td>A</td></tr>
<tr><td>Em shape</td><td>String 6</td><td>Fm</td><td>F#m</td><td>Gm</td><td>Am</td></tr>
<tr><td>A shape</td><td>String 5</td><td>Bb</td><td>B</td><td>C</td><td>D</td></tr>
<tr><td>Am shape</td><td>String 5</td><td>Bbm</td><td>Bm</td><td>Cm</td><td>Dm</td></tr>
</tbody>
</table>
<h3>Honest alternatives</h3>
<ul>
<li><strong>Use a capo</strong> to move the song into a key with open chords. This is not cheating; professionals do it constantly.</li>
<li><strong>Bm</strong> can be played on the top four strings only while the full shape develops: finger 1 on string 1 at fret 2, finger 2 on string 2 at fret 3, and fingers 3 and 4 on strings 4 and 3 at fret 4.</li>
<li><strong>Power chords</strong> (F5, B5…) stand in for any major or minor barre chord in rock songs.</li>
</ul>
<h3>If it will not ring after weeks of trying</h3>
<p>Check the guitar. High strings at the nut make first-fret barres brutal on any instrument. Put a capo on fret 1 and play your F shape at "fret 2": if it suddenly works, your guitar needs a set-up, not your hand.</p>`,
  },

  // ================================================================================================
  // Rhythm & strumming
  // ================================================================================================
  {
    id: 'rhythm-and-counting',
    title: 'Rhythm and counting',
    category: 'Rhythm & strumming',
    html: `
<p>Rhythm is the part of music that makes people tap their feet. A guitarist with simple chords and solid rhythm sounds good; a guitarist with fancy chords and shaky rhythm does not. Fortunately rhythm can be learned by counting.</p>
<h3>Beat, tempo, bar</h3>
<ul>
<li><strong>Beat</strong> — the steady pulse you tap your foot to. (In Indian music: the <em>matra</em>.)</li>
<li><strong>Tempo</strong> — how fast the beats go, measured in beats per minute (bpm). 60 bpm is one beat per second; 120 is a brisk walk. (The <em>laya</em>.)</li>
<li><strong>Bar</strong> (or measure) — a small group of beats, usually four. Chord charts are written bar by bar. (A short rhythm cycle, like one round of a taal.)</li>
<li><strong>Time signature</strong> — how many beats are in each bar. <strong>4/4</strong> means four beats per bar and covers most pop, rock and film music. <strong>3/4</strong> means three (a waltz). <strong>6/8</strong> means six quick beats felt as two big sways.</li>
</ul>
<h3>Note lengths, and how to count them</h3>
<table>
<thead><tr><th>Name</th><th>Lasts</th><th>Count in a 4/4 bar</th></tr></thead>
<tbody>
<tr><td>Whole note</td><td>4 beats</td><td>1 (2 3 4)</td></tr>
<tr><td>Half note</td><td>2 beats</td><td>1 (2) 3 (4)</td></tr>
<tr><td>Quarter note</td><td>1 beat</td><td>1 2 3 4</td></tr>
<tr><td>Eighth note</td><td>half a beat</td><td>1 &amp; 2 &amp; 3 &amp; 4 &amp;</td></tr>
<tr><td>Sixteenth note</td><td>quarter of a beat</td><td>1 e &amp; a 2 e &amp; a …</td></tr>
<tr><td>Triplet</td><td>a third of a beat</td><td>1-trip-let 2-trip-let …</td></tr>
</tbody>
</table>
<p>A <strong>dot</strong> after a note makes it half as long again (a dotted quarter lasts one and a half beats). A <strong>rest</strong> is a measured silence. A <strong>tie</strong> joins two notes into one longer one.</p>
<h3>How the app shows rhythm</h3>
<p>Strumming patterns are written with one symbol per slot: <strong>D</strong> for a down-strum, <strong>U</strong> for an up-strum, <strong>x</strong> for a muted strum and <strong>-</strong> for a silent swing. Eight symbols in a 4/4 bar are eighth notes, so <strong>D-DU-UDU</strong> reads "1, 2-&amp;, &amp;-4-&amp;". On the highway, strums and notes fall towards the strike line at the tempo of the music, and vertical lines mark each beat and bar.</p>
<h3>Three ways to feel the beat</h3>
<ul>
<li><strong>Tap your foot</strong> on every beat — heel down on 1, 2, 3, 4. This is the most important habit in rhythm playing.</li>
<li><strong>Count aloud</strong> while you play. If you cannot count it, you do not quite know it yet.</li>
<li><strong>Use the metronome</strong> (Tools → Metronome). It is not a punishment; it is a patient drummer who never rushes.</li>
</ul>
<h3>Strong and weak beats</h3>
<p>In 4/4, beat 1 is the strongest. Rock and pop put a "backbeat" accent on 2 and 4 — where the audience claps and the snare drum hits. In 3/4 the accent is ONE-two-three. In 6/8 it is ONE-two-three-FOUR-five-six. Leaning on the right beats is what makes a rhythm feel like a particular style.</p>
<h3>Straight and swung</h3>
<p>"Straight" eighth notes divide the beat evenly: 1-and-2-and. "Swung" or "shuffle" eighths are long-short, long-short, like a heartbeat or a skipping walk, and they are the sound of the blues. In the app, a shuffle is written as twelve slots per bar — three per beat — with the middle one left silent.</p>
<h3>Indian rhythm cycles on the guitar</h3>
<table>
<thead><tr><th>Taal</th><th>Beats</th><th>Western equivalent</th><th>Where you hear it</th></tr></thead>
<tbody>
<tr><td>Keherwa</td><td>8</td><td>4/4 counted in eighths</td><td>Most film songs, bhajans, qawwali</td></tr>
<tr><td>Dadra</td><td>6</td><td>6/8 (or a fast 3/4)</td><td>Light romantic songs, lullabies, ghazals</td></tr>
<tr><td>Rupak</td><td>7</td><td>7/8</td><td>Some ghazals and classical-flavoured songs</td></tr>
<tr><td>Teentaal</td><td>16</td><td>Four bars of 4/4</td><td>Classical and semi-classical pieces</td></tr>
</tbody>
</table>
<p>The songs <em>Keherwa Groove</em> and <em>Dadra Sway</em> in the song library let you practise the two that matter most.</p>
<h3>If you think you have "no rhythm"</h3>
<p>You can walk steadily and clap along at a wedding, so you have rhythm. What you lack is practice at coordinating two hands while counting. Put on any song, and simply tap the beat on your knee while saying "1, 2, 3, 4". Then tap eighth notes with the other hand. Two minutes a day of this, away from the guitar, works wonders.</p>`,
  },
  {
    id: 'strumming-pattern-cookbook',
    title: 'Strumming pattern cookbook',
    category: 'Rhythm & strumming',
    html: `
<p>A collection of patterns that between them cover almost every song you will want to play. They are written the way the app writes them: <strong>D</strong> down, <strong>U</strong> up, <strong>x</strong> muted "chick", <strong>-</strong> a silent swing of the hand. You can try any of them in Tools → Strumming trainer, or use them in your own charts in My Songs.</p>
<p>In every eight-slot pattern the slots are "1 &amp; 2 &amp; 3 &amp; 4 &amp;": downs fall on the numbers, ups on the "&amp;"s. Keep the hand swinging.</p>
<h3>4/4 — eight slots (eighth notes)</h3>
<table>
<thead><tr><th>Pattern</th><th>Name and feel</th><th>Use it for</th></tr></thead>
<tbody>
<tr><td>D---D---</td><td>Two slow strums</td><td>First songs; quiet verses</td></tr>
<tr><td>D-D-D-D-</td><td>Four on the floor</td><td>Anything, when in doubt; rock when played hard</td></tr>
<tr><td>D-D-D-DU</td><td>Four with a lift</td><td>First up-strum; marching folk songs</td></tr>
<tr><td>D-DUD-DU</td><td>Boom-chicka</td><td>Country, blues, lively folk</td></tr>
<tr><td>D-DU-UDU</td><td>The classic ("old faithful")</td><td>Acoustic pop, film ballads — the most useful pattern of all</td></tr>
<tr><td>D-DU-UD-</td><td>The classic, with a breath</td><td>Slower songs; leaves room for the chord change</td></tr>
<tr><td>DUDUDUDU</td><td>Constant eighths</td><td>Energetic choruses; accent beats 2 and 4</td></tr>
<tr><td>DDDDDDDD</td><td>All downs</td><td>Punk, rock, palm-muted verses</td></tr>
<tr><td>D-xU-UxU</td><td>Keherwa / dholak groove</td><td>Upbeat film songs, bhajans, qawwali</td></tr>
<tr><td>D-DUxUDU</td><td>Backbeat slap</td><td>Rock and pop with a percussive snare feel</td></tr>
<tr><td>D-xUD-xU</td><td>Boom-chick dance</td><td>Bhangra-flavoured and wedding dance numbers</td></tr>
<tr><td>D--U-UD-</td><td>Reggae-ish push</td><td>Laid-back, off-beat songs</td></tr>
</tbody>
</table>
<h3>3/4 — six slots (waltz time)</h3>
<table>
<thead><tr><th>Pattern</th><th>Name and feel</th><th>Use it for</th></tr></thead>
<tbody>
<tr><td>D-D-D-</td><td>Plain waltz: ONE, two, three</td><td>First waltzes; hymns</td></tr>
<tr><td>D-DUDU</td><td>Waltz with lilt (three beats: this one belongs to 3/4, not 6/8)</td><td>Folk ballads, carols</td></tr>
<tr><td>D-DUD-</td><td>Waltz with a breath</td><td>Slow, tender songs</td></tr>
</tbody>
</table>
<h3>6/8 — two sways per bar</h3>
<p>Six quick counts with strong pulses on 1 and 4. Every count is a down-stroke, so the hand swings down six times a bar and both big pulses land on a down. Up-strums only ever go <em>between</em> counts, which is why the rolling pattern is written on twelve slots (each count and the gap after it).</p>
<table>
<thead><tr><th>Pattern</th><th>Name and feel</th><th>Use it for</th></tr></thead>
<tbody>
<tr><td>D--D--</td><td>Just the two pulses</td><td>Learning to feel 6/8</td></tr>
<tr><td>D-DD-D</td><td>Dadra sway</td><td>Lullabies, light romantic film songs</td></tr>
<tr><td>D-D-DUD-D-DU</td><td>Rolling six: downs on every count, light ups after 3 and 6</td><td>Slow ballads in six</td></tr>
<tr><td>DDDDDD</td><td>Six even downs</td><td>Slow rock ballads; soul</td></tr>
</tbody>
</table>
<h3>Shuffle — twelve slots (three per beat)</h3>
<table>
<thead><tr><th>Pattern</th><th>Name and feel</th><th>Use it for</th></tr></thead>
<tbody>
<tr><td>D--D--D--D--</td><td>Triplet-feel quarters</td><td>Slow blues, first shuffle practice</td></tr>
<tr><td>D-UD-UD-UD-U</td><td>The shuffle: long-short, long-short</td><td>Blues, rock and roll, swing</td></tr>
</tbody>
</table>
<h3>Sixteen slots (sixteenth notes)</h3>
<p>Now the slots are "1 e &amp; a 2 e &amp; a…". Downs fall on the numbers and "&amp;"s; ups on the "e"s and "a"s. The hand moves twice as often and half as far.</p>
<table>
<thead><tr><th>Pattern</th><th>Name and feel</th><th>Use it for</th></tr></thead>
<tbody>
<tr><td>D-D-D-DUD-D-D-DU</td><td>Eighths with a flick</td><td>First sixteenth-note songs</td></tr>
<tr><td>D-D-D-DU-UD-D-DU</td><td>Driving sufi-rock pulse</td><td>Slow-burning anthems</td></tr>
<tr><td>D-DUDUD-D-DUDUDU</td><td>Stadium ballad</td><td>Slow modern pop with a busy strum</td></tr>
<tr><td>D-xUD-xUD-xUDUxU</td><td>Dance-floor sixteenths</td><td>Fast filmi dance numbers</td></tr>
<tr><td>D--UD-DU-UD-D-DU</td><td>Syncopated funk-pop</td><td>When you want it to groove</td></tr>
</tbody>
</table>
<h3>How to learn a new pattern</h3>
<ol>
<li><strong>Say it</strong> in rhythm: "down, down-up, up-down-up".</li>
<li><strong>Air-strum it</strong> with strings muted by your fretting hand, hand swinging constantly.</li>
<li><strong>Play it on one easy chord</strong> (Em is perfect) for a full minute.</li>
<li><strong>Add one chord change</strong>, then the whole song.</li>
</ol>
<h3>How to choose a pattern for a song</h3>
<ul>
<li>Tap along to the recording. Counting in fours? Use a 4/4 pattern. In threes or a rocking six? Use a 3/4 or 6/8 pattern.</li>
<li>Start with <strong>D-D-D-D-</strong> or <strong>D-DU-UDU</strong>. One of them fits about four songs in five.</li>
<li>Listen to the drums: copy the kick drum with your strong down-strums and the snare or handclap with accents or muted strums.</li>
<li>A pattern is a starting point, not a law. Real players vary it constantly — leave a strum out, add one in. If your hand keeps swinging in time, you cannot go wrong.</li>
</ul>`,
  },

  // ================================================================================================
  // Reading music
  // ================================================================================================
  {
    id: 'reading-tab-chord-boxes-and-charts',
    title: 'Reading chord boxes, tab, chord charts and the game highway',
    category: 'Reading music',
    html: `
<p>Guitarists rarely read traditional sheet music. Instead there are three simple picture-languages, and this app uses all of them. Ten minutes here and you will be able to read almost any guitar material you ever find.</p>
<h3>Chord boxes (chord diagrams)</h3>
<p>A chord box is a picture of the fretboard as if the guitar were standing upright facing you.</p>
<ul>
<li><strong>Vertical lines</strong> are the strings: the thickest (6th) on the left, the thinnest (1st) on the right.</li>
<li><strong>Horizontal lines</strong> are the frets. The thick line at the top is the nut. If a number such as "5fr" appears beside the box, the top line is that fret instead.</li>
<li><strong>Dots</strong> show where to press. The <strong>number</strong> in or under a dot is the finger: 1 index, 2 middle, 3 ring, 4 little finger.</li>
<li><strong>O</strong> above a string means play it open. <strong>X</strong> means do not play it (skip or mute it).</li>
<li>A <strong>curved or thick bar</strong> across several strings is a barre: one finger flattened across them all.</li>
</ul>
<p>Chord shapes are also written as six digits, from the 6th string to the 1st. <strong>x32010</strong> is C major: 6th string not played, 5th string fret 3, 4th string fret 2, 3rd open, 2nd fret 1, 1st open.</p>
<h3>Tablature (tab)</h3>
<p>Tab shows single notes and riffs. It has six horizontal lines, one per string — and here is the catch: <strong>the top line is the thin 1st string and the bottom line is the thick 6th string</strong>, as if you had laid the guitar flat on your lap and were looking down at it.</p>
<ul>
<li>A <strong>number on a line</strong> is the fret to press on that string. 0 means open.</li>
<li>Read <strong>left to right</strong>. Numbers stacked vertically are played together (a chord).</li>
<li>Plain tab does not show rhythm; you are expected to know how the tune goes. The app adds rhythm for you by spacing the notes in time.</li>
</ul>
<p>Common symbols: <strong>h</strong> hammer-on, <strong>p</strong> pull-off, <strong>/</strong> or <strong>\\</strong> slide up or down, <strong>b</strong> bend, <strong>~</strong> vibrato, <strong>x</strong> a muted, percussive note, <strong>PM</strong> palm mute.</p>
<h3>Chord charts (lead sheets)</h3>
<p>For songs, most guitarists use a chord chart: the chord names written in order, one per bar, with bar lines between them. For example:</p>
<p><strong>| G | D | Em | C |</strong></p>
<p>means four bars, one chord each. Two chords inside one bar share it equally. A strumming pattern is given once and repeated in every bar. Sections are labelled Intro, Verse, Chorus and Bridge. Songbooks and lyric sheets usually just write each chord name above the word where the change happens; <strong>My Songs → Paste a chord sheet</strong> reads exactly that layout.</p>
<h3>Chord name decoder</h3>
<table>
<thead><tr><th>You see</th><th>You say</th><th>What it is</th></tr></thead>
<tbody>
<tr><td>G</td><td>G (major)</td><td>Bright, happy chord</td></tr>
<tr><td>Gm</td><td>G minor</td><td>Sad, serious chord</td></tr>
<tr><td>G7</td><td>G seven</td><td>Bluesy; wants to move on to C</td></tr>
<tr><td>Gmaj7</td><td>G major seven</td><td>Dreamy, soft</td></tr>
<tr><td>Gm7</td><td>G minor seven</td><td>Mellow minor</td></tr>
<tr><td>Gsus4 / Gsus2</td><td>G suspended</td><td>Unresolved; usually followed by plain G</td></tr>
<tr><td>Gadd9</td><td>G add nine</td><td>G with one extra sparkling note</td></tr>
<tr><td>G5</td><td>G five</td><td>Power chord: two notes, neither major nor minor</td></tr>
<tr><td>G/B</td><td>G over B</td><td>G chord with B as the lowest note (a slash chord)</td></tr>
<tr><td>F# / Bb</td><td>F sharp / B flat</td><td>One fret higher than F / one fret lower than B</td></tr>
</tbody>
</table>
<h3>The game highway</h3>
<ul>
<li><strong>Melodies:</strong> six lanes, one per string, each in its own colour. Notes travel towards the strike line showing the <strong>fret number</strong>. Pluck that string at that fret as the note reaches the line. Long notes have tails: let them ring.</li>
<li><strong>Chord songs:</strong> chord names and a small diagram appear when the chord changes, with big arrows for each strum — down, up, or a cross for a muted strum — and a preview of the next chord so that you can prepare.</li>
<li><strong>Modes:</strong> <em>Listen</em> plays it for you. <em>Wait for me</em> pauses at every note or chord until it hears you play it — perfect for learning. <em>Play</em> runs in time and scores your accuracy.</li>
</ul>
<h3>Sargam and Western note names</h3>
<p>If you grew up with Indian music, see <em>Sargam for guitarists</em> for how Sa Re Ga Ma maps onto C D E F and onto the fretboard.</p>`,
  },

  // ================================================================================================
  // Chords & keys
  // ================================================================================================
  {
    id: 'capo-guide',
    title: 'Capo guide',
    category: 'Chords & keys',
    html: `
<p>A capo is a clamp that presses all six strings down at one fret, as if the guitar had been made shorter. Everything you play sounds higher, but your fingers use the same familiar shapes. If you have played the harmonium, it is like a scale-changer: the same fingering, a new Sa.</p>
<h3>Why use one?</h3>
<ul>
<li><strong>To avoid barre chords.</strong> A song in B flat or E flat is a nightmare of barres — or, with a capo, a pleasant set of G or C shapes.</li>
<li><strong>To suit your voice.</strong> If a song is too low to sing comfortably, move the capo up a fret or two and keep the same shapes. Too high? Take it off or choose another set of shapes.</li>
<li><strong>To play along with recordings</strong> in the original key.</li>
<li><strong>For the sound.</strong> A capo at fret 3 to 5 gives a brighter, more delicate, almost mandolin-like tone.</li>
</ul>
<h3>How to put it on</h3>
<ol>
<li>Place it <strong>just behind the fret wire</strong> — where a finger would go — not in the middle of the gap and not on top of the fret.</li>
<li>Keep it straight, with even pressure across all six strings.</li>
<li>Use only as much tension as it takes for every string to ring. Too much squeezes the strings sharp.</li>
<li><strong>Check your tuning</strong> with the capo on. If a string has gone sharp, press down on it gently between the capo and the fret to settle it, or retune slightly.</li>
</ol>
<h3>Capo arithmetic</h3>
<p>Each fret raises everything by one semitone (one step on the list below). "Capo 2, play G" means: capo at fret 2, make a G shape just above it; the sound that comes out is A.</p>
<p><strong>C · C#/Db · D · D#/Eb · E · F · F#/Gb · G · G#/Ab · A · A#/Bb · B · (C again)</strong></p>
<table>
<thead><tr><th>Shape you play</th><th>Capo 1</th><th>Capo 2</th><th>Capo 3</th><th>Capo 4</th><th>Capo 5</th></tr></thead>
<tbody>
<tr><td>C</td><td>C#</td><td>D</td><td>Eb</td><td>E</td><td>F</td></tr>
<tr><td>G</td><td>Ab</td><td>A</td><td>Bb</td><td>B</td><td>C</td></tr>
<tr><td>D</td><td>Eb</td><td>E</td><td>F</td><td>F#</td><td>G</td></tr>
<tr><td>A</td><td>Bb</td><td>B</td><td>C</td><td>C#</td><td>D</td></tr>
<tr><td>E</td><td>F</td><td>F#</td><td>G</td><td>Ab</td><td>A</td></tr>
<tr><td>Am</td><td>Bbm</td><td>Bm</td><td>Cm</td><td>C#m</td><td>Dm</td></tr>
<tr><td>Em</td><td>Fm</td><td>F#m</td><td>Gm</td><td>G#m</td><td>Am</td></tr>
<tr><td>Dm</td><td>Ebm</td><td>Em</td><td>Fm</td><td>F#m</td><td>Gm</td></tr>
</tbody>
</table>
<h3>"The song is in a nasty key — where do I put the capo?"</h3>
<table>
<thead><tr><th>Song's key</th><th>Easy option</th><th>Another option</th></tr></thead>
<tbody>
<tr><td>F</td><td>Capo 1, play E shapes</td><td>Capo 3, D shapes · Capo 5, C shapes</td></tr>
<tr><td>Bb</td><td>Capo 3, play G shapes</td><td>Capo 1, A shapes</td></tr>
<tr><td>Eb</td><td>Capo 3, play C shapes</td><td>Capo 1, D shapes</td></tr>
<tr><td>Ab</td><td>Capo 1, play G shapes</td><td>Capo 4, E shapes</td></tr>
<tr><td>B</td><td>Capo 4, play G shapes</td><td>Capo 2, A shapes</td></tr>
<tr><td>F#</td><td>Capo 2, play E shapes</td><td>Capo 4, D shapes</td></tr>
<tr><td>C#</td><td>Capo 1, play C shapes</td><td>Capo 4, A shapes</td></tr>
<tr><td>Bm</td><td>Capo 2, play Am shapes</td><td>Capo 7, Em shapes</td></tr>
<tr><td>F#m</td><td>Capo 2, play Em shapes</td><td>Capo 9, Am shapes (high and bright)</td></tr>
<tr><td>Cm</td><td>Capo 3, play Am shapes</td><td>Capo 8, Em shapes</td></tr>
<tr><td>Gm</td><td>Capo 3, play Em shapes</td><td>Capo 5, Dm shapes</td></tr>
</tbody>
</table>
<p>The <strong>Capo &amp; transpose</strong> tool in Tools does this arithmetic for you.</p>
<h3>Reading capo charts</h3>
<p>When a song sheet says "Capo 3" and then lists G, Em, C, D, those are the <strong>shapes</strong>, counted from the capo. Fret numbers in tab are also counted from the capo: "fret 2" means two frets above it. The app works the same way — set the capo in a chart and it listens for the real, higher pitches automatically.</p>
<h3>Things to know</h3>
<ul>
<li>Above about fret 7 the guitar gets cramped and thin-sounding. If the capo needs to go that high, a different set of shapes will work better.</li>
<li>Take the capo off when you finish. Left clamped on for days, it wears the strings and frets.</li>
<li>Singers: every fret up is a small step higher for your voice. Experiment — moving a song two frets can be the difference between straining and sounding good.</li>
</ul>`,
  },
  {
    id: 'transposing-table',
    title: 'Transposing: moving a song to another key',
    category: 'Chords & keys',
    html: `
<p><strong>Transposing</strong> means shifting every chord of a song up or down by the same distance. The song stays the same song — just higher or lower. You do it for two reasons: to get easier chords, or to fit your singing voice.</p>
<h3>The twelve notes</h3>
<p>Music has only twelve notes, which repeat. Each step along this line is one <strong>semitone</strong> — one fret on the guitar:</p>
<p><strong>C · C# · D · Eb · E · F · F# · G · Ab · A · Bb · B · (C)</strong></p>
<p>Some notes have two names: C# is the same as Db, Eb is D#, F# is Gb, Ab is G#, Bb is A#. "Sharp" (#) means one fret higher (<em>tivra</em>); "flat" (b) means one fret lower (<em>komal</em>).</p>
<h3>How to transpose by counting</h3>
<ol>
<li>Decide how far to move. Say the song is in E and you would like it in G: from E, count E → F → F# → G. That is <strong>up 3</strong>.</li>
<li>Move the letter of <strong>every</strong> chord up 3 steps along the line.</li>
<li>Keep whatever follows the letter. Minor stays minor, 7 stays 7: C#m up 3 is Em; B7 up 3 is D7.</li>
</ol>
<p>Example: <strong>E – C#m – A – B7</strong>, up 3, becomes <strong>G – Em – C – D7</strong>. Much friendlier.</p>
<h3>The transposing table</h3>
<p>Find the row for the key the song is in now. Each chord sits in a numbered column. Read the same columns in the row for the key you want.</p>
<table>
<thead><tr><th>Key</th><th>1</th><th>2m</th><th>3m</th><th>4</th><th>5</th><th>6m</th></tr></thead>
<tbody>
<tr><td>C</td><td>C</td><td>Dm</td><td>Em</td><td>F</td><td>G</td><td>Am</td></tr>
<tr><td>D</td><td>D</td><td>Em</td><td>F#m</td><td>G</td><td>A</td><td>Bm</td></tr>
<tr><td>E</td><td>E</td><td>F#m</td><td>G#m</td><td>A</td><td>B</td><td>C#m</td></tr>
<tr><td>F</td><td>F</td><td>Gm</td><td>Am</td><td>Bb</td><td>C</td><td>Dm</td></tr>
<tr><td>G</td><td>G</td><td>Am</td><td>Bm</td><td>C</td><td>D</td><td>Em</td></tr>
<tr><td>A</td><td>A</td><td>Bm</td><td>C#m</td><td>D</td><td>E</td><td>F#m</td></tr>
<tr><td>Bb</td><td>Bb</td><td>Cm</td><td>Dm</td><td>Eb</td><td>F</td><td>Gm</td></tr>
<tr><td>Eb</td><td>Eb</td><td>Fm</td><td>Gm</td><td>Ab</td><td>Bb</td><td>Cm</td></tr>
<tr><td>Ab</td><td>Ab</td><td>Bbm</td><td>Cm</td><td>Db</td><td>Eb</td><td>Fm</td></tr>
<tr><td>B</td><td>B</td><td>C#m</td><td>D#m</td><td>E</td><td>F#</td><td>G#m</td></tr>
</tbody>
</table>
<p>Example: a song in Eb goes <strong>Eb – Cm – Ab – Bb</strong>. In the Eb row those are columns 1, 6m, 4, 5. In the G row, the same columns read <strong>G – Em – C – D</strong>.</p>
<p>Minor-key songs use the same table: a song "in A minor" uses the C row and treats column 6m as home; "in E minor" uses the G row; "in B minor" the D row; "in D minor" the F row.</p>
<h3>Which keys are easiest on the guitar?</h3>
<table>
<thead><tr><th>Key</th><th>Main chords</th><th>Comfort</th></tr></thead>
<tbody>
<tr><td>G (and E minor)</td><td>G C D Em Am</td><td>Easiest of all</td></tr>
<tr><td>C (and A minor)</td><td>C F G Am Dm Em</td><td>Easy apart from F (use Fmaj7)</td></tr>
<tr><td>D (and B minor)</td><td>D G A Em Bm</td><td>Easy apart from Bm</td></tr>
<tr><td>A</td><td>A D E F#m Bm</td><td>Three easy chords, two barres</td></tr>
<tr><td>E</td><td>E A B7 C#m F#m</td><td>Great for blues and rock</td></tr>
</tbody>
</table>
<h3>Transposing for your voice</h3>
<ul>
<li>If the highest notes of the song strain you, move <strong>down</strong> (or up a long way, and sing an octave lower).</li>
<li>If the lowest notes disappear into a mumble, move <strong>up</strong>.</li>
<li>Small moves matter: two or three semitones often solves it. A capo is the fastest way to experiment — each fret is one semitone up.</li>
<li>Film songs recorded by high-voiced playback singers very often need to come down four or five semitones for an ordinary adult voice. That is completely normal.</li>
</ul>
<h3>Let the app do it</h3>
<p><strong>My Songs</strong> can transpose a whole chart for you, and the <strong>Capo &amp; transpose</strong> tool in Tools works out capo positions. Still, try a few by hand with the table: it is how you start to understand keys.</p>`,
  },
  {
    id: 'chord-families-by-key',
    title: 'Chord families: which chords belong together',
    category: 'Chords & keys',
    html: `
<p>Songs do not pick chords at random. Each <strong>key</strong> has a family of chords that sound good together, built on the seven notes of its scale. Learn the family and you can predict the chords of most songs before you hear them.</p>
<h3>The family pattern</h3>
<p>In every major key the pattern is the same: the chords built on notes 1, 4 and 5 are <strong>major</strong>; those on 2, 3 and 6 are <strong>minor</strong>. (The chord on note 7 is a rarely used "diminished" chord.) Musicians write them with Roman numerals — capitals for major, small letters for minor.</p>
<table>
<thead><tr><th>Key</th><th>I</th><th>ii</th><th>iii</th><th>IV</th><th>V</th><th>vi</th></tr></thead>
<tbody>
<tr><td>C</td><td>C</td><td>Dm</td><td>Em</td><td>F</td><td>G</td><td>Am</td></tr>
<tr><td>G</td><td>G</td><td>Am</td><td>Bm</td><td>C</td><td>D</td><td>Em</td></tr>
<tr><td>D</td><td>D</td><td>Em</td><td>F#m</td><td>G</td><td>A</td><td>Bm</td></tr>
<tr><td>A</td><td>A</td><td>Bm</td><td>C#m</td><td>D</td><td>E</td><td>F#m</td></tr>
<tr><td>E</td><td>E</td><td>F#m</td><td>G#m</td><td>A</td><td>B</td><td>C#m</td></tr>
<tr><td>F</td><td>F</td><td>Gm</td><td>Am</td><td>Bb</td><td>C</td><td>Dm</td></tr>
</tbody>
</table>
<h3>What each family member does</h3>
<ul>
<li><strong>I — home.</strong> Where the song starts, rests and (almost always) ends.</li>
<li><strong>IV — away.</strong> A gentle lift, like stepping outside.</li>
<li><strong>V — tension.</strong> Pulls strongly back to I. Often played as a seventh chord (G7, D7) for extra pull.</li>
<li><strong>vi — the sad relative.</strong> Shares two notes with I, and brings the emotion.</li>
<li><strong>ii and iii — colours.</strong> Softer minor chords used for variety, usually on the way to IV or V.</li>
</ul>
<p>An enormous number of songs use only I, IV and V. Add vi and you have the "four chords" of pop.</p>
<h3>Minor keys</h3>
<p>Every major key has a <strong>relative minor</strong> that uses exactly the same chords but treats the vi chord as home. A minor is the relative of C major; E minor of G; B minor of D; D minor of F. Songs in minor keys sound serious, romantic or sad — and Hindi film music loves them.</p>
<table>
<thead><tr><th>Minor key</th><th>i (home)</th><th>iv</th><th>v or V</th><th>III</th><th>VI</th><th>VII</th></tr></thead>
<tbody>
<tr><td>A minor</td><td>Am</td><td>Dm</td><td>Em or E</td><td>C</td><td>F</td><td>G</td></tr>
<tr><td>E minor</td><td>Em</td><td>Am</td><td>Bm or B7</td><td>G</td><td>C</td><td>D</td></tr>
<tr><td>D minor</td><td>Dm</td><td>Gm</td><td>Am or A7</td><td>F</td><td>Bb</td><td>C</td></tr>
<tr><td>B minor</td><td>Bm</td><td>Em</td><td>F#m or F#</td><td>D</td><td>G</td><td>A</td></tr>
</tbody>
</table>
<p>Notice the fifth column: minor-key songs very often turn the v chord into a <strong>major</strong> chord (E instead of Em in the key of A minor). That one changed note — G sharp — is the dramatic, slightly Eastern-sounding pull you hear at the end of countless film-song phrases.</p>
<h3>Borrowed chords you will often meet</h3>
<ul>
<li><strong>The flat-seven chord</strong> (bVII): in the key of G that is F; in A it is G; in D it is C. It gives rock its swagger and many sufi and folk tunes their earthy colour.</li>
<li><strong>The minor four</strong> (iv): in C, an F minor instead of F. A sudden wistful shadow, much loved in ballads.</li>
<li><strong>The major two or three</strong> (II, III): in G, an A major or B7. These "secondary dominants" lean hard towards the next chord.</li>
</ul>
<h3>Using this in real life</h3>
<ul>
<li><strong>Working out a song:</strong> once you know the first chord, the rest are probably in its family. Try IV, V and vi before anything else.</li>
<li><strong>Finding the key:</strong> the chord a song ends on, and feels at rest on, is nearly always the I (or the i, in a minor key).</li>
<li><strong>Writing your own:</strong> pick a row, put the chords in any order, and it will sound like a song.</li>
<li><strong>Jamming:</strong> if someone calls "blues in A", you know to expect A, D and E — the I, IV and V.</li>
</ul>
<p>The lesson levels on theory go further; this table is the part you will use every week.</p>`,
  },
  {
    id: 'common-progressions',
    title: 'Common chord progressions (Hindi film, pop and rock)',
    category: 'Chords & keys',
    html: `
<p>A <strong>chord progression</strong> is a sequence of chords that repeats. The same few progressions turn up in thousands of songs, so each one you learn unlocks a whole shelf of music. They are given here as numbers (see <em>Chord families</em>) and in guitar-friendly keys. Try each with the strum <strong>D-DU-UDU</strong>, one chord per bar.</p>
<h3>Pop and rock essentials</h3>
<table>
<thead><tr><th>Numbers</th><th>In G</th><th>In C</th><th>Sounds like</th></tr></thead>
<tbody>
<tr><td>I – IV – V</td><td>G C D</td><td>C F G</td><td>Folk, country, early rock and roll</td></tr>
<tr><td>I – V – vi – IV</td><td>G D Em C</td><td>C G Am F</td><td>The modern pop anthem</td></tr>
<tr><td>vi – IV – I – V</td><td>Em C G D</td><td>Am F C G</td><td>The same four, starting sad: emotional ballads</td></tr>
<tr><td>I – vi – IV – V</td><td>G Em C D</td><td>C Am F G</td><td>Fifties doo-wop; sweet old love songs</td></tr>
<tr><td>I – IV – vi – V</td><td>G C Em D</td><td>C F Am G</td><td>Uplifting singalong choruses</td></tr>
<tr><td>I – V – vi – iii – IV – I – IV – V</td><td>G D Em Bm C G C D</td><td>C G Am Em F C F G</td><td>The "Canon": weddings and nostalgia</td></tr>
<tr><td>I – bVII – IV</td><td>G F C</td><td>C Bb F</td><td>Classic-rock swagger</td></tr>
<tr><td>ii – V – I</td><td>Am D7 G</td><td>Dm G7 C</td><td>Jazz and old film standards; a smooth way home</td></tr>
</tbody>
</table>
<h3>The twelve-bar blues</h3>
<p>Twelve bars, three chords, endlessly repeated. In A (often played with seventh chords: A7, D7, E7):</p>
<p><strong>| A | A | A | A | D | D | A | A | E | D | A | E |</strong></p>
<p>In E: swap in E, A and B7. This pattern is the root of rock and roll and worth knowing by heart.</p>
<h3>Progressions typical of Hindi film music</h3>
<p>Film music mixes Western harmony with melodies shaped by ragas. That produces some favourite moves — most of them in minor keys.</p>
<table>
<thead><tr><th>Numbers</th><th>In A minor</th><th>In E minor</th><th>Where you hear it</th></tr></thead>
<tbody>
<tr><td>i – VII – VI – V</td><td>Am G F E</td><td>Em D C B7</td><td>The dramatic descending line: dance numbers, qawwali, anything with fire</td></tr>
<tr><td>i – VI – III – VII</td><td>Am F C G</td><td>Em C G D</td><td>Modern romantic ballads and unplugged songs</td></tr>
<tr><td>i – iv – V – i</td><td>Am Dm E Am</td><td>Em Am B7 Em</td><td>Old-school melodrama; ghazal-style songs</td></tr>
<tr><td>i – VII – i</td><td>Am G Am</td><td>Em D Em</td><td>Folk and sufi melodies rocking between two chords</td></tr>
<tr><td>i – VII – VI – VII</td><td>Am G F G</td><td>Em D C D</td><td>Building, anthemic choruses; sufi-rock</td></tr>
<tr><td>i – III – VII – iv</td><td>Am C G Dm</td><td>Em G D Am</td><td>Wistful, travelling songs</td></tr>
<tr><td>i – iv – VII – III</td><td>Am Dm G C</td><td>Em Am D G</td><td>Sweeping "circle" movement in classic film songs</td></tr>
</tbody>
</table>
<h3>Film-song moves in major keys</h3>
<ul>
<li><strong>I – vi – IV – V</strong> (G Em C D): countless gentle love songs from the black-and-white era to today.</li>
<li><strong>I – II</strong> (C to D major, or G to A): the bright, floating lift of melodies based on Raga Yaman, where the fourth note is raised.</li>
<li><strong>I – bVII – I</strong> (G F G, or D C D): the sound of melodies with a lowered seventh, as in Raga Khamaj — folk songs, bhajans and qawwali.</li>
<li><strong>I – iv</strong> (C to F minor): a sudden bittersweet shadow at an emotional moment.</li>
<li><strong>One chord and a drone:</strong> many bhajans and folk songs sit happily on the I chord for whole lines, touching IV or V only at the ends of phrases. Do not add chords that are not needed.</li>
</ul>
<h3>Raga colours, translated into chords</h3>
<table>
<thead><tr><th>If the melody sounds like…</th><th>Western name</th><th>Try these chords (Sa = A)</th></tr></thead>
<tbody>
<tr><td>Bilawal / plain major</td><td>Major scale</td><td>A D E</td></tr>
<tr><td>Yaman (raised Ma)</td><td>Lydian</td><td>A and B major</td></tr>
<tr><td>Khamaj (lowered Ni)</td><td>Mixolydian</td><td>A G D</td></tr>
<tr><td>Kafi (lowered Ga and Ni)</td><td>Dorian</td><td>Am D G</td></tr>
<tr><td>Asavari / natural minor</td><td>Natural minor</td><td>Am F G Dm</td></tr>
<tr><td>Bhairavi (all lowered)</td><td>Phrygian</td><td>Am Bb Gm</td></tr>
<tr><td>Minor with a major V</td><td>Harmonic minor</td><td>Am Dm E</td></tr>
</tbody>
</table>
<p>These are starting points, not rules: ragas are melodic ideas, and chords are a later guest in that house. But they explain why certain progressions keep appearing in film music.</p>
<h3>How to use this page</h3>
<ol>
<li>Pick a progression and play it round and round until you can do it without looking.</li>
<li>Hum over it. You will probably start humming songs you know — that is the progression recognising itself.</li>
<li>Use <strong>Tools → Backing band</strong> to hear it played while you practise melodies or scales over the top.</li>
<li>Save your favourites as charts in <strong>My Songs</strong>.</li>
</ol>`,
  },

  // ================================================================================================
  // Songs
  // ================================================================================================
  {
    id: 'learn-any-song',
    title: 'How to learn any song you like',
    category: 'Songs',
    html: `
<p>This app cannot include copyrighted songs, but it can teach you to work them out for yourself — a skill that lasts a lifetime. Almost every pop, rock or film song can be strummed with a handful of chords from one family. Here is the method.</p>
<h3>Step 1: listen properly</h3>
<p>Play the recording two or three times without the guitar. Tap the beat. Count: is it in fours (most songs), threes, or a swaying six? Notice the sections — intro, verse, chorus, the instrumental break. Most songs use only two or three different chord loops.</p>
<h3>Step 2: find the home note</h3>
<p>Hum the note on which the song feels finished — usually the last note of the chorus. Keep humming it and slide a finger up the thick 6th string until the guitar matches your hum. Read off the note name:</p>
<p><strong>open E · 1 F · 2 F# · 3 G · 4 Ab · 5 A · 6 Bb · 7 B · 8 C · 9 C# · 10 D · 11 Eb · 12 E</strong></p>
<p>That note is very probably the key.</p>
<h3>Step 3: major or minor?</h3>
<p>Strum the major chord on that note, then the minor, while the song plays. One will sound right. Bright and open: major. Dark, yearning, dramatic: minor.</p>
<h3>Step 4: try the family</h3>
<p>Look up the key in <em>Chord families</em>. In a major key, try I, IV, V and vi — in G, that is G, C, D and Em. In a minor key, try i, iv, the major V, and VI and VII — in Am: Am, Dm, E, F and G. Play along and change whenever the chord you are holding starts to sound wrong. Trust your ear; it already knows these sounds from a lifetime of listening.</p>
<h3>Step 5: follow the bass</h3>
<p>If you are stuck, listen to the lowest instrument — the bass guitar or the low notes of the keyboard. The bass nearly always plays the root note of the chord. Find that note on your 6th or 5th string, and build a major or minor chord on it.</p>
<h3>Step 6: move it to an easy key</h3>
<p>If the song turns out to be in B flat or F sharp, do not suffer. Use a capo (see the <em>Capo guide</em>) or transpose to G, C, D, A or E. If it is too high or low to sing, move it again.</p>
<h3>Step 7: pick a strum</h3>
<p>Start with four down-strums per bar. Then try <strong>D-DU-UDU</strong>. For a swaying song, a pattern in six. The <em>Strumming pattern cookbook</em> has the rest. Do not try to copy the recording's exact rhythm — capture its feel.</p>
<h3>Step 8: save it in My Songs</h3>
<p>Open <a href="#/mysongs">My Songs</a> and start a new song. Either tap the chords in bar by bar from the palette, or choose <strong>Paste a chord sheet</strong> and type the song the way you would on paper: chord names on a line above the words, with headings such as Verse and Chorus. The app turns it into sections and bars, keeps the words, and gives every chord a diagram, including barre shapes it builds for chords outside its library. Choose a strumming pattern (a section can have its own), and your song plays in the same game highway as every lesson, with the app listening to you and the words moving along underneath. You can slow it down and transpose it. The charts are stored on your device, and you can export them as text to keep a copy.</p>
<h3>If you already have a chord sheet</h3>
<p>A songbook, a friend's handwritten chords or a sheet you have found elsewhere is a great shortcut: paste or type it into My Songs as above. A few warnings:</p>
<ul>
<li>Sheets are often wrong or oversimplified. If something sounds off, trust your ears and try another chord from the family.</li>
<li>They may be in a hard key. Transpose.</li>
<li>Fancy chord names can usually be simplified: play G for Gmaj7 or G6, Am for Am7 or Am9, D for D9 or Dsus. Keep the letter and whether it is major or minor. (My Songs does this for the rarest ones by itself and tells you which.)</li>
<li>For Hindi songs, sheets often list the "scale" (key) harmonium-style — "scale: C#" means the key is C sharp. Capo 1 with C shapes, or capo 4 with A shapes, will do it.</li>
</ul>
<h3>Working out a melody by ear</h3>
<ul>
<li>Find the first note by humming it and hunting on the first or second string.</li>
<li>Ask of each next note: higher, lower or the same? A step or a jump? Most melodies move mostly by step within one scale.</li>
<li>If you know sargam, sing the tune in sargam first. With Sa as the open 3rd string, Sa Re Ga Ma Pa Dha Ni Sa is the G major scale in open position (see <em>Sargam for guitarists</em>).</li>
<li>The <a href="#/tools/ear">ear trainer</a> in Tools makes this easier week by week; its "Find the key" and "Which progression" games practise steps 2 to 4 of this method.</li>
</ul>
<h3>Be kind to yourself</h3>
<p>The first song you work out may take an evening. The tenth takes ten minutes. Your version does not need to match the recording — if you can strum it and sing or hum along, you are playing the song.</p>`,
  },
  {
    id: 'singing-while-playing',
    title: 'Singing while playing',
    category: 'Songs',
    html: `
<p>Singing and strumming at once feels like patting your head and rubbing your stomach — at first. It is a coordination skill, not a talent, and it yields to a simple step-by-step method. You do not need a "good voice" to enjoy it.</p>
<h3>Why it is hard</h3>
<p>Your strumming hand follows one rhythm; the words follow another. Until the guitar part is automatic, your brain tries to supervise both and drops one. The whole method is therefore: <strong>make the guitar automatic first.</strong></p>
<h3>The method</h3>
<ol>
<li><strong>Learn the guitar part until it is boring.</strong> You should be able to play the song through while watching television or holding a conversation. If you cannot talk while you strum, you cannot sing while you strum yet.</li>
<li><strong>Know the song by heart.</strong> Sing it along with the recording, without the guitar, until you know the words and the tune without thinking.</li>
<li><strong>Simplify the strum to one down-strum per bar</strong> — or even one per chord. Sing over that. This is already a perfectly good way to perform a song.</li>
<li><strong>Hum instead of singing words</strong> while playing the real strumming pattern. Humming removes the words from the load.</li>
<li><strong>Speak the words in rhythm</strong> over the strumming, like quiet rap. This glues the syllables to the strums.</li>
<li><strong>Now sing</strong> — softly, slowly. Slow the song right down; it will feel shaky for a few days and then click.</li>
</ol>
<h3>Find where the words land</h3>
<p>Words usually begin on, or just before, a down-strum. Take one line, and work out which word falls on beat 1 of each bar. Mark those words on your lyric sheet. Many songs begin a line slightly <em>before</em> the bar (a pickup), which is the commonest reason beginners feel lost.</p>
<h3>Put it in your key</h3>
<ul>
<li>If you are straining for high notes or growling for low ones, the key is wrong for you — not your voice. Move the capo up or down a couple of frets, or transpose (see <em>Transposing</em>).</li>
<li>Most untrained voices are comfortable in a fairly narrow range. Find the highest note of the song first and choose a key where that note is comfortable.</li>
<li>To find your starting note, play the chord, then pick its notes one at a time and hum each. The melody nearly always starts on one of them.</li>
</ul>
<h3>Voice basics, in one minute</h3>
<ul>
<li>Sit or stand tall so that your stomach can move. Breathe low, into your belly, not up into your shoulders.</li>
<li>Sing at speaking volume. Pushing makes you go out of tune.</li>
<li>If you are unsure of your pitch, play a note on the guitar, let it ring and sing the same note over it. When voice and string agree, the wobbling sound between them disappears — the same "beats" you listen for when tuning by ear.</li>
<li>Matching pitch improves with practice exactly as your fingers do. Singing Sa-Re-Ga-Ma with the <em>Sargam Ladder</em> piece each day is excellent training.</li>
</ul>
<h3>When it falls apart</h3>
<ul>
<li><strong>The strumming stops when you sing:</strong> the guitar part is not automatic yet. Go back to step 1, or simplify the strum.</li>
<li><strong>The words drift out of time:</strong> speak them in rhythm (step 5) with the metronome on.</li>
<li><strong>You forget chord changes:</strong> write the chord above the exact syllable where it changes, and practise only those moments.</li>
</ul>
<h3>Using the app</h3>
<p>The app listens to your guitar, not your voice. When you sing along, set the player to <em>Listen</em> mode, or simply let it score your strumming — singing near the microphone can confuse chord detection, so do not worry if the feedback is less accurate while you sing.</p>`,
  },
  {
    id: 'playing-with-others',
    title: 'Playing with other people',
    category: 'Songs',
    html: `
<p>Sooner or later someone will say "you play guitar — play something!", or a friend will turn up with another guitar, a keyboard or a dholak. Playing with others is the most fun you can have with an instrument, and you need less skill for it than you think.</p>
<h3>The golden rules</h3>
<ul>
<li><strong>Keep going.</strong> If you fumble a chord, skip it and rejoin at the next bar. In a group, nobody notices a missed chord; everybody notices a stopped beat.</li>
<li><strong>Listen more than you play.</strong> If you cannot hear the singer, you are too loud.</li>
<li><strong>Simple and steady wins.</strong> A plain strum in time is worth more than anything clever that wobbles.</li>
</ul>
<h3>Before you start a song</h3>
<ol>
<li><strong>Tune together.</strong> Everyone tunes to the same tuner. If there is a harmonium or keyboard that cannot be retuned, tune to it.</li>
<li><strong>Agree the key</strong> and the capo position: "key of G, no capo". Harmonium players and singers will name the key by where Sa sits — "safed paanch", the fifth white key, is G (see <em>Sargam for guitarists</em>).</li>
<li><strong>Agree the chords and the order of sections.</strong> "Verse is G, Em, C, D; chorus starts on C."</li>
<li><strong>Count in.</strong> One person says "one, two, three, four" at the speed of the song.</li>
</ol>
<h3>Accompanying a singer</h3>
<ul>
<li>The singer leads. Follow their speed and their pauses, and choose the key that suits <em>their</em> voice — this is what your capo is for.</li>
<li>Play quietly in the verses and build in the chorus.</li>
<li>If the singer skips a line or adds a beat, go with them. Watch for their breath; it tells you when the next line starts.</li>
<li>At the end, slow down together and finish with one long strum of the home chord.</li>
</ul>
<h3>Two guitars</h3>
<p>Two guitars strumming the same shapes sound thick but muddy. Better:</p>
<ul>
<li>One strums open chords, the other puts a capo higher up and plays the same chords in different shapes (one plays G shapes with no capo; the other puts a capo on fret 5 and plays D shapes).</li>
<li>One strums, the other fingerpicks or plays the bass notes.</li>
<li>One strums, the other plays the melody or little fills between the singer's lines.</li>
</ul>
<h3>Playing with tabla, dholak or cajon</h3>
<p>Lock your strong down-strums to the drum's bass stroke. For keherwa (eight beats) the pattern <strong>D-xU-UxU</strong> fits naturally; for dadra (six beats) use <strong>D-DD-D</strong>. Let the drummer set the speed and resist the urge to race.</p>
<h3>Playing with a harmonium or keyboard</h3>
<p>These instruments usually play the melody and the drone. Your job is rhythm and the bass of the harmony: steady strumming, simple chords, and no clutter. Ask the player which key they are in — keyboard players often favour keys that need a capo on the guitar.</p>
<h3>Bhajans, kirtans and singalongs</h3>
<ul>
<li>These usually begin slowly and speed up. Keep your strumming light so that you have somewhere to go.</li>
<li>Many stay on one or two chords for long stretches. That is correct: do not add more.</li>
<li>When the leader repeats a line, the group answers it. Play softer under the leader and stronger under the group.</li>
</ul>
<h3>A starter repertoire</h3>
<p>Aim to know five songs by heart that you can play without the app: one happy singalong, one slow love song, one bhajan or folk song, "Happy Birthday", and one piece you can play as an instrumental. With those five you are, in everyone else's eyes, a guitarist.</p>
<h3>Nerves</h3>
<p>Everyone's hands shake the first time. Choose your easiest song, play it slower than you think you should, breathe out before you start — and remember that the people listening are on your side. They wish they could do what you are doing.</p>`,
  },

  // ================================================================================================
  // Theory
  // ================================================================================================
  {
    id: 'theory-in-plain-english',
    title: 'Music theory in plain English',
    category: 'Theory',
    html: `
<p>Theory is not a set of rules. It is a set of <strong>names for sounds you already know</strong>, so that you can find them again, talk about them and work songs out faster. This page is everything a hobby guitarist needs, with no notation required.</p>
<h3>Notes</h3>
<p>There are twelve different notes. Seven have plain letter names — <strong>A B C D E F G</strong> — and five sit in between, named with a sharp (#, one fret higher) or a flat (b, one fret lower). After the twelfth, the pattern starts again higher up: the same note name, an <strong>octave</strong> higher. On the guitar, one fret is one note, and twelve frets is an octave — which is why fret 12 has the same name as the open string.</p>
<p>Two pairs of letters have no note between them: <strong>B–C</strong> and <strong>E–F</strong> are only one fret apart. Every other neighbouring pair is two frets apart.</p>
<h3>Steps</h3>
<ul>
<li><strong>Semitone</strong> (half step): one fret.</li>
<li><strong>Tone</strong> (whole step): two frets.</li>
</ul>
<h3>The major scale</h3>
<p>A <strong>scale</strong> is a selection of notes that sound good together — a musical alphabet for a song. The major scale ("do re mi", or Sa Re Ga Ma with all natural notes) always follows the same pattern of steps:</p>
<p><strong>tone · tone · semitone · tone · tone · tone · semitone</strong></p>
<p>Start on C and you get C D E F G A B C (no sharps or flats). Start on G and the pattern forces one sharp: G A B C D E F# G. You can check this on a single string: from any fret, go up 2, 2, 1, 2, 2, 2, 1 frets and you will hear "do re mi fa so la ti do".</p>
<h3>Keys</h3>
<p>A song is "in the key of G" when it is built from the G major scale and feels at rest on the note and chord of G. The key tells you which notes the melody is likely to use and which chords belong (see <em>Chord families</em>).</p>
<h3>Intervals</h3>
<p>An <strong>interval</strong> is the distance between two notes, counted in scale steps. From C: D is a 2nd, E a 3rd, F a 4th, G a 5th, A a 6th, B a 7th, the next C an octave. The two that matter most:</p>
<ul>
<li><strong>The third</strong> decides the mood. A major third (4 frets) sounds happy; a minor third (3 frets) sounds sad.</li>
<li><strong>The fifth</strong> (7 frets) is strong and neutral. A root plus a fifth is a power chord.</li>
</ul>
<h3>How chords are built</h3>
<p>A basic chord (a <strong>triad</strong>) is three notes: take a note of the scale, skip one, take the next, skip one, take the next. That is the root, the third and the fifth.</p>
<table>
<thead><tr><th>Chord type</th><th>Recipe</th><th>Example</th><th>Sound</th></tr></thead>
<tbody>
<tr><td>Major</td><td>root, major 3rd, 5th</td><td>C = C E G</td><td>Bright, settled</td></tr>
<tr><td>Minor</td><td>root, minor 3rd, 5th</td><td>Am = A C E</td><td>Sad, serious</td></tr>
<tr><td>Seventh (7)</td><td>major chord + flat 7th</td><td>G7 = G B D F</td><td>Restless, bluesy</td></tr>
<tr><td>Major seventh</td><td>major chord + 7th</td><td>Cmaj7 = C E G B</td><td>Dreamy</td></tr>
<tr><td>Minor seventh</td><td>minor chord + flat 7th</td><td>Am7 = A C E G</td><td>Mellow</td></tr>
<tr><td>Sus4 / sus2</td><td>3rd replaced by 4th / 2nd</td><td>Dsus4 = D G A</td><td>Hanging, unresolved</td></tr>
<tr><td>Add9</td><td>major chord + 9th (the 2nd, up high)</td><td>Cadd9 = C E G D</td><td>Open, shimmering</td></tr>
<tr><td>Power chord (5)</td><td>root and 5th only</td><td>A5 = A E</td><td>Strong, neutral</td></tr>
</tbody>
</table>
<p>A guitar chord has up to six strings but still only these three or four different notes, repeated in different octaves. The only difference between E and Em is one finger — the third — moving one fret.</p>
<h3>Chords in a key</h3>
<p>Build a triad on each note of a major scale and you get the family: major chords on notes 1, 4 and 5; minor chords on 2, 3 and 6. In G: <strong>G, Am, Bm, C, D, Em</strong>. Numbering chords this way (I, IV, V, vi) lets you describe a song in any key at once: "one, five, six, four".</p>
<h3>Relative minor</h3>
<p>Every major key has a minor twin that uses the same notes but calls the 6th note home. C major and A minor; G major and E minor; D major and B minor. Same chords, different centre of gravity, different mood.</p>
<h3>The pentatonic scale</h3>
<p>Remove two notes from the seven-note scale and you get a five-note (pentatonic) scale in which nothing can clash. The <strong>minor pentatonic</strong> is the scale of rock and blues solos; the <strong>major pentatonic</strong> is the scale of folk tunes and of Raga Bhupali. Add one "blue note" to the minor pentatonic and you have the blues scale. You can explore all of these in Tools → Scale explorer.</p>
<h3>Why does a G7 want to go to C?</h3>
<p>The chord on the fifth note of the key (V) contains the note just below the home note, and that note longs to rise by one fret. Adding the seventh makes the pull stronger. This tension-and-release — V to I — is the engine of Western harmony, and of the endings of almost every song you know.</p>
<h3>The circle of fifths, in one paragraph</h3>
<p>Go up five scale notes from C and you reach G; from G, D; then A, E, B. Each key in that chain has one more sharp than the last, and neighbouring keys share most of their chords. That is why songs slip so easily between C, G and D, and why the I, IV and V chords of any key are neighbours on the circle. Going the other way from C gives F, Bb, Eb and Ab, the flat keys.</p>
<h3>How much theory do you need?</h3>
<p>To strum and sing: the chord families and the idea of a key. To play melodies and improvise: the major and pentatonic scales. Everything else is optional, interesting, and waiting for you in Level 8.</p>`,
  },
  {
    id: 'fretboard-map',
    title: 'Fretboard map: where the notes are',
    category: 'Theory',
    html: `
<p>You do not need to memorise every note on the neck to enjoy the guitar. But knowing the notes on the <strong>two thickest strings</strong> lets you name any barre chord or power chord, and knowing a few landmarks lets you find any melody. Here is the map.</p>
<h3>Natural notes on each string (frets 0 to 12)</h3>
<table>
<thead><tr><th>String</th><th>Open</th><th>Natural notes and their frets</th></tr></thead>
<tbody>
<tr><td>6 (low E)</td><td>E</td><td>F 1 · G 3 · A 5 · B 7 · C 8 · D 10 · E 12</td></tr>
<tr><td>5 (A)</td><td>A</td><td>B 2 · C 3 · D 5 · E 7 · F 8 · G 10 · A 12</td></tr>
<tr><td>4 (D)</td><td>D</td><td>E 2 · F 3 · G 5 · A 7 · B 9 · C 10 · D 12</td></tr>
<tr><td>3 (G)</td><td>G</td><td>A 2 · B 4 · C 5 · D 7 · E 9 · F 10 · G 12</td></tr>
<tr><td>2 (B)</td><td>B</td><td>C 1 · D 3 · E 5 · F 6 · G 8 · A 10 · B 12</td></tr>
<tr><td>1 (high E)</td><td>E</td><td>F 1 · G 3 · A 5 · B 7 · C 8 · D 10 · E 12</td></tr>
</tbody>
</table>
<p>The frets in between are the sharps and flats: on the 6th string, fret 2 is F# (or Gb), fret 4 is G# (or Ab), fret 6 is A# (or Bb), fret 9 is C#, fret 11 is D# (or Eb).</p>
<h3>Rules that make it easy</h3>
<ul>
<li><strong>B–C and E–F are one fret apart.</strong> All other neighbouring letters are two frets apart. With that rule alone you can work out any string from its open note.</li>
<li><strong>Fret 12 is the open string again</strong>, one octave higher. Everything repeats from there: fret 13 equals fret 1, fret 15 equals fret 3.</li>
<li><strong>Strings 6 and 1 are both E</strong>, so they share the same note names at every fret. Learn one and you know two.</li>
<li><strong>The dot markers</strong> on the neck are at frets 3, 5, 7, 9 and 12 (a double dot). On the 6th string those are G, A, B, C# and E.</li>
</ul>
<h3>Finding the same note elsewhere</h3>
<ul>
<li><strong>Fret 5 equals the next open string</strong> (fret 4 on the 3rd string). This is the tuning-by-ear trick, and it means every note can be played in several places.</li>
<li><strong>Octave shape 1:</strong> from a note on string 6 or 5, go two strings thinner and two frets higher. Same note, one octave up. (String 6 fret 3 is G; string 4 fret 5 is G.)</li>
<li><strong>Octave shape 2:</strong> from a note on string 4 or 3, go two strings thinner and <em>three</em> frets higher. (String 4 fret 5 is G; string 2 fret 8 is G.)</li>
</ul>
<h3>The notes you will use first</h3>
<p>Open-position notes (frets 0 to 3 or 4) cover every melody in the first levels:</p>
<table>
<thead><tr><th>String</th><th>Fret 0</th><th>Fret 1</th><th>Fret 2</th><th>Fret 3</th><th>Fret 4</th></tr></thead>
<tbody>
<tr><td>1</td><td>E</td><td>F</td><td>F#</td><td>G</td><td>G#</td></tr>
<tr><td>2</td><td>B</td><td>C</td><td>C#</td><td>D</td><td>D#</td></tr>
<tr><td>3</td><td>G</td><td>G#</td><td>A</td><td>A#</td><td>(B)</td></tr>
<tr><td>4</td><td>D</td><td>D#</td><td>E</td><td>F</td><td>F#</td></tr>
<tr><td>5</td><td>A</td><td>A#</td><td>B</td><td>C</td><td>C#</td></tr>
<tr><td>6</td><td>E</td><td>F</td><td>F#</td><td>G</td><td>G#</td></tr>
</tbody>
</table>
<h3>Root notes for movable chords</h3>
<p>Barre chords and power chords are named after the note under your first finger on the 6th or 5th string:</p>
<table>
<thead><tr><th>Fret</th><th>1</th><th>2</th><th>3</th><th>4</th><th>5</th><th>6</th><th>7</th><th>8</th></tr></thead>
<tbody>
<tr><td>String 6</td><td>F</td><td>F#</td><td>G</td><td>Ab</td><td>A</td><td>Bb</td><td>B</td><td>C</td></tr>
<tr><td>String 5</td><td>Bb</td><td>B</td><td>C</td><td>C#</td><td>D</td><td>Eb</td><td>E</td><td>F</td></tr>
</tbody>
</table>
<p>So an E-shape barre at fret 3 is G; at fret 5 it is A. An A-shape barre at fret 2 is B; an A-minor shape at fret 2 is B minor.</p>
<h3>How to learn it without tears</h3>
<ol>
<li><strong>Week one:</strong> the 6th string naturals — E, F, G, A, B, C, D, E. Say them aloud as you play up and down.</li>
<li><strong>Week two:</strong> the 5th string the same way.</li>
<li><strong>After that:</strong> one note a day. Pick "C" and find every C on the neck (there is one on each string before fret 12).</li>
<li>Play the <strong>Note finder</strong> in Tools for two minutes a day: it names a note, you play it, the app listens.</li>
</ol>
<p>It sinks in gradually. One day you will simply know where you are.</p>`,
  },
  {
    id: 'sargam-for-guitarists',
    title: 'Sargam for guitarists: Sa Re Ga Ma on the fretboard',
    category: 'Theory',
    html: `
<p>If you grew up around Indian music, you already know a complete system for naming notes. It maps perfectly onto the guitar — and it has one great advantage: sargam is <strong>movable</strong>. Sa can be any note you choose, and everything else is measured from it.</p>
<h3>The seven swaras</h3>
<table>
<thead><tr><th>Sargam</th><th>Short</th><th>Western step</th><th>Frets above Sa</th><th>If Sa = C</th><th>If Sa = G</th></tr></thead>
<tbody>
<tr><td>Sa</td><td>S</td><td>1 (do)</td><td>0</td><td>C</td><td>G</td></tr>
<tr><td>Re</td><td>R</td><td>2 (re)</td><td>2</td><td>D</td><td>A</td></tr>
<tr><td>Ga</td><td>G</td><td>3 (mi)</td><td>4</td><td>E</td><td>B</td></tr>
<tr><td>Ma</td><td>M</td><td>4 (fa)</td><td>5</td><td>F</td><td>C</td></tr>
<tr><td>Pa</td><td>P</td><td>5 (so)</td><td>7</td><td>G</td><td>D</td></tr>
<tr><td>Dha</td><td>D</td><td>6 (la)</td><td>9</td><td>A</td><td>E</td></tr>
<tr><td>Ni</td><td>N</td><td>7 (ti)</td><td>11</td><td>B</td><td>F#</td></tr>
<tr><td>Upper Sa</td><td>S'</td><td>8 (do)</td><td>12</td><td>C</td><td>G</td></tr>
</tbody>
</table>
<p>All shuddha (natural) swaras together are exactly the Western major scale.</p>
<h3>Komal and tivra</h3>
<ul>
<li><strong>Komal</strong> (flat) Re, Ga, Dha and Ni are each <strong>one fret lower</strong> than the natural note.</li>
<li><strong>Tivra</strong> (sharp) Ma is <strong>one fret higher</strong> than natural Ma.</li>
<li>Sa and Pa never change.</li>
</ul>
<p>That gives twelve positions — the same twelve notes as the Western system, one per fret.</p>
<h3>Sargam in open position (Sa = G)</h3>
<p>This is the layout used by the Indian pieces in the song library. Everything sits within the first four frets:</p>
<table>
<thead><tr><th>Swara</th><th>String</th><th>Fret</th><th>Finger</th></tr></thead>
<tbody>
<tr><td>Lower Pa</td><td>4</td><td>0</td><td>open</td></tr>
<tr><td>Lower Dha</td><td>4</td><td>2</td><td>2</td></tr>
<tr><td>Lower Ni</td><td>4</td><td>4</td><td>4</td></tr>
<tr><td>Sa</td><td>3</td><td>0</td><td>open</td></tr>
<tr><td>Re</td><td>3</td><td>2</td><td>2</td></tr>
<tr><td>Ga</td><td>2</td><td>0</td><td>open</td></tr>
<tr><td>Ma</td><td>2</td><td>1</td><td>1</td></tr>
<tr><td>Pa</td><td>2</td><td>3</td><td>3</td></tr>
<tr><td>Dha</td><td>1</td><td>0</td><td>open</td></tr>
<tr><td>Ni</td><td>1</td><td>2</td><td>2</td></tr>
<tr><td>Upper Sa</td><td>1</td><td>3</td><td>3</td></tr>
</tbody>
</table>
<p>Komal Ga is string 3, fret 3; tivra Ma is string 2, fret 2; komal Ni is string 1, fret 1.</p>
<h3>Sargam on one string</h3>
<p>To hear a raga's shape clearly, play it along a single string, sitar-style. With the open string as Sa, the natural swaras are at frets <strong>0, 2, 4, 5, 7, 9, 11, 12</strong>. Slide between them with one finger and you have instant <em>meend</em> (glides).</p>
<h3>Harmonium "scale" names and guitar keys</h3>
<p>Singers and harmonium players name the key by the key on which Sa sits. <em>Safed</em> means a white key, <em>kali</em> a black key.</p>
<table>
<thead><tr><th>Harmonium scale</th><th>Sa is</th><th>Easy guitar approach</th></tr></thead>
<tbody>
<tr><td>Safed 1</td><td>C</td><td>C shapes, no capo</td></tr>
<tr><td>Kali 1</td><td>C#</td><td>Capo 1, C shapes</td></tr>
<tr><td>Safed 2</td><td>D</td><td>D shapes, or capo 2 with C shapes</td></tr>
<tr><td>Kali 2</td><td>D# / Eb</td><td>Capo 1, D shapes · Capo 3, C shapes</td></tr>
<tr><td>Safed 3</td><td>E</td><td>E shapes, or capo 2 with D shapes</td></tr>
<tr><td>Safed 4</td><td>F</td><td>Capo 1, E shapes · Capo 3, D shapes</td></tr>
<tr><td>Kali 3</td><td>F#</td><td>Capo 2, E shapes</td></tr>
<tr><td>Safed 5</td><td>G</td><td>G shapes, no capo</td></tr>
<tr><td>Kali 4</td><td>G# / Ab</td><td>Capo 1, G shapes</td></tr>
<tr><td>Safed 6</td><td>A</td><td>A shapes, or capo 2 with G shapes</td></tr>
<tr><td>Kali 5</td><td>A# / Bb</td><td>Capo 3, G shapes · Capo 1, A shapes</td></tr>
<tr><td>Safed 7</td><td>B</td><td>Capo 4, G shapes · Capo 2, A shapes</td></tr>
</tbody>
</table>
<p>If the song is in a minor-sounding raga, use the minor shapes at the same capo position (Am instead of A, Em instead of E).</p>
<h3>Thaats and Western scales</h3>
<table>
<thead><tr><th>Thaat (parent scale)</th><th>Changed notes</th><th>Western name</th></tr></thead>
<tbody>
<tr><td>Bilawal</td><td>none</td><td>Major scale</td></tr>
<tr><td>Kalyan (Yaman)</td><td>tivra Ma</td><td>Lydian mode</td></tr>
<tr><td>Khamaj</td><td>komal Ni</td><td>Mixolydian mode</td></tr>
<tr><td>Kafi</td><td>komal Ga, Ni</td><td>Dorian mode</td></tr>
<tr><td>Asavari</td><td>komal Ga, Dha, Ni</td><td>Natural minor scale</td></tr>
<tr><td>Bhairavi</td><td>komal Re, Ga, Dha, Ni</td><td>Phrygian mode</td></tr>
<tr><td>Bhairav</td><td>komal Re, Dha</td><td>"Double harmonic" scale</td></tr>
</tbody>
</table>
<p>A raga is much more than its scale — it has characteristic phrases, notes to linger on and notes to avoid — but the scale tells your fingers where to go. Two pentatonic ragas are especially guitar-friendly: <strong>Bhupali</strong> (Sa Re Ga Pa Dha) is the major pentatonic scale, and <strong>Shivaranjani</strong> is the same with komal Ga.</p>
<h3>Other words you may know</h3>
<ul>
<li><strong>Saptak</strong> — an octave. Mandra (low), madhya (middle) and taar (high) saptak are simply lower and higher positions on the neck.</li>
<li><strong>Aaroh / avroh</strong> — the scale going up / coming down.</li>
<li><strong>Alankar</strong> — a practice pattern through the scale; guitarists call these sequences.</li>
<li><strong>Taal</strong> — the rhythm cycle; a time signature. <strong>Matra</strong> — a beat. <strong>Laya</strong> — tempo. <strong>Sam</strong> — beat one.</li>
<li><strong>Meend</strong> — a glide between notes: a slide or a string bend on the guitar. <strong>Gamak / murki</strong> — quick ornaments: hammer-ons, pull-offs and slides.</li>
<li><strong>Sur mein</strong> — in tune.</li>
</ul>`,
  },

  // ================================================================================================
  // Care & maintenance
  // ================================================================================================
  {
    id: 'changing-strings',
    title: 'Changing strings, step by step',
    category: 'Care & maintenance',
    figure: 'restring',
    keywords: 'restring re-string restringing new strings replace string snapped broke broken string winding bridge pin',
    html: `
<p>New strings are the cheapest upgrade a guitar can have: brighter, louder, easier to tune and kinder to the fingers. Changing them looks intimidating and takes about twenty minutes the first time, ten after that.</p>
<h3>When to change</h3>
<ul>
<li>The strings look dull, dark or rusty, or feel rough under your fingers.</li>
<li>The guitar sounds flat and lifeless, or will not stay in tune.</li>
<li>A string has broken — change the whole set so that they match.</li>
<li>As a rule of thumb for a hobby player: every two to three months, more often in humid weather or if your hands sweat. Coated strings last roughly twice as long.</li>
</ul>
<h3>What you need</h3>
<ul>
<li>A set of acoustic steel strings. Look for "light" (12–53), or "custom light" / "extra light" (11–52 or 10–47) for an easier feel. "Phosphor bronze" sounds warm; "80/20 bronze" sounds bright. Do not put steel strings on a classical guitar, or nylon strings on a steel-string guitar.</li>
<li>A string winder and wire cutters (or a combined tool). Pliers and patience also work.</li>
<li>A soft cloth, and this app's tuner.</li>
</ul>
<h3>Step by step</h3>
<ol>
<li><strong>Work on one string at a time</strong> if you are nervous — you can copy the others. Otherwise remove all six, which lets you clean the fretboard.</li>
<li><strong>Loosen the string</strong> until it is completely floppy. Never cut a string under tension.</li>
<li><strong>Unwind it</strong> from the tuning post and pull it free.</li>
<li><strong>Remove the bridge pin.</strong> Push the string down into the hole a little to release it, then lever the pin out with the notch on your string winder. If it is stubborn, reach inside the soundhole and push it up from below. Do not use pliers on the top of the pin.</li>
<li><strong>Clean</strong> the exposed fretboard with a dry or barely damp cloth.</li>
<li><strong>Fit the new string.</strong> Drop the ball end about three centimetres into the bridge hole. Put the pin in with its groove facing the soundhole, so the string sits in the groove. Then <strong>pull the string gently upwards while pressing the pin down</strong>, until you feel the ball end seat against the underside of the bridge. This step prevents pins flying out later.</li>
<li><strong>Thread the tuning post.</strong> Turn the post so the hole faces down the neck. Pull the string through and leave about a hand's width of slack (lift the string roughly ten centimetres above the 12th fret).</li>
<li><strong>Wind it.</strong> Bend the string sharply where it leaves the hole, and wind so that the string wraps <strong>downwards</strong> on the post, towards the headstock face. On a guitar with three pegs on each side, every string should run up the <em>middle</em> of the headstock and wrap around the inside of its post, so the two rows of pegs turn in opposite directions. Aim for two to three wraps on the thick strings and four to five on the thin ones.</li>
<li><strong>Tune up roughly</strong>, checking that each string sits in its nut slot and its saddle groove. Watch the tuner's note names carefully so that you do not overshoot.</li>
<li><strong>Stretch the strings.</strong> Hook a finger under each string around the 12th fret and pull gently away from the fretboard a few times, then retune. Repeat two or three times. This saves a day of constant retuning.</li>
<li><strong>Trim the ends</strong> a few millimetres above the posts. The cut ends are sharp — fold them down or dispose of them carefully.</li>
</ol>
<h3>The order of the strings</h3>
<p>Packets are numbered or colour-coded. String 6 is the thickest (low E) and goes nearest your face; string 1 is the thinnest (high E).</p>
<table>
<thead><tr><th>String</th><th>Note</th><th>Typical light gauge</th><th>Type</th></tr></thead>
<tbody>
<tr><td>1</td><td>E</td><td>.012</td><td>Plain steel</td></tr>
<tr><td>2</td><td>B</td><td>.016</td><td>Plain steel</td></tr>
<tr><td>3</td><td>G</td><td>.024</td><td>Wound</td></tr>
<tr><td>4</td><td>D</td><td>.032</td><td>Wound</td></tr>
<tr><td>5</td><td>A</td><td>.042</td><td>Wound</td></tr>
<tr><td>6</td><td>E</td><td>.053</td><td>Wound</td></tr>
</tbody>
</table>
<h3>Troubleshooting</h3>
<ul>
<li><strong>The bridge pin pops up as I tune.</strong> The ball end is sitting on the tip of the pin instead of against the bridge plate. Loosen, push the pin in while pulling the string up, and try again.</li>
<li><strong>The string broke while tuning.</strong> It was probably tuned an octave too high, or it kinked. Check the note name on the tuner as you go, and tune slowly.</li>
<li><strong>It will not stay in tune.</strong> New strings stretch for a day or two. Stretch them as described and keep retuning.</li>
<li><strong>The strings feel higher or lower than before.</strong> A different gauge changes the pull on the neck. A small set-up adjustment fixes it.</li>
</ul>`,
  },
  {
    id: 'care-and-humidity',
    title: 'Care, climate and humidity',
    category: 'Care & maintenance',
    html: `
<p>An acoustic guitar is a thin wooden box under about seventy kilograms of string tension. It is tougher than it looks, but wood breathes: it swells in damp air and shrinks in dry air. A little care keeps your guitar playing well for decades.</p>
<h3>Daily habits</h3>
<ul>
<li><strong>Wash and dry your hands</strong> before you play. Sweat, oil and food are what kill strings.</li>
<li><strong>Wipe the strings</strong> with a dry cloth when you finish — pinch each string through the cloth and run it along the length. This alone can double string life.</li>
<li><strong>Keep it on a stand or hanger</strong> where it will not be knocked over, away from direct sunlight, heaters, air-conditioner vents and open windows.</li>
<li><strong>Never leave it in a parked car.</strong> Heat softens the glue that holds the bridge and the braces. This is the commonest way guitars are destroyed.</li>
</ul>
<h3>Humidity</h3>
<p>Guitars are happiest at roughly <strong>40 to 60 per cent</strong> relative humidity — about what people find comfortable.</p>
<table>
<thead><tr><th>Condition</th><th>What happens</th><th>Signs</th><th>What to do</th></tr></thead>
<tbody>
<tr><td>Too damp (monsoon, coastal cities)</td><td>The wood swells</td><td>The top bulges, the action rises, the sound goes dull, strings corrode quickly</td><td>Keep the guitar in its case with silica-gel packs; run a dehumidifier or air-conditioner in the room; wipe the strings; use coated strings</td></tr>
<tr><td>Too dry (constant air-conditioning, dry winters, heaters)</td><td>The wood shrinks</td><td>Sharp fret ends stick out at the edges of the neck, the action drops and buzzes, in bad cases the top cracks</td><td>Keep it in its case with a guitar humidifier pack; keep it away from the air-conditioner's airflow</td></tr>
</tbody>
</table>
<p>Slow changes do no harm. Sudden ones do: when you bring a cold guitar into a warm, humid room, leave it in its case for half an hour to adjust.</p>
<p>If you live somewhere with a long monsoon, expect your guitar to play slightly differently in July than in January. If it becomes hard to play each rainy season, a technician can make a seasonal adjustment in minutes.</p>
<h3>Cleaning</h3>
<ul>
<li><strong>Body:</strong> a soft, dry microfibre cloth. For fingerprints, breathe on the surface and wipe. Avoid household polish and anything containing silicone.</li>
<li><strong>Fretboard:</strong> when you change strings, wipe it with a barely damp cloth. Once or twice a year, an unvarnished dark fretboard (rosewood or similar) benefits from a few drops of fretboard oil, wiped off after a minute.</li>
<li><strong>Tuning pegs:</strong> if a peg rattles, gently tighten the nut around its post or the screw on its button.</li>
</ul>
<h3>Storage and travel</h3>
<ul>
<li>For short periods, leave the guitar tuned to pitch. If it will sit unplayed for many months, loosen each string a turn or two.</li>
<li>A padded gig bag is enough for car journeys. For flights, a hard case is far safer; loosen the strings slightly and pad the headstock.</li>
<li>Lean a guitar with its strings facing the wall, never facing out where a passing foot can catch it. Better still, do not lean it at all.</li>
</ul>
<h3>When to see a technician</h3>
<ul>
<li>The action has become high and playing hurts.</li>
<li>The bridge is lifting at its back edge, or the top behind the bridge is bulging noticeably.</li>
<li>A crack has appeared in the wood (loosen the strings and get it seen to soon).</li>
<li>Fret ends are scratching your hand.</li>
<li>New buzzing that will not go away.</li>
</ul>
<p>A yearly check-up and set-up is a sensible habit, much like servicing a scooter.</p>
<h3>Small dents and scratches</h3>
<p>They will happen. They do not affect the sound, and every one is a memory. A guitar that looks brand new after five years has not been played enough.</p>`,
  },

  // ================================================================================================
  // Using the app
  // ================================================================================================
  {
    id: 'how-the-app-listens',
    title: 'How the app listens — and its limits',
    category: 'Using the app',
    html: `
<p>This app hears you through your device's microphone and compares what you play with what the lesson asks for. Understanding what it can and cannot hear will make its feedback far more useful — and save you from blaming yourself for the microphone's mistakes.</p>
<h3>What it can hear</h3>
<table>
<thead><tr><th>What you play</th><th>What the app checks</th><th>How reliable</th></tr></thead>
<tbody>
<tr><td>Single notes (melodies, riffs, scales, tuning)</td><td>The exact pitch, and when you played it</td><td>Very reliable in a quiet room</td></tr>
<tr><td>Strums</td><td>The moment of each strum</td><td>Reliable</td></tr>
<tr><td>Chords</td><td>Whether the blend of notes matches the expected chord, and which strings seem quiet</td><td>A good estimate — treat it as a hint</td></tr>
<tr><td>Strum direction (down or up)</td><td>Nothing</td><td>Cannot be heard at all</td></tr>
</tbody>
</table>
<p>A single plucked string produces one clear pitch, which software can measure precisely. A chord is six strings ringing together with overlapping overtones, and separating them by ear is hard even for trained musicians. So when the app says "the B string sounds quiet — check that finger 1 is not touching it", read it as a helpful nudge, test that string yourself, and trust your own ears for the final verdict.</p>
<h3>Setting up for good listening</h3>
<ul>
<li><strong>Distance:</strong> put the phone, tablet or laptop 30 to 60 centimetres from the guitar, roughly facing the point where the neck joins the body. Too close and loud strums distort; too far and the room drowns you out.</li>
<li><strong>A quiet room:</strong> switch off the television, music, noisy fans and coolers. A ceiling fan on low is fine; a pedestal fan pointing at the microphone is not. Speech nearby can confuse note detection.</li>
<li><strong>Soft surroundings:</strong> rooms with curtains, a bed or a sofa echo less and give cleaner results than tiled, empty rooms.</li>
<li><strong>Do not cover the microphone.</strong> On phones it is usually at the bottom edge; on laptops, near the camera. Phone cases and stands sometimes block it.</li>
<li><strong>Tune first.</strong> If the guitar is out of tune, correct fingering will be marked wrong.</li>
</ul>
<h3>Headphones and the guide sound</h3>
<p>The app can play a guide — the notes, the strums and a metronome click. If that sound comes out of the loudspeaker, the microphone hears it too and may mistake it for your playing. For the most accurate feedback:</p>
<ul>
<li><strong>Wear headphones</strong> (wired ones are best) so that only your guitar reaches the microphone, or</li>
<li>turn the <strong>guide sound</strong> off and keep only the metronome at a low volume, or</li>
<li>use <em>Listen</em> mode to hear the piece first, then play with the guide switched off.</li>
</ul>
<p>Bluetooth headphones add a delay between the app and your ears, and some devices switch to a poor-quality microphone when they are connected. If the timing feels wrong with Bluetooth, use wired headphones or the loudspeaker at low volume.</p>
<h3>Timing and latency</h3>
<p>Every device takes a little time to pass sound from its microphone to the app. If you are consistently judged "late" although you feel in time, open <strong>Settings → Timing delay</strong> and run the calibration. Do this once for each device, and again if you change headphones.</p>
<h3>Getting the best from each mode</h3>
<ul>
<li><strong>Wait for me:</strong> the music pauses until the right note or chord is heard. Let each note ring clearly; if it does not register, play it again a little louder and cleaner.</li>
<li><strong>Play:</strong> the music runs in time and each note or strum is judged as perfect, good, early, late or missed. A note counts if it is right and close enough to the beat.</li>
<li><strong>Listen:</strong> nothing is judged. Use it to learn how a piece should sound.</li>
</ul>
<h3>When the app seems wrong</h3>
<ul>
<li><strong>It does not hear me at all:</strong> check that microphone permission is allowed for this site in your browser, that the correct microphone is chosen in Settings, and that no other app is using it.</li>
<li><strong>It hears the wrong note:</strong> retune; pluck more cleanly; stop other strings from ringing by resting your palm or spare fingers on them. Very low notes on the 6th string are the hardest for small microphones — pluck them firmly, nearer the soundhole.</li>
<li><strong>It marks a good chord as wrong:</strong> strum all the strings of the chord evenly and let it ring. If you only brushed three strings, the chord may be unrecognisable. Then check each string by ear. If it all sounds right to you, carry on.</li>
<li><strong>It misses fast strums:</strong> strum slightly more firmly, and move the device a little closer.</li>
<li><strong>With a capo:</strong> make sure the chart's capo setting matches where your capo actually is.</li>
<li><strong>When you sing along:</strong> your voice will confuse chord detection. Enjoy the song and ignore the score.</li>
</ul>
<h3>Privacy</h3>
<p>The sound from your microphone is analysed on your own device, as you play. It is not recorded, stored or sent anywhere, and your progress is kept only in this browser. The app works offline once it has loaded.</p>
<h3>The most important limit</h3>
<p>The app can tell you whether a note was right and on time. It cannot tell whether your music was <em>beautiful</em> — whether the tone was warm, the phrase breathed, the song moved someone. Only you can hear that. Use the scores as a guide, and use your ears as the judge.</p>`,
  },

  // ================================================================================================
  // Glossary & FAQ
  // ================================================================================================
  {
    id: 'glossary',
    title: 'Glossary of guitar words',
    category: 'Glossary & FAQ',
    html: `
<p>Guitar teaching is full of jargon. Here is every term used in this app, in plain language, with Hindi and Indian-music equivalents where they help.</p>
<h3>The instrument</h3>
<ul>
<li><strong>Action</strong> — the height of the strings above the frets. Low action is easy to press; too low and it buzzes.</li>
<li><strong>Body</strong> — the hollow wooden box that makes the sound louder.</li>
<li><strong>Bridge</strong> — the wooden piece on the body where the strings are anchored. The white strip in it is the <strong>saddle</strong>; the pegs holding the strings are <strong>bridge pins</strong>.</li>
<li><strong>Fret</strong> — one of the metal strips across the neck. "Fret 3" also means the space just behind the third strip, where your finger goes. Like the <em>parda</em> of a sitar.</li>
<li><strong>Fretboard (fingerboard)</strong> — the front face of the neck, where you press the strings.</li>
<li><strong>Headstock</strong> — the end of the neck that carries the tuning pegs.</li>
<li><strong>Neck</strong> — the long part you hold with the fretting hand.</li>
<li><strong>Nut</strong> — the slotted strip where the neck meets the headstock; the strings rest in it. It acts as "fret zero".</li>
<li><strong>Soundhole</strong> — the round hole in the top.</li>
<li><strong>Tuning pegs (machine heads, tuners)</strong> — the six knobs that tighten and loosen the strings.</li>
<li><strong>Truss rod</strong> — a metal rod inside the neck that controls how much it bows.</li>
</ul>
<h3>Hands and technique</h3>
<ul>
<li><strong>Fretting hand</strong> — the hand that presses the strings (the left hand, for right-handed players).</li>
<li><strong>Strumming / picking hand</strong> — the hand that sounds the strings.</li>
<li><strong>Finger numbers</strong> — fretting hand: 1 index, 2 middle, 3 ring, 4 little finger. Picking hand in fingerstyle: <strong>p</strong> thumb, <strong>i</strong> index, <strong>m</strong> middle, <strong>a</strong> ring.</li>
<li><strong>Pick (plectrum)</strong> — the small flat piece of plastic used to strum or pluck. Like a sitar's <em>mizrab</em>, but held, not worn.</li>
<li><strong>Strum</strong> — brushing across several strings in one movement.</li>
<li><strong>Pluck / pick</strong> — sounding a single string.</li>
<li><strong>Open string</strong> — a string played without pressing any fret.</li>
<li><strong>Barre</strong> — one finger laid flat across several strings.</li>
<li><strong>Arpeggio</strong> — the notes of a chord played one at a time instead of together.</li>
<li><strong>Fingerstyle (fingerpicking)</strong> — plucking with the fingers and thumb instead of a pick.</li>
<li><strong>Alternate picking</strong> — picking down, up, down, up in strict alternation.</li>
<li><strong>Palm mute</strong> — resting the edge of the picking hand on the strings at the bridge for a dull, chunky sound.</li>
<li><strong>Muted strum</strong> — a percussive "chick" made by strumming strings that are touched but not pressed.</li>
<li><strong>Hammer-on</strong> — sounding a higher note by slamming a fretting finger down without picking again.</li>
<li><strong>Pull-off</strong> — the reverse: flicking a finger off to sound a lower note.</li>
<li><strong>Slide</strong> — moving a pressed finger along the string to another fret. The guitar's <em>meend</em>.</li>
<li><strong>Bend</strong> — pushing a string sideways to raise its pitch; another kind of meend.</li>
<li><strong>Vibrato</strong> — a gentle wobble of pitch on a held note; like <em>andolan</em>.</li>
<li><strong>Anchor finger</strong> — a finger that stays in place while a chord changes around it.</li>
<li><strong>Calluses</strong> — the toughened fingertip skin every guitarist grows.</li>
</ul>
<h3>Notes, chords and keys</h3>
<ul>
<li><strong>Note</strong> — one musical sound of a definite pitch; a <em>swara</em>.</li>
<li><strong>Pitch</strong> — how high or low a note is.</li>
<li><strong>Octave</strong> — the same note, higher or lower; twelve frets apart. A <em>saptak</em>.</li>
<li><strong>Sharp (#) / flat (b)</strong> — one fret higher / one fret lower. Like <em>tivra</em> / <em>komal</em>.</li>
<li><strong>Semitone / tone</strong> — one fret / two frets.</li>
<li><strong>Scale</strong> — a set of notes used for a melody, in order. Related to a <em>thaat</em>; going up is the <em>aaroh</em>, coming down the <em>avroh</em>.</li>
<li><strong>Key</strong> — the home note and scale of a song. What a singer or harmonium player calls the song's "scale".</li>
<li><strong>Root</strong> — the note a chord or scale is named after. The <em>Sa</em> of that chord.</li>
<li><strong>Chord</strong> — three or more notes sounded together.</li>
<li><strong>Major / minor</strong> — the two basic chord and scale flavours: bright / sad.</li>
<li><strong>Seventh chord</strong> — a chord with a fourth note added; G7, Am7, Cmaj7.</li>
<li><strong>Sus chord</strong> — a "suspended" chord whose middle note is replaced, giving an unresolved sound.</li>
<li><strong>Slash chord</strong> — a chord with a particular bass note: D/F# is D with F# lowest.</li>
<li><strong>Power chord</strong> — a two-note chord (root and fifth) used in rock, written with a 5.</li>
<li><strong>Open chord</strong> — a chord near the nut that includes open strings.</li>
<li><strong>Progression</strong> — a sequence of chords.</li>
<li><strong>Interval</strong> — the distance between two notes.</li>
<li><strong>Pentatonic</strong> — a five-note scale; an <em>audav</em> raga such as Bhupali uses one.</li>
<li><strong>Transpose</strong> — move a whole song to a higher or lower key.</li>
<li><strong>Capo</strong> — a clamp that raises the pitch of all the strings; a scale-changer for the guitar.</li>
<li><strong>Tuning</strong> — setting each string to its correct note; <em>sur milana</em>. Standard tuning is E A D G B E.</li>
<li><strong>Intonation</strong> — whether the guitar stays in tune as you play up the neck.</li>
</ul>
<h3>Rhythm</h3>
<ul>
<li><strong>Beat</strong> — the steady pulse; a <em>matra</em>.</li>
<li><strong>Tempo</strong> — the speed of the beat; <em>laya</em>. Measured in <strong>bpm</strong>, beats per minute.</li>
<li><strong>Bar (measure)</strong> — a group of beats, usually four.</li>
<li><strong>Time signature</strong> — how many beats in a bar: 4/4, 3/4, 6/8. Comparable to choosing a <em>taal</em>.</li>
<li><strong>Downbeat</strong> — beat one of the bar; the <em>sam</em>.</li>
<li><strong>Backbeat</strong> — beats two and four, where rock and pop put the accent.</li>
<li><strong>Quarter / eighth / sixteenth note</strong> — a note lasting one beat / half a beat / a quarter of a beat.</li>
<li><strong>Rest</strong> — a measured silence.</li>
<li><strong>Pickup (anacrusis)</strong> — notes that come just before the first full bar.</li>
<li><strong>Syncopation</strong> — accenting the off-beats, between the main pulses.</li>
<li><strong>Shuffle / swing</strong> — a long-short, lilting way of dividing the beat.</li>
<li><strong>Metronome</strong> — a device or app that clicks a steady beat.</li>
<li><strong>Dynamics</strong> — playing louder and softer.</li>
<li><strong>Accent</strong> — a note or strum played a little louder than its neighbours.</li>
</ul>
<h3>Songs and written music</h3>
<ul>
<li><strong>Tab (tablature)</strong> — six lines showing which fret to play on which string.</li>
<li><strong>Chord box (chord diagram)</strong> — a small grid showing where the fingers go for a chord.</li>
<li><strong>Chord chart</strong> — the chords of a song written out bar by bar.</li>
<li><strong>Riff</strong> — a short, catchy repeated phrase, usually on the low strings.</li>
<li><strong>Lick</strong> — a short lead phrase used in solos.</li>
<li><strong>Lead / rhythm guitar</strong> — playing the melody or solo / playing the chords.</li>
<li><strong>Intro, verse, chorus, bridge, outro</strong> — the sections of a song. Roughly: the opening music, the <em>antara</em>, the <em>mukhda</em> (the refrain everyone remembers), a contrasting middle part, and the ending.</li>
<li><strong>Interlude</strong> — an instrumental passage between sung sections.</li>
<li><strong>Turnaround</strong> — the last bar or two of a progression, which leads back to the beginning.</li>
<li><strong>Improvise</strong> — to make up music as you play.</li>
<li><strong>Jam</strong> — playing informally with other people.</li>
</ul>
<h3>In this app</h3>
<ul>
<li><strong>Highway</strong> — the moving display where notes and strums travel towards the strike line.</li>
<li><strong>Strike line</strong> — the line where a note should be played.</li>
<li><strong>Wait mode</strong> — the music pauses until you play the right thing.</li>
<li><strong>Guide sound</strong> — the app playing the part along with you.</li>
<li><strong>Latency</strong> — the small delay in your device's audio, corrected in Settings.</li>
<li><strong>XP and streak</strong> — points for practising, and the number of days in a row you have played.</li>
</ul>`,
  },
  {
    id: 'faq',
    title: 'Frequently asked questions',
    category: 'Glossary & FAQ',
    html: `
<h3>Am I too old to learn guitar?</h3>
<p>No. Adults learn differently from children — slower in the fingers, faster in understanding — and a patient adult who practises ten or twenty minutes a day will be strumming songs within weeks. The only real requirement is regularity.</p>
<h3>How long until I can play a song?</h3>
<p>A two-chord song: within your first week or two. A three- or four-chord song with a proper strumming pattern: one to three months. Barre chords and fluent changes: six months to a year. Everyone's pace differs, and all of those milestones are music.</p>
<h3>My fingers are short / thick / stiff. Can I still play?</h3>
<p>Yes. People with every kind of hand play the guitar well. Thick fingers need a little more care to avoid touching neighbouring strings; small hands benefit from a slimmer neck, lighter strings or a capo at fret 2 while learning. Stiffness eases with a few weeks of regular playing.</p>
<h3>Do I have to use a pick?</h3>
<p>No. A pick gives a brighter, louder, more even strum, and is worth learning. But strumming with your thumb or fingernails is perfectly valid, and fingerstyle uses no pick at all. Learn both and choose by the song.</p>
<h3>Do I need to read music?</h3>
<p>No. Chord boxes, tab and chord charts — all explained in <em>Reading chord boxes, tab, chord charts and the game highway</em> — are enough for almost everything a hobby guitarist plays.</p>
<h3>It hurts. Is that normal?</h3>
<p>Sore fingertips: yes, for the first few weeks (see <em>Sore fingers and calluses</em>). Pain in the wrist, thumb, forearm or shoulder: no — stop, shake out, and check your posture and how hard you are squeezing.</p>
<h3>Why does my chord sound bad even though my fingers are in the right place?</h3>
<p>Usually one string is being muted by a neighbouring finger, or a finger is too far from its fret. Play the strings one at a time to find the culprit, then see <em>Buzzing and muted strings</em>. And check your tuning: a perfectly fingered chord on an out-of-tune guitar sounds awful.</p>
<h3>How often should I tune?</h3>
<p>Every time you pick the guitar up. It takes under a minute and makes everything sound better.</p>
<h3>I missed a week. Have I lost everything?</h3>
<p>No. Your fingertips may be a little tender and your changes a little slower for a day or two, and then it all returns. Do one easy review lesson and carry on. A broken streak is only a number.</p>
<h3>Should I look at my hands?</h3>
<p>At first, yes — look at the fretting hand when changing chords. Try not to watch the strumming hand; it learns by feel. Over time, glance less and less. Occasionally practise a familiar change with your eyes closed: you will be surprised.</p>
<h3>The F chord is impossible. Should I give up?</h3>
<p>Every guitarist has asked this. Use Fmaj7 or the small four-string F in songs now, practise the full barre for thirty seconds a day, and one ordinary morning it will ring. See <em>Barre chord survival guide</em>.</p>
<h3>Can I learn on an electric or classical guitar?</h3>
<p>Yes. Everything in this course transfers. A classical guitar has softer nylon strings and a wider neck. An electric is the easiest of all to press; play it through an amplifier at modest volume, or unplugged close to the microphone, so that the app can hear it.</p>
<h3>Why are there no famous songs in the app?</h3>
<p>Recordings, melodies and lyrics of commercial songs are protected by copyright, so no app may hand them out without a licence. What is here instead: a songbook of traditional songs with their words and tunes (English folk songs and carols, and old bhajans whose words and melodies are long out of copyright), and original songs in Bollywood, pop, rock and blues styles with their own words and tunes. For the songs you already love, <a href="#/mysongs">My Songs</a> takes a chord sheet as you would write it on paper — chords above the words — and turns it into a playable chart with the words on screen; <em>How to learn any song you like</em> shows how to work the chords out yourself when you have no sheet.</p>
<h3>The app says I am wrong, but I think I played it right.</h3>
<p>You may well be right. Chord detection through a microphone is an estimate. Check your tuning, the room noise and the microphone distance (see <em>How the app listens</em>), and then trust your ears.</p>
<h3>Does the app record me?</h3>
<p>No. Sound is analysed live on your device and immediately discarded. Nothing is uploaded. The one exception is the "record yourself and compare" step in a few lessons, where <em>you</em> press Record: that short clip is held in the page's memory so you can hear it back, is never saved or sent anywhere, and is thrown away when you leave the step.</p>
<h3>Will I lose my progress?</h3>
<p>Progress is stored in this browser on this device. Clearing the browser's site data erases it. Use <strong>Settings → Save a backup file</strong> now and then, and <strong>Restore a backup</strong> to bring it back or move to another device.</p>
<h3>Can I skip ahead?</h3>
<p>Lessons unlock in order because each builds on the last, but you can switch on <strong>Unlock all lessons</strong> in Settings. The song library, tools and this handbook are always open.</p>
<h3>How do I know which lesson level a song needs?</h3>
<p>Each song shows a difficulty from one to five and the course level at which you will have met all its techniques. Nothing stops you from trying harder songs early in <em>Wait</em> mode.</p>
<h3>Should I learn chords or melodies first?</h3>
<p>Both, a little of each — which is how this course is arranged. Melodies train accuracy and your ear; chords let you accompany singing. If you love singing, lean towards chords; if you love tunes and solos, lean towards melodies.</p>
<h3>How do I play Hindi film songs?</h3>
<p>Most are built from a small family of chords with a keherwa (eight-beat) or dadra (six-beat) strum. Learn the Bollywood-style pieces in the song library, read <em>Common chord progressions</em>, then work out your favourites with <em>How to learn any song you like</em>. A capo is your best friend, because film songs are often in keys awkward for the guitar.</p>
<h3>What should I do when I finish all the levels?</h3>
<p>Play songs — lots of them. Build a list of ten you can play from memory. Play with other people. Explore fingerstyle arrangements, lead playing over backing tracks, or songwriting with the chord families. You will have every skill you need to keep teaching yourself, which was always the point.</p>`,
  },
];
