package com.musgaum.romulti

object I18n {
    val supportedLanguages = listOf("pt-BR", "en-US", "es-ES")

    private val ptBr = mapOf(
        "pane" to "Aba",
        "landscape" to "2×2",
        "portrait" to "1×4",
        "reloadAll" to "Recarregar todas",
        "settings" to "Configurações",
        "language" to "Idioma",
        "hidePaneBars" to "Ocultar barras das abas",
        "keepScreenOn" to "Manter tela sempre ligada",
        "autoReconnect" to "Reconexão automática por aba (min)",
        "resetUrls" to "Abrir todas as 4 abas no padrão",
        "close" to "Fechar",
        "save" to "Salvar",
        "donationTitle" to "Apoie o RO Multi",
        "donationMessage" to "Considere fazer uma doação, Qualquer valor é bem vindo e me incentiva a continuar! 😊",
        "pixCopyLabel" to "Pix Copia-e-cola (toque para copiar):",
        "pixCopied" to "Código PIX copiado"
    )

    private val enUs = mapOf(
        "pane" to "Tab",
        "landscape" to "2×2",
        "portrait" to "1×4",
        "reloadAll" to "Reload all",
        "settings" to "Settings",
        "language" to "Language",
        "hidePaneBars" to "Hide tab bars",
        "keepScreenOn" to "Keep screen awake",
        "autoReconnect" to "Auto-reconnect per tab (min)",
        "resetUrls" to "Open all 4 tabs at default URL",
        "close" to "Close",
        "save" to "Save",
        "donationTitle" to "Support RO Multi",
        "donationMessage" to "Considere fazer uma doação, Qualquer valor é bem vindo e me incentiva a continuar! 😊",
        "pixCopyLabel" to "Pix Copy & Paste (tap to copy):",
        "pixCopied" to "PIX code copied"
    )

    private val esEs = mapOf(
        "pane" to "Pestaña",
        "landscape" to "2×2",
        "portrait" to "1×4",
        "reloadAll" to "Recargar todas",
        "settings" to "Configuración",
        "language" to "Idioma",
        "hidePaneBars" to "Ocultar barras de pestañas",
        "keepScreenOn" to "Mantener pantalla encendida",
        "autoReconnect" to "Reconexión automática por pestaña (min)",
        "resetUrls" to "Abrir las 4 pestañas en la URL predeterminada",
        "close" to "Cerrar",
        "save" to "Guardar",
        "donationTitle" to "Apoya a RO Multi",
        "donationMessage" to "Considere fazer uma doação, Qualquer valor é bem vindo e me incentiva a continuar! 😊",
        "pixCopyLabel" to "Pix Copia y pega (toca para copiar):",
        "pixCopied" to "Código PIX copiado"
    )

    fun t(lang: String, key: String): String {
        val dict = when (lang) {
            "en-US" -> enUs
            "es-ES" -> esEs
            else -> ptBr
        }
        return dict[key] ?: ptBr[key] ?: key
    }
}
