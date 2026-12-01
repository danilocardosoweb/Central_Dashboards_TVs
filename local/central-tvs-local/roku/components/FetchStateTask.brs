sub init()
    m.top.functionName = "fetchState"
end sub

sub fetchState()
    m.top.error = ""
    m.top.traceId = ""
    m.top.statusCode = 0
    m.top.fromCache = false
    m.top.warning = ""
    endpoints = [m.top.endpoint]
    if m.top.fallbackEndpoints <> invalid
        for each endpoint in m.top.fallbackEndpoints
            if endpoint <> m.top.endpoint and endpoints.Count() < 2 then endpoints.Push(endpoint)
        end for
    end if
    lastError = "Não foi possível consultar a Central."
    for index = 0 to endpoints.Count() - 1
        timeout = m.top.timeoutSeconds
        if timeout < 1 or timeout > 10 then timeout = 10
        if index > 0 then timeout = 5
        row = fetchEndpoint(endpoints[index], timeout)
        if row <> invalid
            rebaseCentralMedia(row, endpoints, mediaOrigin(endpoints[index]), 0)
            row.cacheEndpoint = endpoints[index]
            WriteAsciiFile("cachefs:/central-dashboard-state.json", FormatJson(row))
            m.top.resolvedEndpoint = endpoints[index]
            if index > 0 then m.top.warning = lastError
            m.top.result = row
            return
        end if
        lastError = m.fetchError
    end for
    ' Cached configuration is the LAST fallback, after both network addresses.
    useCachedState(lastError)
end sub

function fetchEndpoint(endpoint as string, timeout as integer) as dynamic
    m.fetchError = "A Central não respondeu."
    if mediaOrigin(endpoint) = "" then return invalid
    transfer = CreateObject("roUrlTransfer")
    port = CreateObject("roMessagePort")
    transfer.SetMessagePort(port)
    transfer.SetCertificatesFile("common:/certs/ca-bundle.crt")
    transfer.InitClientCertificates()
    transfer.RetainBodyOnError(true)
    separator = "?"
    if Instr(1, endpoint, "?") > 0 then separator = "&"
    now = CreateObject("roDateTime")
    transfer.SetUrl(endpoint + separator + "t=" + now.AsSeconds().ToStr())
    transfer.AddHeader("Accept", "application/json")
    transfer.AddHeader("Cache-Control", "no-cache, no-store")
    if not transfer.AsyncGetToString() then return invalid
    event = Wait(timeout * 1000, port)
    if event = invalid or Type(event) <> "roUrlEvent"
        transfer.AsyncCancel()
        m.fetchError = "Tempo esgotado ao consultar a Central."
        return invalid
    end if
    status = event.GetResponseCode()
    m.top.statusCode = status
    if status < 200 or status >= 300
        m.fetchError = "A Central respondeu com erro " + status.ToStr() + "."
        return invalid
    end if
    response = event.GetString()
    if response = invalid or Len(response) > 9437184 then return invalid
    row = extractStateRow(ParseJson(response))
    if row = invalid then m.fetchError = "A configuração recebida não pode ser lida."
    return row
end function

function extractStateRow(parsed as dynamic) as dynamic
    row = parsed
    if GetInterface(parsed, "ifArray") <> invalid
        if parsed.Count() = 0 then return invalid
        row = parsed[0]
    else if GetInterface(parsed, "ifAssociativeArray") <> invalid
        if parsed.DoesExist("row") and parsed.row <> invalid then row = parsed.row
    end if
    if row = invalid or GetInterface(row, "ifAssociativeArray") = invalid then return invalid
    if not row.DoesExist("payload") or row.payload = invalid then return invalid
    return row
end function

sub useCachedState(message as string)
    if m.top.useCache
        cachedText = ReadAsciiFile("cachefs:/central-dashboard-state.json")
        if cachedText <> invalid and cachedText <> ""
            row = extractStateRow(ParseJson(cachedText))
            if row <> invalid
                cachedEndpoint = ""
                if row.DoesExist("cacheEndpoint") then cachedEndpoint = row.cacheEndpoint
                if cachedEndpoint = m.top.endpoint then m.top.resolvedEndpoint = cachedEndpoint
                if m.top.fallbackEndpoints <> invalid
                    for each candidate in m.top.fallbackEndpoints
                        if cachedEndpoint = candidate then m.top.resolvedEndpoint = cachedEndpoint
                    end for
                end if
                m.top.fromCache = true
                m.top.warning = message
                m.top.result = row
                return
            end if
        end if
    end if
    m.top.error = message
end sub

' Rewrite only this Central's image/media paths, never Power BI or external URLs.
sub rebaseCentralMedia(value as dynamic, endpoints as object, origin as string, depth as integer)
    if depth > 12 then return
    if GetInterface(value, "ifAssociativeArray") <> invalid
        for each key in value
            child = value[key]
            if Type(child) = "String" or Type(child) = "roString"
                for each endpoint in endpoints
                    oldOrigin = mediaOrigin(endpoint)
                    if oldOrigin <> "" and LCase(Left(child, Len(oldOrigin))) = oldOrigin
                        rest = Mid(child, Len(oldOrigin) + 1)
                        if Left(rest, 9) = "/imagens/" or Left(rest, 8) = "/avisos/" then value[key] = origin + rest
                    end if
                end for
            else
                rebaseCentralMedia(child, endpoints, origin, depth + 1)
            end if
        end for
    else if GetInterface(value, "ifArray") <> invalid
        for each child in value
            rebaseCentralMedia(child, endpoints, origin, depth + 1)
        end for
    end if
end sub
