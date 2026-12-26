var OZ_TYPE = {
  games: "Проведение игр",
  part: "Игры озорников",
};
var OZ_MONTHS = {
  января: 0,
  февраля: 1,
  марта: 2,
  апреля: 3,
  мая: 4,
  июня: 5,
  июля: 6,
  августа: 7,
  сентября: 8,
  октября: 9,
  ноября: 10,
  декабря: 11,
};
var OZ_DATE_RE =
  /^(\d{1,2})\s+(января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря)(?:\s+(\d{4}))?\s*$/i;
var OZ_GAMES = [
  ["АБВГДейка", "o", 5, 1, 2, "р."],
  ["Аббревиатуры", "o", 5, 1, 2, "р."],
  ["Викторина", "o", 3, 2, 3, "р."],
  ["Выдумщики", "o", 3, 1.5, 2, "р."],
  ["Данетки", "o", 2, 1.5, 0, "р."],
  ["Каламбур", "o", 5, 2, 2, "р."],
  ["Ключ", "o", 5, 1, 2, "р."],
  ["Шифровальщики", "o", 3, 2, 3, "р."],
  ["Корзинка", "o", 10, 1, 2, "р."],
  ["Крах", "o", 5, 2, 3, "р."],
  ["Новая сказка", "o", 2, 1.5, 3, "кр."],
  ["Плюс/минус", "o", 5, 2, 2, "р."],
  ["Поле чудес", "o", 2, 1.5, 3, "р."],
  ["Потеряшки", "o", 5, 1.5, 2, "р."],
  ["Слова в слове", "o", 2, 1.5, 3, "р."],
  ["Словесный хоровод", "o", 2, 1.5, 3, "тем"],
  ["Табу", "o", 5, 1.5, 2, "р."],
  ["Арифметика", "o", 5, 2, 2, "р."],
  ["Внимательные глазки", "a", 5, 2, 3, "р."],
  ["Где же клад?", "a", 1, 1, 2, "р."],
  ["Гонки", "a", 1, 1, 3, "р."],
  ["Догонялки", "a", 2, 1, 3, "р."],
  ["Дуэль", "a", 1, 3, 3, "р."],
  ["Захват бабочки", "a", 1, 1, 2, "р."],
  ["Лабиринт", "a", 2, 1, 3, "р."],
  ["Липучки", "a", 5, 2, 2, "р."],
  ["Островок", "a", 1, 1, 2, "р."],
  ["Прятки", "a", 1, 3, 3, "р."],
  ["Третий лишний", "a", 1, 2, 2, "р."],
  ["Три в ряд", "a", 2, 1.5, 2, "р."],
  ["Цунами", "a", 2, 1, 2, "р."],
  ["Воссоздай кота", "a", 1, 1.5, 3, "р."],
];
var OZ_TIME = { per: 60, pts: 1.5 };
var OZ_TIME_TEXT =
  "Время: " + OZ_TIME.pts + " балла за " + OZ_TIME.per + " минут";
function ozKey(s) {
  return norm(s).replace(/ё/g, "е");
}
function ozGKey(s) {
  return ozKey(s)
    .replace(/[?*!.:]/g, "")
    .replace(/\s*\/\s*/g, "/")
    .replace(/\s+/g, " ")
    .trim();
}
var OZ_GMAP = {};
OZ_GAMES.forEach(function (g) {
  OZ_GMAP[ozGKey(g[0])] = g;
});
OZ_GMAP["плюс минус"] = OZ_GMAP["плюс/минус"];
OZ_GMAP["плюс-минус"] = OZ_GMAP["плюс/минус"];
function ozFmt(n) {
  return String(Math.round(Number(n) * 100) / 100).replace(".", ",");
}
function ozMinutes(line) {
  var r = line.match(/(\d{1,2})[:.](\d{2})\s*[-–—]\s*(\d{1,2})[:.](\d{2})/);
  if (r) {
    var d =
      Number(r[3]) * 60 + Number(r[4]) - (Number(r[1]) * 60 + Number(r[2]));
    if (d < 0) d += 1440;
    return String(d);
  }
  var m = line.match(/^Время\s*:?\s*(\d+)(?![\d:])/i);
  return m ? m[1] : null;
}
function ozDmy(m, year) {
  var y = m[3] || year;
  if (y.length === 2) y = "20" + y;
  return pad(m[1]) + "." + pad(m[2]) + "." + y;
}
var OZ_GAME_RE = "([^()\\[\\],;\\n]+?)\\s*\\(\\s*(\\d+(?:[.,]\\d+)?)\\s*\\)";
function ozParseGames(text) {
  var out = [],
    re = new RegExp(OZ_GAME_RE, "g"),
    m;
  while ((m = re.exec(text)) !== null) {
    var nm = m[1]
      .replace(/\*/g, "")
      .replace(/^[\s,;:]+/, "")
      .trim();
    if (nm) out.push({ name: nm, n: Number(m[2].replace(",", ".")) });
  }
  return out;
}

function ozPeople(line) {
  var out = [],
    re = /([^\[\]]*?)\s*\[(\d+)\]\s*(\(\s*и\s*\))?/gi,
    m;
  while ((m = re.exec(line)) !== null) {
    out.push({
      name: m[1].replace(/^[\s,;&+]*(?:и\s+)?/i, "").trim(),
      id: m[2],
      foreign: !!m[3],
    });
  }
  return out;
}

function ozCompute(text, defIso, opts) {
  opts = opts || {};
  var lines = String(text || "")
      .replace(/\u00a0/g, " ")
      .replace(/[\u200b-\u200d\ufeff]/g, "")
      .split(/\r?\n/),
    year = String(defIso || "").slice(0, 4) || String(new Date().getFullYear()),
    date = "",
    reports = [],
    cur = null,
    pend = null,
    pendForeign = false,
    skipped = 0,
    errors = [],
    rows = [],
    sumPts = 0,
    sumMin = 0,
    sumGames = 0,
    sumRounds = 0,
    bonusGot = {};
  lines.forEach(function (raw) {
    var line = raw.trim(),
      m;
    if (!line) return;
    if (/^(Север|Ветер)$/i.test(line)) {
      cur = null;
      pend = null;
      pendForeign = true;
      return;
    }
    if (OZ_DATE_RE.test(line)) {
      date = "";
      cur = null;
      pend = null;
      return;
    }
    if ((m = line.match(/^(\d{1,2})[.\/ ](\d{1,2})[.\/ ](\d{2,4})\s*$/))) {
      date = ozDmy(m, year);
      cur = null;
      pend = null;
      return;
    }
    if ((m = line.match(/^(.+?)\s*,\s*игры\s*\+?\s*$/i))) {
      cur = {
        legacy: true,
        name: m[1].trim(),
        id: m[1].trim(),
        watcher: "",
        mins: "",
        hasTime: false,
        gtext: "",
        date: date,
        state: "",
        pts: null,
        glines: [],
        rawLines: [raw],
      };
      reports.push(cur);
      return;
    }
    if (cur && cur.legacy && !/\[\d+\]\s*$/.test(line)) {
      if (
        /^(Баллы\s*:|След[ие]л[аи]?\s*:?|Врем[яи]\s*:)|\(\s*\d/i.test(line)
      )
        cur.rawLines.push(raw);
      if ((m = line.match(/^Баллы\s*:\s*(\d+(?:[.,]\d+)?)/i))) {
        cur.pts = Number(m[1].replace(",", "."));
        return;
      }
      if ((m = line.match(/^След[ие]л[аи]?\s*:?\s*(.+)$/i))) {
        cur.watcher = m[1].trim();
        return;
      }
      if (/^Врем[яи]\s*:/i.test(line)) {
        var mn0 = ozMinutes(line);
        cur.mins = mn0 === null ? "" : mn0;
        cur.hasTime = mn0 !== null;
        return;
      }
      if (/\(\s*\d/.test(line)) {
        cur.glines.push(line.replace(/^Недельные\s+игры\s*:\s*/i, ""));
        return;
      }
      return;
    }
    if (/^След[ие]л[аи]?(?:\s*:|\s+\S)/i.test(line)) {
      if (cur) {
        cur.rawLines.push(raw);
        cur.watcher = line.replace(/^След[ие]л[аи]?\s*:?\s*/i, "").trim();
      }
      return;
    }
    if (/^Врем[яи]\s*:/i.test(line)) {
      var mn = ozMinutes(line);
      if (cur) {
        cur.rawLines.push(raw);
        cur.mins = mn === null ? "" : mn;
        cur.hasTime = mn !== null;
      } else {
        pend = { mins: mn === null ? "" : mn, hasTime: mn !== null, raw: raw };
      }
      return;
    }
    if (/^Игры\s*:/i.test(line)) {
      if (cur) {
        cur.rawLines.push(raw);
        cur.gtext += " " + line.replace(/^[^:]*:\s*/, "");
        cur.state = "g";
      }
      return;
    }
    if (/\[\d+\]/.test(line)) {
      var ppl = ozPeople(line);
      if (ppl.length) {
        cur = {
          name: ppl
            .map(function (p) {
              return p.name;
            })
            .join(" и "),
          id: ppl[0].id,
          ppl: ppl,
          foreign: pendForeign,
          watcher: "",
          mins: pend ? pend.mins : "",
          hasTime: pend ? pend.hasTime : false,
          gtext: "",
          date: date,
          state: "",
          rawLines: pend ? [pend.raw, raw] : [raw],
        };
        pend = null;
        pendForeign = false;
        reports.push(cur);
        return;
      }
    }
    if (cur && cur.state === "g" && /\(\s*\d+(?:[.,]\d+)?\s*\)/.test(line)) {
      cur.rawLines.push(raw);
      cur.gtext += " " + line;
    }
  });

  reports.forEach(function (r, i) {
    if (!r.date && !r.foreign) {
      errors.push(
        "Отчёт №" +
          (i + 1) +
          " (" +
          (r.name || r.id) +
          "): нет даты, проверьте отчёт",
      );
      return;
    }
    if (r.legacy) {
      var tagL = "Отчёт №" + (i + 1) + " (" + r.name + ")";
      if (!r.hasTime) errors.push(tagL + ": не найдена строка «Время: N»");
      if (r.pts === null) {
        errors.push(tagL + ": не найдена строка «Баллы: N»");
        return;
      }
      rows.push({
        id: r.id,
        who: r.name,
        date: r.date,
        type: OZ_TYPE.games,
        report: (r.rawLines || []).join("\n"),
        reportTitle: "Отчёт " + r.name,
        points: r.pts,
        watch: r.watcher,
        mins: r.mins,
        note: r.glines.join("; "),
        games: ozParseGames(r.glines.join(" ")),
        count: ozParseGames(r.glines.join(" ")).length,
        lead: true,
        first: true,
      });
      sumPts += r.pts;
      ozParseGames(r.glines.join(" ")).forEach(function (g) {
        sumGames++;
        sumRounds += g.n;
      });
      sumMin += Number(r.mins) || 0;
      return;
    }
    var ppl = (r.ppl || []).filter(function (p) {
      return !p.foreign;
    });
    if (r.foreign || !ppl.length) {
      skipped++;
      return;
    }
    var tag = "Отчёт №" + (i + 1) + " (" + (r.name || r.id) + ")",
      wid = "";
    if (r.watcher) {
      var wm = r.watcher.match(/\[(\d+)\]/);
      if (wm) wid = wm[1];
      else
        errors.push(
          tag +
            ": у следящего «" +
            r.watcher +
            "» не указан ID, пиши «Следил: Имя [ID]»",
        );
    }
    if (!r.hasTime)
      errors.push(tag + ": не найдена строка «Время: чч:мм - чч:мм»");
    var gl = ozParseGames(r.gtext),
      rest = r.gtext
        .replace(new RegExp(OZ_GAME_RE, "g"), "")
        .replace(/[\s,;]+/g, "");
    if (rest)
      errors.push(
        tag +
          ": не распознана часть списка игр «" +
          rest +
          "», у каждой игры число раундов должно стоять в скобках",
      );
    if (!gl.length && !rest) errors.push(tag + ": не найден список игр");
    ppl.forEach(function (p, pi) {
      var pts = 0,
        parts = [],
        ok = [];
      gl.forEach(function (g) {
        var def = OZ_GMAP[ozGKey(g.name)];
        if (!def) {
          if (pi === 0)
            errors.push(
              tag + ": игры «" + g.name + "» нет в разбалловке, пропущена",
            );
          return;
        }
        var pp = Math.round((g.n / def[2]) * def[3] * 100) / 100,
          part = def[0] + " (" + ozFmt(g.n) + "): " + ozFmt(pp),
          chosen = def[1] === "o" ? opts.oral : opts.active,
          bk = p.id + "|" + def[1];
        pts += pp;
        if (
          chosen &&
          def[4] > 0 &&
          ozGKey(chosen) === ozGKey(def[0]) &&
          !bonusGot[bk]
        ) {
          bonusGot[bk] = true;
          pts += def[4];
          part += " +" + def[4] + " игра недели";
        }
        parts.push(part);
        ok.push({ name: def[0], n: g.n });
      });
      var tp =
        Math.round(((Number(r.mins) || 0) / OZ_TIME.per) * OZ_TIME.pts * 100) /
        100;
      if (tp) {
        pts += tp;
        parts.push(r.mins + " мин (" + ozFmt(tp) + ")");
      }
      pts = Math.round(pts * 100) / 100;
      rows.push({
        id: p.id,
        who: p.name,
        date: r.date,
        type: OZ_TYPE.games,
        report: (r.rawLines || []).join("\n"),
        reportTitle: "Отчёт " + (p.name || p.id),
        points: pts,
        watch: wid,
        mins: r.mins,
        note: parts.join(", "),
        games: ok,
        count: ok.length,
        lead: true,
        first: true,
      });
      sumPts += pts;
      if (pi === 0) {
        ok.forEach(function (g) {
          sumGames++;
          sumRounds += g.n;
        });
        sumMin += Number(r.mins) || 0;
      }
    });
  });
  if (!reports.length && String(text || "").trim())
    errors.push(
      "Не найдено ни одного отчёта. Первая строка отчёта должна выглядеть так: «Имя [ID]».",
    );
  var st = [
    ["Отчётов", reports.length - skipped],
    ["Игр", sumGames],
    ["Раундов", ozFmt(sumRounds)],
  ];
  if (skipped) st.push(["Иноплеменных пропущено", skipped]);
  st.push(["Ошибок", errors.length]);
  return {
    rows: rows,
    errors: errors,
    stats: reports.length ? st : [],
  };
}

function ozSumRows(rows) {
  var map = {},
    order = [];
  function key(d) {
    var p = String(d).slice(0, 10).split(".");
    return p[2] + p[1] + p[0];
  }
  rows.forEach(function (r) {
    var a = map[r.id];
    if (!a) {
      a = map[r.id] = {
        id: r.id,
        date: r.date,
        pts: 0,
        mins: 0,
        cnt: 0,
        watch: [],
        games: {},
        gorder: [],
      };
      order.push(r.id);
    }
    a.pts += Number(r.points) || 0;
    a.mins += Number(r.mins) || 0;
    a.cnt += Number(r.count) || 0;
    if (r.watch && a.watch.indexOf(r.watch) < 0) a.watch.push(r.watch);
    if (key(r.date) >= key(a.date)) a.date = r.date;
    (r.games || []).forEach(function (g) {
      if (!(g.name in a.games)) {
        a.games[g.name] = 0;
        a.gorder.push(g.name);
      }
      a.games[g.name] += g.n;
    });
  });
  return order.map(function (id) {
    var a = map[id];
    return {
      id: id,
      date: a.date,
      type: OZ_TYPE.games,
      report: rows
        .filter(function (r) {
          return r.id === id;
        })
        .map(function (r) {
          return r.report;
        })
        .filter(Boolean)
        .join("\n\n----------------\n\n"),
      reportTitle: "Отчёты озорника",
      points: Math.round(a.pts * 100) / 100,
      watch: a.watch.join(", "),
      mins: a.mins ? String(a.mins) : "",
      count: a.cnt,
      note: a.gorder
        .map(function (n) {
          return n + " (" + ozFmt(a.games[n]) + ")";
        })
        .join(", "),
      lead: true,
      first: true,
    };
  });
}

function ozPartCompute(text, defIso) {
  var lines = String(text || "")
      .replace(/\u00a0/g, " ")
      .replace(/[\u200b-\u200d\ufeff]/g, "")
      .split(/\r?\n/),
    year = String(defIso || "").slice(0, 4) || String(new Date().getFullYear()),
    date = isoRu(defIso || new Date().toISOString().slice(0, 10)),
    errors = [],
    map = {},
    order = [],
    state = "games";
  function dkey(d) {
    var p = d.split(".");
    return p[2] + p[1] + p[0];
  }
  lines.forEach(function (raw) {
    var line = raw.trim(),
      m;
    if (!line) return;
    if (/^#\d+\s/.test(line)) {
      state = "games";
      return;
    }
    if (/^(Жалоба\s*$|Ответить\s*\||Дата\s*$)/i.test(line)) return;
    if ((m = line.match(OZ_DATE_RE))) {
      date =
        pad(m[1]) +
        "." +
        pad(OZ_MONTHS[m[2].toLowerCase()] + 1) +
        "." +
        (m[3] || year);
      state = "games";
      return;
    }
    if ((m = line.match(/^(\d{1,2})[.\/](\d{1,2})(?:[.\/](\d{2,4}))?\s*$/))) {
      date = ozDmy(m, year);
      state = "games";
      return;
    }
    if (/^Баллы\s*\(общие\)/i.test(line)) {
      state = "total";
      return;
    }
    if (/^Баллы\s+за\s+игры/i.test(line)) {
      state = "games";
      return;
    }
    if (state !== "games") return;
    m = line.match(
      /^(.*?)\s*\[(\d+)\]\s*[-–—:=]?\s*(-?\d+(?:[.,]\d+)?)\s*(?:\([^)]*\))?\s*$/,
    );
    if (!m) {
      if (/\[\d+\]/.test(line))
        errors.push(
          "Строка не распознана: «" + line + "». Нужно «имя [ID] — число».",
        );
      return;
    }
    var id = m[2],
      v = Number(m[3].replace(",", ".")),
      a = map[id];
    if (!a) {
      a = map[id] = { id: id, name: "", byDate: {}, date: date, k: "" };
      order.push(id);
    }
    a.byDate[date] = v;
    if (m[1].trim()) a.name = m[1].trim();
    if (dkey(date) >= a.k) {
      a.k = dkey(date);
      a.date = date;
    }
  });
  var total = 0,
    rows = order.map(function (id) {
      var a = map[id],
        days = Object.keys(a.byDate),
        sum = 0;
      days.forEach(function (d) {
        sum += a.byDate[d];
      });
      var p = Math.round(sum * 100) / 100;
      total += p;
      return {
        id: id,
        date: a.date,
        type: OZ_TYPE.part,
        points: p,
        note: "",
        first: false,
      };
    });
  if (!rows.length && String(text || "").trim() && !errors.length)
    errors.push("Не найдено ни одной строки «имя [ID] — число».");
  return { rows: rows, errors: errors, total: Math.round(total * 100) / 100 };
}
function ozPeriod(rows) {
  var min = null,
    max = null;
  rows.forEach(function (r) {
    var p = String(r.date || "")
      .slice(0, 10)
      .split(".");
    if (p.length !== 3) return;
    var k = p[2] + "-" + p[1] + "-" + p[0];
    if (min === null || k < min) min = k;
    if (max === null || k > max) max = k;
  });
  return min ? { from: min, to: max } : null;
}

function ozPearlsCompute(rows, period) {
  period = String(period || "").replace(/\.\d{4}/g, "");
  var tot = {},
    order = [];
  rows.forEach(function (r) {
    var k = r.id || r.who;
    if (!k) return;
    if (!(k in tot)) {
      tot[k] = 0;
      order.push(k);
    }
    tot[k] += Number(r.points) || 0;
  });
  var people = order
    .map(function (k) {
      return { name: k, pts: Math.round(tot[k] * 100) / 100 };
    })
    .sort(function (a, b) {
      return b.pts - a.pts;
    });
  if (!people.length) return { text: "", all: [], stats: [] };
  var MINACT = 35,
    L1 = 15,
    L2 = 25,
    u = [];
  people.forEach(function (p) {
    if (p.pts >= MINACT && u.indexOf(p.pts) < 0) u.push(p.pts);
  });
  u.sort(function (a, b) {
    return b - a;
  });

  var thr = u.length ? Math.max(MINACT, u[Math.min(3, u.length) - 1]) : MINACT;
  function isAct(p) {
    return p.pts >= thr;
  }
  function names(f) {
    return people
      .filter(f)
      .map(function (p) {
        return p.name;
      })
      .join("\n");
  }
  function w1(p) {
    return !isAct(p) && p.pts >= L1 && p.pts < L2;
  }
  function w2(p) {
    return !isAct(p) && p.pts >= L2;
  }
  var text =
    "[u]Внесение жемчужин: активисты недели[/u]\n" +
    period +
    "\n[b]Мастера игр[/b]\n6 жемчужин\n" +
    names(isAct) +
    "\n\n[u]Внесение жемчужин: еженедельные задания[/u]\n" +
    period +
    "\n[b]Мастера игр[/b]\n2 жемчужины\n" +
    names(w1) +
    "\n4 жемчужины\n" +
    names(w2);
  var all = people.map(function (p) {
    return isAct(p)
      ? { name: p.name, pts: p.pts, tier: "a", label: "6 · активист" }
      : w2(p)
        ? { name: p.name, pts: p.pts, tier: "w2", label: "4" }
        : w1(p)
          ? { name: p.name, pts: p.pts, tier: "w1", label: "2" }
          : { name: p.name, pts: p.pts, tier: "", label: "—" };
  });
  var stats = [];
  return { text: text, all: all, stats: stats };
}

function ozPearlPanel() {
  return (
    '<section class="pane pearls"><div class="bar"><div class="label">Жемчужная лавка</div></div>' +
    '<div class="opts">' +
    '<div class="fld"><label class="label" for="zFrom">Период с</label><input class="field" id="zFrom" type="date"></div>' +
    '<div class="fld"><label class="label" for="zTo">Период по</label><input class="field" id="zTo" type="date"></div>' +
    "</div>" +
    '<button class="btn fancy" id="zAuto" type="button">Извлечь даты из отчётов</button><div class="stats" id="zSt"></div>' +
    '<div class="pgrid"><div class="pane"><div class="label">Сверка</div>' +
    '<div class="legend"><span class="lg a">Активист · 6 жемчужин</span><span class="lg w2">4 жемчужины</span><span class="lg w1">2 жемчужины</span></div>' +
    '<div class="tw"><table><thead><tr><th>Место</th><th>ID</th><th class="p">Баллы</th><th>Жемчужины</th></tr></thead><tbody id="zAct"></tbody></table></div></div>' +
    '<div class="pane"><div class="label">Отчёт</div><textarea id="zOut" readonly spellcheck="false" aria-label="Готовый отчёт"></textarea>' +
    '<button class="btn main wide" id="zCopy" type="button">Скопировать отчёт</button><div class="toast" id="zToast" role="status" aria-live="polite"></div></div></div></section>'
  );
}

function ozPartPanel() {
  return (
    '<section class="pane pearls" id="part"><div class="bar"><div class="label">Участники игр озорников</div></div>' +
    '<div class="pgrid"><div class="pane"><div class="label">Отчёт участников игр</div>' +
    '<textarea id="qIn" spellcheck="false" aria-label="Отчёт участников игр" placeholder="дд.мм.гг&#10;Баллы за игры:&#10;имя [айди] — н"></textarea>' +
    '<input id="qDate" type="date" hidden>' +
    '<button class="btn quiet" id="qClear" type="button">Очистить</button></div>' +
    '<div class="pane"><div class="bar"><div class="stats" id="qSt"></div></div><div class="errbar" id="qBar" hidden><button class="btn" id="qTog" type="button"></button></div><div class="errors" id="qEr" hidden></div>' +
    '<div class="tw"><table><thead><tr><th>ID</th><th>Дата</th><th>Тип деятельности</th><th class="p">Баллы</th><th>Примечание</th></tr></thead><tbody id="qBody"></tbody></table></div>' +
    '<button class="btn main wide" id="qCopy" type="button">Скопировать таблицу</button>' +
    '<div class="toast" id="qToast" role="status" aria-live="polite"></div></div></div></section>'
  );
}

function ozExtra() {
  function opts(kind) {
    return (
      '<option value="">— не выбрана —</option>' +
      OZ_GAMES.filter(function (g) {
        return g[1] === kind && g[4] > 0;
      })
        .map(function (g) {
          return (
            '<option value="' + g[0] + '">' + g[0] + " (+" + g[4] + ")</option>"
          );
        })
        .join("")
    );
  }
  return (
    '<div class="opts">' +
    '<input id="oDate" type="date" hidden>' +
    '<div class="fld"><label class="label" for="oGO">Устная игра недели</label><select class="field" id="oGO">' +
    opts("o") +
    "</select></div>" +
    '<div class="fld"><label class="label" for="oGA">Активная игра недели</label><select class="field" id="oGA">' +
    opts("a") +
    "</select></div>" +
    "</div>"
  );
}

function tourPanel() {
  return (
    '<section class="pane pearls" id="tour"><div class="bar"><div class="label">Турнир</div></div>' +
    '<div class="pgrid"><div class="pane"><div class="label">Отчёт турнира</div>' +
    '<textarea id="tIn" spellcheck="false" aria-label="Отчёт турнира"></textarea>' +
    '<div class="opts"><div class="fld"><label class="label" for="tDate">Дата турнира</label><input class="field" id="tDate" type="date"></div></div>' +
    '<button class="btn quiet" id="tClear" type="button">Очистить</button></div>' +
    '<div class="pane"><div class="bar"><div class="stats" id="tSt"></div></div><div class="errbar" id="tBar" hidden><button class="btn" id="tTog" type="button"></button></div><div class="errors" id="tEr" hidden></div>' +
    '<div class="tw"><table><thead><tr><th>ID</th><th>Дата</th><th>Тип деятельности</th><th class="p">Баллы</th><th>Примечание</th><th class="p">Медаль</th><th>Ачивка</th></tr></thead><tbody id="tBody"></tbody></table></div>' +
    '<button class="btn main wide" id="tCopy" type="button">Скопировать таблицу</button>' +
    '<div class="toast" id="tToast" role="status" aria-live="polite"></div></div></div></section>'
  );
}

function pearlPanel() {
  return (
    '<section class="pane pearls"><div class="bar"><div class="label">Жемчужная лавка</div></div>' +
    '<div class="opts">' +
    '<div class="fld"><label class="label" for="pFrom">Период с</label><input class="field" id="pFrom" type="date"></div>' +
    '<div class="fld"><label class="label" for="pTo">Период по</label><input class="field" id="pTo" type="date"></div>' +
    '</div>' +
    '<button class="btn fancy" id="pAuto" type="button">Извлечь даты из отчётов</button><div class="stats" id="pSt"></div>' +
    '<div class="pgrid"><div class="pane"><div class="label">Сверка</div><div class="legend"><span class="lg a">Активист · 2 жемчужины</span><span class="lg w2">Задание · 2</span><span class="lg w1">Задание · 1</span></div><div class="tw"><table><thead><tr><th>Место</th><th>ID</th><th class="p">Баллы</th><th>Жемчужины</th></tr></thead><tbody id="pAct"></tbody></table></div></div>' +
    '<div class="pane"><div class="label">Отчёт</div><textarea id="pOut" readonly spellcheck="false" aria-label="Готовый отчёт"></textarea><button class="btn main wide" id="pCopy" type="button">Скопировать отчёт</button><div class="toast" id="pToast" role="status" aria-live="polite"></div></div></div></section>'
  );
}