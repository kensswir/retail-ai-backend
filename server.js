const express = require("express");
const cors = require("cors");
const Parser = require("rss-parser");

const app = express();
const PORT = process.env.PORT || 3000;

const parser = new Parser();

// middleware
app.use(cors());
app.use(express.json());

/* =========================
   RSS SOURCES
========================= */
const FEEDS = [
  "https://www.tagesschau.de/xml/rss2/",
  "https://www.deutschlandfunk.de/nachrichten-100.rss",
  "https://www.handelsblatt.com/contentexport/feed/schlagzeilen",
  "https://www.foodwatch.org/de/rss.xml",
  "https://rp-online.de/feed/rss/duesseldorf/",
  "https://www.lebensmittelzeitung.net/news.rss"
];

/* =========================
   HEALTH CHECK (IMPORTANT)
========================= */
app.get("/", (req, res) => {
  res.json({
    status: "OK",
    service: "Node RSS API is running"
  });
});

/* =========================
   MAIN API ROUTE
========================= */
app.get("/api/retail-news-page", async (req, res) => {
  try {
    const page = parseInt(req.query.page || "1");
    const limit = 10;

    let items = [];

    for (const url of FEEDS) {
      try {
        const feed = await parser.parseURL(url);

        const mapped = feed.items.map(item => ({
          title: item.title || "",
          link: item.link || "",
          pubDate: item.pubDate || item.isoDate || "",
          source: feed.title || "unknown"
        }));

        items = items.concat(mapped);
      } catch (err) {
        console.log("Feed failed:", url);
      }
    }

    // sort newest first
    items.sort((a, b) => new Date(b.pubDate) - new Date(a.pubDate));

    // pagination
    const start = (page - 1) * limit;
    const paginated = items.slice(start, start + limit);

    res.json({
      page,
      total: items.length,
      articles: paginated
    });

  } catch (err) {
    console.error("API error:", err);
    res.status(500).json({
      error: "Failed to load RSS feeds"
    });
  }
});

/* =========================
   START SERVER
========================= */
app.listen(PORT, () => {
  console.log("🚀 Node RSS API running on port", PORT);
});