sub init()
    m.top.functionName = "cacheMedia"
end sub

sub cacheMedia()
    url = m.top.url
    destination = mediaCachePath(url, m.top.origins)
    if destination = ""
        m.top.result = { ok: false, error: "Endereço da imagem inválido.", url: url }
        return
    end if
    CreateDirectory("cachefs:/central-media-v1")
    cached = cachedMediaUri(url, m.top.origins)
    existing = cached <> ""
    if existing then destination = cached
    if not existing
        temporary = destination + ".part"
        DeleteFile(temporary)
        transfer = CreateObject("roUrlTransfer")
        port = CreateObject("roMessagePort")
        transfer.SetMessagePort(port)
        transfer.SetCertificatesFile("common:/certs/ca-bundle.crt")
        transfer.InitClientCertificates()
        transfer.SetUrl(url)
        transfer.AddHeader("Range", "bytes=0-8388607")
        transfer.AddHeader("Accept", "image/png,image/jpeg")
        if not transfer.AsyncGetToFile(temporary)
            m.top.result = { ok: false, error: "Não foi possível iniciar o download.", url: url }
            return
        end if
        timer = CreateObject("roTimespan")
        fs = CreateObject("roFileSystem")
        completed = false
        status = 0
        while timer.TotalMilliseconds() < 6500
            event = Wait(100, port)
            stat = fs.Stat(temporary)
            if stat <> invalid and stat.size > 8388608 then exit while
            if event <> invalid and Type(event) = "roUrlEvent"
                if event.GetSourceIdentity() = transfer.GetIdentity() and event.GetInt() = 1
                    status = event.GetResponseCode()
                    completed = true
                    exit while
                end if
            end if
        end while
        if not completed then transfer.AsyncCancel()
        if not completed or (status <> 200 and status <> 206) or not mediaFileValid(temporary)
            DeleteFile(temporary)
            m.top.result = { ok: false, error: "Imagem indisponível, incompleta ou acima do limite.", url: url }
            return
        end if
        header = CreateObject("roByteArray")
        header.ReadFile(temporary, 0, 2)
        if header[0] = 255 and header[1] = 216 then destination = Left(destination, Len(destination) - 4) + ".jpg"
        DeleteFile(destination)
        if not MoveFile(temporary, destination)
            DeleteFile(temporary)
            m.top.result = { ok: false, error: "Cache de imagem indisponível.", url: url }
            return
        end if
    end if
    trimMediaCache(destination)
    m.top.result = { ok: true, hit: existing, url: url, uri: destination }
end sub

sub trimMediaCache(current as string)
    folder = "cachefs:/central-media-v1/"
    fs = CreateObject("roFileSystem")
    files = []
    for each pattern in ["*.png", "*.jpg"]
        for each name in MatchFiles(folder, pattern)
            files.Push(name)
        end for
    end for
    total = 0
    ordered = []
    for each name in files
        file = folder + name
        stat = fs.Stat(file)
        if stat <> invalid
            total = total + stat.size
            ordered.Push({ path: file, bytes: stat.size })
        end if
    end for
    ' Do not assume filesystem timestamps exist on Roku. Evict only unprotected
    ' entries; no cache file is required for correct playback.
    count = ordered.Count()
    for each item in ordered
        if total <= 33554432 and count <= 24 then exit for
        protected = item.path = current
        for each other in m.top.protectedFiles
            if item.path = other then protected = true
        end for
        if not protected and DeleteFile(item.path)
            total = total - item.bytes
            count = count - 1
        end if
    end for
end sub
