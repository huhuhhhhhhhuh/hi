(function () {
  var $ = function (id) {
    return document.getElementById(id);
  };
  function cell(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    el.textContent = text;
    return el;
  }
  function nowValue() {
    var d = new Date();
    return (
      d.getFullYear() +
      "-" +
      pad(d.getMonth() + 1) +
      "-" +
      pad(d.getDate()) +
      "T" +
      pad(d.getHours()) +
      ":" +
      pad(d.getMinutes()) +
      ":" +
      pad(d.getSeconds())
    );
  }

  function panel(p) {
    return (
      '<div class="grid" id="' +
      p +
      '" hidden><section class="pane"><div class="label">' +
      {
        g: "Отчёты об играх",
        h: "Отчёты охоты",
        o: "Отчёты озорников",
        c: "Отчёты чистки",
      }[p] +
      '</div><textarea id="' +
      p +
      'In" spellcheck="false" aria-label="Отчёты"></textarea><button class="btn quiet" id="' +
      p +
      'Clear" type="button">Очистить</button></section>' +
      '<section class="pane"><div class="bar"><div class="stats" id="' +
      p +
      'St"></div></div>' +
      '<div class="errbar" id="' +
      p +
      'Bar" hidden><button class="btn" id="' +
      p +
      'Tog" type="button"></button></div>' +
      '<div class="errors" id="' +
      p +
      'Er" hidden></div>' +
      '<div class="tw"><table><thead><tr><th>ID</th><th>Дата</th><th>Тип деятельности</th><th class="p">Баллы</th>' +
      (p === "o"
        ? "<th>Следил</th><th>Игр</th><th>Минут</th>"
        : p === "g"
          ? "<th>Следил</th><th>Минут</th>"
          : "") +
      '<th>Примечание</th></tr></thead><tbody id="' +
      p +
      'Body"></tbody></table></div>' +
      '<button class="btn main wide" id="' +
      p +
      'Copy" type="button">Скопировать таблицу</button>' +
      '<div class="toast" id="' +
      p +
      'Toast" role="status" aria-live="polite"></div></section></div>'
    );
  }

  $("root").innerHTML =
    panel("g") +
    panel("h") +
    panel("o") +
    panel("c") +
    '<div class="report-viewer" id="reportViewer" hidden><div class="report-backdrop" data-report-close></div><section class="report-dialog" role="dialog" aria-modal="true" aria-labelledby="reportTitle"><div class="report-head"><div class="label" id="reportTitle">Отчёт</div><button class="btn quiet" type="button" data-report-close>Закрыть</button></div><pre id="reportText"></pre></section></div>';
  function openReport(row) {
    if (!row || !row.report) return;
    $("reportTitle").textContent = row.reportTitle || "Исходный отчёт";
    $("reportText").textContent = row.report;
    $("reportViewer").hidden = false;
    document.body.classList.add("report-open");
  }
  function closeReport() {
    $("reportViewer").hidden = true;
    document.body.classList.remove("report-open");
  }
  $("reportViewer").addEventListener("click", function (e) {
    if (e.target.hasAttribute("data-report-close")) closeReport();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !$("reportViewer").hidden) closeReport();
  });
  $("oClear").insertAdjacentHTML("beforebegin", ozExtra());
  $("h").insertAdjacentHTML("beforeend", pearlPanel());
  $("h").insertAdjacentHTML("beforeend", tourPanel());
  $("o").insertAdjacentHTML("beforeend", ozPearlPanel());
  $("o").insertAdjacentHTML("beforeend", ozPartPanel());
  $("cClear").insertAdjacentHTML("beforebegin", cleanExtra());
  $("c").insertAdjacentHTML("beforeend", cleanPearlPanel());
  var huntMode = lsGet("reka-hunt-mode") === "sum" ? "sum" : "split";
  $("hSt").parentNode.insertAdjacentHTML(
    "beforeend",
    '<button class="btn" id="hMode" type="button"></button>',
  );
  function hModeLabel() {
    $("hMode").textContent = huntMode === "sum" ? "Отделить" : "Суммировать";
  }
  hModeLabel();

  function errTargets(p, msg) {
    var text = $(p + "In").value,
      out = [],
      m;
    if (p === "c") {
      var mc = msg.match(/^(#\d+|Отчёт №\d+)/);
      return (mc && last.cPos && last.cPos[mc[1]]) || [];
    }
    if (p === "h") {
      var nums = [];
      if ((m = msg.match(/^#(\d+)/))) nums.push(m[1]);
      else if ((m = msg.match(/Комментарии:\s*([\d,\s]+)/)))
        nums = m[1].match(/\d+/g) || [];
      nums.forEach(function (n) {
        var re = new RegExp("(?:^|\\n)[ \\t]*\\*{0,2}(#" + n + ")(?!\\d)", "g");
        var f;
        while ((f = re.exec(text)) !== null) {
          var start = f.index + f[0].length - f[1].length;
          var end = text.indexOf("\n", start);
          out.push([start, end < 0 ? text.length : end]);
        }
      });
      return out;
    }
    var pos = 0,
      k = 0,
      want = null;
    if ((m = msg.match(/^Отчёт №(\d+)/))) want = Number(m[1]);
    if (want === null) return out;
    text.split("\n").forEach(function (raw) {
      var line = raw.replace(/\u00a0/g, " ").trim(),
        hit = false;
      if (line) {
        if (p === "g")
          hit = want !== null && !isTitle(line) && !!headerOf(line);
        else
          hit =
            !/^След/i.test(line) &&
            (/^(.*?)\s*\[\d+\]\s*$/.test(line) ||
              /^.+,\s*игры\s*\+?\s*$/i.test(line));
      }
      if (hit) {
        k++;
        if (want === null || k === want)
          out.push([
            pos + (raw.length - raw.replace(/^\s+/, "").length),
            pos + raw.length,
          ]);
      }
      pos += raw.length + 1;
    });
    return out;
  }
  function lineTop(ta, s, e) {
    var cs = getComputedStyle(ta),
      d = document.createElement("div"),
      sp = document.createElement("span");
    [
      "fontFamily",
      "fontSize",
      "fontWeight",
      "lineHeight",
      "letterSpacing",
      "tabSize",
    ].forEach(function (k) {
      d.style[k] = cs[k];
    });
    var padL = parseFloat(cs.paddingLeft) || 0,
      padR = parseFloat(cs.paddingRight) || 0,
      padT = parseFloat(cs.paddingTop) || 0;
    d.style.cssText +=
      ";position:absolute;visibility:hidden;left:-9999px;top:0;" +
      "box-sizing:content-box;white-space:pre-wrap;overflow-wrap:break-word;" +
      "width:" +
      (ta.clientWidth - padL - padR) +
      "px";
    d.appendChild(document.createTextNode(ta.value.slice(0, s)));
    sp.textContent = ta.value.slice(s, e) || ".";
    d.appendChild(sp);
    document.body.appendChild(d);
    var top = sp.offsetTop + padT,
      lh = parseFloat(cs.lineHeight) || 20;
    document.body.removeChild(d);
    return { top: top, lh: lh };
  }
  function jumpTo(ta, s, e) {
    var full = ta.value,
      cs = getComputedStyle(ta),
      lh = parseFloat(cs.lineHeight) || 20,
      pb = parseFloat(cs.paddingBottom) || 0;
    ta.scrollIntoView({ block: "center" });
    ta.focus({ preventScroll: true });
    ta.value = full.slice(0, e);
    var sh = ta.scrollHeight;
    ta.value = full;
    ta.setSelectionRange(s, e);
    ta.scrollTop =
      sh <= ta.clientHeight
        ? 0
        : Math.max(0, sh - pb - lh / 2 - ta.clientHeight / 2);
  }
  function bindErr(p, div, msg) {
    if (!errTargets(p, msg).length) return;
    var i = 0;
    div.className = "link";
    div.tabIndex = 0;
    div.setAttribute("role", "button");
    function go() {
      var t = errTargets(p, msg);
      if (!t.length) return;
      var r = t[i % t.length];
      i++;
      jumpTo($(p + "In"), r[0], r[1]);
    }
    div.addEventListener("click", go);
    div.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        go();
      }
    });
  }
  var errHide = {};
  function showErrs(p, n) {
    var eb = $(p + "Er"),
      bar = $(p + "Bar"),
      tog = $(p + "Tog");
    bar.hidden = !n;
    eb.hidden = !n || !!errHide[p];
    tog.textContent =
      (errHide[p] ? "Показать ошибки" : "Скрыть ошибки") + " (" + n + ")";
  }
  ["g", "h", "o", "t", "q", "c"].forEach(function (p) {
    errHide[p] = lsGet("reka-errhide-" + p) === "1";
    $(p + "Tog").addEventListener("click", function () {
      errHide[p] = !errHide[p];
      lsSet("reka-errhide-" + p, errHide[p] ? "1" : "0");
      showErrs(p, $(p + "Er").children.length);
    });
  });
  function fill(p, res, stats, f) {
    var st = $(p + "St");
    st.innerHTML = "";
    stats.forEach(function (s) {
      var sp = document.createElement("span");
      sp.appendChild(document.createTextNode(s[0] + " "));
      sp.appendChild(cell("b", "", String(s[1])));
      st.appendChild(sp);
    });
    var eb = $(p + "Er");
    eb.innerHTML = "";
    if (res.errors.length) {
      eb.hidden = false;
      res.errors.forEach(function (e) {
        var d = cell("div", "", e);
        bindErr(p, d, e);
        eb.appendChild(d);
      });
    }
    showErrs(p, res.errors.length);
    var tb = $(p + "Body");
    tb.innerHTML = "";
    res.rows.forEach(function (r) {
      var tr = document.createElement("tr");
      tr.className = (r.first ? "first " : "") + (r.lead ? "lead" : "");
      if (r.report) {
        tr.classList.add("has-report");
        tr.title = "Нажмите, чтобы открыть исходный отчёт";
        tr.addEventListener("click", function () {
          openReport(r);
        });
      }
      tr.appendChild(cell("td", "m", r.id));
      tr.appendChild(cell("td", "m", r.date));
      tr.appendChild(cell("td", "t", r.type));
      tr.appendChild(cell("td", "p", String(f(r.points))));
      if (p === "g" || p === "o") {
        tr.appendChild(cell("td", "m", r.watch || ""));
        if (p === "o")
          tr.appendChild(cell("td", "m", r.count ? String(r.count) : ""));
        tr.appendChild(cell("td", "m", r.mins || ""));
      }
      tr.appendChild(cell("td", "n", r.note));
      tb.appendChild(tr);
    });
  }

  function fmtG(n) {
    return String(Math.round(Number(n) * 100) / 100).replace(".", ",");
  }
  var last = { g: { rows: [] }, h: { rows: [] } };

  function renderG() {
    var res = compute($("gIn").value, nowValue());
    last.g = { f: fmtG, rows: res.rows };
    var s = res.stats;
    fill(
      "g",
      res,
      s.reports
        ? [
            ["Отчётов", s.reports],
            ["Ошибок", res.errors.length],
          ]
        : [],
      fmtG,
    );
  }

  function renderH() {
    var res = huntCompute($("hIn").value);
    var shown =
      huntMode === "sum"
        ? { rows: huntSumRows(res.rows), errors: res.errors }
        : res;
    last.h = { rows: shown.rows, f: huntFormat };
    fill(
      "h",
      shown,
      res.count
        ? [
            ["Отчётов", res.count],
            ["Ошибок", res.errors.length],
          ]
        : [],
      huntFormat,
    );
    last.hp = pearlTotals(res.rows);
    last.hperiod = pearlPeriod(res.rows);
    renderP();
  }

  function renderP() {
    var per = last.hperiod;
    if (!last.pEdited) {
      $("pFrom").value = per ? per.from : "";
      $("pTo").value = per ? per.to : "";
    }
    var f = isoRu($("pFrom").value),
      t = isoRu($("pTo").value),
      wk = f && t ? f + " – " + t : f || t;
    var res = pearlsCompute(last.hp || [], wk);
    $("pOut").value = res.text;
    var st = $("pSt");
    st.innerHTML = "";
    if (res.text)
      [
        ["Активистов", res.a],
        ["Порог", huntFormat(res.thr)],
        ["I уровень", res.w1],
        ["II уровень", res.w2],
      ].forEach(function (x) {
        var sp = document.createElement("span");
        sp.appendChild(document.createTextNode(x[0] + " "));
        sp.appendChild(cell("b", "", String(x[1])));
        st.appendChild(sp);
      });
    var tb = $("pAct");
    tb.innerHTML = "";
    var LB = { a: "2 · активист", w2: "II уровень", w1: "I уровень" },
      place = 0,
      prev = null;
    res.all.forEach(function (p) {
      if (p.pts !== prev) {
        place++;
        prev = p.pts;
      }
      var tr = document.createElement("tr");
      tr.className = p.tier || "none";
      tr.appendChild(cell("td", "n", String(place)));
      tr.appendChild(cell("td", "m", p.name));
      tr.appendChild(cell("td", "p", String(huntFormat(p.pts))));
      tr.appendChild(cell("td", "", LB[p.tier] || "—"));
      tb.appendChild(tr);
    });
  }

  function debounce(fn) {
    var t;
    return function () {
      clearTimeout(t);
      t = setTimeout(fn, 200);
    };
  }
  var sG = debounce(renderG),
    sH = debounce(renderH);

  function copy(p) {
    var l = last[p];
    if (!l.rows.length) {
      $(p + "Toast").textContent = "Копировать пока нечего.";
      return;
    }
    var text = l.rows
      .map(function (r) {
        return (
          p === "o"
            ? [
                r.id,
                r.date,
                r.type,
                l.f(r.points),
                r.watch || "",
                r.count || "",
                r.mins || "",
                r.note,
              ]
            : p === "g"
              ? [
                  r.id,
                  r.date,
                  r.type,
                  l.f(r.points),
                  r.watch || "",
                  r.mins || "",
                  r.note,
                ]
              : [r.id, r.date, r.type, l.f(r.points), r.note]
        ).join("\t");
      })
      .join("\n");
    var done = function () {
      $(p + "Toast").textContent = "Скопировано строк: " + l.rows.length;
    };
    var fb = function () {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.cssText = "position:fixed;opacity:0";
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try {
        ok = document.execCommand("copy");
      } catch (e) {}
      document.body.removeChild(ta);
      if (ok) done();
      else
        $(p + "Toast").textContent =
          "Не получилось скопировать. Выдели таблицу и нажми Ctrl+C.";
    };
    if (navigator.clipboard && navigator.clipboard.writeText)
      navigator.clipboard.writeText(text).then(done, fb);
    else fb();
  }
  $("gCopy").addEventListener("click", function () {
    copy("g");
  });
  $("hCopy").addEventListener("click", function () {
    copy("h");
  });
  $("hMode").addEventListener("click", function () {
    huntMode = huntMode === "sum" ? "split" : "sum";
    lsSet("reka-hunt-mode", huntMode);
    hModeLabel();
    renderH();
  });
  ["pFrom", "pTo"].forEach(function (id) {
    $(id).addEventListener("input", function () {
      last.pEdited = true;
      renderP();
    });
  });
  $("pAuto").addEventListener("click", function () {
    last.pEdited = false;
    renderP();
  });
  $("pCopy").addEventListener("click", function () {
    var o = $("pOut");
    if (!o.value) {
      $("pToast").textContent = "Копировать пока нечего.";
      return;
    }
    var done = function () {
      $("pToast").textContent = "Отчёт скопирован";
    };
    var fb = function () {
      o.select();
      try {
        document.execCommand("copy");
        done();
      } catch (e) {}
    };
    if (navigator.clipboard && navigator.clipboard.writeText)
      navigator.clipboard.writeText(o.value).then(done, fb);
    else fb();
  });
  $("gIn").addEventListener("input", sG);
  $("hIn").addEventListener("input", sH);
  $("hClear").addEventListener("click", function () {
    $("hIn").value = "";
    $("hToast").textContent = "";
    renderH();
    $("hIn").focus();
  });
  $("gClear").addEventListener("click", function () {
    $("gIn").value = "";
    $("gToast").textContent = "";
    renderG();
    $("gIn").focus();
  });

  function fmtT(n) {
    return String(Math.round(Number(n) * 100) / 100).replace(".", ",");
  }
  last.t = { rows: [] };
  function renderT() {
    var orgs = ($("tOrgs").value.match(/\d{5,8}/g) || [])
        .map(function (id) {
          return "Организатор " + id;
        })
        .join("\n"),
      res = tourCompute($("tIn").value + "\n" + orgs, 2.5),
      dd = isoRu($("tDate").value),
      out = tourOutput(
        res.rows,
        dd ? dd : formatWhen(nowValue()).slice(0, 10),
        fmtT,
      );
    last.t = out;
    var st = $("tSt");
    st.innerHTML = "";
    if (res.stats)
      [
        ["Участников", res.stats.players],
        res.stats.teams ? ["Команд", res.stats.teams] : null,
        ["Таскающих", res.stats.carriers],
        ["Ачивка", res.stats.ach],
      ].forEach(function (x) {
        if (!x) return;
        var sp = document.createElement("span");
        sp.appendChild(document.createTextNode(x[0] + " "));
        sp.appendChild(cell("b", "", String(x[1])));
        st.appendChild(sp);
      });
    var eb = $("tEr");
    eb.innerHTML = "";
    if (res.errors.length) {
      eb.hidden = false;
      res.errors.forEach(function (e) {
        eb.appendChild(cell("div", "", e));
      });
    }
    showErrs("t", res.errors.length);
    var tb = $("tBody");
    tb.innerHTML = "";
    out.rows.forEach(function (r) {
      var tr = document.createElement("tr");
      tr.className = r.first ? "first" : "";
      tr.appendChild(cell("td", "m", r.id));
      tr.appendChild(cell("td", "m", r.date));
      tr.appendChild(cell("td", "t", r.type));
      tr.appendChild(cell("td", "p", fmtT(r.points)));
      tr.appendChild(cell("td", "n", r.note));
      tr.appendChild(cell("td", "p", fmtT(r.medal)));
      tr.appendChild(cell("td", "n", r.ach ? "есть" : ""));
      tb.appendChild(tr);
    });
  }
  var sT = debounce(renderT);
  $("tIn").addEventListener("input", sT);
  var dBox = $("tDate");
  while (dBox.parentNode && !/дата турнира/i.test(dBox.textContent))
    dBox = dBox.parentNode;
  var oBox = dBox.cloneNode(true);
  oBox.querySelectorAll("[id]").forEach(function (el) {
    el.removeAttribute("id");
  });
  var oInp = oBox.querySelector("input");
  oInp.id = "tOrgs";
  oInp.type = "text";
  oInp.value = "";
  oInp.spellcheck = false;
  ["placeholder", "min", "max", "step"].forEach(function (a) {
    oInp.removeAttribute(a);
  });
  oBox.querySelectorAll("*").forEach(function (el) {
    if (!el.children.length && /дата турнира/i.test(el.textContent)) {
      el.textContent = "Организатор";
      if (el.hasAttribute("for")) el.setAttribute("for", "tOrgs");
    }
  });
  dBox.parentNode.insertBefore(oBox, dBox.nextSibling);
  $("tOrgs").value = lsGet("reka-in-tour-orgs") || "";
  $("tOrgs").addEventListener("input", function () {
    lsSet("reka-in-tour-orgs", this.value);
    renderT();
  });
  $("tDate").value = nowValue().slice(0, 10);
  $("tDate").addEventListener("input", renderT);
  $("tClear").addEventListener("click", function () {
    $("tIn").value = "";
    $("tOrgs").value = "";
    lsSet("reka-in-tour-orgs", "");
    $("tToast").textContent = "";
    renderT();
    $("tIn").focus();
  });
  $("tCopy").addEventListener("click", function () {
    var o = last.t || { rows: [] };
    if (!o.rows.length) {
      $("tToast").textContent = "Копировать пока нечего.";
      return;
    }
    var text = o.rows
      .map(function (r) {
        return [
          r.id,
          r.date,
          r.type,
          fmtT(r.points),
          r.note,
          fmtT(r.medal),
          r.ach ? "есть" : "",
        ].join("\t");
      })
      .join("\n");
    var done = function () {
      $("tToast").textContent = "Скопировано строк: " + o.rows.length;
    };
    var fb = function () {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.cssText = "position:fixed;opacity:0";
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try {
        ok = document.execCommand("copy");
      } catch (e) {}
      document.body.removeChild(ta);
      if (ok) done();
      else
        $("tToast").textContent =
          "Не получилось скопировать. Выдели таблицу и нажми Ctrl+C.";
    };
    if (navigator.clipboard && navigator.clipboard.writeText)
      navigator.clipboard.writeText(text).then(done, fb);
    else fb();
  });

  var COND = {
    survival: "Выжил",
    death: "Умер",
    win: "Победа",
    lose: "Проигрыш",
    participation: "Участие",
    "1round_peace_win": "1 раунд: мирный победил",
    "1round_peace_lose": "1 раунд: мирный проиграл",
    "1round_spy_correct": "1 раунд: шпион угадал",
    "1round_spy_wrong": "1 раунд: шпион не угадал (один)",
    "1round_spy_wrong_multi": "1 раунд: шпион не угадал (несколько)",
    multi_first: "Несколько раундов: 1 место",
    multi_second: "Несколько раундов: 2 место",
    multi_third: "Несколько раундов: остальные",
    team_win: "Победа команды",
    team_participation: "Участие в команде",
    gray_win: "Победа серой команды",
    gray_participation: "Участие серой команды",
    "1round_win": "1 раунд: победа",
    "1round_participation": "1 раунд: участие",
    first: "Больше всех отгадал",
    other: "Остальные",
    all_guessed: "Угадал все профессии",
  };
  function ruleLabel(code, who, cond, from, to) {
    if (who === "lead") {
      if (cond === "joint") return "Совместная игра";
      if (cond === "extra_roles") return "С дополнительными ролями";
      if (cond === "extra_rooms") return "Доп. комнаты, " + from + "+ игроков";
      var rg =
        from === to ? String(from) : to >= 999 ? from + "+" : from + "–" + to;
      return cond === "shp" ? "Шпионов: " + rg : "Игроков: " + rg;
    }
    if (code === "splu" && cond === "multi_first")
      return "Несколько раундов: больше всех очков";
    if (code === "splu" && cond === "multi_other")
      return "Несколько раундов: остальные";
    return COND[cond] || cond;
  }
  var rgrid = $("rulegrid");
  function ruleCard(f, title) {
    var c = document.createElement("div");
    c.className = "rule";
    c.setAttribute("data-for", f);
    c.appendChild(cell("h3", "", title));
    return c;
  }
  Object.keys(GAMES).forEach(function (code) {
    var card = ruleCard("g", GAMES[code].name);
    [
      ["lead", "Ведущему"],
      ["player", "Игрокам"],
    ].forEach(function (w) {
      var list = RULES.filter(function (r) {
        return r[0] === code && r[1] === w[0];
      });
      if (!list.length) return;
      card.appendChild(cell("div", "who", w[1]));
      var ul = document.createElement("ul");
      list.forEach(function (r) {
        var li = document.createElement("li");
        li.appendChild(
          cell("span", "", ruleLabel(code, r[1], r[2], r[3], r[4])),
        );
        li.appendChild(cell("b", "", huntFormat(r[5])));
        ul.appendChild(li);
      });
      card.appendChild(ul);
    });
    rgrid.appendChild(card);
  });

  var hc = ruleCard("h", "Охота");
  var hul = document.createElement("ul");
  [
    ["Дичь за день, максимум", "5"],
    ["Мыши за день, максимум", "5"],
    ["Охотников на мышей за день", "12"],
    ["Ведение: без баллов, считается отдельно", "0"],
    ["Таскающие, каждому", "2,5"],
    ["Дичь, если заняты все 12 мест на мышей", "10"],
  ].forEach(function (p) {
    var li = document.createElement("li");
    li.appendChild(cell("span", "", p[0]));
    li.appendChild(cell("b", "", p[1]));
    hul.appendChild(li);
  });
  hc.appendChild(hul);
  rgrid.appendChild(hc);

  var pc = ruleCard("h", "Жемчужная лавка");
  var pul = document.createElement("ul");
  [
    ["Активисты: от 40 баллов, топ-3", "2 жемчужины"],
    ["I уровень: 20–29 баллов", "1 жемчужина"],
    ["II уровень: от 30 баллов", "2 жемчужины"],
  ].forEach(function (p) {
    var li = document.createElement("li");
    li.appendChild(cell("span", "", p[0]));
    li.appendChild(cell("b", "", p[1]));
    pul.appendChild(li);
  });
  pc.appendChild(pul);
  rgrid.appendChild(pc);
  function listCard(f, title, items) {
    var c = ruleCard(f, title),
      ul = document.createElement("ul");
    items.forEach(function (p) {
      var li = document.createElement("li");
      li.appendChild(cell("span", "", p[0]));
      li.appendChild(cell("b", "", p[1]));
      ul.appendChild(li);
    });
    c.appendChild(ul);
    rgrid.appendChild(c);
  }
  listCard("h", "Турнир: медаль", [
    ["1 место", "4"],
    ["2 место", "3"],
    ["3–5 места", "2"],
    ["Участие", "1,5"],
    ["Организация", "2"],
    ["Ачивка «Кошки-мышки», дичи от", "18"],
    ["Таскающим, каждому", "2,5"],
  ]);
  listCard("h", "Одиночный турнир: обычные", [
    ["1–2 участника", "вечерняя охота"],
    ["3–5: 1 место", "15"],
    ["6–10: 1 место", "15"],
    ["6–10: 2–3 места", "10"],
    ["11+: 1–3 места", "15"],
    ["11+: 4–5 места", "10"],
    ["Остальные", "5"],
  ]);
  listCard("h", "Командный турнир: обычные", [
    ["1–2 команды", "вечерняя охота"],
    ["3–4: 1 место", "15"],
    ["5–7: 1 место", "15"],
    ["5–7: 2–3 места", "10"],
    ["8+: 1–3 места", "15"],
    ["8+: 4–5 места", "10"],
    ["Остальные", "5"],
  ]);
  var OZ_LS = { go: "reka-oz-go", ga: "reka-oz-ga" };
  function lsGet(k) {
    try {
      return localStorage.getItem(k);
    } catch (e) {
      return null;
    }
  }
  function lsSet(k, v) {
    try {
      localStorage.setItem(k, v);
    } catch (e) {}
  }
  $("oDate").value = nowValue().slice(0, 10);
  $("oGO").value = lsGet(OZ_LS.go) || "";
  $("oGA").value = lsGet(OZ_LS.ga) || "";
  var ozMode = lsGet("reka-oz-mode") === "sum" ? "sum" : "split";
  $("oSt").parentNode.insertAdjacentHTML(
    "beforeend",
    '<button class="btn" id="oMode" type="button"></button>',
  );
  function oModeLabel() {
    $("oMode").textContent = ozMode === "sum" ? "Отделить" : "Суммировать";
  }
  oModeLabel();
  $("oMode").addEventListener("click", function () {
    ozMode = ozMode === "sum" ? "split" : "sum";
    lsSet("reka-oz-mode", ozMode);
    oModeLabel();
    renderO();
  });
  function renderO() {
    var res = ozCompute(
      $("oIn").value,
      $("oDate").value || nowValue().slice(0, 10),
      { oral: $("oGO").value, active: $("oGA").value },
    );
    var shown =
      ozMode === "sum"
        ? { rows: ozSumRows(res.rows), errors: res.errors }
        : res;
    last.o = { f: ozFmt, rows: shown.rows };
    last.oRaw = res.rows;
    fill("o", shown, res.stats, ozFmt);
    renderOP();
  }
  function renderOP() {
    var rows = last.oRaw || [];
    var per = ozPeriod(rows);
    if (!last.zEdited) {
      $("zFrom").value = per ? per.from : "";
      $("zTo").value = per ? per.to : "";
    }
    var f = isoRu($("zFrom").value),
      t = isoRu($("zTo").value),
      wk = f && t ? f + " – " + t : f || t;
    var res = ozPearlsCompute(rows, wk);
    $("zOut").value = res.text;
    var st = $("zSt");
    st.innerHTML = "";
    res.stats.forEach(function (x) {
      var sp = document.createElement("span");
      sp.appendChild(document.createTextNode(x[0] + " "));
      sp.appendChild(cell("b", "", String(x[1])));
      st.appendChild(sp);
    });
    var tb = $("zAct");
    tb.innerHTML = "";
    var place = 0,
      prev = null;
    res.all.forEach(function (p) {
      if (p.pts !== prev) {
        place++;
        prev = p.pts;
      }
      var tr = document.createElement("tr");
      tr.className = p.tier || "none";
      tr.appendChild(cell("td", "n", String(place)));
      tr.appendChild(cell("td", "m", p.name));
      tr.appendChild(cell("td", "p", ozFmt(p.pts)));
      tr.appendChild(cell("td", "", p.label));
      tb.appendChild(tr);
    });
  }
  var sO = debounce(renderO);
  $("oIn").addEventListener("input", sO);
  $("oDate").addEventListener("input", renderO);
  $("oGO").addEventListener("change", function () {
    lsSet(OZ_LS.go, this.value);
    renderO();
  });
  $("oGA").addEventListener("change", function () {
    lsSet(OZ_LS.ga, this.value);
    renderO();
  });
  ["zFrom", "zTo"].forEach(function (id) {
    $(id).addEventListener("input", function () {
      last.zEdited = true;
      renderOP();
    });
  });
  $("zAuto").addEventListener("click", function () {
    last.zEdited = false;
    renderOP();
  });
  $("zCopy").addEventListener("click", function () {
    var o = $("zOut");
    if (!o.value) {
      $("zToast").textContent = "Копировать пока нечего.";
      return;
    }
    var done = function () {
      $("zToast").textContent = "Отчёт скопирован";
    };
    var fb = function () {
      o.select();
      try {
        document.execCommand("copy");
        done();
      } catch (e) {}
    };
    if (navigator.clipboard && navigator.clipboard.writeText)
      navigator.clipboard.writeText(o.value).then(done, fb);
    else fb();
  });
  $("oCopy").addEventListener("click", function () {
    copy("o");
  });
  $("oClear").addEventListener("click", function () {
    $("oIn").value = "";
    $("oToast").textContent = "";
    renderO();
    $("oIn").focus();
  });

  last.q = { rows: [] };
  $("qDate").value = nowValue().slice(0, 10);
  function renderQ() {
    var res = ozPartCompute(
      $("qIn").value,
      $("qDate").value || nowValue().slice(0, 10),
    );
    last.q = res;
    var st = $("qSt");
    st.innerHTML = "";
    if (res.rows.length)
      [
        ["Отчётов", ($("qIn").value.match(/^#\d+\s/gm) || []).length],
        ["Ошибок", res.errors.length],
      ].forEach(function (x) {
        var sp = document.createElement("span");
        sp.appendChild(document.createTextNode(x[0] + " "));
        sp.appendChild(cell("b", "", String(x[1])));
        st.appendChild(sp);
      });
    var eb = $("qEr");
    eb.innerHTML = "";
    res.errors.forEach(function (e) {
      eb.appendChild(cell("div", "", e));
    });
    showErrs("q", res.errors.length);
    var tb = $("qBody");
    tb.innerHTML = "";
    res.rows.forEach(function (r) {
      var tr = document.createElement("tr");
      tr.appendChild(cell("td", "m", r.id));
      tr.appendChild(cell("td", "m", r.date));
      tr.appendChild(cell("td", "t", r.type));
      tr.appendChild(cell("td", "p", ozFmt(r.points)));
      tr.appendChild(cell("td", "n", r.note));
      tb.appendChild(tr);
    });
  }
  var sQ = debounce(renderQ);
  $("qIn").addEventListener("input", sQ);
  $("qDate").addEventListener("input", renderQ);
  $("qClear").addEventListener("click", function () {
    $("qIn").value = "";
    $("qToast").textContent = "";
    renderQ();
    $("qIn").focus();
  });
  $("qCopy").addEventListener("click", function () {
    var o = last.q || { rows: [] };
    if (!o.rows.length) {
      $("qToast").textContent = "Копировать пока нечего.";
      return;
    }
    var text = o.rows
      .map(function (r) {
        return [r.id, r.date, r.type, ozFmt(r.points), r.note].join("\t");
      })
      .join("\n");
    var done = function () {
      $("qToast").textContent = "Скопировано строк: " + o.rows.length;
    };
    var fb = function () {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.cssText = "position:fixed;opacity:0";
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try {
        ok = document.execCommand("copy");
      } catch (e) {}
      document.body.removeChild(ta);
      if (ok) done();
      else
        $("qToast").textContent =
          "Не получилось скопировать. Выдели таблицу и нажми Ctrl+C.";
    };
    if (navigator.clipboard && navigator.clipboard.writeText)
      navigator.clipboard.writeText(text).then(done, fb);
    else fb();
  });

  function ozRuleItems(kind) {
    return OZ_GAMES.filter(function (g) {
      return g[1] === kind;
    }).map(function (g) {
      return [g[0] + " · " + g[2] + " " + g[5], ozFmt(g[3])];
    });
  }
  listCard("o", "Озорники: устные игры", ozRuleItems("o"));
  listCard("o", "Озорники: активные игры", ozRuleItems("a"));
  listCard("o", "Озорники: время", [
    ["За " + OZ_TIME.per + " минут", ozFmt(OZ_TIME.pts)],
  ]);
  listCard("o", "Озорники: жемчужная лавка", [
    ["Активисты, 6 жемчужин", "от 35 · топ-3"],
    ["I уровень: 15–24 балла", "2 жемчужины"],
    ["II уровень: от 25 баллов", "4 жемчужины"],
  ]);

  var clMode = lsGet("reka-clean-mode") === "split" ? "split" : "sum";
  $("cSt").parentNode.insertAdjacentHTML(
    "beforeend",
    '<button class="btn" id="cMode" type="button"></button>',
  );
  function cModeLabel() {
    $("cMode").textContent = clMode === "sum" ? "Отделить" : "Суммировать";
  }
  cModeLabel();
  $("cMode").addEventListener("click", function () {
    clMode = clMode === "sum" ? "split" : "sum";
    lsSet("reka-clean-mode", clMode);
    cModeLabel();
    renderC();
  });
  $("cDate").value = nowValue().slice(0, 10);
  function renderC() {
    var res = cleanCompute(
      $("cIn").value,
      $("cDate").value || nowValue().slice(0, 10),
    );
    var shown =
      clMode === "sum"
        ? { rows: clSumRows(res.rows), errors: res.errors }
        : res;
    last.cPos = res.pos;
    last.c = { f: ozFmt, rows: shown.rows };
    last.cRaw = res.rows;
    fill(
      "c",
      shown,
      res.count
        ? [
            [
              "Отчётов",
              res.count + (res.olds ? " (старых " + res.olds + ")" : ""),
            ],
            ["Ошибок", res.errors.length],
          ]
        : [],
      ozFmt,
    );
    renderCP();
  }
  function renderCP() {
    var rows = last.cRaw || [];
    var per = ozPeriod(rows);
    if (!last.kEdited) {
      $("kFrom").value = per ? per.from : "";
      $("kTo").value = per ? per.to : "";
    }
    var f = isoRu($("kFrom").value),
      t = isoRu($("kTo").value),
      wk = f && t ? f + " – " + t : f || t;
    var res = clPearlsCompute(rows, wk);
    $("kOut").value = res.text;
    var st = $("kSt");
    st.innerHTML = "";
    res.stats.forEach(function (x) {
      var sp = document.createElement("span");
      sp.appendChild(document.createTextNode(x[0] + " "));
      sp.appendChild(cell("b", "", String(x[1])));
      st.appendChild(sp);
    });
    var tb = $("kAct");
    tb.innerHTML = "";
    var place = 0,
      prev = null;
    res.all.forEach(function (p) {
      if (p.pts !== prev) {
        place++;
        prev = p.pts;
      }
      var tr = document.createElement("tr");
      tr.className = p.tier || "none";
      tr.appendChild(cell("td", "n", String(place)));
      tr.appendChild(cell("td", "m", p.name));
      tr.appendChild(cell("td", "p", ozFmt(p.pts)));
      tr.appendChild(cell("td", "", p.label));
      tb.appendChild(tr);
    });
  }
  var sC = debounce(renderC);
  $("cIn").addEventListener("input", sC);
  $("cDate").addEventListener("input", function () {
    last.kEdited = false;
    renderC();
  });
  ["kFrom", "kTo"].forEach(function (id) {
    $(id).addEventListener("input", function () {
      last.kEdited = true;
      renderCP();
    });
  });
  $("kAuto").addEventListener("click", function () {
    last.kEdited = false;
    renderCP();
  });
  $("kCopy").addEventListener("click", function () {
    var o = $("kOut");
    if (!o.value) {
      $("kToast").textContent = "Копировать пока нечего.";
      return;
    }
    var done = function () {
      $("kToast").textContent = "Отчёт скопирован";
    };
    var fb = function () {
      o.select();
      try {
        document.execCommand("copy");
        done();
      } catch (e) {}
    };
    if (navigator.clipboard && navigator.clipboard.writeText)
      navigator.clipboard.writeText(o.value).then(done, fb);
    else fb();
  });
  $("cCopy").addEventListener("click", function () {
    copy("c");
  });
  $("cClear").addEventListener("click", function () {
    $("cIn").value = "";
    $("cToast").textContent = "";
    renderC();
    $("cIn").focus();
  });
  listCard("c", "Новые отчёты", [
    ["1 балл: каждый унесённый", "1"],
    ["2 балла: каждый унесённый", "2"],
  ]);
  listCard("c", "Старые отчёты", [
    ["Лагерь", "2"],
    ["Подлагерь, Лес", "1"],
    ["Камышовые заросли (КЗ)", "3"],
    ["Поляна для тренировок (ПДТ)", "0,5"],
    ["Обход (ПДТО-У)", "2,5"],
    ["Пополнение Плакучей ивы", "2"],
  ]);
  var P = CL_PEARLS;
  listCard("c", "Чистка: жемчужная лавка", [
    ["Активисты: от " + P.min + " баллов, топ-3", pearlWord(P.act)],
    ["I уровень: " + P.l1 + "–" + (P.l2 - 1) + " баллов", pearlWord(P.p1)],
    ["II уровень: от " + P.l2 + " баллов", pearlWord(P.p2)],
  ]);

  function pearlWord(n) {
    var a = n % 10,
      b = n % 100;
    return (
      n +
      " " +
      (a === 1 && b !== 11
        ? "жемчужина"
        : a >= 2 && a <= 4 && (b < 12 || b > 14)
          ? "жемчужины"
          : "жемчужин")
    );
  }
  var tabs = document.querySelectorAll(".tab");
  function route(a) {
    var w =
      a === "g" || a === "h" || a === "o" || a === "c"
        ? a
        : location.hash === "#ozor" || location.hash === "#ozorniki"
          ? "o"
          : location.hash === "#clean"
            ? "c"
            : location.hash === "#hunt" || location.hash === "#tournament"
              ? "h"
              : "g";
    $("g").hidden = w !== "g";
    $("h").hidden = w !== "h";
    $("o").hidden = w !== "o";
    $("c").hidden = w !== "c";
    document.querySelectorAll(".rule").forEach(function (c) {
      c.hidden = c.getAttribute("data-for") !== w;
    });
    tabs.forEach(function (x) {
      x.setAttribute(
        "aria-selected",
        x.getAttribute("data-tab") === w ? "true" : "false",
      );
    });
  }
  window.addEventListener("hashchange", function () {
    route();
  });
  tabs.forEach(function (t) {
    t.addEventListener("click", function (e) {
      e.preventDefault();
      try {
        history.replaceState(null, "", t.getAttribute("href"));
      } catch (x) {}
      route(t.getAttribute("data-tab"));
    });
  });
  var SAVE_KEYS = {
    gIn: "reka-in-games",
    hIn: "reka-in-hunt",
    tIn: "reka-in-tour",
    oIn: "reka-in-ozor",
    qIn: "reka-in-ozor-part",
    cIn: "reka-in-clean",
  };
  Object.keys(SAVE_KEYS).forEach(function (id) {
    var el = $(id),
      key = SAVE_KEYS[id],
      saved = lsGet(key);
    if (saved) el.value = saved;
    el.addEventListener("input", function () {
      lsSet(key, el.value);
    });
    var clr = $(id.replace("In", "Clear"));
    if (clr)
      clr.addEventListener("click", function () {
        lsSet(key, "");
      });
  });
  route();
  renderG();
  renderH();
  renderT();
  renderO();
  renderQ();
  renderC();
})();