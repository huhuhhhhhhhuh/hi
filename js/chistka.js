      var CL_NEW = { 1: 1, 2: 2 };
      var CL_OLD = {
        camp: ["Лагерь", 2],
        sub: ["Подлагерь", 1],
        forest: ["Лес", 1],
        kz: ["КЗ", 3],
        pdt: ["ПДТ", 0.5],
        obhod: ["Обход", 2.5],
        ivy: ["Пополнение ПИ", 2],
      };
var CL_PEARLS = { min: 250, l1: 120, l2: 170, act: 2, p1: 2, p2: 4 };

      function clStrip(s) {
        return String(s)
          .replace(/\u00a0/g, " ")
          .replace(/[\u200b-\u200d\ufeff]/g, "")
          .replace(
            /\[\/?(?:b|i|u|s|code|color|size|url|center|justify|header|block|p|pad|font|hr|br)(?:=[^\]]*)?\]/gi,
            "",
          )
          .replace(/\*\*/g, "")
          .trim();
      }
      function clSection(name) {
        var n = name.toLowerCase().replace(/ё/g, "е").trim();
        if (/^подлагер/.test(n)) return "sub";
        if (/^лагер/.test(n)) return "camp";
        if (/^(пдто|обход)/.test(n)) return "obhod";
        if (/^(поляна для тренировок|пдт)/.test(n)) return "pdt";
        if (/^(кз|камышовые заросли)/.test(n)) return "kz";
        if (/^лес/.test(n)) return "forest";
        if (/^пополнение/.test(n)) return "ivy";
        return null;
      }
      function clHeader(line) {
        var s = clStrip(line)
          .replace(/^[•·\-–—*]\s*/, "")
          .replace(/^\d+\s*[.)]\s*/, "");
        var m = s.match(/^([^:：]{2,60}?)\s*[:：]\s*(.*)$/);
        if (!m) return null;
        var sec = clSection(m[1]);
        return sec ? { sec: sec, rest: m[2] } : null;
      }
      function clCount(text, sec) {
        var t = clStrip(text);
        if (!t) return 0;
        var toks = t.match(/\d+/g) || [];
        if (sec === "ivy" && toks.length === 1) {
          var v = Number(toks[0]);
          return v > 50 ? 1 : v;
        }
        if (/^[\d\s,;.]+$/.test(t)) return toks.length;
        return t.split(/[,;]/).filter(function (x) {
          return x.trim();
        }).length;
      }

      var CL_MON = {
        янв: 0, фев: 1, мар: 2, апр: 3, мая: 4, июн: 5,
        июл: 6, авг: 7, сен: 8, окт: 9, ноя: 10, дек: 11,
      };
      function clDate(s, year) {
        var t = String(s).replace(/ё/g, "е");
        if (/бал/i.test(t) || /\[\s*\d{3,8}\s*\]/.test(t) || t.length > 90) return null;
        var hasTime = /\d{1,2}:\d{2}/.test(t),
          m = t.match(/^(\d{1,2})[.\/](\d{1,2})[.\/](\d{2,4})\s*(?:г\.?)?$/);
        if (m) {
          var y0 = m[3].length === 2 ? "20" + m[3] : m[3];
          return pad(Number(m[1])) + "." + pad(Number(m[2])) + "." + y0;
        }
        m = t.match(OZ_DATE_RE);
        if (m)
          return pad(Number(m[1])) + "." + pad(OZ_MONTHS[m[2].toLowerCase()] + 1) + "." + (m[3] || year);
        if (!hasTime) return null;
        m = t.match(/(?:^|[\s,])(\d{1,2})[.\/](\d{1,2})[.\/](\d{2,4})(?=[\s,]|$)/);
        if (m) {
          var y1 = m[3].length === 2 ? "20" + m[3] : m[3];
          return pad(Number(m[1])) + "." + pad(Number(m[2])) + "." + y1;
        }
        m = t.match(
          /(?:^|[\s,])(\d{1,2})\s+(янв|фев|мар|апр|мая|июн|июл|авг|сен|окт|ноя|дек)[а-я]*\.?(?:\s+(\d{4}))?(?=[\s,]|$)/i,
        );
        if (m)
          return pad(Number(m[1])) + "." + pad(CL_MON[m[2].toLowerCase()] + 1) + "." + (m[3] || year);
        m = t.match(/(?:^|[\s,])(сегодня|вчера)(?=[\s,]|$)/i);
        if (m) {
          var d = new Date();
          if (/вчера/i.test(m[1])) d.setDate(d.getDate() - 1);
          return pad(d.getDate()) + "." + pad(d.getMonth() + 1) + "." + d.getFullYear();
        }
        return null;
      }

var CL_SUBLABEL = /^(?:ов|котята)$/;
function clAdd(r, sec, text) {
  var t = clStrip(text).replace(/^(?:ов|котята)\s*[:：]\s*/i, "");
  if (!t) return;
  if (sec === "ivy") {
    var nums = t.match(/\d+/g) || [];
    if (nums.length === 1) r.ivyN += Number(nums[0]) > 50 ? 1 : Number(nums[0]);
    else if (nums.length > 1) r.ivyN += nums.length;
    else
      r.ivyN += t.split(/[,;]/).filter(function (x) {
        return x.trim();
      }).length;
    return;
  }
  var numeric = /^[\d\s,;.]+$/.test(t),
    arr = numeric
      ? t.match(/\d+/g) || []
      : t
          .split(/[,;]/)
          .map(function (x) {
            return x.replace(/[.\s]+$/, "").trim();
          })
          .filter(Boolean),
    set = r.toks[sec] || (r.toks[sec] = { list: [] });
  arr.forEach(function (x) {
    if (numeric && (x.length < 3 || x.length > 8) && r.odd.indexOf(x) < 0)
      r.odd.push(x);
    set.list.push(x);
  });
}

function cleanCompute(text, defIso) {
  var raws = String(text || "").split(/\r?\n/),
    pos = 0,
    L = raws.map(function (raw) {
      var o = { raw: raw, s: clStrip(raw), pos: pos };
      pos += raw.length + 1;
      return o;
    }),
    year = String(defIso || "").slice(0, 4) || String(new Date().getFullYear()),
    curDate = isoRu(defIso),
    HDR = /^(?:#|(?=\d+\s+(?:\d{1,2}\s+[а-яё]+|вчера|сегодня)\s+в\s+\d{1,2}:\d{2}))(\d+)(?=\s|$)/i,
    reports = [],
    cur = null,
    com = null,
    comments = [],
    errors = [],
    rows = [],
    posMap = {},
    blocks = [],
    bi = -1;

  function addPos(key, a, b) {
    var arr = posMap[key] || (posMap[key] = []);
    for (var q = 0; q < arr.length; q++) if (arr[q][0] === a) return;
    arr.push([a, b]);
  }

  (function () {
    var b = null;
    L.forEach(function (o) {
      var m = o.s.match(HDR);
      if (m) {
        b = { num: m[1], lines: [], done: false };
        blocks.push(b);
        return;
      }
      if (!b || b.done || !o.s) return;
      if (/^ответить\s*\|/i.test(o.s)) {
        b.done = true;
        return;
      }
      if (/^(жалоба|дата)$/i.test(o.s)) return;
      b.lines.push(o.s);
    });
    blocks.forEach(function (x) {
      x.sig = x.lines.join("\n");
    });
  })();

  function ahead(i, test, n) {
    var seen = 0;
    for (var j = i + 1; j < L.length && seen < n; j++) {
      if (!L[j].s) continue;
      seen++;
      if (test(L[j].s)) return true;
    }
    return false;
  }
  function newReport(o) {
    var r = {
      kind: o.kind,
      id: o.id,
      date: curDate,
      label: com ? "#" + com.num : null,
      com: com,
      pos: com ? com.pos : o.pos,
      len: com ? com.len : o.len,
      toks: {},
      unk: [],
      odd: [],
      ivyN: 0,
      hist: false,
      shot: false,
      sec: null,
      ivy: false,
      rem: false,
      rawLines: o.rawLine !== undefined ? [o.rawLine] : [],
    };
    if (com) {
      com.hasReport = true;
      com.n++;
    }
    reports.push(r);
    return r;
  }

  for (var i = 0; i < L.length; i++) {
    var s = L[i].s,
      m;
    if (!s) continue;

    if ((m = s.match(HDR))) {
      bi++;
      cur = null;
      var b = blocks[bi],
        isDup = false;
      for (var j = 0; j < bi; j++)
        if (blocks[j].num === b.num && blocks[j].sig === b.sig) isDup = true;
      com = {
        num: b.num,
        pos: L[i].pos,
        len: L[i].raw.length,
        hasReport: false,
        n: 0,
        dup: isDup,
        lines: [],
        rawLines: [L[i].raw],
      };
      comments.push(com);
      var dh = clDate(s, year);
      if (dh) curDate = dh;
      continue;
    }
    if (/^(жалоба|дата)$/i.test(s)) continue;
    if (/^ответить\s*\|/i.test(s)) {
      if (com) com.rawLines.push(L[i].raw);
      cur = null;
      com = null;
      continue;
    }
    if (com) {
      com.lines.push(s);
      com.rawLines.push(L[i].raw);
    }

    var dt = clDate(s, year);
    if (dt) {
      curDate = dt;
      continue;
    }

    m = s.match(/^(?:1\s*[.)]\s*)?(.*?)\s*\[\s*(\d{3,8})\s*\]\s*[.,;]*$/);
    if (
      m &&
      (/^1\s*[.)]/.test(s) ||
        ahead(i, function (t) { return /^2\s*[.)]/.test(t) || !!clHeader(t); }, 3))
    ) {
      cur = newReport({ kind: "old", id: m[2], pos: L[i].pos, len: L[i].raw.length });
      continue;
    }
    m = s.match(/^(?:(?:ваш\s+)?(?:id|айди|ид)\s*[:#№]?\s*)?\[?(\d{3,8})\]?$/i);
    if (m && ahead(i, function (t) { return /^[•·\-–—*\s]*[12]\s*бал/i.test(t); }, 2)) {
      cur = newReport({ kind: "new", id: m[1], pos: L[i].pos, len: L[i].raw.length, rawLine: L[i].raw });
      continue;
    }
    if (!cur) continue;

    if (cur.kind === "new") {

      var s2 = s.replace(/^[•·\-–—*]\s*/, "");
      if (/^[•·\-–—*\s]*[12]\s*бал/i.test(s2)) {
        cur.rawLines.push(L[i].raw);
        var re = /([12])\s*бал{1,2}[а-яё]*\s*[:：=]?\s*([-–—])?\s*(\d+)?/gi,
          mm;
        while ((mm = re.exec(s2)) !== null) {
          var pk = "p" + mm[1];
          if (mm[3] !== undefined) cur[pk] = Number(mm[3]);
          else if (mm[2] && cur[pk] === undefined) cur[pk] = 0;
        }
        continue;
      }
      if (/^[•·\-–—*\s]*скриншот(?:ы)?(?:\s+(?:истории|отч[её]та))?\s*[:：]?$/i.test(s)) {
        cur.rawLines.push(L[i].raw);
        cur.shot = true;
        cur.inScreenshot = true;
        continue;
      }
      if (/^[•·\-–—*\s]*(?:пополнение\s+ив(?:ы|у)?|принос\w*\s+кот)/i.test(s)) {
        cur.rawLines.push(L[i].raw);
        cur.ivy = true;
        cur.inScreenshot = false;
        continue;
      }
      if (/^[•·\-–—*\s]*пополнение\s+удал/i.test(s)) {
        cur.rawLines.push(L[i].raw);
        cur.rem = true;
        cur.inScreenshot = false;
        continue;
      }

      if (cur.inScreenshot && /(?:https?:\/\/|\[?photo[-_]|\b(?:attachment|image|img)[=:])/i.test(L[i].raw)) {
        cur.rawLines.push(L[i].raw);
        continue;
      }
      cur.inScreenshot = false;
      continue;
    }
    var h = clHeader(L[i].raw);
    if (h) {
      cur.sec = h.sec;
      if (h.rest) clAdd(cur, h.sec, h.rest);
      continue;
    }
    if (/^(?:\d+\s*[.)]\s*)?истори/i.test(s)) {
      cur.hist = true;
      cur.sec = null;
      continue;
    }
    if (/^[234]\s*[.)]/.test(s)) {
      cur.sec = null;
      continue;
    }
    var uh = s.match(/^[•·\-–—*\s]*(?:\d+\s*[.)]\s*)?([^\s:：\d\[\]][^:：\[\]]{0,28}?)\s*[:：]\s*(.*)$/);
    if (uh && !/медал/i.test(uh[1]) && !CL_SUBLABEL.test(norm(uh[1]))) {
      var un = uh[1].trim();
      cur.sec = "?" + un;
      if (cur.unk.indexOf(un) < 0) cur.unk.push(un);
      continue;
    }
    if (/^(отправлено|переслано|ответ на)/i.test(s) || /^\d{1,2}:\d{2}$/.test(s)) continue;
    if (
      /[а-яёa-z]/i.test(s) &&
      !/[,;:]/.test(s) &&
      ahead(i, function (t) { return !!clDate(t, year) || /^\d{1,2}:\d{2}/.test(t); }, 1)
    )
      continue;
    if (cur.sec && cur.sec.charAt(0) !== "?") clAdd(cur, cur.sec, s);
  }

  var nNew = 0,
    nOld = 0,
    seenNew = {};
  reports.forEach(function (r, idx) {
    var label = r.label || "№" + (idx + 1),
      tag = label + " [" + r.id + "]",
      pts = 0,
      units = [],
      extras = [],
      bad = [],
      soft = [];
    addPos(label, r.pos, r.pos + r.len);

    if (r.com && r.com.dup)
      soft.push("такой же комментарий уже был выше, баллы посчитаны повторно");
    if (r.com && r.com.n > 1)
      soft.push("в комментарии найдено отчётов: " + r.com.n + ", проверь, что разбор не ошибся");

    if (r.kind === "new") {
      nNew++;
      if (r.p1 === undefined && r.p2 === undefined)
        bad.push("нет строк «1 балл» и «2 балла»");
      if (!r.shot) bad.push("нет скриншота");
      if (bad.length) {
        errors.push(tag + ": " + bad.join("; ") + " — баллы не начислены");
        return;
      }

      var a = r.p1 || 0,
        bb = r.p2 || 0;
      pts = a * CL_NEW[1] + bb * CL_NEW[2];
      if (a) units.push(["1 балл", a]);
      if (bb) units.push(["2 балла", bb]);
      if (r.ivy) extras.push("ива");
      if (r.rem) extras.push("удалёнки");
    } else {
      nOld++;
      if (!r.hist) bad.push("нет строки «История»");
      Object.keys(CL_OLD).forEach(function (key) {
        var n = key === "ivy" ? r.ivyN : r.toks[key] ? r.toks[key].list.length : 0;
        if (!n) return;
        pts += n * CL_OLD[key][1];
        units.push([CL_OLD[key][0], n]);
      });
      if (r.odd.length) soft.push("странные ID: " + r.odd.join(", "));
      r.unk.forEach(function (u) {
        soft.push("раздел «" + u + "» не входит в разбалловку, не засчитан");
      });
      if (!bad.length && !pts) bad.push("унесённых не найдено");
      if (bad.length) {
        errors.push(tag + ": " + bad.join("; ") + " — баллы не начислены");
        return;
      }
    }
    if (soft.length)
      errors.push(tag + ": " + soft.join("; ") + ", перепроверьте");
    rows.push({
      id: r.id,
      date: r.date,
      type: "Чистка локаций",
      report: r.kind === "new"
        ? r.rawLines.join("\n")
        : r.com && r.com.rawLines
          ? r.com.rawLines.join("\n")
          : text.slice(r.pos, r.pos + r.len),
      reportTitle: label,
      points: pts,
      units: units,
      extras: extras,
      note: clNote(units, extras, 0),
      first: true,
    });
  });

  comments.forEach(function (c) {
    if (c.hasReport) return;
    var t = c.lines.join(" ");
    if (!t.replace(/[+\s.\-–—]/g, "") || /медал/i.test(t)) return;
    var key = "#" + c.num;
    addPos(key, c.pos, c.pos + c.len);
    errors.push(
      key + ": не распознан отчёт, проверь строку «1. Имя [ID]» и разделы — баллы не начислены",
    );
  });
  if (!reports.length && !comments.length && String(text || "").trim())
    errors.push("Не найдено ни одного отчёта. Первая строка: «1. Имя [ID]» или ID с «1 балл / 2 балла».");

  return {
    rows: rows,
    errors: errors,
    count: reports.length,
    news: nNew,
    olds: nOld,
    pos: posMap,
  };
}
      function clNote(units, extras, reports) {
        var p = [];
        if (reports) p.push("отчётов: " + reports);
        units.forEach(function (u) {
          p.push(u[0] + ": " + ozFmt(u[1]));
        });
        if (extras.length) p.push("доп.: " + extras.join(", "));
        return p.join("; ");
      }
      function clSumRows(rows) {
        var map = {},
          order = [];
        function key(d) {
          var p = String(d).slice(0, 10).split(".");
          return p[2] + p[1] + p[0];
        }
        rows.forEach(function (r) {
          var a = map[r.id];
          if (!a) {
            a = map[r.id] = { date: r.date, pts: 0, n: 0, units: {}, uorder: [], extras: [] };
            order.push(r.id);
          }
          a.pts += Number(r.points) || 0;
          a.n++;
          if (key(r.date) >= key(a.date)) a.date = r.date;
          (r.units || []).forEach(function (u) {
            if (!(u[0] in a.units)) {
              a.units[u[0]] = 0;
              a.uorder.push(u[0]);
            }
            a.units[u[0]] += u[1];
          });
          (r.extras || []).forEach(function (e) {
            if (a.extras.indexOf(e) < 0) a.extras.push(e);
          });
        });
        return order.map(function (id) {
          var a = map[id];
          return {
            id: id,
            date: a.date,
            type: "Чистка локаций",
            points: Math.round(a.pts * 100) / 100,
            report: rows
              .filter(function (r) { return r.id === id && r.report; })
              .map(function (r) { return r.report; })
              .filter(Boolean)
              .join("\n\n----------------\n\n"),
            reportTitle: "Отчёты чистки",
            note: clNote(
              a.uorder.map(function (n) {
                return [n, a.units[n]];
              }),
              a.extras,
              a.n,
            ),
            first: true,
          };
        });
      }
      function clPearlsCompute(rows, period) {
        var tot = {},
          order = [];
        rows.forEach(function (r) {
          if (!(r.id in tot)) {
            tot[r.id] = 0;
            order.push(r.id);
          }
          tot[r.id] += Number(r.points) || 0;
        });
        var people = order
          .map(function (k) {
            return { name: k, pts: Math.round(tot[k] * 100) / 100 };
          })
          .sort(function (a, b) {
            return b.pts - a.pts;
          });
        if (!people.length) return { text: "", all: [], stats: [] };
        var P = CL_PEARLS,
          u = [];
        people.forEach(function (p) {
          if (p.pts >= P.min && u.indexOf(p.pts) < 0) u.push(p.pts);
        });
        u.sort(function (a, b) {
          return b - a;
        });
        var thr = u.length ? Math.max(P.min, u[Math.min(3, u.length) - 1]) : P.min;
        function isAct(p) {
          return p.pts >= thr;
        }
        function w1(p) {
          return !isAct(p) && p.pts >= P.l1 && p.pts < P.l2;
        }
        function w2(p) {
          return !isAct(p) && p.pts >= P.l2;
        }
        function names(f) {
          return people
            .filter(f)
            .map(function (p) {
              return p.name;
            })
            .join("\n");
        }
        var text =
          "[u]Внесение жемчужин: активисты недели[/u]\n" + period +
          "\n[b]Чистка локаций[/b]\n" + P.act + " жемчужины\n" + names(isAct) +
          "\n\n[u]Внесение жемчужин: еженедельные задания[/u]\n" + period +
          "\n[b]Чистка локаций[/b]\n" + P.p1 + " жемчужины\n" + names(w1) +
          "\n" + P.p2 + " жемчужины\n" + names(w2);
        var all = people.map(function (p) {
          return isAct(p)
            ? { name: p.name, pts: p.pts, tier: "a", label: P.act + " · активист" }
            : w2(p)
              ? { name: p.name, pts: p.pts, tier: "w2", label: P.p2 + " · II уровень" }
              : w1(p)
                ? { name: p.name, pts: p.pts, tier: "w1", label: P.p1 + " · I уровень" }
                : { name: p.name, pts: p.pts, tier: "", label: "—" };
        });
        return {
          text: text,
          all: all,
          stats: [
            ["Активистов", people.filter(isAct).length],
            ["Порог", ozFmt(thr)],
            ["I уровень, " + P.p1 + " жемчужины", people.filter(w1).length],
            ["II уровень, " + P.p2 + " жемчужины", people.filter(w2).length],
          ],
        };
      }
      function cleanPearlPanel() {
        return (
          '<section class="pane pearls"><div class="bar"><div class="label">Жемчужная лавка</div></div>' +
          '<div class="row prow"><label class="label" for="kFrom">Период с</label><input class="field" id="kFrom" type="date">' +
          '<label class="label" for="kTo">по</label><input class="field" id="kTo" type="date">' +
          '<button class="btn quiet" id="kAuto" type="button">По отчётам</button></div><div class="stats" id="kSt"></div>' +
          '<div class="pgrid"><div class="pane"><div class="label">Сверка</div>' +
          '<div class="legend"><span class="lg a">Активист · 2 жемчужины</span><span class="lg w2">II уровень · 4</span><span class="lg w1">I уровень · 2</span></div>' +
          '<div class="tw"><table><thead><tr><th>Место</th><th>ID</th><th class="p">Баллы</th><th>Жемчужины</th></tr></thead><tbody id="kAct"></tbody></table></div></div>' +
          '<div class="pane"><div class="label">Отчёт</div><textarea id="kOut" readonly spellcheck="false" aria-label="Готовый отчёт"></textarea>' +
          '<button class="btn main wide" id="kCopy" type="button">Скопировать отчёт</button><div class="toast" id="kToast" role="status" aria-live="polite"></div></div></div></section>'
        );
      }
function cleanExtra() {
  return '<div class="opts"><div class="fld"><label class="label" for="cDate">Дата последнего обновлённого отчёта</label><input class="field" id="cDate" type="date"></div></div>';
}

