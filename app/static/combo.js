// Выпадающий список вместо нативного <select>: с группами и поиском.
// Исходный <select> остаётся в форме (скрытый) и по-прежнему отправляет значение.
(() => {
  let current = null;                                   // открытый сейчас список

  const make = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };

  function enhance(select) {
    if (select._combo) return select._combo.refresh();
    if (select.dataset.placeholder && !select.dataset.touched) select.selectedIndex = -1;

    const btn = make("button", "combo-btn");
    btn.type = "button";
    const label = make("span", "combo-label");
    btn.append(label, make("span", "combo-caret", "▾"));
    select.after(btn);
    select.hidden = true;

    const refresh = () => {
      const o = select.options[select.selectedIndex];
      label.textContent = o ? o.textContent : (select.dataset.placeholder || "Выбрать…");
      label.classList.toggle("placeholder", !o);
    };

    function open() {
      if (current) current.close();
      const panel = make("div", "combo-panel");
      const list = make("div", "combo-list");
      let items = [];
      const total = select.options.length;
      const search = total > 7 ? make("input", "combo-search") : null;

      const build = (q = "") => {
        list.replaceChildren();
        items = [];
        const add = (parent, o) => {
          if (q && !o.textContent.toLowerCase().includes(q)) return false;
          const it = make("div", "combo-item", o.textContent);
          it.classList.toggle("selected", o.selected);
          it.addEventListener("click", () => pick(o));
          parent.append(it);
          items.push(it);
          it._opt = o;
          return true;
        };
        for (const child of select.children) {
          if (child.tagName === "OPTGROUP") {
            const box = make("div");
            const head = make("div", "combo-group", child.label);
            box.append(head);
            const any = [...child.children].map((o) => add(box, o)).some(Boolean);
            if (any) list.append(box);
          } else {
            add(list, child);
          }
        }
        if (!items.length) list.append(make("div", "combo-empty", "Ничего не найдено"));
        setActive(items.findIndex((i) => i.classList.contains("selected")));
      };

      let active = -1;
      const setActive = (i) => {
        items[active]?.classList.remove("active");
        active = items.length ? Math.max(0, Math.min(i < 0 ? 0 : i, items.length - 1)) : -1;
        items[active]?.classList.add("active");
        items[active]?.scrollIntoView({ block: "nearest" });
      };
      const pick = (o) => {
        select.value = o.value;
        select.dataset.touched = "1";
        refresh();
        close();
        select.dispatchEvent(new Event("change", { bubbles: true }));
      };
      const close = () => {
        panel.remove();
        document.removeEventListener("pointerdown", outside, true);
        window.removeEventListener("resize", onScroll);
        window.removeEventListener("scroll", onScroll, true);
        window.visualViewport?.removeEventListener("resize", onScroll);
        window.visualViewport?.removeEventListener("scroll", onScroll);
        current = null;
        btn.focus({ preventScroll: true });
      };
      const outside = (e) => { if (!panel.contains(e.target) && !btn.contains(e.target)) close(); };
      let reposition = () => {};
      const onScroll = (e) => { if (!panel.contains(e.target)) reposition(); };
      const onKey = (e) => {
        if (e.key === "ArrowDown") { e.preventDefault(); setActive(active + 1); }
        else if (e.key === "ArrowUp") { e.preventDefault(); setActive(active - 1); }
        else if (e.key === "Enter") { e.preventDefault(); if (items[active]) pick(items[active]._opt); }
        else if (e.key === "Escape") { e.preventDefault(); close(); }
      };

      panel.append(...(search ? [search] : []), list);
      document.body.append(panel);
      build();

      // позиция: под кнопкой, а если внизу тесно — над ней; при прокрутке страницы следует за кнопкой
      const place = () => {
        const r = btn.getBoundingClientRect();
        const viewport = window.visualViewport;
        const left = viewport?.offsetLeft || 0;
        const top = viewport?.offsetTop || 0;
        const width = viewport?.width || document.documentElement.clientWidth;
        const bottom = top + (viewport?.height || window.innerHeight);
        if (r.bottom < top || r.top > bottom) return close();
        const below = bottom - r.bottom - 12;
        const above = r.top - top - 12;
        const up = below < 220 && above > below;
        const panelWidth = Math.min(Math.max(r.width, 220), width - 16);
        panel.style.width = panelWidth + "px";
        panel.style.left = Math.max(left + 8, Math.min(r.left, left + width - panelWidth - 8)) + "px";
        panel.style.maxHeight = Math.max(0, Math.min(340, up ? above : below)) + "px";
        panel.style.top = (up ? r.top - 4 - panel.getBoundingClientRect().height : r.bottom + 4) + "px";
      };
      place();
      reposition = place;

      if (search) {
        search.placeholder = "Поиск…";
        search.addEventListener("input", () => build(search.value.trim().toLowerCase()));
        search.addEventListener("keydown", onKey);
        search.focus();
      } else {
        panel.tabIndex = -1;
        panel.addEventListener("keydown", onKey);
        panel.focus();
      }
      document.addEventListener("pointerdown", outside, true);
      window.addEventListener("resize", onScroll);
      window.addEventListener("scroll", onScroll, true);
      window.visualViewport?.addEventListener("resize", onScroll);
      window.visualViewport?.addEventListener("scroll", onScroll);
      current = { close, btn };
    }

    btn.addEventListener("click", () => (current?.btn === btn ? current.close() : open()));
    select._combo = { refresh };
    refresh();
  }

  window.enhanceCombo = enhance;
  document.querySelectorAll("select[data-combo]").forEach(enhance);
})();
