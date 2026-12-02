(() => {
  const marugoto = "https://a1.marugotoweb.jp/en/";
  const irodori = "https://www.irodori.jpf.go.jp/";
  const tadoku = "https://tadoku.org/japanese/";
  const starterPDFs = irodori + "assets/data/starter/pdf/";
  const lessonNumber = (number) => String(number).padStart(2, "0");
  const link = (label, url, shortLabel = label) => ({ label, url, shortLabel });
  const sources = {
    hiragana: link("Marugoto+ hiragana chart", marugoto + "hiragana.php", "Chart"),
    hiraganaDrill: link("Marugoto+ hiragana drill", marugoto + "hiragana_drill.php", "Drill"),
    katakana: link("Marugoto+ katakana chart", marugoto + "katakana.php", "Chart"),
    katakanaDrill: link("Marugoto+ katakana drill", marugoto + "katakana_drill.php", "Drill"),
    starter: link("Official Irodori Starter index", irodori + "en/starter/pdf.html"),
    lessonIndex: link("Browse Irodori Starter lessons", "#resources/lessons", "Lessons"),
    answers: link("Irodori Starter answer key (PDF)", starterPDFs + "X_answer.pdf"),
    vocabulary: link("Irodori Starter word list (PDF)", irodori + "assets/data/wordlist_X.pdf"),
    vocabularyAudio: link("Vocabulary audio for lessons 1–6", irodori + "en/wordlists/audio/starter_01.html"),
    grammar: link("Irodori Starter grammar worksheets (PDF)", irodori + "assets/data/resources/Grammar_Worksheets_X.pdf"),
    grammarAnswers: link("Grammar worksheet answers (PDF)", irodori + "assets/data/resources/Grammar_Worksheets_Answer.pdf"),
    elementary: link("Irodori Elementary 1 lessons", irodori + "en/elementary01/pdf.html"),
    readers: link("Tadoku Level Start and Level 0 books", tadoku + "en/free-books-en/?level%5B%5D=l-start&level%5B%5D=l0", "Books"),
    firstReader: link("Tadoku · The Dog and the Meat", tadoku + "book/40182/#bd-look-inside", "Story"),
    readingGuide: link("Tadoku’s beginner reading guide", tadoku + "en/what-is-tadoku-en/"),
    deckGuide: link("Kotoba Anki deck guide", "#deck", "Deck"),
    deckDownload: link("Download Anki deck (.apkg)", "/assets/kotoba-starter.apkg", "Download"),
    anki: link("Anki downloads by device", "https://apps.ankiweb.net/#downloads"),
    ankiImport: link("Anki’s packaged deck guide", "https://docs.ankiweb.net/manual/importing/packaged-decks"),
  };

  const lessonTopics = [
    ["Getting started", [
      ["Greetings", "Greet someone at different times of day."],
      ["Asking for help", "Say when you don’t understand and ask for a repeat."],
    ]],
    ["Introducing yourself", [
      ["Names and introductions", "Say your name and where you’re from."],
      ["Where you live", "Talk about your home or the people you live with."],
    ]],
    ["Food and drink", [
      ["Favorite foods", "Say what you like and ask about someone’s preferences."],
      ["Ordering at a café", "Order something and say how many you want."],
    ]],
    ["Homes and workplaces", [
      ["Talking about a home", "Describe rooms and count how many there are."],
      ["Locating people and things", "Ask where someone or something is."],
    ]],
    ["Daily routines", [
      ["Times and schedules", "Say when an activity starts and ends."],
      ["Requests at work", "Ask to borrow something and respond to a request."],
    ]],
    ["Hobbies and plans", [
      ["Talking about hobbies", "Ask what someone enjoys doing."],
      ["Making invitations", "Invite someone out and respond to an invitation."],
    ]],
    ["Getting around", [
      ["Public transport", "Ask whether a bus or train goes to your destination."],
      ["Finding your way", "Ask where a place is and follow simple directions."],
    ]],
    ["Shopping", [
      ["Finding an item", "Ask whether a shop has what you need."],
      ["Prices and purchases", "Ask how much something costs and buy it."],
    ]],
    ["Days off", [
      ["Talking about the past", "Say what you did on a day off."],
      ["Things you’d like to do", "Say where you want to go or what you want to try."],
    ]],
  ];
  const lessons = lessonTopics.flatMap(([topic, entries], index) =>
    entries.map(([title, detail], offset) => {
      const number = index * 2 + offset + 1;
      const id = lessonNumber(number);
      return {
        number, topic, title, detail,
        audio: link(`Irodori lesson ${number} audio`, irodori + `en/starter/audio/lesson${id}.html`, "Audio"),
        pdf: link(`Irodori lesson ${number} PDF`, starterPDFs + `X_L${id}.pdf`, "PDF"),
      };
    }),
  );

  const task = (title, detail, kind, source, companion) =>
    ({ title, detail, kind, source, companion });
  const lessonPage = (number, page, label = "PDF") =>
    link(
      `Irodori lesson ${number} ${label} · p. ${page}`,
      lessons[number - 1].pdf.url + "#page=" + page,
      "PDF",
    );
  const trackLink = (number, clip) => {
    const id = lessonNumber(number);
    const [trackNumber, suffix] = clip.split("_");
    const track = id + "-" + trackNumber;
    const file = encodeURIComponent(`X_[${track}]_${suffix}.mp3`);
    return link("Play Irodori track " + track, irodori + `assets/data/starter/audio/${id}/${file}`, "Audio");
  };
  const listen = (number, title, detail, clip, transcriptPage) =>
    task(title, detail, "audio", trackLink(number, clip), lessonPage(number, transcriptPage, "transcript (PDF)"));
  const read = (number, title, detail, page) =>
    task(title, detail, "lesson", lessonPage(number, page), lessons[number - 1].audio);
  const cards = (title, detail) =>
    task(title, detail, "deck", sources.deckGuide);
  const hira = (title, detail) =>
    task(title, detail, "hiragana", sources.hiragana, sources.hiraganaDrill);
  const kata = (title, detail) =>
    task(title, detail, "katakana", sources.katakana, sources.katakanaDrill);

  const stages = [
    {
      id: "hiragana",
      title: "Hiragana foundations",
      jp: "ひらがな",
      description:
        "Start with the five vowels, then match each new row of hiragana to its sound.",
      outcome:
        "Read the 46 basic hiragana in a mixed order and sound out a short word like いぬ (dog).",
      example: ["あ・い・う・え・お", "a · i · u · e · o", "The five vowel sounds"],
      notes: [
        "Hiragana and katakana represent sounds. Kanji often carry meaning. Start by matching hiragana shapes to sounds.",
        "Each basic kana takes one beat. Read ねこ as ね・こ (ne-ko).",
        "Learn a row at a time, then mix it with older rows. Try saying each sound before checking the chart.",
      ],
      selfCheck: ["Read え・う・あ・お・い in order, then read いぬ.", "e · u · a · o · i. いぬ is inu (dog)."],
      tasks: [
        hira(
          "Read your first five hiragana",
          "Say あ・い・う・え・お (a, i, u, e, o). Cover the roman letters, mix the order, and try again.",
        ),
        task(
          "Listen to the vowel sounds",
          "Play each vowel on the chart. Echo the recording, giving each sound one short beat.",
          "audio",
          sources.hiragana,
        ),
        task(
          "Review your first flashcards",
          "Import the starter deck into Anki and open 01 Hiragana. Say each of the first five sounds before revealing it.",
          "deck",
          sources.deckGuide,
          sources.deckDownload,
        ),
      ],
      sessions: [
        [
          hira(
            "Learn the next kana row",
            "Start with か・き・く・け・こ. On later days, move to the next unfamiliar row on the chart.",
          ),
          hira(
            "Trace, cover, and recall",
            "Choose three symbols from your row. Trace each shape on paper, then write the symbol once from memory.",
          ),
          cards(
            "Review the sounds you mix up",
            "Open 01 Hiragana in Anki. Finish the cards due today before adding another row.",
          ),
        ],
        [
          task(
            "Match sounds to symbols",
            "Listen to one group in the hiragana drill. Check your answers and replay two sounds you missed.",
            "hiragana",
            sources.hiraganaDrill,
            sources.hiragana,
          ),
          hira(
            "Read two tiny words",
            "Read いぬ (dog) and ねこ (cat). Tap once for each kana, then write one word without looking.",
          ),
          cards(
            "Mix yesterday’s kana",
            "Look at a due card, say its sound, and write the matching shape in the air. Repeat with your next few cards.",
          ),
        ],
      ],
    },
    {
      id: "katakana",
      title: "Katakana in the wild",
      jp: "カタカナ",
      description:
        "Meet the second sound script through café menus, signs, and familiar loanwords.",
      outcome:
        "Read the basic katakana, recognize ー as a long vowel, and sound out コーヒー (coffee).",
      example: ["コーヒー", "kōhī", "Coffee"],
      notes: [
        "Katakana often appears in loanwords and foreign names. ア and あ both represent the sound a.",
        "The mark ー extends the previous vowel by one beat. Count コ・ー・ヒ・ー for coffee.",
        "Small ッ adds a beat before the next consonant, as in カップ (cup). Small ャ combines with the kana before it, as in キャ (kya).",
      ],
      selfCheck: ["Read ケーキ. Which vowel do you hold, and how many beats are in the word?", "Hold the e in ケ. ケ・ー・キ (kēki, cake) has three beats."],
      tasks: [
        kata(
          "Match two sets of vowels",
          "Read ア・イ・ウ・エ・オ. Pair each katakana with the hiragana you already know and listen once.",
        ),
        kata(
          "Read a café order",
          "Sound out コーヒー (coffee) and ケーキ (cake). Give each ー one extra beat of vowel sound.",
        ),
        cards(
          "Try the katakana cards",
          "Open 02 Katakana. Start with five cards and give the sound before you flip each one.",
        ),
      ],
      sessions: [
        [
          kata(
            "Build the next katakana row",
            "Pick the first unfamiliar row. Read each symbol aloud, cover it, then sketch it from memory.",
          ),
          task(
            "Hear the difference",
            "Try one set of the audio drill. Trace シ and ツ using the chart if you mix them up.",
            "katakana",
            sources.katakanaDrill,
            sources.katakana,
          ),
          kata(
            "Read a short shopping list",
            "Read バナナ (banana), パン (bread), and ミルク (milk). Find the marks that change ハ to バ or パ.",
          ),
        ],
        [
          kata(
            "Find small and full-size kana",
            "Compare キヤ (ki-ya) and キャ (kya). The small ャ combines with キ to make one beat.",
          ),
          kata(
            "Hear a doubled consonant",
            "Read カップ (cup) and バッグ (bag). Keep one beat for small ッ before the next consonant.",
          ),
          cards(
            "Review sound patterns",
            "Open 03 Sound patterns. Try three cards on long vowels, doubled consonants, or small kana.",
          ),
        ],
      ],
    },
    {
      id: "introductions",
      title: "First introductions",
      jp: "あいさつ",
      description:
        "Greet a new person, give your name, and ask someone to repeat what they said.",
      outcome:
        "Introduce yourself by name and use もういちど おねがいします to ask for a repeat.",
      example: ["はじめまして。ミナです。", "Hajimemashite. Mina desu.", "Nice to meet you. I’m Mina."],
      notes: [
        "Use はじめまして when you meet someone for the first time. Put your name before です.",
        "Use ［place］から きました to say where you’re from and ［place］に すんでいます to say where you live.",
        "If you miss a name, ask もういちど おねがいします (once more, please).",
      ],
      selfCheck: ["Introduce yourself using your own name, then ask to hear the other person’s name again.", "Try はじめまして。［name］です。 Then say もういちど おねがいします。"],
      tasks: [
        listen(
          1,
          "Echo a greeting",
          "Listen to two people greet each other in the morning. Pause after おはようございます and echo it aloud.",
          "03_kiku2",
          11,
        ),
        read(
          3,
          "Introduce yourself by name",
          "Practice はじめまして。［name］です。 Say both parts with your own name, then try without looking.",
          3,
        ),
        listen(
          2,
          "Ask for a second listen",
          "Listen for もういちど おねがいします (once more, please). Pause before the speaker asks and try the phrase yourself.",
          "03_kiku3",
          11,
        ),
      ],
      sessions: [
        [
          listen(
            3,
            "Catch the speaker’s name",
            "Listen to an introduction with the workbook closed. Write the name you heard and listen again.",
            "02_kiku2",
            12,
          ),
          read(
            3,
            "Add where you are from",
            "Use the model ［place］から きました (I came from …). Join it to your name in a short introduction.",
            3,
          ),
          cards(
            "Recall three greetings",
            "Study the greetings in 04 Everyday words. Imagine saying each one to someone you have just met.",
          ),
        ],
        [
          read(
            4,
            "Say where you live",
            "Use ［place］に すんでいます (I live in …). Replace the example place with your own.",
            9,
          ),
          listen(
            2,
            "Ask for slower speech",
            "Listen for ゆっくり (slowly). Then practice the shorter request ゆっくり おねがいします and give the small っ its own beat.",
            "02_kiku2",
            11,
          ),
          read(
            4,
            "Record a short introduction",
            "Say a greeting, your name, and where you live. Listen back once and try a smoother second take.",
            9,
          ),
        ],
      ],
    },
    {
      id: "daily-life",
      title: "Everyday sentences",
      jp: "毎日のこと",
      description:
        "Talk about food you like and what time you do things. Start recognizing words in kanji.",
      outcome:
        "Say one food you like and one activity with a time using a short polite sentence.",
      example: ["しちじに おきます。", "Shichiji ni okimasu.", "I get up at seven."],
      notes: [
        "For a preference, use ［food］が すきです. Add か to ask a question, as in なにが すきですか (What do you like?).",
        "Put に after an exact clock time. しちじはん means half past seven.",
        "Learn kanji in words you can say. Read 水 as みず (water) and 七時 as しちじ (seven o’clock).",
      ],
      selfCheck: ["Say that you like fish and get up at six.", "さかなが すきです。 ろくじに おきます。"],
      tasks: [
        listen(
          5,
          "Listen for food preferences",
          "Listen for すき (like). Write down one food the speaker mentions, then check the transcript.",
          "01_kiku1",
          19,
        ),
        read(
          5,
          "Say what you like",
          "Try うどんが すきです (I like udon). Replace うどん with a food you eat and say the new sentence.",
          3,
        ),
        read(
          9,
          "Tell someone your wake-up time",
          "Try しちじに おきます (I get up at seven). Substitute your own time and repeat it aloud.",
          4,
        ),
      ],
      sessions: [
        [
          listen(
            9,
            "Listen for a time",
            "Listen for the speaker’s wake-up time and bedtime. Check both times against the transcript, then replay the answers.",
            "03_kiku1",
            12,
          ),
          read(
            9,
            "Read time on a schedule",
            "Find 時 (じ, hour) and 半 (はん, half). Read ７時半 as しちじはん, then make another time.",
            2,
          ),
          cards(
            "Recognize an everyday word",
            "Study three word cards. Cover the reading after flipping and try the kanji again, for example 水 (みず, water).",
          ),
        ],
        [
          read(
            5,
            "Ask about a favorite food",
            "Ask なにが すきですか (What do you like?). Answer with a food and the pattern が すきです.",
            7,
          ),
          listen(
            11,
            "Hear a hobby word",
            "Listen for the activity the speaker enjoys. Check the transcript, then replay the phrase and echo it.",
            "02_kiku2",
            15,
          ),
          task(
            "Read a picture-led story",
            "Open The Dog and the Meat. Follow the pictures through the first few pages and read a familiar word aloud.",
            "reading",
            sources.firstReader,
            sources.readingGuide,
          ),
        ],
      ],
    },
    {
      id: "out-and-about",
      title: "Out and about",
      jp: "まちで",
      description:
        "Use numbers, signs, and short questions to order a drink and find your way around.",
      outcome: "Order one item, ask its price, and ask where the station is.",
      example: ["すみません。これを ひとつ ください。", "Sumimasen. Kore o hitotsu kudasai.", "Excuse me. One of these, please."],
      notes: [
        "すみません gets someone’s attention politely. Point and use これを ひとつ ください to order one item.",
        "Use これは いくらですか for a price. Read 100円 as ひゃくえん and 1000円 as せんえん.",
        "Replace the place in えきは どこですか (Where is the station?) with トイレ to ask for the restroom.",
      ],
      selfCheck: ["Ask for two coffees, then ask where the station is.", "コーヒーを ふたつ ください。 えきは どこですか。"],
      tasks: [
        listen(
          6,
          "Listen to a café order",
          "Listen for the drink the customer orders. Replay the first request and say it aloud.",
          "01_kiku1",
          15,
        ),
        read(
          6,
          "Order one item",
          "Try これを ひとつ ください (one of these, please). Point at an item and practice the order twice.",
          12,
        ),
        read(
          16,
          "Ask the price",
          "Say これは いくらですか (How much is this?). Find a price in the lesson and read the yen amount.",
          6,
        ),
      ],
      sessions: [
        [
          listen(
            13,
            "Listen for a destination",
            "Listen for the destination and decide whether the bus goes there. Check the two speakers’ lines in the transcript.",
            "03_kiku1",
            18,
          ),
          read(
            14,
            "Ask where the station is",
            "Practice えきは どこですか (Where is the station?). Substitute トイレ to ask for the restroom.",
            4,
          ),
          cards(
            "Read the signs",
            "Find the word cards for 駅 (station), 入口 (entrance), and 出口 (exit) in 04 Everyday words. Recall the reading and meaning.",
          ),
        ],
        [
          read(
            16,
            "Read three prices",
            "Read 100円, 500円, and 1000円 aloud. Use ひゃくえん, ごひゃくえん, and せんえん to check.",
            2,
          ),
          listen(
            6,
            "Change a café order",
            "Echo the customer’s short request. Then change the item and ask for coffee with コーヒーを ください.",
            "03_kiku3",
            15,
          ),
          read(
            15,
            "Find an item in a shop",
            "Ask ［item］は ありますか (Do you have …?). Use でんち (batteries) and then one item of your choice.",
            8,
          ),
        ],
      ],
    },
    {
      id: "conversation",
      title: "Small conversations",
      jp: "会話",
      description:
        "Connect listening, reading, and speaking in a short exchange you can use outside a lesson.",
      outcome:
        "Open a conversation, ask a question, respond, and close politely with the help of familiar phrases.",
      example: ["いっしょに おちゃを のみませんか？\nいいですね。", "Issho ni ocha o nomimasen ka?\nIi desu ne.", "Would you like to have tea together?\nSounds good."],
      notes: [
        "Use ～ませんか to invite someone. いいですね is one way to accept.",
        "Use a verb ending in ました to talk about something you did, as in きのう、えいがを みました (I watched a film yesterday).",
        "Use ～たいです to say what you want to do. にほんに いきたいです means “I want to go to Japan.”",
      ],
      selfCheck: ["Invite someone for coffee. Say both parts, then try the same exchange with tea.", "コーヒーを のみませんか？ いいですね。 For tea, replace コーヒー with おちゃ."],
      tasks: [
        task(
          "Read a whole short story",
          "Choose a Level Start or Level 0 reader. Follow the pictures to the end, then retell the gist in your own words.",
          "reading",
          sources.readers,
          sources.firstReader,
        ),
        listen(
          12,
          "Listen for an invitation",
          "Listen for the activity and where it will happen. Replay the invitation and say it with the speaker.",
          "14_kiku1",
          15,
        ),
        read(
          12,
          "Build a two-person exchange",
          "Invite someone with コーヒーを のみませんか (Would you like to have coffee?). Answer いいですね (Sounds good), then swap roles.",
          12,
        ),
      ],
      sessions: [
        [
          listen(
            17,
            "Catch a past activity",
            "Listen for a verb ending in ました. Work out what the speaker did, then confirm with the transcript.",
            "01_kiku1",
            16,
          ),
          read(
            17,
            "Talk about yesterday",
            "Say きのう、えいがを みました (I watched a film yesterday). Change the activity to something you really did.",
            3,
          ),
          task(
            "Reread a favorite story",
            "Reopen a familiar Level 0 book. Read one page aloud and describe one picture with a word you know.",
            "reading",
            sources.readers,
            sources.readingGuide,
          ),
        ],
        [
          read(
            18,
            "Name something you want to do",
            "Use にほんに いきたいです (I want to go to Japan). Change the destination and ask a friend where they want to go.",
            6,
          ),
          listen(
            12,
            "Practice taking turns",
            "Listen once to an invitation. On the second pass, pause before the response and fill the silence yourself.",
            "15_kiku2",
            15,
          ),
          task(
            "Try a real-life rehearsal",
            "Pick a Starter topic. Record a four-turn café, travel, or first-meeting exchange. Replay it and choose one phrase to practice tomorrow.",
            "lesson",
            sources.lessonIndex,
          ),
        ],
      ],
    },
  ];

  const resource = (name, category, provider, description, links, keywords = "") =>
    ({ name, category, provider, description, links, keywords });
  const resources = [
    resource("Hiragana", "Kana", "Marugoto+ · Japan Foundation",
      "Hear each sound on the chart. Then listen and choose the matching kana in the drill.",
      [sources.hiragana, sources.hiraganaDrill], "ひらがな pronunciation alphabet vowels"),
    resource("Katakana", "Kana", "Marugoto+ · Japan Foundation",
      "Practice the sounds you’ll meet in menus and loanwords. Use the drill to check similar shapes.",
      [sources.katakana, sources.katakanaDrill], "カタカナ pronunciation alphabet"),
    resource("Irodori Starter (A1)", "Lessons", "Japan Foundation",
      "Use 18 lessons to practice everyday situations, from introductions to transport and shopping.",
      [sources.lessonIndex, sources.starter, sources.answers], "class textbook workbook transcript pdf A1"),
    resource("Tadoku picture books", "Reading", "NPO Tadoku Supporters",
      "Start with a short story. Let the pictures help and keep reading when you meet an unfamiliar word.",
      [sources.firstReader, sources.readers, sources.readingGuide], "graded readers level start level 0 多読"),
    resource("Starter vocabulary", "Vocabulary", "Irodori · Japan Foundation",
      "Find words by lesson. Listen to the recordings and say a few words aloud before reviewing them.",
      [sources.vocabulary, sources.vocabularyAudio], "word list kanji 漢字 単語"),
    resource("Starter grammar practice", "Grammar", "Irodori · Japan Foundation",
      "Practice sentence patterns after a lesson, then check your work against the publisher’s answers.",
      [sources.grammar, sources.grammarAnswers], "particles sentence patterns answer key 文法"),
    resource("First listening practice", "Listening", "Irodori · Japan Foundation",
      "Try a greeting from lesson 1. Listen once for the situation, then replay and echo one phrase.",
      [trackLink(1, "03_kiku2"), lessonPage(1, 11, "transcript (PDF)"), lessons[0].audio], "greetings shadowing pronunciation mp3 音声"),
    resource("Kotoba starter flashcards", "Flashcards", "Kotoba · Anki",
      "Try sample cards, then import the deck and start with five new hiragana cards.",
      [sources.deckGuide, sources.anki], "spaced repetition flashcards anki download"),
    resource("Irodori Elementary 1 (A2)", "Next level", "Japan Foundation",
      "Continue with longer exchanges about work, food, and daily life after the Starter lessons.",
      [sources.elementary], "after starter intermediate a2 follow up"),
  ];

  window.COURSE = {
    stages,
    resources,
    lessons,
    sources,
    deckCount: 160,
  };
})();
