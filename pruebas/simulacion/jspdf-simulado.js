/* jsPDF simulado para las pruebas: acepta cualquier llamada de dibujo y devuelve un PDF vacío.
   Apunta en window.__pdf las páginas y textos escritos para poder comprobarlos. */
(function () {
  window.__pdf = { documentos: 0, textos: [] };
  function JsPDF() {
    var paginas = 1, actual = 1;
    window.__pdf.documentos++;
    var conocidos = {
      text: function (t) { window.__pdf.textos.push([].concat(t).join(' ')); return doc; },
      splitTextToSize: function (t) { return String(t).split('\n'); },
      getTextWidth: function (t) { return String(t).length * 2; },
      getStringUnitWidth: function (t) { return String(t).length * 0.5; },
      addPage: function () { paginas++; actual = paginas; return doc; },
      getNumberOfPages: function () { return paginas; },
      setPage: function (n) { actual = n; return doc; },
      getCurrentPageInfo: function () { return { pageNumber: actual }; },
      output: function (tipo) { return tipo === 'blob' ? new Blob(['%PDF-simulado'], { type: 'application/pdf' }) : new TextEncoder().encode('%PDF-simulado').buffer; },
      getFontSize: function () { return 10; },
      getLineHeightFactor: function () { return 1.15; },
      internal: { pageSize: { getWidth: function () { return 210; }, getHeight: function () { return 297; }, width: 210, height: 297 } }
    };
    var doc = new Proxy(conocidos, {
      get: function (o, k) { return k in o ? o[k] : function () { return doc; }; }
    });
    return doc;
  }
  function Campo() {}
  window.jspdf = { jsPDF: JsPDF, AcroFormTextField: Campo };
})();
