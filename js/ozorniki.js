// Логика вкладки «Озорники»
      /* ---------- Озорники ---------- */
      var OZ_TYPE = {
        games: "Проведение игр",
        part: "Игры озорников",
      };
      var OZ_MONTHS = {
        января: 0, февраля: 1, марта: 2, апреля: 3, мая: 4, июня: 5,
        июля: 6, августа: 7, сентября: 8, октября: 9, ноября: 10, декабря: 11,
      };
      var OZ_DATE_RE =
        /^(\d{1,2})\s+(января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря)(?:\s+(\d{4}))?\s*$/i;
      /* разбалловка игр: [название, вид (o устная / a активная),
         раундов, баллов за эти раунды, надбавка игры недели, единица] */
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
          var nm = m[1].replace(/\*/g, "").replace(/^[\s,;:]+/, "").trim();
          if (nm) out.push({ name: nm, n: Number(m[2].replace(",", ".")) });
        }
        return out;
      }

      /* Формат отчёта озорника:
         Имя [ID]
         Время: чч:мм - чч:мм
         Следил: Имя [ID]        (если есть)
         Игры: Игра (раунды) Игра (раунды)
         Баллы за игру = раунды ÷ норма раундов × баллы по разбалловке.
         opts.oral / opts.active — игра недели: надбавка +2/+3 один раз
         за вид на каждого озорника. */
      function ozCompute(text, defIso, opts) {
        opts = opts || {};
        var lines = String(text || "")
            .replace(/\u00a0/g, " ")
            .replace(/[\u200b-\u200d\ufeff]/g, "")
            .split(/\r?\n/),
          year = String(defIso || "").slice(0, 4) || String(new Date().getFullYear()),
          date = isoRu(defIso),
          reports = [],
          cur = null,
          errors = [],
          rows = [],
          sumPts = 0,
          sumMin = 0,
          bonusGot = {};
        lines.forEach(function (raw) {
          var line = raw.trim(),
            m;
          if (!line) return;
          if ((m = line.match(OZ_DATE_RE))) {
            date =
              pad(m[1]) +
              "." +
              pad(OZ_MONTHS[m[2].toLowerCase()] + 1) +
              "." +
              (m[3] || year);
            cur = null;
            return;
          }
          if ((m = line.match(/^(\d{1,2})[.\/](\d{1,2})(?:[.\/](\d{2,4}))?\s*$/))) {
            date = ozDmy(m, year);
            cur = null;
            return;
          }
          if (cur) cur.rawLines.push(raw);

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
          if (/^След[ие]л[аи]?\s*:/i.test(line)) {
            if (cur) cur.watcher = line.replace(/^[^:]*:\s*/, "").trim();
            return;
          }
          if (/^Врем[яи]\s*:/i.test(line)) {
            if (cur) {
              var mn = ozMinutes(line);
              cur.mins = mn === null ? "" : mn;
              cur.hasTime = mn !== null;
            }
            return;
          }
          if (/^Игры\s*:/i.test(line)) {
            if (cur) {
              cur.gtext += " " + line.replace(/^[^:]*:\s*/, "");
              cur.state = "g";
            }
            return;
          }
          if ((m = line.match(/^(.*?)\s*\[(\d+)\]\s*$/))) {
            cur = {
              name: m[1].trim(),
              id: m[2],
              watcher: "",
              mins: "",
              hasTime: false,
              gtext: "",
              date: date,
              state: "",
              rawLines: [raw],
            };
            reports.push(cur);
            return;
          }
          if (cur && cur.state === "g") cur.gtext += " " + line;
        });

        reports.forEach(function (r, i) {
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
              date: r.date + " 12:00:00",
              type: OZ_TYPE.games,
              report: (r.rawLines || []).join("\n"),
              reportTitle: "Отчёт " + r.name,
              points: r.pts,
              watch: r.watcher,
              mins: r.mins,
              note: r.glines.join("; "),
              games: ozParseGames(r.glines.join(" ")),
              lead: true,
              first: true,
            });
            sumPts += r.pts;
            sumMin += Number(r.mins) || 0;
            return;
          }
          var tag = "Отчёт №" + (i + 1) + " (" + (r.name || r.id) + ")",
            wid = "";
          if (r.watcher) {
            var wm = r.watcher.match(/\[(\d+)\]/);
            if (wm) wid = wm[1];
            else
              errors.push(
                tag + ": у следящей «" + r.watcher + "» не указан ID, пиши «Следил: Имя [ID]»",
              );
          }
          if (!r.hasTime) errors.push(tag + ": не найдена строка «Время: чч:мм - чч:мм»");
          var gl = ozParseGames(r.gtext),
            rest = r.gtext
              .replace(new RegExp(OZ_GAME_RE, "g"), "")
              .replace(/[\s,;]+/g, "");
          if (rest)
            errors.push(
              tag + ": не поняла часть списка игр «" + rest + "», у каждой игры число раундов должно стоять в скобках",
            );
          if (!gl.length && !rest) errors.push(tag + ": не найден список игр");
          var pts = 0,
            parts = [],
            ok = [],
            key = r.id;
          gl.forEach(function (g) {
            var def = OZ_GMAP[ozGKey(g.name)];
            if (!def) {
              errors.push(tag + ": игры «" + g.name + "» нет в разбалловке, пропустила");
              return;
            }
            var p = Math.round(((g.n / def[2]) * def[3]) * 100) / 100,
              part = def[0] + " (" + ozFmt(g.n) + "): " + ozFmt(p),
              chosen = def[1] === "o" ? opts.oral : opts.active,
              bk = key + "|" + def[1];
            pts += p;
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
          pts = Math.round(pts * 100) / 100;
          rows.push({
            id: r.id,
            who: r.name,
            date: r.date + " 12:00:00",
            type: OZ_TYPE.games,
            report: (r.rawLines || []).join("\n"),
            reportTitle: "Отчёт " + (r.name || r.id),
            points: pts,
            watch: wid,
            mins: r.mins,
            note: parts.join(", "),
            games: ok,
            lead: true,
            first: true,
          });
          sumPts += pts;
          sumMin += Number(r.mins) || 0;
        });
        if (!reports.length && String(text || "").trim())
          errors.push(
            "Не найдено ни одного отчёта. Первая строка отчёта должна выглядеть так: «Имя [ID]».",
          );
        return {
          rows: rows,
          errors: errors,
          stats: reports.length
            ? [
                ["Отчётов", reports.length],
                ["Ошибок", errors.length],
              ]
            : [],
        };
      }

      /* Участники игр озорников:
         дд.мм.гг
         Баллы за игры:
         имя [ID] — число
         Баллы суммируются по каждому ID. */
      /* суммирование: одна строка на озорника */
      function ozSumRows(rows) {
        var map = {}, order = [];
        function key(d) {
          var p = String(d).slice(0, 10).split(".");
          return p[2] + p[1] + p[0];
        }
        rows.forEach(function (r) {
          var a = map[r.id];
          if (!a) {
            a = map[r.id] = { id: r.id, date: r.date, pts: 0, mins: 0, watch: [], games: {}, gorder: [] };
            order.push(r.id);
          }
          a.pts += Number(r.points) || 0;
          a.mins += Number(r.mins) || 0;
          if (r.watch && a.watch.indexOf(r.watch) < 0) a.watch.push(r.watch);
          if (key(r.date) >= key(a.date)) a.date = r.date;
          (r.games || []).forEach(function (g) {
            if (!(g.name in a.games)) { a.games[g.name] = 0; a.gorder.push(g.name); }
            a.games[g.name] += g.n;
          });
        });
        return order.map(function (id) {
          var a = map[id];
          return {
            id: id,
            date: a.date,
            type: OZ_TYPE.games,
            report: rows.filter(function (r) { return r.id === id; }).map(function (r) { return r.report; }).filter(Boolean).join("\n\n----------------\n\n"),
            reportTitle: "Отчёты озорника",
            points: Math.round(a.pts * 100) / 100,
            watch: a.watch.join(", "),
            mins: a.mins ? String(a.mins) : "",
            note: a.gorder.map(function (n) { return n + " (" + ozFmt(a.games[n]) + ")"; }).join(", "),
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
          date = isoRu(defIso),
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
          /* шапка комментария форума: «#12 2 августа в 15:39 @ Имя», «Жалоба», «Ответить | …» */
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
              errors.push("Строка не распознана: «" + line + "». Нужно «имя [ID] — число».");
            return;
          }
          var id = m[2],
            v = Number(m[3].replace(",", ".")),
            a = map[id];
          if (!a) {
            a = map[id] = { id: id, name: "", byDate: {}, date: date, k: "" };
            order.push(id);
          }
          /* один ID в один день дважды (дубль комментария) — берём последнее значение */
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
              note: a.name + (days.length > 1 ? " · дней: " + days.length : ""),
              first: false,
            };
          });
        if (!rows.length && String(text || "").trim() && !errors.length)
          errors.push("Не найдено ни одной строки «имя [ID] — число».");
        return { rows: rows, errors: errors, total: Math.round(total * 100) / 100 };
      }
      function ozPeriod(rows) {
        var min = null, max = null;
        rows.forEach(function (r) {
          var p = String(r.date || "").slice(0, 10).split(".");
          if (p.length !== 3) return;
          var k = p[2] + "-" + p[1] + "-" + p[0];
          if (min === null || k < min) min = k;
          if (max === null || k > max) max = k;
        });
        return min ? { from: min, to: max } : null;
      }

      function ozPearlsCompute(rows, period) {
        var tot = {}, order = [];
        rows.forEach(function (r) {
          var k = r.id || r.who;
          if (!k) return;
          if (!(k in tot)) { tot[k] = 0; order.push(k); }
          tot[k] += Number(r.points) || 0;
        });
        var people = order
          .map(function (k) { return { name: k, pts: Math.round(tot[k] * 100) / 100 }; })
          .sort(function (a, b) { return b.pts - a.pts; });
        if (!people.length) return { text: "", all: [], stats: [] };
        var MINACT = 35, L1 = 15, L2 = 25, u = [];
        people.forEach(function (p) {
          if (p.pts >= MINACT && u.indexOf(p.pts) < 0) u.push(p.pts);
        });
        u.sort(function (a, b) { return b - a; });
        /* активисты: три высших результата от 35 баллов, при равных баллах попадают все;
           активисты в еженедельные задания не попадают */
        var thr = u.length ? Math.max(MINACT, u[Math.min(3, u.length) - 1]) : MINACT;
        function isAct(p) { return p.pts >= thr; }
        function names(f) {
          return people.filter(f).map(function (p) { return p.name; }).join("\n");
        }
        function w1(p) { return !isAct(p) && p.pts >= L1 && p.pts < L2; }
        function w2(p) { return !isAct(p) && p.pts >= L2; }
        var text =
          "[u]Внесение жемчужин: активисты недели[/u]\n" + period +
          "\n[b]Озорники[/b]\n2 жемчужины\n" + names(isAct) +
          "\n\n[u]Внесение жемчужин: еженедельные задания[/u]\n" + period +
          "\n[b]Озорники[/b]\n2 жемчужины\n" + names(w1) +
          "\n4 жемчужины\n" + names(w2);
        var all = people.map(function (p) {
          return isAct(p)
            ? { name: p.name, pts: p.pts, tier: "a", label: "2 · активист" }
            : w2(p)
              ? { name: p.name, pts: p.pts, tier: "w2", label: "4 · задание" }
              : w1(p)
                ? { name: p.name, pts: p.pts, tier: "w1", label: "2 · задание" }
                : { name: p.name, pts: p.pts, tier: "", label: "—" };
        });
        var stats = [
          ["Активистов", people.filter(isAct).length],
          ["Порог", ozFmt(thr)],
          ["Задания, 2 жемчужины", people.filter(w1).length],
          ["Задания, 4 жемчужины", people.filter(w2).length],
        ];
        return { text: text, all: all, stats: stats };
      }

      function ozPearlPanel() {
        return (
          '<section class="pane pearls"><div class="bar"><div class="label">Жемчужная лавка</div></div>' +
          '<div class="row prow"><label class="label" for="zFrom">Период с</label><input class="field" id="zFrom" type="date">' +
          '<label class="label" for="zTo">по</label><input class="field" id="zTo" type="date">' +
          '<button class="btn quiet" id="zAuto" type="button">По отчётам</button></div><div class="stats" id="zSt"></div>' +
          '<div class="pgrid"><div class="pane"><div class="label">Сверка</div>' +
          '<div class="legend"><span class="lg a">Активист · 2 жемчужины</span><span class="lg w2">Задание · 4</span><span class="lg w1">Задание · 2</span></div>' +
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
'<div class="opts"><div class="fld"><label class="label" for="qDate">Дата последнего обновлённого отчёта</label><input class="field" id="qDate" type="date"></div></div>' +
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
          return '<option value="' + g[0] + '">' + g[0] + " (+" + g[4] + ")</option>";
        })
        .join("")
    );
  }
  return (
    '<div class="opts">' +
    '<div class="fld"><label class="label" for="oDate">Дата последнего обновлённого отчёта</label><input class="field" id="oDate" type="date"></div>' +
    '<div class="fld"><label class="label" for="oGO">Устная игра недели</label><select class="field" id="oGO">' + opts("o") + "</select></div>" +
    '<div class="fld"><label class="label" for="oGA">Активная игра недели</label><select class="field" id="oGA">' + opts("a") + "</select></div>" +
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
          '<div class="row prow"><label class="label" for="pFrom">Период с</label><input class="field" id="pFrom" type="date"><label class="label" for="pTo">по</label><input class="field" id="pTo" type="date"><button class="btn quiet" id="pAuto" type="button">По отчётам</button></div><div class="stats" id="pSt"></div>' +
          '<div class="pgrid"><div class="pane"><div class="label">Сверка</div><div class="legend"><span class="lg a">Активист · 2 жемчужины</span><span class="lg w2">Задание · 2</span><span class="lg w1">Задание · 1</span></div><div class="tw"><table><thead><tr><th>Место</th><th>ID</th><th class="p">Баллы</th><th>Жемчужины</th></tr></thead><tbody id="pAct"></tbody></table></div></div>' +
          '<div class="pane"><div class="label">Отчёт</div><textarea id="pOut" readonly spellcheck="false" aria-label="Готовый отчёт"></textarea><button class="btn main wide" id="pCopy" type="button">Скопировать отчёт</button><div class="toast" id="pToast" role="status" aria-live="polite"></div></div></div></section>'
        );
      }

