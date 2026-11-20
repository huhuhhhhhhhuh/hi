// Логика вкладки «Мафия» и других игр
      var GAMES = {
        maf: { name: "Мафия", lead: "pl", pl: "status" },
        bun: { name: "Бункер", lead: "pl", pl: "status" },
        chr: { name: "Криминалист", lead: "pl", pl: "result" },
        liga: { name: "Лига следопытов", lead: "pl", pl: "result" },
        nahshpi: { name: "Находка для шпиона", lead: "shp", pl: "rounds" },
        pere: { name: "Переполох", lead: "pl", pl: "tm" },
        splu: { name: "Пока я сплю", lead: "pl", pl: "rounds" },
        sopr: { name: "Сопротивление", lead: "pl", pl: "result" },
        sled: { name: "Следствие вели", lead: "pl", pl: "rank" },
      };
      for (var k in GAMES) GAMES[k].code = k;
      var RULES = [
        ["maf", "lead", "pl", 8, 9, 7],
        ["maf", "lead", "pl", 10, 12, 8],
        ["maf", "lead", "pl", 13, 16, 9],
        ["maf", "lead", "pl", 17, 999, 10],
        ["maf", "lead", "joint", null, null, 10],
        ["maf", "lead", "extra_roles", null, null, 10],
        ["maf", "player", "death", null, null, 2],
        ["maf", "player", "survival", null, null, 4],
        ["bun", "lead", "pl", 5, 7, 3],
        ["bun", "lead", "pl", 8, 9, 4],
        ["bun", "lead", "pl", 10, 12, 5],
        ["bun", "player", "death", null, null, 2],
        ["bun", "player", "survival", null, null, 4],
        ["chr", "lead", "pl", 1, 8, 8],
        ["chr", "lead", "pl", 9, 10, 9],
        ["chr", "lead", "pl", 11, 12, 10],
        ["chr", "lead", "pl", 13, 15, 11],
        ["chr", "player", "win", null, null, 4],
        ["chr", "player", "lose", null, null, 2],
        ["liga", "lead", "pl", 1, 4, 4],
        ["liga", "lead", "pl", 5, 6, 5],
        ["liga", "lead", "pl", 7, 8, 6],
        ["liga", "lead", "pl", 9, 999, 7],
        ["liga", "player", "win", null, null, 4],
        ["liga", "player", "participation", null, null, 2],
        ["nahshpi", "lead", "shp", 1, 1, 2],
        ["nahshpi", "lead", "shp", 2, 2, 3],
        ["nahshpi", "lead", "shp", 3, 3, 4],
        ["nahshpi", "player", "1round_peace_win", null, null, 3],
        ["nahshpi", "player", "1round_peace_lose", null, null, 1.5],
        ["nahshpi", "player", "1round_spy_correct", null, null, 3],
        ["nahshpi", "player", "1round_spy_wrong", null, null, 1.5],
        ["nahshpi", "player", "1round_spy_wrong_multi", null, null, 2],
        ["nahshpi", "player", "multi_first", null, null, 3],
        ["nahshpi", "player", "multi_second", null, null, 2],
        ["nahshpi", "player", "multi_third", null, null, 1],
        ["pere", "lead", "pl", 1, 10, 7],
        ["pere", "lead", "pl", 11, 13, 8],
        ["pere", "lead", "pl", 14, 16, 9],
        ["pere", "lead", "pl", 17, 20, 10],
        ["pere", "lead", "extra_rooms", 12, 999, 10],
        ["pere", "player", "team_win", null, null, 4],
        ["pere", "player", "team_participation", null, null, 2],
        ["pere", "player", "gray_win", null, null, 4],
        ["pere", "player", "gray_participation", null, null, 2],
        ["splu", "lead", "pl", 3, 5, 2],
        ["splu", "lead", "pl", 6, 8, 3],
        ["splu", "lead", "pl", 9, 10, 4],
        ["splu", "player", "1round_win", null, null, 2],
        ["splu", "player", "1round_participation", null, null, 1],
        ["splu", "player", "multi_first", null, null, 2],
        ["splu", "player", "multi_other", null, null, 1],
        ["sopr", "lead", "pl", 4, 6, 5],
        ["sopr", "lead", "pl", 7, 8, 6],
        ["sopr", "lead", "pl", 9, 10, 7],
        ["sopr", "lead", "pl", 11, 999, 8],
        ["sopr", "player", "win", null, null, 3],
        ["sopr", "player", "participation", null, null, 1.5],
        ["sled", "lead", "pl", 1, 5, 3],
        ["sled", "lead", "pl", 6, 999, 4],
        ["sled", "player", "first", null, null, 2],
        ["sled", "player", "other", null, null, 1],
        ["sled", "player", "all_guessed", null, null, 0.5],
      ];

      function norm(v) {
        return String(v == null ? "" : v)
          .replace(/\u00a0/g, " ")
          .replace(/[\u200b-\u200d\ufeff]/g, "")
          .replace(/\s+/g, " ")
          .trim()
          .toLowerCase();
      }
      function esc(s) {
        return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      }
      function getPoints(code, who, cond, value) {
        if (value === undefined) value = null;
        for (var i = 0; i < RULES.length; i++) {
          var r = RULES[i];
          if (r[0] !== code || r[1] !== who || r[2] !== cond) continue;
          if (r[3] === null && r[4] === null) return r[5];
          if (value !== null && !isNaN(value) && value >= r[3] && value <= r[4])
            return r[5];
        }
        return null;
      }
      function findGame(name) {
        var w = norm(name);
        for (var k in GAMES) if (norm(GAMES[k].name) === w) return GAMES[k];
        return null;
      }
      function parsePlayer(t) {
        t = t.trim();
        var m = t.match(/^(.+?)\s*\[(\d+)\]\s*(?:[-–—:]\s*(.*))?$/);
        if (!m) m = t.match(/^(.+?)\s+(\d+)\s*(?:[-–—:]\s*(.*))?$/);
        if (!m) return null;
        return {
          name: m[1].trim(),
          id: m[2].trim(),
          result: m[3] ? m[3].trim() : "",
        };
      }
      function parseLeader(p) {
        var m = p.match(/^(.*?)\s*\[(\d+)\]\s*$/);
        if (m) return { name: m[1].trim(), id: m[2] };
        m = p.match(/^(\d+)$/);
        if (m) return { name: "", id: m[1] };
        m = p.match(/^(.+?)\s+(\d+)\s*$/);
        if (m) return { name: m[1].trim(), id: m[2] };
        return null;
      }
      function isTitle(line) {
        if (/\[/.test(line)) return false;
        var t = line.replace(/^\([^)]*\)\s*/, "").replace(/\s*[:：]\s*$/, "");
        return !!findGame(t);
      }
      function headerOf(line) {
        var m = line.match(/^(.*?)\s*,\s*([^,\[\]\d][^,\[\]]*)$/);
        if (!m) return null;
        var g = findGame(m[2]);
        if (g) return { leader: m[1].trim(), gameName: m[2].trim(), game: g };
        if (/\d/.test(m[1]))
          return { leader: m[1].trim(), gameName: m[2].trim(), game: null };
        return null;
      }
      function splitReports(text) {
        var reps = [],
          cur = null;
        text.split(/\r?\n/).forEach(function (raw) {
          var line = raw.replace(/\u00a0/g, " ").trim();
          if (!line || isTitle(line)) return;
          var h = headerOf(line);
          if (h) {
            cur = {
              leaderPart: h.leader,
              gameName: h.gameName,
              game: h.game,
              lines: [line],
            };
            reps.push(cur);
          } else if (cur) cur.lines.push(line);
        });
        return reps;
      }

      function leaderPointsFor(game, report, n) {
        if (game.lead === "pl") {
          if (game.code === "maf") {
            var mt = report.match(/Тип игры\s*:\s*(.+)/i);
            if (mt) {
              var ty = norm(mt[1]);
              if (ty.indexOf("совмест") >= 0 || ty.indexOf("joint") >= 0)
                return getPoints("maf", "lead", "joint");
              if (
                ty.indexOf("дополнитель") >= 0 ||
                ty.indexOf("доп.") >= 0 ||
                ty.indexOf("extra") >= 0
              )
                return getPoints("maf", "lead", "extra_roles");
            }
          }
          if (game.code === "pere") {
            var mr = report.match(/Доп\.?\s*комнаты\s*:\s*(да|нет)/i);
            if (mr && norm(mr[1]) === "да" && n >= 12) {
              var pr = getPoints("pere", "lead", "extra_rooms", n);
              if (pr !== null) return pr;
            }
          }
          var p = getPoints(game.code, "lead", "pl", n);
          if (p === null)
            throw new Error(
              "для " + n + " игроков нет правила ведущего в разбалловке",
            );
          return p;
        }
        if (game.lead === "shp") {
          var ms = report.match(/Шпионов\s*:\s*(\d+)/i);
          if (!ms) throw new Error("не найдено «Кол-во шпионов»");
          var ps = getPoints(game.code, "lead", "shp", Number(ms[1]));
          if (ps === null)
            throw new Error("для " + ms[1] + " шпионов нет правила ведущего");
          return ps;
        }
        return null;
      }

      function simplePlayerPoints(game, pl) {
        var r = norm(pl.result),
          c = game.code;
        if (game.pl === "status") {
          if (r === "выжил" || r === "выживший")
            return getPoints(c, "player", "survival");
          if (r === "умер" || r === "смерть")
            return getPoints(c, "player", "death");
          return null;
        }
        if (game.pl === "result") {
          if (r === "победа" || r === "победил" || r === "выиграл")
            return getPoints(c, "player", "win");
          if (r === "поражение" || r === "проигрыш" || r === "проиграл")
            return getPoints(c, "player", "lose");
          if (r === "участие") return getPoints(c, "player", "participation");
          return null;
        }
        if (game.pl === "tm") {
          if (r === "победа" || r === "победил")
            return getPoints(c, "player", "team_win");
          if (r === "участие")
            return getPoints(c, "player", "team_participation");
          if (r === "победа (серая команда)")
            return getPoints(c, "player", "gray_win");
          if (r === "участие (серая команда)")
            return getPoints(c, "player", "gray_participation");
        }
        return null;
      }

      function spyGame(report, participants) {
        var mr = report.match(/Кол-во раундов\s*:\s*(\d+)/i),
          ms = report.match(/Кол-во шпионов\s*:\s*(\d+)/i);
        if (!mr || !ms) return null;
        var rounds = Number(mr[1]),
          spies = Number(ms[1]);
        function roundPoints(list) {
          var out = {};
          list.forEach(function (pl) {
            var t = norm(pl.result),
              c = null;
            if (t === "победа" || t === "победил" || t === "выиграл")
              c = "1round_peace_win";
            else if (t === "поражение" || t === "проигрыш" || t === "проиграл")
              c = "1round_peace_lose";
            else if (
              t === "шпион правильно" ||
              t === "шпион угадал" ||
              t === "правильно"
            )
              c = "1round_spy_correct";
            else if (
              t === "шпион неправильно" ||
              t === "шпион не угадал" ||
              t === "неправильно"
            )
              c = spies === 1 ? "1round_spy_wrong" : "1round_spy_wrong_multi";
            out[pl.id] = c ? getPoints("nahshpi", "player", c) || 0 : 0;
          });
          return out;
        }
        if (rounds === 1) return roundPoints(participants);
        var re = /Раунд\s+(\d+)\s*:\s*([\s\S]*?)(?=\n\s*Раунд\s+\d+\s*:|$)/gi,
          blocks = [],
          m;
        while ((m = re.exec(report)) !== null) blocks.push(m[2]);
        if (blocks.length !== rounds) return null;
        var total = {};
        participants.forEach(function (pl) {
          total[pl.id] = 0;
        });
        for (var b = 0; b < blocks.length; b++) {
          var lines = blocks[b]
              .split(/\r?\n/)
              .map(function (l) {
                return l.trim();
              })
              .filter(Boolean),
            idx = -1;
          for (var i = 0; i < lines.length; i++)
            if (/^Участники\s*:/i.test(lines[i])) {
              idx = i;
              break;
            }
          if (idx === -1) return null;
          var list = [];
          for (var j = idx + 1; j < lines.length; j++) {
            var p = parsePlayer(lines[j]);
            if (p) list.push(p);
          }
          if (list.length !== participants.length) return null;
          var rp = roundPoints(list);
          participants.forEach(function (pl) {
            if (rp[pl.id] !== undefined) total[pl.id] += Number(rp[pl.id]);
          });
        }
        var scores = participants
          .map(function (pl) {
            return total[pl.id];
          })
          .filter(function (v, i, a) {
            return a.indexOf(v) === i;
          })
          .sort(function (a, b) {
            return b - a;
          });
        var out = {};
        participants.forEach(function (pl) {
          var s = total[pl.id];
          if (s === scores[0])
            out[pl.id] = getPoints("nahshpi", "player", "multi_first") || 0;
          else if (scores[1] !== undefined && s === scores[1])
            out[pl.id] = getPoints("nahshpi", "player", "multi_second") || 0;
          else out[pl.id] = getPoints("nahshpi", "player", "multi_third") || 0;
        });
        return out;
      }

      function sleepGame(report, participants) {
        var mr = report.match(/Кол-во раундов\s*:\s*(\d+)/i);
        if (!mr) return null;
        var rounds = Number(mr[1]),
          out = {};
        participants.forEach(function (pl) {
          out[pl.id] = 0;
        });
        if (rounds === 1) {
          participants.forEach(function (pl) {
            var s = norm(pl.result);
            out[pl.id] =
              s === "победа" || s === "победил"
                ? getPoints("splu", "player", "1round_win") || 0
                : getPoints("splu", "player", "1round_participation") || 0;
          });
          return out;
        }
        var ti = report.search(/Итоговые\s+очки\s*:/i);
        if (ti === -1) return null;
        var tt = report.substring(ti),
          internal = {};
        participants.forEach(function (pl) {
          var re = new RegExp(
            esc(pl.name) +
              "\\s*\\[" +
              esc(pl.id) +
              "\\]\\s*[-–—:]\\s*(\\d+(?:[.,]\\d+)?)",
            "i",
          );
          var m = tt.match(re);
          internal[pl.id] = m ? Number(m[1].replace(",", ".")) : 0;
        });
        var max = Math.max.apply(
          null,
          participants.map(function (pl) {
            return internal[pl.id];
          }),
        );
        participants.forEach(function (pl) {
          out[pl.id] =
            internal[pl.id] === max
              ? getPoints("splu", "player", "multi_first") || 0
              : getPoints("splu", "player", "multi_other") || 0;
        });
        return out;
      }

      function investigation(report, participants) {
        var scores = {};
        participants.forEach(function (pl) {
          var base =
            esc(pl.name) + "\\s*\\[" + esc(pl.id) + "\\]\\s*[-–—:]\\s*";
          var m = report.match(new RegExp(base + "(\\d+(?:[.,]\\d+)?)", "i"));
          if (m) {
            scores[pl.id] = Number(m[1].replace(",", "."));
            return;
          }
          m = report.match(
            new RegExp(
              base + "профессии\\s*:\\s*(\\d+)\\s*,\\s*тайны\\s*:\\s*(\\d+)",
              "i",
            ),
          );
          scores[pl.id] = m ? Number(m[1]) + Number(m[2]) : 0;
        });
        var ag = report.match(
            /Все\s+угадали\s+профессию\s*:\s*(.+?)\s*\[(\d+)\]/i,
          ),
          agId = ag ? ag[2] : null;
        var max = Math.max.apply(
            null,
            participants.map(function (pl) {
              return scores[pl.id];
            }),
          ),
          out = {};
        participants.forEach(function (pl) {
          if (pl.id === agId)
            out[pl.id] = getPoints("sled", "player", "all_guessed") || 0;
          else if (scores[pl.id] === max)
            out[pl.id] = getPoints("sled", "player", "first") || 0;
          else out[pl.id] = getPoints("sled", "player", "other") || 0;
        });
        return out;
      }

      function collectParticipants(game, lines, report, rounds) {
        var list = [],
          pIdx = -1;
        for (var i = 0; i < lines.length; i++)
          if (/^Участники\s*:/i.test(lines[i])) {
            pIdx = i;
            break;
          }
        if (pIdx === -1) throw new Error("нет блока «Участники:»");
        if (game.code === "nahshpi" && rounds > 1) {
          var fr = report.match(
            /Раунд\s+1\s*:\s*([\s\S]*?)(?=\n\s*Раунд\s+\d+\s*:|$)/i,
          );
          if (!fr) throw new Error("не найден «Раунд 1:»");
          var fl = fr[1]
              .split(/\r?\n/)
              .map(function (l) {
                return l.trim();
              })
              .filter(Boolean),
            fi = -1;
          for (var a = 0; a < fl.length; a++)
            if (/^Участники\s*:/i.test(fl[a])) {
              fi = a;
              break;
            }
          if (fi === -1) throw new Error("в «Раунде 1» нет блока «Участники:»");
          for (var b = fi + 1; b < fl.length; b++) {
            var p = parsePlayer(fl[b]);
            if (p) list.push(p);
          }
          return list;
        }
        var stop = null;
        if (game.code === "splu" && rounds > 1) stop = /^Итоговые\s+очки\s*:/i;
        if (game.code === "sled") stop = /^Все\s+угадали\s+профессию\s*:/i;
        for (var j = pIdx + 1; j < lines.length; j++) {
          if (stop && stop.test(lines[j])) break;
          lines[j].split(",").forEach(function (part) {
            var q = parsePlayer(part);
            if (q) list.push(q);
          });
        }
        return list;
      }

      function pad(n) {
        return String(n).length < 2 ? "0" + n : String(n);
      }
      function formatWhen(v) {
        var m = String(v || "").match(
          /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/,
        );
        if (!m) return "";
        return (
          m[3] +
          "." +
          m[2] +
          "." +
          m[1] +
          " " +
          m[4] +
          ":" +
          m[5] +
          ":" +
          (m[6] || "00")
        );
      }

      function compute(text, whenValue) {
        var when = formatWhen(whenValue),
          reports = splitReports(text),
          rows = [],
          errors = [];
        var stats = {
          reports: reports.length,
          ok: 0,
          players: 0,
          playerPts: 0,
          leaderPts: 0,
        };
        reports.forEach(function (rep, idx) {
          var tag = "Отчёт №" + (idx + 1) + " (" + rep.gameName + ")",
            game = rep.game;
          if (!game) {
            errors.push(tag + ": такой игры нет в списке");
            return;
          }
          var lines = rep.lines,
            report = lines.join("\n");
          try {
            var leader = parseLeader(rep.leaderPart);
            if (!leader) throw new Error("ведущий указан не в виде «Имя [ID]»");
            var pc = report.match(/Кол-во игроков\s*:\s*(\d+)/i);
            if (!pc) throw new Error("не найдено «Кол-во игроков»");
            var n = Number(pc[1]),
              tm = report.match(/Время\s*:\s*(\d+)/i),
              time = tm ? tm[1] : "";
            var wm = report.match(/Следил\s*:\s*(.+)/i),
              wid = wm ? (wm[1].match(/(\d{3,})/) || [])[1] : "";
            var rm = report.match(/Кол-во раундов\s*:\s*(\d+)/i),
              rounds = rm ? Number(rm[1]) : 1;
            var participants = collectParticipants(game, lines, report, rounds);
            if (!participants.length) throw new Error("участники не найдены");
            if (participants.length !== n)
              throw new Error(
                "указано игроков " +
                  n +
                  ", найдено участников " +
                  participants.length,
              );
            var lp = leaderPointsFor(game, report, n);
            if (lp === null)
              throw new Error("не удалось посчитать баллы ведущего");
            var pp = {};
            if (game.pl === "rounds") {
              var calc =
                game.code === "nahshpi"
                  ? spyGame(report, participants)
                  : sleepGame(report, participants);
              if (calc === null)
                throw new Error(
                  "не удалось разобрать раунды, проверь формат отчёта",
                );
              pp = calc;
            } else if (game.pl === "rank")
              pp = investigation(report, participants);
            else
              participants.forEach(function (pl) {
                var p = simplePlayerPoints(game, pl);
                if (p === null)
                  errors.push(
                    tag +
                      ": не понял результат у игрока " +
                      pl.name +
                      " [" +
                      pl.id +
                      "] («" +
                      pl.result +
                      "»), строка пропущена",
                  );
                else pp[pl.id] = p;
              });
            var block = [
              {
                id: leader.id,
                date: when,
                type: "Ведение: " + game.name,
                report: report,
                reportTitle: tag,
                points: lp,
                note: "Игроков: " + n,
                watch: wid || "",
                mins: time,
                lead: true,
                first: true,
              },
            ];
            participants.forEach(function (pl) {
              if (pp[pl.id] === undefined) return;
              block.push({
                id: pl.id,
                date: when,
                type: "Игра: " + game.name,
                report: report,
                reportTitle: tag,
                points: pp[pl.id],
                note:
                  game.pl === "rounds" && rounds > 1
                    ? "Раундов: " + rounds
                    : pl.result,
                lead: false,
                first: false,
              });
              stats.players++;
              stats.playerPts += Number(pp[pl.id]);
            });
            rows = rows.concat(block);
            stats.leaderPts += Number(lp);
            stats.ok++;
          } catch (e) {
            errors.push(tag + ": " + e.message);
          }
        });
        if (!reports.length && text.trim())
          errors.push(
            "Не найдено ни одного отчёта. Первая строка отчёта должна выглядеть так: «Имя [ID], Название игры».",
          );
        return { rows: rows, errors: errors, stats: stats };
      }

