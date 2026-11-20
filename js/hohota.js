// Логика вкладки «Охота» и расчёта жемчужин охоты
      /* Суммирование охоты: для каждого игрока отдельные строки
         по видам (дичь, ведение, таскающие, мыши), без количества отчётов */
      function huntSumRows(rows) {
        var map = {},
          order = [],
          KN = [
            ["hunt", "дичь"],
            ["lead", "ведение"],
            ["carry", "таскающие"],
            ["mouse", "мыши"],
          ];
        function dk(d) {
          var p = d.split(".");
          return p[2] + p[1] + p[0];
        }
        rows.forEach(function (r) {
          var a = map[r.id];
          if (!a) {
            a = map[r.id] = {
              sums: {},
              date: r.date,
              dk: dk(r.dateKey),
            };
            order.push(r.id);
          }
          a.sums[r.kind] =
            (a.sums[r.kind] || 0) +
            (r.kind === "lead" || r.kind === "carry" ? 1 : r.points);
          var k = dk(r.dateKey);
          if (k >= a.dk) {
            a.dk = k;
            a.date = r.date;
          }
        });
        var out = [];
        order.forEach(function (id) {
          var a = map[id],
            firstDone = false;
          KN.forEach(function (k) {
            var v = a.sums[k[0]];
            if (!v) return;
            v = Math.round(v * 100) / 100;
            out.push({
              id: id,
              date: a.date,
              type: "Охота",
              report: rows.filter(function (r) { return r.id === id && r.kind === k[0]; }).map(function (r) { return r.report; }).filter(Boolean).join("\n\n----------------\n\n"),
              reportTitle: "Отчёты охоты",
              points: k[0] === "lead" ? 0 : k[0] === "carry" ? v * 2.5 : v,
              note: k[1] + ": " + huntFormat(v),
              first: !firstDone,
              lead: k[0] === "lead",
            });
            firstDone = true;
          });
        });
        return out;
      }
      function huntFormat(v) {
        return Number.isInteger(v) ? v : v.toFixed(1).replace(".", ",");
      }
      function huntSplit(text) {
        var r = [],
          m,
          re =
            /(?:^|\n)\s*\*{0,2}#(\d+)\*{0,2}[\s\S]*?(?=\n\s*\*{0,2}#\d+\*{0,2}|$)/g;
        while ((m = re.exec(text)) !== null)
          r.push({ number: Number(m[1]), text: m[0] });
        return r;
      }
      function huntPeople(text) {
        var list = [],
          used = {},
          m,
          re = /\[(\d+)\]\s*(?:\(([\d.,]+)\))?/g;
        while ((m = re.exec(text)) !== null) {
          if (used[m[1]]) continue;
          used[m[1]] = true;
          list.push({
            id: m[1],
            points: m[2] == null ? null : Number(m[2].replace(",", ".")),
          });
        }
        return list;
      }
      function huntIds(text) {
        var ids = [],
          used = {},
          m,
          re = /\[(\d+)\]/g;
        while ((m = re.exec(text)) !== null) {
          if (used[m[1]]) continue;
          used[m[1]] = true;
          ids.push(m[1]);
        }
        return ids;
      }
      var HUNT_TYPES = {
        hunt: "Охота",
        mouse: "Охота",
        lead: "Охота",
        carry: "Охота",
      };

      function huntCompute(text, now) {
        now = now || new Date();
        text = String(text || "").trim();
        if (!text) return { rows: [], errors: [], count: 0 };
        var players = {},
          errors = [],
          mouseByDate = {},
          rows = [],
          currentNum = null,
          currentIdx = 0,
          errIdx = [],
          currentTime = "12:00:00",
          currentReportText = "";
        function createPlayer(id) {
          if (!players[id]) players[id] = { id: id, lead: 0, dates: {} };
          return players[id];
        }
        function dateSlot(p, d) {
          if (!p.dates[d])
            p.dates[d] = {
              hunt: 0,
              mouse: 0,
              huntReports: [],
              huntIdx: [],
              mouseReports: [],
            };
          return p.dates[d];
        }
        function pushRow(id, date, kind, points, note, huntSlot) {
          var r = {
            id: id,
            num: currentNum,
            report: currentReportText,
            reportTitle: "Отчёт #" + currentNum,
            rid: currentIdx,
            dateKey: date,
            date: date,
            kind: kind,
            type: HUNT_TYPES[kind],
            points: points,
            note: note || "",
            huntSlot: !!huntSlot,
            first: false,
            lead: kind === "lead",
          };
          rows.push(r);
          return r;
        }
        function addHunt(id, value, date, num, kind, note) {
          var p = createPlayer(id);
          date = date.trim();
          var d = dateSlot(p, date);
          d.hunt += value;
          if (num !== undefined) {
            d.huntReports.push(num);
            d.huntIdx.push(currentIdx);
          }
          pushRow(id, date, kind, value, note, true);
        }
        function addMouse(id, value, date, num) {
          var p = createPlayer(id),
            d = dateSlot(p, date),
            avail = 5 - d.mouse;
          if (avail <= 0) return;
          var add = Math.min(value, avail);
          d.mouse += add;
          d.mouseReports.push(num);
          pushRow(id, date, "mouse", add, "", false);
        }
        function checkFutureDate(num, t, reportDate) {
          var hm = t.match(/#\d+\s+(Сегодня|Вчера|\d{1,2}\s+[а-яё]+\s+в)/i);
          if (!hm) return;
          var word = hm[1].toLowerCase(),
            cd;
          if (word === "сегодня")
            cd = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          else if (word === "вчера")
            cd = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
          else {
            var months = {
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
            var dm = t.match(/#\d+\s+(\d{1,2})\s+([а-яё]+)\s+в/i);
            if (!dm) return;
            cd = new Date(
              now.getFullYear(),
              months[dm[2].toLowerCase()],
              Number(dm[1]),
            );
          }
          var parts = reportDate.split("."),
            rep = new Date(
              Number(parts[2]),
              Number(parts[1]) - 1,
              Number(parts[0]),
            );
          if (rep > cd)
            errors.push(
              "#" +
                num +
                " — дата отчёта " +
                reportDate +
                " не может быть позже даты комментария.",
            );
        }
        function checkBrokenPeople(num, t) {
          var names = t.match(
            /(?:Участник|Участники):([\s\S]*?)(?=\n\*{0,2}[А-ЯЁ]|$)/i,
          );
          if (!names) return;
          var b = names[1];
          if (/^[\s\-–—.:;]*(нет)?[\s\-–—.:;]*$/i.test(b)) return;
          if (/[А-ЯЁа-яё]/.test(b) && !/\[\d+\]/.test(b))
            errors.push("#" + num + " — указан участник без ID.");
        }
        function parseReport(num, t) {
          if (/Название команды:/i.test(t)) return;
          var dm = t.match(/Дата:\s*\*?(\d{1,2}\.\d{1,2}(?:\.\d{2,4})?)/i);
          if (!dm) {
            errors.push("#" + num + " — не найдена дата.");
            return;
          }
          var parts = dm[1].split(".");
          if (parts.length === 2) parts.push(String(now.getFullYear()));
          if (parts[2].length === 2) parts[2] = "20" + parts[2];
          parts[0] = parts[0].padStart(2, "0");
          parts[1] = parts[1].padStart(2, "0");
          var reportDate = parts.join(".");
          currentTime = "12:00:00";
          var typeMatch = t.match(/Вид:\s*([^;\n]+)/i);
          if (!typeMatch) {
            errors.push("#" + num + ' — отсутствует поле "Вид".');
            return;
          }
          var type = typeMatch[1].trim().toLowerCase();
          var hasLeader = /\*{0,2}Ведущий\*{0,2}\s*:/i.test(t);
          if (!hasLeader && ["свободная", "на мышей"].indexOf(type) === -1) {
            errors.push(
              "#" +
                num +
                ' — неизвестный вид охоты: "' +
                typeMatch[1].trim() +
                '". Допустимо: свободная или на мышей.',
            );
            return;
          }
          t = t.replace(
            /\*{0,2}(Север|Ветер):\*{0,2}[\s\S]*?(?=\*{0,2}[А-ЯЁ]|$)/gi,
            "",
          );
          checkBrokenPeople(num, t);
          if (!/История/i.test(t) && !/Ведущий:/i.test(t))
            errors.push("#" + num + " — отсутствует история.");
          var timed =
            type.indexOf("утрен") >= 0 ||
            type.indexOf("вечер") >= 0 ||
            type.indexOf("ноч") >= 0 ||
            type.indexOf("днев") >= 0;
          if (timed && !/Место охоты:/i.test(t))
            errors.push("#" + num + " — отсутствует место охоты.");
          var tag = "#" + num;
          if (type.indexOf("мыш") >= 0) {
            var part = t.match(
              /\*{0,2}Участник:\*{0,2}[\s\S]*?\[(\d+)\]\s*\(([\d.,]+)\)/i,
            );
            if (!part) {
              errors.push("#" + num + " — не найден участник.");
              return;
            }
            var id = part[1],
              pts = Number(part[2].replace(",", "."));
            if (!mouseByDate[reportDate]) mouseByDate[reportDate] = {};
            var hunters = mouseByDate[reportDate],
              size = Object.keys(hunters).length;
            if (!hunters[id] && size >= 12) {
              errors.push(
                "#" +
                  num +
                  " — лимит охоты на мышей за " +
                  reportDate +
                  " превышен, баллы не начислены",
              );
              return;
            }
            hunters[id] = true;
            addMouse(id, pts, reportDate, num);
            return;
          }
          var leaderRe =
            /\*{0,2}Ведущий:\*{0,2}[\s\S]*?\[(\d+)\]\s*(?:\(([\d.,]+)\))?/i;
          var lm = t.match(leaderRe);
          if (lm) t = t.replace(lm[0], "\n");
          var counted = {};
          var single = t.match(/Участник:([\s\S]*?)(?=\n[A-ЯЁ]|$)/i);
          if (single) {
            var people = huntPeople(single[1]);
            if (!people.length)
              errors.push("#" + num + " — неверный участник.");
            people.forEach(function (p) {
              if (p.points == null)
                errors.push("#" + num + " — нет баллов у " + p.id + ".");
              else {
                counted[p.id] = true;
                addHunt(p.id, p.points, reportDate, num, "hunt", tag);
              }
            });
          }
          var multi = t.match(
            /\*{0,2}Участники:\*{0,2}\s*([\s\S]*?)(?:;)?\s*(?=\*{0,2}Таскающие:|\*{0,2}Север:|\*{0,2}Ветер:|$)/i,
          );
          if (multi) {
            var ptext = multi[1].replace(/;/g, "").trim();
            if (ptext !== "-" && ptext !== "") {
              huntPeople(ptext).forEach(function (p) {
                if (p.points == null)
                  errors.push("#" + num + " — нет баллов у " + p.id + ".");
                else {
                  counted[p.id] = true;
                  addHunt(p.id, p.points, reportDate, num, "hunt", tag);
                }
              });
            }
          }
          if (lm) {
            var lid = lm[1];
            createPlayer(lid).lead++;
            pushRow(lid, reportDate, "lead", 0, tag, false);
            if (lm[2] != null && !counted[lid])
              addHunt(
                lid,
                Number(lm[2].replace(",", ".")),
                reportDate,
                num,
                "hunt",
                tag,
              );
          } else if (timed) errors.push("#" + num + " — отсутствует ведущий.");
          var carriers = t.match(
            /\*{0,2}Таскающие:\*{0,2}([\s\S]*?)(?=\n\*{0,2}[А-ЯЁ]|$)/i,
          );
          if (carriers)
            huntIds(carriers[1]).forEach(function (cid) {
              addHunt(cid, 2.5, reportDate, undefined, "carry", tag);
            });
          if (!single && !multi && type.indexOf("мыш") === -1)
            errors.push("#" + num + " — отсутствуют участники.");
        }
        var reports = huntSplit(text);
        if (!reports.length)
          return {
            rows: [],
            errors: [
              "Не найдено ни одного комментария. Каждый отчёт должен начинаться с #номера, например «#12 Сегодня в 10:15».",
            ],
            count: 0,
          };
        reports.forEach(function (r, ri) {
          currentIdx = ri;
          currentNum = r.number;
          currentReportText = r.text;
          currentTime = "12:00:00";
          parseReport(r.number, r.text);
        });
        Object.keys(players).forEach(function (pid) {
          var player = players[pid];
          Object.keys(player.dates).forEach(function (date) {
            var data = player.dates[date],
              filled = Object.keys(mouseByDate[date] || {}).length >= 12,
              limit = filled ? Math.max(0, 10 - data.mouse) : 5;
            if (data.hunt > limit) {
              errors.push(
                "Игрок " +
                  player.id +
                  " превысил лимит баллов за дичь за " +
                  date +
                  ": разрешено " +
                  huntFormat(limit) +
                  ", получено " +
                  huntFormat(data.hunt) +
                  ". Комментарии: " +
                  (data.huntReports.join(", ") || "не указаны"),
              );
              var remaining = limit;
              rows.forEach(function (r) {
                if (r.id !== pid || r.dateKey !== date || !r.huntSlot) return;
                var allowed = Math.min(r.points, remaining);
                r.points = allowed;
                remaining -= allowed;
              });
            }
          });
        });

                rows = rows.filter(function (r) {
          return r.kind === "lead" || r.points > 0;
        });
        var prevRid = -1;
        rows.forEach(function (r) {
          r.first = r.rid !== prevRid;
          prevRid = r.rid;
        });

        var KN = [
            ["hunt", "дичь"],
            ["lead", "ведение"],
            ["carry", "таскающие"],
            ["mouse", "мыши"],
          ],
          sums = {};
        rows.forEach(function (r) {
          var key = r.id + "|" + r.rid;
          if (!sums[key]) sums[key] = {};
          sums[key][r.kind] =
            (sums[key][r.kind] || 0) +
            (r.kind === "lead" || r.kind === "carry" ? 1 : r.points);
        });
        rows.forEach(function (r) {
          var sm = sums[r.id + "|" + r.rid],
            parts = [];
          KN.forEach(function (k) {
            if (k[0] === r.kind && sm[k[0]])
              parts.push(k[1] + ": " + huntFormat(sm[k[0]]));
          });
          r.note = r.note.replace(/^#\d+(,\s*)?/, "");
          if (parts.length)
            r.note = (r.note ? r.note + " · " : "") + parts.join(", ");
        });
        return { rows: rows, errors: errors, count: reports.length };
      }

      function pearlsCompute(people, week) {
        if (!people.length)
          return { text: "", a: 0, w1: 0, w2: 0, thr: 45, act: [], all: [] };
        var u = [];
        people.forEach(function (p) {
          if (p.pts >= 45 && u.indexOf(p.pts) < 0) u.push(p.pts);
        });
        u.sort(function (a, b) {
          return b - a;
        });
        var thr = u.length ? Math.max(45, u[Math.min(3, u.length) - 1]) : 45;
        function names(f) {
          return people
            .filter(f)
            .map(function (p) {
              return p.name;
            })
            .join("\n");
        }
        var a = people.filter(function (p) {
            return p.pts >= thr;
          }),
          w1 = people.filter(function (p) {
            return p.pts >= 25 && p.pts < 35;
          }),
          w2 = people.filter(function (p) {
            return p.pts >= 35 && p.pts < thr;
          });
        var wk = String(week || "").trim();
        var text =
          "[u]Внесение жемчужин: активисты недели[/u]\n" +
          wk +
          "\n[b]Охота[/b]\n2 жемчужины\n" +
          names(function (p) {
            return p.pts >= thr;
          }) +
          "\n\n[u]Внесение жемчужин: еженедельные задания[/u]\n" +
          wk +
          "\n[b]Охота[/b]\n1 жемчужина\n" +
          names(function (p) {
            return p.pts >= 25 && p.pts < 35;
          }) +
          "\n2 жемчужины\n" +
          names(function (p) {
            return p.pts >= 35 && p.pts < thr;
          });
        return {
          text: text,
          a: a.length,
          w1: w1.length,
          w2: w2.length,
          thr: thr,
          act: a.slice().sort(function (x, y) {
            return y.pts - x.pts;
          }),
          all: people
            .slice()
            .sort(function (x, y) {
              return y.pts - x.pts;
            })
            .map(function (p) {
              return {
                name: p.name,
                pts: p.pts,
                tier:
                  p.pts >= thr
                    ? "a"
                    : p.pts >= 35
                      ? "w2"
                      : p.pts >= 25
                        ? "w1"
                        : "",
              };
            }),
        };
      }

      function pearlTotals(rows) {
        var tot = {},
          order = [];
        rows.forEach(function (r) {
          if (!(r.id in tot)) {
            tot[r.id] = 0;
            order.push(r.id);
          }
          tot[r.id] += Number(r.points) || 0;
        });
        return order.map(function (id) {
          return { name: id, pts: Math.round(tot[id] * 100) / 100 };
        });
      }

      function pearlPeriod(rows) {
        var min = null,
          max = null;
        rows.forEach(function (r) {
          var p = r.dateKey.split("."),
            k = p[2] + "-" + p[1] + "-" + p[0];
          if (min === null || k < min) min = k;
          if (max === null || k > max) max = k;
        });
        return min ? { from: min, to: max } : null;
      }
      function isoRu(v) {
        var m = String(v || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
        return m ? m[3] + "." + m[2] + "." + m[1] : "";
      }

      var TEAM_RE =
        /^["']?(XV|XIV|XIII|XII|XI|X|IX|VIII|VII|VI|V|IV|III|II|I)\s+команда(?:\s|$)/i;

