sub init()
    ' Central LOCAL (rede da fabrica). Os enderecos abaixo sao trocados pelo script de empacotamento
    ' (scripts/package-roku.ps1) com base no config.json da Central.
    m.endpoint = "__CENTRAL_URL__/api/state"
    m.heartbeatEndpoint = "__CENTRAL_URL__/api/tv-status"
    appInfo = CreateObject("roAppInfo")
    m.appBuild = "0"
    if appInfo <> invalid
        manifestBuild = appInfo.GetValue("build_version")
        if manifestBuild <> invalid and manifestBuild <> "" then m.appBuild = manifestBuild.ToStr()
    end if
    m.appVersion = "V_" + m.appBuild
    ' Endereco reserva: o mesmo servidor por outra placa de rede (ex.: Wi-Fi), caso a principal falhe.
    m.emergencyEndpoints = [
        "__CENTRAL_URL_RESERVA__/api/state"
    ]
    ' Pacote por TV: nome da estacao que esta TV assume sozinha na primeira abertura (vazio = escolher no controle).
    m.preferredStationName = "__ESTACAO_PADRAO__"

    m.canvas = m.top.FindNode("canvas")
    m.contentGroup = m.top.FindNode("contentGroup")
    m.dashboardImageA = m.top.FindNode("dashboardImageA")
    m.dashboardImageB = m.top.FindNode("dashboardImageB")
    m.alertVideo = m.top.FindNode("alertVideo")
    m.messagePanel = m.top.FindNode("messagePanel")
    m.accent = m.top.FindNode("accent")
    m.kicker = m.top.FindNode("kicker")
    m.headline = m.top.FindNode("headline")
    m.body = m.top.FindNode("body")
    m.action = m.top.FindNode("action")
    m.actionBackground = m.top.FindNode("actionBackground")
    m.meta = m.top.FindNode("meta")
    m.pprPanel = m.top.FindNode("pprPanel")
    m.pprBackground = m.top.FindNode("pprBackground")
    m.pprHeaderLine = m.top.FindNode("pprHeaderLine")
    m.pprPeriodBackground = m.top.FindNode("pprPeriodBackground")
    m.pprGaugeCard = m.top.FindNode("pprGaugeCard")
    m.pprContentCard = m.top.FindNode("pprContentCard")
    m.pprKicker = m.top.FindNode("pprKicker")
    m.pprTitle = m.top.FindNode("pprTitle")
    m.pprThermometerGroup = m.top.FindNode("pprThermometerGroup")
    m.pprThermometerRail = m.top.FindNode("pprThermometerRail")
    m.pprThermometerTrack = m.top.FindNode("pprThermometerTrack")
    m.pprThermometerFill = m.top.FindNode("pprThermometerFill")
    m.pprThermometerGoalMarker = m.top.FindNode("pprThermometerGoalMarker")
    m.pprThermometerValueMarker = m.top.FindNode("pprThermometerValueMarker")
    m.pprBulb = m.top.FindNode("pprBulb")
    m.pprBulbTrack = m.top.FindNode("pprBulbTrack")
    m.pprPeriod = m.top.FindNode("pprPeriod")
    m.pprValueCaption = m.top.FindNode("pprValueCaption")
    m.pprValue = m.top.FindNode("pprValue")
    m.pprGoalContext = m.top.FindNode("pprGoalContext")
    m.pprName = m.top.FindNode("pprName")
    m.pprDescription = m.top.FindNode("pprDescription")
    m.pprStatusBackground = m.top.FindNode("pprStatusBackground")
    m.pprStatusAccent = m.top.FindNode("pprStatusAccent")
    m.pprStatus = m.top.FindNode("pprStatus")
    m.pprDetails = m.top.FindNode("pprDetails")
    m.pprProgressTrack = m.top.FindNode("pprProgressTrack")
    m.pprProgressFill = m.top.FindNode("pprProgressFill")
    m.pprSummaryGroup = m.top.FindNode("pprSummaryGroup")
    m.pprSummaryScoreCard = m.top.FindNode("pprSummaryScoreCard")
    m.pprSummaryTotalCard = m.top.FindNode("pprSummaryTotalCard")
    m.pprSummaryReachedCard = m.top.FindNode("pprSummaryReachedCard")
    m.pprSummaryAttentionCard = m.top.FindNode("pprSummaryAttentionCard")
    m.pprSummaryListCard = m.top.FindNode("pprSummaryListCard")
    m.pprSummaryAverage = m.top.FindNode("pprSummaryAverage")
    m.pprSummaryTotal = m.top.FindNode("pprSummaryTotal")
    m.pprSummaryReached = m.top.FindNode("pprSummaryReached")
    m.pprSummaryAttention = m.top.FindNode("pprSummaryAttention")
    m.pprSummaryList = m.top.FindNode("pprSummaryList")
    m.pprScale150 = m.top.FindNode("pprScale150")
    m.pprScale125 = m.top.FindNode("pprScale125")
    m.pprScale100 = m.top.FindNode("pprScale100")
    m.pprScale75 = m.top.FindNode("pprScale75")
    m.pprScale50 = m.top.FindNode("pprScale50")
    m.pprScale0 = m.top.FindNode("pprScale0")
    m.bannerGroup = m.top.FindNode("bannerGroup")
    m.bannerShadow = m.top.FindNode("bannerShadow")
    m.bannerBackground = m.top.FindNode("bannerBackground")
    m.bannerAccent = m.top.FindNode("bannerAccent")
    m.bannerIconBackground = m.top.FindNode("bannerIconBackground")
    m.bannerIcon = m.top.FindNode("bannerIcon")
    m.bannerCategory = m.top.FindNode("bannerCategory")
    m.bannerTitle = m.top.FindNode("bannerTitle")
    m.bannerBody = m.top.FindNode("bannerBody")
    m.bannerScrollingBody = m.top.FindNode("bannerScrollingBody")
    m.bannerDivider = m.top.FindNode("bannerDivider")
    m.bannerAction = m.top.FindNode("bannerAction")
    m.bannerMeta = m.top.FindNode("bannerMeta")
    m.stationLabel = m.top.FindNode("stationLabel")
    m.syncLabel = m.top.FindNode("syncLabel")
    m.stationOverlay = m.top.FindNode("stationOverlay")
    m.stationList = m.top.FindNode("stationList")
    m.loading = m.top.FindNode("loading")
    m.slideTimer = m.top.FindNode("slideTimer")
    m.countdownTimer = m.top.FindNode("countdownTimer")
    m.countdownOverlay = m.top.FindNode("countdownOverlay")
    m.countdownLabel = m.top.FindNode("countdownLabel")
    m.syncTimer = m.top.FindNode("syncTimer")
    m.heartbeatTimer = m.top.FindNode("heartbeatTimer")
    m.transitionTimer = m.top.FindNode("transitionTimer")
    m.imageLoadTimer = m.top.FindNode("imageLoadTimer")
    m.connectionRetryTimer = m.top.FindNode("connectionRetryTimer")
    m.introGroup = m.top.FindNode("introGroup")
    m.introVideo = m.top.FindNode("introVideo")
    m.introFallbackTimer = m.top.FindNode("introFallbackTimer")
    m.fetchWatchdogTimer = m.top.FindNode("fetchWatchdogTimer")
    m.playbackWatchdogTimer = m.top.FindNode("playbackWatchdogTimer")
    m.temporaryAlertTimer = m.top.FindNode("temporaryAlertTimer")
    m.temporaryAlertGapTimer = m.top.FindNode("temporaryAlertGapTimer")
    m.diagnosticsOverlay = m.top.FindNode("diagnosticsOverlay")
    m.diagnosticsText = m.top.FindNode("diagnosticsText")
    m.fadeIn = m.top.FindNode("fadeIn")
    m.imageEnter = m.top.FindNode("imageEnter")
    m.imageEnterOpacity = m.top.FindNode("imageEnterOpacity")
    m.imageEnterTranslation = m.top.FindNode("imageEnterTranslation")
    m.imageEnterScale = m.top.FindNode("imageEnterScale")
    m.imageExitOpacity = m.top.FindNode("imageExitOpacity")
    m.imageExitTranslation = m.top.FindNode("imageExitTranslation")
    m.temporaryAlertEnter = m.top.FindNode("temporaryAlertEnter")
    m.temporaryAlertExit = m.top.FindNode("temporaryAlertExit")
    m.temporaryAlertEnterScale = m.top.FindNode("temporaryAlertEnterScale")
    m.temporaryAlertEnterTranslation = m.top.FindNode("temporaryAlertEnterTranslation")
    m.temporaryAlertExitScale = m.top.FindNode("temporaryAlertExitScale")
    m.temporaryAlertExitTranslation = m.top.FindNode("temporaryAlertExitTranslation")
    m.temporaryAlertBannerEnterTranslation = m.top.FindNode("temporaryAlertBannerEnterTranslation")
    m.temporaryAlertBannerExitTranslation = m.top.FindNode("temporaryAlertBannerExitTranslation")
    m.temporaryAlertEnterContentOpacity = m.top.FindNode("temporaryAlertEnterContentOpacity")
    m.temporaryAlertExitContentOpacity = m.top.FindNode("temporaryAlertExitContentOpacity")
    m.temporaryAlertPulse = m.top.FindNode("temporaryAlertPulse")
    m.temporaryAlertBlink = m.top.FindNode("temporaryAlertBlink")

    m.slideTimer.ObserveField("fire", "onSlideTimer")
    m.countdownTimer.ObserveField("fire", "onCountdownTimer")
    m.syncTimer.ObserveField("fire", "onSyncTimer")
    m.heartbeatTimer.ObserveField("fire", "onHeartbeatTimer")
    m.transitionTimer.ObserveField("fire", "onTransitionTimer")
    m.imageLoadTimer.ObserveField("fire", "onImageLoadTimer")
    m.connectionRetryTimer.ObserveField("fire", "onConnectionRetryTimer")
    m.introVideo.ObserveField("state", "onIntroVideoState")
    m.introVideo.ObserveField("position", "onIntroVideoPosition")
    m.introFallbackTimer.ObserveField("fire", "onIntroFallbackTimer")
    m.fetchWatchdogTimer.ObserveField("fire", "onFetchWatchdogTimer")
    m.playbackWatchdogTimer.ObserveField("fire", "onPlaybackWatchdogTimer")
    m.temporaryAlertTimer.ObserveField("fire", "onTemporaryAlertTimer")
    m.temporaryAlertGapTimer.ObserveField("fire", "onTemporaryAlertGapTimer")
    m.dashboardImageA.ObserveField("loadStatus", "onImageALoadStatus")
    m.dashboardImageB.ObserveField("loadStatus", "onImageBLoadStatus")
    m.alertVideo.ObserveField("state", "onAlertVideoState")
    m.alertVideo.ObserveField("position", "onAlertVideoPosition")
    m.alertVideo.notificationInterval = 1
    m.stationList.ObserveField("itemSelected", "onStationSelected")

    m.state = invalid
    m.stations = []
    m.stationChoices = []
    m.temporaryAlerts = []
    m.temporaryAlertQueue = []
    m.activeTemporaryAlert = invalid
    m.completedTemporaryAlertVersions = {}
    m.slides = []
    m.slideIndex = -1
    m.lastRevision = -1
    m.lastUpdatedAt = ""
    m.lastPlaybackSignature = ""
    m.fetching = false
    m.emergencyAttempting = false
    m.emergencyEndpointIndex = 0
    m.paused = false
    m.defaultDuration = 30
    m.countdownEnabled = true
    m.transitionEffect = "fade"
    m.transitionCycle = 0
    m.transitionDuration = 1.4
    m.currentImageName = ""
    m.pendingImageName = ""
    m.pendingImageUri = ""
    m.pendingSlide = invalid
    m.pendingImageAttempts = 0
    m.connectionWaiting = false
    m.videoPlaying = false
    m.videoSlide = invalid
    m.introPlaying = false
    m.introRemoved = false
    m.preservePlaybackOnBuild = false
    m.sessionId = currentClock().Replace(":", "")
    m.lastTraceId = ""
    m.lastError = ""
    m.syncError = ""
    m.mediaError = ""
    m.lastMediaFailure = {}
    m.mediaFailureCount = 0
    m.imageLoadMs = 0
    m.cacheHits = 0
    m.cacheMisses = 0
    m.visualMode = "native"
    m.activeEndpoint = m.endpoint
    m.mediaOrigins = [m.endpoint]
    for each address in m.emergencyEndpoints
        m.mediaOrigins.Push(address)
    end for
    m.mediaPrefetchTask = invalid
    m.fetchGeneration = 0
    m.recovering = false
    m.stateSource = "network"
    m.heartbeatBusy = false
    m.heartbeatPending = false
    m.recoveryCount = 0
    m.lastSlideStartedAt = 0
    m.sessionUptime = CreateObject("roTimespan")
    m.sessionUptime.Mark()
    m.installationId = readRegistryValue("installationId")
    if m.installationId = ""
        deviceInfo = CreateObject("roDeviceInfo")
        m.installationId = deviceInfo.GetModel() + "-" + currentClock().Replace(":", "")
        writeRegistryValue("installationId", m.installationId)
    end if

    applyResolutionScale()
    startIntroVideo()
    logEvent("app-start", { endpoint: m.endpoint })
    showLoading("Conectando à Central...")
    fetchCentralState()
    m.syncTimer.control = "start"
    m.heartbeatTimer.control = "start"
    m.playbackWatchdogTimer.control = "start"
end sub

sub startIntroVideo()
    content = CreateObject("roSGNode", "ContentNode")
    content.url = "pkg:/videos/intro.mp4"
    content.streamFormat = "mp4"
    m.introVideo.visible = true
    m.introVideo.content = content
    m.introGroup.visible = true
    m.introPlaying = true
    m.introFallbackTimer.control = "start"
    m.introVideo.control = "play"
    logEvent("intro-start", {})
end sub

sub onIntroVideoState()
    state = m.introVideo.state
    logEvent("intro-state", { state: state })
    if state = "finished" or state = "error" or state = "stopped"
        finishIntroVideo()
    end if
end sub

sub onIntroVideoPosition()
    if not m.introPlaying then return
    if m.introVideo.position >= 9.5 then finishIntroVideo()
end sub

sub onIntroFallbackTimer()
    logEvent("intro-fallback", {})
    finishIntroVideo()
end sub

sub finishIntroVideo()
    if not m.introPlaying then return
    m.introPlaying = false
    m.introFallbackTimer.control = "stop"
    m.introVideo.control = "stop"
    m.introVideo.visible = false
    m.introVideo.content = invalid
    m.introGroup.visible = false
    m.introGroup.translation = [2500.0, 0.0]
    if not m.introRemoved
        m.introGroup.RemoveChild(m.introVideo)
        m.introRemoved = true
    end if

    if m.stationOverlay.visible
        m.stationList.SetFocus(true)
    else
        m.top.SetFocus(true)
    end if
    logEvent("intro-finish", {})
    if m.activeTemporaryAlert = invalid and m.temporaryAlertQueue <> invalid and m.temporaryAlertQueue.Count() > 0
        showNextTemporaryAlert()
    end if
end sub

sub applyResolutionScale()
    deviceInfo = CreateObject("roDeviceInfo")
    resolution = deviceInfo.GetUIResolution()
    width = 1920
    height = 1080
    if resolution <> invalid
        if resolution.DoesExist("width") then width = resolution.width
        if resolution.DoesExist("height") then height = resolution.height
    end if
    m.canvas.scale = [width / 1920.0, height / 1080.0]
end sub

sub fetchCentralState()
    if m.fetching then return
    m.fetching = true
    m.fetchGeneration = m.fetchGeneration + 1
    m.fetchWatchdogTimer.control = "start"
    logEvent("fetch-start", { endpoint: m.endpoint })
    task = CreateObject("roSGNode", "FetchStateTask")
    task.endpoint = m.endpoint
    task.fallbackEndpoints = m.emergencyEndpoints
    task.generation = m.fetchGeneration
    task.timeoutSeconds = 10
    task.ObserveField("result", "onFetchResult")
    task.ObserveField("error", "onFetchError")
    m.fetchTask = task
    task.control = "run"
end sub



sub onFetchResult(event as object)
    completedTask = event.GetRoSGNode()
    if completedTask.generation <> m.fetchGeneration or not m.fetching then return
    row = completedTask.result
    endpointChanged = completedTask.resolvedEndpoint <> "" and completedTask.resolvedEndpoint <> m.activeEndpoint
    if completedTask.resolvedEndpoint <> ""
        m.activeEndpoint = completedTask.resolvedEndpoint
        m.heartbeatEndpoint = mediaOrigin(m.activeEndpoint) + "/api/tv-status"
    end if
    m.fetching = false
    m.fetchWatchdogTimer.control = "stop"
    m.lastTraceId = m.fetchTask.traceId
    usingEmergency = completedTask.resolvedEndpoint <> "" and completedTask.resolvedEndpoint <> m.endpoint
    m.syncError = completedTask.warning
    if completedTask.fromCache
        m.stateSource = "cache"
    else if usingEmergency
        m.stateSource = "reserve"
    else
        m.stateSource = "network"
    end if
    m.lastError = m.mediaError
    if m.lastError = "" then m.lastError = m.syncError
    if row = invalid then return

    revision = valueOr(row, "revision", 0)
    updatedAt = valueOr(row, "updated_at", "")
    m.syncLabel.text = "Sincronizado " + currentClock()
    m.loading.control = "stop"
    m.loading.visible = false
    logEvent("fetch-result", {
        revision: revision
        updatedAt: updatedAt
        traceId: m.lastTraceId
        source: m.stateSource
        statusCode: m.fetchTask.statusCode
        emergency: usingEmergency
    })

    if not endpointChanged and revision = m.lastRevision and updatedAt = m.lastUpdatedAt and m.state <> invalid
        return
    end if

    payload = valueOr(row, "payload", invalid)
    if payload = invalid
        showError("A configuração central está vazia.")
        return
    end if

    playbackSignature = statePlaybackSignature(payload)
    playbackChanged = playbackSignature <> m.lastPlaybackSignature
    m.preservePlaybackOnBuild = m.state <> invalid
    m.lastRevision = revision
    m.lastUpdatedAt = updatedAt
    m.state = payload
    m.lastPlaybackSignature = playbackSignature
    if not playbackChanged and m.currentStation <> invalid
        updateSlideStatus()
        return
    end if
    m.stations = arrayOrEmpty(valueOr(payload, "stations", []))
    configureDefaultDuration(payload)
    chooseOrRestoreStation()
end sub

sub onFetchError(event as object)
    completedTask = event.GetRoSGNode()
    if completedTask.generation <> m.fetchGeneration or not m.fetching then return
    errorMessage = completedTask.error
    if errorMessage = "" then return
    m.fetching = false
    m.fetchWatchdogTimer.control = "stop"
    m.syncError = errorMessage
    m.lastError = m.mediaError
    if m.lastError = "" then m.lastError = errorMessage
    logEvent("fetch-error", { error: errorMessage, statusCode: completedTask.statusCode })
    m.syncLabel.text = "Sem sincronização • nova tentativa em 60s"
    m.loading.control = "stop"
    m.loading.visible = false
    if m.state = invalid
        hideDashboardImages()
        m.pprPanel.visible = false
        m.messagePanel.visible = true
        renderConnectionWaiting(invalid)
        m.connectionWaiting = true
        m.contentGroup.opacity = 1.0
        updateDiagnostics()
    end if
end sub

sub configureDefaultDuration(payload as object)
    settings = valueOr(payload, "settings", invalid)
    if settings = invalid then return
    transitionTime = valueOr(settings, "transitionTime", 30000)
    seconds = Int(transitionTime / 1000)
    if seconds < 5 then seconds = 5
    m.defaultDuration = seconds

    m.transitionEffect = LCase(valueOr(settings, "transitionEffect", "fade"))
    m.countdownEnabled = valueOr(settings, "countdownEnabled", true) <> false
    transitionDurationMs = valueOr(settings, "transitionDuration", 1400)
    m.transitionDuration = transitionDurationMs / 1000.0
    if m.transitionDuration < 0.3 then m.transitionDuration = 0.3
    if m.transitionDuration > 4.0 then m.transitionDuration = 4.0
    ' telas de aviso/PPR: o fade de entrada acompanha a velocidade escolhida (entre 0,5 e 1,5 s)
    panelFade = m.transitionDuration
    if panelFade < 0.5 then panelFade = 0.5
    if panelFade > 1.5 then panelFade = 1.5
    m.fadeIn.duration = panelFade
end sub

sub chooseOrRestoreStation()
    if m.stations.Count() = 0
        m.stations.Push({
            id: "station-default"
            name: "Esta TV"
            areaId: "geral"
        })
    end if

    buildStationChoices()
    savedId = readRegistryValue("selectionId")
    if savedId = "" then savedId = readRegistryValue("stationId")
    index = findStationChoiceIndex(savedId)

    if index < 0 then index = findStationChoiceIndexByName(m.preferredStationName)

    if index >= 0
        activateStationChoice(index)
    else
        ' Na primeira instalação, inicia a programação padrão sem interromper
        ' a abertura. A seleção continua disponível pelo botão Opções/OK.
        if m.stationChoices.Count() = 1
            activateStationChoice(0)
        else
            ' Sem vinculo, manter apenas conteudos explicitamente globais.
            ' Destinos por setor ou por TV continuam bloqueados.
            m.currentStation = {
                id: ""
                name: "TV sem vinculo"
                areaId: "__unbound__"
                kind: "unbound"
            }
            m.stationLabel.text = "TV sem vinculo - pressione OK para selecionar"
            logEvent("station-binding-required", { stations: m.stationChoices.Count() })
            buildPlaylist()
        end if
    end if
end sub

function findStationChoiceIndexByName(stationName as string) as integer
    wanted = LCase(stationName.Trim())
    if wanted = "" then return -1
    for i = 0 to m.stationChoices.Count() - 1
        if LCase(valueOr(m.stationChoices[i], "name", "")) = wanted then return i
    end for
    return -1
end function

sub buildStationChoices()
    m.stationChoices = []

    for each station in m.stations
        areaId = valueOr(station, "areaId", "geral")
        m.stationChoices.Push({
            id: valueOr(station, "id", "station-default")
            name: valueOr(station, "name", "TV")
            areaId: areaId
            kind: "station"
        })
    end for
end sub

sub showStationSelector()
    content = CreateObject("roSGNode", "ContentNode")
    for each station in m.stationChoices
        item = content.CreateChild("ContentNode")
        item.title = valueOr(station, "name", "TV") + "  •  " + getAreaName(valueOr(station, "areaId", "geral"))
    end for

    m.stationList.content = content
    currentIndex = findStationChoiceIndex(readRegistryValue("selectionId"))
    if currentIndex < 0 then currentIndex = findStationChoiceIndex(readRegistryValue("stationId"))
    if currentIndex < 0 then currentIndex = 0
    m.stationList.jumpToItem = currentIndex
    m.stationOverlay.visible = true
    m.stationList.SetFocus(true)
    m.slideTimer.control = "stop"
end sub

sub hideStationSelector()
    m.stationOverlay.visible = false
    m.top.SetFocus(true)
    ' Abrir o seletor pausa o carrossel para a escolha. Se ele for fechado com
    ' Back, a troca precisa voltar a funcionar sem obrigar o usuário a reabrir
    ' o aplicativo ou selecionar novamente a estação.
    if not m.paused and m.currentStation <> invalid and m.slides.Count() > 0 and m.slideIndex >= 0 and m.slideIndex < m.slides.Count()
        startSlideTimer(m.slides[m.slideIndex])
        logEvent("station-selector-closed", { restoredTimer: true, slideIndex: m.slideIndex + 1 })
    end if
end sub

sub onStationSelected()
    index = m.stationList.itemSelected
    if index < 0 or index >= m.stationChoices.Count() then return
    activateStationChoice(index)
end sub

sub activateStationChoice(index as integer)
    station = m.stationChoices[index]
    m.currentStation = station
    selectionId = valueOr(station, "id", "station-default")
    writeRegistryValue("selectionId", selectionId)
    if valueOr(station, "kind", "station") = "station"
        writeRegistryValue("stationId", selectionId)
    end if
    hideStationSelector()
    buildPlaylist()
    sendHeartbeat()
end sub

sub onHeartbeatTimer()
    sendHeartbeat()
end sub

sub sendHeartbeat()
    if m.currentStation = invalid then return
    if m.heartbeatBusy
        m.heartbeatPending = true
        return
    end if
    if valueOr(m.currentStation, "kind", "station") = "unbound" then return

    currentType = ""
    currentTitle = ""
    currentIndex = 0
    if m.slideIndex >= 0 and m.slideIndex < m.slides.Count()
        currentSlide = m.slides[m.slideIndex]
        currentType = valueOr(currentSlide, "kind", "")
        currentTitle = valueOr(currentSlide, "title", "")
        currentIndex = m.slideIndex + 1
    end if

    task = CreateObject("roSGNode", "HeartbeatTask")
    task.endpoint = m.heartbeatEndpoint
    task.payload = {
        stationId: valueOr(m.currentStation, "id", "station-default")
        stationName: valueOr(m.currentStation, "name", "Esta TV")
        areaId: valueOr(m.currentStation, "areaId", "geral")
        selectionKind: valueOr(m.currentStation, "kind", "station")
        installationId: m.installationId
        sessionId: m.sessionId
        appVersion: m.appVersion
        lastExitCode: m.top.lastExitCode
        lastExitAt: m.top.lastExitAt
        screensaverMinutes: m.top.screensaverMinutes
        keepAwake: true
        currentIndex: currentIndex
        playlistCount: m.slides.Count()
        currentType: currentType
        currentTitle: currentTitle
        stateRevision: m.lastRevision
        stateSource: m.stateSource
        lastError: m.lastError
        syncError: m.syncError
        mediaError: m.mediaError
        lastMediaFailure: m.lastMediaFailure
        imageLoadMs: m.imageLoadMs
        cacheHits: m.cacheHits
        cacheMisses: m.cacheMisses
        mediaFailureCount: m.mediaFailureCount
        visualMode: m.visualMode
        uptimeSeconds: m.sessionUptime.TotalSeconds()
        playbackAgeSeconds: currentPlaybackAge()
        recoveryCount: m.recoveryCount
        playerState: currentPlayerState()
    }
    task.ObserveField("result", "onHeartbeatResult")
    task.ObserveField("error", "onHeartbeatError")
    m.heartbeatTask = task
    m.heartbeatBusy = true
    task.control = "run"
end sub

sub onHeartbeatResult()
    m.heartbeatBusy = false
    m.lastHeartbeatError = ""
    if m.heartbeatPending
        m.heartbeatPending = false
        sendHeartbeat()
    end if
    logEvent("heartbeat-ok", {
        stationId: valueOr(m.currentStation, "id", "")
        currentIndex: m.slideIndex + 1
        total: m.slides.Count()
    })
end sub

sub onHeartbeatError()
    m.heartbeatBusy = false
    m.heartbeatPending = false
    heartbeatError = m.heartbeatTask.error
    if heartbeatError <> ""
        m.lastHeartbeatError = heartbeatError
        m.lastError = heartbeatError
        logEvent("heartbeat-error", { error: heartbeatError, statusCode: m.heartbeatTask.statusCode })
    end if
end sub

sub buildPlaylist()
    if m.state = invalid or m.currentStation = invalid then return

    previousSlide = invalid
    previousSlideSignature = ""
    preservePlayback = m.preservePlaybackOnBuild
    m.preservePlaybackOnBuild = false
    if preservePlayback and m.slideIndex >= 0 and m.slideIndex < m.slides.Count()
        previousSlide = m.slides[m.slideIndex]
        previousSlideSignature = FormatJson(previousSlide)
    end if

    areaId = valueOr(m.currentStation, "areaId", "geral")
    urls = arrayOrEmpty(valueOr(m.state, "urls", []))
    alerts = arrayOrEmpty(valueOr(m.state, "alerts", []))
    dashboardSlides = []
    alertSlides = []
    temporaryAlerts = []
    pprSlides = []

    for each dashboard in urls
        allowed = dashboardTargetsStation(dashboard, m.currentStation, areaId)
        logContentDecision("dashboard", dashboard, allowed, areaId)
        if isDashboardActive(dashboard) and allowed
            dashboardSlides.Push({
                id: valueOr(dashboard, "id", "")
                kind: "dashboard"
                title: valueOr(dashboard, "name", "Dashboard")
                body: "Conteúdo cadastrado na Central Web."
                imageUrl: dashboardImageUrl(dashboard)
                duration: configuredSlideDuration(dashboard, m.defaultDuration)
            })
        end if
    end for

    for each alert in alerts
        allowed = alertTargetsStation(alert, m.currentStation, areaId)
        logContentDecision("alert", alert, allowed, areaId)
        if isAlertActive(alert) and allowed
            mode = LCase(valueOr(alert, "displayMode", "fullscreen"))
            if mode = "banner"
                temporaryAlerts.Push(alert)
            else
                mediaType = LCase(valueOr(alert, "mediaType", "image"))
                alertImageUrl = remoteAlertImage(alert)
                if mediaType = "pdf" then
                    logEvent("alert-skipped-pdf", { id: valueOr(alert, "id", "") })
                else if mediaType = "video" then
                    alertSlides.Push({
                        id: valueOr(alert, "id", "")
                        kind: "alert"
                        source: alert
                        title: valueOr(alert, "title", "Vídeo")
                        body: valueOr(alert, "body", "")
                        imageUrl: ""
                        mediaUrl: alertImageUrl
                        mediaType: "video"
                        videoPlaybackMode: valueOr(alert, "videoPlaybackMode", "full")
                        contentType: valueOr(alert, "contentType", "message")
                        duration: valueOr(alert, "duration", 20)
                    })
                else if valueOr(alert, "contentType", "message") = "image" and alertImageUrl = "" then
                    logEvent("alert-skipped-no-remote-image", { id: valueOr(alert, "id", "") })
                else
                    alertSlides.Push({
                        id: valueOr(alert, "id", "")
                        kind: "alert"
                        source: alert
                        title: valueOr(alert, "title", "Comunicado")
                        body: valueOr(alert, "body", "")
                        imageUrl: alertImageUrl
                        contentType: valueOr(alert, "contentType", "message")
                        duration: valueOr(alert, "duration", 20)
                    })
                end if
            end if
        end if
    end for

    ppr = valueOr(m.state, "ppr", invalid)
    pprAllowed = pprTargetsStation(ppr, m.currentStation, areaId)
    logContentDecision("ppr", ppr, pprAllowed, areaId)
    if pprAllowed
        pprSlides = buildPprSlides(ppr)
    end if

    m.slides = []
    configureTemporaryAlerts(temporaryAlerts)
    pprPosition = LCase(valueOr(ppr, "sequencePosition", "after-dashboards"))
    if pprPosition = "start"
        appendSlides(m.slides, pprSlides)
        appendSlides(m.slides, dashboardSlides)
        appendSlides(m.slides, alertSlides)
    else if pprPosition = "end"
        appendSlides(m.slides, dashboardSlides)
        appendSlides(m.slides, alertSlides)
        appendSlides(m.slides, pprSlides)
    else
        appendSlides(m.slides, dashboardSlides)
        appendSlides(m.slides, pprSlides)
        appendSlides(m.slides, alertSlides)
    end if

    stationName = valueOr(m.currentStation, "name", "Esta TV")
    logEvent("playlist-built", {
        revision: m.lastRevision
        stationId: valueOr(m.currentStation, "id", "")
        areaId: areaId
        dashboards: dashboardSlides.Count()
        ppr: pprSlides.Count()
        alerts: alertSlides.Count()
        temporaryAlerts: temporaryAlerts.Count()
        total: m.slides.Count()
    })
    updateDiagnostics()
    m.stationLabel.text = stationName + "  •  " + getAreaName(areaId)

    preservedIndex = findSlideIndex(m.slides, previousSlide)
    if preservedIndex >= 0
        m.slideIndex = preservedIndex
        currentSlideSignature = FormatJson(m.slides[preservedIndex])
        if currentSlideSignature = previousSlideSignature
            ' A sincronização alterou outro item (por exemplo, uma captura
            ' ainda em andamento). Manter a tela e o cronômetro atuais evita
            ' voltar ao primeiro dashboard a cada revisão do estado.
            updateSlideStatus()
            return
        end if
        m.slideIndex = preservedIndex - 1
    else
        m.slideIndex = -1
    end if
    if m.slides.Count() = 0
        showEmptyState()
    else
        showNextSlide()
    end if
end sub

sub showNextSlide()
    if m.slides.Count() = 0 then return
    m.slideIndex = (m.slideIndex + 1) mod m.slides.Count()
    renderSlide(m.slides[m.slideIndex])
end sub

sub showPreviousSlide()
    if m.slides.Count() = 0 then return
    m.slideIndex = m.slideIndex - 1
    if m.slideIndex < 0 then m.slideIndex = m.slides.Count() - 1
    renderSlide(m.slides[m.slideIndex])
end sub

sub renderSlide(slide as object)
    cancelPendingImage()
    m.recovering = false
    m.connectionRetryTimer.control = "stop"
    m.connectionWaiting = false
    stopAlertVideo()
    m.slideTimer.control = "stop"
    logEvent("slide-start", {
        index: m.slideIndex
        total: m.slides.Count()
        id: valueOr(slide, "id", "")
        kind: valueOr(slide, "kind", "")
        title: valueOr(slide, "title", "")
    })
    updateDiagnostics()
    imageUrl = valueOr(slide, "imageUrl", "")
    mediaType = LCase(valueOr(slide, "mediaType", ""))
    mediaUrl = valueOr(slide, "mediaUrl", "")

    if mediaType = "video" and (Left(LCase(mediaUrl), 8) = "https://" or Left(LCase(mediaUrl), 7) = "http://")
        startAlertVideo(slide, mediaUrl)
        return
    end if

    if imageUrl <> ""
        queueImageSlide(slide, imageUrl)
        return
    else
        hideDashboardImages()
        m.visualMode = "native"
        m.messagePanel.visible = false
        m.pprPanel.visible = false

        if slide.kind = "alert"
            m.messagePanel.visible = true
            renderAlertSlide(slide)
        else if Left(slide.kind, 4) = "ppr-"
            m.pprPanel.visible = true
            renderPprSlide(slide)
        else
            m.messagePanel.visible = true
            renderDashboardPlaceholder(slide)
        end if
    end if

    m.contentGroup.opacity = 0.0
    m.fadeIn.control = "start"
    updateSlideStatus()

    startSlideTimer(slide)
end sub

sub startAlertVideo(slide as object, mediaUrl as string)
    hideDashboardImages()
    m.messagePanel.visible = false
    m.pprPanel.visible = false
    content = CreateObject("roSGNode", "ContentNode")
    content.url = mediaUrl
    content.streamFormat = "mp4"
    m.alertVideo.content = content
    m.alertVideo.visible = true
    m.videoSlide = slide
    m.videoPlaying = true
    m.videoProgressAt = m.sessionUptime.TotalSeconds()
    m.videoLastPosition = -1
    m.videoLimitSeconds = 0
    if valueOr(slide, "videoPlaybackMode", "full") = "duration" then m.videoLimitSeconds = configuredSlideDuration(slide, 20)
    m.visualMode = "video"
    prefetchNextMedia()
    m.countdownOverlay.visible = false
    m.countdownTimer.control = "stop"
    m.slideTimer.control = "stop"
    m.contentGroup.opacity = 1.0
    m.alertVideo.control = "play"
    logEvent("alert-video-start", { id: valueOr(slide, "id", "") })
    updateSlideStatus()
end sub

sub onAlertVideoState()
    if m.alertVideo = invalid then return
    state = LCase(m.alertVideo.state)
    logEvent("alert-video-state", { id: valueOr(m.videoSlide, "id", ""), state: state })
    if not m.videoPlaying then return
    if state = "finished"
        stopAlertVideo()
        showNextSlide()
    else if state = "error"
        failedSlide = m.videoSlide
        stopAlertVideo()
        m.messagePanel.visible = true
        renderAlertSlide(failedSlide)
        m.contentGroup.opacity = 0.0
        m.fadeIn.control = "start"
        startSlideTimer(failedSlide)
        recordMediaFailure(failedSlide, "Falha ao reproduzir vídeo.")
    end if
end sub

sub onAlertVideoPosition()
    if not m.videoPlaying then return
    position = m.alertVideo.position
    if position <> invalid and position <> m.videoLastPosition
        m.videoLastPosition = position
        m.videoProgressAt = m.sessionUptime.TotalSeconds()
        m.mediaError = ""
        m.lastError = m.syncError
    end if
    if m.videoLimitSeconds > 0 and position <> invalid and position >= m.videoLimitSeconds
        stopAlertVideo()
        showNextSlide()
    end if
end sub

sub stopAlertVideo()
    if m.alertVideo = invalid then return
    wasPlaying = m.videoPlaying
    m.videoPlaying = false
    m.videoSlide = invalid
    m.alertVideo.control = "stop"
    m.alertVideo.visible = false
    m.alertVideo.content = invalid
    if wasPlaying then logEvent("alert-video-stop", {})
end sub

sub queueImageSlide(slide as object, imageUrl as string)
    cancelPendingImage()
    m.pendingSlide = slide
    m.pendingImageUri = imageUrl
    m.pendingImageAttempts = 0
    if m.currentImageName = "A"
        m.pendingImageName = "B"
    else
        m.pendingImageName = "A"
    end if

    target = posterFor(m.pendingImageName)
    target.visible = true
    target.opacity = 0.0
    target.translation = [0.0, 0.0]
    target.scale = [1.0, 1.0]
    target.uri = ""
    localUri = "" ' V65: use remote Poster until cache validation on Roku hardware.
    if localUri <> ""
        m.cacheHits = m.cacheHits + 1
        target.uri = localUri
    else
        m.cacheMisses = m.cacheMisses + 1
        target.uri = imageUrl
    end if
    m.imageLoadStartedAt = m.sessionUptime.TotalMilliseconds()
    m.imageLoadTimer.control = "start"
    logEvent("image-load-start", { id: valueOr(slide, "id", ""), attempt: 1 })
end sub

sub onImageALoadStatus()
    if m.pendingImageName <> "A" then return
    handlePendingImageStatus(m.dashboardImageA.loadStatus)
end sub

sub onImageBLoadStatus()
    if m.pendingImageName <> "B" then return
    handlePendingImageStatus(m.dashboardImageB.loadStatus)
end sub

sub handlePendingImageStatus(status as string)
    if status = "ready"
        m.imageLoadMs = m.sessionUptime.TotalMilliseconds() - m.imageLoadStartedAt
        m.mediaError = ""
        m.lastError = m.syncError
        m.visualMode = "image"
        logEvent("image-ready", { id: valueOr(m.pendingSlide, "id", ""), attempt: m.pendingImageAttempts + 1 })
        beginImageTransition()
    else if status = "failed"
        logEvent("image-failed", { id: valueOr(m.pendingSlide, "id", ""), attempt: m.pendingImageAttempts + 1 })
        if retryPendingImage() then return
        showImageLoadFailure(m.pendingSlide)
    end if
end sub

function statePlaybackSignature(payload as dynamic) as string
    if payload = invalid then return ""
    return FormatJson({
        urls: valueOr(payload, "urls", [])
        areas: valueOr(payload, "areas", [])
        stations: valueOr(payload, "stations", [])
        alerts: valueOr(payload, "alerts", [])
        ppr: valueOr(payload, "ppr", {})
        settings: valueOr(payload, "settings", {})
    })
end function

sub onFetchWatchdogTimer()
    if not m.fetching then return
    m.fetching = false
    m.fetchGeneration = m.fetchGeneration + 1
    if m.fetchTask <> invalid then m.fetchTask.control = "stop"
    m.syncError = "A consulta da Central excedeu 20 segundos."
    m.lastError = m.syncError
    logEvent("fetch-watchdog", { error: m.syncError })
    if m.state = invalid then showError(m.syncError)
end sub

' Recuperação de último nível para timers/interpolações que deixaram de disparar.
' Não depende de internet e não fecha o canal: avança apenas para a próxima tela
' quando a tela atual já excedeu o próprio tempo de exibição com margem segura.
sub onPlaybackWatchdogTimer()
    if m.paused or m.introPlaying or m.stationOverlay.visible then return
    if m.connectionWaiting then return
    if m.activeTemporaryAlert <> invalid then return
    if m.pendingSlide <> invalid
        ' The prior slide's age must not skip a new image still loading.
        if m.sessionUptime.TotalMilliseconds() - m.imageLoadStartedAt < 20000 then return
    end if
    if m.videoPlaying
        position = m.alertVideo.position
        if position <> m.videoLastPosition
            m.videoLastPosition = position
            m.videoProgressAt = m.sessionUptime.TotalSeconds()
        end if
        if m.sessionUptime.TotalSeconds() - m.videoProgressAt > 30
            recordMediaFailure(m.videoSlide, "Vídeo sem progresso por 30 segundos.")
            m.recoveryCount = m.recoveryCount + 1
            logEvent("video-stalled", { id: valueOr(m.videoSlide, "id", "") })
            stopAlertVideo()
            showNextSlide()
        end if
        return
    end if
    if m.slides.Count() = 0 then return

    if m.slideIndex < 0 or m.slideIndex >= m.slides.Count()
        m.recoveryCount = m.recoveryCount + 1
        logEvent("playback-recovery-no-slide", { recoveryCount: m.recoveryCount })
        showNextSlide()
        return
    end if

    currentSlide = m.slides[m.slideIndex]
    duration = valueOr(currentSlide, "duration", m.defaultDuration)
    minimumDuration = minimumSlideDuration(currentSlide)
    if duration < minimumDuration then duration = minimumDuration
    maxAge = duration + 15
    age = currentPlaybackAge()
    if age > maxAge
        m.recoveryCount = m.recoveryCount + 1
        logEvent("playback-recovery-stalled", {
            recoveryCount: m.recoveryCount
            ageSeconds: age
            maxAgeSeconds: maxAge
            slideId: valueOr(currentSlide, "id", "")
        })
        cancelPendingImage()
        m.transitionTimer.control = "stop"
        m.imageEnter.control = "stop"
        showNextSlide()
    end if
end sub

sub onImageLoadTimer()
    if m.pendingImageName = "" or m.pendingSlide = invalid then return
    target = posterFor(m.pendingImageName)
    if target.loadStatus = "ready"
        beginImageTransition()
        return
    end if
    if retryPendingImage() then return
    showImageLoadFailure(m.pendingSlide)
end sub

function retryPendingImage() as boolean
    if m.pendingImageName = "" or m.pendingSlide = invalid then return false
    if m.pendingImageAttempts >= 1 then return false
    m.pendingImageAttempts = m.pendingImageAttempts + 1
    target = posterFor(m.pendingImageName)
    separator = "?"
    if Instr(1, m.pendingImageUri, "?") > 0 then separator = "&"
    now = CreateObject("roDateTime")
    if Left(target.uri, 9) = "cachefs:/" then DeleteFile(target.uri)
    target.uri = ""
    target.uri = m.pendingImageUri + separator + "roku_retry=" + m.pendingImageAttempts.ToStr() + "-" + now.AsSeconds().ToStr()
    m.imageLoadTimer.control = "start"
    logEvent("image-retry", { id: valueOr(m.pendingSlide, "id", ""), attempt: m.pendingImageAttempts + 1 })
    return true
end function

sub showImageLoadFailure(slide as dynamic)
    if slide = invalid then return
    recordMediaFailure(slide, "Não foi possível carregar a imagem.")
    cancelPendingImage()
    m.connectionWaiting = false
    m.recovering = true
    if Left(valueOr(slide, "kind", ""), 4) = "ppr-" and valueOr(slide, "source", invalid) <> invalid
        hideDashboardImages()
        m.messagePanel.visible = false
        m.pprPanel.visible = true
        renderPprFallbackSlide(slide)
        m.contentGroup.opacity = 1.0
        m.visualMode = "native"
        startSlideTimer(slide)
    else
        ' Keep the last valid image or native panel while skipping this item.
        m.visualMode = "retained"
        if m.currentImageName = "" and not m.pprPanel.visible
            m.messagePanel.visible = true
            m.headline.text = "A programação continua"
            m.body.text = "O próximo conteúdo será exibido em instantes."
            m.actionBackground.visible = false
            m.meta.text = ""
            m.contentGroup.opacity = 1.0
        end if
        m.lastSlideStartedAt = m.sessionUptime.TotalSeconds()
        m.slideTimer.duration = 3
        if not m.paused then m.slideTimer.control = "start"
        prefetchNextMedia()
    end if
    updateDiagnostics()
end sub

sub onConnectionRetryTimer()
    if not m.connectionWaiting or m.pendingSlide = invalid or m.pendingImageUri = "" then return
    slide = m.pendingSlide
    imageUri = m.pendingImageUri
    m.connectionWaiting = false
    m.connectionRetryTimer.control = "stop"
    logEvent("connection-wait-retry", { id: valueOr(slide, "id", "") })
    queueImageSlide(slide, imageUri)
end sub

sub renderConnectionWaiting(slide as object)
    m.accent.color = "0xF59E0BFF"
    m.kicker.color = "0xFBBF24FF"
    m.kicker.text = "AGUARDANDO CONEXÃO"
    m.headline.text = "Reconectando a TV"
    m.body.text = "A tela será retomada automaticamente assim que a conexão for normalizada."
    m.actionBackground.visible = true
    m.action.text = "Tentativa automática a cada 15 segundos."
    m.meta.text = "A programação permanece pausada para evitar exibir uma tela incompleta."
end sub

sub beginImageTransition()
    if m.pendingImageName = "" or m.pendingSlide = invalid then return
    m.imageLoadTimer.control = "stop"
    m.connectionRetryTimer.control = "stop"
    m.connectionWaiting = false

    target = posterFor(m.pendingImageName)
    m.messagePanel.visible = false
    m.pprPanel.visible = false
    effect = m.transitionEffect

    ' "variado": a cada troca usa um efeito diferente, na ordem da lista
    if effect = "variado"
        cycle = ["fade", "slide-left", "zoom", "slide-up", "slide-right", "zoom-out", "slide-down"]
        effect = cycle[m.transitionCycle mod cycle.Count()]
        m.transitionCycle = m.transitionCycle + 1
    end if

    if m.currentImageName = "" or effect = "none"
        target.opacity = 1.0
        target.translation = [0.0, 0.0]
        target.scale = [1.0, 1.0]
        completeImageTransition()
        return
    end if

    ' a imagem antiga volta ao estado normal (uma troca anterior interrompida poderia tê-la deixado deslocada)
    oldName = m.currentImageName
    oldPoster = posterFor(oldName)
    oldPoster.opacity = 1.0
    oldPoster.translation = [0.0, 0.0]
    oldPoster.scale = [1.0, 1.0]

    startOpacity = 0.0
    startTranslation = [0.0, 0.0]
    startScale = [1.0, 1.0]
    exitOpacity = [1.0, 1.0]
    exitTranslation = [[0.0, 0.0], [0.0, 0.0]]
    isPush = true

    if effect = "slide-left"
        startTranslation = [1920.0, 0.0]
        exitTranslation = [[0.0, 0.0], [-1920.0, 0.0]]
    else if effect = "slide-right"
        startTranslation = [-1920.0, 0.0]
        exitTranslation = [[0.0, 0.0], [1920.0, 0.0]]
    else if effect = "slide-up"
        startTranslation = [0.0, 1080.0]
        exitTranslation = [[0.0, 0.0], [0.0, -1080.0]]
    else if effect = "slide-down"
        startTranslation = [0.0, -1080.0]
        exitTranslation = [[0.0, 0.0], [0.0, 1080.0]]
    else
        isPush = false
        if effect = "zoom"
            startScale = [0.92, 0.92]
            startTranslation = [76.8, 43.2]
        else if effect = "zoom-out"
            startScale = [1.08, 1.08]
            startTranslation = [-76.8, -43.2]
        end if
    end if

    if isPush
        startOpacity = 1.0
    else if m.pendingImageName = "B"
        ' a imagem nova fica por cima: ela aparece aos poucos sobre a antiga (dissolve sem escurecer no meio)
        startOpacity = 0.0
    else
        ' a imagem nova fica por baixo: já está 100% visível e a antiga desaparece por cima dela
        startOpacity = 1.0
        exitOpacity = [1.0, 0.0]
    end if

    target.opacity = startOpacity
    target.translation = startTranslation
    target.scale = startScale
    targetId = "dashboardImage" + m.pendingImageName
    exitId = "dashboardImage" + oldName
    m.imageExitOpacity.fieldToInterp = exitId + ".opacity"
    m.imageExitOpacity.keyValue = exitOpacity
    m.imageExitTranslation.fieldToInterp = exitId + ".translation"
    m.imageExitTranslation.keyValue = exitTranslation
    m.imageEnterOpacity.fieldToInterp = targetId + ".opacity"
    m.imageEnterOpacity.keyValue = [startOpacity, 1.0]
    m.imageEnterTranslation.fieldToInterp = targetId + ".translation"
    m.imageEnterTranslation.keyValue = [startTranslation, [0.0, 0.0]]
    m.imageEnterScale.fieldToInterp = targetId + ".scale"
    m.imageEnterScale.keyValue = [startScale, [1.0, 1.0]]
    m.imageEnter.duration = m.transitionDuration
    m.transitionTimer.duration = m.transitionDuration + 0.05
    m.imageEnter.control = "start"
    m.transitionTimer.control = "start"
end sub

sub onTransitionTimer()
    completeImageTransition()
end sub

sub completeImageTransition()
    if m.pendingImageName = "" then return

    m.imageEnter.control = "stop"
    m.transitionTimer.control = "stop"
    oldImageName = m.currentImageName
    newImage = posterFor(m.pendingImageName)
    newImage.visible = true
    newImage.opacity = 1.0
    newImage.translation = [0.0, 0.0]
    newImage.scale = [1.0, 1.0]

    if oldImageName <> "" and oldImageName <> m.pendingImageName
        oldImage = posterFor(oldImageName)
        oldImage.visible = false
        oldImage.opacity = 0.0
        oldImage.translation = [0.0, 0.0]
        oldImage.scale = [1.0, 1.0]
        oldImage.uri = ""
    end if

    completedSlide = m.pendingSlide
    m.currentImageName = m.pendingImageName
    m.pendingImageName = ""
    m.pendingImageUri = ""
    m.pendingSlide = invalid
    updateSlideStatus()
    startSlideTimer(completedSlide)
end sub

sub cancelPendingImage()
    if m.pendingImageName = "" then return
    m.imageLoadTimer.control = "stop"
    pendingTarget = posterFor(m.pendingImageName)
    pendingTarget.visible = false
    pendingTarget.opacity = 0.0
    pendingTarget.uri = ""
    m.pendingImageName = ""
    m.pendingImageUri = ""
    m.pendingSlide = invalid
    m.pendingImageAttempts = 0
end sub

sub hideDashboardImages()
    stopAlertVideo()
    m.imageEnter.control = "stop"
    m.transitionTimer.control = "stop"
    m.imageLoadTimer.control = "stop"
    m.dashboardImageA.visible = false
    m.dashboardImageB.visible = false
    m.dashboardImageA.uri = ""
    m.dashboardImageB.uri = ""
    m.currentImageName = ""
    m.pendingImageName = ""
    m.pendingImageUri = ""
    m.pendingSlide = invalid
    m.pendingImageAttempts = 0
end sub

sub startSlideTimer(slide as dynamic)
    if slide = invalid then return
    prefetchNextMedia()
    duration = configuredSlideDuration(slide, m.defaultDuration)
    minimumDuration = minimumSlideDuration(slide)
    if duration < minimumDuration then duration = minimumDuration
    m.lastSlideStartedAt = m.sessionUptime.TotalSeconds()
    m.slideTimer.duration = duration
    updateCountdownOverlay()
    if not m.paused then
        m.slideTimer.control = "start"
        if m.countdownEnabled then m.countdownTimer.control = "start"
    end if
end sub

function minimumSlideDuration(slide as dynamic) as integer
    if slide <> invalid and valueOr(slide, "kind", "") = "alert" and valueOr(slide, "contentType", "") = "image"
        return 3
    end if
    return 5
end function

sub onCountdownTimer()
    updateCountdownOverlay()
end sub

sub updateCountdownOverlay()
    if m.countdownLabel = invalid then return
    if not m.countdownEnabled or m.paused or m.slideIndex < 0 or m.slideIndex >= m.slides.Count()
        m.countdownTimer.control = "stop"
        m.countdownOverlay.visible = false
        return
    end if
    duration = valueOr(m.slides[m.slideIndex], "duration", m.defaultDuration)
    minimumDuration = minimumSlideDuration(m.slides[m.slideIndex])
    if duration < minimumDuration then duration = minimumDuration
    remaining = Int(duration - currentPlaybackAge() + 0.999)
    if remaining < 0 then remaining = 0
    m.countdownLabel.text = pad2(Int(remaining / 60)) + ":" + pad2(remaining mod 60)
    m.countdownOverlay.visible = true
end sub

sub appendSlides(target as object, source as object)
    for each slide in source
        target.Push(slide)
    end for
end sub

function dashboardTargetsStation(dashboard as dynamic, station as dynamic, areaId as string) as boolean
    if dashboard = invalid or station = invalid then return false
    return targetListMatches(targetListOrLegacy(dashboard, "stationIds", ["*"]), valueOr(station, "id", "")) and targetAreaMatches(targetListOrLegacy(dashboard, "areaIds", ["geral"]), areaId)
end function

function pprTargetsStation(ppr as dynamic, station as dynamic, areaId as string) as boolean
    if ppr = invalid or station = invalid or not valueOr(ppr, "enabled", false) then return false
    return targetListMatches(targetListOrLegacy(ppr, "stationIds", ["*"]), valueOr(station, "id", "")) and targetAreaMatches(targetListOrLegacy(ppr, "areaIds", ["*"]), areaId)
end function

function alertTargetsStation(alert as dynamic, station as dynamic, areaId as string) as boolean
    if alert = invalid or station = invalid then return false
    return targetListMatches(targetListOrLegacy(alert, "stationIds", ["*"]), valueOr(station, "id", "")) and targetAreaMatches(targetListOrLegacy(alert, "areaIds", ["*"]), areaId)
end function

function targetListMatches(values as object, currentValue as string) as boolean
    if values = invalid or values.Count() = 0 then return false
    for each candidate in values
        if candidate = "*" or candidate = currentValue then return true
    end for
    return false
end function

function targetAreaMatches(areaIds as object, areaId as string) as boolean
    if areaId = "__all__" then return targetListMatches(areaIds, "*")
    return targetListMatches(areaIds, areaId)
end function

function targetListOrLegacy(item as dynamic, key as string, legacyDefault as object) as object
    if item <> invalid and GetInterface(item, "ifAssociativeArray") <> invalid and item.DoesExist(key)
        return arrayOrEmpty(item[key])
    end if
    return legacyDefault
end function

sub logContentDecision(kind as string, item as dynamic, allowed as boolean, areaId as string)
    if item = invalid then return
    logEvent("content-decision", {
        contentKind: kind
        contentId: valueOr(item, "id", "")
        contentTitle: valueOr(item, "name", valueOr(item, "title", kind))
        stationId: valueOr(m.currentStation, "id", "")
        stationAreaId: areaId
        allowedAreaIds: targetListOrLegacy(item, "areaIds", ["*"])
        allowedStationIds: targetListOrLegacy(item, "stationIds", ["*"])
        decision: allowed
    })
end sub

function activePprIndicators(ppr as dynamic) as object
    result = []
    for each indicator in arrayOrEmpty(valueOr(ppr, "indicators", []))
        if valueOr(indicator, "enabled", true)
            order = pprNumericValue(valueOr(indicator, "order", 999))
            inserted = false
            for index = 0 to result.Count() - 1
                if not inserted and order < pprNumericValue(valueOr(result[index], "order", 999))
                    result.Insert(index, indicator)
                    inserted = true
                end if
            end for
            if not inserted then result.Push(indicator)
        end if
    end for
    return result
end function

function enabledPprIndicatorCount(ppr as dynamic) as integer
    total = 0
    indicators = arrayOrEmpty(valueOr(ppr, "indicators", []))
    for each indicator in indicators
        if valueOr(indicator, "enabled", true) then total = total + 1
    end for
    return total
end function

function buildPprSlides(ppr as dynamic) as object
    result = []
    indicators = activePprIndicators(ppr)
    duration = valueOr(ppr, "duration", 30)
    if valueOr(ppr, "showSummary", true) then appendPprPages(result, ppr, indicators, "ppr-summary", "Resumo executivo do PPR", duration)
    if valueOr(ppr, "showIndicators", true) and indicators.Count() > 0
        if LCase(valueOr(ppr, "displayMode", "individual")) = "general"
            appendPprPages(result, ppr, indicators, "ppr-general", "Painel geral do PPR", duration)
        else
            for each indicator in indicators
                indicatorId = valueOr(indicator, "id", valueOr(indicator, "name", "ppr-indicator"))
                result.Push({ id: "ppr-" + indicatorId, kind: "ppr-individual", title: valueOr(indicator, "name", "Indicador do PPR"), source: ppr, indicator: indicator, duration: duration })
            end for
        end if
    end if
    if result.Count() = 0 then appendPprPages(result, ppr, indicators, "ppr-summary", "Resumo executivo do PPR", duration)
    ' Keep native data in every slide; stale or failed images use current values.
    renderStatus = LCase(valueOr(ppr, "renderStatus", ""))
    ready = renderStatus = "ready" or renderStatus = "complete" or renderStatus = "ok"
    renderedSlides = arrayOrEmpty(valueOr(ppr, "renderedSlides", []))
    for each slide in result
        slide.fallbackKind = slide.kind
        slide.imageUrl = ""
        if ready
            for each rendered in renderedSlides
                if valueOr(rendered, "id", "") = slide.id
                    imageUrl = valueOr(rendered, "imageUrl", "")
                    if Left(LCase(imageUrl), 8) = "https://" or Left(LCase(imageUrl), 7) = "http://" then slide.imageUrl = imageUrl
                end if
            end for
        end if
    end for
    return result
end function

sub appendPprPages(result as object, ppr as dynamic, indicators as object, kind as string, title as string, duration as dynamic)
    pages = Int((indicators.Count() + 5) / 6)
    if pages < 1 then pages = 1
    for page = 1 to pages
        subset = []
        for index = (page - 1) * 6 to page * 6 - 1
            if index < indicators.Count() then subset.Push(indicators[index])
        end for
        id = kind
        if page > 1 then id = id + "-" + page.ToStr()
        result.Push({ id: id, kind: kind, title: title, source: ppr, duration: duration, pageIndicators: subset, page: page, pageCount: pages })
    end for
end sub

function pprNumericValue(value as dynamic) as float
    if value = invalid then return -1
    kind = LCase(Type(value))
    if kind = "integer" or kind = "longinteger" or kind = "float" or kind = "double" or kind = "roint" or kind = "rolonginteger" or kind = "rofloat" or kind = "rodouble" or kind = "roint64"
        return value
    end if
    if kind <> "string" and kind <> "rostring" then return -1
    normalized = value.ToStr().Trim()
    if normalized = "" then return -1
    if Instr(1, normalized, ",") > 0
        commaNumber = CreateObject("roRegex", "^[+-]?([0-9]+|[0-9]{1,3}([.][0-9]{3})+),[0-9]+$", "")
        if not commaNumber.IsMatch(normalized) then return -1
        normalized = normalized.Replace(".", "").Replace(",", ".")
    end if
    numberPattern = CreateObject("roRegex", "^[+-]?([0-9]+([.][0-9]+)?|[.][0-9]+)$", "")
    if not numberPattern.IsMatch(normalized) then return -1
    return Val(normalized)
end function

function pprPercent(value as dynamic) as string
    numeric = pprNumericValue(value)
    if numeric < 0 then return "Sem resultado"
    return numeric.ToStr() + "%"
end function

function pprRuleFor(ppr as dynamic, value as float) as object
    rules = arrayOrEmpty(valueOr(ppr, "rules", []))
    for each rule in rules
        if value >= pprNumericValue(valueOr(rule, "min", 0)) and value <= pprNumericValue(valueOr(rule, "max", 150))
            return rule
        end if
    end for
    if value < 75 then return { message: "Abaixo do esperado", color: "#F59E0B" }
    if value < 100 then return { message: "Próximo da meta", color: "#38BDF8" }
    if value < 125 then return { message: "Meta atingida", color: "#22C55E" }
    if value < 150 then return { message: "Acima da meta", color: "#14B8A6" }
    return { message: "Desempenho máximo", color: "#8B5CF6" }
end function

function rokuColor(value as dynamic) as string
    if value = invalid then return "0x38BDF8FF"
    color = UCase(value.ToStr())
    if CreateObject("roRegex", "^#[0-9A-F]{6}$", "").IsMatch(color) then return "0x" + Mid(color, 2) + "FF"
    if CreateObject("roRegex", "^0X[0-9A-F]{8}$", "").IsMatch(color) then return "0x" + Mid(color, 3)
    return "0x38BDF8FF"
end function

sub resetPprLayout()
    m.pprSummaryGroup.visible = false
    m.pprGaugeCard.visible = true
    m.pprGaugeCard.translation = [62, 232]
    m.pprGaugeCard.width = 640
    m.pprContentCard.visible = true
    m.pprContentCard.translation = [734, 232]
    m.pprContentCard.width = 1124
    m.pprValueCaption.visible = true
    m.pprValue.visible = true
    m.pprGoalContext.visible = true
    m.pprName.visible = true
    m.pprDescription.visible = true
    m.pprProgressTrack.visible = true
    m.pprProgressFill.visible = true
    m.pprDetails.visible = true
    m.pprTitle.font.size = 58
    m.pprValueCaption.translation = [790, 278]
    m.pprValueCaption.font.size = 22
    m.pprValue.translation = [790, 320]
    m.pprValue.width = 1000
    m.pprValue.height = 140
    m.pprValue.font.size = 112
    m.pprGoalContext.translation = [790, 462]
    m.pprGoalContext.font.size = 25
    m.pprName.translation = [790, 524]
    m.pprName.width = 1000
    m.pprName.height = 112
    m.pprName.font.size = 42
    m.pprDescription.translation = [790, 645]
    m.pprDescription.width = 1000
    m.pprDescription.height = 92
    m.pprDescription.font.size = 27
    m.pprProgressTrack.translation = [790, 750]
    m.pprProgressTrack.width = 1000
    m.pprProgressFill.translation = [790, 750]
    m.pprStatusBackground.translation = [790, 784]
    m.pprStatusBackground.width = 1000
    m.pprStatusAccent.translation = [790, 784]
    m.pprStatusAccent.width = 8
    m.pprStatusAccent.height = 66
    m.pprStatusBackground.height = 66
    m.pprStatus.translation = [815, 795]
    m.pprStatus.width = 950
    m.pprStatus.font.size = 28
    m.pprDetails.translation = [790, 886]
    m.pprDetails.width = 1000
    m.pprDetails.height = 114
    m.pprDetails.font.size = 22
    m.pprStatusBackground.visible = true
    m.pprStatusAccent.visible = true
    m.pprStatus.visible = true
end sub

sub renderPprFallbackSlide(slide as object)
    nativeSlide = {
        kind: valueOr(slide, "fallbackKind", valueOr(slide, "kind", "ppr-summary"))
        source: valueOr(slide, "source", {})
        indicator: valueOr(slide, "indicator", {})
        pageIndicators: valueOr(slide, "pageIndicators", invalid)
        page: valueOr(slide, "page", 1)
        pageCount: valueOr(slide, "pageCount", 1)
    }
    renderPprSlide(nativeSlide)
end sub

sub renderPprSlide(slide as object)
    ppr = valueOr(slide, "source", {})
    applyPprTheme(valueOr(ppr, "theme", "light"))
    m.pprPeriod.text = "PERÍODO " + valueOr(ppr, "referencePeriod", "")
    m.top.FindNode("pprKicker").text = "PROGRAMA DE PARTICIPAÇÃO NOS RESULTADOS"
    if valueOr(ppr, "referencePeriod", "") = "2026/2027"
        m.top.FindNode("pprKicker").text = "PPR 2026/2027 – pagamento JUL/2027"
    end if
    resetPprLayout()
    m.pprTitle.text = valueOr(ppr, "title", "Acompanhamento do PPR")
    if Len(m.pprTitle.text) > 35 then m.pprTitle.font.size = 40
    if Len(m.pprTitle.text) > 70 then m.pprTitle.font.size = 30
    if slide.kind = "ppr-individual"
        renderPprIndividual(ppr, valueOr(slide, "indicator", {}))
    else if slide.kind = "ppr-general"
        renderPprGeneral(ppr, slide)
    else
        renderPprSummary(ppr, slide)
    end if
end sub

sub applyPprTheme(theme as string)
    if LCase(theme) = "dark"
        m.pprBackground.color = "0x071426FF"
        m.pprHeaderLine.color = "0x1E3A5FFF"
        m.pprPeriodBackground.color = "0x172554FF"
        m.pprGaugeCard.blendColor = "0x0F1E33FF"
        m.pprContentCard.blendColor = "0x0F1E33FF"
        m.pprKicker.color = "0x38BDF8FF"
        m.pprTitle.color = "0xF8FAFCFF"
        m.pprPeriod.color = "0xE0F2FEFF"
        m.pprThermometerRail.blendColor = "0x334155FF"
        m.pprThermometerTrack.blendColor = "0x0F1E33FF"
        m.pprBulbTrack.blendColor = "0x1E293BFF"
        m.pprName.color = "0xF8FAFCFF"
        m.pprDescription.color = "0xCBD5E1FF"
        m.pprDetails.color = "0x94A3B8FF"
        m.pprProgressTrack.color = "0x334155FF"
        m.pprStatusBackground.color = "0x172A24FF"
        m.pprStatus.color = "0xD1FAE5FF"
        m.pprSummaryScoreCard.color = "0x0F1E33FF"
        m.pprSummaryTotalCard.color = "0x0F1E33FF"
        m.pprSummaryReachedCard.color = "0x0F1E33FF"
        m.pprSummaryAttentionCard.color = "0x0F1E33FF"
        m.pprSummaryListCard.color = "0x0F1E33FF"
        m.pprSummaryTotal.color = "0xF8FAFCFF"
        m.pprSummaryList.color = "0xCBD5E1FF"
        setPprScaleColor("0xCBD5E1FF", "0xF8FAFCFF")
    else
        m.pprBackground.color = "0xF8FAFCFF"
        m.pprHeaderLine.color = "0xDBEAFEFF"
        m.pprPeriodBackground.color = "0xDBEAFEFF"
        m.pprGaugeCard.blendColor = "0xFFFFFFFF"
        m.pprContentCard.blendColor = "0xFFFFFFFF"
        m.pprKicker.color = "0x2563EBFF"
        m.pprTitle.color = "0x0F172AFF"
        m.pprPeriod.color = "0x1E40AFFF"
        m.pprThermometerRail.blendColor = "0x94A3B8FF"
        m.pprThermometerTrack.blendColor = "0xF1F5F9FF"
        m.pprBulbTrack.blendColor = "0x94A3B8FF"
        m.pprName.color = "0x0F172AFF"
        m.pprDescription.color = "0x475569FF"
        m.pprDetails.color = "0x64748BFF"
        m.pprProgressTrack.color = "0xCBD5E1FF"
        m.pprStatusBackground.color = "0xECFDF5FF"
        m.pprStatus.color = "0x166534FF"
        m.pprSummaryScoreCard.color = "0xFFFFFFFF"
        m.pprSummaryTotalCard.color = "0xFFFFFFFF"
        m.pprSummaryReachedCard.color = "0xFFFFFFFF"
        m.pprSummaryAttentionCard.color = "0xFFFFFFFF"
        m.pprSummaryListCard.color = "0xFFFFFFFF"
        m.pprSummaryTotal.color = "0x0F172AFF"
        m.pprSummaryList.color = "0x334155FF"
        setPprScaleColor("0x475569FF", "0x0F172AFF")
    end if
end sub

sub setPprScaleColor(regular as string, meta as string)
    m.pprScale150.color = regular
    m.pprScale125.color = regular
    m.pprScale75.color = regular
    m.pprScale50.color = regular
    m.pprScale0.color = regular
    m.pprScale100.color = meta
end sub

function pprMaximum(indicator as dynamic) as integer
    profile = valueOr(indicator, "evaluationProfile", "standard")
    if profile = "audit-score" or profile = "audit-bands" then return 100
    if profile = "returns" then return 120
    return 150
end function

sub renderPprIndividual(ppr as dynamic, indicator as dynamic)
    value = pprNumericValue(valueOr(indicator, "result", invalid))
    maximum = pprMaximum(indicator)
    hasResult = value >= 0 and value <= maximum
    rule = pprRuleFor(ppr, value)
    color = rokuColor(valueOr(rule, "color", "#22C55E"))
    if not hasResult then color = "0x94A3B8FF"
    boundedValue = 0.0
    if hasResult then boundedValue = value
    ratio = boundedValue / maximum
    fillHeight = Int(ratio * 608.0)
    m.pprThermometerGroup.visible = true
    ' A circular cap and round bulb are local assets, not squares or remote renders.
    cap = m.top.FindNode("pprThermometerCap")
    capHeight = 90
    if fillHeight < capHeight then capHeight = fillHeight
    bodyHeight = fillHeight - Int(capHeight / 2)
    m.pprThermometerFill.height = bodyHeight
    m.pprThermometerFill.translation = [218, 868 - bodyHeight]
    m.pprThermometerFill.color = color
    m.pprThermometerFill.visible = hasResult and fillHeight > 0
    cap.height = capHeight
    cap.translation = [218, 868 - fillHeight]
    cap.blendColor = color
    cap.visible = hasResult and fillHeight > 0
    goalY = 868 - Int((100.0 / maximum) * 608.0)
    m.pprThermometerGoalMarker.translation = [188, goalY - 3]
    m.pprThermometerGoalMarker.visible = true
    m.pprThermometerValueMarker.translation = [188, 868 - fillHeight - 2]
    m.pprThermometerValueMarker.color = color
    m.pprThermometerValueMarker.visible = hasResult
    m.pprBulb.blendColor = color
    m.pprStatusAccent.color = color
    updatePprScaleLabels(indicator)
    m.pprValueCaption.text = "DESEMPENHO ATUAL"
    m.pprValue.text = pprPercent(value)
    m.pprValue.color = color
    if not hasResult
        m.pprValue.text = "Sem dados"
        m.pprValue.font.size = 82
        m.pprGoalContext.text = "AGUARDANDO RESULTADO"
    else if value >= 100
        if value = 100
            m.pprGoalContext.text = "META ATINGIDA"
        else
            m.pprGoalContext.text = pprPercent(value - 100) + " ACIMA DA META"
        end if
    else
        m.pprGoalContext.text = "FALTAM " + pprPercent(100 - value) + " PARA A META"
    end if
    m.pprGoalContext.color = color
    name = valueOr(indicator, "name", "Indicador do PPR")
    m.pprName.text = name
    if Len(name) > 48 then m.pprName.font.size = 34
    if Len(name) > 96 then m.pprName.font.size = 28
    if Len(name) > 150 then m.pprName.font.size = 24
    m.pprDescription.text = valueOr(indicator, "description", "")
    m.pprStatus.text = valueOr(rule, "message", "Resultado atualizado")
    if not hasResult then m.pprStatus.text = "Resultado não informado"
    m.pprProgressFill.width = Int(ratio * 1000.0)
    m.pprProgressFill.color = color
    details = pprOperationalText(indicator)
    if not hasResult then details = "Sem resultado válido para este indicador."
    if details <> "" then details = details + Chr(10)
    details = details + "Referência: " + pprDateLabel(valueOr(indicator, "referenceDate", ""))
    updated = valueOr(indicator, "updatedAt", valueOr(ppr, "updatedAt", ""))
    if updated <> "" then details = details + "  •  Atualizado: " + pprDateLabel(updated)
    note = valueOr(indicator, "note", "")
    if note <> "" then details = details + Chr(10) + note
    m.pprDetails.text = details
end sub

sub updatePprScaleLabels(indicator as dynamic)
    profile = valueOr(indicator, "evaluationProfile", "standard")
    percentages = [150, 125, 100, 75, 50, 0]
    if profile = "returns" then percentages = [120, 110, 100, 50, 25, 0]
    if profile = "audit-score" or profile = "audit-bands" then percentages = [100, 75, 50, 25, 0]
    nodes = [m.pprScale150, m.pprScale125, m.pprScale100, m.pprScale75, m.pprScale50, m.pprScale0]
    for index = 0 to nodes.Count() - 1
        node = nodes[index]
        node.visible = index < percentages.Count()
        if index < percentages.Count()
            percent = percentages[index]
            node.translation = [358, 846 - Int(percent / pprMaximum(indicator) * 608)]
            prefix = percent.ToStr() + "%"
            if percent = 100 then prefix = "100% META"
            band = pprBandLabel(indicator, percent)
            if band <> ""
                unit = valueOr(indicator, "unit", "")
                if unit <> "" and Instr(1, LCase(band), LCase(unit)) = 0 then band = band + " " + unit
                prefix = prefix + Chr(10) + band
            end if
            node.text = prefix
            node.font.size = 23
            if Len(band) > 40 then node.font.size = 20
            if Len(band) > 65 then node.font.size = 17
        end if
    end for
end sub

function pprDateLabel(value as string) as string
    if Len(value) >= 10 and Mid(value, 5, 1) = "-" and Mid(value, 8, 1) = "-"
        return Mid(value, 9, 2) + "/" + Mid(value, 6, 2) + "/" + Left(value, 4)
    end if
    if value = "" then return "Não informada"
    return value
end function

function pprBandLabel(indicator as dynamic, percent as float) as string
    bands = arrayOrEmpty(valueOr(indicator, "performanceBands", []))
    for each band in bands
        if pprNumericValue(valueOr(band, "percent", -1)) = percent
            return valueOr(band, "label", "")
        end if
    end for
    return ""
end function

sub renderPprSummary(ppr as dynamic, slide as dynamic)
    indicators = activePprIndicators(ppr)
    total = indicators.Count()
    reached = 0
    missing = 0
    sum = 0.0
    lines = ""
    displayed = 0
    pageIndicators = arrayOrEmpty(valueOr(slide, "pageIndicators", indicators))
    for each indicator in indicators
        value = pprNumericValue(valueOr(indicator, "result", invalid))
        valid = value >= 0 and value <= pprMaximum(indicator)
        if valid
            sum = sum + value
            if value >= 100 then reached = reached + 1
            resultLabel = pprPercent(value)
        else
            missing = missing + 1
            resultLabel = "Sem dados"
        end if
    end for
    for each indicator in pageIndicators
        value = pprNumericValue(valueOr(indicator, "result", invalid))
        resultLabel = "Sem dados"
        if value >= 0 and value <= pprMaximum(indicator) then resultLabel = pprPercent(value)
        if lines <> "" then lines = lines + Chr(10)
        lines = lines + resultLabel + "   " + valueOr(indicator, "name", "Indicador")
    end for
    if valueOr(slide, "pageCount", 1) > 1 then lines = "Página " + valueOr(slide, "page", 1).ToStr() + " de " + valueOr(slide, "pageCount", 1).ToStr() + Chr(10) + lines
    if missing > 0 then lines = lines + Chr(10) + missing.ToStr() + " indicador(es) aguardando resultado."
    validCount = total - missing
    m.pprThermometerGroup.visible = false
    m.pprGaugeCard.visible = false
    m.pprContentCard.visible = false
    m.pprValueCaption.visible = false
    m.pprValue.visible = false
    m.pprGoalContext.visible = false
    m.pprName.visible = false
    m.pprDescription.visible = false
    m.pprProgressTrack.visible = false
    m.pprProgressFill.visible = false
    m.pprStatusBackground.visible = false
    m.pprStatusAccent.visible = false
    m.pprStatus.visible = false
    m.pprDetails.visible = false
    m.pprSummaryGroup.visible = true
    if validCount > 0
        m.pprSummaryAverage.text = pprPercent(sum / validCount)
    else
        m.pprSummaryAverage.text = "Sem dados"
    end if
    m.pprSummaryAverage.font.size = 62
    m.pprSummaryTotal.text = total.ToStr()
    m.pprSummaryReached.text = reached.ToStr()
    m.pprSummaryAttention.text = (validCount - reached).ToStr()
    m.pprSummaryList.font.size = 27
    if lines = "" then lines = "Nenhum indicador ativo."
    m.pprSummaryList.text = lines
end sub

sub renderPprGeneral(ppr as dynamic, slide as dynamic)
    indicators = arrayOrEmpty(valueOr(slide, "pageIndicators", activePprIndicators(ppr)))
    lines = ""
    for each indicator in indicators
        value = pprNumericValue(valueOr(indicator, "result", invalid))
        resultLabel = "Sem dados"
        if value >= 0 and value <= pprMaximum(indicator) then resultLabel = pprPercent(value)
        if lines <> "" then lines = lines + Chr(10) + Chr(10)
        lines = lines + resultLabel + "   " + valueOr(indicator, "name", "Indicador")
    end for
    if lines = "" then lines = "Nenhum indicador ativo."
    m.pprThermometerGroup.visible = false
    m.pprGaugeCard.visible = false
    m.pprContentCard.translation = [62, 232]
    m.pprContentCard.width = 1796
    m.pprValueCaption.translation = [112, 278]
    m.pprValueCaption.text = "VISÃO CONSOLIDADA"
    m.pprValue.translation = [112, 330]
    m.pprValue.width = 1690
    m.pprValue.font.size = 60
    m.pprValue.text = "Painel geral de indicadores"
    m.pprValue.color = "0x38BDF8FF"
    m.pprGoalContext.visible = false
    m.pprName.translation = [112, 490]
    m.pprName.width = 1690
    m.pprName.font.size = 30
    m.pprName.text = "Meta destacada em 100%"
    if valueOr(slide, "pageCount", 1) > 1 then m.pprName.text = m.pprName.text + "  •  Página " + valueOr(slide, "page", 1).ToStr() + " de " + valueOr(slide, "pageCount", 1).ToStr()
    m.pprDescription.translation = [112, 580]
    m.pprDescription.width = 1690
    m.pprDescription.height = 350
    m.pprDescription.font.size = 27
    m.pprDescription.text = lines
    m.pprProgressTrack.visible = false
    m.pprProgressFill.visible = false
    m.pprStatusBackground.visible = false
    m.pprStatusAccent.visible = false
    m.pprStatus.visible = false
    m.pprDetails.translation = [112, 956]
    m.pprDetails.width = 1690
    m.pprDetails.height = 50
    m.pprDetails.text = "Atualizado: " + pprDateLabel(valueOr(ppr, "updatedAt", ""))
end sub

function pprOperationalText(indicator as dynamic) as string
    unit = valueOr(indicator, "unit", "")
    actual = valueOr(indicator, "operationalValue", "")
    expected = pprBandLabel(indicator, pprNumericValue(valueOr(indicator, "result", 0)))
    result = ""
    if actual <> ""
        result = "Realizado " + actual
        if unit <> "" then result = result + " " + unit
    end if
    if expected <> ""
        if result <> "" then result = result + "   •   "
        result = result + "Faixa " + expected
        if unit <> "" and Instr(1, LCase(expected), LCase(unit)) = 0 then result = result + " " + unit
    end if
    return result
end function

function posterFor(name as string) as dynamic
    if name = "A" then return m.dashboardImageA
    return m.dashboardImageB
end function

sub renderDashboardPlaceholder(slide as object)
    m.accent.color = "0x3B82F6FF"
    m.kicker.color = "0x60A5FAFF"
    m.kicker.text = "DASHBOARD • PLAYER ROKU"
    m.headline.text = valueOr(slide, "title", "Dashboard")
    m.body.text = "Este dashboard já chegou ao Roku, mas ainda não possui uma imagem vinculada."
    m.action.text = "Na Central Web, use o botão de TV e informe um link HTTPS de imagem PNG, JPEG ou WebP."
    m.actionBackground.visible = true
    m.meta.text = "O link do Power BI continua sendo exibido normalmente no player para navegador."
end sub

sub renderDashboardLoadFailure(slide as object)
    m.accent.color = "0xF59E0BFF"
    m.kicker.color = "0xFBBF24FF"
    m.kicker.text = "DASHBOARD TEMPORARIAMENTE INDISPONÍVEL"
    m.headline.text = valueOr(slide, "title", "Dashboard")
    m.body.text = "A imagem desta página não pôde ser carregada. A apresentação continuará automaticamente."
    m.action.text = "Verifique a conexão da TV. Na próxima volta, o aplicativo tentará carregar esta página novamente."
    m.actionBackground.visible = true
    m.meta.text = "As demais telas continuam na sequência."
end sub

sub renderAlertSlide(slide as object)
    alert = valueOr(slide, "source", {})
    category = valueOr(alert, "category", "info")
    color = categoryColor(category)
    m.accent.color = color
    m.kicker.color = color
    m.kicker.text = UCase(categoryLabel(category))
    m.headline.text = valueOr(alert, "title", "Comunicado")
    m.body.text = valueOr(alert, "body", "")

    actionText = valueOr(alert, "action", "")
    if actionText = ""
        m.actionBackground.visible = false
        m.action.text = ""
    else
        m.actionBackground.visible = true
        m.action.text = "Ação: " + actionText
    end if

    audience = valueOr(alert, "audience", "")
    owner = valueOr(alert, "owner", "")
    metaText = ""
    if audience <> "" then metaText = "Público: " + audience
    if owner <> ""
        if metaText <> "" then metaText = metaText + "    "
        metaText = metaText + "Responsável: " + owner
    end if
    m.meta.text = metaText
end sub

sub configureTemporaryAlerts(alerts as object)
    sorted = sortTemporaryAlerts(alerts)
    m.temporaryAlerts = sorted

    if m.activeTemporaryAlert <> invalid
        activeId = valueOr(m.activeTemporaryAlert, "id", "")
        stillActive = false
        for each candidate in sorted
            if valueOr(candidate, "id", "") = activeId then stillActive = true
        end for
        if not stillActive then hideTemporaryAlert("deactivated")
    end if

    m.temporaryAlertQueue = []
    for each alert in sorted
        isCurrentAlert = m.activeTemporaryAlert <> invalid and valueOr(alert, "id", "") = valueOr(m.activeTemporaryAlert, "id", "")
        alertVersion = temporaryAlertVersion(alert)
        alreadyCompleted = m.completedTemporaryAlertVersions.DoesExist(alertVersion)
        if not isCurrentAlert and not alreadyCompleted
            repetitions = Int(valueOr(alert, "repetitions", 1))
            if repetitions < 1 then repetitions = 1
            if repetitions > 10 then repetitions = 10
            for repeatIndex = 1 to repetitions
                m.temporaryAlertQueue.Push(alert)
            end for
        end if
    end for
    logEvent("temporary-alert-queue", { count: m.temporaryAlertQueue.Count() })
    if not m.introPlaying and m.activeTemporaryAlert = invalid and m.temporaryAlertQueue.Count() > 0
        showNextTemporaryAlert()
    end if
end sub

function sortTemporaryAlerts(alerts as object) as object
    sorted = []
    for each alert in alerts
        inserted = false
        score = temporaryAlertPriority(alert)
        order = temporaryAlertOrder(alert)
        if sorted.Count() > 0
            for index = 0 to sorted.Count() - 1
                existingOrder = temporaryAlertOrder(sorted[index])
                existingScore = temporaryAlertPriority(sorted[index])
                if order < existingOrder or (order = existingOrder and score > existingScore)
                    sorted.Insert(index, alert)
                    inserted = true
                    exit for
                end if
            end for
        end if
        if not inserted then sorted.Push(alert)
    end for
    return sorted
end function

function temporaryAlertOrder(alert as dynamic) as integer
    order = Int(valueOr(alert, "displayOrder", 999999))
    if order < 0 then return 999999
    return order
end function

function temporaryAlertPriority(alert as dynamic) as integer
    priority = LCase(valueOr(alert, "priority", "normal"))
    category = LCase(valueOr(alert, "category", "info"))
    if priority = "critical" or category = "critical" then return 300
    if priority = "high" or category = "attention" or category = "safety" then return 200
    return 100
end function

sub showNextTemporaryAlert()
    if m.introPlaying then return
    if m.activeTemporaryAlert <> invalid then return
    if m.temporaryAlertQueue = invalid or m.temporaryAlertQueue.Count() = 0 then return
    alert = m.temporaryAlertQueue.Shift()
    if not isAlertActive(alert)
        showNextTemporaryAlert()
        return
    end if

    m.activeTemporaryAlert = alert
    category = valueOr(alert, "category", "info")
    priority = temporaryAlertPriority(alert)
    if priority >= 300
        color = "0xDC2626FA"
        icon = "!!"
        level = "CRITICO"
    else if priority >= 200
        color = "0xD97706FA"
        icon = "!"
        level = "ATENCAO"
    else
        color = "0x2563EBFA"
        icon = "i"
        level = "INFORMATIVO"
    end if

    m.bannerBackground.color = "0x0F172AFA"
    m.bannerAccent.color = color
    m.bannerIconBackground.color = color
    m.bannerCategory.color = color
    applyTemporaryAlertLayout(alert)
    m.bannerIcon.text = icon
    m.bannerCategory.text = level + "  |  " + UCase(categoryLabel(category))
    m.bannerTitle.text = valueOr(alert, "title", "Comunicado")
    bodyText = valueOr(alert, "body", "")
    textMode = LCase(valueOr(alert, "textMode", "auto"))
    useScrolling = textMode = "scrolling" or (textMode = "auto" and Len(bodyText) > 95)
    m.bannerBody.visible = not useScrolling
    m.bannerScrollingBody.visible = useScrolling
    if useScrolling
        m.bannerScrollingBody.text = bodyText
    else
        m.bannerBody.text = bodyText
    end if

    scrollSpeed = LCase(valueOr(alert, "scrollSpeed", "normal"))
    if scrollSpeed = "slow"
        m.bannerScrollingBody.scrollSpeed = 45
    else if scrollSpeed = "fast"
        m.bannerScrollingBody.scrollSpeed = 120
    else
        m.bannerScrollingBody.scrollSpeed = 78
    end if

    actionText = valueOr(alert, "action", "")
    m.bannerAction.visible = actionText <> ""
    if actionText <> "" then m.bannerAction.text = "ACAO  |  " + actionText

    metaText = ""
    audience = valueOr(alert, "audience", "")
    owner = valueOr(alert, "owner", "")
    if audience <> "" then metaText = audience
    if owner <> ""
        if metaText <> "" then metaText = metaText + "  |  "
        metaText = metaText + "Responsavel: " + owner
    end if
    m.bannerMeta.visible = metaText <> ""
    m.bannerMeta.text = metaText

    m.bannerGroup.visible = true
    m.temporaryAlertExit.control = "stop"
    m.temporaryAlertEnter.control = "start"
    startTemporaryAlertEmphasis(alert)
    duration = Int(valueOr(alert, "duration", 15))
    if duration < 5 then duration = 5
    if duration > 300 then duration = 300
    m.temporaryAlertTimer.duration = duration
    m.temporaryAlertTimer.control = "start"
    logEvent("temporary-alert-show", {
        alertId: valueOr(alert, "id", "")
        priority: valueOr(alert, "priority", "normal")
        duration: duration
        remaining: m.temporaryAlertQueue.Count()
    })
    sendAlertHistoryEvent(alert, "displayed")
    updateDiagnostics()
end sub

sub onTemporaryAlertTimer()
    hideTemporaryAlert("completed")
end sub

sub hideTemporaryAlert(reason as string)
    if m.activeTemporaryAlert = invalid then return
    completedAlert = m.activeTemporaryAlert
    alertId = valueOr(completedAlert, "id", "")
    m.temporaryAlertTimer.control = "stop"
    m.temporaryAlertEnter.control = "stop"
    m.temporaryAlertPulse.control = "stop"
    m.temporaryAlertBlink.control = "stop"
    m.bannerAccent.opacity = 1.0
    m.bannerIconBackground.opacity = 1.0
    m.temporaryAlertExit.control = "start"
    m.activeTemporaryAlert = invalid
    if reason = "completed"
        completedVersion = temporaryAlertVersion(completedAlert)
        hasPendingRepeat = false
        for each pendingAlert in m.temporaryAlertQueue
            if temporaryAlertVersion(pendingAlert) = completedVersion then hasPendingRepeat = true
        end for
        if not hasPendingRepeat then m.completedTemporaryAlertVersions[completedVersion] = true
    end if
    logEvent("temporary-alert-hide", { alertId: alertId, reason: reason })
    if reason = "completed" then sendAlertHistoryEvent(completedAlert, "completed")
    m.temporaryAlertGapTimer.control = "start"
    updateDiagnostics()
end sub

function temporaryAlertVersion(alert as dynamic) as string
    return valueOr(alert, "id", "") + ":" + valueOr(alert, "updatedAt", "")
end function

sub applyTemporaryAlertLayout(alert as dynamic)
    size = LCase(valueOr(alert, "bannerSize", "standard"))
    bannerHeight = 200
    bannerY = 832
    scaleValue = 0.8
    translationX = 192.0

    if size = "compact"
        bannerHeight = 150
        bannerY = 882
        scaleValue = 0.86
        translationX = 134.0
        m.bannerIconBackground.translation = [36,30]
        m.bannerIconBackground.width = 90
        m.bannerIconBackground.height = 90
        m.bannerIcon.translation = [36,26]
        m.bannerIcon.width = 90
        m.bannerIcon.height = 98
        m.bannerCategory.translation = [154,16]
        m.bannerCategory.width = 470
        m.bannerTitle.translation = [154,48]
        m.bannerTitle.width = 540
        m.bannerTitle.height = 72
        m.bannerBody.translation = [742,24]
        m.bannerBody.width = 1015
        m.bannerBody.height = 72
        m.bannerScrollingBody.translation = [742,35]
        m.bannerScrollingBody.maxWidth = 1015
        m.bannerDivider.translation = [716,24]
        m.bannerDivider.height = 102
        m.bannerAction.translation = [742,102]
        m.bannerAction.width = 1015
        m.bannerMeta.translation = [154,112]
        m.bannerMeta.width = 540
    else if size = "large"
        bannerHeight = 300
        bannerY = 732
        scaleValue = 0.7
        translationX = 288.0
        m.bannerIconBackground.translation = [48,65]
        m.bannerIconBackground.width = 170
        m.bannerIconBackground.height = 170
        m.bannerIcon.translation = [48,92]
        m.bannerIcon.width = 170
        m.bannerIcon.height = 120
        m.bannerCategory.translation = [250,40]
        m.bannerCategory.width = 590
        m.bannerTitle.translation = [250,92]
        m.bannerTitle.width = 650
        m.bannerTitle.height = 130
        m.bannerBody.translation = [980,58]
        m.bannerBody.width = 760
        m.bannerBody.height = 160
        m.bannerScrollingBody.translation = [980,100]
        m.bannerScrollingBody.maxWidth = 760
        m.bannerDivider.translation = [942,45]
        m.bannerDivider.height = 210
        m.bannerAction.translation = [980,230]
        m.bannerAction.width = 760
        m.bannerMeta.translation = [250,242]
        m.bannerMeta.width = 650
    else
        m.bannerIconBackground.translation = [48,38]
        m.bannerIconBackground.width = 124
        m.bannerIconBackground.height = 124
        m.bannerIcon.translation = [48,50]
        m.bannerIcon.width = 124
        m.bannerIcon.height = 100
        m.bannerCategory.translation = [208,22]
        m.bannerCategory.width = 510
        m.bannerTitle.translation = [208,65]
        m.bannerTitle.width = 590
        m.bannerTitle.height = 76
        m.bannerBody.translation = [850,42]
        m.bannerBody.width = 900
        m.bannerBody.height = 84
        m.bannerScrollingBody.translation = [850,55]
        m.bannerScrollingBody.maxWidth = 900
        m.bannerDivider.translation = [824,32]
        m.bannerDivider.height = 136
        m.bannerAction.translation = [850,132]
        m.bannerAction.width = 900
        m.bannerMeta.translation = [208,140]
        m.bannerMeta.width = 590
    end if

    m.bannerBackground.height = bannerHeight
    m.bannerShadow.height = bannerHeight
    m.bannerAccent.height = bannerHeight

    bannerPosition = LCase(valueOr(alert, "bannerPosition", "bottom"))
    if bannerPosition = "top" then bannerY = 48

    dashboardTreatment = LCase(valueOr(alert, "dashboardTreatment", "shrink"))
    contentScale = scaleValue
    contentTranslationX = translationX
    contentTranslationY = 0.0
    contentOpacity = 1.0
    if dashboardTreatment = "dim"
        contentScale = 1.0
        contentTranslationX = 0.0
        contentOpacity = 0.62
    else if dashboardTreatment = "unchanged"
        contentScale = 1.0
        contentTranslationX = 0.0
    else if bannerPosition = "top"
        contentTranslationY = bannerHeight + 24.0
    end if

    entranceEffect = LCase(valueOr(alert, "entranceEffect", "slide-up"))
    bannerFinal = [48.0, bannerY]
    bannerInitial = [48.0, 1080.0]
    if entranceEffect = "slide-left"
        bannerInitial = [1920.0, bannerY]
    else if entranceEffect = "fade"
        bannerInitial = bannerFinal
    end if
    bannerExit = [48.0, 1080.0]
    if entranceEffect = "slide-left" then bannerExit = [-1872.0, bannerY]
    if entranceEffect = "fade" then bannerExit = bannerFinal

    m.bannerGroup.translation = bannerInitial
    m.temporaryAlertBannerEnterTranslation.keyValue = [bannerInitial,bannerFinal]
    m.temporaryAlertBannerExitTranslation.keyValue = [bannerFinal,bannerExit]
    m.temporaryAlertEnterScale.keyValue = [[1.0,1.0],[contentScale,contentScale]]
    m.temporaryAlertEnterTranslation.keyValue = [[0.0,0.0],[contentTranslationX,contentTranslationY]]
    m.temporaryAlertExitScale.keyValue = [[contentScale,contentScale],[1.0,1.0]]
    m.temporaryAlertExitTranslation.keyValue = [[contentTranslationX,contentTranslationY],[0.0,0.0]]
    m.temporaryAlertEnterContentOpacity.keyValue = [1.0,contentOpacity]
    m.temporaryAlertExitContentOpacity.keyValue = [contentOpacity,1.0]
end sub

sub startTemporaryAlertEmphasis(alert as dynamic)
    m.temporaryAlertPulse.control = "stop"
    m.temporaryAlertBlink.control = "stop"
    m.bannerAccent.opacity = 1.0
    m.bannerIconBackground.opacity = 1.0
    emphasis = LCase(valueOr(alert, "emphasisEffect", "none"))
    if emphasis = "pulse"
        m.temporaryAlertPulse.control = "start"
    else if emphasis = "blink"
        m.temporaryAlertBlink.control = "start"
    end if
end sub

sub onTemporaryAlertGapTimer()
    m.bannerGroup.visible = false
    m.bannerGroup.opacity = 0.0
    m.contentGroup.scale = [1.0, 1.0]
    m.contentGroup.translation = [0.0, 0.0]
    m.contentGroup.opacity = 1.0
    m.temporaryAlertPulse.control = "stop"
    m.temporaryAlertBlink.control = "stop"
    showNextTemporaryAlert()
end sub

sub sendAlertHistoryEvent(alert as dynamic, eventType as string)
    if alert = invalid or m.currentStation = invalid then return
    task = CreateObject("roSGNode", "AlertEventTask")
    task.endpoint = m.endpoint
    task.eventPayload = {
        eventId: m.sessionId + "-" + valueOr(m.currentStation, "id", "station") + "-" + valueOr(alert, "id", "") + "-" + currentClock().Replace(":", "")
        alertId: valueOr(alert, "id", "")
        title: valueOr(alert, "title", "Comunicado")
        priority: valueOr(alert, "priority", "normal")
        type: eventType
        stationId: valueOr(m.currentStation, "id", "")
        stationName: valueOr(m.currentStation, "name", "TV")
        areaId: valueOr(m.currentStation, "areaId", "geral")
    }
    task.ObserveField("state", "onAlertEventTaskState")
    m.alertEventTask = task
    task.control = "run"
end sub

sub onAlertEventTaskState()
    if m.alertEventTask = invalid or m.alertEventTask.state <> "stop" then return
    if m.alertEventTask.error <> ""
        logEvent("temporary-alert-history-error", {
            error: m.alertEventTask.error
            statusCode: m.alertEventTask.statusCode
        })
    else
        logEvent("temporary-alert-history-saved", { statusCode: m.alertEventTask.statusCode })
    end if
end sub

sub renderBanner(alert as dynamic)
    if alert = invalid
        m.bannerGroup.visible = false
        return
    end if

    category = valueOr(alert, "category", "info")
    m.bannerBackground.color = categoryColor(category)
    m.bannerTitle.text = UCase(categoryLabel(category))
    title = valueOr(alert, "title", "Comunicado")
    bodyText = valueOr(alert, "body", "")
    if bodyText <> "" then title = title + " • " + bodyText
    m.bannerBody.text = title
    m.bannerGroup.visible = true
end sub

sub renderActiveBanner()
    if m.bannerAlerts = invalid or m.bannerAlerts.Count() = 0
        renderBanner(invalid)
        return
    end if
    index = m.slideIndex
    if index < 0 then index = 0
    renderBanner(m.bannerAlerts[index mod m.bannerAlerts.Count()])
end sub

sub showLoading(message as string)
    m.loading.visible = true
    m.loading.control = "start"
    m.stationLabel.text = "Central Dashboards TVs"
    m.syncLabel.text = message
end sub

sub showError(message as string)
    hideDashboardImages()
    m.pprPanel.visible = false
    m.messagePanel.visible = true
    m.accent.color = "0xEF4444FF"
    m.kicker.color = "0xF87171FF"
    m.kicker.text = "SEM CONEXÃO"
    m.headline.text = "Não foi possível carregar a programação"
    m.body.text = message
    m.actionBackground.visible = true
    m.action.text = "Verifique a internet. O aplicativo tentará novamente automaticamente."
    m.meta.text = "Pressione * para escolher outra estação quando a base voltar."
end sub

sub showEmptyState()
    hideDashboardImages()
    m.pprPanel.visible = false
    m.messagePanel.visible = true
    m.accent.color = "0x64748BFF"
    m.kicker.color = "0x94A3B8FF"
    m.kicker.text = "PROGRAMAÇÃO VAZIA"
    m.headline.text = "Nenhum conteúdo para esta TV"
    m.body.text = "Cadastre dashboards ou avisos para a área selecionada usando a Central Web."
    m.actionBackground.visible = false
    m.action.text = ""
    m.meta.text = "A programação será atualizada automaticamente."
    m.slideTimer.control = "stop"
end sub

sub updateSlideStatus()
    stateText = "reproduzindo"
    if m.paused then stateText = "pausado"
    if m.connectionWaiting then stateText = "aguardando conexão"
    m.syncLabel.text = (m.slideIndex + 1).ToStr() + " de " + m.slides.Count().ToStr() + " • " + stateText + " • " + currentClock()
end sub

sub onSlideTimer()
    logEvent("slide-timer-fired", { slideIndex: m.slideIndex + 1, total: m.slides.Count() })
    showNextSlide()
end sub

sub onSyncTimer()
    fetchCentralState()
end sub

sub updateDiagnostics()
    if m.diagnosticsText = invalid then return
    stationId = "-"
    if m.currentStation <> invalid then stationId = valueOr(m.currentStation, "id", "-")
    currentId = "-"
    currentKind = "-"
    if m.slideIndex >= 0 and m.slideIndex < m.slides.Count()
        currentId = valueOr(m.slides[m.slideIndex], "id", "-")
        currentKind = valueOr(m.slides[m.slideIndex], "kind", "-")
    end if
    activeAlertId = "-"
    if m.activeTemporaryAlert <> invalid then activeAlertId = valueOr(m.activeTemporaryAlert, "id", "-")
    textValue = "Build: " + m.appVersion + " | Sessao: " + m.sessionId + " | Fonte: " + m.stateSource
    textValue = textValue + Chr(10) + "Revisao: " + m.lastRevision.ToStr() + " | Trace: " + m.lastTraceId + " | Estacao: " + stationId
    textValue = textValue + Chr(10) + "Slides: " + m.slides.Count().ToStr() + " | Atual: " + (m.slideIndex + 1).ToStr() + " | Tipo: " + currentKind + " | ID: " + currentId
    textValue = textValue + Chr(10) + "Tempo na tela: " + currentPlaybackAge().ToStr() + "s | Recuperacoes: " + m.recoveryCount.ToStr()
    textValue = textValue + Chr(10) + "Alertas temporarios: " + m.temporaryAlerts.Count().ToStr() + " | Ativo: " + activeAlertId
    textValue = textValue + Chr(10) + "Ultimo erro: " + m.lastError
    m.diagnosticsText.text = textValue
end sub

sub logEvent(eventName as string, fields as dynamic)
    record = {
        scope: "central-tv"
        event: eventName
        build: m.appBuild
        sessionId: m.sessionId
        revision: m.lastRevision
        traceId: m.lastTraceId
        timestamp: currentClock()
    }
    if fields <> invalid and GetInterface(fields, "ifAssociativeArray") <> invalid
        for each key in fields
            record[key] = fields[key]
        end for
    end if
    print "[central-tv] "; FormatJson(record)
end sub

function onKeyEvent(key as string, press as boolean) as boolean
    if not press then return false

    if m.introPlaying
        if key = "OK" or key = "back"
            finishIntroVideo()
        end if
        return true
    end if

    if m.stationOverlay.visible
        if key = "back"
            if m.currentStation <> invalid
                hideStationSelector()
                return true
            end if
        end if
        return false
    end if

    if key = "options" or key = "OK" or key = "down"
        showStationSelector()
        return true
    else if key = "up"
        m.diagnosticsOverlay.visible = not m.diagnosticsOverlay.visible
        updateDiagnostics()
        return true
    else if key = "right"
        showNextSlide()
        return true
    else if key = "left"
        showPreviousSlide()
        return true
    else if key = "play"
        m.paused = not m.paused
        if m.videoPlaying
            if m.paused then m.alertVideo.control = "pause" else m.alertVideo.control = "resume"
        else if m.paused
            m.slideTimer.control = "stop"
            m.countdownTimer.control = "stop"
        else if m.slides.Count() > 0
            m.slideTimer.control = "start"
            if m.countdownEnabled then m.countdownTimer.control = "start"
        end if
        updateCountdownOverlay()
        updateSlideStatus()
        return true
    end if

    return false
end function

function valueOr(item as dynamic, key as string, fallback as dynamic) as dynamic
    if item <> invalid and GetInterface(item, "ifAssociativeArray") <> invalid
        if item.DoesExist(key) and item[key] <> invalid
            return item[key]
        end if
    end if
    return fallback
end function

function arrayOrEmpty(value as dynamic) as object
    if value <> invalid and GetInterface(value, "ifArray") <> invalid
        return value
    end if
    return []
end function

function slideIdentity(slide as dynamic) as string
    if slide = invalid then return ""
    kind = valueOr(slide, "kind", "slide")
    id = valueOr(slide, "id", "")
    if id <> "" then return kind + ":" + id
    return kind + ":" + valueOr(slide, "title", "")
end function

function findSlideIndex(slides as object, previousSlide as dynamic) as integer
    identity = slideIdentity(previousSlide)
    if identity = "" then return -1
    if slides.Count() = 0 then return -1
    for index = 0 to slides.Count() - 1
        if slideIdentity(slides[index]) = identity then return index
    end for
    return -1
end function

function belongsToArea(item as dynamic, areaId as string) as boolean
    if areaId = "__all__" then return true
    areaIds = arrayOrEmpty(valueOr(item, "areaIds", []))
    if areaIds.Count() = 0 then return areaId = "geral"
    for each itemArea in areaIds
        if itemArea = "*" or itemArea = areaId then return true
    end for
    return false
end function

function isDashboardActive(dashboard as dynamic) as boolean
    return valueOr(dashboard, "enabled", true)
end function

function dashboardImageUrl(dashboard as dynamic) as string
    keys = ["rokuImageUrl", "snapshotUrl", "imageUrl", "rokuImage"]
    for each key in keys
        candidate = valueOr(dashboard, key, "")
        if Left(LCase(candidate), 8) = "https://" or Left(LCase(candidate), 7) = "http://" then return candidate
    end for
    return ""
end function

function remoteAlertImage(alert as dynamic) as string
    keys = ["rokuImageUrl", "imageUrl", "mediaUrl", "attachmentUrl", "fileUrl", "url"]
    for each key in keys
        candidate = valueOr(alert, key, "")
        if Left(LCase(candidate), 8) = "https://" or Left(LCase(candidate), 7) = "http://" then return candidate
    end for
    return ""
end function

function isAlertActive(alert as dynamic) as boolean
    if not valueOr(alert, "enabled", true) then return false

    nowValue = CreateObject("roDateTime").AsSeconds()
    startValue = dateSeconds(valueOr(alert, "start", ""))
    endValue = dateSeconds(valueOr(alert, "end", ""))
    if startValue > 0 and nowValue < startValue then return false
    if endValue > 0 and nowValue > endValue then return false
    return true
end function

function dateSeconds(value as string) as integer
    if value = "" then return 0
    normalizedValue = value.Trim()
    ' Inputs datetime-local produzidos pela Central antiga omitem os segundos.
    ' O Roku aceita apenas YYYY-MM-DDTHH:MM:SS (ou a variante com espaco).
    if Len(normalizedValue) = 16 and Mid(normalizedValue, 11, 1) = "T"
        normalizedValue = normalizedValue + ":00"
    else if Len(normalizedValue) = 16 and Mid(normalizedValue, 11, 1) = " "
        normalizedValue = normalizedValue + ":00"
    end if
    ' Legacy Central versions stored local wall-clock values without a timezone.
    ' FromISO8601String treats that value as UTC, so add the TV timezone offset.
    hasTimeZone = Right(UCase(normalizedValue), 1) = "Z"
    if not hasTimeZone and Len(normalizedValue) > 10
        timePart = Mid(normalizedValue, 11)
        hasTimeZone = Instr(1, timePart, "+") > 0 or Instr(1, timePart, "-") > 0
    end if
    date = CreateObject("roDateTime")
    date.FromISO8601String(normalizedValue)
    result = date.AsSeconds()
    if not hasTimeZone then result = result + (date.GetTimeZoneOffset() * 60)
    return result
end function

function getAreaName(areaId as string) as string
    if areaId = "__all__" then return "Programação completa"
    if m.state = invalid then return "Geral"
    areas = arrayOrEmpty(valueOr(m.state, "areas", []))
    for each area in areas
        if valueOr(area, "id", "") = areaId
            return valueOr(area, "name", "Geral")
        end if
    end for
    return "Geral"
end function

function findStationChoiceIndex(stationId as string) as integer
    if stationId = "" then return -1
    for index = 0 to m.stationChoices.Count() - 1
        if valueOr(m.stationChoices[index], "id", "") = stationId then return index
    end for
    return -1
end function

function categoryLabel(category as string) as string
    labels = {
        quality: "Qualidade"
        safety: "Segurança"
        maintenance: "Manutenção"
        recognition: "Reconhecimento"
        info: "Comunicado"
    }
    if labels.DoesExist(category) then return labels[category]
    return "Comunicado"
end function

function categoryColor(category as string) as string
    colors = {
        quality: "0xEA580CFF"
        safety: "0xDC2626FF"
        maintenance: "0xD97706FF"
        recognition: "0x16A34AFF"
        info: "0x2563EBFF"
    }
    if colors.DoesExist(category) then return colors[category]
    return colors.info
end function

function currentClock() as string
    date = CreateObject("roDateTime")
    date.ToLocalTime()
    return pad2(date.GetHours()) + ":" + pad2(date.GetMinutes())
end function

function currentPlaybackAge() as integer
    if m.sessionUptime = invalid or m.lastSlideStartedAt <= 0 then return 0
    age = m.sessionUptime.TotalSeconds() - m.lastSlideStartedAt
    if age < 0 then return 0
    return Int(age)
end function

function currentPlayerState() as string
    if m.introPlaying then return "intro"
    if m.paused then return "paused"
    if m.stationOverlay.visible then return "selecting-station"
    if m.recovering then return "recovering"
    if m.slides.Count() = 0 then return "empty"
    if m.pendingSlide <> invalid then return "loading-image"
    if m.videoPlaying
        if m.alertVideo.state = "buffering" then return "loading-video"
        return m.alertVideo.state
    end if
    return "playing"
end function

function pad2(value as integer) as string
    text = value.ToStr()
    if value < 10 then text = "0" + text
    return text
end function

function readRegistryValue(key as string) as string
    section = CreateObject("roRegistrySection", "CentralDashboardsTVs")
    if section.Exists(key) then return section.Read(key)
    return ""
end function

sub writeRegistryValue(key as string, value as string)
    section = CreateObject("roRegistrySection", "CentralDashboardsTVs")
    section.Write(key, value)
    section.Flush()
end sub


function configuredSlideDuration(item as dynamic, fallback as integer) as integer
    value = valueOr(item, "duration", fallback)
    overrides = valueOr(item, "stationDurations", invalid)
    if GetInterface(overrides, "ifAssociativeArray") <> invalid and m.currentStation <> invalid
        stationId = valueOr(m.currentStation, "id", "")
        if overrides.DoesExist(stationId) then value = overrides[stationId]
    end if
    kind = Type(value)
    if kind <> "Integer" and kind <> "roInt" and kind <> "Float" and kind <> "roFloat" and kind <> "Double" and kind <> "roDouble" then value = fallback
    if value < 3 then value = 3
    if value > 300 then value = 300
    return Int(value)
end function

sub recordMediaFailure(slide as dynamic, message as string)
    m.mediaError = message
    m.lastError = message
    m.mediaFailureCount = m.mediaFailureCount + 1
    now = CreateObject("roDateTime")
    m.lastMediaFailure = { id: valueOr(slide, "id", ""), title: valueOr(slide, "title", ""), message: message, at: now.ToISOString() }
    logEvent("media-failure", m.lastMediaFailure)
    sendHeartbeat()
end sub

sub prefetchNextMedia()
    ' V65: cache temporariamente desativado para evitar falhas do sistema de arquivos.
end sub

sub onMediaPrefetched(event as object)
    task = event.GetRoSGNode()
    result = task.result
    if result = invalid then return
    if result.ok
        logEvent("media-prefetched", { url: result.url, cached: result.hit })
    else
        logEvent("media-prefetch-unavailable", { error: result.error })
    end if
end sub
