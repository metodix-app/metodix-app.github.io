"use strict";

/* ================= CONEXIÓN CON SUPABASE (web propia) =================
   Cuando la plataforma NO se abre dentro de Claude, los datos se guardan en Supabase.
   Este bloque imita la base de datos de Claude (doc/collection/onSnapshot/set/delete)
   para que el resto del programa funcione igual. Los permisos los decide Supabase
   (ver supabase/esquema.sql): cada entrenador solo ve lo suyo y coordinación lo ve todo. */
var SB_URL = "https://rnbqhzoxmvavktleiblc.supabase.co";
var SB_KEY = "sb_publishable_ZSof4H6DRxPIhFRZIGQnbA_YuK281gm";
var SB = null,
  CUENTA = null;

function sbDb(cliente, club) {
  var cache = {},
    colL = [],
    docL = [];
  function parent(ruta) {
    return ruta.slice(0, ruta.lastIndexOf("/"));
  }
  function last(ruta) {
    return ruta.slice(ruta.lastIndexOf("/") + 1);
  }
  function fireDoc(oyente) {
    var datos = cache[oyente.p];
    oyente.cb({
      exists: datos !== undefined,
      data: function () {
        return datos;
      },
    });
  }
  function fireCol(oyente) {
    var docs = Object.keys(cache)
      .filter(function (clave) {
        return parent(clave) === oyente.p;
      })
      .map(function (clave) {
        return {
          id: last(clave),
          data: function () {
            return cache[clave];
          },
        };
      });
    oyente.cb({ docs: docs });
  }
  function emit(ruta) {
    docL.forEach(function (oyente) {
      if (oyente.p === ruta) fireDoc(oyente);
    });
    colL.forEach(function (oyente) {
      if (parent(ruta) === oyente.p) fireCol(oyente);
    });
  }
  var loaded = (async function () {
    var from = 0;
    for (;;) {
      var respuesta = await cliente
        .from("docs")
        .select("path,data")
        .eq("club_id", club)
        .range(from, from + 999);
      if (respuesta.error) throw respuesta.error;
      respuesta.data.forEach(function (fila) {
        cache[fila.path] = fila.data;
      });
      if (respuesta.data.length < 1000) break;
      from += 1000;
    }
  })();
  cliente
    .channel("docs-" + club)
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "docs", filter: "club_id=eq." + club },
      function (evento) {
        if (evento.eventType === "DELETE") {
          var ruta = evento.old && evento.old.path;
          if (ruta && ruta in cache) {
            delete cache[ruta];
            emit(ruta);
          }
        } else if (evento.new && evento.new.path) {
          cache[evento.new.path] = evento.new.data;
          emit(evento.new.path);
        }
      },
    )
    .subscribe();
  function listen(list, oyente, fire) {
    list.push(oyente);
    loaded.then(
      function () {
        fire(oyente);
      },
      function (e) {
        if (oyente.err) oyente.err(e);
      },
    );
    return function () {
      var i = list.indexOf(oyente);
      if (i >= 0) list.splice(i, 1);
    };
  }
  async function put(ruta, datos) {
    var respuesta = await cliente
      .from("docs")
      .upsert({ club_id: club, path: ruta, data: datos, updated_at: new Date().toISOString() });
    if (respuesta.error) throw respuesta.error;
    cache[ruta] = datos;
    emit(ruta);
  }
  async function del(ruta) {
    var respuesta = await cliente.from("docs").delete().eq("club_id", club).eq("path", ruta);
    if (respuesta.error) throw respuesta.error;
    delete cache[ruta];
    emit(ruta);
  }
  function doc(ruta) {
    return {
      onSnapshot: function (alCambiar, alFallar) {
        return listen(docL, { p: ruta, cb: alCambiar, err: alFallar }, fireDoc);
      },
      set: function (datos) {
        return put(ruta, datos);
      },
      delete: function () {
        return del(ruta);
      },
    };
  }
  function collection(ruta) {
    return {
      onSnapshot: function (alCambiar, alFallar) {
        return listen(colL, { p: ruta, cb: alCambiar, err: alFallar }, fireCol);
      },
      doc: function (i) {
        return doc(ruta + "/" + i);
      },
    };
  }
  return { doc: doc, collection: collection };
}

function sbUser(cliente, uid) {
  return {
    isOwner: async function () {
      return CUENTA && CUENTA.rol === "coord";
    },
    id: async function () {
      return uid;
    },
    can: async function () {
      return true;
    },
    profiles: async function (ids) {
      var respuesta = await cliente.from("miembros").select("user_id,nombre").in("user_id", ids);
      var nombres = {};
      (respuesta.data || []).forEach(function (fila) {
        nombres[fila.user_id] = { name: fila.nombre };
      });
      return nombres;
    },
  };
}

var sbDownloads = {
  save: async function (opciones) {
    var blob =
      opciones.data instanceof Blob
        ? opciones.data
        : new Blob([opciones.data], { type: "application/json" });
    var url = URL.createObjectURL(blob),
      enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = opciones.filename;
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 4000);
  },
};
