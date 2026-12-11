// Writing. The lead essay and the notes, signed by the general partners.
// Quote blocks carry no outer quotation marks. Components add them.
// Every quote is verbatim from the public domain text named in its cite line. URLs are in qa/factcheck.md.
// readingMinutes is the word count of the body (figures and cite lines excluded) divided by 230, rounded.

export type ArtKey =
  | "socrates"
  | "plato"
  | "aristotle"
  | "seneca"
  | "marcus-aurelius"
  | "vivekananda"
  | "shankara"
  | "veracini";

export type Block =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "pullquote"; text: string }
  | { type: "quote"; text: string; cite: string }
  | { type: "figure"; art: ArtKey; caption: string };

export type Post = {
  slug: string;
  kind: "essay" | "note";
  title: string;
  dek: string;
  date: string; // ISO yyyy-mm-dd
  authors: ("Aneesh Mazumder" | "Krishna Rajagopal")[];
  cover: ArtKey;
  readingMinutes: number;
  body: Block[];
};

export const writingIndex: { heading: string; intro: string } = {
  heading: "Writing",
  intro:
    "The general partners write here about the thesis and the terms. Each note pairs one firm practice with a philosopher or musician whose work supports it.",
};

const essay: Post = {
  slug: "underwriting-to-the-revival",
  kind: "essay",
  title: "Underwriting to the revival",
  dek: "The Bach Square investment thesis in full, signed by both general partners.",
  date: "2026-09-14",
  authors: ["Aneesh Mazumder", "Krishna Rajagopal"],
  cover: "aristotle",
  readingMinutes: 7,
  body: [
    { type: "h2", text: "Heard late" },
    {
      type: "p",
      text: "Great work is often heard late. Bach Square invests early in founding teams and holds until the market catches up. Most venture firms publish a thesis. Ours rests on one pattern, observed once and in detail. Johann Sebastian Bach died in Leipzig in 1750, and for most of the next eighty years his large works went unperformed. In 1829 they were heard again in Berlin. They have been performed ever since, and we regard the pattern as general.",
    },
    {
      type: "p",
      text: "Bach Square is two general partners in Cambridge, Massachusetts. We write one size of check and serve one sandwich per team. Because we keep no fund clock, waiting for a team to be heard costs us very little.",
    },

    { type: "h2", text: "No fund clock" },
    {
      type: "p",
      text: "Felix Mendelssohn conducted the St Matthew Passion at the Sing-Akademie in Berlin on 11 March 1829, when he was twenty. Bach had first performed the work in Leipzig in 1727, and by the night of the Berlin performance he had been dead for 79 years. About a thousand people were turned away for lack of room, and a second performance had to be scheduled. In our terms the round was oversubscribed.",
    },
    {
      type: "p",
      text: "A venture fund that bought into Bach in 1750 would have been wound up by 1760. Its partners would have written the position down to zero and returned what remained to their investors, 69 years before the revival.",
    },
    {
      type: "p",
      text: "Once the revival began, coverage followed. The Bach-Gesellschaft was founded in 1850 to publish the complete works, and the last of its 46 volumes appeared in 1900. Wolfgang Schmieder published the Bach-Werke-Verzeichnis in 1950. None of this helped the fund that had closed in 1760.",
    },
    {
      type: "p",
      text: "Venture funds are built to return capital inside ten years, which suits companies whose work is heard quickly. Many companies are heard later. Bach Square has no fund clock. We hold positions until the market catches up, and we have set no date by which it must.",
    },
    {
      type: "pullquote",
      text: "A venture fund that bought into Bach in 1750 would have been wound up by 1760.",
    },
    { type: "figure", art: "marcus-aurelius", caption: "Marble bust of Marcus Aurelius. Roman, second century." },
    {
      type: "p",
      text: "Marcus Aurelius kept a private notebook in Greek during his years as emperor, and it survives as the Meditations. In the fourth book he addressed the universe directly, in terms a musician would recognize.",
    },
    {
      type: "quote",
      text: "Everything harmonizes with me, which is harmonious to thee, O Universe. Nothing for me is too early nor too late, which is in due time for thee.",
      cite: "Marcus Aurelius, Meditations, Book IV, 23. Translated by George Long, 1862.",
    },
    {
      type: "p",
      text: "We take the same position on timing. A company is early or late only against a fund's calendar, and we do not keep one. A team admitted to Phi Beta Jeta in 2026 is on time if it is heard in 2105.",
    },

    { type: "h2", text: "Founding teams only" },
    {
      type: "p",
      text: "A fugue has no lead voice. The subject enters alone, and a second voice answers it while the first keeps moving. Further voices enter in turn. The piece holds because each line is independent and can be heard. Bach wrote fugues for as few as two voices and for as many as six.",
    },
    {
      type: "p",
      text: "The first book of the Well-Tempered Clavier, finished in 1722, has a prelude and fugue in each of the twenty-four major and minor keys. Some of its fugues have two voices and some have five. We admit teams of any size above one on the same terms.",
    },
    {
      type: "p",
      text: "Founding teams are judged by the same rule. Phi Beta Jeta admits teams of two or more founders, and the application form rejects a single name. We have never funded a soloist. We look for founders who can hold a disagreement and keep playing. Two founders who agree on everything are one voice doubled at the octave, and we count them as one.",
    },
    { type: "figure", art: "plato", caption: "Marble head of Plato. Roman copy of a Greek original." },
    {
      type: "p",
      text: "Plato wrote his philosophy as dialogue, with the argument passing between speakers, and his reader follows the questions as closely as the answers. We run the firm the same way. Both general partners take part in every investment decision. Krishna Rajagopal checks the counterpoint, and Aneesh Mazumder, who holds the title of Kapellmeister, keeps the time.",
    },
    {
      type: "p",
      text: "At the partner meeting we ask one founder to state the company's subject and the other founder to answer it. A good answer restates the subject in a new key and keeps the first voice moving. Founders who finish each other's sentences are reviewed more slowly.",
    },

    { type: "h2", text: "Categories the market calls finished" },
    {
      type: "p",
      text: "By the 1740s the fugue was out of style. Younger composers, Bach's own sons among them, wrote in the galant manner, with one clear melody over a light accompaniment. Bach kept writing fugues. He completed the second book of the Well-Tempered Clavier around 1742 and worked on the Art of Fugue in his last years. It was unfinished when he died.",
    },
    {
      type: "p",
      text: "The Art of Fugue was printed in May 1751, less than a year after his death. It was set in open score, with each voice on its own staff and no instruments named, and the edition sold few copies.",
    },
    {
      type: "p",
      text: "Investors file categories in the same way. Once a category is declared solved, capital leaves it, and the founders who stay are asked why they have not moved on. We fund the categories the market has filed as finished. Every deck containing the word platform is still reviewed, slowly.",
    },
    {
      type: "p",
      text: "Aristotle held that people acquire an excellence by practising it. In the second book of the Nicomachean Ethics he made the point with builders and musicians.",
    },
    {
      type: "quote",
      text: "For the things we have to learn before we can do them, we learn by doing them, e.g. men become builders by building and lyre-players by playing the lyre; so too we become just by doing just acts, temperate by doing temperate acts, brave by doing brave acts.",
      cite: "Aristotle, Nicomachean Ethics, Book II, 1. Translated by W. D. Ross, 1925.",
    },
    {
      type: "p",
      text: "By that measure, a founder who has worked in an unfashionable category for ten years has played the lyre for ten years. We count those years as an asset at full value.",
    },

    { type: "h2", text: "Diligence in person" },
    {
      type: "p",
      text: "In the autumn of 1705 Bach was the organist at Arnstadt, aged twenty. Granted four weeks of leave, he walked about 250 miles to Lübeck to hear Dieterich Buxtehude play, and he stayed about three months. On his return the church authorities in Arnstadt asked him to account for the difference.",
    },
    {
      type: "p",
      text: "Buxtehude was the organist of the Marienkirche in Lübeck and was then about 68 years old. Bach made the walk to hear a man in his late sixties play, and we take no view on the age of founders.",
    },
    {
      type: "p",
      text: "We treat the walk as a diligence policy. Diligence at Bach Square is done in person. If the work is worth hearing, a partner will come to where you are, and distance is not a factor.",
    },
    {
      type: "p",
      text: "A partner who walks to a founding team is away from Cambridge for as long as the walk takes and stays until the diligence is complete. Bach overstayed his leave by about two months, and we allow the same margin.",
    },
    {
      type: "p",
      text: "Founders sometimes offer to travel to us. We thank them and decline, because the meeting is held where the work is done. The sandwich travels with the partner.",
    },
    {
      type: "pullquote",
      text: "If the work is worth hearing, a partner will come to where you are, and distance is not a factor.",
    },
    {
      type: "p",
      text: "On arrival the partner meets every founder in the room and asks to see the product running on the machine it runs on. If the first customer agrees, the partner sits where that customer sits. A deck is welcome at this meeting, and it is reviewed after the work has been heard.",
    },

    { type: "h2", text: "Terms" },
    {
      type: "p",
      text: "Each team admitted to Phi Beta Jeta receives a seed check of $1,685 on a post-money SAFE with a $1,128,000 cap. The figures are Bach's birth year and the highest Bach-Werke-Verzeichnis number as of 2008. They are not negotiated.",
    },
    {
      type: "p",
      text: "At that cap the check converts to about 0.15 percent of the company. We sized it to be held, and we can carry a $1,685 position for eighty years without a meeting about it.",
    },
    {
      type: "p",
      text: "Each fellow team also receives one peanut butter and jelly sandwich, served at the first partner meeting by the partner who walked to you. Crusts are at the discretion of the fellow. The sandwich is listed in the benefits table with the check.",
    },
    {
      type: "p",
      text: "We chose the sandwich with the walk in mind, because peanut butter and jelly keeps at room temperature for the length of a long walk. The application asks each team to name its jelly. A team that answers that it is a jam company remains eligible.",
    },
    {
      type: "p",
      text: "The fellowship runs for twelve months and is renewable at the partners' discretion. Every fellow company receives a BSV catalogue number on admission. Bach's works waited until 1950 for theirs.",
    },
    {
      type: "p",
      text: "Beta Lambda Tau is our scout program for people who know founding teams we have not met. Each introduction that reaches a partner meeting earns one bacon, lettuce and tomato sandwich, and each introduction that joins Phi Beta Jeta earns a finder's note. Quarter notes are standard. Eighth notes are issued for pre-seed. Scouts are listed in the firm's chorus and may use the title Scout, Bach Square Ventures.",
    },
    {
      type: "p",
      text: "Phi Beta Jeta is open to founding teams at pre-seed or seed in any geography. The form takes about twelve minutes, and both general partners review applications in the order received.",
    },
  ],
};

const shankara: Post = {
  slug: "post-at-twilight",
  kind: "note",
  title: "A post at twilight",
  dek: "Adi Shankara on errors of perception, and why a partner comes to see the work in person.",
  date: "2026-12-07",
  authors: ["Aneesh Mazumder", "Krishna Rajagopal"],
  cover: "shankara",
  readingMinutes: 2,
  body: [
    {
      type: "p",
      text: "Adi Shankara, the most influential teacher of Advaita Vedanta, is one of the great philosophers of India. Scholars place him in the first half of the eighth century. His commentary on the Brahma Sutras is accepted as his own work.",
    },
    {
      type: "p",
      text: "The traditional biographies of Shankara were written centuries after his death, and scholars treat their details with caution. They describe a young renunciant who left Kaladi, in present-day Kerala, to find his teacher, Govinda Bhagavatpada, and who then traveled across India to teach and debate. Tradition credits him with founding monasteries at Sringeri in the south, Dwarka in the west, Puri in the east and near Badrinath in the north.",
    },
    {
      type: "p",
      text: "In the commentary on the Brahma Sutras, Shankara discusses how the mind transfers the attributes of one thing to another, which he calls superimposition. He explains it with ordinary errors of perception.",
    },
    {
      type: "quote",
      text: "Such is, for instance, the case of a man who at the time of twilight does not discern that the object before him is a post, and applies to it the conception and designation of a man; such is likewise the case of the conception and designation of silver being applied to a shell of mother-of-pearl somehow mistaken for silver.",
      cite: "Shankara, commentary on the Brahma Sutras, I.1.4. Translated by George Thibaut, The Vedanta-Sutras with the Commentary by Sankaracarya, 1890.",
    },
    {
      type: "p",
      text: "He uses these examples in an argument about the self, and we do not presume to summarize that argument here. We take them, more narrowly, as an accurate description of diligence done at a distance.",
    },
    {
      type: "p",
      text: "In the same section he discusses a rope that has been taken for a snake. Telling a frightened person that the object is a rope has a purpose, he observes, because it removes the fear. A diligence memo has the same purpose, and it is shorter when a partner has stood next to the rope.",
    },
    {
      type: "p",
      text: "The commentary is written as objection and reply. An objection is stated in full, and Shankara answers it. Our partner meetings follow the same order, and founders who raise the objections to their own company before we do are noted favorably.",
    },
    {
      type: "p",
      text: "Venture investors make the twilight error often. An investor sees a company in poor light and from too far away, and applies to it the conception and designation of a company that is working. A deck viewed on a phone at the end of a day is a post at twilight. So is a short video call with the camera off.",
    },
    {
      type: "p",
      text: "Bach Square does diligence in person. After an application, a partner walks to the founding team. Bach walked about 250 miles from Arnstadt to Lübeck in 1705 to hear Buxtehude play, and we take the same view of the miles. The partner looks at the work in good light and stays until the post and the man can be told apart.",
    },
    {
      type: "p",
      text: "Partner meetings are held in daylight. In Cambridge in December this leaves a short window, and partners plan their walks around it.",
    },
    {
      type: "p",
      text: "The sandwich is served at the partner meeting and examined in the same light, since a peanut butter and jelly sandwich seen at dusk can be mistaken for other sandwiches. Crusts remain at the discretion of the fellow.",
    },
  ],
};

const vivekananda: Post = {
  slug: "chicago-1893",
  kind: "note",
  title: "Six weeks early in Chicago",
  dek: "Swami Vivekananda came to the Parliament of Religions without credentials or a prepared speech. We have reviewed our application form with his case in mind.",
  date: "2026-11-16",
  authors: ["Aneesh Mazumder", "Krishna Rajagopal"],
  cover: "vivekananda",
  readingMinutes: 2,
  body: [
    {
      type: "p",
      text: "Swami Vivekananda left Bombay on 31 May 1893 and crossed the Pacific by way of East Asia. He reached Chicago by train from Vancouver on 30 July. He was thirty, and he had come for the Parliament of the World's Religions, which would open on 11 September.",
    },
    {
      type: "p",
      text: "In Chicago he learned that the Parliament accepted as delegates only people with credentials from a recognized organization. He had none. He was also six weeks early and short of money, so he went east to Massachusetts.",
    },
    {
      type: "p",
      text: "At a village near Boston he met John Henry Wright, professor of Greek at Harvard. Wright urged him to go to the Parliament and took the arrangements on himself. Vivekananda described this in a letter to a friend in India that November.",
    },
    {
      type: "quote",
      text: "As I was not acquainted with anybody, the Professor undertook to arrange everything for me, and eventually I came back to Chicago.",
      cite: "Swami Vivekananda, letter to Alasinga Perumal, Chicago, 2 November 1893. The Complete Works of Swami Vivekananda, volume 5.",
    },
    {
      type: "p",
      text: "The Parliament opened on 11 September in the Art Palace, the building that is now the Art Institute of Chicago. In the same letter he put the audience at six or seven thousand. The other delegates introduced that morning had prepared speeches. Vivekananda had none. He wrote that he had never spoken in public in his life, and he was too nervous to speak until the afternoon. John Henry Barrows, who chaired the Parliament, introduced him, and he made a short speech.",
    },
    {
      type: "p",
      text: "He addressed the hall as Sisters and Brothers of America. By his own account two minutes of applause followed before he could go on to his next sentence. Later in the address he quoted a hymn he had repeated since boyhood, in which different streams from different sources all mingle their water in the sea.",
    },
    {
      type: "quote",
      text: "It fills my heart with joy unspeakable to rise in response to the warm and cordial welcome which you have given us.",
      cite: "Swami Vivekananda, Response to Welcome, Parliament of the World's Religions, Chicago, 11 September 1893. The Complete Works of Swami Vivekananda, volume 1.",
    },
    {
      type: "p",
      text: "By his account the newspapers called his speech the hit of the day. His Paper on Hinduism was read at the Parliament on 19 September, and he spoke at the final session on 27 September. He stayed in the United States for two more years and lectured in many of its cities.",
    },
    {
      type: "p",
      text: "Bach Square asks for no credentials. Our application form has no field for a warm introduction, and the deck URL is optional. The form takes about twelve minutes and asks nothing about public speaking. We have never declined a team for arriving early, and an early application is reviewed early.",
    },
    {
      type: "p",
      text: "Professor Wright's part also fits our structure. Scouts in Beta Lambda Tau introduce founding teams we have not met, and an introduction that reaches a partner meeting earns one bacon, lettuce and tomato sandwich. Wright's introduction predates the program by 133 years. We have reviewed it under the current terms, and it qualifies.",
    },
    {
      type: "p",
      text: "Bach Square is in Cambridge, Massachusetts, a short walk from where Wright taught.",
    },
  ],
};

const veracini: Post = {
  slug: "the-soloist",
  kind: "note",
  title: "The soloist",
  dek: "Francesco Maria Veracini, a contemporary of Bach, was regarded as the greatest violinist in Europe. We have reviewed his file under our rules.",
  date: "2026-10-26",
  authors: ["Aneesh Mazumder", "Krishna Rajagopal"],
  cover: "veracini",
  readingMinutes: 2,
  body: [
    {
      type: "p",
      text: "Francesco Maria Veracini was born in Florence on 1 February 1690, five years after Bach. His only teacher in his youth was his uncle, Antonio Veracini. When he reached London in 1714, according to the historian Charles Burney, he was regarded as the greatest violinist in Europe.",
    },
    {
      type: "p",
      text: "Burney records what his playing did to Giuseppe Tartini, who heard him in Venice. Tartini had never heard a great player before and had not thought the bow capable of such variety. He left Venice the next day for Ancona, to study the use of the bow in quiet.",
    },
    {
      type: "p",
      text: "Veracini entered the service of the King of Poland at Dresden in 1717. He returned to London in 1733 and wrote operas there, including Adriano in Siria, first performed in 1735. Burney heard him lead the band at Hickford's room in 1745 and wrote that he had never heard playing so bold and masterly.",
    },
    {
      type: "p",
      text: "Burney also tells a story from the Festa della Croce at Lucca, held each year on 14 September. Veracini had entered his name for a solo concerto, and when he went to take the principal place he found Padre Girolamo Laurenti of Bologna already in it. He took the lowest place in the orchestra and did not play a note during Laurenti's concerto. Afterwards he played a solo at the bottom of the choir, and at each close, Burney writes, he turned to Laurenti and announced that this was the way to play the first fiddle.",
    },
    {
      type: "p",
      text: "Phi Beta Jeta admits teams of two or more founders, and the application form rejects a single name. We have never funded a soloist. On the Lucca evidence Veracini preferred to play alone, and he preferred to play first. Burney then gives his verdict on Veracini as a composer.",
    },
    {
      type: "quote",
      text: "As a composer he had certainly a great share of whim and caprice, but he built his freaks on a good foundation, being an excellent contrapuntist.",
      cite: "Charles Burney, A General History of Music, volume 3, 1789.",
    },
    {
      type: "p",
      text: "His sonatas of 1721, published in Dresden as his Opus 1, include fugues that open with three voices in the manner of Corelli. Late in life he wrote a treatise, Il trionfo della pratica musicale, and its title names counterpoint.",
    },
    {
      type: "p",
      text: "The sonatas are written for violin and bass, so each performance needs a second player. We considered whether the bass player could count as a cofounder. Krishna Rajagopal, who checks the counterpoint, approved the fugues and the bass line. Aneesh Mazumder noted that the bass player is not named on the title page. The application is declined, with a note on file.",
    },
    {
      type: "p",
      text: "Soon after the concert of 1745, Burney adds, Veracini was shipwrecked and lost his two famous Stainer violins, which were thought to have been the best in the world. He called one St Peter and the other St Paul. Both were on the same ship, and we have recorded this in the file as a concentration of risk.",
    },
    {
      type: "p",
      text: "Veracini returned to Florence, where he died in 1768. His sonatas are still played, with a second player at the keyboard. A scout in Beta Lambda Tau who knows a violinist with a cofounder may introduce the team in the usual way.",
    },
  ],
};

const seneca: Post = {
  slug: "life-is-long-enough",
  kind: "note",
  title: "Life is long enough",
  dek: "Seneca on the use of time, and why Bach Square keeps no fund clock.",
  date: "2026-10-05",
  authors: ["Aneesh Mazumder", "Krishna Rajagopal"],
  cover: "seneca",
  readingMinutes: 2,
  body: [
    {
      type: "p",
      text: "In the first century AD the Roman philosopher Seneca wrote a short treatise, known in English as On the Shortness of Life, for his friend Paulinus. Paulinus managed the grain supply of Rome. In the eighteenth chapter Seneca tells him that it is better to understand his own mind than the corn-market.",
    },
    {
      type: "p",
      text: "The treatise opens with a common complaint, that life is too short for the work people hope to do. In the second chapter Seneca answered it in one sentence.",
    },
    {
      type: "quote",
      text: "Life is long enough, if you know how to use it.",
      cite: "Seneca, Of the Shortness of Life, chapter II. Translated by Aubrey Stewart, 1889.",
    },
    {
      type: "p",
      text: "A venture fund works to a fixed term. It invests its capital over its first few years and is expected to return it inside ten, so its partners choose companies that can be sold before the fund closes. Extensions are granted a year or two at a time. A company that needs longer is declined, or it is sold early to meet the date.",
    },
    {
      type: "p",
      text: "Seneca knew people who planned their lives this way. In the third chapter he quotes a man who means to rest after his fiftieth year and leave public office at sixty, and he asks what guarantee the man has that he will live that long. Seneca's word for such people is usually translated as busy, meaning that their time goes to other people's schedules. A fund with a ten-year clock is busy in this sense. Its partners spend the final years of every fund arranging exits for companies that were not ready to leave.",
    },
    {
      type: "p",
      text: "Bach Square has no fund clock and has set no date by which a position must be sold. For Bach the market took 79 years to catch up, from his death in Leipzig in 1750 to the St Matthew Passion in Berlin in 1829, and our check is sized for a hold of that length. We review a $1,685 position on a $1,128,000 cap once a year and leave it where it is.",
    },
    {
      type: "p",
      text: "In the ninth chapter Seneca warns that waiting loses today while it depends on tomorrow.",
    },
    {
      type: "quote",
      text: "You dispose of that which is in the hand of Fortune, and you let go that which is in your own.",
      cite: "Seneca, Of the Shortness of Life, chapter IX. Translated by Aubrey Stewart, 1889.",
    },
    {
      type: "p",
      text: "An exit date is a plan for what lies in the hand of Fortune, since the market sets the date on which a company is heard. The founders decide what the company builds this year, and that is what we fund.",
    },
    {
      type: "p",
      text: "We do not ask about exits at the first partner meeting. That meeting is for the work and for the sandwich, which is peanut butter and jelly, with crusts at the discretion of the fellow. The fellowship term is twelve months, renewable at the partners' discretion, and we expect to renew it often.",
    },
    {
      type: "p",
      text: "Seneca wrote his advice for a man responsible for the grain of Rome. We follow it on a budget of one sandwich per fellow team.",
    },
  ],
};

// Essay first, then the notes, newest first.
export const posts: Post[] = [essay, shankara, vivekananda, veracini, seneca];
