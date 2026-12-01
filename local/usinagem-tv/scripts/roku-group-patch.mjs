// Applied only to the exclusive staged Roku build; the generic player stays unchanged.
export function patchViewGroups(source){
 const replace=(before,after)=>{if(!source.includes(before))throw new Error('Player incompatível com patch de grupos: '+before);source=source.replace(before,after);};
 replace('sub buildPlaylist()\n    if m.state = invalid or m.currentStation = invalid then return',`sub buildPlaylist()
    if m.state = invalid or m.currentStation = invalid then return
    groupOldSlides = m.slides
    groupOldIndex = m.slideIndex
    groupOldToken = valueOr(m, "viewGroupToken", "")`);
 replace('    m.slides = []\n    configureTemporaryAlerts(temporaryAlerts)','    m.slides = []');
 replace('    stationName = valueOr(m.currentStation, "name", "Esta TV")\n    logEvent("playlist-built", {',`    groupNewToken = valueOr(valueOr(m.state, "settings", {}), "viewGroupToken", "")
    if groupOldIndex >= 0 and groupOldIndex < groupOldSlides.Count() and groupNewToken <> groupOldToken
        m.pendingViewGroupSlides = m.slides
        m.pendingViewGroupAlerts = temporaryAlerts
        m.pendingViewGroupToken = groupNewToken
        m.slides = groupOldSlides
        m.slideIndex = groupOldIndex
        updateSlideStatus()
        return
    end if
    m.pendingViewGroupSlides = invalid
    m.viewGroupToken = groupNewToken
    configureTemporaryAlerts(temporaryAlerts)
    stationName = valueOr(m.currentStation, "name", "Esta TV")
    logEvent("playlist-built", {`);
 replace('sub showNextSlide()\n    if m.slides.Count() = 0 then return',`sub showNextSlide()
    if m.pendingViewGroupSlides <> invalid
        m.slides = m.pendingViewGroupSlides
        m.pendingViewGroupSlides = invalid
        m.viewGroupToken = m.pendingViewGroupToken
        configureTemporaryAlerts(m.pendingViewGroupAlerts)
        m.slideIndex = -1
        if m.slides.Count() = 0
            showEmptyState()
            return
        end if
    end if
    if m.slides.Count() = 0 then return`);
 return source;
}
