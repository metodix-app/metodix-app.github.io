"use strict";

/* ---------- Propuestas de ejercicios (entrenadores proponen, coordinación aprueba, Claude los añade al banco) ---------- */
S.props = [];
S.propsOk = false;
var PROP_EST = {
  pendiente: "Pendiente de revisar",
  aprobada: "Aprobada",
  enviada: "Aprobada",
  preparada: "Aprobada",
  anadida: "Ya en el banco",
  rechazada: "Rechazada",
};
var PROP_PILL = {
  pendiente: "mid",
  aprobada: "ok",
  enviada: "gold",
  anadida: "ok",
  rechazada: "bad",
};
async function cargaProps() {
  if (!SB || !ME.uid) return;
  var consulta = SB.from("docs").select("path,data").eq("club_id", CUENTA.club_id);
  consulta = consulta.like("path", "cuentas/" + ME.uid + "/propuestas/%");
  var respuesta = await consulta;
  if (respuesta.error) return;
  S.props = (respuesta.data || [])
    .map(function (fila) {
      return Object.assign({}, fila.data, { path: fila.path });
    })
    .sort(function (a, b) {
      return (b.t || 0) - (a.t || 0);
    });
  S.propsOk = true;
  if (S.ready) softRender();
}
function propCard(propuesta, coord) {
  var equipo = team(propuesta.equipo);
  var html =
    '<div style="border-top:1px dashed var(--line);padding-top:8px;display:grid;gap:4px">' +
    '<div class="row" style="justify-content:space-between"><b style="font:600 17px/1.15 var(--display)">' +
    esc(propuesta.nombre || "Sin nombre") +
    '</b><span class="pill ' +
    (PROP_PILL[propuesta.estado] || "") +
    '">' +
    esc(PROP_EST[propuesta.estado] || propuesta.estado) +
    "</span></div>" +
    '<span class="isub">' +
    (coord ? esc(propuesta.autorNombre || "Entrenador") + " · " : "") +
    esc(equipo ? equipo.n : "") +
    (propuesta.duracion ? " · " + esc(propuesta.duracion) + " min" : "") +
    (propuesta.modalidad ? " · " + esc(propuesta.modalidad) : "") +
    "</span>";
  if (propuesta.objetivo)
    html +=
      '<span style="font-size:14.5px"><b>Objetivo:</b> ' + esc(propuesta.objetivo) + "</span>";
  if (propuesta.comentario)
    html +=
      '<span class="note" style="margin:0">Coordinación: ' + esc(propuesta.comentario) + "</span>";
  html += '<div class="row">';
  html +=
    '<button type="button" class="btn ghost small" data-prop="ver" data-p="' +
    esc(propuesta.path) +
    '">Ver ficha</button>';
  if (coord) {
    if (propuesta.estado === "pendiente")
      html +=
        '<button type="button" class="btn small" data-prop="aprobar" data-p="' +
        esc(propuesta.path) +
        '">Aprobar</button><button type="button" class="btn danger small" data-prop="rechazar" data-p="' +
        esc(propuesta.path) +
        '">Rechazar</button>';
    if (propuesta.estado === "enviada")
      html +=
        '<button type="button" class="btn ghost small" data-prop="anadida" data-p="' +
        esc(propuesta.path) +
        '">Marcar como añadido al banco</button>';
  } else if (propuesta.estado === "pendiente" || propuesta.estado === "rechazada") {
    html +=
      '<button type="button" class="btn ghost small" data-prop="editar" data-p="' +
      esc(propuesta.path) +
      '">Editar</button>';
  }
  return html + "</div></div>";
}
function vPropTeam(equipo) {
  if (!SB || S.readOnly) return "";
  var mias = S.props.filter(function (propuesta) {
    return propuesta.path.indexOf("cuentas/" + ME.uid + "/") === 0;
  });
  return (
    '<div class="card" style="margin-top:14px;display:grid;gap:8px"><button type="button" class="btn" data-prop="nueva" data-eq="' +
    equipo.id +
    '">Proponer un ejercicio</button>' +
    mias
      .map(function (propuesta) {
        return propCard(propuesta, false);
      })
      .join("") +
    "</div>"
  );
}
function vPropCoord() {
  if (!SB || !ME.owner) return "";
  var pend = S.props.filter(function (propuesta) {
    return propuesta.estado === "pendiente";
  }).length;
  var aprobadas = S.props.filter(function (propuesta) {
    return propuesta.estado === "aprobada";
  }).length;
  var visibles = S.props.filter(function (propuesta) {
    return propuesta.estado !== "anadida" && propuesta.estado !== "rechazada";
  });
  var html =
    '<div class="section-h"><h2>Ejercicios propuestos</h2><span>' +
    pend +
    " por revisar · " +
    aprobadas +
    " aprobados sin enviar</span></div>" +
    '<div class="card" style="display:grid;gap:8px"><div class="row" style="justify-content:space-between">' +
    '<span class="note" style="margin:0">Los aprobados se copian y se pegan en el chat con Claude, que los pasa al formato del banco con su diagrama.</span>' +
    '<span class="row"><button type="button" class="btn ghost small" data-prop="nueva" data-eq="' +
    TEAMS[0].id +
    '">Proponer uno</button>' +
    '<button type="button" class="btn small" data-prop="copiar"' +
    (aprobadas ? "" : " disabled") +
    ">Copiar aprobados para Claude</button></span></div>" +
    (visibles.length
      ? visibles
          .map(function (propuesta) {
            return propCard(propuesta, true);
          })
          .join("")
      : '<p class="note" style="margin:0">No hay propuestas pendientes.</p>') +
    "</div>";
  return html;
}
function textoProp(propuesta) {
  var equipo = team(propuesta.equipo);
  return [
    "### " + (propuesta.nombre || "Ejercicio sin nombre"),
    "Propuesto por: " + (propuesta.autorNombre || "") + (equipo ? " (" + equipo.n + ")" : ""),
    "Modalidad: " +
      (propuesta.modalidad || "-") +
      " · Duración: " +
      (propuesta.duracion || "-") +
      " min · Etapas: " +
      ((propuesta.etapas || [])
        .map(function (etapa) {
          return ETAPAS[etapa] || etapa;
        })
        .join(", ") || "-"),
    "Fase / contenido: " + (propuesta.contenido || "-"),
    "Objetivo: " + (propuesta.objetivo || "-"),
    "Espacio: " +
      (propuesta.espacio || "-") +
      " · Jugadores: " +
      (propuesta.jugadores || "-") +
      " · Material: " +
      (propuesta.material || "-"),
    "Desarrollo: " + (propuesta.desarrollo || "-"),
    "Consignas: " + (propuesta.consignas || "-"),
    "Variantes / progresión: " + (propuesta.variantes || "-"),
    propuesta.foto ? "Tiene foto del diagrama (verla en la plataforma)." : "Sin foto del diagrama.",
  ].join("\n");
}
function abreProp(propuesta) {
  var editable =
    !propuesta.path || propuesta.estado === "pendiente" || propuesta.estado === "rechazada";
  if (
    propuesta.soloVer ||
    (propuesta.path && propuesta.path.indexOf("cuentas/" + ME.uid + "/") !== 0)
  )
    editable = false;
  var modal = document.getElementById("propModal");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "propModal";
    document.body.appendChild(modal);
  }
  function campo(id, etiqueta, valor, area, ayuda) {
    return (
      '<div class="field"><label for="pf-' +
      id +
      '">' +
      etiqueta +
      "</label>" +
      (area
        ? '<textarea id="pf-' +
          id +
          '"' +
          (editable ? "" : " readonly") +
          ' placeholder="' +
          (ayuda || "") +
          '">' +
          esc(valor || "") +
          "</textarea>"
        : '<input id="pf-' +
          id +
          '" value="' +
          esc(valor || "") +
          '"' +
          (editable ? "" : " readonly") +
          ' placeholder="' +
          (ayuda || "") +
          '">') +
      "</div>"
    );
  }
  var etapas = propuesta.etapas || [];
  modal.innerHTML =
    '<div style="position:fixed;inset:0;background:rgba(14,27,61,.45);z-index:60;overflow:auto;padding:24px 12px"><div class="card" style="max-width:720px;margin:0 auto;display:grid;gap:10px">' +
    '<div class="row" style="justify-content:space-between"><b style="font:700 22px/1.1 var(--display)">' +
    (propuesta.path ? esc(propuesta.nombre || "Ejercicio") : "Nuevo ejercicio") +
    '</b><button type="button" class="btn ghost small" data-prop="cerrar">Cerrar</button></div>' +
    campo(
      "nombre",
      "Nombre del ejercicio",
      propuesta.nombre,
      false,
      "Ej.: Rondo 4x2 con cambio de orientación",
    ) +
    '<div class="grid2" style="margin-top:0">' +
    '<div class="field"><label for="pf-equipo">Equipo con el que lo usas</label><select id="pf-equipo"' +
    (editable ? "" : " disabled") +
    ">" +
    TEAMS.map(function (equipo) {
      return (
        '<option value="' +
        equipo.id +
        '"' +
        (equipo.id === propuesta.equipo ? " selected" : "") +
        ">" +
        esc(equipo.n) +
        "</option>"
      );
    }).join("") +
    "</select></div>" +
    '<div class="field"><label for="pf-modalidad">Modalidad</label><select id="pf-modalidad"' +
    (editable ? "" : " disabled") +
    ">" +
    ["Campo", "Sala", "Sala y campo"]
      .map(function (opcion) {
        return (
          "<option" +
          (opcion === propuesta.modalidad ? " selected" : "") +
          ">" +
          opcion +
          "</option>"
        );
      })
      .join("") +
    "</select></div>" +
    campo("duracion", "Duración (minutos)", propuesta.duracion) +
    campo(
      "contenido",
      "Fase del juego o contenido",
      propuesta.contenido,
      false,
      "Ej.: pase y movimiento, salida de balón…",
    ) +
    "</div>" +
    '<div class="field"><label>Etapas en las que sirve</label><div class="days">' +
    Object.keys(ETAPAS)
      .map(function (etapa) {
        return (
          '<label><input type="checkbox" class="pf-et" value="' +
          etapa +
          '"' +
          (etapas.indexOf(etapa) >= 0 ? " checked" : "") +
          (editable ? "" : " disabled") +
          "> " +
          ETAPAS[etapa] +
          "</label>"
        );
      })
      .join("") +
    "</div></div>" +
    campo("objetivo", "Objetivo", propuesta.objetivo, true) +
    '<div class="grid2" style="margin-top:0">' +
    campo("espacio", "Espacio", propuesta.espacio, false, "Ej.: 20 × 15 m") +
    campo("jugadores", "Jugadores", propuesta.jugadores, false, "Ej.: 4 contra 2") +
    "</div>" +
    campo("material", "Material", propuesta.material) +
    campo("desarrollo", "Desarrollo (cómo funciona)", propuesta.desarrollo, true) +
    campo("consignas", "Consignas para los jugadores", propuesta.consignas, true) +
    campo("variantes", "Variantes o progresión", propuesta.variantes, true) +
    '<div class="field"><label for="pf-foto">Foto o dibujo del diagrama (opcional)</label>' +
    (propuesta.foto
      ? '<img src="' +
        propuesta.foto +
        '" alt="Diagrama propuesto" style="max-width:100%;border-radius:10px;border:1px solid var(--line);margin-bottom:6px">'
      : "") +
    (editable ? '<input id="pf-foto" type="file" accept="image/*">' : "") +
    "</div>" +
    (editable
      ? '<button type="button" class="btn" data-prop="guardar" data-p="' +
        esc(propuesta.path || "") +
        '">' +
        (propuesta.path ? "Guardar cambios" : "Enviar a coordinación") +
        "</button>"
      : "") +
    (propuesta.soloVer && propuesta.estado === "pendiente"
      ? '<div class="field"><label for="pf-coment">Comentario para el entrenador (opcional)</label><input id="pf-coment"></div><div class="row"><button type="button" class="btn" data-adm="comun" data-p="' +
        esc(propuesta.path) +
        '">Aprobar para el banco común</button><button type="button" class="btn ghost" data-adm="club" data-p="' +
        esc(propuesta.path) +
        '">Aprobar solo para ' +
        esc(propuesta.club || "su club") +
        '</button><button type="button" class="btn danger" data-adm="rechazar" data-p="' +
        esc(propuesta.path) +
        '">Rechazar</button></div>'
      : "") +
    "</div></div>";
}
function cierraProp() {
  var modal = document.getElementById("propModal");
  if (modal) modal.innerHTML = "";
}
function fotoReducida(file, ladoMaximo, tipo) {
  return new Promise(function (resolver, rechazar) {
    var lector = new FileReader();
    lector.onload = function () {
      var imagen = new Image();
      imagen.onload = function () {
        var escala = Math.min(1, (ladoMaximo || 1000) / Math.max(imagen.width, imagen.height)),
          lienzo = document.createElement("canvas");
        lienzo.width = Math.round(imagen.width * escala);
        lienzo.height = Math.round(imagen.height * escala);
        lienzo.getContext("2d").drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
        resolver(lienzo.toDataURL(tipo || "image/jpeg", 0.75));
      };
      imagen.onerror = rechazar;
      imagen.src = lector.result;
    };
    lector.onerror = rechazar;
    lector.readAsDataURL(file);
  });
}
function propBy(path) {
  return S.props.find(function (propuesta) {
    return propuesta.path === path;
  });
}
async function guardaProp(path, data) {
  var datos = Object.assign({}, data);
  delete datos.path;
  await S.db.doc(path).set(datos);
}
document.addEventListener("click", async function (e) {
  var b = e.target.closest("[data-prop]");
  if (!b || !SB) return;
  var a = b.dataset.prop,
    p = b.dataset.p ? propBy(b.dataset.p) : null;
  try {
    if (a === "nueva") {
      abreProp({ equipo: b.dataset.eq, modalidad: "Campo", etapas: [], estado: "pendiente" });
      return;
    }
    if (a === "ver" || a === "editar") {
      if (p) abreProp(p);
      return;
    }
    if (a === "cerrar") {
      cierraProp();
      return;
    }
    b.disabled = true;
    if (a === "guardar") {
      function v(id) {
        var el = document.getElementById("pf-" + id);
        return el ? el.value.trim() : "";
      }
      if (!v("nombre")) {
        toast("Ponle un nombre al ejercicio.");
        b.disabled = false;
        return;
      }
      var prev = b.dataset.p ? propBy(b.dataset.p) : null;
      var d = {
        nombre: v("nombre"),
        equipo: v("equipo"),
        modalidad: v("modalidad"),
        duracion: v("duracion"),
        contenido: v("contenido"),
        etapas: Array.from(document.querySelectorAll(".pf-et:checked")).map(function (x) {
          return x.value;
        }),
        objetivo: v("objetivo"),
        espacio: v("espacio"),
        jugadores: v("jugadores"),
        material: v("material"),
        desarrollo: v("desarrollo"),
        consignas: v("consignas"),
        variantes: v("variantes"),
        foto: prev ? prev.foto || "" : "",
        estado: "pendiente",
        comentario: "",
        autor: ME.uid,
        autorNombre: (CUENTA && CUENTA.nombre) || "",
        t: Date.now(),
      };
      var fi = document.getElementById("pf-foto");
      if (fi && fi.files && fi.files[0]) d.foto = await fotoReducida(fi.files[0]);
      var path = b.dataset.p || "cuentas/" + ME.uid + "/propuestas/p" + Date.now().toString(36);
      await guardaProp(path, d);
      cierraProp();
      toast(ME.owner ? "Ejercicio guardado" : "Enviado a coordinación");
      await cargaProps();
    } else if ((a === "aprobar" || a === "rechazar") && p && ME.owner) {
      var c = document.getElementById("pf-coment");
      p.estado = a === "aprobar" ? "aprobada" : "rechazada";
      p.comentario = c ? c.value.trim() : p.comentario || "";
      await guardaProp(p.path, p);
      cierraProp();
      toast(a === "aprobar" ? "Aprobado" : "Rechazado");
      await cargaProps();
    } else if (a === "anadida" && p && ME.owner) {
      p.estado = "anadida";
      await guardaProp(p.path, p);
      await cargaProps();
    } else if (a === "copiar" && ME.owner) {
      var apr = S.props.filter(function (x) {
        return x.estado === "aprobada";
      });
      var txt =
        "Claude, añade estos ejercicios aprobados al banco de Metodix (formato de la plataforma, con su diagrama):\n\n" +
        apr.map(textoProp).join("\n\n");
      await navigator.clipboard.writeText(txt);
      for (var i = 0; i < apr.length; i++) {
        apr[i].estado = "enviada";
        await guardaProp(apr[i].path, apr[i]);
      }
      toast("Copiados " + apr.length + ". Pégalos en el chat con Claude.");
      await cargaProps();
    }
  } catch (err) {
    toast("No se ha podido completar: " + ((err && err.message) || ""));
  }
  b.disabled = false;
});
