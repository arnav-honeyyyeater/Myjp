(() => {
  const marugoto = "https://a1.marugotoweb.jp/en/";
  const irodori = "https://www.irodori.jpf.go.jp/";
  const hiragana = marugoto + "hiragana.php";
  const hDrill = marugoto + "hiragana_drill.php";
  const katakana = marugoto + "katakana.php";
  const kDrill = marugoto + "katakana_drill.php";
  const library = irodori + "en/starter/pdf.html";
  const readers =
    "https://tadoku.org/japanese/en/free-books-en/?level%5B%5D=l-start&level%5B%5D=l0";
  const deck = "/assets/kotoba-starter.apkg";
  const lessonNumber = (number) => String(number).padStart(2, "0");
  const audio = (number) =>
    irodori + "en/starter/audio/lesson" + lessonNumber(number) + ".html";
  const workbook = (number) =>
    irodori + "assets/data/starter/pdf/X_L" + lessonNumber(number) + ".pdf";
  const task = (title, detail, resource, url) => ({
    title,
    detail,
    resource,
    url,
  });
  const listen = (number, title, detail) =>
    task(title, detail, "Irodori audio · " + number, audio(number));
  const read = (number, title, detail) =>
    task(title, detail, "Irodori workbook · " + number, workbook(number));
  const cards = (title, detail) =>
    task(title, detail, "Kotoba starter deck", deck);
  const hira = (title, detail) =>
    task(title, detail, "Hiragana chart", hiragana);
  const kata = (title, detail) =>
    task(title, detail, "Katakana chart", katakana);

  const stages = [
    {
      id: "hiragana",
      title: "Hiragana foundations",
      jp: "ひらがな",
      description:
        "Start with the five vowels, then match each new row of hiragana to its sound.",
      outcome:
        "Read the 46 basic hiragana in a mixed order and sound out a short word like いぬ (dog).",
      tasks: [
        hira(
          "Read your first five hiragana",
          "Say あ・い・う・え・お (a, i, u, e, o). Cover the roman letters, mix the order, and try again.",
        ),
        hira(
          "Listen to the vowel sounds",
          "Play each vowel on the chart. Echo the recording, giving each sound one short beat.",
        ),
        cards(
          "Review your first flashcards",
          "Import the starter deck into Anki and open 01 Hiragana. Say each of the first five sounds before revealing it.",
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
            "Hiragana drill",
            hDrill,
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
            "Katakana drill",
            kDrill,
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
      tasks: [
        listen(
          1,
          "Echo a greeting",
          "Play a greeting, pause, and echo it. Choose one you would use when meeting someone this morning.",
        ),
        read(
          3,
          "Introduce yourself by name",
          "Practice はじめまして。［name］です。 Say both parts with your own name, then try without looking.",
        ),
        listen(
          2,
          "Ask for a second listen",
          "Practice もういちど おねがいします (once more, please). Replay a short exchange and ask for a repeat aloud.",
        ),
      ],
      sessions: [
        [
          listen(
            3,
            "Catch the speaker’s name",
            "Listen to an introduction with the workbook closed. Write the name you heard and listen again.",
          ),
          read(
            3,
            "Add where you are from",
            "Use the model ［place］から きました (I came from …). Join it to your name in a short introduction.",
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
          ),
          listen(
            2,
            "Ask for slower speech",
            "Echo ゆっくり おねがいします (slowly, please). Listen for the small っ before く.",
          ),
          read(
            3,
            "Record a short introduction",
            "Say a greeting, your name, and where you live. Listen back once and try a smoother second take.",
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
      tasks: [
        listen(
          5,
          "Listen for food preferences",
          "Play a dialogue and listen for すき (like). Write down one food the speaker mentions.",
        ),
        read(
          5,
          "Say what you like",
          "Try うどんが すきです (I like udon). Replace うどん with a food you eat and say the new sentence.",
        ),
        read(
          9,
          "Tell someone your wake-up time",
          "Try しちじに おきます (I get up at seven). Substitute your own time and repeat it aloud.",
        ),
      ],
      sessions: [
        [
          listen(
            9,
            "Listen for a time",
            "Play a short exchange from lesson 9. Listen for じ (o’clock) and check the hour against the transcript.",
          ),
          read(
            9,
            "Read time on a schedule",
            "Find 時 (じ, hour) and 半 (はん, half). Read ７時半 as しちじはん, then make another time.",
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
          ),
          listen(
            11,
            "Hear a hobby word",
            "Listen for a hobby you recognize in lesson 11. Replay just the phrase that contains it.",
          ),
          task(
            "Read a picture-led story",
            "Pick a Level Start book. Use the pictures to follow the story and read a familiar word aloud.",
            "Tadoku readers",
            readers,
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
      tasks: [
        listen(
          6,
          "Listen to a café order",
          "Play a short order. Listen for the item, then replay and echo just the customer’s turn.",
        ),
        read(
          6,
          "Order one item",
          "Try これを ひとつ ください (one of these, please). Point at an item and practice the order twice.",
        ),
        read(
          16,
          "Ask the price",
          "Say これは いくらですか (How much is this?). Find a price in the lesson and read the yen amount.",
        ),
      ],
      sessions: [
        [
          listen(
            13,
            "Listen for a destination",
            "Play a transport exchange. Listen for the place name and whether the bus or train goes there.",
          ),
          read(
            14,
            "Ask where the station is",
            "Practice えきは どこですか (Where is the station?). Substitute トイレ to ask for the restroom.",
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
          ),
          listen(
            6,
            "Change a café order",
            "Repeat one customer’s request. Change the item to コーヒー and keep the rest of the sentence.",
          ),
          read(
            15,
            "Find an item in a shop",
            "Ask ［item］は ありますか (Do you have …?). Use でんち (batteries) and then one item of your choice.",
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
      tasks: [
        task(
          "Read a whole short story",
          "Choose a Level Start or Level 0 reader. Follow the pictures to the end, then retell the gist in your own words.",
          "Tadoku readers",
          readers,
        ),
        listen(
          12,
          "Listen for an invitation",
          "Choose an invitation in lesson 12. Listen for the activity, then repeat the invitation after the speaker.",
        ),
        read(
          12,
          "Build a two-person exchange",
          "Invite someone with コーヒーを のみませんか (Would you like to have coffee?). Answer いいですね (Sounds good), then swap roles.",
        ),
      ],
      sessions: [
        [
          listen(
            17,
            "Catch a past activity",
            "Listen for a verb ending in ました. Use the lesson pictures to work out what the speaker did.",
          ),
          read(
            17,
            "Talk about yesterday",
            "Say きのう、えいがを みました (I watched a film yesterday). Change the activity to something you really did.",
          ),
          task(
            "Reread a favorite story",
            "Reopen a familiar Level 0 book. Read one page aloud and describe one picture with a word you know.",
            "Tadoku readers",
            readers,
          ),
        ],
        [
          read(
            18,
            "Name something you want to do",
            "Use にほんに いきたいです (I want to go to Japan). Change the destination and ask a friend where they want to go.",
          ),
          listen(
            12,
            "Practice taking turns",
            "Listen once to an invitation. On the second pass, pause before the response and fill the silence yourself.",
          ),
          task(
            "Try a real-life rehearsal",
            "Pick a Starter topic. Record a four-turn café, travel, or first-meeting exchange. Replay it and choose one phrase to practice tomorrow.",
            "Irodori Starter",
            library,
          ),
        ],
      ],
    },
  ];

  window.COURSE = {
    stages,
    resources: [
      {
        name: "Marugoto+ Hiragana",
        category: "Kana",
        description:
          "Read each symbol and tap the speaker beside it to hear its sound. Start with あ・い・う・え・お.",
        url: hiragana,
      },
      {
        name: "Marugoto+ Katakana",
        category: "Kana",
        description:
          "Match katakana to familiar sounds, then try the listening drill from the chart.",
        url: katakana,
      },
      {
        name: "Irodori Starter",
        category: "Lessons",
        description:
          "Choose an A1 lesson for a real situation. Open its PDF for exercises and MP3 Play for the dialogue.",
        url: library,
      },
      {
        name: "Irodori audio",
        category: "Listening",
        description:
          "Begin with lesson 1. Listen to a greeting, pause the recording, and say it back.",
        url: audio(1),
      },
      {
        name: "Tadoku free books",
        category: "Reading",
        description:
          "Browse Level Start and Level 0 picture books. Open a short one and let the pictures carry the story.",
        url: readers,
      },
      {
        name: "Anki",
        category: "Flashcards",
        description:
          "Get Anki for your device. Import the Kotoba starter deck and begin with the hiragana cards.",
        url: "https://apps.ankiweb.net/",
      },
    ],
    deckCount: 160,
    deckGuide:
      "In Anki, import the .apkg file. Open 01 Hiragana and start with five new cards. Say each answer before flipping, then choose Again if you missed it. Review due cards before moving to the next section.",
  };
})();
