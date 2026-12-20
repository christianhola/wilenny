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

  Scenario: El botón Agregado no desinstala
    Given un item ya instalado
    When el usuario ve la tarjeta del item
    Then el botón muestra "Agregado"
    And al pulsarlo no se desinstala

  Scenario: Desinstalar y activar se hacen desde el detalle
    Given un item instalado
    When el usuario abre el detalle
    Then puede activar o desactivar el item
    And puede desinstalarlo

  Scenario: Conectar nunca marca connected sin credenciales
    Given un item instalado con auth_type "oauth"
    When el usuario pulsa Conectar
    Then se abre el flujo OAuth real del conector
    And no se marca connected hasta que el backend guarda la cuenta

  Scenario: Llamada MCP sin conexión devuelve AUTH_REQUIRED
    Given un plugin instalado con auth_type "oauth" y connection_status "disconnected"
    When el agente intenta usar una tool MCP de ese plugin
    Then la llamada se pausa
    And se devuelve AUTH_REQUIRED con plugin y método
    And el chat muestra la tarjeta de conexión

  Scenario: Doctor muestra diagnóstico real
    Given un plugin instalado
    When el usuario abre el detalle y pulsa Doctor
    Then se muestra instalado, activo, auth_type, connection_status, MCP y credenciales
    And los checks vienen del backend

  Scenario: Sugerencias de conectores usa la preferencia real
    Given el usuario está en el tab Skills
    When cambia el switch de Sugerencias de conectores
    Then se guarda la preferencia en el backend
