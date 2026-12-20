"use strict";

/* ================= ACCIONES ================= */
function cur() {
  return S.view.s;
}
function task(clave) {
  return cur().tareas.find(function (tarea) {
    return tarea.k === clave;
  });
}
async function persist() {
  var sesion = cur();
  await saveSession(sesion);
}
app.addEventListener("click", async function (ev) {
  var b = ev.target.closest("[data-act]");
  if (!b || b.disabled) return;
  var a = b.dataset.act,
    s,
    x;
  if (a === "day") return;
  switch (a) {
    case "role":
      if (!roleOk(b.dataset.r)) return;
      S.role = b.dataset.r;
      if (S.role === "admin") cargaAdmin();
      try {
        localStorage.setItem(LS + "-rol", S.role);
      } catch (e) {}
      go({ name: "home" });
      break;
    case "wk":
      S.week = addDays(S.week, +b.dataset.d);
      stay();
      break;
    case "home":
      go({ name: "home" });
      break;
    case "open":
      if (!roleOk(b.dataset.t) && !ME.owner) return;
      s = JSON.parse(JSON.stringify(sessionFor(b.dataset.t, b.dataset.f)));
      var nch = normaliza(s);
      go({ name: "session", s: s });
      if (nch && !s.virtual) await persist();
      break;
    case "newDay":
      var f = document.getElementById("nd").value;
      if (!f) {
        toast("Elige una fecha.");
        return;
      }
      s = sessionFor(b.dataset.t, f);
      go({ name: "session", s: JSON.parse(JSON.stringify(s)) });
      break;
    case "accept":
      x = task(b.dataset.k);
      x.dec = "ok";
      stay();
      await persist();
      break;
    case "acceptAll":
      cur().tareas.forEach(function (t) {
        if (t.dec === "pend") t.dec = "ok";
      });
      stay();
      await persist();
      break;
    case "f11":
      S.view.swap = b.dataset.k;
      S.view.f11 = b.dataset.v;
      S.view.edit = null;
      stay();
      break;
    case "swap":
      S.view.f11 = null;
      S.view.swap = S.view.swap === b.dataset.k ? null : b.dataset.k;
      S.view.swapPr = S.view.swap ? task(b.dataset.k).prin : null;
      S.view.edit = null;
      stay();
      break;
    case "tipo":
      s = cur();
      if (s.estado === "confirmada") return;
      var nd = makeDraft(s.equipo, s.fecha, b.dataset.v);
      nd.virtual = s.virtual;
      S.view.s = nd;
      S.view.swap = null;
      S.view.edit = null;
      stay();
      if (!nd.virtual) await persist();
      toast("Borrador rehecho como sesión " + TIPOS[b.dataset.v].toLowerCase());
      break;
    case "pickSwap":
      x = task(b.dataset.k);
      var nb = BYID[b.dataset.b],
        nt = fromBank(
          nb,
          x.slot,
          x.dur,
          cur().pr === "jc" || cur().pr === "co" ? cur().pr : cur().prTarea,
        );
      S.view.f11 = null;
      nt.k = x.k;
      nt.dec = "mod";
      nt.prin = nb.pr || x.prin;
      cur().tareas[cur().tareas.indexOf(x)] = nt;
      S.view.swap = null;
      stay();
      await persist();
      toast("Ejercicio cambiado");
      break;
    case "edit":
      S.view.edit = b.dataset.k;
      S.view.swap = null;
      stay();
      break;
    case "cancelEdit":
      S.view.edit = null;
      stay();
      break;
    case "saveEdit":
      x = task(b.dataset.k);
      x.nombre = document.getElementById("e-n").value.trim() || x.nombre;
      x.dur = +document.getElementById("e-d").value || x.dur;
      x.obj = document.getElementById("e-o").value.trim();
      x.org = document.getElementById("e-g").value.trim();
      x.esp = document.getElementById("e-s").value.trim();
      x.cons = document.getElementById("e-c").value.trim();
      x.carga = document.getElementById("e-k").value.trim();
      var ep = document.getElementById("e-p");
      if (ep) {
        var pl = ep.value
          .split("\n")
          .map(function (l) {
            return l.trim();
          })
          .filter(Boolean);
        if (
          pl.join("|") !==
          (progresion(Object.assign({}, x, { prog: null }), cur()) || [])
            .map(function (t) {
              return t.txt;
            })
            .join("|")
        )
          x.prog = pl;
        else delete x.prog;
      }
      x.dec = "mod";
      S.view.edit = null;
      stay();
      await persist();
      break;
    case "remove":
      s = cur();
      s.tareas = s.tareas.filter(function (t) {
        return t.k !== b.dataset.k;
      });
      stay();
      await persist();
      toast("Ejercicio quitado");
      break;
    case "addTask":
      S.view.adding = !S.view.adding;
      S.view.addSlot = S.view.addSlot || "p1";
      stay();
      break;
    case "pickAdd":
      s = cur();
      var asl = S.view.addSlot || "p1",
        ab = BYID[b.dataset.b],
        nx = fromBank(
          ab,
          asl,
          asl === "p1" || asl === "p2" ? 15 : 10,
          s.pr === "jc" || s.pr === "co" ? s.pr : s.prTarea,
        );
      nx.dec = "ok";
      var order = Object.keys(SLOTS),
        pos = s.tareas.length;
      for (var i = 0; i < s.tareas.length; i++) {
        if (order.indexOf(s.tareas[i].slot) > order.indexOf(asl)) {
          pos = i;
          break;
        }
      }
      s.tareas.splice(pos, 0, nx);
      S.view.adding = false;
      stay();
      await persist();
      toast("Ejercicio añadido");
      break;
    case "confirm":
      s = cur();
      s.estado = "confirmada";
      s.confirmado = Date.now();
      stay();
      await persist();
      toast("Sesión confirmada");
      break;
    case "val":
      x = task(b.dataset.k);
      x.val = +b.dataset.v;
      var ta = document.getElementById("v-" + x.k);
      if (ta) x.valObs = ta.value.trim();
      stay();
      await persist();
      toast("Valoración guardada");
      break;
    case "asisAll":
      s = cur();
      s.asis = {};
      stay();
      await persist();
      toast("Todos asisten");
      break;
    case "asis":
      s = cur();
      s.asis = s.asis || {};
      var jv = s.asis[b.dataset.j] || "";
      var nv = jv ? "" : "f";
      if (nv) s.asis[b.dataset.j] = nv;
      else delete s.asis[b.dataset.j];
      stay();
      await persist();
      break;
    case "addExtra":
      s = cur();
      var exn = document.getElementById("exn").value.trim();
      if (!exn) {
        toast("Escribe el nombre.");
        return;
      }
      s.extra = (s.extra || []).concat([
        {
          id: "x-" + uid(),
          n: exn,
          d: "",
          pt: document.getElementById("exp").checked,
          extra: true,
        },
      ]);
      stay();
      await persist();
      toast("Jugador añadido a esta sesión");
      break;
    case "rmExtra":
      s = cur();
      s.extra = (s.extra || []).filter(function (j) {
        return j.id !== b.dataset.j;
      });
      stay();
      await persist();
      break;
    case "mix":
      x = task(b.dataset.k);
      x.mix = (x.mix || 0) + 1;
      S.keepOpen = x.k;
      stay();
      await persist();
      break;
    case "rAdd":
      var rn = document.getElementById("rn").value.trim();
      if (!rn) {
        toast("Escribe el nombre.");
        return;
      }
      var rtid = b.dataset.t,
        rd = document.getElementById("rd").value.trim(),
        rp = document.getElementById("rp").checked;
      editRoster(rtid, function (l) {
        l.push({ id: "j-" + rtid + "-" + uid(), n: rn, d: rd, pt: rp });
        return l;
      });
      stay();
      await saveRoster();
      toast("Jugador añadido");
      break;
    case "rDel":
      editRoster(b.dataset.t, function (l) {
        return l.filter(function (j) {
          return j.id !== b.dataset.j;
        });
      });
      stay();
      await saveRoster();
      toast("Jugador quitado de la plantilla");
      break;
    case "rGk":
      editRoster(b.dataset.t, function (l) {
        l.forEach(function (j) {
          if (j.id === b.dataset.j) j.pt = !j.pt;
        });
        return l;
      });
      stay();
      await saveRoster();
      break;
    case "solSend":
      var se = document.getElementById("solEq").value;
      if (!ME.uid || !se) return;
      try {
        await S.db.doc("solicitudes/" + ME.uid).set({ equipo: se, t: Date.now() });
        toast("Solicitud enviada");
      } catch (e) {
        toast(
          "No se ha podido enviar. Pide a coordinación que te dé permiso de edición al compartir.",
        );
      }
      break;
    case "solDel":
      try {
        await S.db.doc("solicitudes/" + ME.uid).delete();
      } catch (e) {}
      break;
    case "solOk":
      if (!ME.owner) return;
      var su = b.dataset.u,
        sq = S.sol[su];
      if (!sq) return;
      await darEquipo(su, sq.equipo);
      try {
        await S.db.doc("solicitudes/" + su).delete();
      } catch (e) {}
      delete S.sol[su];
      stay();
      toast("Acceso dado a " + who(su));
      break;
    case "solNo":
      if (!ME.owner) return;
      try {
        await S.db.doc("solicitudes/" + b.dataset.u).delete();
      } catch (e) {}
      delete S.sol[b.dataset.u];
      stay();
      toast("Solicitud rechazada");
      break;
    case "pdf":
      s = cur();
      b.disabled = true;
      var ob = b.textContent;
      b.textContent = "Preparando…";
      try {
        var buf = await chuletaPdf(s),
          fn =
            "Chuleta_" +
            team(s.equipo)
              .n.normalize("NFD")
              .replace(/[̀-ͯ]/g, "")
              .replace(/[^A-Za-z0-9]+/g, "_") +
            "_" +
            s.fecha +
            ".pdf";
        window.__lastPdf = buf.slice(0);
        if (S.dl) {
          await S.dl.save({ filename: fn, data: new Blob([buf], { type: "application/pdf" }) });
          toast("Chuleta descargada");
        } else toast("La descarga solo funciona en la plataforma publicada.");
      } catch (e) {
        if (!(e && e.code === "declined"))
          toast(
            e && e.message === "jspdf"
              ? "No se ha podido cargar el generador de PDF. Revisa la conexión."
              : "No se ha podido generar la chuleta.",
          );
      }
      b.disabled = false;
      b.textContent = ob;
      break;
    case "fe":
      S.view.fe = b.dataset.e;
      stay();
      break;
    case "fs":
      S.view.fs = b.dataset.e;
      stay();
      break;
    case "fm":
      S.view.fm = b.dataset.e;
      stay();
      break;
    case "export":
      try {
        await S.dl.save({
          filename:
            "sesiones-" +
            String(S.clubName || "metodix")
              .normalize("NFD")
              .replace(/[\u0300-\u036f]/g, "")
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "-") +
            "-" +
            today() +
            ".json",
          data: JSON.stringify(
            {
              sesiones: Object.keys(S.sessions).map(function (id) {
                return Object.assign({ id: id }, clean(S.sessions[id]));
              }),
              plantillas: TEAMS.reduce(function (o, t) {
                o[t.id] = plantilla(t.id);
                return o;
              }, {}),
            },
            null,
            2,
          ),
        });
      } catch (e) {
        if (!(e && e.code === "declined")) toast("No se ha podido descargar.");
      }
      break;
  }
});
app.addEventListener("change", async function (ev) {
  var ag = ev.target.closest('[data-act="asigT"]');
  if (ag && ME.owner) {
    var au = ag.dataset.u,
      at = ag.dataset.t;
    if (ag.checked) await darEquipo(au, at);
    else {
      S.asig[au] = (S.asig[au] || []).filter(function (x) {
        return x !== at;
      });
      await saveAsig();
    }
    stay();
    toast(ag.checked ? "Equipo asignado" : "Acceso al equipo retirado");
    return;
  }
  var t = ev.target;
  if (t.dataset && t.dataset.act === "day") {
    var tid = t.dataset.t,
      d = +t.dataset.d,
      cur0 = teamDays(team(tid)).slice();
    if (t.checked) {
      if (cur0.indexOf(d) < 0) cur0.push(d);
    } else
      cur0 = cur0.filter(function (x) {
        return x !== d;
      });
    S.config[tid] = Object.assign({}, S.config[tid], { dias: cur0 });
    await saveConfig();
    render();
  } else if (t.dataset && t.dataset.alt) {
    var tm = team(t.dataset.t),
      al0 = teamAlt(tm),
      nv;
    if (t.dataset.alt === "d")
      nv =
        t.value === ""
          ? null
          : { d: +t.value, ref: al0 ? addDays(monday(al0.ref), al0.par * 7) : S.week, par: 0 };
    else nv = t.value ? { d: al0.d, ref: monday(t.value), par: 0 } : al0;
    S.config[tm.id] = Object.assign({}, S.config[tm.id], { alt: nv });
    await saveConfig();
    render();
    toast(nv ? "Día alterno guardado" : "Sin día alterno");
  } else if (t.dataset && t.dataset.asis) {
    var sa = cur();
    if (!sa) return;
    sa.asis = sa.asis || {};
    if (t.value) sa.asis[t.dataset.asis] = t.value;
    else delete sa.asis[t.dataset.asis];
    stay();
    await persist();
    toast(t.value ? "Marcado como ausente" : "Marcado como que asiste");
  } else if (t.dataset && t.dataset.obs) {
    var so = cur();
    if (so) {
      so.obs = t.value.trim();
      await persist();
      toast("Observaciones guardadas");
    }
  } else if (t.dataset && t.dataset.vobs) {
    var x = task(t.dataset.vobs);
    if (x) {
      x.valObs = t.value.trim();
      await persist();
      toast("Comentario guardado");
    }
  } else if (t.id === "addslot") {
    S.view.addSlot = t.value;
    stay();
  }
});
