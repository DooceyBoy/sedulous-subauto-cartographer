(() => {
  "use strict";

  const content = window.CARTOGRAPHER_CONTENT;
  if (!content) {
    throw new Error("Cartographer content fixture did not load.");
  }

  const tabs = document.getElementById("section-tabs");
  const panel = document.getElementById("section-panel");
  const cardList = document.getElementById("card-list");
  const selectedNumber = document.getElementById("selected-section-number");
  const selectedTitle = document.getElementById("selected-section-title");
  const selectedDescription = document.getElementById("selected-section-description");
  const visibilityNote = document.getElementById("visibility-note");
  const catalogSource = document.getElementById("catalog-source");
  const announcement = document.getElementById("catalog-announcement");
  const ghostFields = document.getElementById("ghost-fields");
  const ghostSource = document.getElementById("ghost-source");
  const transcriptQuestion = document.getElementById("transcript-question");
  const transcriptAnswer = document.getElementById("transcript-answer");
  const transcriptSource = document.getElementById("transcript-source");

  const escapeHtml = (value) => value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

  const formatInline = (value) => {
    if (!value) return "";
    return escapeHtml(value)
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/\*([^*]+)\*/g, "<em>$1</em>");
  };

  const sourceLink = (url, label) => {
    const footer = document.createElement("footer");
    footer.className = "card-source";
    const link = document.createElement("a");
    link.href = url;
    link.target = "_blank";
    link.rel = "noreferrer";
    link.innerHTML = `${escapeHtml(label)} <span aria-hidden="true">↗</span>`;
    footer.append(link);
    return footer;
  };

  const makeCardField = (label, value, className = "") => {
    const wrapper = document.createElement("div");
    wrapper.className = `card-field ${className}`.trim();
    const term = document.createElement("dt");
    term.textContent = label;
    const definition = document.createElement("dd");
    definition.innerHTML = formatInline(value);
    wrapper.append(term, definition);
    return wrapper;
  };

  const renderCard = (card, section) => {
    const article = document.createElement("article");
    article.className = "map-card is-revealing";

    const header = document.createElement("header");
    header.className = "map-card__header";
    const headingWrap = document.createElement("div");
    const index = document.createElement("p");
    index.textContent = `Section ${section.id} · Source card`;
    const heading = document.createElement("h4");
    heading.textContent = card.name;
    headingWrap.append(index, heading);
    const type = document.createElement("span");
    type.className = "card-type";
    type.textContent = card.type;
    header.append(headingWrap, type);
    article.append(header);

    if (card.plainTerms) {
      const plain = document.createElement("p");
      plain.className = "plain-terms";
      plain.innerHTML = `<strong>In plain terms.</strong> ${formatInline(card.plainTerms)}`;
      article.append(plain);
    }

    const fields = document.createElement("dl");
    fields.className = "card-fields";
    fields.append(
      makeCardField("What it is", card.whatItIs),
      makeCardField("Hits", card.hits, "card-field--hits"),
      makeCardField("Does not hit", card.doesNotHit, "card-field--miss")
    );
    article.append(fields, sourceLink(card.sourceUrl, "Verify this card in examples.md"));
    return article;
  };

  let activeSection = "00";

  const selectSection = (id, { focusTab = false, updateHash = true } = {}) => {
    const section = content.sections.find((item) => item.id === id);
    if (!section) return;
    activeSection = id;

    const allTabs = [...tabs.querySelectorAll('[role="tab"]')];
    allTabs.forEach((tab) => {
      const selected = tab.dataset.section === id;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      if (selected && focusTab) tab.focus();
    });

    const cards = content.cards.filter((card) => card.section === id);
    selectedNumber.textContent = section.id;
    selectedTitle.textContent = section.title;
    selectedDescription.innerHTML = formatInline(section.description);
    visibilityNote.textContent = `Showing ${cards.length} of ${content.cards.length} noun/gate cards. All other sections remain closed.`;
    catalogSource.href = section.sourceUrl;
    panel.setAttribute("aria-labelledby", `section-tab-${id}`);
    cardList.replaceChildren(...cards.map((card) => renderCard(card, section)));
    announcement.textContent = `Section ${section.id}, ${section.title}. ${cards.length} ${cards.length === 1 ? "card" : "cards"} shown.`;

    if (updateHash) {
      history.replaceState(null, "", `#section-${id}`);
    }
  };

  content.sections.forEach((section) => {
    const cardCount = content.cards.filter((card) => card.section === section.id).length;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "section-tab";
    button.id = `section-tab-${section.id}`;
    button.dataset.section = section.id;
    button.setAttribute("role", "tab");
    button.setAttribute("aria-controls", "section-panel");
    button.setAttribute("aria-selected", "false");
    button.tabIndex = -1;

    const number = document.createElement("span");
    number.className = "section-tab__number";
    number.textContent = section.id;
    const title = document.createElement("span");
    title.className = "section-tab__title";
    title.textContent = section.title;
    const count = document.createElement("span");
    count.className = "section-tab__count";
    count.textContent = `${cardCount} ${cardCount === 1 ? "card" : "cards"}`;
    button.append(number, title, count);
    button.addEventListener("click", () => selectSection(section.id));
    tabs.append(button);
  });

  tabs.addEventListener("keydown", (event) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const ids = content.sections.map((section) => section.id);
    const current = ids.indexOf(activeSection);
    let next = current;
    if (event.key === "ArrowRight") next = (current + 1) % ids.length;
    if (event.key === "ArrowLeft") next = (current - 1 + ids.length) % ids.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = ids.length - 1;
    selectSection(ids[next], { focusTab: true });
  });

  const addGhostField = (label, value) => {
    const wrapper = document.createElement("div");
    wrapper.className = "ghost-field";
    const fieldLabel = document.createElement("span");
    fieldLabel.className = "field-label";
    fieldLabel.textContent = label;
    const paragraph = document.createElement("p");
    paragraph.innerHTML = formatInline(value);
    wrapper.append(fieldLabel, paragraph);
    ghostFields.append(wrapper);
  };

  addGhostField("What the source claims", content.ghost.sourceClaim);
  addGhostField("What checking the actual fields showed", content.ghost.checkedReality);
  ghostSource.href = content.ghost.sourceUrl;

  transcriptQuestion.textContent = content.transcript.question;
  content.transcript.answer.split("\n\n").forEach((paragraphText) => {
    const paragraph = document.createElement("p");
    paragraph.innerHTML = formatInline(paragraphText);
    transcriptAnswer.append(paragraph);
  });
  transcriptSource.href = content.transcript.sourceUrl;

  const hashMatch = window.location.hash.match(/^#section-(0[0-4])$/);
  selectSection(hashMatch ? hashMatch[1] : "00", { updateHash: false });
})();
