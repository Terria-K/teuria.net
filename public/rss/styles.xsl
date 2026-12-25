<?xml version="1.0" encoding="utf-8"?>
<xsl:stylesheet version="3.0"
  xmlns:xsl="http://www.w3.org/1999/XSL/Transform"
  xmlns:atom="http://www.w3.org/2005/Atom"
  xmlns:dc="http://purl.org/dc/elements/1.1/">
  <xsl:output method="html" version="1.0" encoding="UTF-8" indent="yes"/>
  <xsl:template match="/">
    <html xmlns="http://www.w3.org/1999/xhtml" lang="en">
      <head>
        <title><xsl:value-of select="/rss/channel/title"/> — RSS Feed</title>
        <meta http-equiv="Content-Type" content="text/html; charset=utf-8"/>
        <meta name="viewport" content="width=device-width, initial-scale=1"/>
        <link rel="preconnect" href="https://fonts.googleapis.com"/>
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous"/>
        <link href="https://fonts.googleapis.com/css2?family=Anton&amp;family=Inter:wght@400;600;700;800&amp;family=JetBrains+Mono:wght@600;800&amp;display=swap" rel="stylesheet"/>
        <style>
          *, *::before, *::after { box-sizing: border-box; }
          body {
            margin: 0;
            min-height: 100vh;
            background-color: #05070f;
            color: #ffffff;
            font-family: "Inter", system-ui, sans-serif;
            line-height: 1.6;
          }
          a { color: #29c5ff; text-decoration: none; }
          a:hover { color: #5ed4ff; }
          .topbar {
            background-color: #05070f;
            border-bottom: 4px solid #29c5ff;
            padding: 1rem 1.25rem;
          }
          .topbar-inner {
            max-width: 60rem;
            margin: 0 auto;
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: 0.75rem;
          }
          .brand {
            font-family: "Anton", Impact, sans-serif;
            font-size: 1.5rem;
            letter-spacing: 0.06em;
            color: #ffffff;
            display: inline-flex;
            align-items: center;
            gap: 0.6rem;
          }
          .badge {
            display: inline-block;
            background: #29c5ff;
            color: #05070f;
            border: 2px solid #ffffff;
            font-family: "JetBrains Mono", monospace;
            font-size: 0.72rem;
            font-weight: 800;
            text-transform: uppercase;
            padding: 0.2rem 0.6rem;
            transform: skewX(-12deg);
          }
          .badge span { display: inline-block; transform: skewX(12deg); }
          .badge-orange { background: #ff7100; }
          .badge-gold { background: #ffd000; border-color: #05070f; }
          .wrap {
            max-width: 60rem;
            margin: 0 auto;
            padding: 2rem 1.25rem 4rem;
          }
          .guide {
            background: #0a0f1e;
            border: 2px solid #ffffff;
            box-shadow: 6px 6px 0 #ff7100;
            padding: 1.15rem 1.35rem;
            margin-bottom: 2rem;
          }
          .guide-title {
            font-family: "JetBrains Mono", monospace;
            font-size: 0.75rem;
            font-weight: 800;
            color: #ffd000;
            text-transform: uppercase;
            letter-spacing: 0.08em;
            margin: 0 0 0.4rem;
          }
          .guide p { margin: 0; font-size: 0.92rem; color: #e2e8f0; }
          .guide a { text-decoration: underline; font-weight: 700; }
          .hero {
            border-bottom: 4px solid #ffd000;
            padding-bottom: 1.5rem;
            margin-bottom: 2rem;
          }
          .hero h1 {
            font-family: "Anton", Impact, sans-serif;
            font-size: clamp(2rem, 5vw, 3.1rem);
            letter-spacing: 0.03em;
            text-transform: uppercase;
            margin: 0.65rem 0 0.5rem;
            line-height: 1.05;
          }
          .hero p {
            margin: 0 0 1.25rem;
            color: #cbd5e1;
            max-width: 44rem;
          }
          .actions {
            display: flex;
            flex-wrap: wrap;
            gap: 0.75rem;
          }
          .btn {
            display: inline-block;
            padding: 0.55rem 1.1rem;
            font-family: "Anton", sans-serif;
            font-size: 0.95rem;
            letter-spacing: 0.06em;
            text-transform: uppercase;
            border: 2px solid #ffffff;
            background: #29c5ff;
            color: #05070f;
            box-shadow: 4px 4px 0 #000000;
            transform: skewX(-12deg);
          }
          .btn:hover { background: #ffffff; color: #05070f; }
          .btn-dark {
            background: #0a0f1e;
            color: #ffffff;
            box-shadow: 4px 4px 0 #ff7100;
          }
          .btn-dark:hover { background: #ff7100; color: #05070f; }
          .btn span { display: inline-block; transform: skewX(12deg); }
          .section-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 1rem;
            margin-bottom: 1.25rem;
          }
          .section-head h2 {
            font-family: "Anton", sans-serif;
            font-size: 1.6rem;
            letter-spacing: 0.04em;
            text-transform: uppercase;
            margin: 0;
          }
          .items {
            display: grid;
            gap: 1.25rem;
          }
          .card {
            background: #0a0f1e;
            border: 2px solid #ffffff;
            box-shadow: 6px 6px 0 #000000;
            padding: 1.25rem 1.4rem;
            transition: border-color 120ms ease, box-shadow 120ms ease;
          }
          .card:hover {
            border-color: #29c5ff;
            box-shadow: 6px 6px 0 #29c5ff;
          }
          .meta {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: 0.5rem;
            font-family: "JetBrains Mono", monospace;
            font-size: 0.72rem;
            font-weight: 700;
            color: #ffd000;
            margin-bottom: 0.45rem;
          }
          .card h3 {
            margin: 0 0 0.45rem;
            font-family: "Anton", sans-serif;
            font-size: 1.45rem;
            letter-spacing: 0.03em;
            text-transform: uppercase;
            line-height: 1.15;
          }
          .card h3 a { color: #ffffff; }
          .card h3 a:hover { color: #29c5ff; }
          .card p {
            margin: 0 0 0.9rem;
            color: #cbd5e1;
            font-size: 0.92rem;
          }
          .card-foot {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: 0.6rem;
            padding-top: 0.75rem;
            border-top: 2px solid #26365e;
          }
          .tags {
            display: flex;
            flex-wrap: wrap;
            gap: 0.4rem;
          }
          .tag {
            background: #05070f;
            border: 1px solid #26365e;
            color: #ff7100;
            font-family: "JetBrains Mono", monospace;
            font-size: 0.7rem;
            font-weight: 700;
            padding: 0.15rem 0.45rem;
          }
          .read-link {
            font-family: "JetBrains Mono", monospace;
            font-size: 0.74rem;
            font-weight: 800;
            text-transform: uppercase;
            background: #29c5ff;
            color: #05070f;
            padding: 0.25rem 0.6rem;
          }
          .read-link:hover { background: #ffffff; color: #05070f; }
          footer {
            margin-top: 3rem;
            padding-top: 1.25rem;
            border-top: 2px solid #26365e;
            font-family: "JetBrains Mono", monospace;
            font-size: 0.75rem;
            color: #94a3b8;
            text-align: center;
          }
        </style>
      </head>
      <body>
        <div class="topbar">
          <div class="topbar-inner">
            <a class="brand">
              <xsl:attribute name="href">
                <xsl:value-of select="/rss/channel/link"/>
              </xsl:attribute>
              <span>TEURIA</span>
              <span class="badge badge-orange"><span>RSS FEED</span></span>
            </a>
            <span class="badge"><span>PHANTOM // COSMOS</span></span>
          </div>
        </div>

        <main class="wrap">
          <section class="guide">
            <p class="guide-title">★ HOW TO SUBSCRIBE</p>
            <p>
              <strong>This is an RSS web feed.</strong> Copy the URL from your browser's address bar and paste it into any RSS newsreader (such as Feedly, NetNewsWire, or Inoreader). New to RSS? Visit <a href="https://aboutfeeds.com" target="_blank" rel="noopener noreferrer">About Feeds</a> to get started for free.
            </p>
          </section>

          <header class="hero">
            <span class="badge badge-gold"><span>DEV LOGS // TRANSMISSIONS</span></span>
            <h1><xsl:value-of select="/rss/channel/title"/></h1>
            <p><xsl:value-of select="/rss/channel/description"/></p>
            <div class="actions">
              <a class="btn">
                <xsl:attribute name="href">
                  <xsl:value-of select="/rss/channel/link"/>
                </xsl:attribute>
                <span>Visit Website &#x2192;</span>
              </a>
              <a class="btn btn-dark" href="/posts">
                <span>Browse All Blogs</span>
              </a>
            </div>
          </header>

          <div class="section-head">
            <h2>Recent Transmissions</h2>
            <span class="badge">
              <span><xsl:value-of select="count(/rss/channel/item)"/> POSTS</span>
            </span>
          </div>

          <div class="items">
            <xsl:for-each select="/rss/channel/item">
              <article class="card">
                <div class="meta">
                  <span><xsl:value-of select="pubDate"/></span>
                  <xsl:if test="dc:creator">
                    <span style="color:#5ed4ff;">BY <xsl:value-of select="dc:creator"/></span>
                  </xsl:if>
                </div>
                <h3>
                  <a>
                    <xsl:attribute name="href">
                      <xsl:value-of select="link"/>
                    </xsl:attribute>
                    <xsl:value-of select="title"/>
                  </a>
                </h3>
                <p><xsl:value-of select="description"/></p>
                <div class="card-foot">
                  <div class="tags">
                    <xsl:for-each select="category">
                      <span class="tag">#<xsl:value-of select="."/></span>
                    </xsl:for-each>
                  </div>
                  <a class="read-link">
                    <xsl:attribute name="href">
                      <xsl:value-of select="link"/>
                    </xsl:attribute>
                    Read Post &#x2192;
                  </a>
                </div>
              </article>
            </xsl:for-each>
          </div>

          <footer>
            <xsl:value-of select="/rss/channel/copyright"/>
          </footer>
        </main>
      </body>
    </html>
  </xsl:template>
</xsl:stylesheet>
