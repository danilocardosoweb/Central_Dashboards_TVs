' Bounded, disposable cache. Roku may evict cachefs at any time.
function mediaOrigin(url as string) as string
    matches = CreateObject("roRegex", "^https?://[A-Za-z0-9.-]+(:[0-9]{1,5})?", "i").Match(url)
    if matches.Count() = 0 then return ""
    return LCase(matches[0])
end function

function mediaUrlAllowed(url as string, origins as object) as boolean
    if Len(url) > 4096 or url <> url.Trim() then return false
    if CreateObject("roRegex", "[[:cntrl:]\\\\]", "").IsMatch(url) then return false
    origin = mediaOrigin(url)
    if origin = "" then return false
    rest = Mid(url, Len(origin) + 1)
    if Left(rest, 1) <> "/" then return false
    if Left(origin, 8) = "https://" then return true
    for each candidate in origins
        if origin = mediaOrigin(candidate) then return true
    end for
    return false
end function

function mediaCachePath(url as string, origins as object) as string
    if not mediaUrlAllowed(url, origins) then return ""
    identity = url
    origin = mediaOrigin(url)
    for each candidate in origins
        if origin = mediaOrigin(candidate)
            rest = Mid(url, Len(origin) + 1)
            if Left(rest, 9) = "/imagens/" or Left(rest, 8) = "/avisos/" then identity = rest
            exit for
        end if
    end for
    bytes = CreateObject("roByteArray")
    bytes.FromAsciiString(identity)
    digest = CreateObject("roEVPDigest")
    if digest.Setup("sha256") <> 0 then return ""
    return "cachefs:/central-media-v1/" + digest.Process(bytes) + ".png"
end function

function mediaFileValid(file as string) as boolean
    fs = CreateObject("roFileSystem")
    stat = fs.Stat(file)
    if stat = invalid then return false
    size = stat.size
    if size < 12 or size > 8388608 then return false
    header = CreateObject("roByteArray")
    if not header.ReadFile(file, 0, 32) then return false
    trailer = CreateObject("roByteArray")
    if not trailer.ReadFile(file, size - 12, 12) then return false
    if header.Count() >= 24 and Left(LCase(header.ToHexString()), 16) = "89504e470d0a1a0a"
        if LCase(trailer.ToHexString()) <> "0000000049454e44ae426082" then return false
        width = header[16] * 16777216.0 + header[17] * 65536.0 + header[18] * 256.0 + header[19]
        height = header[20] * 16777216.0 + header[21] * 65536.0 + header[22] * 256.0 + header[23]
        return width > 0 and height > 0 and width <= 4096 and height <= 2160
    end if
    if header[0] <> 255 or header[1] <> 216 or trailer[10] <> 255 or trailer[11] <> 217 then return false
    jpeg = CreateObject("roByteArray")
    readLength = size
    if readLength > 65536 then readLength = 65536
    if not jpeg.ReadFile(file, 0, readLength) then return false
    offset = 2
    while offset + 8 < jpeg.Count()
        if jpeg[offset] <> 255 then return false
        marker = jpeg[offset + 1]
        if marker = 255
            offset = offset + 1
        else
            if marker = 192 or marker = 193 or marker = 194 or marker = 195 or marker = 197 or marker = 198 or marker = 199 or marker = 201 or marker = 202 or marker = 203 or marker = 205 or marker = 206 or marker = 207
                height = jpeg[offset + 5] * 256 + jpeg[offset + 6]
                width = jpeg[offset + 7] * 256 + jpeg[offset + 8]
                return width > 0 and height > 0 and width <= 4096 and height <= 2160
            end if
            length = jpeg[offset + 2] * 256 + jpeg[offset + 3]
            if length < 2 then return false
            offset = offset + 2 + length
        end if
    end while
    return false
end function

function cachedMediaUri(url as string, origins as object) as string
    file = mediaCachePath(url, origins)
    if file <> ""
        if mediaFileValid(file) then return file
        jpeg = Left(file, Len(file) - 4) + ".jpg"
        if mediaFileValid(jpeg) then return jpeg
    end if
    return ""
end function
