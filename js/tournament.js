// Логика турнира
      function tourRows(text) {
        var out = [];
        String(text || "")
          .replace(/\u00a0/g, " ")
          .replace(/[\u200b-\u200d\ufeff]/g, "")
          .split(/\r?\n/)
          .forEach(function (raw) {
            var line = raw
              .replace(/<br\s*\/?>/gi, " ")
              .replace(/\*\*/g, "")
              .replace(/`/g, "");
            if (/^\s*\|.*\|\s*$/.test(line)) {
              line = line
                .trim()
                .replace(/^\|/, "")
                .replace(/\|$/, "")
                .split("|")
                .join("\t");
              if (/^[\s:\-\t]+$/.test(line)) return;
            }
            line = line.replace(/\s+/g, " ").trim();
            if (line) out.push(line);
          });
        return out;
      }
      function tourNum(s) {
        var m = String(s).match(/-?\d+(?:[.,]\d+)?/);
        return m ? Number(m[0].replace(",", ".")) : null;
      }
      function tourPlayer(line) {
        if (/\((?:в|с)\)/i.test(line)) return null;
        var m = line.match(/\[(\d+)\]/);
        if (!m) return null;
        var after = line
            .slice(m.index + m[0].length)
            .replace(/\([^)]*\)/g, " "),
          nums = after.match(/-?\d+(?:[.,]\d+)?/g);
        return {
          id: m[1],
          prey: nums ? Number(nums[nums.length - 1].replace(",", ".")) : 0,
          carrier: /таскающ/i.test(line),
        };
      }
      function tourRanks(items, score) {
        var sorted = items.slice().sort(function (a, b) {
          return score(b) - score(a);
        });
        var prev,
          rank = 0;
        sorted.forEach(function (it, i) {
          var v = score(it);
          if (i > 0 && v === prev) it.rank = rank;
          else {
            rank = i + 1;
            it.rank = rank;
            prev = v;
          }
        });
        return sorted;
      }
      function tourPrize(tier, rank, prey) {
        if (rank === 1) return [4, 15];
        if (tier >= 3 && rank === 2) return [3, tier === 5 ? 15 : 10];
        if (tier >= 3 && rank === 3) return [2, tier === 5 ? 15 : 10];
        if (tier === 5 && (rank === 4 || rank === 5)) return [2, 10];
        return [1.5, prey >= 5 ? 5 : 0];
      }

      function tourCompute(text, carrierBonus) {
        var rows = tourRows(text),
          errors = [],
          teams = [],
          solo = [],
          carriers = [],
          team = null,
          mode = "main",
          blockBonus = null;
        for (var i = 0; i < rows.length; i++) {
          var line = rows[i];
          if (TEAM_RE.test(line)) {
            team = { label: line, players: [], total: 0, reported: false };
            teams.push(team);
            mode = "main";
            continue;
          }
          if (/сумма\s+баллов/i.test(line)) {
            var v = tourNum(line.replace(/^.*?сумма\s+баллов\s*:?/i, ""));
            if (
              v === null &&
              i + 1 < rows.length &&
              /^-?\d+(?:[.,]\d+)?$/.test(rows[i + 1])
            )
              v = tourNum(rows[i + 1]);
            if (mode === "tasca") {
              if (blockBonus === null) blockBonus = v;
            } else if (team && v !== null) {
              team.total = v;
              team.reported = true;
            }
            continue;
          }
          var pl = tourPlayer(line);
          if (!pl) {
            if (/таскающ/i.test(line)) mode = "tasca";
            continue;
          }
          if (pl.carrier || mode === "tasca") carriers.push(pl);
          else if (team) team.players.push(pl);
          else solo.push(pl);
        }
        var isTeam = teams.length > 0,
          count = isTeam
            ? teams.reduce(function (n, t) {
                return n + t.players.length;
              }, 0)
            : solo.length,
          list = [],
          byId = {};
        if (!count) {
          return {
            rows: [],
            errors: [
              rows.length
                ? "Не нашёл участников. Строка должна выглядеть так: «Имя [ID] 14», у таскающих вместо числа слово «таскающий»."
                : "",
            ].filter(Boolean),
            stats: null,
          };
        }
        function entry(id) {
          if (!byId[id]) {
            byId[id] = {
              id: id,
              place: "",
              prey: 0,
              medal: 0,
              ord: 0,
              ach: false,
              note: "",
              sort: 1e9,
            };
            list.push(byId[id]);
          }
          return byId[id];
        }
        var held = (isTeam ? teams.length : count) > 2;
        if (!held)
          errors.push(
            (isTeam ? "Команд: " : "Участников: ") +
              (isTeam ? teams.length : count) +
              ". Вместо турнира проводится вечерняя охота, баллы за турнир не начисляются.",
          );
        function give(pl, rank, tier, note, sortKey) {
          var e = entry(pl.id),
            pr = tourPrize(tier, rank, pl.prey);
          e.place = rank;
          e.prey += pl.prey;
          e.medal += pr[0];
          e.ord += pr[1];
          e.note = note;
          e.sort = sortKey;
          if (pl.prey >= 18) e.ach = true;
        }
        if (held) {
          if (isTeam) {
            var tier = teams.length <= 4 ? 1 : teams.length <= 7 ? 3 : 5;
            teams.forEach(function (t) {
              if (!t.reported)
                t.total = t.players.reduce(function (n, p) {
                  return n + p.prey;
                }, 0);
            });
            tourRanks(teams, function (t) {
              return t.total;
            }).forEach(function (t, ti) {
              t.players.forEach(function (p, pi) {
                give(p, t.rank, tier, t.label, t.rank * 1000 + ti * 50 + pi);
              });
            });
          } else {
            var tierS = count <= 5 ? 1 : count <= 10 ? 3 : 5;
            tourRanks(solo, function (p) {
              return p.prey;
            }).forEach(function (p, pi) {
              give(p, p.rank, tierS, "", p.rank * 1000 - p.prey + pi / 100);
            });
          }
        } else {
          (isTeam
            ? teams.reduce(function (a, t) {
                return a.concat(t.players);
              }, [])
            : solo
          ).forEach(function (p, pi) {
            var e = entry(p.id);
            e.prey += p.prey;
            e.sort = pi;
          });
        }
        var bonus = carrierBonus;
        carriers.forEach(function (p) {
          var e = entry(p.id);
          e.ord += bonus;
          e.note = (e.note ? e.note + " · " : "") + "таскающий";
        });
        list.sort(function (a, b) {
          return a.sort - b.sort;
        });
        return {
          rows: list,
          errors: errors,
          stats: {
            players: count,
            teams: isTeam ? teams.length : 0,
            carriers: carriers.length,
            ach: list.filter(function (e) {
              return e.ach;
            }).length,
          },
        };
      }

      /* Турнир -> одна таблица: обычные, примечание, медаль, ачивка */
      function tourOutput(entries, when, f) {
        function note(e) {
          var parts = [];
          if (e.place !== "") parts.push(e.place + " место");
          if (e.prey) parts.push("дичь: " + f(e.prey));
          if (e.note) parts.push(e.note);
          return parts.join(" · ");
        }
        var rows = [];
        entries.forEach(function (e) {
          if (e.ord > 0 || e.medal > 0 || e.ach)
            rows.push({
              id: e.id,
              date: when,
              type: "Турнир",
              points: e.ord,
              note: note(e),
              medal: e.medal,
              ach: e.ach,
              first: false,
            });
        });
        if (rows.length) rows[0].first = true;
        return { rows: rows };
      }

