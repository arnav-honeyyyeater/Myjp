"""Regenerate public/assets/kotoba-starter.apkg with Python and genanki==0.13.1."""

from html import escape
from pathlib import Path

import genanki

OUTPUT = Path(__file__).resolve().parents[1] / "public" / "assets" / "kotoba-starter.apkg"
ROOT = "Kotoba Starter"
SECTIONS = ("01 Hiragana", "02 Katakana", "03 Sound patterns", "04 Everyday words")
DESCRIPTIONS = (
    "Begin with the five vowels, then move through the rows at your own pace. "
    "Open the Marugoto chart to hear a recording.",
    "Give the sound of each katakana. Its hiragana partner is on the back.",
    "Read the whole word and listen for long vowels, consonant length, "
    "small kana, or a voicing mark.",
    "Say the Japanese aloud, then give its meaning. An example or usage note is on the back.",
)
HIRAGANA_CHART = "https://a1.marugotoweb.jp/en/hiragana.php"
KATAKANA_CHART = "https://a1.marugotoweb.jp/en/katakana.php"
STARTER_WORD_LIST = "https://www.irodori.jpf.go.jp/assets/data/wordlist_X.pdf"
KANA_ROWS = (
    ("あいうえお", "a i u e o"),
    ("かきくけこ", "ka ki ku ke ko"),
    ("さしすせそ", "sa shi su se so"),
    ("たちつてと", "ta chi tsu te to"),
    ("なにぬねの", "na ni nu ne no"),
    ("はひふへほ", "ha hi fu he ho"),
    ("まみむめも", "ma mi mu me mo"),
    ("やゆよ", "ya yu yo"),
    ("らりるれろ", "ra ri ru re ro"),
    ("わをん", "wa o n"),
)
# Each line contains a word followed by its reading, meaning, and original usage note.
PATTERNS = """かぎ|kagi|key|The two small strokes on き turn ki into gi.
みず|mizu|water|The two marks on す turn su into zu.
パン|pan|bread|The little circle on ハ changes ha to pa. The final ン takes its own beat.
おちゃ|ocha|tea|Small ゃ combines with ち. Clap twice for お・ちゃ.
きゅう|kyū|nine|きゅ is one beat and う extends its vowel for one more beat.
きって|kitte|postage stamp|Give small っ one silent beat before て. Clap three beats in all.
コーヒー|kōhī|coffee|Each long mark adds a beat to the preceding vowel. Count コ・ー・ヒ・ー.
ケーキ|kēki|cake|Hold the first vowel for two beats. The final キ is short."""

WORDS = """おはようございます|おはようございます · ohayō gozaimasu|Good morning (polite).|A morning greeting for a teacher or someone you have just met.
こんにちは|こんにちは · konnichiwa|Hello (during the day).|The final は is pronounced wa in this greeting.
こんばんは|こんばんは · konbanwa|Good evening.|Use it when greeting someone in the evening. The final は sounds like wa.
おやすみなさい|おやすみなさい · oyasuminasai|Good night.|Say this when someone is going to bed.
ありがとうございます|ありがとうございます · arigatō gozaimasu|Thank you (polite).|Use this when someone helps you or hands you something.
すみません|すみません · sumimasen|Excuse me. / I’m sorry.|Say this to get a shop assistant’s attention.
はい|はい · hai|Yes. / I hear you.|It can also signal that you are listening.
いいえ|いいえ · iie|No.|The first vowel is long. Say い・い・え.
はじめまして|はじめまして · hajimemashite|Nice to meet you.|An opening when you meet someone for the first time.
よろしくお願いします|よろしくおねがいします · yoroshiku onegaishimasu|Pleased to meet you. / I look forward to working with you.|Often closes a first introduction. Its English meaning depends on the situation.
もういちどお願いします|もういちどおねがいします · mō ichido onegaishimasu|Once more, please.|Ask for another repetition after you miss a phrase.
ゆっくりお願いします|ゆっくりおねがいします · yukkuri onegaishimasu|Slowly, please.|Ask someone to slow down. Allow a short pause at the small っ.
わかりません|わかりません · wakarimasen|I don’t understand. / I don’t know.|Follow it with a request to repeat something.
私|わたし · watashi|I / me|わたしは ミナです means “I’m Mina.” The topic particle は sounds like wa.
名前|なまえ · namae|name|おなまえ adds a polite prefix when asking someone’s name.
日本|にほん · Nihon|Japan|This word is also read にっぽん (Nippon).
日本語|にほんご · nihongo|the Japanese language|にほんごを べんきょうします means “I study Japanese.”
先生|せんせい · sensei|teacher|Use it as a title for a teacher, including after their family name.
学生|がくせい · gakusei|student|がくせいです means “I’m a student” when introducing yourself.
友だち|ともだち · tomodachi|friend|ともだちと means “with a friend.”
水|みず · mizu|water|おみずを ください means “Water, please.”
お茶|おちゃ · ocha|tea|おちゃを のみます means “I drink tea.”
ごはん|ごはん · gohan|cooked rice / a meal|あさごはん means “breakfast,” literally the morning meal.
魚|さかな · sakana|fish|さかなが すきです means “I like fish.”
肉|にく · niku|meat|にくを たべます means “I eat meat.”
野菜|やさい · yasai|vegetables|やさいを かいます means “I buy vegetables.”
りんご|りんご · ringo|apple|りんごを ひとつ ください means “One apple, please.”
牛乳|ぎゅうにゅう · gyūnyū|milk|Take two beats each for ぎゅう and にゅう.
うどん|うどん · udon|udon noodles|うどんが すきです means “I like udon.”
これ|これ · kore|this thing (near me)|これは いくらですか means “How much is this?”
ください|ください · kudasai|please give me …|With a noun, use ［item］を ください when requesting it.
いくら|いくら · ikura|how much (in price)|いくらですか asks the price.
円|えん · en|yen|１００えん is ひゃくえん, “one hundred yen.”
一つ|ひとつ · hitotsu|one item|Use this general counter when ordering one item.
二つ|ふたつ · futatsu|two items|コーヒーを ふたつ ください means “Two coffees, please.”
三つ|みっつ · mittsu|three items|Give the small っ a beat before つ.
今日|きょう · kyō|today|きょうは やすみです means “Today is a day off.”
明日|あした · ashita|tomorrow|あした いきます means “I’ll go tomorrow.”
昨日|きのう · kinō|yesterday|きのう いきました means “I went yesterday.”
朝|あさ · asa|morning|あさ、みずを のみます means “I drink water in the morning.”
昼|ひる · hiru|noon / daytime|ひるごはん is lunch.
夜|よる · yoru|night / evening|よる、ほんを よみます means “I read a book at night.”
何時|なんじ · nanji|what time|いま なんじですか means “What time is it now?”
七時|しちじ · shichiji|seven o’clock|しちじに おきます means “I get up at seven.”
半|はん · han|half|しちじはん is half past seven.
駅|えき · eki|train station|えきは どこですか means “Where is the station?”
入口|いりぐち · iriguchi|entrance|Look for this word on a sign at a shop or station.
出口|でぐち · deguchi|exit|ひがしぐち is an east exit or east entrance.
トイレ|トイレ · toire|restroom / toilet|トイレは どこですか means “Where is the restroom?”
どこ|どこ · doko|where|どこですか asks where something is.
右|みぎ · migi|right (direction)|みぎに まがります means “I turn right.”
左|ひだり · hidari|left (direction)|ひだりに まがります means “I turn left.”
電車|でんしゃ · densha|train (electric train)|でんしゃで いきます means “I go by train.”
バス|バス · basu|bus|バスてい is a bus stop.
行きます|いきます · ikimasu|go / will go (polite)|えきに いきます means “I go to the station.”
食べます|たべます · tabemasu|eat / will eat (polite)|パンを たべます means “I eat bread.”
飲みます|のみます · nomimasu|drink / will drink (polite)|おちゃを のみます means “I drink tea.”
読みます|よみます · yomimasu|read / will read (polite)|ほんを よみます means “I read a book.”
好き|すき · suki|liked / a favorite|すしが すきです means “I like sushi.”
いいですね|いいですね · ii desu ne|That sounds good. / That’s nice.|Use it to respond warmly to someone’s suggestion."""

MODEL_ID = 1862437992
FRONT = """
<div class="kind">{{Section}}</div>
<div class="front" lang="ja">{{Japanese}}</div>
<div class="prompt">{{Question}}</div>
"""
BACK = FRONT + """
<hr id="answer"><div class="answer">{{Answer}}</div>
<div class="reading">{{Reading}}</div><p>{{Tip}}</p>
<p class="reference"><a href="{{Resource}}">Open the pronunciation chart or word list</a></p>
"""
MODEL = genanki.Model(
    MODEL_ID, "Kotoba beginner Japanese",
    fields=[{"name": name} for name in ("Japanese", "Section", "Question", "Answer", "Reading", "Tip", "Resource")],
    templates=[{"name": "Recognize", "qfmt": FRONT, "afmt": BACK}],
    css="""
.card { font: 20px/1.5 system-ui, sans-serif; text-align: center; padding: 24px; }
.kind, .prompt, .reference { font-size: 0.8em; }
.front { font-family: "Hiragino Sans", "Yu Gothic", sans-serif; font-size: 2.3em; margin: 20px 0; }
.answer { font-size: 1.35em; font-weight: bold; }
.reading { margin-top: 8px; }
p { max-width: 34em; margin: 16px auto; }
hr { width: 3em; margin: 24px auto; }
""",
)


def build():
    root = genanki.Deck(1862438000, ROOT, description="Start with five cards from 01 Hiragana. Say your answer before you flip. Review tomorrow’s due cards before adding new ones.")
    decks = [
        genanki.Deck(1862438001 + i, ROOT + "::" + name, description=desc)
        for i, (name, desc) in enumerate(zip(SECTIONS, DESCRIPTIONS, strict=True))
    ]

    def add(index, japanese, question, answer, reading, tip):
        source = HIRAGANA_CHART
        if index == 3:
            source = STARTER_WORD_LIST
        elif index == 1 or (index == 2 and any("ァ" <= char <= "ヿ" for char in japanese)):
            source = KATAKANA_CHART
        fields = [japanese, SECTIONS[index][3:], question, answer, reading, tip, source]
        decks[index].add_note(genanki.Note(
            model=MODEL,
            guid=genanki.guid_for("kotoba-beginner-v1", SECTIONS[index], japanese),
            fields=[escape(field) for field in fields],
            tags=["kotoba", "kotoba::" + SECTIONS[index][3:].replace(" ", "_").lower()],
            due=len(decks[index].notes) + 1,
        ))

    for letters, roman in KANA_ROWS:
        for h, r in zip(letters, roman.split(), strict=True):
            k = chr(ord(h) + 0x60)
            note = {
                "を": "Usually pronounced o today. Also romanized wo. This kana marks a direct object.",
                "ん": "The nasal sound gets a beat of its own. Its exact sound depends on the following sound.",
                "は": "Read ha in most words. As the topic particle, は is pronounced wa.",
                "へ": "Read he in most words. As a direction particle, へ is pronounced e.",
                "ふ": "Keep the airflow gentle between your lips for fu.",
                "ら": "Tap the tongue briefly near the ridge behind the upper teeth.",
            }.get(h, "")
            add(0, h, "What sound does this hiragana represent?", r, "Katakana partner · " + k, note)
            katakana_note = {
                "ヲ": "Usually pronounced o today. Also romanized wo. Rare in modern katakana text.",
                "ン": "The nasal sound gets its own beat.",
                "シ": "Compare シ (shi) with ツ (tsu) on the chart.",
                "ツ": "Compare ツ (tsu) with シ (shi) on the chart.",
                "ソ": "Compare ソ (so) with ン (n) on the chart.",
            }.get(k, "")
            add(1, k, "What sound does this katakana represent?", r, "Hiragana partner · " + h, katakana_note)

    for section, entries in ((2, PATTERNS), (3, WORDS)):
        for line in entries.splitlines():
            japanese, reading, meaning, tip = line.split("|")
            add(section, japanese, "Read aloud and give the meaning.", meaning, reading, tip)

    counts = [len(deck.notes) for deck in decks]
    assert counts == [46, 46, 8, 60], counts
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    genanki.Package([root] + decks).write_to_file(str(OUTPUT))
    OUTPUT.chmod(0o644)
    print(f"{sum(counts)} cards across {len(decks)} sections in {OUTPUT}")


if __name__ == "__main__":
    build()
