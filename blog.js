// Loads blog posts from /api/blog and shows them on the Blog page.
(function () {
  const list = document.getElementById('blog-list');
  const status = document.getElementById('blog-status');
  const more = document.getElementById('blog-more');
  const PAGE = 12;
  let posts = [];
  let shown = 0;

  const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/London' });

  function el(name, className, text) {
    const node = document.createElement(name);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function outsideLink(node, href) {
    node.href = href;
    node.target = '_blank';
    node.rel = 'noopener';
    return node;
  }

  // Post HTML → page elements. Only the tags below are kept, with Blogger's own
  // styling removed so posts match the site. Anything else keeps just its text.
  const KEEP = {
    P: 'p', DIV: 'div', BR: 'br', B: 'strong', STRONG: 'strong', I: 'em', EM: 'em', U: 'u', S: 's',
    UL: 'ul', OL: 'ol', LI: 'li', BLOCKQUOTE: 'blockquote', HR: 'hr', PRE: 'pre', CODE: 'code',
    H1: 'h3', H2: 'h3', H3: 'h3', H4: 'h4', H5: 'h4', H6: 'h4',
    TABLE: 'table', TBODY: 'tbody', THEAD: 'thead', TR: 'tr', TD: 'td', TH: 'th',
  };
  const DROP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'OBJECT', 'EMBED', 'FORM', 'SVG', 'MATH']);

  function safeUrl(value, base) {
    try {
      const url = new URL(value, base);
      return url.protocol === 'https:' || url.protocol === 'http:' || url.protocol === 'mailto:' ? url : null;
    } catch {
      return null;
    }
  }

  function clean(from, to, base) {
    from.childNodes.forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        to.append(node.textContent.replace(/\u00a0/g, ' '));
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      const name = node.tagName.toUpperCase();
      if (DROP.has(name)) return;

      if (name === 'IMG') {
        const url = safeUrl(node.getAttribute('src'), base);
        if (!url || url.protocol !== 'https:') return;
        const img = el('img');
        // Blogger shrinks pictures by default; ask for a sharper copy.
        img.src = url.href.replace(/\/(?:s\d+|w\d+-h\d+)\/(?=[^/]*$)/, '/s1200/');
        img.alt = node.getAttribute('alt') || '';
        img.loading = 'lazy';
        to.append(img);
        return;
      }

      if (name === 'IFRAME') {
        const url = safeUrl(node.getAttribute('src'), base);
        if (!url || url.protocol !== 'https:' || !/^(www\.)?youtube(-nocookie)?\.com$/.test(url.hostname) || !url.pathname.startsWith('/embed/')) return;
        const video = el('iframe');
        video.src = url.href;
        video.title = node.getAttribute('title') || 'YouTube video';
        video.loading = 'lazy';
        video.allowFullscreen = true;
        to.append(video);
        return;
      }

      if (name === 'A') {
        const url = safeUrl(node.getAttribute('href'), base);
        // Blogger links every picture to its full-size file; just show the picture.
        if (!url || node.querySelector('img')) return clean(node, to, base);
        const link = outsideLink(el('a'), url.href);
        clean(node, link, base);
        if (link.textContent.trim()) to.append(link);
        return;
      }

      if (!KEEP[name]) return clean(node, to, base);
      const copy = el(KEEP[name]);
      clean(node, copy, base);
      // Skip the empty paragraphs Blogger uses as blank lines.
      const spacer = (name === 'P' || name === 'DIV' || /^H\d$/.test(name)) && !copy.textContent.trim() && !copy.querySelector('img, iframe');
      if (!spacer) to.append(copy);
    });
  }

  function content(post) {
    const body = el('div', 'post-content');
    clean(new DOMParser().parseFromString(post.html, 'text/html').body, body, post.link);
    while (body.lastElementChild && body.lastElementChild === body.lastChild && body.lastChild.tagName === 'BR') body.lastChild.remove();
    return body;
  }

  function card(post) {
    const article = el('article', post.image ? 'episode post' : 'episode post post--no-art');
    article.id = post.id;

    if (post.image) {
      const img = el('img', 'episode-art');
      img.src = post.image;
      img.alt = '';
      img.loading = 'lazy';
      img.width = 160;
      img.height = 160;
      article.append(img);
    }

    const body = el('div', 'episode-body');
    if (post.published) body.append(el('p', 'episode-meta', dateFormat.format(new Date(post.published))));
    body.append(el('h2', 'episode-title', post.title));
    if (post.excerpt) body.append(el('p', 'episode-summary', post.excerpt));

    const details = el('details', 'episode-notes post-full');
    const summary = el('summary', '', 'Read the post');
    summary.setAttribute('aria-label', `Read the post: ${post.title}`);
    details.append(summary);
    details.addEventListener('toggle', () => {
      summary.textContent = details.open ? 'Close the post' : 'Read the post';
      summary.setAttribute('aria-label', `${summary.textContent}: ${post.title}`);
      if (!details.open || details.dataset.loaded) return;
      details.dataset.loaded = 'true';
      details.append(content(post));
      const comment = el('p', 'post-comment');
      comment.append(outsideLink(el('a', 'inline-link', 'Leave a comment on Blogspot'), post.link));
      details.append(comment);
      (window.trackEvent || function () {})('blog_post_open', { post_id: post.id, post_title: post.title });
    });
    body.append(details);

    article.append(body);
    return article;
  }

  function showMore() {
    posts.slice(shown, shown + PAGE).forEach((post) => list.append(card(post)));
    shown = Math.min(shown + PAGE, posts.length);
    more.hidden = shown >= posts.length;
  }

  // /blog#post-name opens that post, so a single post can be shared.
  function openFromAddress() {
    let id;
    try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
    const index = posts.findIndex((post) => post.id === id);
    if (index < 0) return;
    while (shown <= index) showMore();
    const article = document.getElementById(id);
    article.querySelector('details').open = true;
    article.scrollIntoView();
  }

  more.addEventListener('click', showMore);
  window.addEventListener('hashchange', openFromAddress);

  fetch('/api/blog')
    .then((res) => (res.ok ? res.json() : Promise.reject(new Error(res.status))))
    .then((data) => {
      posts = data.posts || [];
      if (!posts.length) {
        status.textContent = 'No posts yet. Check back soon!';
        return;
      }
      status.hidden = true;
      showMore();
      openFromAddress();
    })
    .catch(() => {
      status.textContent = "We couldn't load the blog just now. You can read it on Blogspot instead.";
      status.classList.add('episode-status--error');
      document.getElementById('blog-fallback').hidden = false;
    });
})();
