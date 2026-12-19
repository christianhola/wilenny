Feature: Catálogo de skills y plugins

  Scenario: Instalar un plugin sin auth
    Given un item con auth_type "none"
    When el usuario pulsa Agregar
    Then el item se instala al instante
    And su connection_status es "not_required"
    And aparece como "Listo"

  Scenario: Instalar un plugin con oauth
    Given un item con auth_type "oauth"
    When el usuario pulsa Agregar
    Then el item se instala al instante
    And su connection_status es "disconnected"
    And aparece como "Sin conectar"

  Scenario: Llamada MCP sin conexión devuelve AUTH_REQUIRED
    Given un plugin instalado con auth_type "oauth" y connection_status "disconnected"
    When el agente intenta usar una tool MCP de ese plugin
    Then la llamada se pausa
    And se devuelve AUTH_REQUIRED con plugin y método
    And el chat muestra la tarjeta de conexión

  Scenario: Conectar reintenta la acción pendiente
    Given una llamada MCP pendiente por AUTH_REQUIRED
    When el usuario conecta con OAuth o API key
    Then connection_status pasa a "connected"
    And la acción pendiente se reintenta

  Scenario: Doctor muestra diagnóstico
    Given un plugin instalado
    When se ejecuta /slug:doctor
    Then se muestra instalado, activo, auth_type, connection_status, MCP y credencial