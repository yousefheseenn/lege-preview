/* Default content for the Lege artist page.
   The page tries to load live content from the edit server (LEGE_API);
   if that is unreachable it renders this file. */
window.LEGE_API = "https://lege-site.menyouk.workers.dev";

window.DEFAULT_CONTENT = {
  name_ar: "ليجي",
  name_en: "LEGE",
  tagline: "منتج · رابر · جيزة، مصر",
  lede: "بيتعمل كل حاجة من الأول للآخر: الكتابة، البيت، و الارت ورك.",
  ep_note: "EP «ستاره | SETARA» — نزل ٤ ديسمبر ٢٠٢٦",
  bio_ar: "ليجي — يوسف حسين — منتج و رابر مصري من جيزة. بيكتب و يعمل البيت و الارت ورك بنفسه. أول إصدار ليه EP «ستاره | SETARA» بأربع تراكات: ديڤا، بضاعه، كاش، دراما.",
  bio_en: "Lege (Yousef Heseen) is an Egyptian rapper and producer from Giza. He writes, produces and designs everything himself. His debut EP, SETARA, is out now.",
  album_title: "ستاره | SETARA",
  album_line: "EP · ٢٠٢٦ · ٤ تراكات",
  links: [
    { id: "youtube", label: "YouTube", sub: "Lege Official", url: "https://www.youtube.com/@legeyousef", soon: false },
    { id: "anghami", label: "أنغامي", sub: "ستاره — الألبوم", url: "https://play.anghami.com/artist/28180779", soon: false },
    { id: "spotify", label: "Spotify", sub: "لسه مش نازل", url: "", soon: true },
    { id: "apple", label: "Apple Music", sub: "لسه مش نازل", url: "", soon: true }
  ],
  tracks: [
    { ar: "ديڤا", en: "Diva", len: "3:01", url: "https://www.youtube.com/watch?v=ExABKGq545Y", cover: "img/diva-420.webp" },
    { ar: "بضاعه", en: "Bedaa3a", len: "2:59", url: "https://www.youtube.com/watch?v=PnDwCiZ1YeA", cover: "img/bedaa3a-420.webp" },
    { ar: "كاش", en: "Cash", len: "3:23", url: "https://www.youtube.com/watch?v=-UNCqZemaUg", cover: "img/cash-420.webp" },
    { ar: "دراما", en: "Drama", len: "3:12", url: "https://www.youtube.com/watch?v=StavjkLDsjg", cover: "img/drama-420.webp" }
  ],
  facts: ["جيزة، مصر", "منتج و رابر", "بيعمل البيت بنفسه", "EP «ستاره» ٢٠٢٦"],
  updated_at: ""
};
