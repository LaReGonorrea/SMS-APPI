const express = require("express");
const axios = require("axios");

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;
const API_KEY = process.env.API_KEY || "mi_clave_secreta"; // Cambia esto

// =============================================
// RUTA PRINCIPAL — Verificar que funciona
// =============================================
app.get("/", (req, res) => {
  res.json({
    status: "✅ API SMS funcionando",
    version: "1.0",
    rutas: {
      "POST /enviar": "Enviar un SMS",
      "POST /enviar-masivo": "Enviar SMS a varios números",
    },
  });
});

// =============================================
// RUTA — Enviar un SMS
// =============================================
// Ejemplo de uso:
// POST /enviar
// Body: { "numero": "+1234567890", "mensaje": "Hola cliente!" }
// Headers: { "x-api-key": "mi_clave_secreta" }
// =============================================
app.post("/enviar", async (req, res) => {
  // Verificar API key
  if (req.headers["x-api-key"] !== API_KEY) {
    return res.status(401).json({ error: "❌ API key inválida" });
  }

  const { numero, mensaje } = req.body;

  // Validar campos
  if (!numero || !mensaje) {
    return res.status(400).json({ error: "❌ Faltan campos: numero y mensaje son requeridos" });
  }

  try {
    const respuesta = await axios.post("https://textbelt.com/text", {
      phone: numero,
      message: mensaje,
      key: process.env.TEXTBELT_KEY || "textbelt", // textbelt = 1 gratis/día
    });

    if (respuesta.data.success) {
      return res.json({
        success: true,
        mensaje: "✅ SMS enviado correctamente",
        numero: numero,
        textosRestantes: respuesta.data.quotaRemaining,
      });
    } else {
      return res.status(500).json({
        success: false,
        error: "❌ No se pudo enviar el SMS",
        detalle: respuesta.data.error,
      });
    }
  } catch (err) {
    return res.status(500).json({ error: "❌ Error del servidor", detalle: err.message });
  }
});

// =============================================
// RUTA — Enviar SMS masivo
// =============================================
// Ejemplo de uso:
// POST /enviar-masivo
// Body: { "numeros": ["+1234567890", "+0987654321"], "mensaje": "Hola a todos!" }
// Headers: { "x-api-key": "mi_clave_secreta" }
// =============================================
app.post("/enviar-masivo", async (req, res) => {
  // Verificar API key
  if (req.headers["x-api-key"] !== API_KEY) {
    return res.status(401).json({ error: "❌ API key inválida" });
  }

  const { numeros, mensaje } = req.body;

  // Validar campos
  if (!numeros || !Array.isArray(numeros) || numeros.length === 0 || !mensaje) {
    return res.status(400).json({ error: "❌ Faltan campos: numeros (array) y mensaje son requeridos" });
  }

  const resultados = [];

  for (const numero of numeros) {
    try {
      const respuesta = await axios.post("https://textbelt.com/text", {
        phone: numero,
        message: mensaje,
        key: process.env.TEXTBELT_KEY || "textbelt",
      });

      resultados.push({
        numero,
        success: respuesta.data.success,
        error: respuesta.data.error || null,
      });

      // Pausa de 1 segundo entre envíos
      await new Promise((r) => setTimeout(r, 1000));
    } catch (err) {
      resultados.push({ numero, success: false, error: err.message });
    }
  }

  const exitosos = resultados.filter((r) => r.success).length;
  const fallidos = resultados.filter((r) => !r.success).length;

  return res.json({
    success: true,
    resumen: {
      total: numeros.length,
      exitosos,
      fallidos,
    },
    resultados,
  });
});

// =============================================
// INICIAR SERVIDOR
// =============================================
app.listen(PORT, () => {
  console.log(`🚀 API SMS corriendo en puerto ${PORT}`);
});
